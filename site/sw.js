// Service worker de Vision 2027 : met l'appli en cache pour l'usage hors ligne.
// Stratégie : coquille servie depuis un cache nommé par l'empreinte du contenu (VERSION).
// Toute modification d'un fichier du site change VERSION (tools/version-sw.mjs) : le navigateur installe
// alors la nouvelle version en entier, l'appli propose « Mettre à jour », et l'ancien cache est supprimé.
// Ne gère que les requêtes GET de la même origine ; les liens YouTube / Drive ne passent jamais par ici.

// <version-sw> (généré par tools/version-sw.mjs : ne pas modifier à la main)
const VERSION = 'vision2027-34d1d83a3707';
const FICHIERS = [
  './',
  './app.css',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/icon.svg',
  './index.html',
  './js/app-etat.js',
  './js/app.js',
  './js/calc.js',
  './js/charts.js',
  './js/contexte.js',
  './js/dialogues.js',
  './js/dom.js',
  './js/ecrans/accueil.js',
  './js/ecrans/diagnostic.js',
  './js/ecrans/entretiens.js',
  './js/ecrans/fiche-formation.js',
  './js/ecrans/guide.js',
  './js/ecrans/habitudes.js',
  './js/ecrans/objectifs.js',
  './js/ecrans/sauvegarde.js',
  './js/ecrans/vision-bilans.js',
  './js/format.js',
  './js/invite.js',
  './js/model.js',
  './js/operations.js',
  './js/partage.js',
  './js/store.js',
  './js/theme-boot.js',
  './js/ui.js',
  './manifest.webmanifest',
];
// </version-sw>

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k !== VERSION && k.startsWith('vision2027-')) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (ev) => {
  if (ev.data === 'activer') self.skipWaiting();
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Bibliothèques chiffrées (lien court) : toujours lues sur le réseau, jamais mises en cache, pour suivre les mises à jour.
  if (url.pathname.includes('/b/')) return;
  if (req.mode === 'navigate') {
    ev.respondWith((async () => {
      const c = await caches.open(VERSION);
      return (await c.match('./index.html')) || (await c.match('./')) || fetch(req);
    })());
    return;
  }
  ev.respondWith((async () => {
    const c = await caches.open(VERSION);
    return (await c.match(req, { ignoreSearch: true })) || fetch(req);
  })());
});
