#!/usr/bin/env node
// Essai navigateur du lien court « #b=<identifiant>.<clé> » (Chromium) : réception, mise à jour automatique à l'ouverture,
// progression gardée, mauvaise clé, identifiant inconnu, hors ligne. Bibliothèque FICTIVE écrite dans site/b/ le temps
// de l'essai, puis supprimée.   node tests/e2e/lien-court.mjs
import { readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../tools/playwright.mjs';
import { demarrerServeur } from '../../tools/serveur.mjs';
import { validerBibliotheque } from '../../site/js/model.js';
import { nouvelleSource, chiffrerBibliotheque } from '../../site/js/invite.js';

const SITE = fileURLToPath(new URL('../../site/', import.meta.url));
const exemple = JSON.parse(readFileSync(new URL('../../tools/exemple-invitation.json', import.meta.url), 'utf8'));
const CLE_STOCKAGE = 'vision2027.v1';
const resultats = [];
const verifier = (nom, ok, detail = '') => { resultats.push({ nom, ok: Boolean(ok), detail }); console.log(`${ok ? 'OK    ' : 'ÉCHEC '} ${nom}${detail ? ` — ${detail}` : ''}`); };

const source = nouvelleSource();
const fichier = `${SITE}b/${source.id}.json`;
const publier = async (bib) => { mkdirSync(`${SITE}b`, { recursive: true }); writeFileSync(fichier, JSON.stringify(await chiffrerBibliotheque(validerBibliotheque(bib).bibliotheque, source))); };
const { serveur, url } = await demarrerServeur(0);
const nav = await chromium.launch();
try {
  await publier(exemple);
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR' });
  const page = await ctx.newPage();
  const consoleMsgs = [], externes = [];
  page.on('console', (x) => { if (x.type() === 'error') consoleMsgs.push(x.text()); });
  page.on('pageerror', (e) => consoleMsgs.push(`exception: ${e.message}`));
  page.on('request', (r) => { if (!r.url().startsWith(url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) externes.push(r.url()); });
  const stockage = async () => JSON.parse(await page.evaluate((k) => localStorage.getItem(k), CLE_STOCKAGE) || 'null');
  const fermer = async () => { await page.locator('dialog[open] button').first().click(); await page.waitForSelector('dialog[open]', { state: 'detached' }).catch(() => {}); };

  // 1. Réception par le lien court
  await page.goto(`${url}#b=${source.id}.${source.cle}`);
  await page.waitForSelector('dialog[open]');
  const dlg = (await page.textContent('dialog[open]')).replace(/\s+/g, ' ');
  verifier('lien court : « Bibliothèque de formation reçue de Ton mentor »', dlg.includes('Bibliothèque de formation reçue de Ton mentor'), dlg.slice(0, 90));
  verifier('lien court : l’annonce « Réception… » disparaît dès la bibliothèque reçue', !(await page.locator('#annonces').innerText()).includes('Réception'));
  verifier('lien court : clé retirée de l’adresse', (await page.evaluate(() => location.hash)) === '#/formation');
  let e = await stockage();
  verifier('lien court : bibliothèque et source enregistrées (4 modules)', e.formation?.modules?.length === 4 && e.formation.source?.id === source.id && e.formation.source?.cle === source.cle);
  await page.getByRole('button', { name: 'Voir la formation' }).click();
  verifier('lien court : l’onglet Formation annonce la mise à jour automatique', (await page.textContent('main')).includes('se met à jour toute seule'));
  const recuLe1 = e.formation.recuLe;

  // 2. Le mentor republie (2 modules) : mise à jour à l'ouverture, progression gardée pour le même module
  await page.evaluate((k) => { const x = JSON.parse(localStorage.getItem(k)); x.progression['coeur-de-berger'] = { statut: 'Écouté', retiens: 'Garder', pratique: '', date: '' }; localStorage.setItem(k, JSON.stringify(x)); }, CLE_STOCKAGE);
  await publier({ ...exemple, modules: exemple.modules.slice(0, 2) });
  await page.waitForTimeout(1100);
  await page.reload();
  await page.getByText('mise à jour par ton mentor').waitFor({ timeout: 8000 });
  e = await stockage();
  verifier('mise à jour automatique à l’ouverture : 2 modules, annonce affichée', e.formation.modules.length === 2);
  verifier('mise à jour : progression du module gardé conservée, source inchangée', e.progression['coeur-de-berger']?.retiens === 'Garder' && e.formation.source.id === source.id);
  verifier('mise à jour : date de réception actualisée', e.formation.recuLe !== recuLe1, `${recuLe1} → ${e.formation.recuLe}`);
  verifier('mise à jour : l’écran affiché suit (plus que 2 cartes de module)', (await page.locator('main section.carte h2').count()) === 2);
  const recuLe2 = e.formation.recuLe;
  await page.waitForTimeout(1100);
  await page.reload(); await page.waitForSelector('main h1'); await page.waitForTimeout(1500);
  verifier('ouverture suivante sans changement publié : rien n’est réécrit', (await stockage()).formation.recuLe === recuLe2);

  // 3. Mauvaise clé : refus clair, dossier inchangé (chaque essai repart d'une page neuve : un simple changement
  // de fragment ne recharge pas l'appli)
  const avant = JSON.stringify(await stockage());
  const ouvrir = async (adresse) => { await page.goto('about:blank'); await page.goto(adresse); };
  await ouvrir(`${url}#b=${source.id}.${nouvelleSource().cle}`);
  await page.waitForSelector('dialog[open]');
  const d3 = (await page.textContent('dialog[open]')).replace(/\s+/g, ' ');
  verifier('mauvaise clé : « Lien d’invitation invalide », rien n’est écrit', d3.includes('Lien d’invitation invalide') && d3.includes('clé') && JSON.stringify(await stockage()) === avant, d3.slice(0, 100));
  await fermer();

  // 4. Identifiant inconnu : refus clair (le 404 du fichier est attendu dans la console)
  const nConsole = consoleMsgs.length;
  await ouvrir(`${url}#b=zz00000000.${source.cle}`);
  await page.waitForSelector('dialog[open]');
  const d4 = (await page.textContent('dialog[open]')).replace(/\s+/g, ' ');
  verifier('identifiant inconnu : « introuvable », rien n’est écrit', d4.includes('introuvable') && JSON.stringify(await stockage()) === avant, d4.slice(0, 100));
  consoleMsgs.splice(nConsole, consoleMsgs.length - nConsole, ...consoleMsgs.slice(nConsole).filter((m) => !/404|Failed to load resource/.test(m)));
  await fermer();

  // 5. Hors ligne (appli servie par le service worker) : « Pas de connexion », rien n'est écrit
  await ouvrir(`${url}#/accueil`);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); await page.waitForSelector('main h1');
  const controle = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
  await ctx.setOffline(true);
  const nC5 = consoleMsgs.length;
  await ouvrir(`${url}#b=${source.id}.${source.cle}`);
  await page.waitForSelector('dialog[open]');
  const d5 = (await page.textContent('dialog[open]')).replace(/\s+/g, ' ');
  verifier('hors ligne : « Pas de connexion », dossier inchangé', controle && d5.includes('Pas de connexion') && JSON.stringify(await stockage()) === avant, d5.slice(0, 100));
  consoleMsgs.splice(nC5, consoleMsgs.length - nC5, ...consoleMsgs.slice(nC5).filter((m) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|Failed to load resource/.test(m)));
  await fermer();
  await ctx.setOffline(false);

  verifier('console propre (hors erreurs réseau attendues)', consoleMsgs.length === 0, consoleMsgs.slice(0, 3).join(' | '));
  verifier('aucune requête vers un autre domaine', externes.length === 0, externes.slice(0, 3).join(' '));
  await ctx.close();
} finally {
  rmSync(fichier, { force: true });
  await nav.close();
  serveur.close();
}
const echecs = resultats.filter((r) => !r.ok).length;
console.log(`\n${resultats.length - echecs}/${resultats.length} vérifications réussies`);
process.exit(echecs ? 1 : 0);
