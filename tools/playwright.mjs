// Accès au playwright-core local (1.58.2, accordé aux navigateurs déjà présents dans ~/.cache/ms-playwright).
// Rien n'est téléchargé : si le module manque, voir README (« Outils de test »).
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const chemin = process.env.PLAYWRIGHT_CORE || fileURLToPath(new URL('../.deps/playwright-core/index.mjs', import.meta.url));
if (!existsSync(chemin)) {
  console.error(`playwright-core introuvable (${chemin}). Voir README, section « Outils de test ».`);
  process.exit(3);
}
const pw = await import(chemin);
export const chromium = pw.chromium;
export const webkit = pw.webkit;
