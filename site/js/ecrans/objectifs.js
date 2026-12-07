// Objectifs du mois : 9 axes repliables (priorité haute en premier), 3 objectifs par axe, synthèse et bilan.
import { h, icone, typoFr } from '../dom.js';
import { etat, calcul, vivant, changer, aujourdhui } from '../contexte.js';
import { moisCourant, prioriteTrimestre } from '../calc.js';
import { AXES, MOIS, MOIS_COURTS, STATUTS } from '../model.js';
import { reporterObjectifs } from '../operations.js';
import { formatPct, formatNote, moisMinuscule, deMois, typo } from '../format.js';
import { champTexte, champDate, champListe, groupeBoutons, curseurAvancement, pointAxe, tableau } from '../ui.js';
import { confirmer, annoncer } from '../dialogues.js';
import { naviguer } from '../app-etat.js';

const rempli = (t) => typeof t === 'string' && t.trim() !== '';

function resumeAxe(s) {
  if (s.saisis === 0) return ['Aucun objectif'];
  const parts = [`${s.saisis} objectif${s.saisis > 1 ? 's' : ''}`, `${s.atteints} atteint${s.atteints > 1 ? 's' : ''}`];
  if (s.avancement !== null) parts.push(`avancement ${formatPct(s.avancement)}`);
  if (s.retard) parts.push(`${s.retard} en retard`);
  return parts;
}

function blocObjectif(m, a, k) {
  const o = () => etat().mois[m].objectifs[a][k];
  const plus = h('details', { class: 'plus-details' },
    h('summary', null, 'Plan d’action, indicateur, commentaire'),
    h('div', { class: 'plus-corps' },
      champTexte({ label: 'Plan d’action', long: true, court: true, get: () => o().plan, set: (v) => { o().plan = v; } }),
      champTexte({ label: 'Indicateur de réussite', get: () => o().indicateur, set: (v) => { o().indicateur = v; } }),
      champTexte({ label: 'Commentaire / bilan', long: true, court: true, get: () => o().commentaire, set: (v) => { o().commentaire = v; } })));
  const details = h('div', { class: 'objectif-details' },
    h('div', { class: ['ligne-champs', 'champs-statut'] },
      champListe({ label: 'Statut', options: STATUTS, get: () => o().statut, set: (v) => { o().statut = v; } }),
      champDate({ label: 'Échéance', get: () => o().echeance, set: (v) => { o().echeance = v; } })),
    h('div', { style: { 'margin-top': '14px' } }, curseurAvancement({ label: 'Avancement', get: () => o().avancement, set: (v) => { o().avancement = v; } })),
    h('div', { style: { 'margin-top': '10px' } }, groupeBoutons({
      label: 'Note (1-5)', options: [1, 2, 3, 4, 5], cls: 'notes5',
      libelles: [1, 2, 3, 4, 5].map((n) => ({ t: String(n), aria: `Note ${n} sur 5` })),
      get: () => o().note, set: (v) => { o().note = v; },
    })),
    h('p', { class: 'discret', style: { 'margin-top': '4px' } }, '1 = très en dessous de l’attendu, 3 = conforme, 5 = très au-dessus.'),
    plus);
  vivant(details, (el) => { el.hidden = !rempli(o().objectif); });
  const aide = h('p', { class: 'discret', style: { 'margin-top': '6px' } }, 'Écris l’objectif : le statut, l’échéance, l’avancement et la note apparaîtront.');
  vivant(aide, (el) => { el.hidden = rempli(o().objectif); });
  return h('div', { class: 'objectif' },
    champTexte({ label: `Objectif ${k + 1}`, long: true, court: true, max: 600, get: () => o().objectif, set: (v) => { o().objectif = v; } }),
    aide, details);
}

function syntheseAxe(m, a) {
  const cell = (l, f) => {
    const v = h('div', { class: 'v' });
    vivant(v, (el) => { el.textContent = typoFr(f(calcul().tdb.syntheses[m].axes[a])); });
    return h('div', v, h('div', { class: 'l' }, l));
  };
  return h('div', { class: 'synthese-axe', 'aria-label': `Synthèse ${typo(AXES[a])}` },
    cell('Objectifs saisis', (s) => String(s.saisis)),
    cell('Atteints', (s) => String(s.atteints)),
    cell('Taux d’atteinte', (s) => formatPct(s.taux)),
    cell('Avancement moyen', (s) => formatPct(s.avancement)),
    cell('Note moyenne', (s) => formatNote(s.note)),
    cell('En retard', (s) => String(s.retard)));
}

export function ecranObjectifs(params) {
  const e = etat();
  const today = aujourdhui();
  const mc = moisCourant(today);
  let m = Number(params[0]) - 1;
  if (!(m >= 0 && m <= 11)) m = mc.mois;
  const t = Math.floor(m / 3);
  const prio = prioriteTrimestre(e, t);
  const ordre = [...AXES.keys()].sort((x, y) => {
    const r = (p) => (p === 'Haute' ? 0 : p === 'Moyenne' ? 1 : 2);
    return r(prio[x]) - r(prio[y]) || x - y;
  });

  const racine = h('div');
  racine.append(h('h1', { class: 'titre-ecran' }, `Objectifs ${deMois(m)}`));

  const sel = h('nav', { class: 'selecteur-mois', 'aria-label': 'Choisir le mois' },
    MOIS_COURTS.map((mo, i) => {
      const a = h('a', { href: `#/objectifs/${i + 1}`, 'aria-current': i === m ? 'page' : null, 'aria-label': `${MOIS[i]} 2027` },
        mo);
      vivant(a, (el) => {
        const n = calcul().tdb.syntheses[i].total.saisis;
        const pt = el.querySelector('.mini');
        if (n > 0 && !pt) el.append(h('span', { class: 'mini', 'aria-hidden': 'true' }));
        if (n === 0 && pt) pt.remove();
      });
      return a;
    }));
  racine.append(sel);
  requestAnimationFrame(() => sel.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }));

  if (mc.avant && m === 0) {
    racine.append(h('div', { class: 'alerte-bandeau neutre' }, h('p', 'L’année commence le lundi 4 janvier : prépare ta fiche, ton diagnostic et ta vision. Tu peux déjà écrire tes objectifs de janvier.')));
  }

  // Synthèse du mois en tête
  const total = () => calcul().tdb.syntheses[m].total;
  const ch = (l, f, moyen) => {
    const v = h('span', { class: ['valeur', moyen && 'moyen'] });
    vivant(v, (el) => { el.textContent = typoFr(f(total())); });
    return h('div', { class: 'chiffre' }, v, h('span', { class: 'libelle' }, l));
  };
  racine.append(h('section', { class: 'carte', 'aria-label': `Synthèse ${deMois(m)}` },
    h('div', { class: 'chiffres' },
      ch('Objectifs saisis', (s) => String(s.saisis)),
      ch('Atteints', (s) => String(s.atteints)),
      ch('En retard', (s) => String(s.retard)),
      ch('Taux d’atteinte', (s) => formatPct(s.taux), true),
      ch('Avancement moyen', (s) => formatPct(s.avancement), true),
      ch('Note moyenne', (s) => formatNote(s.note), true))));

  const hautes = ordre.filter((a) => prio[a] === 'Haute').length;
  racine.append(h('p', { class: 'discret', style: { margin: '18px 2px 10px' } },
    hautes ? `Axes en priorité haute ce trimestre en premier (${hautes}). Jusqu’à 3 objectifs par axe ; un objectif compte dès que son texte est écrit.` : 'Jusqu’à 3 objectifs par axe ; un objectif compte dès que son texte est écrit.'));

  const liste = h('div');
  for (const a of ordre) {
    const resume = h('span', { class: 'axe-resume' });
    vivant(resume, (el) => { el.textContent = typoFr(resumeAxe(calcul().tdb.syntheses[m].axes[a]).join(', ')); });
    const d = h('details', { class: 'axe', open: prio[a] === 'Haute' && calcul().tdb.syntheses[m].axes[a].saisis > 0 ? true : null },
      h('summary', null,
        pointAxe(a),
        h('span', { style: { 'min-width': 0 } },
          h('span', { class: 'axe-nom' }, typo(AXES[a])), ' ',
          prio[a] === 'Haute' ? h('span', { class: 'badge haute' }, 'Priorité haute') : null,
          resume)),
      h('div', { class: 'axe-corps' },
        [0, 1, 2].map((k) => blocObjectif(m, a, k)),
        syntheseAxe(m, a)));
    liste.append(d);
  }
  racine.append(liste);

  // Tableau de synthèse du mois (comme dans l'onglet du classeur)
  const tab = h('div');
  vivant(tab, (el) => {
    const s = calcul().tdb.syntheses[m];
    const x = el.querySelector('.defile-x')?.scrollLeft || 0;
    const ligne = (v) => [
      { t: String(v.saisis) }, { t: String(v.atteints) }, { t: formatPct(v.taux) }, { t: formatPct(v.avancement) }, { t: formatNote(v.note) }, { t: String(v.retard) },
    ];
    el.replaceChildren(tableau({
      titre: `Synthèse ${deMois(m)}`,
      colonnes: [{ t: 'Axe' }, { t: 'Objectifs saisis' }, { t: 'Objectifs atteints' }, { t: 'Taux d’atteinte' }, { t: 'Avancement moyen' }, { t: 'Note moyenne' }, { t: 'Objectifs en retard' }],
      lignes: [
        ...AXES.map((_, a) => ({ tete: [pointAxe(a), typo(AXES[a])], cellules: ligne(s.axes[a]) })),
        { tete: 'Total / moyenne', cls: 'total', cellules: ligne(s.total) },
      ],
    }));
    const d = el.querySelector('.defile-x');
    if (d) d.scrollLeft = x;
  });
  racine.append(h('section', { class: 'carte section' }, tab));

  // Bilan du mois
  const b = () => etat().mois[m].bilan;
  racine.append(h('section', { class: 'carte section', 'aria-labelledby': 'bilan-t' },
    h('h2', { id: 'bilan-t', style: { 'margin-bottom': '14px' } }, `Bilan ${deMois(m)}`),
    champTexte({ label: 'Points forts', long: true, get: () => b().forts, set: (v) => { b().forts = v; } }),
    champTexte({ label: 'Points à améliorer', long: true, get: () => b().ameliorer, set: (v) => { b().ameliorer = v; } }),
    champTexte({ label: 'Engagements pour le mois suivant', long: true, get: () => b().engagements, set: (v) => { b().engagements = v; } })));

  // Reporter
  if (m < 11) {
    racine.append(h('section', { class: 'section' },
      h('div', { class: 'boutons' },
        h('button', {
          type: 'button', class: 'bouton',
          onclick: async () => {
            const ok = await confirmer({
              titre: `Reporter en ${moisMinuscule(m + 1)} ?`,
              texte: `Les objectifs ${deMois(m)} ni atteints ni abandonnés seront recopiés en ${moisMinuscule(m + 1)}, dans les cases libres du même axe, avec leur plan et leur avancement. Rien n’est effacé.`,
              ok: 'Reporter',
            });
            if (!ok) return;
            const r = reporterObjectifs(etat(), m);
            changer();
            if (r.reportes === 0 && r.sansPlace === 0) annoncer('Rien à reporter : tout est atteint, abandonné ou déjà reporté.');
            else {
              annoncer(`${r.reportes} objectif${r.reportes > 1 ? 's' : ''} reporté${r.reportes > 1 ? 's' : ''} en ${moisMinuscule(m + 1)}${r.sansPlace ? `, ${r.sansPlace} sans place libre` : ''}.`);
              naviguer(`#/objectifs/${m + 2}`);
            }
          },
        }, icone('suivant'), `Reporter les objectifs non atteints en ${moisMinuscule(m + 1)}`))));
  }
  return { titre: `Objectifs ${deMois(m)}`, noeud: racine, retour: null };
}
