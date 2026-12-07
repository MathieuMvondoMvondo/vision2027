// État de l'application (navigation, thème, installation, mise à jour) et bandeaux de l'accueil.
import { h, icone } from './dom.js';
import { etat, changer } from './contexte.js';
import * as store from './store.js';
import { formatDateMoyenne } from './format.js';

let routeur = () => {};
export const appli = { invitePrompt: null, majEnAttente: null, ios: /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) };

export function definirRouteur(f) { routeur = f; }

export function naviguer(hash, { remplacer = false, forcer = false, garderDefilement = false } = {}) {
  const y = window.scrollY;
  if (remplacer) {
    history.replaceState(null, '', hash);
    routeur({ garderDefilement });
  } else if (location.hash === hash) {
    if (forcer) routeur({ garderDefilement });
  } else {
    location.hash = hash;
  }
  if (garderDefilement) requestAnimationFrame(() => window.scrollTo(0, y));
}

export function appliquerTheme() {
  const t = etat().prefs.theme;
  const racine = document.documentElement;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (t === 'light' || t === 'dark') { racine.setAttribute('data-theme', t); meta?.setAttribute('content', t); } else { racine.removeAttribute('data-theme'); meta?.setAttribute('content', 'light dark'); }
}

export function estInstallee() {
  return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

const JOUR = 86400000;

export function rappelSauvegardeDu(e, maintenant = Date.now()) {
  if (!e.premiereSaisie) return null;
  const masque = e.prefs.rappelSauvegardeMasqueLe ? Date.parse(e.prefs.rappelSauvegardeMasqueLe) : 0;
  if (maintenant - masque < 7 * JOUR) return null;
  const ref = e.derniereSauvegarde ? Date.parse(e.derniereSauvegarde) : Date.parse(e.premiereSaisie);
  if (maintenant - ref < 30 * JOUR) return null;
  return e.derniereSauvegarde ? 'ancienne' : 'jamais';
}

export function bandeaux() {
  const e = etat();
  const zone = h('div', { class: 'bandeaux' });
  if (appli.majEnAttente) {
    zone.append(h('div', { class: 'alerte-bandeau', role: 'status' },
      h('p', 'Une nouvelle version de l’appli est prête.'),
      h('div', { class: 'boutons' }, h('button', { type: 'button', class: 'bouton principal', onclick: () => appli.majEnAttente.postMessage('activer') }, 'Mettre à jour'))));
  }
  if (store.erreurStockage()) {
    zone.append(h('div', { class: 'alerte-bandeau', role: 'alert' },
      h('p', 'Ton navigateur refuse d’enregistrer tes saisies (stockage plein ou navigation privée). Sauvegarde ton dossier dès maintenant.'),
      h('div', { class: 'boutons' }, h('a', { class: 'bouton', href: '#/sauvegarde' }, 'Ouvrir la sauvegarde'))));
  }
  const rappel = rappelSauvegardeDu(e);
  if (rappel) {
    const b = h('div', { class: 'alerte-bandeau neutre' },
      h('p', rappel === 'jamais' ? 'Tu n’as encore jamais sauvegardé ton dossier. Une sauvegarde par mois suffit.' : `Ta dernière sauvegarde date du ${formatDateMoyenne(e.derniereSauvegarde.slice(0, 10))}. Pense à en refaire une.`),
      h('button', { type: 'button', class: 'bouton-icone', 'aria-label': 'Masquer ce rappel pendant 7 jours', onclick: () => { e.prefs.rappelSauvegardeMasqueLe = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'); changer(); b.remove(); } }, icone('fermer')),
      h('div', { class: 'boutons' }, h('button', {
        type: 'button', class: 'bouton',
        onclick: async () => { const { sauvegarder } = await import('./ecrans/sauvegarde.js'); if (await sauvegarder()) b.remove(); },
      }, icone('sauvegarde'), 'Sauvegarder maintenant')));
    zone.append(b);
  }
  if (!estInstallee() && !e.prefs.astuceInstallFermee) {
    const consigne = appli.ios
      ? 'Sur iPhone : touche le bouton Partager de Safari, puis « Sur l’écran d’accueil ».'
      : 'Sur Android : menu ⋮ de Chrome, puis « Installer l’application ».';
    const b = h('div', { class: 'alerte-bandeau' },
      h('p', h('strong', 'Installe l’appli sur ton écran d’accueil. '), 'Elle s’ouvre comme une vraie appli, marche sans connexion, et ton dossier est mieux protégé (Safari peut effacer un site non ouvert pendant 7 jours). ', consigne),
      h('button', { type: 'button', class: 'bouton-icone', 'aria-label': 'Fermer ce conseil', onclick: () => { e.prefs.astuceInstallFermee = true; changer(); b.remove(); } }, icone('fermer')),
      appli.invitePrompt ? h('div', { class: 'boutons' }, h('button', {
        type: 'button', class: 'bouton principal',
        onclick: async () => {
          const p = appli.invitePrompt; appli.invitePrompt = null;
          p.prompt();
          const r = await p.userChoice;
          if (r.outcome === 'accepted') { e.prefs.astuceInstallFermee = true; changer(); b.remove(); }
        },
      }, icone('installer'), 'Installer')) : null);
    zone.append(b);
  }
  return zone;
}
