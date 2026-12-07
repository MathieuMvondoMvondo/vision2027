// Contexte partagé par les écrans : état, calculs mis en cache, mises à jour « vivantes » sans re-rendu.
import { calculer } from './calc.js';
import * as store from './store.js';
import { aujourdhuiIso } from './format.js';

let version = 0;
let cache = null;
let versionCache = -1;
let vivants = [];
let demande = 0;

export function etat() { return store.obtenir(); }

export function calcul() {
  if (versionCache !== version) {
    cache = calculer(store.obtenir());
    versionCache = version;
  }
  return cache;
}

// Une saisie a eu lieu : on invalide les calculs, on programme l'écriture et le rafraîchissement.
export function changer() {
  version += 1;
  store.modifier();
  if (!demande) demande = requestAnimationFrame(() => { demande = 0; rafraichir(); });
}

export function invalider() { version += 1; }

export function rafraichir() { for (const f of vivants) f(); }

// Élément mis à jour à chaque changement (chiffres calculés, coches, résumés).
export function vivant(el, maj) {
  const f = () => maj(el);
  vivants.push(f);
  f();
  return el;
}

export function oublierVivants() { vivants = []; }

export function aujourdhui() { return aujourdhuiIso(); }

let compteur = 0;
export function uid(prefixe = 'c') { compteur += 1; return `${prefixe}-${compteur}`; }
