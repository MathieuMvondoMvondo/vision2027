#!/usr/bin/env node
// Recalcule la liste des fichiers mis en cache et l'empreinte VERSION du service worker.
// À lancer après toute modification de site/ (les tests échouent si on l'oublie).
//   node tools/version-sw.mjs          → réécrit site/sw.js
//   node tools/version-sw.mjs --verifier → code 1 si site/sw.js n'est pas à jour
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = fileURLToPath(new URL('../site/', import.meta.url));
const SW = join(SITE, 'sw.js');

function lister(dossier) {
  const out = [];
  for (const nom of readdirSync(dossier).sort()) {
    if (nom.startsWith('.')) continue;
    const p = join(dossier, nom);
    if (statSync(p).isDirectory()) out.push(...lister(p));
    else out.push(p);
  }
  return out;
}

export function calculer() {
  // site/b/ (bibliothèques chiffrées des liens courts) n'entre ni dans le cache ni dans l'empreinte :
  // republier une bibliothèque ne doit pas déclencher une mise à jour de l'appli.
  const fichiers = lister(SITE).filter((p) => p !== SW && !p.endsWith('.map') && !relative(SITE, p).split(sep).join('/').startsWith('b/'));
  const hache = createHash('sha256');
  const chemins = [];
  for (const p of fichiers) {
    const rel = relative(SITE, p).split(sep).join('/');
    chemins.push(`./${rel}`);
    hache.update(rel);
    hache.update('\0');
    hache.update(readFileSync(p));
    hache.update('\0');
  }
  const version = `vision2027-${hache.digest('hex').slice(0, 12)}`;
  const bloc = [
    '// <version-sw> (généré par tools/version-sw.mjs : ne pas modifier à la main)',
    `const VERSION = '${version}';`,
    'const FICHIERS = [',
    "  './',",
    ...chemins.map((c) => `  '${c}',`),
    '];',
    '// </version-sw>',
  ].join('\n');
  return { version, chemins, bloc };
}

const MOTIF = /\/\/ <version-sw>[\s\S]*?\/\/ <\/version-sw>/;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const sw = readFileSync(SW, 'utf8');
  const { version, chemins, bloc } = calculer();
  if (!MOTIF.test(sw)) { console.error('Marqueurs <version-sw> introuvables dans site/sw.js'); process.exit(1); }
  const neuf = sw.replace(MOTIF, bloc);
  if (process.argv.includes('--verifier')) {
    if (neuf !== sw) { console.error('site/sw.js n\'est pas à jour : lance « node tools/version-sw.mjs ».'); process.exit(1); }
    console.log(`site/sw.js à jour (${version}, ${chemins.length} fichiers).`);
  } else {
    writeFileSync(SW, neuf);
    console.log(`site/sw.js : ${version}, ${chemins.length} fichiers en cache.`);
  }
}
