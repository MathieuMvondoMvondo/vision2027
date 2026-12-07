// Sauvegarde / restauration, bilan du mois, export CSV, report des objectifs, règles diverses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { etatVide, validerEtat, STORAGE_KEY, AXES, CRITERES, FICHE, SEMAINES } from '../site/js/model.js';
import { enveloppeSauvegarde, lireSauvegarde, texteBilanMois, csvExport } from '../site/js/partage.js';
import { reporterObjectifs } from '../site/js/operations.js';
import { syntheseMois, semaineDe, moisCourant, entretiensParMois, prioriteTrimestre, tableauDeBord } from '../site/js/calc.js';
import { formatPct, formatNote, formatEcart, deMois } from '../site/js/format.js';
import { etatDemo } from '../tools/demo.mjs';
import { etatRecette } from './donnees-recette.mjs';

const clone = (o) => JSON.parse(JSON.stringify(o));

test('structure : 9 axes, 46 critères, 19 champs de fiche, 52 semaines du 4 janvier au 27 décembre 2027', () => {
  assert.equal(AXES.length, 9);
  assert.equal(CRITERES.length, 46);
  assert.deepEqual(AXES.map((_, a) => CRITERES.filter((c) => c.axe === a).length), [5, 6, 5, 5, 5, 5, 5, 5, 5]);
  assert.equal(FICHE.length, 19);
  assert.equal(SEMAINES.length, 52);
  assert.equal(SEMAINES[0].iso, '2027-01-04');
  assert.equal(SEMAINES[51].iso, '2027-12-27');
  // Mois du lundi : 4 4 5 4 5 4 4 5 4 4 5 4 semaines (ligne 4 de l'onglet Habitudes)
  assert.deepEqual(Array.from({ length: 12 }, (_, m) => SEMAINES.filter((s) => s.mois === m).length), [4, 4, 5, 4, 5, 4, 4, 5, 4, 4, 5, 4]);
  assert.equal(STORAGE_KEY, 'vision2027.v1');
});

test('sauvegarde → relecture : le dossier revient à l\'identique', () => {
  const e = etatDemo();
  const texte = JSON.stringify(enveloppeSauvegarde(e, '2027-04-14T10:00:00Z'));
  const r = lireSauvegarde(texte);
  assert.ok(r.ok, r.erreur);
  assert.deepEqual(r.etat, e);
});

test('restauration : validation stricte, refus clair et sans effet de bord', () => {
  const env = (d) => JSON.stringify(enveloppeSauvegarde(d, '2027-04-14T10:00:00Z'));
  const cas = [
    ['JSON invalide', '{pas du json'],
    ['autre application', JSON.stringify({ application: 'autre', format: 1, exporteLe: '2027-01-01T00:00:00Z', dossier: etatVide() })],
    ['champ en trop dans l\'enveloppe', JSON.stringify({ application: 'vision2027', format: 1, exporteLe: '2027-01-01T00:00:00Z', dossier: etatVide(), x: 1 })],
    ['format inconnu', JSON.stringify({ application: 'vision2027', format: 2, exporteLe: '2027-01-01T00:00:00Z', dossier: etatVide() })],
  ];
  const mut = [
    ['avancement > 100 %', (d) => { d.mois[0].objectifs[0][0].avancement = 1.5; }],
    ['note 6', (d) => { d.mois[0].objectifs[0][0].note = 6; }],
    ['note décimale', (d) => { d.mois[0].objectifs[0][0].note = 3.5; }],
    ['statut hors liste', (d) => { d.mois[0].objectifs[0][0].statut = 'Fini'; }],
    ['note diagnostic 11', (d) => { d.diagnostic.notes.departLeader[0] = 11; }],
    ['46 critères attendus', (d) => { d.diagnostic.cible.pop(); }],
    ['13 habitudes', (d) => { d.habitudes = Array.from({ length: 13 }, (_, i) => ({ id: `h${i}`, nom: 'x', axe: '', frequence: '', semaines: Array(52).fill(null) })); }],
    ['semaine à 2', (d) => { d.habitudes = [{ id: 'h1', nom: 'x', axe: '', frequence: '', semaines: [2, ...Array(51).fill(null)] }]; }],
    ['durée 600 min', (d) => { d.entretiens = [{ id: 'e1', date: '2027-01-12', type: '', format: '', duree: 600, humeur: null, sujets: '', difficultes: '', decisions: '', tenus: '', prochain: '', notes: '' }]; }],
    ['date impossible', (d) => { d.fiche.debut = '2027-02-30'; }],
    ['champ inconnu', (d) => { d.fiche.motDePasse = 'x'; }],
    ['type faux', (d) => { d.fiche.nom = 42; }],
    ['texte géant', (d) => { d.fiche.nom = 'x'.repeat(301); }],
    ['caractère de contrôle', (d) => { d.fiche.nom = 'a\u0007b'; }],
    ['bibliothèque invalide', (d) => { d.formation = { v: 1, mentor: 'M', modules: [{ id: 'X', t: 'T' }] }; }],
    ['thème inconnu', (d) => { d.prefs.theme = 'rose'; }],
    ['id d\'entretien en double', (d) => { const x = { id: 'e1', date: '2027-01-12', type: '', format: '', duree: null, humeur: null, sujets: '', difficultes: '', decisions: '', tenus: '', prochain: '', notes: '' }; d.entretiens = [x, { ...x }]; }],
  ];
  for (const [motif, texte] of cas) assert.equal(lireSauvegarde(texte).ok, false, motif);
  for (const [motif, f] of mut) {
    const d = clone(etatDemo());
    f(d);
    const r = lireSauvegarde(env(d));
    assert.equal(r.ok, false, motif);
    assert.match(r.erreur, /\S/);
  }
  assert.equal(lireSauvegarde('x'.repeat(5 * 1024 * 1024 + 1)).ok, false, 'fichier trop lourd');
});

test('le dossier de démonstration et la recette passent la validation', () => {
  assert.ok(validerEtat(clone(etatDemo())).ok);
  assert.ok(validerEtat(clone(etatRecette())).ok);
});

test('bilan du mois pour le mentor : chiffres, axes, habitudes, bilan ; jamais la fiche ni les notes personnelles', () => {
  const e = etatDemo();
  const t = texteBilanMois(e, 0);
  assert.match(t, /mon bilan de janvier 2027/);
  assert.match(t, /Objectifs : \d+ saisis/);
  assert.match(t, /Avancement par axe/);
  assert.match(t, /Habitudes \(observance du mois/);
  assert.match(t, /Points forts : Prière du matin installée/);
  for (const prive of [e.fiche.nom, e.fiche.telephone, e.fiche.email, e.fiche.mentor, e.fiche.appel, 'Penser à prendre des nouvelles']) {
    assert.ok(!t.includes(prive), `fuite : ${prive}`);
  }
  assert.match(texteBilanMois(e, 3), /mon bilan d’avril 2027/);
  assert.match(texteBilanMois(etatVide(), 5), /Aucun objectif saisi/);
});

test('export CSV : en-têtes exacts du classeur, 12 mois, ligne du leader, format français, injection neutralisée', () => {
  const e = etatRecette();
  e.fiche.nom = '=HYPERLINK("http://x")';
  const csv = csvExport(e);
  assert.ok(csv.startsWith('\uFEFF'));
  const lignes = csv.slice(1).split('\r\n');
  assert.equal(lignes[0], 'Bloc A : indicateurs mensuels (12 lignes)');
  assert.ok(lignes[1].startsWith('Mois n°;Mois;Avanc. Spirituel;Avanc. Quotient émoti;'));
  assert.equal(lignes[1].split(';').length, 29);
  const jan = lignes[2].split(';');
  assert.equal(jan[0], '1');
  assert.equal(jan[1], 'Janvier');
  assert.equal(jan[2], '0,566667');      // avancement Spirituel
  assert.equal(jan[26], '1');            // entretiens
  assert.equal(jan[27], '0,75');         // observance
  assert.equal(jan[28], '8');            // axes sans objectif
  assert.equal(lignes[13].split(';')[28], '9');
  assert.equal(lignes[15], 'Bloc B : ligne du leader (identité, entretiens, diagnostic par axe)');
  assert.equal(lignes[16].split(';').length, 30);
  const b = lignes[17].split(';');
  assert.ok(b[0].startsWith('"\'=HYPERLINK'), 'formule neutralisée');
  assert.equal(b[1], '12/01/2027');
  assert.equal(b[3], '5');
});

test('reporter les objectifs non atteints au mois suivant', () => {
  const e = etatRecette();
  const r = reporterObjectifs(e, 0);
  assert.deepEqual(r, { reportes: 2, sansPlace: 0 });
  const fev = e.mois[1].objectifs[0];
  assert.deepEqual(fev.map((o) => o.objectif), ['Lire un chapitre', 'Jeûner', '']);
  assert.deepEqual(fev.map((o) => o.statut), ['En cours', 'En cours', '']);
  assert.equal(fev[0].avancement, 0.5);
  assert.deepEqual(reporterObjectifs(e, 0), { reportes: 0, sansPlace: 0 }, 'pas de doublon au second report');
  assert.deepEqual(reporterObjectifs(e, 11), { reportes: 0, sansPlace: 0 });
});

test('un objectif sans texte (ou fait d\'espaces) ne compte pas ; une case d\'avancement vide est ignorée', () => {
  const e = etatVide();
  e.mois[2].objectifs[1][0] = { ...e.mois[2].objectifs[1][0], objectif: '   ', statut: 'Atteint', avancement: 1 };
  e.mois[2].objectifs[1][1] = { ...e.mois[2].objectifs[1][1], objectif: 'A', statut: 'Atteint', avancement: null, note: 5 };
  e.mois[2].objectifs[1][2] = { ...e.mois[2].objectifs[1][2], objectif: 'B', statut: 'Abandonné', avancement: 0.4 };
  const s = syntheseMois(e, 2).axes[1];
  assert.equal(s.saisis, 2);
  assert.equal(s.atteints, 1);
  assert.equal(s.taux, 0.5);
  assert.equal(s.avancement, 0.4);
  assert.equal(s.note, 5);
  assert.equal(tableauDeBord(etatVide()).indicateurs.sansObjectif[0], 9, 'mois vide : 9 axes sans objectif');
});

test('entretiens : seuls ceux de 2027 comptent dans les mois (écart assumé avec le classeur)', () => {
  const e = etatVide();
  const x = (id, date) => ({ id, date, type: '', format: '', duree: null, humeur: null, sujets: '', difficultes: '', decisions: '', tenus: '', prochain: '', notes: '' });
  e.entretiens = [x('e1', '2026-12-12'), x('e2', '2027-12-03'), x('e3', '2028-01-08')];
  assert.deepEqual(entretiensParMois(e), [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
});

test('dates : semaine en cours, mois en cours, avant et après 2027', () => {
  assert.deepEqual(semaineDe('2026-12-07'), { index: 0, avant: true, apres: false });
  assert.deepEqual(semaineDe('2027-01-04'), { index: 0, avant: false, apres: false });
  assert.deepEqual(semaineDe('2027-01-10'), { index: 0, avant: false, apres: false });
  assert.deepEqual(semaineDe('2027-04-14'), { index: 14, avant: false, apres: false });
  assert.deepEqual(semaineDe('2028-01-02'), { index: 51, avant: false, apres: false });
  assert.deepEqual(semaineDe('2028-01-03'), { index: 51, avant: false, apres: true });
  assert.deepEqual(moisCourant('2026-12-07'), { mois: 0, avant: true, apres: false });
  assert.deepEqual(moisCourant('2027-08-31'), { mois: 7, avant: false, apres: false });
});

test('priorité du trimestre : diagnostic au T1, bilan précédent ensuite (sinon diagnostic)', () => {
  const e = etatDemo();
  assert.deepEqual(prioriteTrimestre(e, 0), e.diagnostic.priorite);
  const t2 = prioriteTrimestre(e, 1);
  assert.equal(t2[1], 'Moyenne'); // bilan T1 a remplacé « Haute »
  assert.equal(t2[8], 'Haute');
  assert.deepEqual(prioriteTrimestre(e, 2), e.diagnostic.priorite, 'bilan T2 vide : retour au diagnostic');
});

test('mise en forme française', () => {
  const t = (s) => s.replace(/\s/g, ' ');
  assert.equal(t(formatPct(1 / 3)), '33,3 %');
  assert.equal(t(formatPct(0.75)), '75 %');
  assert.equal(t(formatPct(1)), '100 %');
  assert.equal(formatPct(null), '—');
  assert.equal(formatNote(5.55), '5,6');
  assert.equal(formatNote(3), '3');
  assert.equal(formatEcart(3), '+3');
  assert.equal(formatEcart(-1.25), '−1,3');
  assert.equal(deMois(3), 'd’avril');
  assert.equal(deMois(0), 'de janvier');
  assert.equal(deMois(7), 'd’août');
  assert.equal(deMois(9), 'd’octobre');
});
