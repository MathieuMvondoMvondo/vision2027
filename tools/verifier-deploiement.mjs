#!/usr/bin/env node
// Vérifie un déploiement de Vision 2027 sans rien modifier.
//   node tools/verifier-deploiement.mjs <adresse de base> [--biblio <id d'une bibliothèque publiée>] [--site <dossier>]
// Les contrôles d'en-têtes et de 404 visent Cloudflare Pages (cloudflare/_headers, _redirects, 404.html) ;
// GitHub Pages n'applique pas ces fichiers.
// Contrôles :
//  1. HTTP : accueil et /index.html (avec et sans paramètre) servis en 200 sans redirection, identiques à site/index.html ;
//     sw.js et b/<id>.json avec un cache court côté navigateur ET côté CDN ; b/<inconnu>.json et adresse inconnue en 404 ;
//     _headers et _redirects non publiés (404) ; en-têtes de sécurité sur l'accueil, /index.html et la page 404.
//  2. Aucune injection : index.html, sw.js et js/app.js servis octet pour octet comme dans site/.
//  3. Navigateur (Chromium) : 1re visite, service worker actif, rechargement servi PAR le service worker,
//     rechargement hors ligne, lien court inconnu → « introuvable » dans le dialogue et 404 du fichier observée,
//     page 404 stylée sans erreur de CSP, aucune requête (page ou service worker) vers une autre origine.
// Limites : n'ouvre pas de lien court valide (il faudrait la clé) ; ne mesure pas la fraîcheur d'un fichier remplacé.
// L'émulateur local (wrangler pages dev) répond 502 sur _headers et _redirects : 2 échecs attendus en local seulement.
// Essais négatifs du contrôle de cache : node tools/verifier-deploiement.mjs --essai-cache
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
let base;
try { base = new URL(args[0] && !args[0].startsWith('--') ? args[0] : 'http://127.0.0.1:8788/'); } catch {
  console.error('adresse invalide'); // jamais l'adresse brute : elle peut porter une clé de lien court
  process.exit(2);
}
if (!base.pathname.endsWith('/')) base.pathname += '/';
base.search = ''; base.hash = ''; // ni requête ni fragment : rien de l'adresse fournie au-delà du chemin n'est journalisé
const opt = (n) => { const i = args.indexOf(n); return i > 0 ? args[i + 1] : undefined; };
const SITE = resolve(opt('--site') || join(import.meta.dirname, '../site'));
const biblio = opt('--biblio');
const ABSENT = 'zz00000000'; // identifiant de bibliothèque qui n'existe pas

const res = [];
const ok = (nom, cond, detail = '') => { res.push({ nom, ok: Boolean(cond), detail }); console.log(`${cond ? 'OK    ' : 'ÉCHEC '} ${nom}${detail ? ` — ${detail}` : ''}`); };
const get = (chemin, init = {}) => fetch(new URL(chemin, base), { redirect: 'manual', cache: 'no-store', ...init });
const local = (f) => readFileSync(join(SITE, f));
const memesOctets = async (r, f) => { const servi = Buffer.from(await r.arrayBuffer()); const l = local(f); return [servi.equals(l), servi.equals(l) ? `${l.length} octets` : `servi ${servi.length} octets, attendu ${l.length}`]; };

// Cache court : directives navigateur (max-age=0 / no-cache / no-store) ET aucun cache partagé long
// (s-maxage, CDN-Cache-Control, Cloudflare-CDN-Cache-Control). Un en-tête absent n'est pas une preuve.
const SEUIL = 60;
const directives = (v) => Object.fromEntries((v || '').split(',').map((d) => d.trim().toLowerCase()).filter(Boolean).map((d) => { const [k, x] = d.split('='); return [k, x ?? true]; }));
function cacheCourt(h) {
  const cc = h.get('cache-control');
  if (!cc) return [false, 'cache-control absent'];
  const d = directives(cc);
  const navigateur = d['no-store'] || d['no-cache'] || (d['max-age'] !== undefined && Number(d['max-age']) <= SEUIL);
  const partage = d['s-maxage'] === undefined || Number(d['s-maxage']) <= SEUIL;
  const cdn = ['cdn-cache-control', 'cloudflare-cdn-cache-control'].map((n) => [n, h.get(n)]).filter(([, v]) => v);
  const cdnCourt = cdn.every(([, v]) => {
    const x = directives(v);
    const court = x['no-store'] || x['no-cache'] || x['private'] || (x['max-age'] !== undefined && Number(x['max-age']) <= SEUIL);
    return court && (x['s-maxage'] === undefined || Number(x['s-maxage']) <= SEUIL);
  });
  return [navigateur && partage && cdnCourt, `cache-control: ${cc}${cdn.length ? ` ; ${cdn.map(([n, v]) => `${n}: ${v}`).join(' ; ')}` : ''}`];
}
if (args.includes('--essai-cache')) {
  const cas = [
    [{ 'cache-control': 'public, max-age=0, must-revalidate' }, true],
    [{}, false],
    [{ 'cache-control': 'max-age=0, s-maxage=86400' }, false],
    [{ 'cache-control': 'max-age=0', 'cdn-cache-control': 'max-age=0, s-maxage=86400' }, false],
    [{ 'cache-control': 'max-age=0', 'cloudflare-cdn-cache-control': 'max-age=0, s-maxage=3600' }, false],
    [{ 'cache-control': 'max-age=0', 'cloudflare-cdn-cache-control': 'max-age=86400' }, false],
    [{ 'cache-control': 'no-store' }, true],
  ];
  let ko = 0;
  for (const [h, attendu] of cas) { const r = cacheCourt(new Headers(h))[0]; if (r !== attendu) ko++; console.log(`${r === attendu ? 'OK   ' : 'ÉCHEC'} ${JSON.stringify(h)} → ${r}`); }
  process.exit(ko ? 1 : 0);
}
const enTetes = (nom, h) => {
  ok(`${nom} : X-Frame-Options DENY`, h.get('x-frame-options') === 'DENY', h.get('x-frame-options') || 'absent');
  ok(`${nom} : CSP d'en-tête frame-ancestors 'none'`, /frame-ancestors 'none'/.test(h.get('content-security-policy') || ''), h.get('content-security-policy') || 'absent');
  ok(`${nom} : X-Robots-Tag noindex`, /noindex/.test(h.get('x-robots-tag') || ''), h.get('x-robots-tag') || 'absent');
  ok(`${nom} : pas d'Access-Control-Allow-Origin`, !h.get('access-control-allow-origin'), h.get('access-control-allow-origin') || 'absent');
};

// 1. HTTP
const accueil = await get('./');
ok('accueil : 200 en text/html', accueil.status === 200 && /text\/html/.test(accueil.headers.get('content-type')), `${accueil.status} ${accueil.headers.get('content-type')}`);
enTetes('accueil', accueil.headers);
ok('accueil : identique à site/index.html (aucune injection)', ...(await memesOctets(accueil, 'index.html')));
for (const chemin of ['./index.html', './index.html?controle=1']) {
  const r = await get(chemin);
  ok(`${chemin.slice(2)} : 200 direct, sans redirection (sinon le service worker casse la navigation)`, r.status === 200, `${r.status}${r.headers.get('location') ? ` → ${r.headers.get('location')}` : ''}`);
  if (chemin === './index.html') enTetes('/index.html', r.headers);
  ok(`${chemin.slice(2)} : identique à site/index.html`, ...(await memesOctets(r, 'index.html')));
}
const sw = await get('./sw.js');
ok('sw.js : 200, cache court navigateur et CDN', sw.status === 200 && cacheCourt(sw.headers)[0], `${sw.status} ${cacheCourt(sw.headers)[1]}`);
ok('sw.js : identique (aucune injection)', ...(await memesOctets(sw, 'sw.js')));
const app = await get('./js/app.js');
ok('js/app.js : identique (aucune injection)', ...(await memesOctets(app, 'js/app.js')));
if (biblio) {
  const b = await get(`./b/${biblio}.json`);
  ok(`b/${biblio}.json : 200 JSON, cache court navigateur et CDN`, b.status === 200 && /json/.test(b.headers.get('content-type')) && cacheCourt(b.headers)[0], `${b.status} ${b.headers.get('content-type')} ${cacheCourt(b.headers)[1]}`);
  ok(`b/${biblio}.json : identique au dépôt`, ...(await memesOctets(b, `b/${biblio}.json`)));
}
const absente = await get(`./b/${ABSENT}.json`);
ok('b/<inconnu>.json : 404 (et non l’accueil en 200)', absente.status === 404, `${absente.status} ${absente.headers.get('content-type')}`);
const autre = await get('./page-qui-nexiste-pas');
ok('adresse inconnue : 404', autre.status === 404, String(autre.status));
enTetes('page 404', autre.headers);
for (const f of ['_headers', '_redirects']) {
  const r = await get(`./${f}`);
  ok(`${f} : non publié (404)`, r.status === 404, `${r.status} ${r.headers.get('content-type')}`);
}

// 3. Navigateur
const { chromium } = await import('./playwright.mjs');
const nav = await chromium.launch();
const autreOrigine = (u) => { if (/^(data|blob):/.test(u)) return false; try { return new URL(u).origin !== base.origin; } catch { return true; } };
const categorie = (t) => (/Content Security Policy|Trusted Type/i.test(t) ? 'violation CSP' : /status of (\d{3})/.test(t) ? `réponse HTTP ${t.match(/status of (\d{3})/)[1]}` : /net::ERR_\w+/.test(t) ? t.match(/net::ERR_\w+/)[0] : 'erreur console');
const resume = (u) => { try { const x = new URL(u); return `${x.origin}${x.pathname}`; } catch { return '(adresse illisible)'; } };
try {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR' });
  const page = await ctx.newPage();
  const externes = [], erreurs = [];
  ctx.on('request', (r) => { if (autreOrigine(r.url())) externes.push(resume(r.url())); }); // page ET service worker
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const lieu = m.location()?.url || '';
    if (/status of 404/.test(m.text()) && lieu.endsWith(`/b/${ABSENT}.json`)) return; // seule 404 attendue
    erreurs.push(`${categorie(m.text())} @ ${resume(lieu)}`); // jamais le message brut (il peut citer une URL complète)
  });
  page.on('pageerror', () => erreurs.push('exception de page'));
  const rendu = async () => page.evaluate(() => document.querySelectorAll('#onglets a, #onglets button').length > 0 && document.querySelector('main')?.innerText.trim().length > 20);

  await page.goto(base.href, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('#onglets a, #onglets button').length > 0, null, { timeout: 15000 }).catch(() => {});
  ok('1re visite : l’appli s’affiche', await rendu());
  const actif = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return Boolean(r.active); });
  ok('service worker installé et actif (tous les fichiers mis en cache)', actif);

  let parSW = false, recharge = false, raison = '';
  try {
    const rep = await page.reload({ waitUntil: 'load' });
    parSW = Boolean(rep?.fromServiceWorker());
    await page.waitForTimeout(800);
    recharge = await rendu();
  } catch (e) { raison = categorie(e.message); }
  ok('rechargement : navigation servie par le service worker, l’appli s’affiche', parSW && recharge, raison || `fromServiceWorker: ${parSW}`);

  await ctx.setOffline(true);
  let horsLigne = false; raison = '';
  try { await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800); horsLigne = await rendu(); } catch (e) { raison = categorie(e.message); }
  ok('hors ligne : l’appli s’affiche', horsLigne, raison);
  await ctx.setOffline(false);

  await page.goto('about:blank');
  const rep404 = page.waitForResponse((r) => r.url().endsWith(`/b/${ABSENT}.json`), { timeout: 10000 }).catch(() => null);
  await page.goto(`${base.href}#b=${ABSENT}.AAAAAAAAAAAAAAAAAAAAAA`, { waitUntil: 'load' });
  const r404 = await rep404;
  await page.waitForSelector('dialog[open]', { timeout: 10000 }).catch(() => {});
  const dlgOuvert = await page.evaluate(() => Boolean(document.querySelector('dialog[open]')));
  const dlg = ((await page.evaluate(() => document.querySelector('dialog[open]')?.innerText)) || '').replace(/\s+/g, ' ');
  ok('lien court inconnu : 404 du fichier, puis « introuvable » dans le dialogue', r404?.status() === 404 && /introuvable/i.test(dlg), `fichier : ${r404 ? r404.status() : 'aucune requête'} ; dialogue : ${/introuvable/i.test(dlg) ? '« introuvable » présent' : dlgOuvert ? 'autre message' : 'aucun dialogue'}`);
  ok('aucune erreur dans la console (hors 404 attendue)', erreurs.length === 0, erreurs.slice(0, 3).join(' | '));

  // Page 404 réelle, sans service worker : le style passe la CSP par hash et s'applique.
  const ctx2 = await nav.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 700 } });
  ctx2.on('request', (r) => { if (autreOrigine(r.url())) externes.push(resume(r.url())); });
  const p2 = await ctx2.newPage();
  const err2 = [];
  p2.on('console', (m) => { if (m.type() === 'error' && !/status of 404/.test(m.text())) err2.push(categorie(m.text())); });
  const r2 = await p2.goto(new URL('./page-qui-nexiste-pas', base).href);
  const style = await p2.evaluate(() => { const a = document.querySelector('main a'); return a ? getComputedStyle(a).borderRadius : null; });
  ok('page 404 : 404, style appliqué (CSP par hash acceptée), aucune erreur', r2.status() === 404 && style && style !== '0px' && err2.length === 0, `${r2.status()} ; ${style && style !== '0px' ? 'style appliqué' : 'style absent'}${err2.length ? ` ; ${err2.join(' | ')}` : ''}`);
  await ctx2.close();
  ok('aucune requête vers une autre origine (appli, service worker et page 404)', externes.length === 0, externes.slice(0, 5).join(' '));
} finally {
  await nav.close();
}
const echecs = res.filter((r) => !r.ok);
console.log(`\n${res.length - echecs.length}/${res.length} contrôles réussis sur ${resume(base.href)}`);
process.exit(echecs.length ? 1 : 0);