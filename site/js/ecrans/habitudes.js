// Habitudes : cette semaine, l'année, et la liste des habitudes (12 au plus).
import { h, icone } from '../dom.js';
import { etat, calcul, vivant, changer, aujourdhui } from '../contexte.js';
import { semaineDe, statsHabitude } from '../calc.js';
import { AXES, MOIS, MOIS_COURTS, SEMAINES, LIMITES, habitudeVide } from '../model.js';
import { formatPct, formatJourMois, typo } from '../format.js';
import { champTexte, champListe, pointAxe, tableau, segment } from '../ui.js';
import { confirmer, annoncer } from '../dialogues.js';
import { naviguer } from '../app-etat.js';
import { ligneHabitude } from './accueil.js';

let semaineChoisie = null;

function finSemaine(i) { return new Date(Date.UTC(2027, 0, 4 + 7 * i + 6)).toISOString().slice(0, 10); }

function vueSemaine(racine) {
  const e = etat();
  const today = aujourdhui();
  const sem = semaineDe(today);
  if (semaineChoisie === null) semaineChoisie = sem.index;
  const w = semaineChoisie;
  const habs = e.habitudes.filter((x) => x.nom.trim());
  const bloc = h('section', { class: 'carte', 'aria-labelledby': 'sem-t' });
  const aller = (d) => { semaineChoisie = Math.min(51, Math.max(0, w + d)); naviguer('#/habitudes', { remplacer: true, forcer: true }); };
  bloc.append(h('div', { class: 'nav-semaine' },
    h('button', { type: 'button', class: 'bouton-icone', 'aria-label': 'Semaine précédente', disabled: w === 0 ? true : null, onclick: () => aller(-1) }, icone('retour')),
    h('div', { class: 'quand' },
      h('strong', { id: 'sem-t' }, `Semaine ${w + 1}${w === sem.index && !sem.avant && !sem.apres ? ' (cette semaine)' : ''}`),
      h('span', `du ${formatJourMois(SEMAINES[w].iso)} au ${formatJourMois(finSemaine(w))}`)),
    h('button', { type: 'button', class: 'bouton-icone', 'aria-label': 'Semaine suivante', disabled: w === 51 ? true : null, onclick: () => aller(1) }, icone('suivant'))));
  if (sem.avant && w === 0) bloc.append(h('p', { class: 'discret', style: { 'margin-bottom': '10px' } }, 'L’année commence le lundi 4 janvier : coche ici chaque semaine à partir de cette date.'));
  if (habs.length) {
    bloc.append(h('ul', { class: 'liste-habitudes' }, habs.map((hab) => ligneHabitude(hab, w))));
    bloc.append(h('p', { class: 'discret', style: { 'margin-top': '12px' } }, '« Fait » = 1, « Pas fait » = 0. Laisse vide une semaine pas encore vécue. Touche à nouveau un bouton pour l’effacer.'));
  } else {
    bloc.append(h('p', { class: 'discret' }, 'Aucune habitude pour l’instant.'),
      h('a', { class: 'bouton', href: '#/habitudes/gerer', style: { 'margin-top': '12px' } }, icone('ajouter'), 'Ajouter une habitude'));
  }
  racine.append(bloc);
}

function vueAnnee(racine) {
  const e = etat();
  const today = aujourdhui();
  const sem = semaineDe(today);
  const habs = e.habitudes.filter((x) => x.nom.trim());
  if (!habs.length) {
    racine.append(h('section', { class: 'carte' }, h('p', { class: 'discret' }, 'Ajoute une habitude pour voir ton année.')));
    return;
  }
  for (const hab of habs) {
    const a = AXES.indexOf(hab.axe);
    const st = statsHabitude(hab);
    const grille = h('div', { class: 'annee-habitude', role: 'img', 'aria-label': `${hab.nom} : ${st.faits} semaines faites sur ${st.suivies} suivies` });
    MOIS_COURTS.forEach((mo, m) => {
      const bloc = h('div', { class: 'mois-bloc' }, h('span', { class: 'm', 'aria-hidden': 'true' }, mo.slice(0, 1)));
      SEMAINES.forEach((s, i) => {
        if (s.mois !== m) return;
        const v = hab.semaines[i];
        bloc.append(h('span', { class: ['sem', v === 1 && 'f1', v === 0 && 'f0', i === sem.index && !sem.avant && !sem.apres && 'courante'], style: a >= 0 ? { '--c': `var(--ax${a})` } : null }));
      });
      grille.append(bloc);
    });
    racine.append(h('section', { class: 'carte' },
      h('div', { class: 'carte-tete' }, h('h2', null, hab.nom), a >= 0 ? h('span', { class: 'badge' }, pointAxe(a), typo(AXES[a]).split(' / ')[0]) : null),
      grille,
      h('div', { class: 'stats-habitude' },
        h('span', 'Total fait : ', h('strong', String(st.faits))),
        h('span', 'Semaines suivies : ', h('strong', String(st.suivies))),
        h('span', 'Taux annuel : ', h('strong', formatPct(st.taux))),
        hab.frequence ? h('span', 'Visé : ', h('strong', hab.frequence)) : null)));
  }
  const obs = calcul().tdb.observance;
  racine.append(h('section', { class: 'carte section' },
    tableau({
      titre: 'Taux de réalisation par habitude et par mois',
      colonnes: [{ t: 'Habitude' }, ...MOIS_COURTS.map((x) => ({ t: x })), { t: 'Année', cls: 'annuel' }],
      lignes: [
        ...habs.map((hab) => {
          const st = statsHabitude(hab);
          return { tete: hab.nom, cellules: [...st.mois.map((v) => ({ t: formatPct(v), cls: v === null ? 'vide' : null })), { t: formatPct(st.taux), cls: 'annuel' }] };
        }),
        { tete: 'Observance globale', cls: 'total', cellules: [...obs.mois.map((v) => ({ t: formatPct(v), cls: v === null ? 'vide' : null })), { t: formatPct(obs.annee), cls: 'annuel' }] },
      ],
    }),
    h('p', { class: 'discret', style: { 'margin-top': '10px' } }, 'Taux du mois = semaines faites ÷ semaines renseignées. Une semaine compte dans le mois de son lundi. Observance = moyenne des habitudes suivies ce mois-là.')));
}

function vueGerer(racine) {
  const e = etat();
  const liste = h('div', { class: 'pile' });
  e.habitudes.forEach((hab, i) => {
    liste.append(h('section', { class: 'carte', 'aria-label': `Habitude ${i + 1}` },
      h('div', { class: 'carte-tete' },
        h('h2', null, `Habitude ${i + 1}`),
        h('button', {
          type: 'button', class: 'bouton discret-btn',
          onclick: async () => {
            const ok = await confirmer({ titre: 'Supprimer cette habitude ?', texte: `« ${hab.nom || 'Sans nom'} » et ses ${statsHabitude(hab).suivies} semaines cochées seront supprimées.`, ok: 'Supprimer', danger: true });
            if (!ok) return;
            e.habitudes.splice(e.habitudes.indexOf(hab), 1);
            changer();
            naviguer('#/habitudes/gerer', { remplacer: true, forcer: true });
          },
        }, icone('corbeille'), 'Supprimer')),
      champTexte({ label: 'Habitude', get: () => hab.nom, set: (v) => { hab.nom = v; }, max: 300, placeholder: 'Ex. : Marcher 30 minutes' }),
      h('div', { class: ['ligne-champs', 'champs-larges'] },
        champListe({ label: 'Axe', options: AXES, get: () => hab.axe, set: (v) => { hab.axe = v; } }),
        champTexte({ label: 'Fréquence visée', get: () => hab.frequence, set: (v) => { hab.frequence = v; }, max: 300, placeholder: 'Ex. : 5 fois par semaine' }))));
  });
  racine.append(liste);
  const n = e.habitudes.length;
  racine.append(h('div', { class: 'section' },
    h('button', {
      type: 'button', class: 'bouton principal', disabled: n >= LIMITES.habitudes ? true : null,
      onclick: () => {
        const ids = new Set(e.habitudes.map((x) => x.id));
        let k = 1; while (ids.has(`h${k}`)) k += 1;
        e.habitudes.push(habitudeVide(`h${k}`));
        changer();
        naviguer('#/habitudes/gerer', { remplacer: true, forcer: true });
        requestAnimationFrame(() => {
          const champs = document.querySelectorAll('main input.saisie');
          const dernier = champs[champs.length - 2];
          if (dernier) { dernier.focus(); dernier.scrollIntoView({ block: 'center' }); }
        });
        annoncer('Habitude ajoutée.');
      },
    }, icone('ajouter'), 'Ajouter une habitude'),
    h('p', { class: 'discret', style: { 'margin-top': '8px' } }, `${n} habitude${n > 1 ? 's' : ''} sur ${LIMITES.habitudes} au plus.`)));
}

export function ecranHabitudes(params) {
  const vue = ['annee', 'gerer'].includes(params[0]) ? params[0] : 'semaine';
  const racine = h('div');
  racine.append(h('h1', { class: 'titre-ecran' }, 'Habitudes'));
  racine.append(h('p', { class: 'chapeau' }, 'Chaque semaine, coche ce que tu as tenu. 52 semaines en 2027, du lundi 4 janvier au dimanche 2 janvier 2028.'));
  racine.append(h('div', { style: { 'margin-bottom': '16px' } }, segment({
    label: 'Vue', options: ['semaine', 'annee', 'gerer'], libelles: ['Semaine', 'Année', 'Mes habitudes'],
    get: () => vue, set: (v) => naviguer(v === 'semaine' ? '#/habitudes' : `#/habitudes/${v}`, { remplacer: true }),
  })));
  if (vue === 'semaine') vueSemaine(racine);
  else if (vue === 'annee') vueAnnee(racine);
  else vueGerer(racine);
  return { titre: 'Habitudes', noeud: racine };
}

export { MOIS };
