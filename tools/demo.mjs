// Données de démonstration FICTIVES (captures d'écran, tests de parité avec LibreOffice).
// Un leader imaginaire, « Josué Lemaire », à la mi-avril 2027. Aucune personne réelle.
import { etatVide, habitudeVide, entretienVide, CRITERES } from '../site/js/model.js';
import { validerBibliotheque } from '../site/js/model.js';
import { readFileSync } from 'node:fs';

function prng(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DATE_DEMO = '2027-04-14';

export function etatDemo() {
  const r = prng(2027);
  const e = etatVide();
  e.creeLe = '2027-01-09T19:12:00Z';
  e.premiereSaisie = '2027-01-09T19:14:00Z';
  e.derniereSauvegarde = '2027-04-02T18:30:00Z';
  e.prefs.astuceInstallFermee = true;

  Object.assign(e.fiche, {
    nom: 'Josué Lemaire',
    numero: 'L-07',
    role: 'Responsable louange, groupe des jeunes',
    profession: 'Technicien réseau',
    situation: 'Marié, un enfant',
    telephone: '06 00 00 00 00',
    email: 'josue.lemaire@example.com',
    mentor: 'Marc Duval',
    redevabilite: 'Thomas Bernard',
    debut: '2027-01-09',
    rythme: 'Mensuel',
    jourHeure: 'Samedi, 10 h',
    appel: 'Conduire les jeunes à adorer Dieu en vérité et former ceux qui prendront la relève de la louange.',
    forces: 'Fidélité, sens musical, écoute.',
    axesCroissance: 'Discipline personnelle, gestion du budget, prise de parole.',
    contraintes: 'Astreintes au travail une semaine sur quatre.',
    confidentialite: 'Oui',
    autorisees: 'Mon mentor uniquement.',
    notes: '',
  });

  // Diagnostic de départ : notes du leader et du mentor, cibles fin 2027.
  const base = [5.5, 5, 6, 4.5, 6.5, 6, 6.5, 4, 5];
  CRITERES.forEach((c, i) => {
    const b = base[c.axe];
    const l = Math.max(1, Math.min(10, Math.round((b + (r() - 0.5) * 3) * 2) / 2));
    const m = Math.max(1, Math.min(10, Math.round((b - 0.5 + (r() - 0.5) * 2.5) * 2) / 2));
    e.diagnostic.notes.departLeader[i] = l;
    e.diagnostic.notes.departMentor[i] = m;
    e.diagnostic.cible[i] = Math.min(10, Math.round(b + 2 + r() * 1.5));
  });
  e.diagnostic.commentaire[0] = 'Régulier en semaine, irrégulier le week-end.';
  e.diagnostic.commentaire[36] = 'Pas de budget écrit pour l\'instant.';
  e.diagnostic.priorite = ['Haute', 'Haute', 'Veille', 'Haute', 'Moyenne', 'Veille', 'Moyenne', 'Haute', 'Moyenne'];

  const visions = [
    ['Une vie de prière quotidienne et joyeuse, nourrie par la Parole.', '6 matins de prière sur 7 en moyenne'],
    ['Rester calme sous pression et accueillir la critique sans me fermer.', 'Aucune réaction à chaud en réunion'],
    ['Lire et apprendre avec méthode.', '8 livres lus et résumés'],
    ['Une équipe de louange autonome, avec deux relèves formées.', '2 jeunes qui conduisent un temps de louange'],
    ['Passer la certification réseau.', 'Certification obtenue'],
    ['Progresser en anglais pour lire sans traduction.', 'Niveau B2 validé'],
    ['Un rendez-vous de couple chaque semaine, du temps vrai avec mon fils.', '45 soirées de couple dans l\'année'],
    ['Un budget tenu chaque mois et une épargne de précaution.', '3 mois de dépenses épargnés'],
    ['Dormir 7 heures et bouger trois fois par semaine.', '150 séances de sport'],
  ];
  visions.forEach(([v, ind], a) => { e.vision[a] = { vision: v, indicateur: ind, commentaire: '' }; });

  // Objectifs de janvier à avril.
  const plan = {
    0: [['Prier 30 min chaque matin', 'Réveil 6 h, carnet de prière', '26 matins sur 30'], ['Lire les Évangiles', 'Un chapitre par jour', '4 Évangiles lus'], ['Jeûner un jour par mois', 'Premier lundi du mois', '1 jour par mois']],
    1: [['Ne pas répondre à chaud', 'Attendre 24 h avant un message tendu', 'Aucun message regretté'], ['Demander un retour après chaque réunion', 'Question fixe à Thomas', '1 retour par réunion']],
    2: [['Lire un livre par mois', '20 minutes le soir', '1 livre résumé']],
    3: [['Former deux relèves', 'Atelier un samedi sur deux', '2 jeunes formés'], ['Préparer les répétitions à l\'avance', 'Liste de chants le mercredi', 'Liste envoyée 3 jours avant'], ['Animer un temps de partage', 'Plan écrit, chrono', '1 partage par mois']],
    4: [['Réviser la certification', '3 sessions par semaine', 'Module validé']],
    5: [['Anglais : 15 min par jour', 'Application et podcast', '25 jours sur 30']],
    6: [['Soirée de couple chaque semaine', 'Le jeudi soir', '4 soirées par mois'], ['Un samedi matin avec mon fils', 'Sortie au parc', '4 sorties']],
    7: [['Écrire mon budget mensuel', 'Tableau le 1er du mois', 'Budget écrit et suivi'], ['Mettre 100 € de côté', 'Virement automatique', '100 € épargnés'], ['Rembourser le crédit auto plus vite', '50 € de plus par mois', 'Échéance anticipée']],
    8: [['Courir 3 fois par semaine', 'Lundi, mercredi, samedi', '12 sorties'], ['Coucher avant 23 h', 'Écrans coupés à 22 h 30', '5 soirs par semaine']],
  };
  const statutsParMois = [
    // janvier : bon départ ; février : creux ; mars : reprise ; avril : en cours
    { p: [0.55, 0.3, 0.1, 0.05], av: [0.75, 0.25] },
    { p: [0.35, 0.3, 0.25, 0.1], av: [0.6, 0.3] },
    { p: [0.5, 0.35, 0.1, 0.05], av: [0.7, 0.25] },
    { p: [0.15, 0.7, 0.05, 0.1], av: [0.45, 0.25] },
  ];
  for (let m = 0; m < 4; m += 1) {
    const sp = statutsParMois[m];
    Object.entries(plan).forEach(([axe, objs]) => {
      const a = Number(axe);
      const n = [2, 7, 5].includes(a) && m === 1 ? objs.length - 1 : objs.length; // un creux en février
      for (let k = 0; k < n; k += 1) {
        if (a === 2 && m === 3) continue; // avril : rien encore sur l'axe intellectuel
        const [objectif, planAction, indicateur] = objs[k];
        const x = r();
        let statut;
        if (x < sp.p[0]) statut = 'Atteint';
        else if (x < sp.p[0] + sp.p[1]) statut = 'En cours';
        else if (x < sp.p[0] + sp.p[1] + sp.p[2]) statut = 'En retard';
        else statut = 'Non commencé';
        let av;
        if (statut === 'Atteint') av = 1;
        else if (statut === 'Non commencé') av = 0;
        else av = Math.min(0.95, Math.max(0.1, Math.round((sp.av[0] + (r() - 0.5) * 2 * sp.av[1]) * 20) / 20));
        const fin = ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'][m];
        const note = statut === 'Atteint' ? 4 + (r() < 0.4 ? 1 : 0) : statut === 'En retard' ? 2 : m === 3 ? null : 3;
        e.mois[m].objectifs[a][k] = {
          objectif, plan: planAction, indicateur, echeance: fin, statut, avancement: av, note,
          commentaire: statut === 'En retard' ? 'À reprendre avec Marc au prochain entretien.' : '',
        };
      }
    });
  }
  // Commentaires parlants sur quelques objectifs.
  e.mois[0].objectifs[0][0].commentaire = 'Bon rythme en semaine, à renforcer le week-end.';
  e.mois[3].objectifs[0][0].commentaire = 'Tenu 11 matins sur 14 pour l\'instant.';

  e.mois[0].bilan = {
    forts: 'Prière du matin installée, budget écrit pour la première fois.',
    ameliorer: 'Coucher trop tard le week-end.',
    engagements: 'Couper les écrans à 22 h 30, préparer la liste de chants le mercredi.',
  };
  e.mois[1].bilan = {
    forts: 'Deux jeunes motivés pour la relève.',
    ameliorer: 'Semaine d\'astreinte mal anticipée : sport et lecture abandonnés.',
    engagements: 'Prévoir une version courte des habitudes pendant les astreintes.',
  };
  e.mois[2].bilan = {
    forts: 'Reprise nette, premier temps de louange conduit par une relève.',
    ameliorer: 'Épargne irrégulière.',
    engagements: 'Virement automatique le 2 du mois.',
  };

  // Habitudes : semaines 1 à 14 renseignées, semaine 15 en cours.
  const habitudes = [
    ['Prier 30 minutes le matin', 'Spirituel', '6 fois par semaine', 0.82],
    ['Lire la Bible (plan annuel)', 'Spirituel', '5 fois par semaine', 0.74],
    ['Courir ou marcher vite', 'Hygiène de vie', '3 fois par semaine', 0.6],
    ['Suivre mon budget', 'Finances', '1 fois par semaine', 0.7],
    ['Appeler un jeune de l\'équipe', 'Compétences ministères', '1 fois par semaine', 0.85],
    ['Coucher avant 23 h', 'Hygiène de vie', '5 soirs par semaine', 0.5],
  ];
  habitudes.forEach(([nom, axe, frequence, p], i) => {
    const h = habitudeVide(`h${i + 1}`);
    Object.assign(h, { nom, axe, frequence });
    for (let w = 0; w < 14; w += 1) {
      const creux = w >= 5 && w <= 7 ? 0.25 : 0; // astreinte de février
      h.semaines[w] = r() < p - creux ? 1 : 0;
    }
    if (i < 3) h.semaines[14] = 1;
    e.habitudes.push(h);
  });

  const entretiens = [
    ['2027-01-09', 'Mensuel', 'Présentiel', 90, 4, 'Fiche, diagnostic de départ et vision 2027.', 'Peur de ne pas tenir sur la durée.', 'Trois axes en priorité haute pour le T1.', 'Sans objet', '2027-02-13'],
    ['2027-01-23', 'Hebdomadaire', 'Téléphone', 20, 4, 'Point rapide sur la prière du matin.', '', 'Garder le carnet de prière près du lit.', 'Oui', ''],
    ['2027-02-13', 'Mensuel', 'Présentiel', 60, 3, 'Bilan de janvier, objectifs de février.', 'Semaine d\'astreinte, fatigue.', 'Version courte des habitudes pendant l\'astreinte.', 'Partiellement', '2027-03-13'],
    ['2027-03-13', 'Mensuel', 'Visio', 55, 4, 'Bilan de février, relève louange.', 'Budget pas tenu en février.', 'Virement automatique d\'épargne.', 'Oui', '2027-03-30'],
    ['2027-03-30', 'Trimestriel', 'Présentiel', 75, 5, 'Bilan du T1 et priorités du T2.', '', 'Finances et Ministères restent en priorité haute.', 'Oui', '2027-04-10'],
    ['2027-04-10', 'Mensuel', 'Présentiel', 50, 4, 'Bilan de mars, objectifs d\'avril.', 'Coucher tardif.', 'Écrans coupés à 22 h 30 en semaine.', 'Partiellement', '2027-05-08'],
  ];
  entretiens.forEach(([date, type, format, duree, humeur, sujets, difficultes, decisions, tenus, prochain], i) => {
    const x = entretienVide(`e${i + 1}`);
    Object.assign(x, { date, type, format, duree, humeur, sujets, difficultes, decisions, tenus, prochain, notes: i === 2 ? 'Penser à prendre des nouvelles de son père.' : '' });
    e.entretiens.push(x);
  });

  // Bilan du T1.
  const t1 = e.bilans[0];
  t1.axes[0] = { priorite: 'Haute', fonctionne: 'Le carnet de prière.', ajuster: 'Le week-end.', decision: 'Poursuivre' };
  t1.axes[1] = { priorite: 'Moyenne', fonctionne: 'La règle des 24 h.', ajuster: '', decision: 'Poursuivre' };
  t1.axes[2] = { priorite: 'Veille', fonctionne: '', ajuster: 'Lecture abandonnée en février.', decision: 'Ajuster' };
  t1.axes[3] = { priorite: 'Haute', fonctionne: 'Ateliers du samedi.', ajuster: '', decision: 'Poursuivre' };
  t1.axes[4] = { priorite: 'Moyenne', fonctionne: '', ajuster: '', decision: 'Poursuivre' };
  t1.axes[5] = { priorite: 'Veille', fonctionne: '', ajuster: '', decision: 'Poursuivre' };
  t1.axes[6] = { priorite: 'Moyenne', fonctionne: 'Le jeudi soir réservé.', ajuster: '', decision: 'Poursuivre' };
  t1.axes[7] = { priorite: 'Haute', fonctionne: 'Budget écrit.', ajuster: 'Épargne irrégulière.', decision: 'Ajuster' };
  t1.axes[8] = { priorite: 'Haute', fonctionne: '', ajuster: 'Sommeil.', decision: 'Nouvel objectif' };
  t1.victoires = 'Prière du matin installée ; première relève qui conduit la louange.';
  t1.difficultes = 'Février : astreinte et fatigue.';
  t1.engagements = 'Coucher avant 23 h ; épargne automatique ; deux ateliers relève par mois.';

  const ex = JSON.parse(readFileSync(new URL('./exemple-invitation.json', import.meta.url), 'utf8'));
  const bib = validerBibliotheque(ex);
  if (!bib.ok) throw new Error(bib.erreur);
  e.formation = { ...bib.bibliotheque, recuLe: '2027-01-10T09:00:00Z' };
  e.progression = {
    'coeur-de-berger': { statut: 'Écouté', retiens: 'Le berger connaît ses brebis par leur nom.', pratique: 'Appeler un jeune de l\'équipe chaque semaine.', date: '2027-01-17' },
    'prendre-soin-des-ames': { statut: 'En cours', retiens: 'Écouter avant de conseiller.', pratique: '', date: '' },
  };
  return e;
}
