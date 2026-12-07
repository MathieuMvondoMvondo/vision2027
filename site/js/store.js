// Stockage local (localStorage, clé versionnée). Sauvegarde automatique avec anti-rebond.
import { STORAGE_KEY, etatVide, validerEtat } from './model.js';

let etat = null;
let minuteur = null;
let ecouteurs = new Set();
let derniereErreur = null;

export function charger() {
  let brut = null;
  try { brut = localStorage.getItem(STORAGE_KEY); } catch (e) { derniereErreur = e; }
  if (brut) {
    try {
      const v = validerEtat(JSON.parse(brut));
      if (v.ok) { etat = v.etat; return { etat, statut: 'charge' }; }
      // Données illisibles : on les met de côté au lieu de les écraser.
      try { localStorage.setItem(`${STORAGE_KEY}.illisible`, brut); } catch { /* rien */ }
      etat = etatVide();
      return { etat, statut: 'illisible', erreur: v.erreur };
    } catch (e) {
      try { localStorage.setItem(`${STORAGE_KEY}.illisible`, brut); } catch { /* rien */ }
      etat = etatVide();
      return { etat, statut: 'illisible', erreur: String(e) };
    }
  }
  etat = etatVide();
  etat.creeLe = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  return { etat, statut: 'nouveau' };
}

export function obtenir() { return etat; }

function ecrire() {
  minuteur = null;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(etat));
    derniereErreur = null;
    return true;
  } catch (e) {
    derniereErreur = e;
    for (const f of ecouteurs) f({ type: 'erreur', erreur: e });
    return false;
  }
}

// À appeler après chaque saisie : marque la première saisie, programme l'écriture.
export function modifier() {
  if (!etat.premiereSaisie) etat.premiereSaisie = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  if (minuteur) clearTimeout(minuteur);
  minuteur = setTimeout(ecrire, 350);
  for (const f of ecouteurs) f({ type: 'modif' });
}

export function ecrireMaintenant() {
  if (minuteur) clearTimeout(minuteur);
  return ecrire();
}

export function remplacer(nouvel) {
  etat = nouvel;
  return ecrireMaintenant();
}

export function toutEffacer() {
  if (minuteur) clearTimeout(minuteur);
  minuteur = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(`${STORAGE_KEY}.illisible`);
  } catch { /* rien */ }
  etat = etatVide();
  etat.creeLe = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function ecouter(f) { ecouteurs.add(f); return () => ecouteurs.delete(f); }
export function erreurStockage() { return derniereErreur; }

export async function demanderPersistance() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch { /* rien */ }
  return false;
}

export async function estPersistant() {
  try { return navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch { return null; }
}

// Écrire avant que la page ne disparaisse (onglet fermé, appli mise en arrière-plan).
addEventListener('pagehide', () => { if (minuteur) ecrireMaintenant(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && minuteur) ecrireMaintenant(); });
