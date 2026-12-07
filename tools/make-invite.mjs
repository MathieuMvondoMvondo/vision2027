#!/usr/bin/env node
// Fabrique le lien d'invitation d'une bibliothèque de formation (Node 18+, sans dépendance).
//
//   node tools/make-invite.mjs <fichier.json> <adresse-de-base>
//   node tools/make-invite.mjs tools/exemple-invitation.json https://ton-compte.github.io/vision2027/
//
// Le fichier est validé avec exactement les mêmes règles que l'appli (site/js/model.js).
import { readFileSync } from 'node:fs';
import { validerBibliotheque } from '../site/js/model.js';
import { encoderInvitation, decoderInvitation, LONGUEUR_MAX } from '../site/js/invite.js';

const [fichier, base] = process.argv.slice(2);
if (!fichier || !base) {
  console.error('Usage : node tools/make-invite.mjs <fichier.json> <adresse-de-base>');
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

const charge = encoderInvitation(v.bibliotheque);
if (charge.length > LONGUEUR_MAX) {
  console.error(`Lien trop long (${charge.length} caractères, ${LONGUEUR_MAX} au plus) : réduis le nombre de modules.`);
  process.exit(1);
}
// Contre-épreuve : l'appli relira exactement ce que l'on vient d'écrire.
const relu = decoderInvitation(charge);
if (!relu.ok || JSON.stringify(relu.bibliotheque) !== JSON.stringify(v.bibliotheque)) {
  console.error('Contre-épreuve échouée : le lien ne se relit pas à l\'identique.');
  process.exit(1);
}

const nbMoments = v.bibliotheque.modules.reduce((n, m) => n + m.moments.length, 0);
const lien = `${adresse.href}#invitation=${charge}`;
console.error(`Bibliothèque « ${v.bibliotheque.theme || v.bibliotheque.titre || 'sans titre'} » de ${v.bibliotheque.mentor} : ${v.bibliotheque.modules.length} module(s), ${nbMoments} moment(s) clé(s), lien de ${lien.length} caractères.`);
console.log(lien);
