#!/usr/bin/env node
// Petit serveur statique local pour les essais (site/ uniquement, fichiers cachés refusés).
//   node tools/serveur.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('../site/', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};

export function demarrerServeur(port = 0, journal = null, remplacements = null) {
  const serveur = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      let chemin = decodeURIComponent(url.pathname);
      if (chemin.endsWith('/')) chemin += 'index.html';
      const segments = chemin.split('/').filter(Boolean);
      if (segments.some((s) => s.startsWith('.') || s === '..')) { res.writeHead(404); res.end(); return; }
      const fichier = normalize(join(RACINE, ...segments));
      if (!fichier.startsWith(RACINE)) { res.writeHead(404); res.end(); return; }
      const st = await stat(fichier);
      if (!st.isFile()) throw new Error('pas un fichier');
      let corps = await readFile(fichier);
      if (remplacements && remplacements[chemin]) corps = Buffer.from(remplacements[chemin](corps.toString('utf8')));
      if (journal) journal.push(chemin);
      res.writeHead(200, { 'Content-Type': TYPES[extname(fichier)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
      res.end(corps);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Introuvable');
    }
  });
  return new Promise((ok) => serveur.listen(port, '127.0.0.1', () => ok({ serveur, port: serveur.address().port, url: `http://127.0.0.1:${serveur.address().port}/` })));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { url } = await demarrerServeur(Number(process.argv[2] || 8027));
  console.log(`Vision 2027 servie sur ${url}`);
}
