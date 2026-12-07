#!/usr/bin/env node
// Vérifie un déploiement de Vision 2027 (Cloudflare Pages, GitHub Pages ou serveur local), sans rien modifier.
//   node tools/verifier-deploiement.mjs <adresse de base> [--biblio <id d'une bibliothèque publiée>] [--site <dossier>]
// Les contrôles d'en-têtes (X-Frame-Options, frame-ancestors, X-Robots-Tag) et des 404 visent Cloudflare Pages
// (cloudflare/_headers, cloudflare/404.html) ; GitHub Pages n'applique pas _headers.
// Contrôles :
//  1. HTTP : accueil 200, /index.html servi en 200 sans redirection (le service worker le met en cache),
//     sw.js et b/<id>.json sans cache long, b/<inconnu>.json en 404, en-têtes de sécurité.
//  2. Aucune injection : index.html, sw.js et js/app.js servis octet pour octet comme dans site/ (analytics, Rocket Loader,
//     masquage d'e-mails, Zaraz ou défi anti-robots modifieraient ces fichiers).
//  3. Navigateur (Chromium) : 1re visite, service worker actif, rechargement servi par le service worker,
//     rechargement hors ligne, lien court inconnu → « introuvable », aucune requête vers un autre domaine.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const base = new URL(args[0] || 'http://127.0.0.1:8788/');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const opt = (n) => { const i = args.indexOf(n); return i > 0 ? args[i + 1] : undefined; };
const SITE = resolve(opt('--site') || join(import.meta.dirname, '../site'));
const biblio = opt('--biblio');

const res = [];
const ok = (nom, cond, detail = '') => { res.push({ nom, ok: Boolean(cond), detail }); console.log(`${cond ? 'OK    ' : 'ÉCHEC '} ${nom}${detail ? ` — ${detail}` : ''}`); };
const get = (chemin, init = {}) => fetch(new URL(chemin, base), { redirect: 'manual', cache: 'no-store', ...init });
const cacheCourt = (cc) => !cc || /no-store|no-cache|max-age=0\b/.test(cc) || (/max-age=(\d+)/.test(cc) && Number(cc.match(/max-age=(\d+)/)[1]) <= 60);

// 1. HTTP
const accueil = await get('./');
ok('accueil : 200 en text/html', accueil.status === 200 && /text\/html/.test(accueil.headers.get('content-type')), `${accueil.status} ${accueil.headers.get('content-type')}`);
const idx = await get('./index.html');
ok('/index.html : 200 direct, sans redirection (sinon le service worker casse la navigation)', idx.status === 200, `${idx.status}${idx.headers.get('location') ? ` → ${idx.headers.get('location')}` : ''}`);
const sw = await get('./sw.js');
ok('sw.js : 200, sans cache long', sw.status === 200 && cacheCourt(sw.headers.get('cache-control')), `${sw.status} cache-control: ${sw.headers.get('cache-control')}`);
if (biblio) {
  const b = await get(`./b/${biblio}.json`);
  ok(`b/${biblio}.json : 200 JSON, sans cache long`, b.status === 200 && /json/.test(b.headers.get('content-type')) && cacheCourt(b.headers.get('cache-control')), `${b.status} ${b.headers.get('content-type')} cache-control: ${b.headers.get('cache-control')}`);
}
const absente = await get('./b/zz00000000.json');
ok('b/<inconnu>.json : 404 (et non l’accueil en 200)', absente.status === 404, `${absente.status} ${absente.headers.get('content-type')}`);
const autre = await get('./page-qui-nexiste-pas');
ok('adresse inconnue : 404', autre.status === 404, String(autre.status));
for (const f of ['_headers', '_redirects']) {
  const r = await get(`./${f}`);
  ok(`${f} : non servi comme fichier`, r.status !== 200 || !/text\/plain|octet/.test(r.headers.get('content-type') || ''), `${r.status} ${r.headers.get('content-type')}`);
}
const h = accueil.headers;
ok('en-tête X-Frame-Options: DENY', h.get('x-frame-options') === 'DENY', h.get('x-frame-options') || 'absent');
ok('en-tête CSP frame-ancestors \'none\'', /frame-ancestors 'none'/.test(h.get('content-security-policy') || ''), h.get('content-security-policy') || 'absent');
ok('en-tête X-Robots-Tag noindex', /noindex/.test(h.get('x-robots-tag') || ''), h.get('x-robots-tag') || 'absent');

// 2. Aucune injection
for (const [chemin, fichier] of [['./', 'index.html'], ['./sw.js', 'sw.js'], ['./js/app.js', 'js/app.js']]) {
  const r = chemin === './' ? accueil : await get(chemin);
  const servi = Buffer.from(await r.arrayBuffer());
  const local = readFileSync(join(SITE, fichier));
  ok(`${fichier} servi à l’identique (aucune injection)`, servi.equals(local), servi.equals(local) ? `${local.length} octets` : `servi ${servi.length} octets, attendu ${local.length}`);
}

// 3. Navigateur
const { chromium } = await import('./playwright.mjs');
const nav = await chromium.launch();
try {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR' });
  const page = await ctx.newPage();
  const externes = [], erreurs = [];
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(base.origin) && !/^(data|blob):/.test(u)) externes.push(u); });
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  page.on('pageerror', (e) => erreurs.push(`exception: ${e.message}`));
  const rendu = async () => page.evaluate(() => document.querySelectorAll('#onglets a, #onglets button').length > 0 && document.querySelector('main')?.innerText.trim().length > 20);

  await page.goto(base.href, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('#onglets a, #onglets button').length > 0, null, { timeout: 15000 }).catch(() => {});
  ok('1re visite : l’appli s’affiche', await rendu());
  const actif = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return Boolean(r.active); });
  ok('service worker installé et actif (tous les fichiers mis en cache)', actif);
  let controle = false, recharge = false, raison = '';
  try {
    await page.reload({ waitUntil: 'load' });
    controle = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
    await page.waitForTimeout(800);
    recharge = await rendu();
  } catch (e) { raison = e.message.split('\n')[0]; }
  ok('rechargement servi par le service worker : l’appli s’affiche', controle && recharge, raison || `contrôlé: ${controle}`);
  await ctx.setOffline(true);
  let horsLigne = false;
  raison = '';
  try { await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800); horsLigne = await rendu(); } catch (e) { raison = e.message.split('\n')[0]; }
  ok('hors ligne : l’appli s’affiche', horsLigne, raison);
  await ctx.setOffline(false);
  await page.goto('about:blank');
  await page.goto(`${base.href}#b=zz00000000.AAAAAAAAAAAAAAAAAAAAAA`, { waitUntil: 'load' });
  await page.waitForSelector('dialog[open]', { timeout: 10000 }).catch(() => {});
  const texte = (await page.evaluate(() => document.querySelector('dialog[open]')?.innerText || document.body.innerText)).replace(/\s+/g, ' ');
  erreurs.splice(0, erreurs.length, ...erreurs.filter((m) => !/status of 404|Failed to load resource: the server responded with a status of 404/.test(m)));
  ok('lien court inconnu : message « introuvable »', /introuvable/i.test(texte), (texte.match(/.{0,60}(introuvable|illisible).{0,40}/i) || [''])[0]);
  ok('aucune requête vers un autre domaine', externes.length === 0, externes.slice(0, 5).join(' '));
  ok('aucune erreur dans la console', erreurs.length === 0, erreurs.slice(0, 3).join(' | '));
} finally {
  await nav.close();
}
const echecs = res.filter((r) => !r.ok);
console.log(`\n${res.length - echecs.length}/${res.length} contrôles réussis sur ${base.href}`);
process.exit(echecs.length ? 1 : 0);