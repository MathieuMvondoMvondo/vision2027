// Accueil = tableau de bord.
import { h, icone, typoFr } from '../dom.js';
import { etat, calcul, vivant, changer, aujourdhui } from '../contexte.js';
import { moisCourant, semaineDe, prioriteTrimestre, statsHabitude } from '../calc.js';
import { MOIS, MOIS_COURTS, SEMAINES, AXES } from '../model.js';
import { formatPct, formatNote, formatDateLongue, formatDateMoyenne, formatJourMois, deMois, typo } from '../format.js';
import { radar, courbes, grilleChaleur } from '../charts.js';
import { pointAxe, tableau } from '../ui.js';
import { bandeaux } from '../app-etat.js';

export function basculeSemaine(hab, w) {
  const mk = (val, cls, texte, ic) => {
    const b = h('button', {
      type: 'button', class: cls, 'aria-pressed': String(hab.semaines[w] === val),
      'aria-label': `${hab.nom} : ${texte}`,
      onclick: () => {
        hab.semaines[w] = hab.semaines[w] === val ? null : val;
        changer();
      },
    }, icone(ic), texte);
    vivant(b, (el) => el.setAttribute('aria-pressed', String(hab.semaines[w] === val)));
    return b;
  };
  return h('div', { class: 'bascule' }, mk(1, 'oui', 'Fait', 'coche'), mk(0, 'non', 'Pas fait', 'croix'));
}

export function ligneHabitude(hab, w) {
  const a = AXES.indexOf(hab.axe);
  return h('li', { class: 'ligne-habitude' },
    h('div', { style: { 'min-width': 0 } },
      h('div', { class: 'nom' }, hab.nom),
      h('div', { class: 'meta' }, a >= 0 ? pointAxe(a) : null, hab.frequence || (a >= 0 ? typo(AXES[a]) : ''))),
    basculeSemaine(hab, w));
}

function horizon(today) {
  const sem = semaineDe(today);
  const ligne = h('div', { class: 'horizon-ligne', 'aria-hidden': 'true' });
  SEMAINES.forEach((s, i) => {
    const debutMois = i === 0 || SEMAINES[i - 1].mois !== s.mois;
    let cls = '';
    if (!sem.avant && (i < sem.index || sem.apres)) cls = 'passe';
    if (!sem.avant && !sem.apres && i === sem.index) cls = 'courante';
    ligne.append(h('span', { class: [cls, debutMois && cls !== 'courante' && 'mois'] }));
  });
  const legende = sem.avant
    ? h('div', { class: 'horizon-legende' }, h('span', 'L’année commence le lundi 4 janvier'), h('span', '52 semaines'))
    : sem.apres
      ? h('div', { class: 'horizon-legende' }, h('span', h('strong', '2027 est terminée')), h('span', '52 semaines'))
      : h('div', { class: 'horizon-legende' }, h('span', h('strong', `Semaine ${sem.index + 1}`), ' sur 52'), h('span', `${52 - sem.index - 1} à venir`));
  return h('div', { class: 'horizon' }, ligne, legende);
}

export function ecranAccueil() {
  const e = etat();
  const c = calcul();
  const today = aujourdhui();
  const mc = moisCourant(today);
  const m = mc.mois;
  const sem = semaineDe(today);
  const prenom = e.fiche.nom.trim().split(/\s+/)[0] || '';

  const racine = h('div');

  racine.append(h('section', { class: 'salut', 'aria-labelledby': 'salut-t' },
    h('h1', { id: 'salut-t' }, prenom ? `Bonjour ${prenom}` : 'Bonjour'),
    h('p', { class: 'date' }, `${formatDateLongue(today).replace(/^./, (x) => x.toUpperCase())}`),
    horizon(today)));

  racine.append(bandeaux());

  // Pour commencer
  const ficheOk = Boolean(e.fiche.nom.trim() && e.fiche.mentor.trim());
  const diagN = c.diag.filter((x) => x.depart !== null).length;
  const visionN = e.vision.filter((v) => v.vision.trim()).length;
  const toutFait = ficheOk && diagN === 9 && visionN === 9;
  const grille = h('div', { class: 'grille-accueil' });
  racine.append(grille);

  if (!toutFait) {
    const etape = (fait, nom, etatTxt, lien) => h('li', h('a', { href: lien, class: fait ? 'fait' : null },
      h('span', { class: 'coche', 'aria-hidden': 'true' }, icone('coche')),
      h('span', { class: 'nom-etape' }, nom, h('span', { class: 'vh' }, fait ? ' (fait)' : ' (à faire)')),
      h('span', { class: 'etat' }, etatTxt)));
    grille.append(h('section', { class: 'carte large', 'aria-labelledby': 'pc-t' },
      h('div', { class: 'carte-tete' }, h('h2', { id: 'pc-t' }, 'Pour commencer')),
      h('p', { class: 'discret', style: { 'margin-top': '-6px', 'margin-bottom': '10px' } }, 'À faire lors du premier entretien avec ton mentor, avant le lundi 4 janvier si possible.'),
      h('ol', { class: 'etapes' },
        etape(ficheOk, 'Remplir ma fiche', ficheOk ? 'Faite' : 'Nom et mentor', '#/fiche'),
        etape(diagN === 9, 'Faire le diagnostic de départ', `${diagN}/9 axes`, '#/diagnostic'),
        etape(visionN === 9, 'Écrire ma vision 2027', `${visionN}/9 axes`, '#/vision'))));
  }

  // Mois en cours
  const s = () => calcul().tdb.syntheses[m];
  const chiffre = (lib, f, moyen) => {
    const v = h('span', { class: ['valeur', moyen && 'moyen'] });
    vivant(v, (el) => { el.textContent = typoFr(f()); });
    return h('div', { class: 'chiffre' }, v, h('span', { class: 'libelle' }, lib));
  };
  grille.append(h('section', { class: 'carte', 'aria-labelledby': 'mois-t' },
    h('div', { class: 'carte-tete' },
      h('h2', { id: 'mois-t' }, `${MOIS[m]} 2027`),
      h('a', { class: 'lien-carte', href: `#/objectifs/${m + 1}` }, 'Mes objectifs', icone('chevron'))),
    mc.avant ? h('p', { class: 'discret', style: { 'margin-bottom': '14px' } }, 'L’année commence le lundi 4 janvier : prépare ta fiche, ton diagnostic et ta vision.') : null,
    h('div', { class: 'chiffres' },
      chiffre('Objectifs saisis', () => String(s().total.saisis)),
      chiffre('Atteints', () => String(s().total.atteints)),
      chiffre('En retard', () => String(s().total.retard)),
      chiffre('Taux d’atteinte', () => formatPct(s().total.taux), true),
      chiffre('Avancement moyen', () => formatPct(s().total.avancement), true),
      chiffre('Note moyenne', () => (s().total.note === null ? '—' : `${formatNote(s().total.note)}/5`), true))));

  // Priorités du trimestre
  const t = Math.floor(m / 3);
  const prio = prioriteTrimestre(e, t);
  const hautes = prio.map((p, a) => (p === 'Haute' ? a : -1)).filter((a) => a >= 0);
  grille.append(h('section', { class: 'carte', 'aria-labelledby': 'prio-t' },
    h('div', { class: 'carte-tete' }, h('h2', { id: 'prio-t' }, `Priorités du T${t + 1}`)),
    hautes.length
      ? h('div', null,
        h('p', { class: 'discret', style: { 'margin-bottom': '10px' } }, `${hautes.length} axe${hautes.length > 1 ? 's' : ''} en priorité haute, les autres en veille ou en suivi moyen.`),
        h('div', { class: 'puces' }, hautes.map((a) => h('span', { class: 'puce-axe' }, pointAxe(a), typo(AXES[a])))))
      : h('p', { class: 'discret' }, 'Aucun axe en priorité haute pour ce trimestre. Choisis-en 3 ou 4 dans le diagnostic (ou dans le bilan du trimestre précédent).'),
    h('a', { class: 'lien-carte', href: t === 0 ? '#/diagnostic' : '#/bilans', style: { 'margin-top': '6px' } }, t === 0 ? 'Régler dans le diagnostic' : 'Voir les bilans', icone('chevron'))));

  // Habitudes de la semaine
  const habs = e.habitudes.filter((x) => x.nom.trim());
  const s0 = SEMAINES[sem.index];
  const fin = new Date(Date.UTC(2027, 0, 4 + 7 * sem.index + 6)).toISOString().slice(0, 10);
  grille.append(h('section', { class: 'carte', 'aria-labelledby': 'hab-t' },
    h('div', { class: 'carte-tete' },
      h('h2', { id: 'hab-t' }, sem.avant ? 'Habitudes, semaine 1' : 'Habitudes de la semaine'),
      h('a', { class: 'lien-carte', href: '#/habitudes' }, 'Tout voir', icone('chevron'))),
    h('p', { class: 'discret', style: { 'margin-top': '-8px', 'margin-bottom': '10px' } }, `Du ${formatJourMois(s0.iso)} au ${formatJourMois(fin)}`),
    habs.length
      ? h('ul', { class: 'liste-habitudes' }, habs.map((hab) => ligneHabitude(hab, sem.index)))
      : h('p', { class: 'discret' }, 'Choisis jusqu’à 12 habitudes à suivre chaque semaine.'),
    habs.length ? vivant(h('p', { class: 'discret', style: { 'margin-top': '12px' } }), (el) => {
      el.textContent = typoFr(`Observance ${deMois(m)} : ${formatPct(calcul().tdb.observance.mois[m])}`);
    }) : h('a', { class: 'bouton', href: '#/habitudes/gerer', style: { 'margin-top': '10px' } }, icone('ajouter'), 'Ajouter une habitude')));

  // Entretiens
  const r = c.entretiens;
  const dernierObj = e.entretiens.filter((x) => x.date === r.dernier)[0];
  grille.append(h('section', { class: 'carte', 'aria-labelledby': 'ent-t' },
    h('div', { class: 'carte-tete' },
      h('h2', { id: 'ent-t' }, 'Entretiens'),
      h('a', { class: 'lien-carte', href: '#/entretiens' }, 'Journal', icone('chevron'))),
    h('div', { class: 'rdv' },
      h('div', h('div', { class: 'libelle' }, 'Dernier entretien'), h('div', { class: 'valeur' }, r.dernier ? formatDateMoyenne(r.dernier) : '—'),
        dernierObj && dernierObj.type ? h('div', { class: 'discret' }, dernierObj.type) : null),
      h('div', h('div', { class: 'libelle' }, 'Prochain RDV'), h('div', { class: 'valeur' }, r.prochain ? formatDateMoyenne(r.prochain) : '—'),
        r.prochain && r.prochain >= today ? h('div', { class: 'discret' }, delai(today, r.prochain)) : null)),
    h('p', { class: 'discret', style: { 'margin-top': '12px' } }, `Entretiens tenus : ${r.tenus}`),
    h('a', { class: 'bouton', href: '#/entretiens/nouveau', style: { 'margin-top': '12px' } }, icone('ajouter'), 'Noter un entretien')));

  // Radar
  grille.append(h('section', { class: 'carte', 'aria-labelledby': 'radar-t' },
    h('div', { class: 'carte-tete' },
      h('h2', { id: 'radar-t' }, 'Diagnostic sur 10'),
      h('a', { class: 'lien-carte', href: '#/diagnostic' }, 'Ouvrir', icone('chevron'))),
    c.diag.some((x) => x.depart !== null || x.cible !== null)
      ? radar([
        { nom: 'Départ', valeurs: c.diag.map((x) => x.depart), couleur: '--serie-depart', pointille: true },
        { nom: 'Actuel', valeurs: c.diag.map((x) => x.actuel), couleur: '--serie-actuel', remplir: true, epais: true },
        { nom: 'Cible', valeurs: c.diag.map((x) => x.cible), couleur: '--serie-cible' },
      ], { titre: 'Radar du diagnostic : départ, actuel et cible par axe' })
      : h('p', { class: 'discret' }, 'Le radar apparaîtra après ton diagnostic de départ.')));

  // Courbe
  const courbe = h('div');
  vivant(courbe, (el) => {
    const ind = calcul().tdb.indicateurs;
    el.replaceChildren(courbes([
      { nom: 'Avancement moyen', valeurs: ind.avancement, couleur: '--serie-actuel' },
      { nom: 'Taux d’atteinte', valeurs: ind.taux, couleur: '--serie-taux', pointille: true },
    ], { titre: 'Avancement moyen et taux d’atteinte, mois par mois' }));
  });
  grille.append(h('section', { class: 'carte', 'aria-labelledby': 'courbe-t' },
    h('div', { class: 'carte-tete' }, h('h2', { id: 'courbe-t' }, 'Mois après mois')), courbe));

  // Grille axe × mois
  const chaleur = h('div');
  vivant(chaleur, (el) => el.replaceChildren(grilleChaleur(calcul().tdb.avancement, { titre: 'Avancement moyen par axe et par mois' })));
  grille.append(h('section', { class: 'carte large', 'aria-labelledby': 'chaleur-t' },
    h('div', { class: 'carte-tete' }, h('h2', { id: 'chaleur-t' }, 'Avancement par axe et par mois')),
    chaleur,
    h('p', { class: 'discret', style: { 'margin-top': '10px' } }, 'Plus la case est colorée, plus l’avancement moyen du mois est élevé. Case en pointillés : pas d’objectif.')));

  // Les 3 tableaux du classeur
  grille.append(h('section', { class: 'carte large', 'aria-labelledby': 'tdb-t' },
    h('div', { class: 'carte-tete' }, h('h2', { id: 'tdb-t' }, 'Le tableau de bord en détail')),
    h('p', { class: 'discret', style: { 'margin-top': '-6px', 'margin-bottom': '12px' } }, 'Les trois tableaux du classeur. Fais glisser vers la gauche pour voir les autres mois.'),
    tablesTdb()));

  return { titre: 'Accueil', noeud: racine };
}

function delai(de, a) {
  const j = Math.round((Date.parse(a) - Date.parse(de)) / 86400000);
  if (j === 0) return 'Aujourd’hui';
  if (j === 1) return 'Demain';
  return `Dans ${j} jours`;
}

export function tablesTdb() {
  const bloc = h('div', { class: 'pile' });
  vivant(bloc, (el) => {
    const t = calcul().tdb;
    const cols = [{ t: 'Axe' }, ...MOIS_COURTS.map((x) => ({ t: x })), { t: 'Moyenne annuelle', cls: 'annuel' }];
    const pct = (v) => ({ t: formatPct(v), cls: v === null ? 'vide' : null });
    const lignesAxes = (mat, annuel, glob, globAn) => [
      ...AXES.map((_, a) => ({ tete: [pointAxe(a), typo(AXES[a])], cellules: [...mat[a].map(pct), { ...pct(annuel[a]), cls: 'annuel' }] })),
      { tete: 'Global', cls: 'total', cellules: [...glob.map(pct), { ...pct(globAn), cls: 'annuel' }] },
    ];
    const ind = t.indicateurs;
    const an = t.annuel;
    const nb = (v) => ({ t: v === null ? '—' : String(v) });
    const lignesInd = [
      ['Objectifs saisis', ind.saisis.map(nb), nb(an.saisis)],
      ['Objectifs atteints', ind.atteints.map(nb), nb(an.atteints)],
      ['Objectifs en retard', ind.retard.map(nb), nb(an.retard)],
      ['Taux d’atteinte global', ind.taux.map(pct), pct(an.taux)],
      ['Avancement moyen global', ind.avancement.map(pct), pct(an.avancement)],
      ['Note moyenne (1-5)', ind.note.map((v) => ({ t: formatNote(v), cls: v === null ? 'vide' : null })), { t: formatNote(an.note) }],
      ['Axes sans objectif', ind.sansObjectif.map(nb), { t: '' }],
      ['Entretiens tenus', ind.entretiens.map(nb), nb(an.entretiens)],
      ['Observance des habitudes', ind.observance.map(pct), pct(an.observance)],
    ].map(([tete, cel, a]) => ({ tete, cellules: [...cel, { ...a, cls: 'annuel' }] }));
    const ancien = [...el.querySelectorAll('.defile-x')].map((d) => d.scrollLeft);
    el.replaceChildren(
      tableau({ titre: 'Avancement moyen par axe et par mois', colonnes: cols, lignes: lignesAxes(t.avancement, t.avancementAnnuel, t.avancementGlobal, t.avancementGlobalAnnuel) }),
      tableau({ titre: 'Taux d’atteinte par axe et par mois (objectifs atteints / objectifs saisis)', colonnes: cols, lignes: lignesAxes(t.taux, t.tauxAnnuel, t.tauxGlobal, t.tauxGlobalAnnuel) }),
      tableau({ titre: 'Indicateurs clés par mois', colonnes: [{ t: 'Indicateur' }, ...MOIS_COURTS.map((x) => ({ t: x })), { t: 'Total / moyenne', cls: 'annuel' }], lignes: lignesInd }),
    );
    [...el.querySelectorAll('.defile-x')].forEach((d, i) => { if (ancien[i]) d.scrollLeft = ancien[i]; });
  });
  return bloc;
}
