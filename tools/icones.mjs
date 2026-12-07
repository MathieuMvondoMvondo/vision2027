#!/usr/bin/env node
// Génère les icônes PNG (192, 512, maskable 512, apple-touch 180) à partir du dessin SVG,
// avec le Chromium de Playwright déjà installé (aucun téléchargement).
//   node tools/icones.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from './playwright.mjs';

const svg = readFileSync(new URL('../site/icons/icon.svg', import.meta.url), 'utf8');
const plein = svg.replace('rx="116" ', ''); // carré plein : iOS et Android arrondissent eux-mêmes
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1B2030"/><g transform="translate(51.2 51.2) scale(.8)">${svg.replace(/^<svg[^>]*>/, '').replace('</svg>', '').replace('rx="116" ', '')}</g></svg>`;

const cibles = [
  ['icon-192.png', svg, 192],
  ['icon-512.png', svg, 512],
  ['icon-maskable-512.png', maskable, 512],
  ['apple-touch-icon.png', plein, 180],
];

const navigateur = await chromium.launch();
try {
  for (const [nom, source, taille] of cibles) {
    const page = await navigateur.newPage({ viewport: { width: taille, height: taille }, deviceScaleFactor: 1 });
    const fond = nom === 'icon-192.png' || nom === 'icon-512.png' ? 'transparent' : '#1B2030';
    await page.setContent(`<!doctype html><html><body style="margin:0;background:${fond}">${source.replace('<svg ', `<svg width="${taille}" height="${taille}" `)}</body></html>`);
    const png = await page.screenshot({ omitBackground: fond === 'transparent', clip: { x: 0, y: 0, width: taille, height: taille } });
    writeFileSync(new URL(`../site/icons/${nom}`, import.meta.url), png);
    console.log(`site/icons/${nom} (${taille} × ${taille})`);
    await page.close();
  }
} finally {
  await navigateur.close();
}
