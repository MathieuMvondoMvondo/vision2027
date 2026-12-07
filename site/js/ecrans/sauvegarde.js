// Sauvegarde et partage : sauvegarder / restaurer, bilan du mois pour le mentor, export CSV, impression, apparence, tout effacer.
import { h, icone } from '../dom.js';
import { etat, calcul, changer, aujourdhui, invalider } from '../contexte.js';
import * as store from '../store.js';
import { AXES, MOIS, FICHE, STATUTS } from '../model.js';
import { moisCourant } from '../calc.js';
import { formatPct, formatNote, formatEcart, formatDateCourte, formatDateMoyenne, moisMinuscule, deMois, typo } from '../format.js';
import {
  enveloppeSauvegarde, lireSauvegarde, nomFichierSauvegarde, texteBilanMois, csvExport, nomFichierCsv,
  partagerOuTelecharger, partagerTexte, TAILLE_MAX_IMPORT,
} from '../partage.js';
import { confirmer, annoncer, ouvrirDialogue, informer } from '../dialogues.js';
import { segment } from '../ui.js';
import { naviguer, appliquerTheme } from '../app-etat.js';

const horodatage = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
let moisChoisi = null;

export async function sauvegarder() {
  const e = etat();
  const maintenant = horodatage();
  const contenu = JSON.stringify(enveloppeSauvegarde(e, maintenant), null, 1);
  const r = await partagerOuTelecharger(contenu, nomFichierSauvegarde(aujourdhui()), 'application/json', 'Sauvegarde Vision 2027');
  if (r === 'annule') return false;
  e.derniereSauvegarde = maintenant;
  changer();
  store.ecrireMaintenant();
  annoncer(r === 'partage' ? 'Sauvegarde partagée. Garde ce fichier en lieu sûr.' : 'Sauvegarde téléchargée. Garde ce fichier en lieu sûr.');
  return true;
}

async function restaurer(fichier) {
  if (!fichier) return;
  if (fichier.size > TAILLE_MAX_IMPORT) { await informer({ titre: 'Fichier refusé', texte: 'Ce fichier est trop lourd pour être une sauvegarde Vision 2027 (5 Mo au plus).' }); return; }
  const texte = await fichier.text();
  const r = lireSauvegarde(texte);
  if (!r.ok) {
    await informer({ titre: 'Restauration impossible', texte: [`Ce fichier ne peut pas être restauré : ${r.erreur}.`, 'Ton dossier actuel n’a pas été modifié.'] });
    return;
  }
  const quand = formatDateMoyenne(r.exporteLe.slice(0, 10));
  const ok = await confirmer({
    titre: 'Remplacer ton dossier ?',
    texte: [`La sauvegarde du ${quand} va remplacer tout ton dossier actuel sur cet appareil.`, 'Conseil : sauvegarde d’abord ton dossier actuel si tu veux pouvoir y revenir.'],
    ok: 'Remplacer mon dossier', danger: true,
  });
  if (!ok) return;
  if (!store.remplacer(r.etat)) { await informer({ titre: 'Écriture impossible', texte: 'Le navigateur a refusé l’écriture (stockage plein ou bloqué). Ton dossier n’a pas été modifié.' }); return; }
  invalider();
  appliquerTheme();
  annoncer(`Dossier restauré (sauvegarde du ${quand}).`);
  naviguer('#/accueil', { forcer: true });
}

async function toutEffacer() {
  const premier = await confirmer({
    titre: 'Tout effacer ?',
    texte: 'Ta fiche, ton diagnostic, ta vision, tes objectifs, tes habitudes, tes entretiens, tes bilans et ta bibliothèque de formation seront effacés de cet appareil.',
    ok: 'Continuer', danger: true,
  });
  if (!premier) return;
  const saisie = h('input', { class: 'saisie', id: 'confirm-effacer', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
  const err = h('p', { class: 'erreur-champ', hidden: true }, 'Écris EFFACER en majuscules pour confirmer.');
  const v = await ouvrirDialogue({
    titre: 'Dernière confirmation',
    corps: [h('p', 'Cette action est définitive. Sans sauvegarde, rien ne pourra être récupéré.'),
      h('div', { class: 'champ', style: { 'margin-top': '14px' } }, h('label', { for: 'confirm-effacer' }, 'Pour confirmer, écris EFFACER'), saisie, err)],
    actions: [
      { valeur: 'non', texte: 'Annuler' },
      { valeur: 'oui', texte: 'Tout effacer', cls: 'danger plein', avant: () => { const ok = saisie.value.trim() === 'EFFACER'; err.hidden = ok; return ok; } },
    ],
    autofocusSur: 'non',
  });
  if (v !== 'oui') return;
  store.toutEffacer();
  invalider();
  appliquerTheme();
  annoncer('Ton dossier a été effacé de cet appareil.');
  naviguer('#/accueil', { forcer: true });
}

// ——— Vue d'impression (fiche, vision, diagnostic, mois choisi, bilans) ———
function vueImpression(m) {
  const e = etat();
  const c = calcul();
  const t = (txt) => (txt && String(txt).trim() ? txt : '—');
  const table = (entetes, lignes, num = []) => h('table',
    h('thead', h('tr', entetes.map((x) => h('th', x)))),
    h('tbody', lignes.map((l) => h('tr', l.map((x, i) => h('td', { class: num.includes(i) ? 'n' : null }, x))))));
  const v = h('div', { class: 'impression' });
  v.append(h('h1', 'Vision 2027 — Mon dossier de croissance de leader'),
    h('p', { class: 'sous' }, `${e.fiche.nom || 'Leader'}, imprimé le ${formatDateCourte(aujourdhui())}`));

  v.append(h('section', h('h2', 'Ma fiche'), h('dl', FICHE.map((f) => [h('dt', f.label), h('dd', f.type === 'date' ? formatDateCourte(e.fiche[f.k], '—') : t(e.fiche[f.k]))]))));

  v.append(h('section', { class: 'page' }, h('h2', 'Ma vision 2027'),
    table(['Axe', 'Vision de l’année', 'Indicateur annuel', 'Départ /10', 'Cible /10', 'Avancement moyen', 'Taux d’atteinte', 'Commentaire annuel'],
      [...AXES.map((a, i) => [typo(a), t(e.vision[i].vision), t(e.vision[i].indicateur), formatNote(c.vision.axes[i].depart), formatNote(c.vision.axes[i].cible), formatPct(c.vision.axes[i].avancement), formatPct(c.vision.axes[i].taux), t(e.vision[i].commentaire)]),
        ['Global', '', '', formatNote(c.vision.global.depart), formatNote(c.vision.global.cible), formatPct(c.vision.global.avancement), formatPct(c.vision.global.taux), '']], [3, 4, 5, 6])));

  v.append(h('section', h('h2', 'Diagnostic : synthèse par axe'),
    table(['Axe', 'Départ', 'Mi-année', 'Fin d’année', 'Actuel', 'Cible', 'Écart', 'Priorité'],
      AXES.map((a, i) => [typo(a), formatNote(c.diag[i].depart), formatNote(c.diag[i].juin), formatNote(c.diag[i].dec), formatNote(c.diag[i].actuel), formatNote(c.diag[i].cible), formatEcart(c.diag[i].ecart), c.diag[i].priorite || '—']), [1, 2, 3, 4, 5, 6])));

  const s = c.tdb.syntheses[m];
  const lignesObj = [];
  AXES.forEach((a, i) => e.mois[m].objectifs[i].forEach((o) => {
    if (!o.objectif.trim()) return;
    lignesObj.push([typo(a), o.objectif, t(o.plan), t(o.indicateur), formatDateCourte(o.echeance, '—'), o.statut || '—', formatPct(o.avancement), o.note ? String(o.note) : '—', t(o.commentaire)]);
  }));
  v.append(h('section', { class: 'page' }, h('h2', `Objectifs ${deMois(m)} 2027`),
    lignesObj.length ? table(['Axe', 'Objectif', 'Plan d’action', 'Indicateur', 'Échéance', 'Statut', 'Avanc.', 'Note', 'Commentaire'], lignesObj, [6, 7]) : h('p', { class: 'texte' }, 'Aucun objectif saisi.'),
    h('h3', `Synthèse ${deMois(m)}`),
    table(['Axe', 'Saisis', 'Atteints', 'Taux', 'Avancement', 'Note', 'En retard'],
      [...AXES.map((a, i) => [typo(a), s.axes[i].saisis, s.axes[i].atteints, formatPct(s.axes[i].taux), formatPct(s.axes[i].avancement), formatNote(s.axes[i].note), s.axes[i].retard]),
        ['Total / moyenne', s.total.saisis, s.total.atteints, formatPct(s.total.taux), formatPct(s.total.avancement), formatNote(s.total.note), s.total.retard]].map((l) => l.map(String)), [1, 2, 3, 4, 5, 6]),
    h('h3', `Bilan ${deMois(m)}`),
    h('dl', h('dt', 'Points forts'), h('dd', t(e.mois[m].bilan.forts)), h('dt', 'Points à améliorer'), h('dd', t(e.mois[m].bilan.ameliorer)), h('dt', 'Engagements pour le mois suivant'), h('dd', t(e.mois[m].bilan.engagements)))));

  const bil = h('section', { class: 'page' }, h('h2', 'Bilans'));
  ['T1 (janvier – mars)', 'T2 (avril – juin)', 'T3 (juillet – septembre)', 'T4 (octobre – décembre)'].forEach((nom, q) => {
    const b = e.bilans[q];
    const cb = c.bilans[q];
    bil.append(h('h3', `Bilan du ${nom}`),
      table(['Axe', 'Avancement', 'Taux', 'Priorité suivante', 'Ce qui a fonctionné', 'À ajuster', 'Décision'],
        [...AXES.map((a, i) => [typo(a), formatPct(cb.axes[i].avancement), formatPct(cb.axes[i].taux), b.axes[i].priorite || '—', t(b.axes[i].fonctionne), t(b.axes[i].ajuster), b.axes[i].decision || '—']),
          ['Global', formatPct(cb.global.avancement), formatPct(cb.global.taux), '', '', '', '']], [1, 2]),
      h('dl', h('dt', 'Victoires du trimestre'), h('dd', t(b.victoires)), h('dt', 'Difficultés majeures'), h('dd', t(b.difficultes)), h('dt', 'Engagements pour le trimestre suivant'), h('dd', t(b.engagements))));
  });
  const ba = e.bilanAnnuel;
  bil.append(h('h3', 'Bilan annuel 2027'), h('dl',
    h('dt', 'Ce qui a changé dans ma vie cette année'), h('dd', t(ba.change)),
    h('dt', 'Axes où la vision est atteinte'), h('dd', t(ba.atteints)),
    h('dt', 'Axes à reprendre en 2028'), h('dd', t(ba.reprendre)),
    h('dt', 'Leçons et gratitude'), h('dd', t(ba.lecons)),
    h('dt', 'Décision d’accompagnement pour 2028'), h('dd', t(ba.decision))));
  v.append(bil, h('p', { class: 'mention-imp' }, 'D’après le modèle Vision 2027 — Dossier de suivi d’un leader.'));
  return v;
}

export function imprimer(m) {
  document.querySelector('.impression')?.remove();
  const v = vueImpression(m);
  document.body.append(v);
  const nettoyer = () => { v.remove(); removeEventListener('afterprint', nettoyer); };
  addEventListener('afterprint', nettoyer);
  window.print();
}

export function ecranSauvegarde() {
  const e = etat();
  if (moisChoisi === null) moisChoisi = moisCourant(aujourdhui()).mois;
  const racine = h('div');
  racine.append(h('h1', { class: 'titre-ecran' }, 'Sauvegarde et partage'));

  // Sauvegarder / restaurer
  const fichier = h('input', { type: 'file', accept: 'application/json,.json', class: 'vh', id: 'fichier-restaurer', tabindex: '-1', onchange: (ev) => { const f = ev.target.files[0]; ev.target.value = ''; restaurer(f); } });
  racine.append(h('section', { class: 'carte', 'aria-labelledby': 'sv-t' },
    h('h2', { id: 'sv-t', style: { 'margin-bottom': '6px' } }, 'Ma sauvegarde'),
    h('p', { class: 'discret', style: { 'margin-bottom': '14px' } },
      e.derniereSauvegarde ? `Dernière sauvegarde : ${formatDateMoyenne(e.derniereSauvegarde.slice(0, 10))}.` : 'Tu n’as encore jamais sauvegardé ton dossier.',
      ' Ton dossier ne vit que sur cet appareil : sauvegarde-le chaque mois.'),
    h('div', { class: 'boutons' },
      h('button', { type: 'button', class: 'bouton principal', onclick: () => sauvegarder() }, icone('sauvegarde'), 'Sauvegarder mon dossier'),
      h('button', { type: 'button', class: 'bouton', onclick: () => fichier.click() }, icone('restaurer'), 'Restaurer'),
      fichier)));

  // Bilan du mois
  const apercu = h('div', { class: 'apercu-texte', tabindex: '0', role: 'region', 'aria-label': 'Aperçu du message' });
  const majApercu = () => { apercu.textContent = texteBilanMois(etat(), moisChoisi); };
  majApercu();
  const choixMois = h('select', { class: 'saisie', id: 'mois-bilan', onchange: (ev) => { moisChoisi = Number(ev.target.value); majApercu(); } },
    MOIS.map((nom, i) => h('option', { value: String(i) }, `${nom} 2027`)));
  choixMois.value = String(moisChoisi);
  racine.append(h('section', { class: 'carte section', 'aria-labelledby': 'bm-t' },
    h('h2', { id: 'bm-t', style: { 'margin-bottom': '6px' } }, 'Envoyer mon bilan du mois à mon mentor'),
    h('p', { class: 'discret', style: { 'margin-bottom': '14px' } }, 'Un message court, prêt pour WhatsApp : chiffres du mois, avancement par axe, habitudes et bilan écrit. Jamais ta fiche ni tes notes personnelles.'),
    h('div', { class: 'champ' }, h('label', { for: 'mois-bilan' }, 'Mois'), choixMois),
    h('div', { style: { 'margin-top': '14px' } }, apercu),
    h('div', { class: 'boutons', style: { 'margin-top': '14px' } },
      h('button', {
        type: 'button', class: 'bouton principal',
        onclick: async () => {
          const r = await partagerTexte(texteBilanMois(etat(), moisChoisi), `Bilan ${deMois(moisChoisi)}`);
          if (r === 'copie') annoncer('Message copié : colle-le dans WhatsApp.');
          else if (r === 'echec') annoncer('Copie impossible : sélectionne le texte de l’aperçu et copie-le.', { erreur: true });
        },
      }, icone('partager'), 'Envoyer'),
      h('button', {
        type: 'button', class: 'bouton',
        onclick: async () => {
          try { await navigator.clipboard.writeText(texteBilanMois(etat(), moisChoisi)); annoncer('Message copié.'); } catch { annoncer('Copie impossible : sélectionne le texte de l’aperçu.', { erreur: true }); }
        },
      }, icone('copier'), 'Copier'))));

  // Export CSV + impression
  racine.append(h('section', { class: 'carte section', 'aria-labelledby': 'ex-t' },
    h('h2', { id: 'ex-t', style: { 'margin-bottom': '6px' } }, 'Exporter et imprimer'),
    h('p', { class: 'discret', style: { 'margin-bottom': '14px' } }, 'L’export reprend l’onglet Export du classeur (12 mois d’indicateurs, puis ta ligne : nom, entretiens, diagnostic) pour la vue d’ensemble de ton mentor. L’impression donne un PDF propre de ta fiche, ta vision, ton diagnostic, le mois choisi et tes bilans.'),
    h('div', { class: 'boutons' },
      h('button', {
        type: 'button', class: 'bouton',
        onclick: async () => {
          const r = await partagerOuTelecharger(csvExport(etat()), nomFichierCsv(aujourdhui()), 'text/csv', 'Indicateurs Vision 2027');
          if (r !== 'annule') annoncer('Export des indicateurs prêt.');
        },
      }, icone('tableau'), 'Exporter les indicateurs (CSV)'),
      h('button', { type: 'button', class: 'bouton', onclick: () => imprimer(moisChoisi) }, icone('imprimer'), 'Imprimer mon dossier'))));

  // Apparence
  racine.append(h('section', { class: 'carte section', 'aria-labelledby': 'ap-t' },
    h('h2', { id: 'ap-t', style: { 'margin-bottom': '12px' } }, 'Apparence'),
    segment({
      label: 'Thème', options: ['system', 'light', 'dark'], libelles: ['Comme le téléphone', 'Clair', 'Sombre'],
      get: () => etat().prefs.theme, set: (v) => { etat().prefs.theme = v; changer(); store.ecrireMaintenant(); appliquerTheme(); },
    })));

  // Stockage
  const persist = h('p', { class: 'discret' }, 'Vérification du stockage…');
  store.estPersistant().then((p) => {
    persist.textContent = p === true
      ? 'Stockage protégé : le navigateur ne videra pas ton dossier de lui-même.'
      : p === false
        ? 'Stockage non protégé : le navigateur pourrait vider ton dossier s’il manque de place. Installe l’appli sur l’écran d’accueil et sauvegarde chaque mois.'
        : 'Ce navigateur ne dit pas si le stockage est protégé : sauvegarde chaque mois.';
  });
  racine.append(h('section', { class: 'carte section', 'aria-labelledby': 'st-t' }, h('h2', { id: 'st-t', style: { 'margin-bottom': '8px' } }, 'Stockage'), persist));

  // Tout effacer
  racine.append(h('section', { class: 'carte section zone-danger', 'aria-labelledby': 'te-t' },
    h('h2', { id: 'te-t', style: { 'margin-bottom': '6px' } }, 'Tout effacer'),
    h('p', { class: 'discret', style: { 'margin-bottom': '14px' } }, 'Efface tout ton dossier de cet appareil (par exemple avant de rendre un téléphone). Deux confirmations te seront demandées.'),
    h('button', { type: 'button', class: 'bouton danger', onclick: toutEffacer }, icone('corbeille'), 'Tout effacer')));

  racine.append(h('p', { class: 'mention' }, 'D’après le modèle Vision 2027 — Dossier de suivi d’un leader.'));
  return { titre: 'Sauvegarde et partage', noeud: racine, retour: '#/plus' };
}

export { STATUTS };
