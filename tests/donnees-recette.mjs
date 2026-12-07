// Jeux de données des tests : la recette chiffrée du § 4 du cahier des charges.
import { etatVide, habitudeVide, entretienVide } from '../site/js/model.js';

export function etatRecette() {
  const e = etatVide();
  const spi = e.mois[0].objectifs[0];
  Object.assign(spi[0], { objectif: 'Prier 30 min', statut: 'Atteint', avancement: 1, note: 4 });
  Object.assign(spi[1], { objectif: 'Lire un chapitre', statut: 'En cours', avancement: 0.5, note: 3 });
  Object.assign(spi[2], { objectif: 'Jeûner', statut: 'En retard', avancement: 0.2, note: 2 });
  for (let i = 0; i < 5; i += 1) {
    e.diagnostic.notes.departLeader[i] = 4;
    e.diagnostic.notes.departMentor[i] = 6;
    e.diagnostic.cible[i] = 8;
  }
  const h = habitudeVide('h1');
  Object.assign(h, { nom: 'Prier le matin', axe: 'Spirituel', frequence: '7 fois par semaine' });
  h.semaines[0] = 1; h.semaines[1] = 1; h.semaines[2] = 0; h.semaines[3] = 1;
  e.habitudes.push(h);
  const r = entretienVide('e1');
  Object.assign(r, { date: '2027-01-12', type: 'Mensuel', format: 'Présentiel', duree: 60 });
  e.entretiens.push(r);
  return e;
}
