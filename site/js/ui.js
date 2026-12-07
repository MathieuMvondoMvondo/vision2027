// Contrôles de saisie réutilisables. Chaque contrôle lit et écrit l'état par get/set, puis signale le changement.
import { h, icone } from './dom.js';
import { changer, uid, vivant } from './contexte.js';
import { formatPct, typo } from './format.js';
import { AXES } from './model.js';

export function champTexte({ label, aide, get, set, type = 'text', long = false, court = false, autocomplete, inputmode, placeholder, max = 5000, cls, id }) {
  const ident = id || uid('t');
  const idAide = aide ? `${ident}-aide` : null;
  const attrs = {
    id: ident, class: ['saisie', court && 'court'], value: get() ?? '', maxlength: max,
    autocomplete: autocomplete || 'off', inputmode, placeholder, 'aria-describedby': idAide,
    spellcheck: long ? 'true' : null,
    oninput: (ev) => { set(ev.target.value); changer(); },
  };
  const ctl = long ? h('textarea', { ...attrs, rows: court ? 2 : 3 }) : h('input', { ...attrs, type });
  return h('div', { class: ['champ', cls] },
    h('label', { for: ident }, label),
    aide ? h('p', { class: 'aide', id: idAide }, aide) : null,
    ctl);
}

export function champDate({ label, aide, get, set, cls }) {
  const ident = uid('d');
  return h('div', { class: ['champ', cls] },
    h('label', { for: ident }, label),
    aide ? h('p', { class: 'aide' }, aide) : null,
    h('input', {
      id: ident, type: 'date', class: 'saisie', value: get() || '', min: '2000-01-01', max: '2099-12-31',
      oninput: (ev) => { const v = ev.target.value; set(/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''); changer(); },
    }));
}

export function champListe({ label, aide, options, get, set, vide = 'Choisir…', cls, libelles }) {
  const ident = uid('s');
  const sel = h('select', {
    id: ident, class: 'saisie',
    onchange: (ev) => { set(ev.target.value); changer(); },
  },
  h('option', { value: '' }, vide),
  ...options.map((o, i) => h('option', { value: o, selected: get() === o }, libelles ? libelles[i] : typo(o))));
  sel.value = get() || '';
  return h('div', { class: ['champ', cls] },
    h('label', { for: ident }, label),
    aide ? h('p', { class: 'aide' }, aide) : null,
    sel);
}

export function champNombre({ label, aide, get, set, min, max, pas = 1, unite, cls }) {
  const ident = uid('n');
  const err = h('p', { class: 'erreur-champ', hidden: true, 'aria-live': 'polite' });
  const inp = h('input', {
    id: ident, class: 'saisie', type: 'text', inputmode: pas < 1 ? 'decimal' : 'numeric', value: get() ?? '',
    autocomplete: 'off',
    oninput: (ev) => {
      const brut = ev.target.value.trim().replace(',', '.');
      if (brut === '') { set(null); err.hidden = true; inp.removeAttribute('aria-invalid'); changer(); return; }
      const v = Number(brut);
      const ok = Number.isFinite(v) && v >= min && v <= max && (pas >= 1 ? Number.isInteger(v) : true);
      if (!ok) {
        err.textContent = `Entre ${min} et ${max}${pas >= 1 ? ', nombre entier' : ''}.`;
        err.hidden = false; inp.setAttribute('aria-invalid', 'true');
        return;
      }
      err.hidden = true; inp.removeAttribute('aria-invalid');
      set(v); changer();
    },
  });
  return h('div', { class: ['champ', cls] },
    h('label', { for: ident }, unite ? `${label} (${unite})` : label),
    aide ? h('p', { class: 'aide' }, aide) : null,
    inp, err);
}

// Boutons à bascule (aria-pressed). Retoucher le bouton actif efface la valeur si permettreVide.
export function groupeBoutons({ label, options, libelles, get, set, permettreVide = true, cls, etiquetteVisible = true, apresChangement }) {
  const ident = uid('g');
  const boutons = options.map((o, i) => h('button', {
    type: 'button', 'aria-pressed': String(get() === o),
    'aria-label': libelles && typeof libelles[i] === 'object' ? libelles[i].aria : null,
    onclick: () => {
      const v = get() === o && permettreVide ? null : o;
      set(v);
      for (const [j, b] of boutons.entries()) b.setAttribute('aria-pressed', String(get() === options[j]));
      changer();
      if (apresChangement) apresChangement(v);
    },
  }, libelles ? (typeof libelles[i] === 'object' ? libelles[i].t : libelles[i]) : typo(String(o))));
  const groupe = h('div', { class: ['choix', cls], role: 'group', 'aria-labelledby': `${ident}-l` }, boutons);
  groupe.synchroniser = () => { for (const [j, b] of boutons.entries()) b.setAttribute('aria-pressed', String(get() === options[j])); };
  return h('div', { class: 'champ' },
    h('span', { class: ['etiquette', !etiquetteVisible && 'vh'], id: `${ident}-l` }, label),
    groupe);
}

// Contrôle segmenté pour un état d'interface (une valeur toujours choisie).
export function segment({ label, options, libelles, get, set }) {
  const boutons = options.map((o, i) => h('button', {
    type: 'button', 'aria-pressed': String(get() === o),
    onclick: () => { set(o); for (const [j, b] of boutons.entries()) b.setAttribute('aria-pressed', String(get() === options[j])); },
  }, libelles ? libelles[i] : o));
  return h('div', { class: 'segment', role: 'group', 'aria-label': label }, boutons);
}

// Avancement 0 à 100 % (stocké en fraction 0 à 1, comme le classeur). Vide tant qu'on n'y touche pas.
export function curseurAvancement({ label, get, set }) {
  const ident = uid('r');
  const sortie = h('output', { for: ident });
  const effacer = h('button', { type: 'button', class: 'bouton discret-btn', onclick: () => { set(null); maj(); changer(); } }, 'Effacer');
  const range = h('input', {
    id: ident, type: 'range', class: 'avance', min: 0, max: 100, step: 5,
    value: get() === null ? 0 : Math.round(get() * 100),
    oninput: (ev) => { set(Number(ev.target.value) / 100); maj(); changer(); },
  });
  function maj() {
    const v = get();
    range.value = v === null ? 0 : String(Math.round(v * 100));
    range.style.setProperty('--pct', `${v === null ? 0 : Math.round(v * 100)}%`);
    range.classList.toggle('vide', v === null);
    range.setAttribute('aria-valuetext', v === null ? 'non renseigné' : formatPct(v));
    sortie.textContent = v === null ? '—' : formatPct(v);
    effacer.hidden = v === null;
  }
  maj();
  return h('div', { class: 'champ' },
    h('div', { style: { display: 'flex', 'justify-content': 'space-between', 'align-items': 'center' } },
      h('label', { for: ident }, label), effacer),
    h('div', { class: 'curseur' }, range, sortie));
}

export function pointAxe(a) { return h('span', { class: 'point', style: { '--c': `var(--ax${a})` }, 'aria-hidden': 'true' }); }

export function nomAxe(a) { return typo(AXES[a]); }

export function carte(attrs, ...enfants) { return h('section', { class: 'carte', ...attrs }, ...enfants); }

export function chiffre(libelle, maj, cls) {
  const v = h('span', { class: ['valeur', cls] });
  vivant(v, maj);
  return h('div', { class: 'chiffre' }, v, h('span', { class: 'libelle' }, libelle));
}

export function boutonIcone(nomIcone, libelle, onclick, attrs = {}) {
  return h('button', { type: 'button', class: 'bouton-icone', 'aria-label': libelle, title: libelle, onclick, ...attrs }, icone(nomIcone));
}

// Tableau à défilement horizontal, première colonne fixe, légende accessible.
export function tableau({ titre, colonnes, lignes, classe }) {
  const ident = uid('tab');
  const table = h('table', { class: ['tableau', classe] },
    h('caption', { class: 'vh' }, titre),
    h('thead', h('tr', colonnes.map((c) => h('th', { scope: 'col', class: c.cls }, c.t)))),
    h('tbody', lignes.map((l) => h('tr', { class: l.cls },
      h('th', { scope: 'row' }, l.tete),
      l.cellules.map((c) => h('td', { class: c.cls }, c.t))))));
  return h('div', { class: 'bloc-tableau' },
    h('h3', { class: 'titre-tableau', id: ident }, titre),
    h('div', { class: 'defile-x', role: 'region', 'aria-labelledby': ident, tabindex: '0' }, table));
}
