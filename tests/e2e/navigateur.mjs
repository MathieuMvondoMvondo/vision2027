// Preuves en navigateur sans interface (Chromium de Playwright ; WebKit en complément) :
// console propre, aucune requête externe, saisie → rechargement, sauvegarde → restauration à l'identique,
// invitation valide / invalide / piégée, hors ligne après une première visite, mise à jour du service worker,
// tout effacer en deux confirmations.
//   node tests/e2e/navigateur.mjs
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, webkit } from '../../tools/playwright.mjs';
import { demarrerServeur } from '../../tools/serveur.mjs';
import { etatDemo, DATE_DEMO } from '../../tools/demo.mjs';
import { STORAGE_KEY } from '../../site/js/model.js';
import { encoderInvitation } from '../../site/js/invite.js';

const resultats = [];
const verifier = (nom, ok, detail = '') => { resultats.push({ nom, ok: Boolean(ok), detail }); console.log(`${ok ? 'OK    ' : 'ÉCHEC '} ${nom}${detail ? ` — ${detail}` : ''}`); };
const remplacements = {};
const journal = [];
const { serveur, url } = await demarrerServeur(0, journal, remplacements);
const DEMO = JSON.stringify(etatDemo());
const exemple = JSON.parse(readFileSync(new URL('../../tools/exemple-invitation.json', import.meta.url), 'utf8'));
const tmp = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'v27-'));
const ROUTES = ['accueil', 'objectifs/4', 'habitudes', 'habitudes/annee', 'habitudes/gerer', 'entretiens', 'plus', 'fiche', 'diagnostic', 'vision', 'bilans/t1', 'bilans/annuel', 'formation', 'guide', 'sauvegarde'];

function surveiller(page) {
  const m = { console: [], externes: [], dialogs: [] };
  page.on('console', (x) => { if (['error', 'warning'].includes(x.type())) m.console.push(`${x.type()}: ${x.text()}`); });
  page.on('pageerror', (e) => m.console.push(`exception: ${e.message}`));
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(url) && !u.startsWith('data:') && !u.startsWith('blob:')) m.externes.push(u); });
  page.on('dialog', (d) => { m.dialogs.push(d.message()); d.dismiss().catch(() => {}); });
  return m;
}

async function contexte(nav, { donnees = null, date = DATE_DEMO, mobile = true, sw = 'allow' } = {}) {
  const ctx = await nav.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: mobile && nav === navC ? true : undefined, hasTouch: mobile,
    locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: sw, acceptDownloads: true,
  });
  if (donnees) await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [STORAGE_KEY, donnees]);
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(`${date}T09:30:00+02:00`));
  return { ctx, page, m: surveiller(page) };
}
const lireStockage = (page) => page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY);
const attendreEcriture = (page) => page.waitForTimeout(700);

const navC = await chromium.launch({ args: ['--disable-lcd-text'] });
try {
  // 1. Tous les écrans : console propre, aucune requête vers un autre domaine
  {
    const { ctx, page, m } = await contexte(navC, { donnees: DEMO });
    for (const r of ROUTES) { await page.goto(`${url}#/${r}`); await page.waitForSelector('main h1'); await page.waitForTimeout(150); }
    await page.goto(`${url}#/entretiens`); await page.click('.entree'); await page.waitForSelector('dialog[open]'); await page.keyboard.press('Escape');
    verifier('15 écrans + formulaire d’entretien : aucune erreur ni avertissement console', m.console.length === 0, m.console.slice(0, 3).join(' | '));
    verifier('aucune requête vers un autre domaine (polices, CDN, statistiques)', m.externes.length === 0, m.externes.slice(0, 3).join(' '));
    const tt = await page.evaluate(() => { try { document.createElement('div').innerHTML = '<b>x</b>'; return 'accepté'; } catch { return 'bloqué'; } });
    verifier('Trusted Types actif : une affectation innerHTML est bloquée par la page', tt === 'bloqué', tt);
    await ctx.close();
  }

  // 2. Saisie → rechargement → données présentes
  {
    const { ctx, page, m } = await contexte(navC, { date: '2027-01-15' });
    await page.goto(`${url}#/fiche`);
    await page.getByLabel('Nom complet').fill('Élie Test');
    await page.getByLabel('Mentor / référent principal').fill('Mentor Test');
    await page.goto(`${url}#/objectifs/1`);
    await page.locator('details.axe').first().locator(':scope > summary').click();
    await page.getByLabel('Objectif 1').first().fill('Prier 30 min');
    await page.getByLabel('Statut').first().selectOption('Atteint');
    await page.goto(`${url}#/habitudes/gerer`);
    await page.getByRole('button', { name: 'Ajouter une habitude' }).click();
    await page.getByLabel('Habitude', { exact: true }).fill('Prier le matin');
    await page.goto(`${url}#/habitudes`);
    await page.getByRole('button', { name: 'Prier le matin : Fait' }).click();
    await attendreEcriture(page);
    await page.reload();
    await page.waitForSelector('main h1');
    const h1 = await page.textContent('main h1');
    const presse = await page.getByRole('button', { name: 'Prier le matin : Fait' }).getAttribute('aria-pressed');
    await page.goto(`${url}#/fiche`);
    const nom = await page.getByLabel('Nom complet').inputValue();
    const e = JSON.parse(await lireStockage(page));
    await page.goto(`${url}#/accueil`);
    const saisis = await page.locator('.chiffre .valeur').first().textContent();
    verifier('saisie → rechargement : fiche, objectif, habitude cochée retrouvés',
      nom === 'Élie Test' && presse === 'true' && e.mois[0].objectifs[0][0].objectif === 'Prier 30 min' && e.mois[0].objectifs[0][0].statut === 'Atteint' && e.habitudes[0].semaines[1] === 1 && saisis === '1',
      `nom=${nom}, habitude=${presse}, objectifs saisis en janvier=${saisis}, écran=${h1}`);
    verifier('clé de stockage versionnée « vision2027.v1 »', e.format === 1);
    verifier('console propre pendant la saisie', m.console.length === 0, m.console.join(' | '));
    await ctx.close();
  }

  // 3. Sauvegarde puis restauration à l'identique
  {
    const { ctx, page, m } = await contexte(navC, { donnees: DEMO, mobile: false });
    await page.goto(`${url}#/sauvegarde`);
    await page.waitForSelector('main h1');
    const avant = JSON.parse(await lireStockage(page));
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Sauvegarder mon dossier' }).click()]);
    const chemin = join(tmp, dl.suggestedFilename());
    await dl.saveAs(chemin);
    const fichier = JSON.parse(readFileSync(chemin, 'utf8'));
    verifier('sauvegarde : fichier JSON daté, contenu identique au dossier', /^vision2027-sauvegarde-2027-04-14\.json$/.test(dl.suggestedFilename()) && JSON.stringify(fichier.dossier) === JSON.stringify(avant), dl.suggestedFilename());
    // On abîme le dossier, puis on restaure
    await page.evaluate((k) => { const e = JSON.parse(localStorage.getItem(k)); e.fiche.nom = 'Autre'; e.entretiens = []; localStorage.setItem(k, JSON.stringify(e)); }, STORAGE_KEY);
    await page.reload(); await page.waitForSelector('main h1');
    await page.setInputFiles('#fichier-restaurer', chemin);
    await page.waitForSelector('dialog[open]');
    const texteDlg = await page.textContent('dialog[open]');
    await page.getByRole('button', { name: 'Remplacer mon dossier' }).click();
    await page.waitForTimeout(400);
    const apres = JSON.parse(await lireStockage(page));
    verifier('restauration : confirmation demandée avant d’écraser', /Remplacer ton dossier/.test(texteDlg));
    verifier('restauration : dossier revenu à l’identique (comparaison JSON complète)', JSON.stringify(apres) === JSON.stringify(fichier.dossier));
    // Fichier piégé : refusé, rien n'est écrit
    await page.goto(`${url}#/sauvegarde`); await page.waitForSelector('main h1');
    const brut = await lireStockage(page);
    const piege = join(tmp, 'piege.json');
    const f2 = structuredClone(fichier); f2.dossier.mois[0].objectifs[0][0].avancement = 7; writeFileSync(piege, JSON.stringify(f2));
    await page.setInputFiles('#fichier-restaurer', piege);
    await page.waitForSelector('dialog[open]');
    const refus = await page.textContent('dialog[open]');
    await page.getByRole('button', { name: 'Compris' }).click();
    verifier('restauration d’un fichier invalide : refus clair, dossier inchangé', /Restauration impossible/.test(refus) && (await lireStockage(page)) === brut, refus.replace(/\s+/g, ' ').slice(0, 120));
    const [dlc] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter les indicateurs (CSV)' }).click()]);
    const csv = readFileSync(await dlc.path(), 'utf8');
    verifier('export CSV téléchargé avec les en-têtes du classeur', csv.includes('Mois n°;Mois;Avanc. Spirituel') && csv.includes('Nom;Dernier entretien;Prochain RDV'), dlc.suggestedFilename());
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Copier' }).click();
    const presse = await page.evaluate(() => navigator.clipboard.readText());
    verifier('bilan du mois copié : sans la fiche ni les notes personnelles', presse.includes('mon bilan d’avril 2027') && !presse.includes('Josué') && !presse.includes('06 00') && !presse.includes('Penser à prendre'), presse.split('\n')[0]);
    // Impression : la vue d'impression est construite, puis Chromium en fait un PDF A4 (window.print neutralisé).
    await page.evaluate(() => { window.print = () => {}; });
    await page.getByRole('button', { name: 'Imprimer mon dossier' }).click();
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true });
    await page.emulateMedia({ media: 'screen' });
    const cheminPdf = new URL('../../captures/impression-demo.pdf', import.meta.url);
    writeFileSync(cheminPdf, pdf);
    let textePdf = '';
    try { textePdf = execFileSync('pdftotext', ['-layout', cheminPdf.pathname, '-'], { encoding: 'utf8' }); } catch { textePdf = ''; }
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    const sections = ['Ma fiche', 'Ma vision 2027', 'Diagnostic : synthèse par axe', 'Objectifs d’avril 2027', 'Bilans'];
    verifier('impression : PDF A4 avec fiche, vision, diagnostic, mois en cours et bilans, sans la navigation',
      pages >= 3 && (textePdf === '' || (sections.every((x) => textePdf.includes(x)) && !textePdf.includes('Entretiens\n') && !textePdf.includes('Sauvegarder mon dossier'))),
      `${pages} pages${textePdf ? '' : ' (pdftotext absent : contenu non relu)'}`);
    verifier('console propre (sauvegarde, restauration, export)', m.console.length === 0, m.console.join(' | '));
    await ctx.close();
  }

  // 4. Invitation valide : reçue, enregistrée, fragment retiré ; moments clés et liens construits par l'appli
  {
    const { ctx, page, m } = await contexte(navC, {});
    await page.goto(`${url}#invitation=${encoderInvitation(exemple)}`);
    await page.waitForSelector('dialog[open]');
    const dlg = await page.textContent('dialog[open]');
    const hash = await page.evaluate(() => location.hash);
    const e = JSON.parse(await lireStockage(page));
    await page.getByRole('button', { name: 'Voir la formation' }).click();
    const h1 = await page.textContent('main h1');
    const liens = await page.$$eval('main a[target]', (as) => as.map((a) => ({ href: a.href, rel: a.rel, target: a.target })));
    const moments = await page.$$eval('main a.moment', (as) => as.map((a) => ({ t: a.textContent, href: a.href })));
    verifier('invitation valide : « Bibliothèque de formation reçue de Ton mentor »', dlg.includes('Bibliothèque de formation reçue de Ton mentor'), dlg.replace(/\s+/g, ' ').slice(0, 90));
    verifier('invitation valide : fragment retiré de l’adresse (history.replaceState)', hash === '#/formation', hash);
    verifier('invitation valide : bibliothèque enregistrée dans le dossier local', e.formation?.modules?.length === 4 && e.formation.theme === exemple.theme);
    verifier('thème affiché comme titre de l’onglet Formation', h1.replace(/\u00A0/g, ' ').replace(/\u2019/g, "'") === exemple.theme, h1);
    verifier('5 moments clés cliquables, avec &t=<secondes>s', moments.length === 5 && moments[1].href.endsWith('&t=4350s') && moments[1].t.includes('1:12:30'), moments.map((x) => x.t).join(' | '));
    const nomAccessible = await page.getByRole('link', { name: 'Les 3 besoins d’une âme — 1:12:30 (Partie 2)', exact: true }).count();
    verifier('moment clé lu « Les 3 besoins d’une âme — 1:12:30 (Partie 2) » par les lecteurs d’écran', nomAccessible === 1);
    verifier('vidéo avec début : …watch?v=exemple0001&list=…&t=95s', liens.some((l) => l.href === 'https://www.youtube.com/watch?v=exemple0001&list=PLexemple0000000000&t=95s'));
    verifier('liens externes : nouvel onglet, rel="noopener noreferrer", domaines YouTube/Drive seulement',
      liens.length > 0 && liens.every((l) => l.target === '_blank' && l.rel === 'noopener noreferrer' && /^https:\/\/(www\.youtube\.com\/(watch|playlist)|drive\.google\.com\/file\/d\/)/.test(l.href)), `${liens.length} liens`);
    // Nouveau lien : la progression des modules au même id est conservée
    await page.evaluate((k) => { const x = JSON.parse(localStorage.getItem(k)); x.progression['coeur-de-berger'] = { statut: 'Écouté', retiens: 'Garder', pratique: '', date: '' }; x.progression['prendre-soin-des-ames'] = { statut: 'En cours', retiens: 'Perdre', pratique: '', date: '' }; localStorage.setItem(k, JSON.stringify(x)); }, STORAGE_KEY);
    await page.reload(); await page.waitForSelector('main h1');
    const deux = structuredClone(exemple); deux.modules = [deux.modules[0], { id: 'nouveau-module', t: 'Nouveau module', videos: [['exemple0009', 'Partie 1']] }];
    await page.goto(`${url}#invitation=${encoderInvitation(deux)}`);
    await page.waitForSelector('dialog[open]');
    const e2 = JSON.parse(await lireStockage(page));
    verifier('nouveau lien : bibliothèque remplacée, progression gardée pour le même id seulement',
      e2.formation.modules.length === 2 && e2.progression['coeur-de-berger']?.retiens === 'Garder' && !e2.progression['prendre-soin-des-ames']);
    verifier('console propre (invitation)', m.console.length === 0 && m.externes.length === 0, m.console.join(' | '));
    await ctx.close();
  }

  // 5. Invitations invalides : message clair, rien n'est écrit
  {
    const { ctx, page, m } = await contexte(navC, { donnees: DEMO });
    await page.goto(`${url}#/accueil`); await page.waitForSelector('main h1');
    const brut = await lireStockage(page);
    const cas = [
      ['version 2', encoderInvitation({ ...exemple, v: 2 })],
      ['secondes hors bornes', encoderInvitation({ ...exemple, modules: [{ id: 'a', t: 'A', videos: [['exemple0001', 'P', 90000]] }] })],
      ['21 moments', encoderInvitation({ ...exemple, modules: [{ id: 'a', t: 'A', videos: [['exemple0001', 'P']], moments: Array.from({ length: 21 }, (_, i) => [`M${i}`, i]) }] })],
      ['base64 abîmé', 'eyJ2IjoxLCJtZW50b3Ii%%%'],
      ['JSON tronqué', encoderInvitation(exemple).slice(0, 60)],
    ];
    let tous = true;
    const details = [];
    for (const [nom, charge] of cas) {
      await page.goto(`${url}#invitation=${charge}`);
      await page.waitForSelector('dialog[open]');
      const t = await page.textContent('dialog[open]');
      const ok = /Lien d’invitation invalide/.test(t) && /Rien n’a été enregistré/.test(t) && (await lireStockage(page)) === brut && !(await page.evaluate(() => location.hash)).includes('invitation');
      if (!ok) tous = false;
      details.push(`${nom}:${ok ? 'refusé' : 'PROBLÈME'}`);
      if (process.env.DEBUG_V27) console.log(nom, await page.locator('dialog[open]').count(), await page.evaluate(() => { const b = [...document.querySelectorAll('dialog[open] button')].pop(); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return `${JSON.stringify(r)} ${e.tagName}.${e.className} vh=${innerHeight}`; }));
      await page.locator('dialog[open]').getByRole('button', { name: 'Compris' }).click();
    }
    verifier('5 invitations invalides refusées, message clair, dossier inchangé octet pour octet', tous, details.join(', '));
    verifier('console propre (invitations invalides)', m.console.length === 0, m.console.join(' | '));
    await ctx.close();
  }

  // 6. Titre piège affiché comme texte
  {
    const { ctx, page, m } = await contexte(navC, {});
    const piege = { v: 1, mentor: '<b>Mentor</b>', theme: '<script>alert(2)</script>', modules: [{ id: 'piege', t: '<img src=x onerror=alert(1)>', videos: [['exemple0001', '<i>p</i>', 5]], moments: [['<svg onload=alert(3)>', 0, 30]] }] };
    await page.goto(`${url}#invitation=${encoderInvitation(piege)}`);
    await page.waitForSelector('dialog[open]');
    const dlg = await page.textContent('dialog[open]');
    await page.getByRole('button', { name: 'Voir la formation' }).click();
    await page.waitForTimeout(300);
    const h2 = await page.textContent('main h2');
    const h1 = await page.textContent('main h1');
    const balises = await page.evaluate(() => document.querySelectorAll('main img, main script, main b, main i, main svg[onload]').length);
    verifier('titre piège <img src=x onerror=alert(1)> affiché comme texte, aucune alerte, aucune balise créée',
      h2 === '<img src=x onerror=alert(1)>' && h1 === '<script>alert(2)</script>' && dlg.includes('<b>Mentor</b>') && m.dialogs.length === 0 && balises === 0,
      `h2=${h2}, alertes=${m.dialogs.length}, balises=${balises}`);
    await ctx.close();
  }

  // 7. Hors ligne après une première visite + 8. mise à jour du service worker
  {
    const { ctx, page, m } = await contexte(navC, { donnees: DEMO });
    await page.goto(`${url}#/accueil`);
    await page.waitForSelector('main h1');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 10000 });
    const cles = await page.evaluate(() => caches.keys());
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('main h1', { timeout: 10000 });
    const h1 = await page.textContent('main h1');
    await page.goto(`${url}#/diagnostic`);
    await page.waitForSelector('main h1');
    const h1b = await page.textContent('main h1');
    verifier('hors ligne après une première visite : l’appli se charge depuis le cache', h1 === 'Bonjour Josué' && h1b === 'Diagnostic', `${cles.join(',')} → ${h1} / ${h1b}`);
    await ctx.setOffline(false);
    // Nouvelle version publiée : sw.js change → installation → bandeau → mise à jour → nouveau cache seul
    const ancien = cles[0];
    remplacements['/sw.js'] = (t) => t.replace(/const VERSION = '([^']+)'/, "const VERSION = '$1-maj'");
    await page.goto(`${url}#/accueil`);
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
    await page.getByRole('button', { name: 'Mettre à jour' }).waitFor({ timeout: 15000 });
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Mettre à jour' }).click()]);
    await page.waitForSelector('main h1');
    await page.waitForTimeout(500);
    const apres = await page.evaluate(() => caches.keys());
    verifier('nouvelle version : bandeau « Mettre à jour », rechargement, ancien cache supprimé', apres.length === 1 && apres[0] === `${ancien}-maj`, `${ancien} → ${apres.join(',')}`);
    delete remplacements['/sw.js'];
    verifier('console propre (hors ligne et mise à jour)', m.console.filter((x) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|net::/.test(x)).length === 0, m.console.join(' | '));
    await ctx.close();
  }

  // 9. Tout effacer : deux confirmations
  {
    const { ctx, page, m } = await contexte(navC, { donnees: DEMO });
    await page.goto(`${url}#/sauvegarde`);
    await page.waitForSelector('main h1');
    await page.getByRole('button', { name: 'Tout effacer' }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByRole('button', { name: 'Tout effacer' }).last().click();
    const encore = await page.locator('dialog[open]').count();
    const avant = await lireStockage(page);
    await page.getByLabel('Pour confirmer, écris EFFACER').fill('EFFACER');
    await page.getByRole('button', { name: 'Tout effacer' }).last().click();
    await page.waitForSelector('main h1');
    const h1 = await page.textContent('main h1');
    const stock = await lireStockage(page);
    verifier('tout effacer : refusé sans le mot EFFACER, puis effacé après la 2e confirmation', encore === 1 && avant !== null && stock === null && h1 === 'Bonjour', `h1=${h1}`);
    verifier('console propre (effacement)', m.console.length === 0, m.console.join(' | '));
    await ctx.close();
  }
} finally {
  await navC.close();
}

// 10. WebKit (moteur de Safari) : chargement de tous les écrans et persistance
try {
  const navW = await webkit.launch();
  try {
    const ctx = await navW.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [STORAGE_KEY, DEMO]);
    const page = await ctx.newPage();
    const m = surveiller(page);
    await page.clock.setFixedTime(new Date(`${DATE_DEMO}T09:30:00+02:00`));
    for (const r of ROUTES) { await page.goto(`${url}#/${r}`); await page.waitForSelector('main h1'); }
    await page.goto(`${url}#/fiche`);
    await page.getByLabel('Profession').fill('Infirmier');
    await page.waitForTimeout(700);
    await page.reload(); await page.waitForSelector('main h1');
    const v = await page.getByLabel('Profession').inputValue();
    const erreurs = m.console.filter((x) => !/Trusted Types|trusted-types|require-trusted-types-for/i.test(x));
    verifier('WebKit : 15 écrans sans erreur, saisie conservée après rechargement', erreurs.length === 0 && v === 'Infirmier', erreurs.slice(0, 2).join(' | ') || `profession=${v}`);
    await ctx.close();
  } finally {
    await navW.close();
  }
} catch (e) {
  verifier('WebKit : lancement', false, e.message.split('\n')[0]);
}

serveur.close();
const ok = resultats.filter((r) => r.ok).length;
console.log(`\n${ok}/${resultats.length} vérifications réussies dans le navigateur.`);
writeFileSync(new URL('./resultats-navigateur.json', import.meta.url), JSON.stringify({ date: new Date().toISOString(), reussies: ok, total: resultats.length, resultats }, null, 1));
process.exit(ok === resultats.length ? 0 : 1);
