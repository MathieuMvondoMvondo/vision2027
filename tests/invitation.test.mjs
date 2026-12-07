// Lien d'invitation (§ 5 + extension « berger » : début des vidéos, moments clés, thème).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { validerBibliotheque } from '../site/js/model.js';
import {
  encoderInvitation, decoderInvitation, chargeDuFragment, appliquerBibliotheque, lienVideo, lienPlaylist, lienNote, formatMoment,
} from '../site/js/invite.js';
import { etatVide } from '../site/js/model.js';

const exemple = JSON.parse(readFileSync(new URL('../tools/exemple-invitation.json', import.meta.url), 'utf8'));
const clone = (o) => JSON.parse(JSON.stringify(o));
const refuse = (o, motif) => {
  const r = validerBibliotheque(o);
  assert.equal(r.ok, false, `aurait dû être refusé : ${motif}`);
  return r.erreur;
};
const base = () => ({ v: 1, mentor: 'M', modules: [{ id: 'a', t: 'A', videos: [['abcdefghijk', 'P1']] }] });

test('l\'exemple fictif est valide et se relit à l\'identique', () => {
  const r = validerBibliotheque(exemple);
  assert.ok(r.ok, r.erreur);
  const charge = encoderInvitation(r.bibliotheque);
  assert.match(charge, /^[A-Za-z0-9_-]+$/);
  const relu = decoderInvitation(charge);
  assert.ok(relu.ok);
  assert.deepEqual(relu.bibliotheque, r.bibliotheque);
  assert.equal(r.bibliotheque.theme, 'Cœur de berger : prendre soin des âmes');
});

test('l\'exemple ne contient aucun identifiant réel (vidéos, playlist, notes fictives)', () => {
  const brut = JSON.stringify(exemple);
  assert.match(exemple.playlist, /exemple/);
  for (const m of exemple.modules) {
    for (const v of m.videos) assert.match(v[0], /^exemple\d{4}$/);
    if (m.note) assert.match(m.note, /^exemple-note-fictive-\d{4}$/);
  }
  assert.doesNotMatch(brut, /drive\.google|youtube\.com|youtu\.be/);
});

test('vidéo : début facultatif en secondes entières (0 à 86 400)', () => {
  const ok = base(); ok.modules[0].videos = [['abcdefghijk', 'P1', 0], ['abcdefghij2', '', 86400], ['abcdefghij3']];
  const r = validerBibliotheque(ok);
  assert.ok(r.ok, r.erreur);
  assert.deepEqual(r.bibliotheque.modules[0].videos, [['abcdefghijk', 'P1', 0], ['abcdefghij2', '', 86400], ['abcdefghij3', '']]);
  for (const mauvais of [-1, 86401, 12.5, '30', null, true]) {
    const o = base(); o.modules[0].videos = [['abcdefghijk', 'P1', mauvais]];
    refuse(o, `secondes ${JSON.stringify(mauvais)}`);
  }
  const trop = base(); trop.modules[0].videos = [['abcdefghijk', 'P1', 3, 4]];
  refuse(trop, 'tuple vidéo trop long');
});

test('moments clés : [libellé, vidéo, secondes] ou [libellé, secondes], 20 au plus', () => {
  const o = base();
  o.modules[0].videos.push(['abcdefghij2', 'P2']);
  o.modules[0].moments = [['Les 3 besoins d\'une âme', 1, 4350], ['Écouter', 840]];
  const r = validerBibliotheque(o);
  assert.ok(r.ok, r.erreur);
  assert.deepEqual(r.bibliotheque.modules[0].moments, [['Les 3 besoins d\'une âme', 1, 4350], ['Écouter', 0, 840]]);
  const vingt = base(); vingt.modules[0].moments = Array.from({ length: 20 }, (_, i) => [`M${i}`, i]);
  assert.ok(validerBibliotheque(vingt).ok);
  const vingtEtUn = base(); vingtEtUn.modules[0].moments = Array.from({ length: 21 }, (_, i) => [`M${i}`, i]);
  refuse(vingtEtUn, '21 moments');
  const horsListe = base(); horsListe.modules[0].moments = [['X', 1, 10]];
  refuse(horsListe, 'index de vidéo hors liste');
  const sansVideo = { v: 1, mentor: 'M', modules: [{ id: 'a', t: 'A', moments: [['X', 10]] }] };
  refuse(sansVideo, 'moment sans vidéo');
  const libelleLong = base(); libelleLong.modules[0].moments = [['x'.repeat(121), 10]];
  refuse(libelleLong, 'libellé de moment > 120');
  const libelleVide = base(); libelleVide.modules[0].moments = [['', 10]];
  refuse(libelleVide, 'libellé de moment vide');
  for (const mauvais of [-5, 86401, 1.5, '10']) {
    const x = base(); x.modules[0].moments = [['X', 0, mauvais]];
    refuse(x, `secondes de moment ${JSON.stringify(mauvais)}`);
  }
  const indexDecimal = base(); indexDecimal.modules[0].moments = [['X', 0.5, 10]];
  refuse(indexDecimal, 'index décimal');
});

test('thème facultatif, 120 caractères au plus', () => {
  const o = base(); o.theme = 'Cœur de berger';
  assert.equal(validerBibliotheque(o).bibliotheque.theme, 'Cœur de berger');
  const long = base(); long.theme = 'x'.repeat(121);
  refuse(long, 'thème > 120');
  const pasTexte = base(); pasTexte.theme = 12;
  refuse(pasTexte, 'thème non textuel');
});

test('contrôles du § 5 : chaque règle refuse ce qu\'elle doit refuser', () => {
  const cas = [
    ['v ≠ 1', (o) => { o.v = 2; }],
    ['mentor manquant', (o) => { delete o.mentor; }],
    ['champ inconnu', (o) => { o.script = 'x'; }],
    ['id avec majuscule', (o) => { o.modules[0].id = 'Coeur'; }],
    ['id trop long', (o) => { o.modules[0].id = 'a'.repeat(41); }],
    ['id en double', (o) => { o.modules.push({ ...o.modules[0] }); }],
    ['titre de module > 120', (o) => { o.modules[0].t = 'x'.repeat(121); }],
    ['titre vide', (o) => { o.modules[0].t = ''; }],
    ['date non ISO', (o) => { o.modules[0].d = '26/02/2026'; }],
    ['date impossible', (o) => { o.modules[0].d = '2027-02-30'; }],
    ['vidéo de 10 caractères', (o) => { o.modules[0].videos = [['abcdefghij', 'P']]; }],
    ['vidéo avec caractère interdit', (o) => { o.modules[0].videos = [['abcdefghi&k', 'P']]; }],
    ['playlist trop courte', (o) => { o.playlist = 'PL123'; }],
    ['playlist avec /', (o) => { o.playlist = 'PL/../../evil'; }],
    ['note Drive trop courte', (o) => { o.modules[0].note = 'abc'; }],
    ['note Drive avec URL', (o) => { o.modules[0].note = 'https://evil.example/x?abcdefghijklmnop'; }],
    ['61 modules', (o) => { o.modules = Array.from({ length: 61 }, (_, i) => ({ id: `m${i}`, t: 'T' })); }],
    ['aucun module', (o) => { o.modules = []; }],
    ['champ inconnu dans un module', (o) => { o.modules[0].href = 'javascript:alert(1)'; }],
    ['caractère de contrôle', (o) => { o.mentor = 'Ma\u0000th'; }],
  ];
  for (const [motif, f] of cas) {
    const o = clone(base());
    f(o);
    refuse(o, motif);
  }
});

test('titre piège : accepté comme simple texte (l\'interface l\'affiche via textContent)', () => {
  const o = base(); o.modules[0].t = '<img src=x onerror=alert(1)>';
  const r = validerBibliotheque(o);
  assert.ok(r.ok);
  assert.equal(r.bibliotheque.modules[0].t, '<img src=x onerror=alert(1)>');
});

test('décodage : lien abîmé, non UTF-8, JSON invalide, trop long → refusé avec un message', () => {
  assert.equal(decoderInvitation('').ok, false);
  assert.equal(decoderInvitation('%%%').ok, false);
  assert.equal(decoderInvitation('e30').ok, false); // {} : mentor manquant
  assert.equal(decoderInvitation(Buffer.from([0xff, 0xfe, 0x41]).toString('base64url')).ok, false);
  assert.equal(decoderInvitation(Buffer.from('{pas du json').toString('base64url')).ok, false);
  assert.equal(decoderInvitation('A'.repeat(40000)).ok, false);
  assert.equal(chargeDuFragment('#/accueil'), null);
  assert.equal(chargeDuFragment('#invitation=abc'), 'abc');
});

test('liens construits par l\'appli uniquement', () => {
  assert.equal(lienVideo('abcdefghijk', 'PLexemple0000000000'), 'https://www.youtube.com/watch?v=abcdefghijk&list=PLexemple0000000000');
  assert.equal(lienVideo('abcdefghijk', ''), 'https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(lienVideo('abcdefghijk', '', 4350), 'https://www.youtube.com/watch?v=abcdefghijk&t=4350s');
  assert.equal(lienVideo('abcdefghijk', 'PLexemple0000000000', 95), 'https://www.youtube.com/watch?v=abcdefghijk&list=PLexemple0000000000&t=95s');
  assert.equal(lienVideo('abcdefghijk', '', 0), 'https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(lienVideo('mauvais', ''), null);
  assert.equal(lienPlaylist('PLexemple0000000000'), 'https://www.youtube.com/playlist?list=PLexemple0000000000');
  assert.equal(lienPlaylist(''), null);
  assert.equal(lienNote('exemple-note-fictive-0001'), 'https://drive.google.com/file/d/exemple-note-fictive-0001/view');
  assert.equal(formatMoment(4350), '1:12:30');
  assert.equal(formatMoment(95), '1:35');
  assert.equal(formatMoment(0), '0:00');
});

test('nouvelle invitation : la progression des modules au même id est conservée, les autres oubliées', () => {
  const e = etatVide();
  e.progression = {
    'coeur-de-berger': { statut: 'Écouté', retiens: 'R', pratique: 'P', date: '2027-01-17' },
    'ancien-module': { statut: 'En cours', retiens: '', pratique: '', date: '' },
  };
  const b = validerBibliotheque(exemple).bibliotheque;
  appliquerBibliotheque(e, b, '2027-01-10T09:00:00Z');
  assert.deepEqual(Object.keys(e.progression), ['coeur-de-berger']);
  assert.equal(e.progression['coeur-de-berger'].retiens, 'R');
  assert.equal(e.formation.recuLe, '2027-01-10T09:00:00Z');
  assert.equal(e.formation.modules.length, 4);
});

test('tools/make-invite.mjs : lien complet pour une adresse de base, refus d\'un fichier invalide', () => {
  const outil = new URL('../tools/make-invite.mjs', import.meta.url).pathname;
  const exempleChemin = new URL('../tools/exemple-invitation.json', import.meta.url).pathname;
  const lien = execFileSync('node', [outil, exempleChemin, 'https://exemple.github.io/vision2027/'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  assert.match(lien, /^https:\/\/exemple\.github\.io\/vision2027\/#invitation=[A-Za-z0-9_-]+$/);
  const r = decoderInvitation(lien.split('#invitation=')[1]);
  assert.ok(r.ok);
  assert.equal(r.bibliotheque.modules[0].moments.length, 3);
  const mauvais = spawnSync('node', [outil, new URL('./fixtures/invitation-invalide.json', import.meta.url).pathname, 'https://exemple.github.io/v/'], { encoding: 'utf8' });
  assert.equal(mauvais.status, 1);
  assert.match(mauvais.stderr, /refusée/);
  const sansArgs = spawnSync('node', [outil], { encoding: 'utf8' });
  assert.equal(sansArgs.status, 2);
  const http = spawnSync('node', [outil, exempleChemin, 'http://exemple.org/'], { encoding: 'utf8' });
  assert.equal(http.status, 2);
});
