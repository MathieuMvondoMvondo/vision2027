// Construction du DOM sans innerHTML : toute donnée devient un nœud texte.
// (La politique CSP « require-trusted-types-for 'script' » bloque de toute façon innerHTML.)

const SVG_NS = 'http://www.w3.org/2000/svg';

// Typographie française à l'affichage (jamais dans les données) : apostrophe courbe,
// espace insécable avant : ; ? ! » et après «, pour qu'aucune ponctuation ne commence une ligne.
export function typoFr(t) {
  return String(t).replace(/'/g, '\u2019').replace(/ ([:;?!\u00BB])/g, '\u00A0$1').replace(/\u00AB /g, '\u00AB\u00A0');
}

function ajouter(parent, enfants) {
  for (const e of enfants) {
    if (e === null || e === undefined || e === false) continue;
    if (Array.isArray(e)) ajouter(parent, e);
    else if (e instanceof Node) parent.appendChild(e);
    else parent.appendChild(document.createTextNode(typoFr(e)));
  }
}

function attribuer(el, attrs) {
  if (!attrs) return;
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.setAttribute('class', Array.isArray(v) ? v.filter(Boolean).join(' ') : v);
    else if (k === 'style') { for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val); }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'selected') el[k] = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
}

// h('div', { class: 'carte' }, 'texte', autreNoeud)
export function h(tag, attrs, ...enfants) {
  const el = document.createElement(tag);
  if (attrs && (attrs instanceof Node || typeof attrs !== 'object' || Array.isArray(attrs))) {
    ajouter(el, [attrs, ...enfants]);
    return el;
  }
  attribuer(el, attrs);
  ajouter(el, enfants);
  return el;
}

export function s(tag, attrs, ...enfants) {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.setAttribute('class', v);
      else if (k === 'style') { for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val); }
      else el.setAttribute(k, String(v));
    }
  }
  for (const e of enfants) {
    if (e === null || e === undefined || e === false) continue;
    if (e instanceof Node) el.appendChild(e);
    else el.appendChild(document.createTextNode(String(e)));
  }
  return el;
}

// ——— Icônes (tracés maison, 24 × 24, trait) ———
const TRACES = {
  accueil: ['M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6.5H9V21H4.5a1 1 0 0 1-1-1z'],
  objectifs: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z', 'M12 12.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z'],
  habitudes: ['M5 5h14a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 5 5z', 'M8 3v4M16 3v4M3.5 10h17', 'm8.5 15 2.3 2.2 4.7-4.7'],
  entretiens: ['M20.5 12a8.5 8.5 0 0 1-12.3 7.6L3.5 21l1.4-4.6A8.5 8.5 0 1 1 20.5 12z', 'M8.5 10.5h7M8.5 14h4.5'],
  plus: ['M5 7h14M5 12h14M5 17h14'],
  fiche: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
  diagnostic: ['M12 3 20.6 9.2l-3.3 10.3H6.7L3.4 9.2z', 'M12 8l4.2 3-1.6 5H9.4l-1.6-5z'],
  vision: ['M3 18.5h18', 'M7 18.5a5 5 0 0 1 10 0', 'M12 5.5V9M5.3 9.3l1.9 1.9M18.7 9.3l-1.9 1.9'],
  bilans: ['M7 4.5h10a1.5 1.5 0 0 1 1.5 1.5v13.5A1.5 1.5 0 0 1 17 21H7a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 7 4.5z', 'M9 3h6v3H9z', 'M9 11h6M9 14.5h6M9 18h3.5'],
  formation: ['M4.5 15.5V12a7.5 7.5 0 0 1 15 0v3.5', 'M4.5 14.5h2a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1zM19.5 14.5h-2a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1z'],
  guide: ['M12 6.5c-2-1.6-5-2.1-8.5-1.6v13.5c3.5-.5 6.5 0 8.5 1.6 2-1.6 5-2.1 8.5-1.6V4.9c-3.5-.5-6.5 0-8.5 1.6z', 'M12 6.5V20'],
  sauvegarde: ['M12 3.5v11', 'm7.5 10 4.5 4.5 4.5-4.5', 'M4 16.5V20h16v-3.5'],
  retour: ['m14.5 5.5-6.5 6.5 6.5 6.5'],
  suivant: ['m9.5 5.5 6.5 6.5-6.5 6.5'],
  chevron: ['m9 6 6 6-6 6'],
  fermer: ['M6 6l12 12M18 6 6 18'],
  ajouter: ['M12 5v14M5 12h14'],
  coche: ['m5 12.5 4.5 4.5L19 7.5'],
  croix: ['M7 7l10 10M17 7 7 17'],
  partager: ['M12 3.5v11', 'M7.5 8 12 3.5 16.5 8', 'M6 11.5H5v9h14v-9h-1'],
  copier: ['M9 9h10.5v11.5H9z', 'M5 15V4h10.5'],
  imprimer: ['M7 9V3.5h10V9', 'M5 9h14a1.5 1.5 0 0 1 1.5 1.5V16H17M7 16H3.5v-5.5A1.5 1.5 0 0 1 5 9', 'M7 13.5h10V21H7z'],
  corbeille: ['M4 7h16M9.5 7V4h5v3', 'M6 7l1 13.5h10L18 7', 'M10 11v6M14 11v6'],
  lien: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v6H4V6h6'],
  lecture: ['M8 5.5v13l10.5-6.5z'],
  note: ['M14 3.5H6.5v17h11V7z', 'M14 3.5V7h3.5', 'M9 12h6M9 15.5h6'],
  tableau: ['M4 5h16v14H4z', 'M4 10h16M10 5v14'],
  restaurer: ['M12 20.5v-11', 'm7.5 14 4.5-4.5 4.5 4.5', 'M4 7.5V4h16v3.5'],
  soleil: ['M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4'],
  installer: ['M8 3.5h8a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 19V5A1.5 1.5 0 0 1 8 3.5z', 'M12 8v6M9.5 11.5 12 14l2.5-2.5'],
  calendrier: ['M5 5h14a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 5 5z', 'M8 3v4M16 3v4M3.5 10h17'],
};

export function icone(nom, cls) {
  const traces = TRACES[nom] || TRACES.plus;
  return s('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false', class: cls || null },
    ...traces.map((d) => s('path', { d })));
}

// Logo : un horizon et un soleil levant, dessiné en traits.
export function logo(cls) {
  return s('svg', { viewBox: '0 0 48 48', 'aria-hidden': 'true', focusable: 'false', class: cls || null },
    s('rect', { x: 2, y: 2, width: 44, height: 44, rx: 13, fill: 'var(--encre)' }),
    s('path', { d: 'M13 31a11 11 0 0 1 22 0', fill: 'var(--accent)' }),
    s('path', { d: 'M9 31.5h30', stroke: 'var(--fond)', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
    s('path', { d: 'M24 12.5v4M14.2 16.6l2.6 2.6M33.8 16.6l-2.6 2.6', stroke: 'var(--accent)', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
  );
}

export function vider(el) { el.replaceChildren(); return el; }
