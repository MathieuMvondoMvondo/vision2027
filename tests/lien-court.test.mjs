// Lien court « #b=<identifiant>.<clé> » : bibliothèque chiffrée publiée dans site/b/, mise à jour automatique.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, existsSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { validerBibliotheque, validerEtat, etatVide } from '../site/js/model.js';
import {
  referenceDuFragment, nouvelleSource, chiffrerBibliotheque, dechiffrerBibliotheque, telechargerBibliotheque, appliquerBibliotheque,
} from '../site/js/invite.js';

const exemple = JSON.parse(readFileSync(new URL('../tools/exemple-invitation.json', import.meta.url), 'utf8'));
const bib = validerBibliotheque(exemple).bibliotheque;
const reponse = (status, corps) => ({ ok: status >= 200 && status < 300, status, text: async () => corps });

test('référence du fragment : lien court valide, abîmé, ou autre fragment', () => {
  const s = nouvelleSource();
  assert.match(s.id, /^[a-z0-9]{10}$/);
  assert.match(s.cle, /^[A-Za-z0-9_-]{22}$/);
  assert.deepEqual(referenceDuFragment(`#b=${s.id}.${s.cle}`), { ok: true, source: s });
  for (const mauvais of ['#b=', `#b=${s.id}`, `#b=${s.id}.`, `#b=AB${s.id}.${s.cle}`, `#b=${s.id}.${s.cle}x`, `#b=${s.id}.${s.cle}.z`, `#b=../x.${s.cle}`]) {
    assert.equal(referenceDuFragment(mauvais).ok, false, mauvais);
  }
  assert.equal(referenceDuFragment('#/formation'), null);
  assert.equal(referenceDuFragment('#invitation=abc'), null);
  assert.notDeepEqual(nouvelleSource(), nouvelleSource());
});

test('chiffrement : aller-retour à l\'identique ; mauvaise clé, autre identifiant ou texte modifié refusés', async () => {
  const s = nouvelleSource();
  const env = await chiffrerBibliotheque(bib, s);
  assert.deepEqual(Object.keys(env), ['v', 'iv', 'c']);
  assert.match(env.iv, /^[A-Za-z0-9_-]{16}$/);
  const brut = JSON.stringify(env);
  assert.doesNotMatch(brut, /exemple|Cœur|berger/i, 'aucun texte clair dans le fichier publié');
  const r = await dechiffrerBibliotheque(env, s);
  assert.ok(r.ok, r.erreur);
  assert.deepEqual(r.bibliotheque, bib);
  const autre = nouvelleSource();
  assert.equal((await dechiffrerBibliotheque(env, { id: s.id, cle: autre.cle })).ok, false, 'mauvaise clé');
  assert.equal((await dechiffrerBibliotheque(env, { id: autre.id, cle: s.cle })).ok, false, 'fichier déplacé sous un autre identifiant');
  const modifie = { ...env, c: (env.c[0] === 'A' ? 'B' : 'A') + env.c.slice(1) };
  assert.equal((await dechiffrerBibliotheque(modifie, s)).ok, false, 'texte chiffré modifié');
  for (const forme of [null, [], { v: 2, iv: env.iv, c: env.c }, { v: 1, iv: 'court', c: env.c }, { v: 1, iv: env.iv, c: 'x' }, { ...env, plus: 1 }]) {
    assert.equal((await dechiffrerBibliotheque(forme, s)).ok, false, JSON.stringify(forme)?.slice(0, 40));
  }
});

test('chiffrement : une bibliothèque déchiffrée mais invalide est refusée par les règles de l\'appli', async () => {
  const s = nouvelleSource();
  const piege = { ...bib, modules: [{ id: 'X Majuscule', t: 'T' }] };
  const r = await dechiffrerBibliotheque(await chiffrerBibliotheque(piege, s), s);
  assert.equal(r.ok, false);
  assert.match(r.erreur, /identifiant invalide/);
});

test('téléchargement : bon fichier, introuvable, réseau coupé, illisible, trop grand ; jamais en cache', async () => {
  const s = nouvelleSource();
  const env = JSON.stringify(await chiffrerBibliotheque(bib, s));
  let demande = null;
  const ok = await telechargerBibliotheque(s, async (url, opts) => { demande = { url, opts }; return reponse(200, env); });
  assert.ok(ok.ok, ok.erreur);
  assert.equal(demande.url, `./b/${s.id}.json`);
  assert.equal(demande.opts.cache, 'no-store');
  assert.match((await telechargerBibliotheque(s, async () => reponse(404, ''))).erreur, /introuvable/);
  const coupe = await telechargerBibliotheque(s, async () => { throw new TypeError('Failed to fetch'); });
  assert.equal(coupe.ok, false);
  assert.equal(coupe.reseau, true);
  assert.match((await telechargerBibliotheque(s, async () => reponse(200, '<html>'))).erreur, /illisible/);
  assert.match((await telechargerBibliotheque(s, async () => reponse(200, 'x'.repeat(400000)))).erreur, /trop grande/);
  assert.match((await telechargerBibliotheque(s, async () => reponse(500, ''))).erreur, /500/);
});

test('la source est gardée dans le dossier, survit à la sauvegarde-restauration, et une source abîmée est refusée', () => {
  const s = nouvelleSource();
  const e = etatVide();
  appliquerBibliotheque(e, bib, '2027-01-10T09:00:00Z', s);
  assert.deepEqual(e.formation.source, s);
  const relu = validerEtat(JSON.parse(JSON.stringify(e)));
  assert.ok(relu.ok, relu.erreur);
  assert.deepEqual(relu.etat.formation.source, s);
  assert.deepEqual(relu.etat.formation.modules, bib.modules);
  for (const mauvaise of [{ id: s.id }, { id: 'AB', cle: s.cle }, { id: s.id, cle: 'trop-court' }, { id: s.id, cle: s.cle, plus: 1 }, 'texte']) {
    const x = JSON.parse(JSON.stringify(e));
    x.formation.source = mauvaise;
    assert.equal(validerEtat(x).ok, false, JSON.stringify(mauvaise));
  }
  const sansSource = etatVide();
  appliquerBibliotheque(sansSource, bib, '2027-01-10T09:00:00Z');
  assert.equal('source' in sansSource.formation, false, 'lien long : pas de source');
});

test('tools/make-invite.mjs --court : fichier chiffré publié, clé hors du site, même lien à la republication', async () => {
  const outil = new URL('../tools/make-invite.mjs', import.meta.url).pathname;
  const dir = mkdtempSync(join(tmpdir(), 'v2027-court-'));
  try {
    const site = join(dir, 'site');
    const src = join(dir, 'invitation.json');
    copyFileSync(new URL('../tools/exemple-invitation.json', import.meta.url), src);
    const lien1 = execFileSync('node', [outil, src, 'https://exemple.github.io/vision2027/', '--court', site], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    const m = /^https:\/\/exemple\.github\.io\/vision2027\/#b=([a-z0-9]{10})\.([A-Za-z0-9_-]{22})$/.exec(lien1);
    assert.ok(m, lien1);
    assert.ok(lien1.length < 100, `lien court (${lien1.length} caractères)`);
    const [, id, cle] = m;
    const publie = join(site, 'b', `${id}.json`);
    assert.ok(existsSync(publie));
    assert.doesNotMatch(readFileSync(publie, 'utf8'), new RegExp(cle), 'la clé n\'est pas dans le fichier publié');
    assert.ok(existsSync(join(dir, 'invitation.cle.json')), 'clé gardée à côté du fichier source');
    const r = await dechiffrerBibliotheque(JSON.parse(readFileSync(publie, 'utf8')), { id, cle });
    assert.ok(r.ok, r.erreur);
    assert.equal(r.bibliotheque.modules.length, 4);
    // Republier une version modifiée : même lien, contenu mis à jour.
    const modif = JSON.parse(readFileSync(src, 'utf8'));
    modif.modules = modif.modules.slice(0, 2);
    writeFileSync(src, JSON.stringify(modif));
    const lien2 = execFileSync('node', [outil, src, 'https://exemple.github.io/vision2027/', '--court', site], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    assert.equal(lien2, lien1);
    const r2 = await dechiffrerBibliotheque(JSON.parse(readFileSync(publie, 'utf8')), { id, cle });
    assert.equal(r2.bibliotheque.modules.length, 2);
    // Refus : fichier source (donc sa clé) placé dans le site publié.
    copyFileSync(src, join(site, 'dedans.json'));
    const dedans = spawnSync('node', [outil, join(site, 'dedans.json'), 'https://exemple.github.io/v/', '--court', site], { encoding: 'utf8' });
    assert.equal(dedans.status, 1);
    assert.match(dedans.stderr, /HORS du site/);
    const sansDossier = spawnSync('node', [outil, src, 'https://exemple.github.io/v/', '--court'], { encoding: 'utf8' });
    assert.equal(sansDossier.status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
