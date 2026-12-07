// Lien d'invitation : <adresse de l'appli>#invitation=<base64url(JSON UTF-8)>
// Décodage, validation stricte (règles du § 5) et fabrication des seuls liens autorisés.
import { validerBibliotheque, VIDEO_ID, PLAYLIST_ID, DRIVE_ID, SECONDES_MAX } from './model.js';

export const PREFIXE = '#invitation=';
export const LONGUEUR_MAX = 32000;

export function encoderInvitation(objet) {
  const octets = new TextEncoder().encode(JSON.stringify(objet));
  let bin = '';
  for (const o of octets) bin += String.fromCharCode(o);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decoderInvitation(texte) {
  if (typeof texte !== 'string' || texte.length === 0) return { ok: false, erreur: 'lien vide' };
  if (texte.length > LONGUEUR_MAX) return { ok: false, erreur: 'lien trop long' };
  if (!/^[A-Za-z0-9_-]+$/.test(texte)) return { ok: false, erreur: 'caractères non autorisés dans le lien' };
  let json;
  try {
    const b64 = texte.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((texte.length + 3) % 4);
    const bin = atob(b64);
    const octets = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    json = new TextDecoder('utf-8', { fatal: true }).decode(octets);
  } catch {
    return { ok: false, erreur: 'lien abîmé (encodage illisible)' };
  }
  let objet;
  try {
    objet = JSON.parse(json);
  } catch {
    return { ok: false, erreur: 'lien abîmé (contenu illisible)' };
  }
  return validerBibliotheque(objet);
}

// Extrait la charge utile d'un fragment d'adresse ; null si ce n'est pas une invitation.
export function chargeDuFragment(hash) {
  if (typeof hash !== 'string' || !hash.startsWith(PREFIXE)) return null;
  return hash.slice(PREFIXE.length);
}

// Remplace la bibliothèque et ne garde que la progression des modules dont l'id existe encore.
export function appliquerBibliotheque(etat, bibliotheque, maintenant) {
  const ids = new Set(bibliotheque.modules.map((m) => m.id));
  const progression = {};
  for (const [id, p] of Object.entries(etat.progression || {})) {
    if (ids.has(id)) progression[id] = p;
  }
  etat.formation = { ...bibliotheque, recuLe: maintenant };
  etat.progression = progression;
  return etat;
}

// ——— Seuls liens sortants construits par l'appli ———
export function lienVideo(id, playlist, secondes) {
  if (!VIDEO_ID.test(id)) return null;
  const u = new URL('https://www.youtube.com/watch');
  u.searchParams.set('v', id);
  if (playlist && PLAYLIST_ID.test(playlist)) u.searchParams.set('list', playlist);
  if (Number.isInteger(secondes) && secondes > 0 && secondes <= SECONDES_MAX) u.searchParams.set('t', `${secondes}s`);
  return u.href;
}

// 4350 → « 1:12:30 » ; 95 → « 1:35 »
export function formatMoment(secondes) {
  const h = Math.floor(secondes / 3600);
  const m = Math.floor((secondes % 3600) / 60);
  const s = secondes % 60;
  const deux = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${deux(m)}:${deux(s)}` : `${m}:${deux(s)}`;
}

export function lienPlaylist(playlist) {
  if (!playlist || !PLAYLIST_ID.test(playlist)) return null;
  const u = new URL('https://www.youtube.com/playlist');
  u.searchParams.set('list', playlist);
  return u.href;
}

export function lienNote(id) {
  if (!id || !DRIVE_ID.test(id)) return null;
  return `https://drive.google.com/file/d/${id}/view`;
}
