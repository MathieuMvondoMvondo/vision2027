// Parité avec le vrai classeur : chaque cellule calculée par LibreOffice sur le modèle Vision 2027
// (fixtures produites par tools/libreoffice/parite.py) est comparée au moteur de calcul de l'appli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  tableauDeBord, syntheseDiagnostic, syntheseVision, syntheseBilans, lignesExport, resumeEntretiens, statsHabitude,
} from '../site/js/calc.js';
import { MOIS } from '../site/js/model.js';

const col = (n) => { let s = ''; let x = n; while (x > 0) { const r = (x - 1) % 26; s = String.fromCharCode(65 + r) + s; x = Math.floor((x - 1) / 26); } return s; };

// Reconstruit, cellule par cellule, ce que le classeur afficherait pour cet état.
export function cellulesAppli(etat) {
  const out = {};
  const tdb = tableauDeBord(etat);
  const diag = syntheseDiagnostic(etat);
  const vision = syntheseVision(etat, tdb, diag);
  const bilans = syntheseBilans(etat, tdb);
  const exp = lignesExport(etat, tdb, diag);
  const ent = resumeEntretiens(etat);

  MOIS.forEach((nom, m) => {
    const s = tdb.syntheses[m];
    [...s.axes, s.total].forEach((x, i) => {
      const r = 34 + i;
      out[`${nom}!B${r}`] = x.saisis;
      out[`${nom}!C${r}`] = x.atteints;
      out[`${nom}!D${r}`] = x.taux;
      out[`${nom}!E${r}`] = x.avancement;
      out[`${nom}!F${r}`] = x.note;
      out[`${nom}!G${r}`] = x.retard;
    });
  });

  const T = 'Tableau de bord';
  for (let a = 0; a < 10; a += 1) {
    for (let m = 0; m < 12; m += 1) {
      out[`${T}!${col(2 + m)}${5 + a}`] = a < 9 ? tdb.avancement[a][m] : tdb.avancementGlobal[m];
      out[`${T}!${col(2 + m)}${18 + a}`] = a < 9 ? tdb.taux[a][m] : tdb.tauxGlobal[m];
    }
    out[`${T}!N${5 + a}`] = a < 9 ? tdb.avancementAnnuel[a] : tdb.avancementGlobalAnnuel;
    out[`${T}!N${18 + a}`] = a < 9 ? tdb.tauxAnnuel[a] : tdb.tauxGlobalAnnuel;
  }
  const cles = ['saisis', 'atteints', 'retard', 'taux', 'avancement', 'note', 'sansObjectif', 'entretiens', 'observance'];
  cles.forEach((k, i) => {
    for (let m = 0; m < 12; m += 1) out[`${T}!${col(2 + m)}${31 + i}`] = tdb.indicateurs[k][m];
    out[`${T}!N${31 + i}`] = tdb.annuel[k];
  });

  for (let i = 0; i < 12; i += 1) {
    const h = etat.habitudes[i];
    const st = h ? statsHabitude(h) : { faits: 0, suivies: 0, taux: null, mois: Array(12).fill(null) };
    out[`Habitudes!BD${6 + i}`] = st.faits;
    out[`Habitudes!BE${6 + i}`] = st.suivies;
    out[`Habitudes!BF${6 + i}`] = st.taux;
    for (let m = 0; m < 12; m += 1) out[`Habitudes!${col(4 + m)}${22 + i}`] = st.mois[m];
    out[`Habitudes!P${22 + i}`] = st.taux;
  }
  for (let m = 0; m < 12; m += 1) out[`Habitudes!${col(4 + m)}34`] = tdb.observance.mois[m];
  out['Habitudes!P34'] = tdb.observance.annee;

  diag.forEach((x, a) => {
    const r = 5 + a;
    out[`Diagnostic!B${r}`] = x.depart;
    out[`Diagnostic!C${r}`] = x.juin;
    out[`Diagnostic!D${r}`] = x.dec;
    out[`Diagnostic!E${r}`] = x.actuel;
    out[`Diagnostic!F${r}`] = x.cible;
    out[`Diagnostic!G${r}`] = x.ecart;
  });

  [...vision.axes, vision.global].forEach((x, a) => {
    const r = 4 + a;
    out[`Vision 2027!D${r}`] = x.depart;
    out[`Vision 2027!E${r}`] = x.cible;
    out[`Vision 2027!F${r}`] = x.avancement;
    out[`Vision 2027!G${r}`] = x.taux;
  });

  bilans.forEach((b, t) => {
    const r0 = [5, 22, 39, 56][t];
    [...b.axes, b.global].forEach((x, a) => {
      out[`Bilans!B${r0 + a}`] = x.avancement;
      out[`Bilans!C${r0 + a}`] = x.taux;
    });
  });

  exp.blocA.forEach((ligne, m) => ligne.forEach((v, j) => { out[`Export!${col(1 + j)}${5 + m}`] = v; }));
  exp.blocB.forEach((v, j) => { out[`Export!${col(1 + j)}21`] = v; });

  out['Entretiens!C2'] = ent.dernier;
  out['Entretiens!F2'] = ent.prochain;
  out['Entretiens!G2'] = `Entretiens tenus : ${ent.tenus}`;
  return out;
}

// Écarts assumés et documentés (RAPPORT.md) : le classeur affiche 0 pour un nom vide (référence à une cellule vide).
const ECARTS_ASSUMES = { 'Export!A21': (lo, app) => lo === 0 && app === null };

for (const nom of ['recette', 'demo']) {
  test(`parité LibreOffice — ${nom} : toutes les cellules calculées`, () => {
    const etat = JSON.parse(readFileSync(new URL(`./fixtures/${nom}.etat.json`, import.meta.url), 'utf8'));
    const lo = JSON.parse(readFileSync(new URL(`./fixtures/${nom}.libreoffice.json`, import.meta.url), 'utf8'));
    const app = cellulesAppli(etat);
    const ecarts = [];
    let compares = 0;
    let assumes = 0;
    for (const [cle, attendu] of Object.entries(lo)) {
      assert.ok(cle in app, `cellule non reproduite : ${cle}`);
      const obtenu = app[cle];
      compares += 1;
      if (ECARTS_ASSUMES[cle]?.(attendu, obtenu)) { assumes += 1; continue; }
      const ok = typeof attendu === 'number' && typeof obtenu === 'number'
        ? Math.abs(attendu - obtenu) < 1e-9
        : attendu === obtenu;
      if (!ok) ecarts.push(`${cle} : classeur ${JSON.stringify(attendu)} / appli ${JSON.stringify(obtenu)}`);
    }
    console.log(`# parité ${nom} : ${compares - ecarts.length - assumes}/${compares} cellules identiques, ${assumes} écart assumé, ${ecarts.length} écart non expliqué`);
    assert.deepEqual(ecarts, []);
    assert.ok(compares > 1800);
  });
}
