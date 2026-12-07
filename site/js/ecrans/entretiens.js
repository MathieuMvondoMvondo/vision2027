// Journal des entretiens : le plus récent en haut, formulaire dans un dialogue.
import { h, icone, typoFr } from '../dom.js';
import { etat, calcul, changer, aujourdhui } from '../contexte.js';
import { TYPES_ENTRETIEN, FORMATS_ENTRETIEN, ENGAGEMENTS_TENUS, entretienVide, dateValide } from '../model.js';
import { formatDateLongue, formatDateMoyenne } from '../format.js';
import { ouvrirDialogue, confirmer, annoncer } from '../dialogues.js';
import { naviguer } from '../app-etat.js';
import { uid } from '../contexte.js';

function champ(label, ctl, aide) {
  const id = uid('f');
  ctl.id = id;
  return h('div', { class: 'champ' }, h('label', { for: id }, label), aide ? h('p', { class: 'aide' }, aide) : null, ctl);
}

function liste(options, valeur, vide = 'Choisir…') {
  const s = h('select', { class: 'saisie' }, h('option', { value: '' }, vide), options.map((o) => h('option', { value: o }, o)));
  s.value = valeur || '';
  return s;
}

async function formulaire(existant) {
  const e = etat();
  const brouillon = existant ? { ...existant } : { ...entretienVide('tmp'), date: aujourdhui() };
  const cDate = h('input', { type: 'date', class: 'saisie', value: brouillon.date, min: '2000-01-01', max: '2099-12-31', required: true });
  const cType = liste(TYPES_ENTRETIEN, brouillon.type);
  const cFormat = liste(FORMATS_ENTRETIEN, brouillon.format);
  const cDuree = h('input', { type: 'number', class: 'saisie', inputmode: 'numeric', min: 5, max: 480, step: 5, value: brouillon.duree ?? '' });
  const cHumeur = h('div', { class: 'choix notes5', role: 'group', 'aria-label': 'État d’esprit de 1 à 5' });
  let humeur = brouillon.humeur;
  const boutonsH = [1, 2, 3, 4, 5].map((n) => h('button', {
    type: 'button', 'aria-pressed': String(humeur === n), 'aria-label': `État d’esprit ${n} sur 5`,
    onclick: () => { humeur = humeur === n ? null : n; boutonsH.forEach((b, i) => b.setAttribute('aria-pressed', String(humeur === i + 1))); },
  }, String(n)));
  cHumeur.append(...boutonsH);
  const zone = (v) => h('textarea', { class: 'saisie', rows: 3, maxlength: 5000 }, v || '');
  const cSujets = zone(brouillon.sujets);
  const cDiff = zone(brouillon.difficultes);
  const cDec = zone(brouillon.decisions);
  const cTenus = liste(ENGAGEMENTS_TENUS, brouillon.tenus);
  const cProchain = h('input', { type: 'date', class: 'saisie', value: brouillon.prochain, min: '2000-01-01', max: '2099-12-31' });
  const cNotes = zone(brouillon.notes);
  const erreur = h('p', { class: 'erreur-champ', role: 'alert', hidden: true });

  const lire = () => {
    const d = cDuree.value.trim();
    return {
      ...brouillon,
      date: cDate.value, type: cType.value, format: cFormat.value,
      duree: d === '' ? null : Number(d), humeur,
      sujets: cSujets.value, difficultes: cDiff.value, decisions: cDec.value,
      tenus: cTenus.value, prochain: dateValide(cProchain.value) ? cProchain.value : '', notes: cNotes.value,
    };
  };
  const verifier = () => {
    const x = lire();
    let msg = '';
    if (!dateValide(x.date)) msg = 'Indique la date de l’entretien.';
    else if (x.duree !== null && !(Number.isInteger(x.duree) && x.duree >= 5 && x.duree <= 480)) msg = 'La durée doit être un nombre entier de minutes entre 5 et 480.';
    erreur.textContent = typoFr(msg);
    erreur.hidden = !msg;
    if (msg) (dateValide(x.date) ? cDuree : cDate).focus();
    return !msg;
  };

  const corps = [
    h('div', { class: 'ligne-champs' }, champ('Date', cDate), champ('Type', cType)),
    h('div', { class: 'ligne-champs' }, champ('Format', cFormat), champ('Durée (min)', cDuree)),
    h('div', { class: 'champ', style: { 'margin-top': '14px' } }, h('span', { class: 'etiquette' }, 'État d’esprit (1-5)'), cHumeur),
    champ('Sujets abordés', cSujets),
    champ('Difficultés / blocages', cDiff),
    champ('Décisions et engagements', cDec),
    h('div', { class: 'ligne-champs' }, champ('Engagements précédents tenus', cTenus), champ('Prochain RDV', cProchain)),
    champ('Notes personnelles', cNotes, 'Dans le classeur : « Notes confidentielles ». Elles restent sur ton appareil et ne sont jamais incluses dans le bilan envoyé ni dans l’export.'),
    erreur,
  ];
  const actions = [];
  if (existant) {
    actions.push({
      valeur: 'supprimer', texte: 'Supprimer', cls: 'danger',
      avant: async () => confirmer({ titre: 'Supprimer cet entretien ?', texte: `L’entretien du ${formatDateMoyenne(existant.date)} sera supprimé du journal.`, ok: 'Supprimer', danger: true }),
    });
  }
  actions.push({ valeur: 'annuler', texte: 'Annuler' });
  actions.push({ valeur: 'ok', texte: 'Enregistrer', cls: 'principal', avant: () => verifier() });
  const choix = await ouvrirDialogue({ titre: existant ? 'Modifier l’entretien' : 'Nouvel entretien', corps, actions, plein: true });

  if (choix === 'ok') {
    const x = lire();
    if (existant) {
      Object.assign(existant, x);
    } else {
      const ids = new Set(e.entretiens.map((r) => r.id));
      let k = e.entretiens.length + 1;
      while (ids.has(`e${k}`)) k += 1;
      e.entretiens.push({ ...x, id: `e${k}` });
    }
    changer();
    annoncer('Entretien enregistré.');
  } else if (choix === 'supprimer' && existant) {
    e.entretiens.splice(e.entretiens.indexOf(existant), 1);
    changer();
    annoncer('Entretien supprimé.');
  }
  naviguer('#/entretiens', { remplacer: true, forcer: true });
}

export function ecranEntretiens(params) {
  const e = etat();
  const r = calcul().entretiens;
  const racine = h('div');
  racine.append(h('h1', { class: 'titre-ecran' }, 'Entretiens'));
  racine.append(h('section', { class: 'carte', 'aria-label': 'Résumé des entretiens' },
    h('div', { class: 'chiffres' },
      h('div', { class: 'chiffre' }, h('span', { class: 'valeur moyen' }, r.dernier ? formatDateMoyenne(r.dernier).replace(/ 2027$/, '') : '—'), h('span', { class: 'libelle' }, 'Dernier entretien')),
      h('div', { class: 'chiffre' }, h('span', { class: 'valeur moyen' }, r.prochain ? formatDateMoyenne(r.prochain).replace(/ 2027$/, '') : '—'), h('span', { class: 'libelle' }, 'Prochain RDV')),
      h('div', { class: 'chiffre' }, h('span', { class: 'valeur moyen' }, String(r.tenus)), h('span', { class: 'libelle' }, 'Entretiens tenus')))));

  racine.append(h('div', { class: 'section', style: { 'margin-top': '16px' } },
    h('button', { type: 'button', class: 'bouton principal plein-large', onclick: () => formulaire(null) }, icone('ajouter'), 'Nouvel entretien')));

  const tries = [...e.entretiens].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (!tries.length) {
    racine.append(h('section', { class: 'carte section vide-etat' }, icone('entretiens'), h('h2', 'Ton journal est vide'),
      h('p', 'Après chaque rencontre avec ton mentor, note les sujets, les blocages, les décisions et le prochain rendez-vous.')));
  } else {
    racine.append(h('h2', { class: 'titre-section section' }, 'Journal'));
    racine.append(h('ul', { class: 'journal' }, tries.map((x) => h('li', h('button', { type: 'button', class: 'entree', onclick: () => formulaire(x) },
      h('div', { class: 'entree-tete' },
        h('span', { class: 'entree-date' }, x.date ? formatDateLongue(x.date).replace(/^./, (c) => c.toUpperCase()) : 'Sans date'),
        x.humeur ? h('span', { class: 'humeur', 'aria-label': `État d’esprit ${x.humeur} sur 5` }, [1, 2, 3, 4, 5].map((n) => h('i', { class: n <= x.humeur ? 'on' : null }))) : null),
      h('div', { class: 'entree-meta' },
        x.type ? h('span', { class: 'badge' }, x.type) : null,
        x.format ? h('span', { class: 'badge' }, x.format) : null,
        x.duree ? h('span', { class: 'badge' }, `${x.duree} min`) : null,
        x.tenus ? h('span', { class: ['badge', x.tenus === 'Oui' && 'ok', x.tenus === 'Non' && 'alerte'] }, `Engagements tenus : ${x.tenus.toLowerCase()}`) : null),
      x.sujets ? h('p', h('strong', 'Sujets : '), x.sujets) : null,
      x.decisions ? h('p', h('strong', 'Décisions : '), x.decisions) : null,
      x.prochain ? h('p', h('strong', 'Prochain RDV : '), formatDateMoyenne(x.prochain)) : null)))));
  }
  if (params[0] === 'nouveau') requestAnimationFrame(() => formulaire(null));
  return { titre: 'Entretiens', noeud: racine };
}
