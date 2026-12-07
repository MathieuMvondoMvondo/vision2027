// Moteur de calcul : reproduit les formules du classeur Vision 2027 (1 930 formules).
// Convention : null = cellule vide ("" dans le classeur). Les pourcentages sont des fractions (0,5 = 50 %).
// Aucune dépendance au DOM : chargé tel quel par les tests Node.

import { AXES, CRITERES, SEMAINES, NOTE_KEYS } from './model.js';

const NB_AXES = 9;

// AVERAGE / AVERAGEIFS d'Excel : moyenne des seules valeurs numériques, vide si aucune.
export function moyenne(valeurs) {
  let s = 0, n = 0;
  for (const v of valeurs) {
    if (typeof v === 'number' && Number.isFinite(v)) { s += v; n += 1; }
  }
  return n === 0 ? null : s / n;
}

const rempli = (t) => typeof t === 'string' && t.trim() !== '';

// ——— Onglets mensuels : « Synthèse de <mois> » (lignes 34 à 43) ———
export function syntheseMois(etat, m) {
  const objs = etat.mois[m].objectifs;
  const axes = objs.map((liste) => {
    const saisis = liste.filter((o) => rempli(o.objectif));
    const nb = saisis.length;
    const atteints = saisis.filter((o) => o.statut === 'Atteint').length;
    return {
      saisis: nb,                                             // B : COUNTIFS(axe, objectif<>"")
      atteints,                                               // C : … statut = "Atteint"
      taux: nb === 0 ? null : atteints / nb,                  // D : IF(B=0,"",C/B)
      avancement: moyenne(saisis.map((o) => o.avancement)),   // E : AVERAGEIFS(avancement, axe, objectif<>"")
      note: moyenne(saisis.map((o) => o.note)),               // F : AVERAGEIFS(note, …)
      retard: saisis.filter((o) => o.statut === 'En retard').length, // G
    };
  });
  const tous = objs.flat().filter((o) => rempli(o.objectif));
  const saisis = axes.reduce((s, a) => s + a.saisis, 0);
  const atteints = axes.reduce((s, a) => s + a.atteints, 0);
  const total = {
    saisis,                                           // B43 = SUM
    atteints,                                         // C43 = SUM
    taux: saisis === 0 ? null : atteints / saisis,    // D43
    avancement: moyenne(tous.map((o) => o.avancement)), // E43 : sur tous les objectifs saisis
    note: moyenne(tous.map((o) => o.note)),           // F43
    retard: axes.reduce((s, a) => s + a.retard, 0),   // G43 = SUM
  };
  return { axes, total };
}

// ——— Habitudes ———
export function statsHabitude(h) {
  const faits = h.semaines.reduce((s, v) => s + (v === 1 ? 1 : 0), 0);          // BD : SUM
  const suivies = h.semaines.reduce((s, v) => s + (v === 0 || v === 1 ? 1 : 0), 0); // BE : COUNT
  const mois = Array.from({ length: 12 }, (_, m) => {
    let f = 0, n = 0;
    SEMAINES.forEach((sem, i) => {
      if (sem.mois !== m) return;
      const v = h.semaines[i];
      if (v === 0 || v === 1) { n += 1; f += v; }
    });
    return n === 0 ? null : f / n;   // SUMIFS / COUNTIFS(<>"") par mois du lundi
  });
  return { faits, suivies, taux: suivies === 0 ? null : faits / suivies, mois };
}

// Observance globale (ligne 34) : moyenne des taux des habitudes, mois par mois, puis colonne « Année ».
export function observance(etat) {
  const stats = etat.habitudes.map(statsHabitude);
  return {
    mois: Array.from({ length: 12 }, (_, m) => moyenne(stats.map((s) => s.mois[m]))),
    annee: moyenne(stats.map((s) => s.taux)),
    stats,
  };
}

// ——— Entretiens ———
// Le classeur compte par N° de mois sans regarder l'année ; ici on ne retient que 2027 (expliqué dans le Guide).
export function entretiensParMois(etat) {
  const n = Array(12).fill(0);
  for (const e of etat.entretiens) {
    if (typeof e.date === 'string' && e.date.startsWith('2027-')) n[Number(e.date.slice(5, 7)) - 1] += 1;
  }
  return n;
}

export function resumeEntretiens(etat) {
  const dates = etat.entretiens.map((e) => e.date).filter(Boolean).sort();
  const prochains = etat.entretiens.map((e) => e.prochain).filter(Boolean).sort();
  return {
    dernier: dates.length ? dates[dates.length - 1] : null,      // MAX(A5:A64)
    prochain: prochains.length ? prochains[prochains.length - 1] : null, // MAX(K5:K64)
    tenus: dates.length,                                         // COUNT(A5:A64)
  };
}

// ——— Tableau de bord ———
export function tableauDeBord(etat) {
  const syntheses = Array.from({ length: 12 }, (_, m) => syntheseMois(etat, m));
  const obs = observance(etat);
  const entretiens = entretiensParMois(etat);

  const avancement = AXES.map((_, a) => syntheses.map((s) => s.axes[a].avancement));
  const taux = AXES.map((_, a) => syntheses.map((s) => s.axes[a].taux));
  const avancementAnnuel = avancement.map(moyenne);                 // N5:N13
  const tauxAnnuel = taux.map(moyenne);                             // N18:N26
  const avancementGlobal = syntheses.map((_, m) => moyenne(avancement.map((r) => r[m]))); // ligne 14 : moyenne des axes
  const tauxGlobal = syntheses.map((_, m) => moyenne(taux.map((r) => r[m])));             // ligne 27
  const avancementGlobalAnnuel = moyenne(avancementAnnuel);         // N14
  const tauxGlobalAnnuel = moyenne(tauxAnnuel);                     // N27

  const ind = {
    saisis: syntheses.map((s) => s.total.saisis),
    atteints: syntheses.map((s) => s.total.atteints),
    retard: syntheses.map((s) => s.total.retard),
    taux: syntheses.map((s) => s.total.taux),
    avancement: syntheses.map((s) => s.total.avancement),
    note: syntheses.map((s) => s.total.note),
    sansObjectif: syntheses.map((s) => s.axes.filter((a) => a.saisis === 0).length), // COUNTIF(B34:B42,0)
    entretiens,
    observance: obs.mois,
  };
  const somme = (l) => l.reduce((s, v) => s + v, 0);
  const annuel = {
    saisis: somme(ind.saisis),
    atteints: somme(ind.atteints),
    retard: somme(ind.retard),
    taux: moyenne(ind.taux),
    avancement: moyenne(ind.avancement),
    note: moyenne(ind.note),
    sansObjectif: null, // N37 est vide dans le classeur
    entretiens: somme(ind.entretiens),
    observance: moyenne(ind.observance),
  };
  return {
    syntheses, avancement, taux, avancementAnnuel, tauxAnnuel, avancementGlobal, tauxGlobal,
    avancementGlobalAnnuel, tauxGlobalAnnuel, indicateurs: ind, annuel, observance: obs,
  };
}

// ——— Diagnostic : synthèse par axe (lignes 5 à 13) ———
export function syntheseDiagnostic(etat) {
  const d = etat.diagnostic;
  const parPeriode = (kl, km) => AXES.map((_, a) => {
    const vals = [];
    CRITERES.forEach((c, i) => {
      if (c.axe !== a) return;
      vals.push(d.notes[kl][i], d.notes[km][i]); // leader et mentor confondus
    });
    return moyenne(vals);
  });
  const depart = parPeriode('departLeader', 'departMentor');
  const juin = parPeriode('juinLeader', 'juinMentor');
  const dec = parPeriode('decLeader', 'decMentor');
  return AXES.map((_, a) => {
    const actuel = dec[a] !== null ? dec[a] : juin[a] !== null ? juin[a] : depart[a]; // E : IF(D<>"",D,IF(C<>"",C,B))
    const cible = moyenne(CRITERES.map((c, i) => (c.axe === a ? d.cible[i] : null)));   // F : AVERAGEIFS(cible)
    return {
      depart: depart[a], juin: juin[a], dec: dec[a], actuel, cible,
      ecart: cible === null || actuel === null ? null : cible - actuel,               // G
      priorite: d.priorite[a] || '',
    };
  });
}

// ——— Vision 2027 ———
export function syntheseVision(etat, tdb = tableauDeBord(etat), diag = syntheseDiagnostic(etat)) {
  const axes = AXES.map((_, a) => ({
    depart: diag[a].depart,            // =Diagnostic!B
    cible: diag[a].cible,              // =Diagnostic!F
    avancement: tdb.avancementAnnuel[a], // ='Tableau de bord'!N5
    taux: tdb.tauxAnnuel[a],             // ='Tableau de bord'!N18
  }));
  const global = {
    depart: moyenne(axes.map((x) => x.depart)),
    cible: moyenne(axes.map((x) => x.cible)),
    avancement: tdb.avancementGlobalAnnuel, // N14
    taux: tdb.tauxGlobalAnnuel,             // N27
  };
  return { axes, global };
}

// ——— Bilans trimestriels ———
export function syntheseBilans(etat, tdb = tableauDeBord(etat)) {
  return [0, 1, 2, 3].map((t) => {
    const ms = [3 * t, 3 * t + 1, 3 * t + 2].map((m) => tdb.syntheses[m]);
    return {
      axes: AXES.map((_, a) => ({
        avancement: moyenne(ms.map((s) => s.axes[a].avancement)),
        taux: moyenne(ms.map((s) => s.axes[a].taux)),
      })),
      global: {
        avancement: moyenne(ms.map((s) => s.total.avancement)),
        taux: moyenne(ms.map((s) => s.total.taux)),
      },
    };
  });
}

// Priorité en vigueur pour un trimestre : celle du bilan précédent si elle est remplie, sinon celle du diagnostic.
export function prioriteTrimestre(etat, t) {
  return AXES.map((_, a) => {
    if (t > 0) {
      const p = etat.bilans[t - 1].axes[a].priorite;
      if (p) return p;
    }
    return etat.diagnostic.priorite[a] || '';
  });
}

// ——— Onglet Export ———
export const ENTETES_EXPORT_A = [
  'Mois n°', 'Mois',
  'Avanc. Spirituel', 'Avanc. Quotient émoti', 'Avanc. Développement ', 'Avanc. Compétences mi', 'Avanc. Compétences mé',
  'Avanc. Compétences co', 'Avanc. Famille et rel', 'Avanc. Finances', 'Avanc. Hygiène de vie',
  'Taux Spirituel', 'Taux Quotient émoti', 'Taux Développement ', 'Taux Compétences mi', 'Taux Compétences mé',
  'Taux Compétences co', 'Taux Famille et rel', 'Taux Finances', 'Taux Hygiène de vie',
  'Objectifs saisis', 'Objectifs atteints', 'Objectifs en retard', "Taux d'atteinte global", 'Avancement global',
  'Note moyenne', 'Entretiens', 'Observance habitudes', 'Axes sans objectif',
];
export const ENTETES_EXPORT_B = [
  'Nom', 'Dernier entretien', 'Prochain RDV',
  'Départ Spirituel', 'Départ Quotient émo', 'Départ Développemen', 'Départ Compétences ', 'Départ Compétences ',
  'Départ Compétences ', 'Départ Famille et r', 'Départ Finances', 'Départ Hygiène de v',
  'Juin Spirituel', 'Juin Quotient émo', 'Juin Développemen', 'Juin Compétences ', 'Juin Compétences ',
  'Juin Compétences ', 'Juin Famille et r', 'Juin Finances', 'Juin Hygiène de v',
  'Déc. Spirituel', 'Déc. Quotient émo', 'Déc. Développemen', 'Déc. Compétences ', 'Déc. Compétences ',
  'Déc. Compétences ', 'Déc. Famille et r', 'Déc. Finances', 'Déc. Hygiène de v',
];

const NOMS_MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

export function lignesExport(etat, tdb = tableauDeBord(etat), diag = syntheseDiagnostic(etat)) {
  const blocA = tdb.syntheses.map((s, m) => [
    m + 1, NOMS_MOIS[m],
    ...s.axes.map((a) => a.avancement),
    ...s.axes.map((a) => a.taux),
    s.total.saisis, s.total.atteints, s.total.retard, s.total.taux, s.total.avancement, s.total.note,
    tdb.indicateurs.entretiens[m], tdb.indicateurs.observance[m], tdb.indicateurs.sansObjectif[m],
  ]);
  const r = resumeEntretiens(etat);
  const blocB = [
    etat.fiche.nom || null, r.dernier, r.prochain,
    ...diag.map((x) => x.depart), ...diag.map((x) => x.juin), ...diag.map((x) => x.dec),
  ];
  return { blocA, blocB };
}

// ——— Tout le calcul d'un coup (utilisé par l'interface) ———
export function calculer(etat) {
  const tdb = tableauDeBord(etat);
  const diag = syntheseDiagnostic(etat);
  return {
    tdb, diag,
    vision: syntheseVision(etat, tdb, diag),
    bilans: syntheseBilans(etat, tdb),
    entretiens: resumeEntretiens(etat),
  };
}

// Semaine de l'année 2027 qui contient une date (index 0 à 51), bornée au début et à la fin de l'année.
export function semaineDe(dateIso) {
  if (dateIso < SEMAINES[0].iso) return { index: 0, avant: true, apres: false };
  for (let i = SEMAINES.length - 1; i >= 0; i -= 1) {
    if (dateIso >= SEMAINES[i].iso) {
      const fin = new Date(Date.UTC(2027, 0, 4 + 7 * i + 6)).toISOString().slice(0, 10);
      return { index: i, avant: false, apres: dateIso > fin };
    }
  }
  return { index: 0, avant: true, apres: false };
}

// Mois « en cours » pour l'appli : janvier avant 2027, décembre après.
export function moisCourant(dateIso) {
  if (dateIso < '2027-01-01') return { mois: 0, avant: true, apres: false };
  if (dateIso > '2027-12-31') return { mois: 11, avant: false, apres: true };
  return { mois: Number(dateIso.slice(5, 7)) - 1, avant: false, apres: false };
}

export { NOTE_KEYS };
