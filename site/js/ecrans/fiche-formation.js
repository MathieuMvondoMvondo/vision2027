// Ma fiche, Formation, Plus.
import { h, icone, typoFr } from '../dom.js';
import { etat, vivant, changer } from '../contexte.js';
import { FICHE, STATUTS_MODULE } from '../model.js';
import { formatDateMoyenne } from '../format.js';
import { champTexte, champListe, champDate, groupeBoutons } from '../ui.js';
import { lienVideo, lienPlaylist, lienNote, formatMoment } from '../invite.js';

export function ecranFiche() {
  const f = etat().fiche;
  const racine = h('div');
  racine.append(h('h1', { class: 'titre-ecran' }, 'Ma fiche'));
  racine.append(h('div', { class: 'alerte-bandeau neutre' }, h('p', 'Ces informations restent sur ton téléphone. Elles ne sont jamais envoyées : ni dans le bilan du mois, ni ailleurs (seul l’export CSV, que tu choisis d’envoyer, reprend ton nom).')));
  const groupes = [
    ['Identité', FICHE.slice(0, 7)],
    ['Accompagnement', FICHE.slice(7, 12)],
    ['Vision et repères', FICHE.slice(12, 16)],
    ['Confidentialité', FICHE.slice(16, 19)],
  ];
  for (const [titre, champs] of groupes) {
    const carte = h('section', { class: 'carte section', 'aria-label': titre }, h('h2', { style: { 'margin-bottom': '14px' } }, titre));
    for (const c of champs) {
      const get = () => f[c.k];
      const set = (v) => { f[c.k] = v || ''; };
      if (c.type === 'select') carte.append(champListe({ label: c.label, options: c.options, get, set }));
      else if (c.type === 'date') carte.append(champDate({ label: c.label, get, set }));
      else carte.append(champTexte({ label: c.label, get, set, type: c.type === 'long' ? 'text' : c.type, long: c.type === 'long', autocomplete: c.auto, max: c.type === 'long' ? 5000 : 300 }));
    }
    racine.append(carte);
  }
  return { titre: 'Ma fiche', noeud: racine, retour: '#/plus' };
}

function lienExterne(href, contenu, cls = 'bouton') {
  return h('a', { href, target: '_blank', rel: 'noopener noreferrer', class: cls }, contenu);
}

export function ecranFormation() {
  const e = etat();
  const bib = e.formation;
  const racine = h('div');
  if (!bib) {
    racine.append(h('h1', { class: 'titre-ecran' }, 'Formation'));
    racine.append(h('section', { class: 'carte vide-etat' }, icone('formation'),
      h('h2', 'Pas encore de bibliothèque'),
      h('p', 'Ton mentor t’enverra un lien d’invitation pour recevoir la bibliothèque de formation. Ouvre-le sur ce téléphone : les enseignements apparaîtront ici.')));
    return { titre: 'Formation', noeud: racine, retour: '#/plus' };
  }
  racine.append(h('h1', { class: 'titre-ecran' }, bib.theme || bib.titre || 'Formation'));
  const origine = [`Reçue de ${bib.mentor}`];
  if (bib.groupe) origine.push(bib.groupe);
  racine.append(h('p', { class: 'chapeau' },
    bib.theme && bib.titre ? [h('strong', bib.titre), h('br')] : null,
    origine.join(', '), bib.recuLe ? `, le ${formatDateMoyenne(bib.recuLe.slice(0, 10))}.` : '.'));

  const prog = vivant(h('p', { class: 'compteur' }), (el) => {
    const n = bib.modules.filter((m) => e.progression[m.id]?.statut === 'Écouté').length;
    el.textContent = typoFr(`${n} module${n > 1 ? 's' : ''} écouté${n > 1 ? 's' : ''} sur ${bib.modules.length}`);
  });
  const pl = lienPlaylist(bib.playlist);
  racine.append(h('div', { class: 'boutons', style: { 'align-items': 'center', 'margin-bottom': '16px' } },
    pl ? lienExterne(pl, [icone('lecture'), 'Toute la playlist']) : null, prog));

  const pile = h('div', { class: 'pile' });
  for (const m of bib.modules) {
    const p = () => {
      if (!e.progression[m.id]) e.progression[m.id] = { statut: '', retiens: '', pratique: '', date: '' };
      return e.progression[m.id];
    };
    const plusieurs = m.videos.length > 1;
    const liens = h('div', { class: 'module-liens' },
      m.videos.map(([id, lib, debut]) => {
        const texte = `Écouter${lib ? ` : ${lib}` : ''}${debut ? ` (à ${formatMoment(debut)})` : ''}`;
        return lienExterne(lienVideo(id, bib.playlist, debut), [icone('lecture'), texte], 'bouton principal');
      }),
      m.note ? lienExterne(lienNote(m.note), [icone('note'), 'Lire la note (PDF)']) : null);
    const moments = m.moments.length ? h('div', { class: 'moments' },
      h('h3', { class: 'sous-titre', style: { margin: '16px 0 6px' } }, 'Moments clés'),
      h('ul', { class: 'liste-moments' }, m.moments.map(([lib, idx, sec]) => {
        const v = m.videos[idx];
        const partie = plusieurs && v[1] ? v[1] : '';
        // Ordre lu : « Libellé — 1:12:30 (Partie 2) » ; à l'écran, l'horodatage forme une colonne comme des chapitres.
        const lien = lienExterne(lienVideo(v[0], bib.playlist, sec), [
          h('span', { class: 'moment-temps', 'aria-hidden': 'true' }, formatMoment(sec)),
          h('span', { class: 'moment-texte' },
            h('span', { class: 'moment-lib' }, lib),
            partie ? h('span', { class: 'moment-partie', 'aria-hidden': 'true' }, partie) : null,
            h('span', { class: 'vh' }, ` — ${formatMoment(sec)}${partie ? ` (${partie})` : ''}`)),
        ], 'moment');
        return h('li', lien);
      }))) : null;
    const carte = h('section', { class: 'carte', 'aria-labelledby': `mod-${m.id}` },
      h('h2', { id: `mod-${m.id}`, style: { 'font-size': '18px' } }, m.t),
      m.d ? h('p', { class: 'module-date' }, `Enseignement du ${formatDateMoyenne(m.d)}`) : null,
      liens, moments,
      h('div', { style: { 'margin-top': '16px' } }, groupeBoutons({ label: 'Où j’en suis', options: STATUTS_MODULE, get: () => e.progression[m.id]?.statut || null, set: (v) => { p().statut = v || ''; } })),
      champTexte({ label: 'Ce que je retiens', long: true, court: true, cls: 'espace-haut', get: () => e.progression[m.id]?.retiens || '', set: (v) => { p().retiens = v; } }),
      champTexte({ label: 'Ce que je mets en pratique', long: true, court: true, get: () => e.progression[m.id]?.pratique || '', set: (v) => { p().pratique = v; } }),
      champDate({ label: 'Date de mise en pratique', get: () => e.progression[m.id]?.date || '', set: (v) => { p().date = v; } }));
    pile.append(carte);
  }
  racine.append(pile);
  racine.append(h('p', { class: 'discret section' }, 'Les vidéos et les notes s’ouvrent sur YouTube et Google Drive, dans un nouvel onglet. Un nouveau lien d’invitation remplace la bibliothèque mais garde tes notes sur les modules déjà reçus.'
    + (bib.source ? ' Quand ton mentor ajoute un enseignement, ta bibliothèque se met à jour toute seule à l’ouverture de l’appli (avec Internet).' : '')));
  return { titre: 'Formation', noeud: racine, retour: '#/plus' };
}

export const ENTREES_PLUS = [
  ['fiche', 'fiche', 'Ma fiche', 'Identité, mentor, rythme, confidentialité'],
  ['diagnostic', 'diagnostic', 'Diagnostic', '46 critères sur 10, radar, priorités'],
  ['vision', 'vision', 'Ma vision 2027', 'Le cap de l’année, axe par axe'],
  ['bilans', 'bilans', 'Bilans', 'Chaque trimestre, puis le bilan annuel'],
  ['formation', 'formation', 'Formation', 'La bibliothèque reçue de ton mentor'],
  ['guide', 'guide', 'Guide', 'À quoi sert chaque écran, quand le remplir'],
  ['sauvegarde', 'sauvegarde', 'Sauvegarde et partage', 'Sauvegarder, envoyer le bilan, exporter'],
];

export function ecranPlus() {
  const racine = h('div');
  racine.append(h('h1', { class: 'titre-ecran' }, 'Plus'));
  racine.append(h('p', { class: 'chapeau' }, 'Tout ton dossier de croissance, au même endroit.'));
  racine.append(h('ul', { class: 'menu-plus' }, ENTREES_PLUS.map(([route, ic, t, d]) => h('li', h('a', { href: `#/${route}` },
    h('span', { class: 'icone' }, icone(ic)),
    h('span', null, h('span', { class: 't' }, t), h('br'), h('span', { class: 'd' }, route === 'formation' && etat().formation?.theme ? etat().formation.theme : d)),
    icone('chevron', 'chevron'))))));
  racine.append(h('p', { class: 'mention' }, 'Vision 2027, mon dossier de croissance de leader.', h('br'), 'D’après le modèle Vision 2027 — Dossier de suivi d’un leader.'));
  return { titre: 'Plus', noeud: racine };
}

export { changer };
