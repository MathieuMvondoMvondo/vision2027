// Guide : le contenu de l'onglet Guide du classeur, adapté à l'appli.
import { h } from '../dom.js';

const ECRANS = [
  ['Ma fiche', 'Identité, rôle, mentor, rythme d’entretien, forces, contraintes, accord de confidentialité.', 'Une fois, au démarrage'],
  ['Diagnostic', 'Note de 1 à 10 sur 46 critères répartis dans les 9 axes, par toi et par ton mentor. Calcule la moyenne par axe, l’écart à la cible et dessine un radar.', 'Départ en janvier, puis juin et décembre'],
  ['Ma vision 2027', 'Cap de l’année pour chaque axe et indicateur annuel. Affiche le niveau de départ, la cible et l’avancement.', 'Une fois en janvier, relue chaque trimestre'],
  ['Accueil (tableau de bord)', 'Avancement, taux d’atteinte, retards, entretiens et habitudes par mois. Se calcule seul.', 'Jamais : lecture seule (sauf les habitudes de la semaine, cochables)'],
  ['Objectifs', 'Objectifs du mois (3 par axe), plan d’action, indicateur, échéance, statut, avancement, note, commentaire. Synthèse et bilan du mois en bas.', 'Chaque mois'],
  ['Habitudes', 'Suivi hebdomadaire de 12 habitudes au plus sur 52 semaines, avec taux de réalisation par mois.', 'Chaque semaine'],
  ['Entretiens', 'Journal de chaque rencontre : sujets, blocages, décisions, engagements, prochain rendez-vous.', 'Après chaque rencontre'],
  ['Bilans', 'Bilan trimestriel par axe (calculé) avec décisions, puis bilan annuel.', 'Fin mars, juin, septembre, décembre'],
  ['Formation', 'La bibliothèque d’enseignements envoyée par ton mentor : écouter, lire la note, noter ce que tu retiens et ce que tu mets en pratique.', 'À chaque nouvel enseignement'],
  ['Sauvegarde et partage', 'Sauvegarder et restaurer ton dossier, envoyer ton bilan du mois à ton mentor, exporter les indicateurs (CSV), imprimer.', 'Chaque fin de mois'],
];

export function ecranGuide() {
  const g = h('div', { class: 'guide' });
  g.append(h('h1', { class: 'titre-ecran' }, 'Guide'));
  g.append(h('p', { class: 'chapeau' }, 'Vision 2027 est ton dossier de croissance de leader pour l’année : 9 axes de vie, des objectifs chaque mois, des habitudes chaque semaine, et un entretien régulier avec ton mentor.'));

  g.append(h('section', { class: 'carte' },
    h('h2', { style: { 'margin-top': 0 } }, 'Les écrans'),
    h('dl', ECRANS.map(([t, d, q]) => [h('dt', t), h('dd', d, h('span', { class: 'quand' }, `Quand : ${q}.`))]))));

  g.append(h('section', { class: 'carte section' },
    h('h2', { style: { 'margin-top': 0 } }, 'Rythme recommandé'),
    h('ul',
      h('li', h('strong', 'Début d’année : '), 'remplir ta fiche, le diagnostic de départ et ta vision 2027 lors d’un premier entretien de 90 minutes.'),
      h('li', h('strong', 'Chaque semaine : '), 'cocher tes habitudes (fait / pas fait) et échanger un court message de prise de nouvelles.'),
      h('li', h('strong', 'Chaque mois : '), 'entretien de 45 à 60 minutes. Bilan du mois précédent, mise à jour des statuts, objectifs du mois suivant, notes de 1 à 5.'),
      h('li', h('strong', 'Chaque trimestre : '), 'compléter les bilans, décider de la priorité des axes du trimestre suivant (3 ou 4 axes en priorité haute, les autres en veille).'),
      h('li', h('strong', 'Juin et décembre : '), 'refaire le diagnostic (Juin, puis Déc.) pour mesurer la progression.'),
      h('li', h('strong', 'Fin de mois : '), 'envoyer ton bilan du mois à ton mentor et, s’il te le demande, l’export des indicateurs (CSV) pour sa vue d’ensemble.'))));

  g.append(h('section', { class: 'carte section' },
    h('h2', { style: { 'margin-top': 0 } }, 'Règles de calcul'),
    h('p', 'Les calculs sont ceux du classeur Vision 2027, à l’identique.'),
    h('ul',
      h('li', 'Un objectif n’est compté que si son texte « Objectif » est écrit.'),
      h('li', 'Taux d’atteinte = objectifs au statut « Atteint » divisé par le nombre d’objectifs saisis. Avancement moyen = moyenne des pourcentages renseignés (une case laissée vide n’est pas comptée).'),
      h('li', 'Statuts : Non commencé, En cours, Atteint, En retard, Abandonné. Note : 1 = très en dessous de l’attendu, 3 = conforme, 5 = très au-dessus.'),
      h('li', 'Diagnostic : 1 = très faible, 5 = correct, 10 = exemplaire. La moyenne d’un axe mélange tes notes et celles de ton mentor. Le niveau « Actuel » est la dernière évaluation renseignée (fin d’année, sinon mi-année, sinon départ). Écart = cible − actuel.'),
      h('li', 'Habitudes : taux du mois = semaines faites ÷ semaines renseignées ; une semaine appartient au mois de son lundi. Observance = moyenne des habitudes suivies ce mois-là.'),
      h('li', 'Tableau de bord : « axes sans objectif » compte les axes sans aucun objectif dans le mois (9 pour un mois vide). La colonne annuelle fait le total des nombres et la moyenne des mois renseignés pour les taux et les moyennes.'),
      h('li', 'Bilans : avancement et taux du trimestre = moyenne des mois renseignés du trimestre.'),
      h('li', 'Priorité conseillée : pas plus de 3 ou 4 axes en priorité haute par trimestre, pour que les objectifs soient réellement tenus. Au T1, la priorité vient du diagnostic ; ensuite, de celle choisie dans le bilan du trimestre précédent (sinon, du diagnostic).')),
    h('h3', 'Deux petites différences avec le classeur'),
    h('ul',
      h('li', 'Entretiens par mois : le classeur compte un entretien d’après le numéro du mois, quelle que soit l’année (un entretien du 12 décembre 2026 compterait en décembre 2027). Ici, seuls les entretiens de 2027 sont comptés dans les mois.'),
      h('li', 'Un objectif écrit uniquement avec des espaces n’est pas compté (le classeur le compterait).'))));

  g.append(h('section', { class: 'carte section' },
    h('h2', { style: { 'margin-top': 0 } }, 'Exemples de saisie (fictifs)'),
    h('h3', 'Un objectif du mois'),
    h('div', { class: 'exemple' }, h('dl',
      h('dt', 'Objectif'), h('dd', 'Prier 30 minutes chaque matin (Spirituel)'),
      h('dt', 'Plan d’action'), h('dd', 'Réveil 5 h 30, carnet de prière, point de redevabilité le dimanche'),
      h('dt', 'Indicateur'), h('dd', '26 jours sur 30'),
      h('dt', 'Échéance'), h('dd', '31 janvier 2027'),
      h('dt', 'Statut'), h('dd', 'En cours'),
      h('dt', 'Avancement'), h('dd', '60 %'),
      h('dt', 'Note'), h('dd', '3'),
      h('dt', 'Commentaire'), h('dd', 'Bon rythme en semaine, à renforcer le week-end'))),
    h('h3', 'Une habitude'),
    h('div', { class: 'exemple' }, h('dl',
      h('dt', 'Habitude'), h('dd', 'Marcher 30 minutes'),
      h('dt', 'Axe'), h('dd', 'Hygiène de vie'),
      h('dt', 'Fréquence'), h('dd', '5 fois par semaine'),
      h('dt', 'Semaines 1 à 4'), h('dd', 'Fait, fait, pas fait, fait : 75 % en janvier'))),
    h('h3', 'Un entretien'),
    h('div', { class: 'exemple' }, h('dl',
      h('dt', 'Date'), h('dd', '12 janvier 2027'),
      h('dt', 'Type'), h('dd', 'Mensuel, 60 minutes'),
      h('dt', 'Sujets'), h('dd', 'Bilan de décembre, objectifs de janvier'),
      h('dt', 'Décisions'), h('dd', 'Fixer l’heure du réveil, parler du budget en couple avant le 25/01')))));

  g.append(h('section', { class: 'carte section' },
    h('h2', { style: { 'margin-top': 0 } }, 'Confidentialité'),
    h('p', 'Ton dossier reste sur ton téléphone (dans le stockage de ton navigateur). Il n’y a ni compte, ni serveur, ni statistique d’audience : personne d’autre que toi ne le voit.'),
    h('p', 'Tu choisis ce que tu partages : le bilan du mois (chiffres, avancement par axe, habitudes, bilan écrit) et l’export des indicateurs. Ta fiche et tes notes personnelles d’entretien ne sont jamais dans le bilan envoyé.'),
    h('p', 'Les seuls liens vers l’extérieur sont les vidéos YouTube et les notes Google Drive de la formation, quand tu les touches toi-même.')));

  g.append(h('section', { class: 'carte section' },
    h('h2', { style: { 'margin-top': 0 } }, 'Sauvegarde : à faire chaque mois'),
    h('p', 'Comme tout est sur ton téléphone, un téléphone perdu ou un navigateur réinitialisé efface le dossier. Dans « Sauvegarde et partage », touche « Sauvegarder mon dossier » : un fichier est créé, que tu peux garder dans tes fichiers, ton drive ou t’envoyer par message. « Restaurer » le recharge, sur ce téléphone ou sur un nouveau.'),
    h('p', 'Un petit rappel s’affiche si tu n’as pas sauvegardé depuis 30 jours.')));

  g.append(h('section', { class: 'carte section' },
    h('h2', { style: { 'margin-top': 0 } }, 'Installer l’appli sur l’écran d’accueil'),
    h('p', 'Sur iPhone, Safari peut effacer les données d’un site que tu n’as pas ouvert pendant 7 jours. Une fois l’appli ajoutée à l’écran d’accueil, elle en est protégée, s’ouvre comme une vraie appli et fonctionne sans connexion.'),
    h('ul',
      h('li', h('strong', 'iPhone (Safari) : '), 'bouton Partager (le carré avec une flèche), puis « Sur l’écran d’accueil ».'),
      h('li', h('strong', 'Android (Chrome) : '), 'menu ⋮, puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».'))));

  g.append(h('p', { class: 'mention' }, 'D’après le modèle Vision 2027 — Dossier de suivi d’un leader.'));
  return { titre: 'Guide', noeud: g, retour: '#/plus' };
}
