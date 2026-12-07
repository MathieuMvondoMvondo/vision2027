// Mise en forme française des nombres et des dates (sans dépendre de la langue du navigateur).

const NBSP = '\u00A0';
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS_MIN = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

function decimale(v, chiffres) {
  const s = (Math.round(v * 10 ** chiffres) / 10 ** chiffres).toFixed(chiffres);
  return s.replace(/\.0+$/, '').replace('.', ',').replace(/^-0$/, '0');
}

// 0,5667 → « 56,7 % » ; 0,75 → « 75 % » ; null → « — »
export function formatPct(v, vide = '—') {
  if (v === null || v === undefined || !Number.isFinite(v)) return vide;
  return `${decimale(v * 100, 1)}${NBSP}%`;
}

// Notes (1 à 5 ou sur 10) : une décimale au plus, « 3 » plutôt que « 3,0 ».
export function formatNote(v, vide = '—') {
  if (v === null || v === undefined || !Number.isFinite(v)) return vide;
  return decimale(v, 1);
}

export function formatEcart(v, vide = '—') {
  if (v === null || v === undefined || !Number.isFinite(v)) return vide;
  const s = decimale(Math.abs(v), 1);
  if (s === '0') return '0';
  return v > 0 ? `+${s}` : `−${s}`;
}

function parts(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d, date: new Date(Date.UTC(y, m - 1, d)) };
}

// « 12/01/2027 »
export function formatDateCourte(iso, vide = '—') {
  if (!iso) return vide;
  const { y, m, d } = parts(iso);
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

// « mardi 12 janvier 2027 »
export function formatDateLongue(iso, vide = '—') {
  if (!iso) return vide;
  const { y, m, d, date } = parts(iso);
  return `${JOURS[date.getUTCDay()]} ${d === 1 ? '1er' : d} ${MOIS_MIN[m - 1]} ${y}`;
}

// « 12 janv. »
export function formatDateMoyenne(iso, vide = '—') {
  if (!iso) return vide;
  const { y, m, d } = parts(iso);
  return `${d === 1 ? '1er' : d} ${MOIS_MIN[m - 1]} ${y}`;
}

export function formatJourMois(iso) {
  const { m, d } = parts(iso);
  return `${d === 1 ? '1er' : d} ${MOIS_MIN[m - 1]}`;
}

export function moisMinuscule(m) { return MOIS_MIN[m]; }

// Apostrophe typographique pour l'affichage des libellés du classeur (les exports gardent le texte exact).
export function typo(s) { return String(s).replace(/'/g, '’'); }

// Date locale du jour au format ISO (jamais toISOString, qui passe en UTC).
export function aujourdhuiIso(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function pluriel(n, un, plusieurs) { return `${n}${NBSP}${n > 1 ? plusieurs : un}`; }

// « de janvier », « d’avril », « d’août », « d’octobre »
export function deMois(m) { const n = MOIS_MIN[m]; return /^[aeiouéâ]/.test(n) ? `d’${n}` : `de ${n}`; }
