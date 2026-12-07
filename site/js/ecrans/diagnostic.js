// Diagnostic : 46 critères notés de 1 à 10 (décimales permises), départ / juin / décembre, leader et mentor, cible.
import { h, icone } from '../dom.js';
import { etat, calcul, vivant, changer, uid } from '../contexte.js';
import { AXES, CRITERES, PRIORITES } from '../model.js';
import { formatNote, formatEcart, typo } from '../format.js';
import { pointAxe, segment, groupeBoutons, tableau } from '../ui.js';
import { radar } from '../charts.js';
import { naviguer } from '../app-etat.js';

const ui = { periode: 'depart', qui: 'Leader' };

function cle() {
  if (ui.periode === 'cible') return null;
  return `${ui.periode}${ui.qui}`;
}

function lireNote(i) {
  const d = etat().diagnostic;
  return ui.periode === 'cible' ? d.cible[i] : d.notes[cle()][i];
}
function ecrireNote(i, v) {
  const d = etat().diagnostic;
  if (ui.periode === 'cible') d.cible[i] = v; else d.notes[cle()][i] = v;
}

function controleNote(i) {
  const c = CRITERES[i];
  const ident = uid('cr');
  const err = h('p', { class: 'erreur-champ', hidden: true });
  const exacte = h('input', {
    id: `${ident}-n`, class: 'saisie note-exacte', type: 'text', inputmode: 'decimal', autocomplete: 'off',
    value: lireNote(i) === null ? '' : formatNote(lireNote(i)),
    'aria-label': `${typo(c.nom)} : note exacte sur 10`,
    oninput: (ev) => {
      const brut = ev.target.value.trim().replace(',', '.');
      if (brut === '') { ecrireNote(i, null); err.hidden = true; exacte.removeAttribute('aria-invalid'); changer(); groupe.synchroniser(); return; }
      const v = Number(brut);
      if (!Number.isFinite(v) || v < 0 || v > 10) { err.textContent = 'Une note entre 0 et 10 (ex. 6,5).'; err.hidden = false; exacte.setAttribute('aria-invalid', 'true'); return; }
      err.hidden = true; exacte.removeAttribute('aria-invalid');
      ecrireNote(i, v); changer(); groupe.synchroniser();
    },
  });
  const champGroupe = groupeBoutons({
    label: typo(c.nom), etiquetteVisible: false, cls: 'notes10',
    options: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    libelles: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ t: String(n), aria: `${n} sur 10` })),
    get: () => lireNote(i), set: (v) => { ecrireNote(i, v); },
    apresChangement: (v) => { exacte.value = v === null ? '' : String(v); err.hidden = true; exacte.removeAttribute('aria-invalid'); },
  });
  const groupe = champGroupe.querySelector('.choix');
  const commentaire = ui.periode === 'cible' ? h('div', { class: 'champ', style: { 'margin-top': '10px' } },
    h('label', { for: `${ident}-c` }, 'Commentaire'),
    h('textarea', {
      id: `${ident}-c`, class: 'saisie court', rows: 2, maxlength: 5000,
      oninput: (ev) => { etat().diagnostic.commentaire[i] = ev.target.value; changer(); },
    }, etat().diagnostic.commentaire[i])) : null;
  return h('div', { class: 'critere' },
    h('div', { class: 'critere-tete' }, h('span', { class: 'critere-nom', id: `${ident}-t` }, typo(c.nom)), exacte),
    champGroupe, err, commentaire);
}

function compteur() {
  return vivant(h('p', { class: 'compteur', 'aria-live': 'polite' }), (el) => {
    const n = CRITERES.filter((_, i) => lireNote(i) !== null).length;
    const qui = ui.qui === 'Leader' ? 'moi' : 'mon mentor';
    const lib = { depart: `Départ, ${qui}`, juin: `Juin, ${qui}`, dec: `Décembre, ${qui}`, cible: 'Cible fin 2027' }[ui.periode];
    el.textContent = `${lib} : ${n} critère${n > 1 ? 's' : ''} noté${n > 1 ? 's' : ''} sur 46`;
  });
}

export function ecranDiagnostic() {
  const racine = h('div');
  racine.append(h('h1', { class: 'titre-ecran' }, 'Diagnostic'));
  racine.append(h('p', { class: 'chapeau' }, 'Note chaque critère de 1 à 10 : 1 = très faible, 5 = correct, 10 = exemplaire. Fais-le en janvier, puis en juin et en décembre, toi et ton mentor.'));

  const rerendre = () => naviguer('#/diagnostic', { remplacer: true, forcer: true, garderDefilement: true });
  const outils = h('div', { class: 'barre-outils' },
    segment({ label: 'Période', options: ['depart', 'juin', 'dec', 'cible'], libelles: ['Départ', 'Juin', 'Déc.', 'Cible'], get: () => ui.periode, set: (v) => { ui.periode = v; rerendre(); } }),
    ui.periode !== 'cible'
      ? segment({ label: 'Qui note', options: ['Leader', 'Mentor'], libelles: ['Moi', 'Mon mentor'], get: () => ui.qui, set: (v) => { ui.qui = v; rerendre(); } })
      : null,
    compteur());
  racine.append(outils);

  const liste = h('div');
  AXES.forEach((nom, a) => {
    const idx = CRITERES.map((c, i) => (c.axe === a ? i : -1)).filter((i) => i >= 0);
    const resume = vivant(h('span', { class: 'axe-resume' }), (el) => {
      const n = idx.filter((i) => lireNote(i) !== null).length;
      el.textContent = `${n}/${idx.length} noté${n > 1 ? 's' : ''}`;
    });
    liste.append(h('details', { class: 'axe', open: a === 0 ? true : null },
      h('summary', null, pointAxe(a), h('span', null, h('span', { class: 'axe-nom' }, typo(nom)), resume)),
      h('div', { class: 'axe-corps' }, idx.map(controleNote))));
  });
  racine.append(liste);

  // Synthèse par axe
  const synth = h('div');
  vivant(synth, (el) => {
    const d = calcul().diag;
    const x = el.querySelector('.defile-x')?.scrollLeft || 0;
    el.replaceChildren(tableau({
      titre: 'Synthèse par axe (moyenne des critères évalués)',
      colonnes: [{ t: 'Axe' }, { t: 'Départ (janv.)' }, { t: 'Mi-année (juin)' }, { t: 'Fin d’année (déc.)' }, { t: 'Actuel' }, { t: 'Cible fin 2027' }, { t: 'Écart à la cible' }],
      lignes: AXES.map((n, a) => ({
        tete: [pointAxe(a), typo(n)],
        cellules: [d[a].depart, d[a].juin, d[a].dec, d[a].actuel, d[a].cible].map((v) => ({ t: formatNote(v), cls: v === null ? 'vide' : null }))
          .concat([{ t: formatEcart(d[a].ecart), cls: d[a].ecart === null ? 'vide' : null }]),
      })),
    }));
    const t = el.querySelector('.defile-x');
    if (t) t.scrollLeft = x;
  });
  racine.append(h('section', { class: 'carte section' }, synth,
    h('p', { class: 'discret', style: { 'margin-top': '10px' } }, 'Départ, Juin et Déc. : moyenne de toutes les notes de l’axe, les tiennes et celles de ton mentor. Actuel = la dernière évaluation renseignée.')));

  // Priorité du trimestre
  const e = etat();
  const compteHaute = vivant(h('p', { class: 'compteur', style: { 'margin-bottom': '8px' } }), (el) => {
    const n = etat().diagnostic.priorite.filter((p) => p === 'Haute').length;
    el.textContent = `${n} axe${n > 1 ? 's' : ''} en priorité haute (conseillé : 3 ou 4).`;
  });
  racine.append(h('section', { class: 'carte section', 'aria-labelledby': 'prio-t' },
    h('h2', { id: 'prio-t', style: { 'margin-bottom': '6px' } }, 'Priorité du trimestre'),
    h('p', { class: 'discret', style: { 'margin-bottom': '10px' } }, 'Pas plus de 3 ou 4 axes en priorité haute par trimestre, pour que les objectifs soient réellement tenus. À partir du T2, la priorité choisie dans le bilan du trimestre précédent prend le relais.'),
    compteHaute,
    h('div', { class: 'priorites' }, AXES.map((n, a) => h('div', { class: 'priorite-ligne' },
      h('span', { class: 'nom' }, pointAxe(a), typo(n)),
      groupeBoutons({ label: `Priorité : ${typo(n)}`, etiquetteVisible: false, options: PRIORITES, get: () => e.diagnostic.priorite[a] || null, set: (v) => { e.diagnostic.priorite[a] = v || ''; } }))))));

  // Radar
  const rad = h('div');
  vivant(rad, (el) => {
    const d = calcul().diag;
    el.replaceChildren(radar([
      { nom: 'Départ', valeurs: d.map((x) => x.depart), couleur: '--serie-depart', pointille: true },
      { nom: 'Actuel', valeurs: d.map((x) => x.actuel), couleur: '--serie-actuel', remplir: true, epais: true },
      { nom: 'Cible', valeurs: d.map((x) => x.cible), couleur: '--serie-cible' },
    ], { titre: 'Radar du diagnostic : départ, actuel et cible par axe' }));
  });
  racine.append(h('section', { class: 'carte section', 'aria-labelledby': 'rad-t' },
    h('h2', { id: 'rad-t', style: { 'margin-bottom': '8px' } }, 'Radar'), rad));
  return { titre: 'Diagnostic', noeud: racine, retour: '#/plus' };
}

export { icone };
