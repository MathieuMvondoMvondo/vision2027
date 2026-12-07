// Ma vision 2027 (cap de l'année par axe) et Bilans trimestriels + bilan annuel.
import { h, typoFr } from '../dom.js';
import { etat, calcul, vivant } from '../contexte.js';
import { AXES, PRIORITES, DECISIONS, DECISIONS_2028 } from '../model.js';
import { formatPct, formatNote, typo } from '../format.js';
import { champTexte, champListe, groupeBoutons, pointAxe, segment } from '../ui.js';
import { naviguer } from '../app-etat.js';

function mesure(libelle, f) {
  const v = h('div', { class: 'v' });
  vivant(v, (el) => { el.textContent = typoFr(f()); });
  return h('div', v, h('div', { class: 'l' }, libelle));
}

export function ecranVision() {
  const e = etat();
  const racine = h('div');
  racine.append(h('h1', { class: 'titre-ecran' }, 'Ma vision 2027'));
  racine.append(h('p', { class: 'chapeau' }, 'Où veux-tu être fin 2027, axe par axe ? Écris-le en janvier et relis-le chaque trimestre. Départ et cible viennent de ton diagnostic ; l’avancement et le taux se calculent sur l’année.'));
  const grille = h('div', { class: 'grille-cartes' });
  AXES.forEach((nom, a) => {
    const v = e.vision[a];
    grille.append(h('section', { class: 'carte', 'aria-labelledby': `vis-${a}` },
      h('div', { class: 'carte-axe-tete' }, pointAxe(a), h('h2', { id: `vis-${a}` }, typo(nom))),
      champTexte({ label: 'Vision de l’année (où je veux être fin 2027)', long: true, get: () => v.vision, set: (x) => { v.vision = x; } }),
      champTexte({ label: 'Indicateur annuel', get: () => v.indicateur, set: (x) => { v.indicateur = x; } }),
      h('div', { class: 'mesures' },
        mesure('Départ /10', () => formatNote(calcul().vision.axes[a].depart)),
        mesure('Cible /10', () => formatNote(calcul().vision.axes[a].cible)),
        mesure('Avancement moyen', () => formatPct(calcul().vision.axes[a].avancement)),
        mesure('Taux d’atteinte', () => formatPct(calcul().vision.axes[a].taux))),
      champTexte({ label: 'Commentaire annuel', long: true, court: true, get: () => v.commentaire, set: (x) => { v.commentaire = x; } })));
  });
  grille.append(h('section', { class: 'carte', 'aria-labelledby': 'vis-g' },
    h('div', { class: 'carte-axe-tete' }, h('h2', { id: 'vis-g' }, 'Global')),
    h('div', { class: 'mesures', style: { margin: 0 } },
      mesure('Départ /10', () => formatNote(calcul().vision.global.depart)),
      mesure('Cible /10', () => formatNote(calcul().vision.global.cible)),
      mesure('Avancement moyen', () => formatPct(calcul().vision.global.avancement)),
      mesure('Taux d’atteinte', () => formatPct(calcul().vision.global.taux))),
    h('p', { class: 'discret', style: { 'margin-top': '10px' } }, 'Moyenne des neuf axes.')));
  racine.append(grille);
  return { titre: 'Ma vision 2027', noeud: racine, retour: '#/plus' };
}

const TRIMESTRES = ['T1 (janvier – mars)', 'T2 (avril – juin)', 'T3 (juillet – septembre)', 'T4 (octobre – décembre)'];

function bilanTrimestre(racine, t) {
  const e = etat();
  const b = e.bilans[t];
  racine.append(h('div', { class: 'regle' }, h('strong', 'La règle : '), '3 ou 4 axes en priorité haute par trimestre, les autres en veille. C’est ainsi que les objectifs sont réellement tenus.'));
  racine.append(h('section', { class: 'carte', 'aria-labelledby': 'bt-g' },
    h('div', { class: 'carte-tete' }, h('h2', { id: 'bt-g' }, `Global du ${TRIMESTRES[t].split(' ')[0]}`)),
    h('div', { class: 'mesures deux', style: { margin: 0 } },
      mesure('Avancement moyen', () => formatPct(calcul().bilans[t].global.avancement)),
      mesure('Taux d’atteinte', () => formatPct(calcul().bilans[t].global.taux))),
    vivant(h('p', { class: 'compteur', style: { 'margin-top': '12px' } }), (el) => {
      const n = b.axes.filter((x) => x.priorite === 'Haute').length;
      el.textContent = typoFr(`Priorité haute choisie pour le trimestre suivant : ${n} axe${n > 1 ? 's' : ''}${n > 4 ? ' (c’est beaucoup : vise 3 ou 4)' : ''}.`);
    })));
  const grille = h('div', { class: 'grille-cartes section', style: { 'margin-top': '12px' } });
  AXES.forEach((nom, a) => {
    const x = b.axes[a];
    grille.append(h('section', { class: 'carte', 'aria-labelledby': `bt-${a}` },
      h('div', { class: 'carte-axe-tete' }, pointAxe(a), h('h2', { id: `bt-${a}` }, typo(nom))),
      h('div', { class: 'mesures deux', style: { 'margin-top': 0 } },
        mesure('Avancement moyen', () => formatPct(calcul().bilans[t].axes[a].avancement)),
        mesure('Taux d’atteinte', () => formatPct(calcul().bilans[t].axes[a].taux))),
      groupeBoutons({ label: 'Priorité du trimestre suivant', options: PRIORITES, get: () => x.priorite || null, set: (v) => { x.priorite = v || ''; } }),
      champTexte({ label: 'Ce qui a fonctionné', long: true, court: true, cls: 'espace-haut', get: () => x.fonctionne, set: (v) => { x.fonctionne = v; } }),
      champTexte({ label: 'À ajuster', long: true, court: true, get: () => x.ajuster, set: (v) => { x.ajuster = v; } }),
      champListe({ label: 'Décision', options: DECISIONS, get: () => x.decision, set: (v) => { x.decision = v; } })));
  });
  racine.append(grille);
  racine.append(h('section', { class: 'carte section', 'aria-labelledby': 'bt-txt' },
    h('h2', { id: 'bt-txt', style: { 'margin-bottom': '14px' } }, 'Le trimestre en quelques mots'),
    champTexte({ label: 'Victoires du trimestre', long: true, get: () => b.victoires, set: (v) => { b.victoires = v; } }),
    champTexte({ label: 'Difficultés majeures', long: true, get: () => b.difficultes, set: (v) => { b.difficultes = v; } }),
    champTexte({ label: 'Engagements pour le trimestre suivant', long: true, get: () => b.engagements, set: (v) => { b.engagements = v; } })));
}

function bilanAnnuel(racine) {
  const b = etat().bilanAnnuel;
  racine.append(h('section', { class: 'carte', 'aria-labelledby': 'ba-t' },
    h('h2', { id: 'ba-t', style: { 'margin-bottom': '14px' } }, 'Bilan annuel 2027'),
    champTexte({ label: 'Ce qui a changé dans ma vie cette année', long: true, get: () => b.change, set: (v) => { b.change = v; } }),
    champTexte({ label: 'Axes où la vision est atteinte', long: true, get: () => b.atteints, set: (v) => { b.atteints = v; } }),
    champTexte({ label: 'Axes à reprendre en 2028', long: true, get: () => b.reprendre, set: (v) => { b.reprendre = v; } }),
    champTexte({ label: 'Leçons et gratitude', long: true, get: () => b.lecons, set: (v) => { b.lecons = v; } }),
    champListe({ label: 'Décision d’accompagnement pour 2028', options: DECISIONS_2028, get: () => b.decision, set: (v) => { b.decision = v; } })));
}

export function ecranBilans(params) {
  const vues = ['t1', 't2', 't3', 't4', 'annuel'];
  const vue = vues.includes(params[0]) ? params[0] : 't1';
  const racine = h('div');
  racine.append(h('h1', { class: 'titre-ecran' }, 'Bilans'));
  racine.append(h('p', { class: 'chapeau' }, 'À remplir fin mars, juin, septembre et décembre. L’avancement et le taux sont calculés : moyenne des trois mois du trimestre.'));
  racine.append(h('div', { style: { 'margin-bottom': '16px' } }, segment({
    label: 'Trimestre', options: vues, libelles: ['T1', 'T2', 'T3', 'T4', 'Année'],
    get: () => vue, set: (v) => naviguer(`#/bilans/${v}`, { remplacer: true }),
  })));
  if (vue === 'annuel') bilanAnnuel(racine);
  else {
    const t = Number(vue[1]) - 1;
    racine.append(h('h2', { class: 'titre-section' }, `Bilan du ${TRIMESTRES[t]}`));
    bilanTrimestre(racine, t);
  }
  return { titre: 'Bilans', noeud: racine, retour: '#/plus' };
}
