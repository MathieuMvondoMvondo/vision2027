#!/usr/bin/env node
// Fabrique le lien d'invitation d'une bibliothèque de formation (Node 18+, sans dépendance).
//
// Lien long (tout le contenu dans le lien) :
//   node tools/make-invite.mjs <fichier.json> <adresse-de-base>
//   node tools/make-invite.mjs tools/exemple-invitation.json https://ton-compte.github.io/vision2027/
//
// Lien court (recommandé pour WhatsApp) : la bibliothèque est chiffrée dans <dossier-site>/b/<identifiant>.json,
// la clé ne figure que dans le lien. L'identifiant et la clé sont gardés à côté du fichier source
// (<fichier>.cle.json, hors du dépôt) : relancer la commande republie la bibliothèque sous le MÊME lien,
// et l'appli des leaders se met à jour toute seule à l'ouverture.
//   node tools/make-invite.mjs <fichier.json> <adresse-de-base> --court site
//
// Le fichier est validé avec exactement les mêmes règles que l'appli (site/js/model.js).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { validerBibliotheque, SOURCE_ID, SOURCE_CLE } from '../site/js/model.js';
import {
  encoderInvitation, decoderInvitation, LONGUEUR_MAX, nouvelleSource, chiffrerBibliotheque, dechiffrerBibliotheque,
} from '../site/js/invite.js';

const args = process.argv.slice(2);
const iCourt = args.indexOf('--court');
const dossierSite = iCourt >= 0 ? args[iCourt + 1] : null;
const [fichier, base] = args.filter((_, i) => iCourt < 0 || (i !== iCourt && i !== iCourt + 1));
if (!fichier || !base || (iCourt >= 0 && !dossierSite)) {
  console.error('Usage : node tools/make-invite.mjs <fichier.json> <adresse-de-base> [--court <dossier-site>]');
  console.error('Exemple : node tools/make-invite.mjs tools/exemple-invitation.json https://ton-compte.github.io/vision2027/');
  process.exit(2);
}

let adresse;
try {
  adresse = new URL(base);
} catch {
  console.error(`Adresse de base invalide : ${base}`);
  process.exit(2);
}
if (adresse.protocol !== 'https:' && adresse.hostname !== 'localhost' && adresse.hostname !== '127.0.0.1') {
  console.error('L\'adresse de base doit commencer par https:// (ou http://localhost pour un essai).');
  process.exit(2);
}
adresse.hash = '';

let objet;
try {
  objet = JSON.parse(readFileSync(fichier, 'utf8'));
} catch (e) {
  console.error(`Lecture impossible de ${fichier} : ${e.message}`);
  process.exit(1);
}

const v = validerBibliotheque(objet);
if (!v.ok) {
  console.error(`Bibliothèque refusée : ${v.erreur}`);
  process.exit(1);
}
const nbMoments = v.bibliotheque.modules.reduce((n, m) => n + m.moments.length, 0);
const resume = `Bibliothèque « ${v.bibliotheque.theme || v.bibliotheque.titre || 'sans titre'} » de ${v.bibliotheque.mentor} : ${v.bibliotheque.modules.length} module(s), ${nbMoments} moment(s) clé(s)`;

if (dossierSite) {
  // ——— Lien court ———
  const fichierCle = `${fichier.replace(/\.json$/i, '')}.cle.json`;
  if (resolve(fichierCle).startsWith(resolve(dossierSite))) {
    console.error('Le fichier source doit rester HORS du site publié (sa clé serait publiée avec lui).');
    process.exit(1);
  }
  let source;
  if (existsSync(fichierCle)) {
    try {
      const s = JSON.parse(readFileSync(fichierCle, 'utf8'));
      if (!SOURCE_ID.test(s.id) || !SOURCE_CLE.test(s.cle)) throw new Error('identifiant ou clé invalide');
      source = { id: s.id, cle: s.cle };
    } catch (e) {
      console.error(`Lecture impossible de ${fichierCle} : ${e.message}`);
      process.exit(1);
    }
  } else {
    source = nouvelleSource();
  }
  const enveloppe = await chiffrerBibliotheque(v.bibliotheque, source);
  // Contre-épreuve : l'appli relira exactement ce que l'on vient de chiffrer.
  const relu = await dechiffrerBibliotheque(JSON.parse(JSON.stringify(enveloppe)), source);
  if (!relu.ok || JSON.stringify(relu.bibliotheque) !== JSON.stringify(v.bibliotheque)) {
    console.error(`Contre-épreuve échouée : ${relu.erreur || 'contenu différent'}.`);
    process.exit(1);
  }
  const dossierB = join(dossierSite, 'b');
  mkdirSync(dossierB, { recursive: true });
  const cible = join(dossierB, `${source.id}.json`);
  writeFileSync(cible, `${JSON.stringify(enveloppe)}\n`);
  const lien = `${adresse.href}#b=${source.id}.${source.cle}`;
  writeFileSync(fichierCle, `${JSON.stringify({ id: source.id, cle: source.cle, lien }, null, 1)}\n`, { mode: 0o600 });
  console.error(`${resume}. Fichier chiffré : ${cible} (à publier). Clé gardée dans ${fichierCle}. Lien de ${lien.length} caractères.`);
  console.log(lien);
} else {
  // ——— Lien long ———
  const charge = encoderInvitation(v.bibliotheque);
  if (charge.length > LONGUEUR_MAX) {
    console.error(`Lien trop long (${charge.length} caractères, ${LONGUEUR_MAX} au plus) : réduis le nombre de modules, ou utilise --court.`);
    process.exit(1);
  }
  const relu = decoderInvitation(charge);
  if (!relu.ok || JSON.stringify(relu.bibliotheque) !== JSON.stringify(v.bibliotheque)) {
    console.error('Contre-épreuve échouée : le lien ne se relit pas à l\'identique.');
    process.exit(1);
  }
  const lien = `${adresse.href}#invitation=${charge}`;
  console.error(`${resume}, lien de ${lien.length} caractères.`);
  console.log(lien);
}
