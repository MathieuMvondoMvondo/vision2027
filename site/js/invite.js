// Lien d'invitation : <adresse de l'appli>#invitation=<base64url(JSON UTF-8)>
// Décodage, validation stricte (règles du § 5) et fabrication des seuls liens autorisés.
import { validerBibliotheque, VIDEO_ID, PLAYLIST_ID, DRIVE_ID, SECONDES_MAX, SOURCE_ID, SOURCE_CLE } from './model.js';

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
// « source » (lien court) : identifiant et clé du fichier chiffré, gardés pour la mise à jour automatique.
export function appliquerBibliotheque(etat, bibliotheque, maintenant, source = null) {
  const ids = new Set(bibliotheque.modules.map((m) => m.id));
  const progression = {};
  for (const [id, p] of Object.entries(etat.progression || {})) {
    if (ids.has(id)) progression[id] = p;
  }
  etat.formation = { ...bibliotheque, recuLe: maintenant };
  if (source) etat.formation.source = { id: source.id, cle: source.cle };
  etat.progression = progression;
  return etat;
}

// ——— Lien court : <adresse de l'appli>#b=<identifiant>.<clé> ———
// La bibliothèque est publiée chiffrée (AES-GCM, clé de 128 bits) dans site/b/<identifiant>.json ; la clé n'existe
// que dans le lien envoyé par le mentor. Le dépôt public ne contient donc que du texte chiffré, et le lien reste court.
// Le mentor peut republier le même fichier (même identifiant, même clé) : l'appli le relit à chaque ouverture.
export const PREFIXE_COURT = '#b=';
const ENVELOPPE_MAX = 300000;

function versB64u(octets) {
  let bin = '';
  for (const o of octets) bin += String.fromCharCode(o);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function depuisB64u(texte) {
  const b64 = texte.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((texte.length + 3) % 4);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

// null si le fragment n'est pas un lien court ; sinon { ok, source } ou { ok: false, erreur }.
export function referenceDuFragment(hash) {
  if (typeof hash !== 'string' || !hash.startsWith(PREFIXE_COURT)) return null;
  const [id, cle, reste] = hash.slice(PREFIXE_COURT.length).split('.');
  if (reste !== undefined || !SOURCE_ID.test(id || '') || !SOURCE_CLE.test(cle || '')) return { ok: false, erreur: 'lien abîmé ou incomplet' };
  return { ok: true, source: { id, cle } };
}

export function nouvelleSource() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const hasard = crypto.getRandomValues(new Uint8Array(26));
  const id = Array.from(hasard.slice(0, 10), (o) => alphabet[o % alphabet.length]).join('');
  return { id, cle: versB64u(hasard.slice(10)) };
}

async function cleAes(cle, usages) {
  return crypto.subtle.importKey('raw', depuisB64u(cle), { name: 'AES-GCM' }, false, usages);
}

// Chiffre une bibliothèque déjà validée. L'identifiant sert de donnée associée : un fichier ne peut pas en remplacer un autre.
export async function chiffrerBibliotheque(bibliotheque, source) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const clair = new TextEncoder().encode(JSON.stringify(bibliotheque));
  const chiffre = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(source.id) },
    await cleAes(source.cle, ['encrypt']), clair);
  return { v: 1, iv: versB64u(iv), c: versB64u(new Uint8Array(chiffre)) };
}

export async function dechiffrerBibliotheque(enveloppe, source) {
  const forme = enveloppe !== null && typeof enveloppe === 'object' && !Array.isArray(enveloppe)
    && Object.keys(enveloppe).length === 3 && enveloppe.v === 1
    && typeof enveloppe.iv === 'string' && /^[A-Za-z0-9_-]{16}$/.test(enveloppe.iv)
    && typeof enveloppe.c === 'string' && enveloppe.c.length >= 24 && enveloppe.c.length <= ENVELOPPE_MAX && /^[A-Za-z0-9_-]+$/.test(enveloppe.c);
  if (!forme) return { ok: false, erreur: 'bibliothèque publiée illisible' };
  let objet;
  try {
    const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: depuisB64u(enveloppe.iv), additionalData: new TextEncoder().encode(source.id) },
      await cleAes(source.cle, ['decrypt']), depuisB64u(enveloppe.c));
    objet = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(clair));
  } catch {
    return { ok: false, erreur: 'la clé du lien ne correspond pas à la bibliothèque publiée' };
  }
  return validerBibliotheque(objet);
}

// Télécharge (sur le même site, jamais en cache) puis déchiffre et valide. « reseau » : pas de connexion.
export async function telechargerBibliotheque(source, chercher = (...a) => fetch(...a)) {
  let rep;
  try {
    rep = await chercher(`./b/${source.id}.json`, { cache: 'no-store', credentials: 'omit' });
  } catch {
    return { ok: false, reseau: true, erreur: 'pas de connexion Internet' };
  }
  if (!rep.ok) return { ok: false, erreur: rep.status === 404 ? 'bibliothèque introuvable (lien ancien ou retiré)' : `réponse ${rep.status} du site` };
  const texte = await rep.text();
  if (texte.length > ENVELOPPE_MAX + 200) return { ok: false, erreur: 'bibliothèque publiée trop grande' };
  let enveloppe;
  try {
    enveloppe = JSON.parse(texte);
  } catch {
    return { ok: false, erreur: 'bibliothèque publiée illisible' };
  }
  return dechiffrerBibliotheque(enveloppe, source);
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
