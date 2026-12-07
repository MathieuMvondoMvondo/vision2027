// Point d'entrée : coquille, navigation par fragment (#/écran), invitation, service worker.
import { h, icone, logo } from './dom.js';
import * as store from './store.js';
import { etat, changer, oublierVivants, invalider } from './contexte.js';
import { chargeDuFragment, decoderInvitation, appliquerBibliotheque, referenceDuFragment, telechargerBibliotheque } from './invite.js';
import { informer, annoncer } from './dialogues.js';
import { appli, definirRouteur, appliquerTheme } from './app-etat.js';
import { ecranAccueil } from './ecrans/accueil.js';
import { ecranObjectifs } from './ecrans/objectifs.js';
import { ecranHabitudes } from './ecrans/habitudes.js';
import { ecranEntretiens } from './ecrans/entretiens.js';
import { ecranDiagnostic } from './ecrans/diagnostic.js';
import { ecranVision, ecranBilans } from './ecrans/vision-bilans.js';
import { ecranFiche, ecranFormation, ecranPlus, ENTREES_PLUS } from './ecrans/fiche-formation.js';
import { ecranGuide } from './ecrans/guide.js';
import { ecranSauvegarde } from './ecrans/sauvegarde.js';

const ECRANS = {
  accueil: ecranAccueil,
  objectifs: ecranObjectifs,
  habitudes: ecranHabitudes,
  entretiens: ecranEntretiens,
  plus: ecranPlus,
  fiche: ecranFiche,
  diagnostic: ecranDiagnostic,
  vision: ecranVision,
  bilans: ecranBilans,
  formation: ecranFormation,
  guide: ecranGuide,
  sauvegarde: ecranSauvegarde,
};
const ONGLETS = [
  ['accueil', 'accueil', 'Accueil'],
  ['objectifs', 'objectifs', 'Objectifs'],
  ['habitudes', 'habitudes', 'Habitudes'],
  ['entretiens', 'entretiens', 'Entretiens'],
  ['plus', 'plus', 'Plus'],
];
const SECONDAIRES = new Set(ENTREES_PLUS.map((x) => x[0]));

const main = document.getElementById('contenu');
const titreEntete = document.getElementById('titre-entete');
const retour = document.getElementById('retour');
const entete = document.querySelector('.entete');
let premierRendu = true;

function construireNavigation() {
  const onglets = document.getElementById('onglets');
  onglets.replaceChildren(...ONGLETS.map(([r, ic, t]) => h('a', { href: `#/${r}`, 'data-route': r },
    h('span', { class: 'pastille-icone' }, icone(ic)), t)));
  const lateral = document.getElementById('lateral');
  lateral.replaceChildren(
    h('div', { class: 'marque-bloc' }, logo(), h('div', h('div', { class: 'marque-nom' }, 'Vision 2027'), h('div', { class: 'marque-sous' }, 'Mon dossier de croissance de leader'))),
    ...ONGLETS.slice(0, 4).map(([r, ic, t]) => h('a', { href: `#/${r}`, 'data-route': r }, icone(ic), t)),
    h('div', { class: 'separateur', role: 'presentation' }),
    ...ENTREES_PLUS.map(([r, ic, t]) => h('a', { href: `#/${r}`, 'data-route': r }, icone(ic), t)),
    h('p', { class: 'mention' }, 'D’après le modèle Vision 2027 — Dossier de suivi d’un leader.'));
  document.querySelector('.entete .marque-logo')?.replaceWith(logo('marque-logo'));
}

function lireRoute() {
  const brut = location.hash.replace(/^#\/?/, '');
  const [nom, ...params] = brut.split('/').filter(Boolean);
  return { nom: ECRANS[nom] ? nom : 'accueil', params };
}

async function recevoirBibliotheque(r, source = null) {
  // Le fragment est retiré de l'adresse dans tous les cas (rien ne reste dans l'historique).
  history.replaceState(null, '', `${location.pathname}${location.search}#/${r.ok ? 'formation' : 'accueil'}`);
  if (!r.ok) {
    rendre({});
    await informer(r.reseau ? {
      titre: 'Pas de connexion',
      texte: ['La bibliothèque de formation n’a pas pu être téléchargée.', 'Rien n’a été enregistré. Rouvre le lien de ton mentor quand tu auras Internet.'],
    } : {
      titre: 'Lien d’invitation invalide',
      texte: [`Ce lien ne peut pas être lu : ${r.erreur}.`, 'Rien n’a été enregistré. Demande à ton mentor de te renvoyer le lien.'],
    });
    return;
  }
  appliquerBibliotheque(etat(), r.bibliotheque, horodatageMaintenant(), source);
  changer();
  store.ecrireMaintenant();
  invalider();
  rendre({});
  const b = r.bibliotheque;
  await informer({
    titre: 'Bibliothèque reçue',
    texte: [`Bibliothèque de formation reçue de ${b.mentor}.`, `${b.modules.length} module${b.modules.length > 1 ? 's' : ''}${b.theme || b.titre ? `, « ${b.theme || b.titre} »` : ''}.`],
    ok: 'Voir la formation',
  });
}

const horodatageMaintenant = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

async function traiterInvitation(charge) {
  await recevoirBibliotheque(decoderInvitation(charge));
}

// Lien court : la bibliothèque chiffrée est téléchargée sur le site, puis déchiffrée avec la clé du lien.
async function traiterLienCourt(ref) {
  history.replaceState(null, '', `${location.pathname}${location.search}#/accueil`);
  rendre({});
  const attente = ref.ok ? annoncer('Réception de la bibliothèque de formation…', { duree: 15000 }) : null;
  const r = ref.ok ? await telechargerBibliotheque(ref.source) : ref;
  attente?.remove();
  await recevoirBibliotheque(r, ref.ok ? ref.source : null);
}

// À l'ouverture : si la bibliothèque vient d'un lien court, relire la version publiée (le mentor a pu ajouter un module).
// Hors ligne, retirée ou illisible : on garde sans bruit celle qui est enregistrée.
async function actualiserBibliotheque() {
  const f = etat().formation;
  if (!f?.source) return;
  const r = await telechargerBibliotheque(f.source);
  const actuelle = etat().formation;
  if (!r.ok || !actuelle?.source || actuelle.source.id !== f.source.id) return;
  const { recuLe, source, ...enregistree } = actuelle;
  if (JSON.stringify(enregistree) === JSON.stringify(r.bibliotheque)) return;
  appliquerBibliotheque(etat(), r.bibliotheque, horodatageMaintenant(), source);
  changer();
  store.ecrireMaintenant();
  invalider();
  rendre({ garderDefilement: true });
  annoncer('Ta bibliothèque de formation vient d’être mise à jour par ton mentor.');
}

function rendre({ garderDefilement = false } = {}) {
  const charge = chargeDuFragment(location.hash);
  if (charge !== null) { traiterInvitation(charge); return; }
  const ref = referenceDuFragment(location.hash);
  if (ref !== null) { traiterLienCourt(ref); return; }
  const { nom, params } = lireRoute();
  oublierVivants();
  let ecran;
  try {
    ecran = ECRANS[nom](params);
  } catch (err) {
    console.error(err);
    ecran = { titre: 'Oups', noeud: h('section', { class: 'carte' }, h('h1', { class: 'titre-ecran' }, 'Cet écran n’a pas pu s’afficher'), h('p', 'Ton dossier n’est pas touché. Recharge la page ; si le problème revient, fais une sauvegarde et préviens ton mentor.')) };
  }
  main.replaceChildren(ecran.noeud);
  titreEntete.textContent = ecran.titre;
  document.title = nom === 'accueil' ? 'Vision 2027 — Mon dossier de croissance de leader' : `${ecran.titre} — Vision 2027`;
  const actif = SECONDAIRES.has(nom) ? 'plus' : nom;
  for (const a of document.querySelectorAll('#onglets a')) a.setAttribute('aria-current', a.dataset.route === actif ? 'page' : 'false');
  for (const a of document.querySelectorAll('#lateral a')) a.setAttribute('aria-current', a.dataset.route === nom ? 'page' : 'false');
  retour.hidden = !SECONDAIRES.has(nom);
  if (!garderDefilement) window.scrollTo(0, 0);
  if (!premierRendu && !garderDefilement) main.focus({ preventScroll: true });
  premierRendu = false;
}

function demarrer() {
  const r = store.charger();
  appliquerTheme();
  construireNavigation();
  definirRouteur(rendre);
  addEventListener('hashchange', () => rendre({}));
  addEventListener('scroll', () => entete.classList.toggle('defile', window.scrollY > 4), { passive: true });
  matchMedia('(display-mode: standalone)').addEventListener?.('change', () => rendre({ garderDefilement: true }));
  store.ecouter((ev) => { if (ev.type === 'erreur') annoncer('Enregistrement impossible : le stockage du navigateur est plein ou bloqué.', { erreur: true, duree: 6000 }); });
  const lienRecu = chargeDuFragment(location.hash) !== null || referenceDuFragment(location.hash) !== null;
  rendre({});
  if (r.statut === 'illisible') {
    informer({ titre: 'Dossier illisible', texte: ['Les données enregistrées sur cet appareil n’ont pas pu être relues. Elles ont été mises de côté sans être effacées.', 'Tu peux restaurer ta dernière sauvegarde depuis « Sauvegarde et partage ».'] });
  }
  store.demanderPersistance();
  if (!lienRecu) actualiserBibliotheque();
  addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); appli.invitePrompt = ev; if (lireRoute().nom === 'accueil') rendre({ garderDefilement: true }); });
  addEventListener('storage', (ev) => { if (ev.key === 'vision2027.v1') { store.charger(); invalider(); appliquerTheme(); rendre({ garderDefilement: true }); } });
  enregistrerServiceWorker();
}

function enregistrerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  let rechargement = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (rechargement || !appli.majDemandee) return;
    rechargement = true;
    location.reload();
  });
  // Trusted Types : l'adresse du service worker passe par une politique qui n'accepte que « ./sw.js ».
  const politique = window.trustedTypes?.createPolicy('vision2027', {
    createScriptURL: (u) => { if (u === './sw.js') return u; throw new TypeError(`Adresse de script refusée : ${u}`); },
  });
  navigator.serviceWorker.register(politique ? politique.createScriptURL('./sw.js') : './sw.js').then((reg) => {
    const signaler = (w) => {
      if (!w || !navigator.serviceWorker.controller) return;
      appli.majEnAttente = { postMessage: (m) => { appli.majDemandee = true; w.postMessage(m); } };
      if (lireRoute().nom === 'accueil') rendre({ garderDefilement: true });
      annoncer('Une nouvelle version de l’appli est prête : touche « Mettre à jour » sur l’accueil.');
    };
    if (reg.waiting) signaler(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed') signaler(w); });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => { /* hors ligne au premier chargement, ou navigateur qui refuse : l'appli marche quand même */ });
}

demarrer();
