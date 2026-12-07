// Opérations pures sur le dossier (testées sous Node).
import { objectifVide } from './model.js';

const rempli = (t) => typeof t === 'string' && t.trim() !== '';

// Reporter au mois suivant les objectifs saisis ni atteints ni abandonnés (dans les cases libres du même axe).
export function reporterObjectifs(e, m) {
  if (m >= 11) return { reportes: 0, sansPlace: 0 };
  let reportes = 0, sansPlace = 0;
  for (let a = 0; a < 9; a += 1) {
    const suivant = e.mois[m + 1].objectifs[a];
    for (const o of e.mois[m].objectifs[a]) {
      if (!rempli(o.objectif) || o.statut === 'Atteint' || o.statut === 'Abandonné') continue;
      if (suivant.some((x) => x.objectif.trim() === o.objectif.trim())) continue;
      const libre = suivant.findIndex((x) => !rempli(x.objectif));
      if (libre < 0) { sansPlace += 1; continue; }
      suivant[libre] = {
        ...objectifVide(),
        objectif: o.objectif, plan: o.plan, indicateur: o.indicateur,
        avancement: o.avancement,
        statut: o.avancement ? 'En cours' : 'Non commencé',
      };
      reportes += 1;
    }
  }
  return { reportes, sansPlace };
}
