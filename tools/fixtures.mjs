// Écrit les états de test (recette § 4 et démonstration fictive) en JSON pour le contrôle croisé LibreOffice.
import { writeFileSync, mkdirSync } from 'node:fs';
import { etatRecette } from '../tests/donnees-recette.mjs';
import { etatDemo } from './demo.mjs';
import { validerEtat } from '../site/js/model.js';

const dossier = new URL('../tests/fixtures/', import.meta.url);
mkdirSync(dossier, { recursive: true });
for (const [nom, etat] of [['recette', etatRecette()], ['demo', etatDemo()]]) {
  const v = validerEtat(JSON.parse(JSON.stringify(etat)));
  if (!v.ok) throw new Error(`${nom} : ${v.erreur}`);
  writeFileSync(new URL(`${nom}.etat.json`, dossier), JSON.stringify(etat, null, 1));
  console.log(`tests/fixtures/${nom}.etat.json`);
}
