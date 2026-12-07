// Graphiques SVG faits main : radar du diagnostic, courbes mensuelles, grille axe × mois.
import { h, s } from './dom.js';
import { AXES_COURTS, MOIS_COURTS, AXES } from './model.js';
import { formatNote, formatPct, typo } from './format.js';
import { uid } from './contexte.js';

// Radar sur 10 : séries [{ valeurs: [9], cls, nom, pointille }]
export function radar(series, { titre = 'Radar du diagnostic' } = {}) {
  const L = 420, H = 320;
  const cxr = L / 2, cyr = H / 2 + 4;
  const r = 108;
  const n = 9;
  const angle = (i) => -Math.PI / 2 + (2 * Math.PI * i) / n;
  const pt = (i, v) => [cxr + Math.cos(angle(i)) * r * (v / 10), cyr + Math.sin(angle(i)) * r * (v / 10)];
  const c = cxr;
  const ident = uid('radar');
  const desc = series.map((se) => `${se.nom} : ${se.valeurs.map((v, i) => `${AXES_COURTS[i]} ${v === null ? 'non renseigné' : formatNote(v)}`).join(', ')}`).join('. ');
  const svg = s('svg', { viewBox: `0 0 ${L} ${H}`, class: 'graphe radar', role: 'img', 'aria-labelledby': `${ident}-t ${ident}-d` },
    s('title', { id: `${ident}-t` }, titre),
    s('desc', { id: `${ident}-d` }, desc));
  for (const niv of [2, 4, 6, 8, 10]) {
    const pts = Array.from({ length: n }, (_, i) => pt(i, niv).map((x) => x.toFixed(1)).join(',')).join(' ');
    svg.append(s('polygon', { points: pts, class: 'grille-ligne' }));
  }
  for (let i = 0; i < n; i += 1) {
    const [x, y] = pt(i, 10);
    svg.append(s('line', { x1: cxr, y1: cyr, x2: x.toFixed(1), y2: y.toFixed(1), class: 'grille-ligne' }));
    const [lx, ly] = pt(i, 11.9);
    const cos = Math.cos(angle(i));
    const ancre = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
    svg.append(s('text', { x: lx.toFixed(1), y: (ly + 4).toFixed(1), 'text-anchor': ancre, 'font-size': 14, 'font-weight': 600, style: { fill: `var(--encre-2)` } }, AXES_COURTS[i]));
  }
  svg.append(s('text', { x: cxr + 4, y: (cyr - r * 0.5 + 4).toFixed(1), 'font-size': 11, style: { fill: 'var(--encre-3)' } }, '5'));
  svg.append(s('text', { x: cxr + 4, y: (cyr - r + 12).toFixed(1), 'font-size': 11, style: { fill: 'var(--encre-3)' } }, '10'));
  for (const se of series) {
    if (se.valeurs.every((v) => v === null)) continue;
    const pts = se.valeurs.map((v, i) => pt(i, v ?? 0).map((x) => x.toFixed(1)).join(',')).join(' ');
    svg.append(s('polygon', {
      points: pts, fill: se.remplir ? 'var(--serie-actuel)' : 'none', 'fill-opacity': se.remplir ? 0.22 : null,
      stroke: `var(${se.couleur})`, 'stroke-width': se.epais ? 2.5 : 1.8, 'stroke-dasharray': se.pointille ? '5 4' : null, 'stroke-linejoin': 'round',
    }));
    se.valeurs.forEach((v, i) => {
      if (v === null) return;
      const [x, y] = pt(i, v);
      svg.append(s('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: se.epais ? 3.2 : 2.4, fill: `var(${se.couleur})` }));
    });
  }
  const legende = h('div', { class: 'legende', 'aria-hidden': 'true' },
    series.map((se) => h('span', h('i', { class: se.pointille ? 'pointille' : null, style: { '--c': `var(${se.couleur})` } }), se.nom)));
  return h('figure', { style: { margin: 0 } }, svg, legende);
}

// Courbes mensuelles (fractions 0 à 1) : [{ nom, valeurs: [12], couleur }]
export function courbes(series, { titre }) {
  const L = 360, H = 210, g = 40, d = 10, hh = 12, b = 26;
  const x = (m) => g + ((L - g - d) * m) / 11;
  const y = (v) => hh + (H - hh - b) * (1 - v);
  const ident = uid('courbe');
  const desc = series.map((se) => `${se.nom} : ${se.valeurs.map((v, m) => `${MOIS_COURTS[m]} ${formatPct(v, 'vide')}`).join(', ')}`).join('. ');
  const svg = s('svg', { viewBox: `0 0 ${L} ${H}`, class: 'graphe', role: 'img', 'aria-labelledby': `${ident}-t ${ident}-d` },
    s('title', { id: `${ident}-t` }, titre), s('desc', { id: `${ident}-d` }, desc));
  for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    svg.append(s('line', { x1: g, x2: L - d, y1: y(v), y2: y(v), class: 'grille-ligne' }));
    svg.append(s('text', { x: g - 6, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11 }, `${v * 100}\u00A0%`));
  }
  MOIS_COURTS.forEach((m, i) => {
    svg.append(s('text', { x: x(i), y: H - 6, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600 }, m.slice(0, 1)));
  });
  for (const se of series) {
    // Tracé par segments : un mois vide coupe la courbe (pas d'invention de valeur).
    let chemin = '';
    let enCours = false;
    se.valeurs.forEach((v, m) => {
      if (v === null) { enCours = false; return; }
      chemin += `${enCours ? 'L' : 'M'}${x(m).toFixed(1)} ${y(v).toFixed(1)} `;
      enCours = true;
    });
    if (chemin) svg.append(s('path', { d: chemin.trim(), fill: 'none', stroke: `var(${se.couleur})`, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': se.pointille ? '6 5' : null }));
    se.valeurs.forEach((v, m) => {
      if (v === null) return;
      svg.append(s('circle', { cx: x(m).toFixed(1), cy: y(v).toFixed(1), r: 3.8, fill: 'var(--surface)', stroke: `var(${se.couleur})`, 'stroke-width': 2.2 }));
    });
  }
  const vide = series.every((se) => se.valeurs.every((v) => v === null));
  const legende = h('div', { class: 'legende', 'aria-hidden': 'true' },
    series.map((se) => h('span', h('i', { class: se.pointille ? 'pointille' : null, style: { '--c': `var(${se.couleur})` } }), se.nom)));
  return h('figure', { style: { margin: 0 } }, svg, legende,
    vide ? h('p', { class: 'discret', style: { 'margin-top': '6px' } }, 'La courbe se dessinera dès tes premiers objectifs.') : null);
}

// Grille colorée : avancement par axe (lignes) et par mois (colonnes).
export function grilleChaleur(matrice, { titre }) {
  const ident = uid('chaleur');
  const grille = h('div', { class: 'carte-chaleur', role: 'img', 'aria-labelledby': ident });
  grille.append(h('span'));
  MOIS_COURTS.forEach((m) => grille.append(h('span', { class: 'tete', 'aria-hidden': 'true' }, m.slice(0, 1))));
  const resume = [];
  matrice.forEach((ligne, a) => {
    grille.append(h('span', { class: 'axe', 'aria-hidden': 'true' }, h('span', { class: 'point', style: { '--c': `var(--ax${a})` } }), AXES_COURTS[a]));
    ligne.forEach((v, m) => {
      grille.append(h('span', {
        class: ['case', v === null && 'vide'], 'aria-hidden': 'true',
        style: v === null ? { '--c': `var(--ax${a})` } : { '--c': `var(--ax${a})`, '--p': `${Math.round(15 + v * 85)}%` },
      }));
    });
    const rens = ligne.map((v, m) => (v === null ? null : `${MOIS_COURTS[m]} ${formatPct(v)}`)).filter(Boolean);
    resume.push(`${typo(AXES[a])} : ${rens.length ? rens.join(', ') : 'aucun objectif'}`);
  });
  return h('div', grille, h('p', { id: ident, class: 'vh' }, `${titre}. ${resume.join('. ')}`));
}
