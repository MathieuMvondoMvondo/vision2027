// Garde-fous statiques sur le site publié : aucun appel externe, pas d'innerHTML, pas de donnée réelle, noindex,
// service worker à jour, manifeste et icônes présents.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const SITE = fileURLToPath(new URL('../site/', import.meta.url));
const RACINE = fileURLToPath(new URL('../', import.meta.url));
const lister = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? lister(p) : [p]; });
const textes = lister(SITE).filter((p) => /\.(js|html|css|webmanifest|svg)$/.test(p));

test('aucune ressource externe chargée (pas de CDN, de police distante ni de statistiques)', () => {
  for (const p of textes) {
    const s = readFileSync(p, 'utf8');
    // Seules URL absolues permises : celles que l'appli construit pour la formation (ouvertes par l'utilisateur).
    const urls = s.match(/https?:\/\/[^\s'"`)<>]+/g) || [];
    for (const u of urls) {
      assert.ok(/^https:\/\/(www\.youtube\.com\/(watch|playlist)|drive\.google\.com\/file\/d\/)/.test(u) || u === 'http://www.w3.org/2000/svg' || u === 'http://127.0.0.1',
        `${relative(SITE, p)} : URL externe inattendue ${u}`);
    }
    assert.doesNotMatch(s, /@import\s+url|fonts\.googleapis|gstatic|googletagmanager|google-analytics|cdn\.|unpkg|jsdelivr/i, relative(SITE, p));
  }
});

test('aucun innerHTML / outerHTML / insertAdjacentHTML / document.write / eval dans le code de l\'appli', () => {
  for (const p of textes.filter((x) => x.endsWith('.js'))) {
    const s = readFileSync(p, 'utf8').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(s, /\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write|\beval\(|new Function\(|setHTMLUnsafe/, relative(SITE, p));
  }
});

test('index.html : noindex, CSP stricte avec Trusted Types, manifeste, apple-touch-icon', () => {
  const html = readFileSync(join(SITE, 'index.html'), 'utf8');
  assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  assert.match(html, /Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self';/);
  assert.match(html, /require-trusted-types-for 'script'/);
  assert.doesNotMatch(html, /<script>(?!<)/, 'pas de script en ligne');
  assert.doesNotMatch(html, /style="/, 'pas de style en ligne');
  assert.match(html, /rel="manifest" href="manifest.webmanifest"/);
  assert.match(html, /rel="apple-touch-icon" href="icons\/apple-touch-icon.png"/);
  const pages = lister(SITE).filter((p) => p.endsWith('.html'));
  for (const p of pages) assert.match(readFileSync(p, 'utf8'), /noindex,nofollow/, relative(SITE, p));
});

test('manifeste PWA : nom, standalone, couleurs, icônes 192 et 512 présentes', () => {
  const m = JSON.parse(readFileSync(join(SITE, 'manifest.webmanifest'), 'utf8'));
  assert.equal(m.short_name, 'Vision 2027');
  assert.equal(m.display, 'standalone');
  assert.ok(m.theme_color && m.background_color);
  for (const ic of m.icons) assert.ok(existsSync(join(SITE, ic.src)), ic.src);
  assert.ok(m.icons.some((i) => i.sizes === '192x192') && m.icons.some((i) => i.sizes === '512x512'));
  const png = (p) => { const b = readFileSync(join(SITE, p)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  assert.deepEqual(png('icons/icon-192.png'), [192, 192]);
  assert.deepEqual(png('icons/icon-512.png'), [512, 512]);
  assert.deepEqual(png('icons/apple-touch-icon.png'), [180, 180]);
});

test('service worker : version et liste de fichiers à jour avec le contenu du site', () => {
  const sortie = execFileSync('node', [join(RACINE, 'tools/version-sw.mjs'), '--verifier'], { encoding: 'utf8' });
  assert.match(sortie, /à jour/);
  const sw = readFileSync(join(SITE, 'sw.js'), 'utf8');
  for (const f of ['./index.html', './app.css', './js/app.js', './js/calc.js', './manifest.webmanifest', './icons/icon-192.png']) assert.ok(sw.includes(`'${f}'`), f);
});

test('dépôt public : aucune donnée personnelle ni lien interne (Drive, playlist, vidéo réelles)', () => {
  const suivis = execFileSync('git', ['ls-files'], { cwd: RACINE, encoding: 'utf8' }).split('\n').filter(Boolean);
  const interdits = [new RegExp(['Mvo', 'ndo'].join(''), 'i'), /youtu\.be\//, /@gmail\.com/i, /\+33\s?\d/];
  // Tout lien Drive ou YouTube écrit en dur doit porter un identifiant manifestement fictif (« exemple… »).
  const liens = /(drive\.google\.com\/(?:file\/d|drive|open)[^'"`\s)]*|youtube\.com\/(?:watch\?v=|playlist\?list=)[^'"`\s)]*)/g;
  for (const f of suivis) {
    if (/\.(png|xlsx)$/.test(f)) continue;
    const s = readFileSync(join(RACINE, f), 'utf8');
    for (const motif of interdits) assert.doesNotMatch(s, motif, `${f} : ${motif}`);
    for (const [u] of s.matchAll(liens)) {
      const id = u.split(/\/d\/|v=|list=/)[1] || '';
      assert.ok(id === '' || id.startsWith('$') || /exemple|abcdefghij|mauvais|PL123/i.test(id), `${f} : lien réel possible ${u}`);
    }
  }
  assert.ok(!suivis.some((f) => f.startsWith('spec/') || f === 'SPEC.md'), 'les documents source restent hors du dépôt');
});
