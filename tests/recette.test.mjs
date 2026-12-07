// Recette chiffrée du § 4 du cahier des charges, rejouée sur le moteur de calcul de l'appli.
// Le § 4 annonce « 24 valeurs » ; énumérées une par une, elles font 32 contrôles : tous sont vérifiés ici.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculer, statsHabitude, lignesExport } from '../site/js/calc.js';
import { formatPct, formatNote } from '../site/js/format.js';
import { etatRecette } from './donnees-recette.mjs';

const e = etatRecette();
const c = calculer(e);
const jan = c.tdb.syntheses[0];
const spi = jan.axes[0];
const h = statsHabitude(e.habitudes[0]);
const exp = lignesExport(e).blocA[0];
const proche = (a, b) => Math.abs(a - b) < 1e-12;
const txt = (s) => s.replace(/\s/g, ' ');

const controles = [
  ['Janvier Spirituel : objectifs saisis = 3', () => assert.equal(spi.saisis, 3)],
  ['Janvier Spirituel : atteints = 1', () => assert.equal(spi.atteints, 1)],
  ['Janvier Spirituel : taux d\'atteinte = 33,3 %', () => { assert.ok(proche(spi.taux, 1 / 3)); assert.equal(txt(formatPct(spi.taux)), '33,3 %'); }],
  ['Janvier Spirituel : avancement moyen = 56,7 %', () => { assert.ok(proche(spi.avancement, 1.7 / 3)); assert.equal(txt(formatPct(spi.avancement)), '56,7 %'); }],
  ['Janvier Spirituel : note moyenne = 3', () => { assert.ok(proche(spi.note, 3)); assert.equal(formatNote(spi.note), '3'); }],
  ['Janvier Spirituel : en retard = 1', () => assert.equal(spi.retard, 1)],
  ['Total de janvier : 3 objectifs', () => assert.equal(jan.total.saisis, 3)],
  ['Diagnostic Spirituel : Départ = 5', () => assert.ok(proche(c.diag[0].depart, 5))],
  ['Diagnostic Spirituel : Actuel = 5', () => assert.ok(proche(c.diag[0].actuel, 5))],
  ['Diagnostic Spirituel : Cible = 8', () => assert.ok(proche(c.diag[0].cible, 8))],
  ['Diagnostic Spirituel : Écart = 3', () => assert.ok(proche(c.diag[0].ecart, 3))],
  ['Vision Spirituel : Départ = 5', () => assert.ok(proche(c.vision.axes[0].depart, 5))],
  ['Habitude « Prier le matin » : total fait = 3', () => assert.equal(h.faits, 3)],
  ['Habitude : semaines suivies = 4', () => assert.equal(h.suivies, 4)],
  ['Habitude : taux annuel = 75 %', () => { assert.ok(proche(h.taux, 0.75)); assert.equal(txt(formatPct(h.taux)), '75 %'); }],
  ['Habitude : taux de janvier = 75 %', () => assert.ok(proche(h.mois[0], 0.75))],
  ['Entretiens tenus = 1', () => assert.equal(c.entretiens.tenus, 1)],
  ['Entretiens de janvier = 1', () => assert.equal(c.tdb.indicateurs.entretiens[0], 1)],
  ['Bilan T1 Spirituel : avancement moyen = 56,7 %', () => assert.ok(proche(c.bilans[0].axes[0].avancement, 1.7 / 3))],
  ['Tableau de bord janvier : objectifs saisis = 3', () => assert.equal(c.tdb.indicateurs.saisis[0], 3)],
  ['Tableau de bord janvier : objectifs atteints = 1', () => assert.equal(c.tdb.indicateurs.atteints[0], 1)],
  ['Tableau de bord janvier : objectifs en retard = 1', () => assert.equal(c.tdb.indicateurs.retard[0], 1)],
  ['Tableau de bord janvier : taux d\'atteinte global = 33,3 %', () => assert.ok(proche(c.tdb.indicateurs.taux[0], 1 / 3))],
  ['Tableau de bord janvier : avancement moyen global = 56,7 %', () => assert.ok(proche(c.tdb.indicateurs.avancement[0], 1.7 / 3))],
  ['Tableau de bord janvier : note moyenne = 3', () => assert.ok(proche(c.tdb.indicateurs.note[0], 3))],
  ['Tableau de bord janvier : axes sans objectif = 8', () => assert.equal(c.tdb.indicateurs.sansObjectif[0], 8)],
  ['Tableau de bord janvier : entretiens tenus = 1', () => assert.equal(c.tdb.indicateurs.entretiens[0], 1)],
  ['Tableau de bord janvier : observance des habitudes = 75 %', () => assert.ok(proche(c.tdb.indicateurs.observance[0], 0.75))],
  ['Export janvier : avancement Spirituel = 56,7 %', () => assert.ok(proche(exp[2], 1.7 / 3))],
  ['Export janvier : entretiens = 1', () => assert.equal(exp[26], 1)],
  ['Export janvier : observance des habitudes = 75 %', () => assert.ok(proche(exp[27], 0.75))],
  ['Export janvier : axes sans objectif = 8', () => assert.equal(exp[28], 8)],
];

let reussis = 0;
for (const [nom, f] of controles) {
  test(`recette § 4 — ${nom}`, () => { f(); reussis += 1; });
}
test('recette § 4 — bilan', () => {
  assert.equal(controles.length, 32);
  console.log(`# recette § 4 : ${reussis}/${controles.length - 0} contrôles réussis`);
  assert.equal(reussis, controles.length);
});
