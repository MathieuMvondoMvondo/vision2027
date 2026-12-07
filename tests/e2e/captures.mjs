// Captures de chaque écran (390 × 844 clair et sombre, 1280 × 800) avec données fictives, et audit automatique.
//   node tests/e2e/captures.mjs [filtre]
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { chromium } from '../../tools/playwright.mjs';
import { demarrerServeur } from '../../tools/serveur.mjs';
import { etatDemo, DATE_DEMO } from '../../tools/demo.mjs';
import { STORAGE_KEY } from '../../site/js/model.js';
import { encoderInvitation } from '../../site/js/invite.js';
import { auditPage } from './audit.mjs';

const SORTIE = new URL('../../captures/', import.meta.url);
const filtre = process.argv[2] || '';
if (!filtre && existsSync(SORTIE)) rmSync(SORTIE, { recursive: true });
mkdirSync(SORTIE, { recursive: true });

const CONFIGS = [
  { nom: '390-clair', width: 390, height: 844, scheme: 'light', mobile: true },
  { nom: '390-sombre', width: 390, height: 844, scheme: 'dark', mobile: true },
  { nom: '1280-clair', width: 1280, height: 800, scheme: 'light', mobile: false },
];

const demo = JSON.stringify(etatDemo());
const vide = null;
const invitation = encoderInvitation(JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../../tools/exemple-invitation.json', import.meta.url), 'utf8')));

// [id, route, données, date, action facultative, pleinePage]
const ECRANS = [
  ['01-accueil', '#/accueil', demo, DATE_DEMO],
  ['02-objectifs', '#/objectifs/4', demo, DATE_DEMO],
  ['03-habitudes-semaine', '#/habitudes', demo, DATE_DEMO],
  ['04-habitudes-annee', '#/habitudes/annee', demo, DATE_DEMO],
  ['05-habitudes-liste', '#/habitudes/gerer', demo, DATE_DEMO],
  ['06-entretiens', '#/entretiens', demo, DATE_DEMO],
  ['07-entretien-formulaire', '#/entretiens', demo, DATE_DEMO, async (p) => { await p.click('.entree'); await p.waitForSelector('dialog[open]'); }, false],
  ['08-plus', '#/plus', demo, DATE_DEMO],
  ['09-fiche', '#/fiche', demo, DATE_DEMO],
  ['10-diagnostic', '#/diagnostic', demo, DATE_DEMO],
  ['11-vision', '#/vision', demo, DATE_DEMO],
  ['12-bilans-t1', '#/bilans/t1', demo, DATE_DEMO],
  ['13-bilan-annuel', '#/bilans/annuel', demo, DATE_DEMO],
  ['14-formation', '#/formation', demo, DATE_DEMO],
  ['15-guide', '#/guide', demo, DATE_DEMO],
  ['16-sauvegarde', '#/sauvegarde', demo, DATE_DEMO],
  ['17-premier-lancement', '#/accueil', vide, '2026-12-15'],
  ['18-objectifs-avant-2027', '#/objectifs', vide, '2026-12-15'],
  ['19-formation-vide', '#/formation', vide, '2026-12-15'],
  ['20-invitation-recue', `#invitation=${invitation}`, vide, '2026-12-15', async (p) => { await p.waitForSelector('dialog[open]'); }, false],
  ['21-invitation-invalide', '#invitation=eyJ2IjoyfQ', vide, '2026-12-15', async (p) => { await p.waitForSelector('dialog[open]'); }, false],
];

const { serveur, url } = await demarrerServeur(0);
const nav = await chromium.launch({ args: ['--disable-lcd-text', '--font-render-hinting=none', '--lang=fr-FR'], env: { ...process.env, LANG: 'fr_FR.UTF-8', LANGUAGE: 'fr' } });
const resume = {};
let total = 0;
try {
  for (const cfg of CONFIGS) {
    resume[cfg.nom] = {};
    for (const [id, route, donnees, date, action, pleinePage = true] of ECRANS) {
      if (filtre && !`${id}-${cfg.nom}`.includes(filtre)) continue;
      const ctx = await nav.newContext({
        viewport: { width: cfg.width, height: cfg.height }, deviceScaleFactor: 2, isMobile: cfg.mobile, hasTouch: cfg.mobile,
        colorScheme: cfg.scheme, locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce',
      });
      if (donnees) await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [STORAGE_KEY, donnees]);
      const page = await ctx.newPage();
      await page.clock.setFixedTime(new Date(`${date}T09:30:00+01:00`));
      const messages = [];
      page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) messages.push(`${m.type()}: ${m.text()}`); });
      page.on('pageerror', (e) => messages.push(`exception: ${e.message}`));
      await page.goto(`${url}${route}`);
      await page.waitForSelector('main h1, dialog[open]');
      if (action) await action(page);
      await page.waitForTimeout(300);
      const audit = await page.evaluate(auditPage);
      const nomFichier = `${id}-${cfg.nom}`;
      await page.screenshot({ path: new URL(`${nomFichier}.png`, SORTIE).pathname });
      total += 1;
      if (pleinePage) {
        await page.evaluate(() => { const f = new CSSStyleSheet(); f.replaceSync('.onglets{position:static!important}.entete{position:static!important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, f]; });
        await page.setViewportSize({ width: cfg.width, height: cfg.height });
        await page.screenshot({ path: new URL(`pleine-page/${nomFichier}.png`, SORTIE).pathname, fullPage: true, scale: 'css' });
        total += 1;
      }
      resume[cfg.nom][id] = { ...audit, console: messages };
      const n = audit.debordements.length + audit.cibles.length + audit.contrastes.length + messages.length;
      console.log(`${nomFichier} : hauteur ${audit.hauteur}, débordements ${audit.debordements.length}, cibles<44 ${audit.cibles.length}, contrastes ${audit.contrastes.length}, tronqués ${audit.tronques.length}, console ${messages.length}${n ? ' ⚠' : ''}`);
      await ctx.close();
    }
  }
} finally {
  await nav.close();
  serveur.close();
}
writeFileSync(new URL(filtre ? `audit-${filtre}.json` : 'audit.json', SORTIE), JSON.stringify(resume, null, 1));
console.log(`${total} captures écrites dans captures/`);
