// Sauvegarde, restauration, bilan du mois pour le mentor, export CSV.
// Fonctions pures en tête (testées sous Node), puis aides navigateur (partage, téléchargement).
import { AXES, MOIS, FORMAT, validerEtat } from './model.js';
import { calculer, lignesExport, ENTETES_EXPORT_A, ENTETES_EXPORT_B, statsHabitude } from './calc.js';
import { formatPct, formatNote, formatDateCourte, moisMinuscule, deMois } from './format.js';

export const TAILLE_MAX_IMPORT = 5 * 1024 * 1024;

// ——— Sauvegarde JSON ———
export function enveloppeSauvegarde(etat, maintenant) {
  return { application: 'vision2027', format: FORMAT, exporteLe: maintenant, dossier: etat };
}

export function lireSauvegarde(texte) {
  if (typeof texte !== 'string' || texte.length === 0) return { ok: false, erreur: 'fichier vide' };
  if (texte.length > TAILLE_MAX_IMPORT) return { ok: false, erreur: 'fichier trop lourd (5 Mo au plus)' };
  let objet;
  try { objet = JSON.parse(texte); } catch { return { ok: false, erreur: 'ce fichier n\'est pas une sauvegarde lisible (JSON invalide)' }; }
  if (!objet || typeof objet !== 'object' || Array.isArray(objet)) return { ok: false, erreur: 'contenu inattendu' };
  const cles = Object.keys(objet).sort().join(',');
  if (cles !== 'application,dossier,exporteLe,format') return { ok: false, erreur: 'ce fichier n\'est pas une sauvegarde Vision 2027' };
  if (objet.application !== 'vision2027') return { ok: false, erreur: 'ce fichier n\'est pas une sauvegarde Vision 2027' };
  if (objet.format !== FORMAT) return { ok: false, erreur: 'version de sauvegarde non reconnue' };
  if (typeof objet.exporteLe !== 'string' || Number.isNaN(Date.parse(objet.exporteLe))) return { ok: false, erreur: 'date de sauvegarde invalide' };
  const v = validerEtat(objet.dossier);
  if (!v.ok) return { ok: false, erreur: `sauvegarde refusée (${v.erreur})` };
  return { ok: true, etat: v.etat, exporteLe: objet.exporteLe };
}

export function nomFichierSauvegarde(dateIso) { return `vision2027-sauvegarde-${dateIso}.json`; }

// ——— Bilan du mois pour le mentor (texte court, prêt pour WhatsApp) ———
// Jamais la fiche, jamais les notes personnelles des entretiens.
export function texteBilanMois(etat, m) {
  const c = calculer(etat);
  const s = c.tdb.syntheses[m];
  const ind = c.tdb.indicateurs;
  const L = [];
  L.push(`Vision 2027 : mon bilan ${deMois(m)} 2027`);
  L.push('');
  if (s.total.saisis === 0) {
    L.push('Aucun objectif saisi ce mois-ci.');
  } else {
    L.push(`Objectifs : ${s.total.saisis} saisi${s.total.saisis > 1 ? 's' : ''}, ${s.total.atteints} atteint${s.total.atteints > 1 ? 's' : ''}, ${s.total.retard} en retard`);
    L.push(`Taux d'atteinte : ${formatPct(s.total.taux)}`);
    L.push(`Avancement moyen : ${formatPct(s.total.avancement)}`);
    L.push(`Note moyenne : ${formatNote(s.total.note)} sur 5`);
    L.push('');
    L.push('Avancement par axe :');
    s.axes.forEach((a, i) => {
      if (a.saisis === 0) return;
      L.push(`- ${AXES[i]} : ${formatPct(a.avancement)} (${a.atteints} atteint${a.atteints > 1 ? 's' : ''} sur ${a.saisis})`);
    });
    const sans = ind.sansObjectif[m];
    if (sans > 0) L.push(`Axes sans objectif : ${sans}`);
  }
  L.push('');
  const habitudes = etat.habitudes.filter((h) => h.nom.trim());
  if (habitudes.length) {
    L.push(`Habitudes (observance du mois : ${formatPct(ind.observance[m])}) :`);
    for (const hab of habitudes) {
      const st = statsHabitude(hab);
      L.push(`- ${hab.nom} : ${formatPct(st.mois[m], 'pas encore suivie')}`);
    }
    L.push('');
  }
  L.push(`Entretiens ce mois-ci : ${ind.entretiens[m]}`);
  const b = etat.mois[m].bilan;
  if (b.forts.trim() || b.ameliorer.trim() || b.engagements.trim()) {
    L.push('');
    L.push(`Bilan ${deMois(m)} :`);
    if (b.forts.trim()) L.push(`Points forts : ${b.forts.trim()}`);
    if (b.ameliorer.trim()) L.push(`Points à améliorer : ${b.ameliorer.trim()}`);
    if (b.engagements.trim()) L.push(`Engagements pour le mois suivant : ${b.engagements.trim()}`);
  }
  return L.join('\n');
}

// ——— Export CSV (onglet Export du classeur) ———
// Séparateur « ; », virgule décimale, UTF-8 avec BOM : s'ouvre tel quel dans Excel ou LibreOffice en français.
function cellule(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') {
    const t = Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
    return t.replace('.', ',');
  }
  let t = String(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) t = formatDateCourte(t);
  // Neutralise les formules (injection CSV) et protège séparateurs et guillemets.
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  if (/[;"\n\r]/.test(t)) t = `"${t.replace(/"/g, '""')}"`;
  return t;
}

export function csvExport(etat) {
  const { blocA, blocB } = lignesExport(etat);
  const lignes = [];
  lignes.push('Bloc A : indicateurs mensuels (12 lignes)');
  lignes.push(ENTETES_EXPORT_A.map(cellule).join(';'));
  for (const l of blocA) lignes.push(l.map(cellule).join(';'));
  lignes.push('');
  lignes.push('Bloc B : ligne du leader (identité, entretiens, diagnostic par axe)');
  lignes.push(ENTETES_EXPORT_B.map(cellule).join(';'));
  lignes.push(blocB.map(cellule).join(';'));
  return `\uFEFF${lignes.join('\r\n')}\r\n`;
}

export function nomFichierCsv(dateIso) { return `vision2027-indicateurs-${dateIso}.csv`; }

export { MOIS };

// ——— Aides navigateur ———
function mobile() { return matchMedia('(pointer: coarse)').matches; }

// Partage de fichier (feuille de partage du téléphone) si possible, sinon téléchargement.
export async function partagerOuTelecharger(contenu, nom, type, titre) {
  const blob = new Blob([contenu], { type });
  if (mobile() && typeof File === 'function' && navigator.canShare) {
    const fichier = new File([blob], nom, { type });
    if (navigator.canShare({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier], title: titre });
        return 'partage';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'annule';
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nom; a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'telechargement';
}

export async function partagerTexte(texte, titre) {
  if (navigator.share && mobile()) {
    try { await navigator.share({ text: texte, title: titre }); return 'partage'; } catch (e) {
      if (e && e.name === 'AbortError') return 'annule';
    }
  }
  try {
    await navigator.clipboard.writeText(texte);
    return 'copie';
  } catch {
    return 'echec';
  }
}
