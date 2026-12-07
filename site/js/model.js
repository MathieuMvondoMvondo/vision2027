// Vision 2027 : structure du dossier, libellés exacts du classeur, validation stricte des imports.
// Aucune dépendance au DOM : ce module est aussi chargé par les tests Node.

export const STORAGE_KEY = 'vision2027.v1';
export const FORMAT = 1;

export const AXES = [
  'Spirituel',
  'Quotient émotionnel / Caractère',
  'Développement intellectuel / QI',
  'Compétences ministères',
  'Compétences métiers',
  'Compétences connexes',
  'Famille et relations',
  'Finances',
  'Hygiène de vie',
];

// Libellés courts pour les graphiques (radar, grilles) : jamais pour les exports.
export const AXES_COURTS = [
  'Spirituel', 'Caractère', 'Intellect', 'Ministères', 'Métiers', 'Connexes', 'Famille', 'Finances', 'Hygiène',
];

// Les 46 critères du diagnostic (onglet Diagnostic, lignes 18 à 63), dans l'ordre du classeur.
export const CRITERES = [
  [0, 'Vie de prière'],
  [0, 'Étude et méditation de la Parole'],
  [0, 'Intégration dans la communauté'],
  [0, 'Service et fruit visible'],
  [0, 'Discernement et obéissance'],
  [1, 'Conscience de soi'],
  [1, 'Maîtrise de soi (stress, colère)'],
  [1, 'Empathie et écoute'],
  [1, "Humilité et accueil de la critique"],
  [1, 'Intégrité et fiabilité'],
  [1, "Résilience face à l'échec"],
  [2, 'Lecture et apprentissage continu'],
  [2, "Esprit d'analyse"],
  [2, 'Prise de décision'],
  [2, 'Vision stratégique'],
  [2, 'Créativité et adaptabilité'],
  [3, 'Communication et prise de parole'],
  [3, 'Accompagnement et mentorat'],
  [3, "Animation d'équipe"],
  [3, 'Formation de la relève'],
  [3, 'Organisation de projets de ministère'],
  [4, 'Expertise technique'],
  [4, 'Résultats et performance'],
  [4, 'Gestion du temps et des priorités'],
  [4, 'Évolution professionnelle'],
  [4, 'Réseau professionnel'],
  [5, 'Langues'],
  [5, 'Outils numériques'],
  [5, 'Communication écrite'],
  [5, 'Compétences pratiques'],
  [5, "Compétence en cours d'acquisition"],
  [6, 'Relation de couple'],
  [6, 'Éducation et temps avec les enfants'],
  [6, 'Famille élargie'],
  [6, 'Amitiés et entourage'],
  [6, 'Redevabilité et mentors'],
  [7, 'Budget et suivi des dépenses'],
  [7, "Épargne et fonds d'urgence"],
  [7, 'Gestion des dettes'],
  [7, 'Revenus et diversification'],
  [7, 'Générosité et dons'],
  [8, 'Sommeil'],
  [8, 'Activité physique'],
  [8, 'Alimentation'],
  [8, 'Repos et loisirs'],
  [8, 'Suivi médical'],
].map(([axe, nom]) => ({ axe, nom }));

export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
export const MOIS_COURTS = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

export const STATUTS = ['Non commencé', 'En cours', 'Atteint', 'En retard', 'Abandonné'];
export const PRIORITES = ['Haute', 'Moyenne', 'Veille'];
export const DECISIONS = ['Poursuivre', 'Ajuster', 'Arrêter', 'Nouvel objectif'];
export const DECISIONS_2028 = ['Continuer', 'Alléger le rythme', 'Terminer'];
export const TYPES_ENTRETIEN = ['Mensuel', 'Hebdomadaire', 'Trimestriel', 'Bilan annuel', 'Exceptionnel'];
export const FORMATS_ENTRETIEN = ['Présentiel', 'Visio', 'Téléphone', 'Message'];
export const ENGAGEMENTS_TENUS = ['Oui', 'Partiellement', 'Non', 'Sans objet'];
export const RYTHMES = ['Hebdomadaire', 'Toutes les 2 semaines', 'Mensuel'];
export const ACCORD = ['Oui', 'Non', 'En attente'];
export const STATUTS_MODULE = ['À écouter', 'En cours', 'Écouté'];

// Les 19 champs de l'onglet « Fiche leader » (A4 à A22), dans l'ordre.
export const FICHE = [
  { k: 'nom', label: 'Nom complet', type: 'text', auto: 'name' },
  { k: 'numero', label: 'N° de leader', type: 'text' },
  { k: 'role', label: 'Rôle / ministère actuel', type: 'text' },
  { k: 'profession', label: 'Profession', type: 'text', auto: 'organization-title' },
  { k: 'situation', label: 'Situation familiale', type: 'text' },
  { k: 'telephone', label: 'Téléphone', type: 'tel', auto: 'tel' },
  { k: 'email', label: 'E-mail', type: 'email', auto: 'email' },
  { k: 'mentor', label: 'Mentor / référent principal', type: 'text' },
  { k: 'redevabilite', label: 'Personne de redevabilité', type: 'text' },
  { k: 'debut', label: "Date de début de l'accompagnement", type: 'date' },
  { k: 'rythme', label: "Rythme d'entretien convenu", type: 'select', options: RYTHMES },
  { k: 'jourHeure', label: 'Jour et heure habituels', type: 'text' },
  { k: 'appel', label: 'Appel / vision personnelle', type: 'long' },
  { k: 'forces', label: 'Forces principales', type: 'long' },
  { k: 'axesCroissance', label: 'Axes de croissance prioritaires', type: 'long' },
  { k: 'contraintes', label: 'Contraintes et disponibilités', type: 'long' },
  { k: 'confidentialite', label: 'Accord de confidentialité signé', type: 'select', options: ACCORD },
  { k: 'autorisees', label: 'Personnes autorisées à consulter le dossier', type: 'long' },
  { k: 'notes', label: 'Notes générales', type: 'long' },
];

// Périodes et évaluateurs du diagnostic (colonnes C à H du classeur).
export const PERIODES = [
  { k: 'depart', label: 'Départ (janv.)', court: 'Départ' },
  { k: 'juin', label: 'Mi-année (juin)', court: 'Juin' },
  { k: 'dec', label: "Fin d'année (déc.)", court: 'Déc.' },
];
export const NOTE_KEYS = ['departLeader', 'departMentor', 'juinLeader', 'juinMentor', 'decLeader', 'decMentor'];

// 52 semaines : lundi 4 janvier 2027 → lundi 27 décembre 2027 (onglet Habitudes, ligne 5).
export const SEMAINES = Array.from({ length: 52 }, (_, i) => {
  const d = new Date(Date.UTC(2027, 0, 4 + 7 * i));
  return { i, iso: d.toISOString().slice(0, 10), mois: d.getUTCMonth(), jour: d.getUTCDate() };
});

export const LIMITES = {
  texteCourt: 300,
  texteLong: 5000,
  habitudes: 12,
  entretiens: 500,
  modules: 60,
};

const vide = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export function objectifVide() {
  return { objectif: '', plan: '', indicateur: '', echeance: '', statut: '', avancement: null, note: null, commentaire: '' };
}

export function etatVide() {
  return {
    format: FORMAT,
    creeLe: null,
    premiereSaisie: null,
    derniereSauvegarde: null,
    fiche: Object.fromEntries(FICHE.map((f) => [f.k, ''])),
    diagnostic: {
      notes: Object.fromEntries(NOTE_KEYS.map((k) => [k, vide(46, () => null)])),
      cible: vide(46, () => null),
      commentaire: vide(46, () => ''),
      priorite: vide(9, () => ''),
    },
    vision: vide(9, () => ({ vision: '', indicateur: '', commentaire: '' })),
    mois: vide(12, () => ({
      objectifs: vide(9, () => vide(3, objectifVide)),
      bilan: { forts: '', ameliorer: '', engagements: '' },
    })),
    habitudes: [],
    entretiens: [],
    bilans: vide(4, () => ({
      axes: vide(9, () => ({ priorite: '', fonctionne: '', ajuster: '', decision: '' })),
      victoires: '', difficultes: '', engagements: '',
    })),
    bilanAnnuel: { change: '', atteints: '', reprendre: '', lecons: '', decision: '' },
    formation: null,
    progression: {},
    prefs: { theme: 'system', astuceInstallFermee: false, rappelSauvegardeMasqueLe: null },
  };
}

export function habitudeVide(id) {
  return { id, nom: '', axe: '', frequence: '', semaines: vide(52, () => null) };
}

export function entretienVide(id) {
  return {
    id, date: '', type: '', format: '', duree: null, humeur: null, sujets: '', difficultes: '',
    decisions: '', tenus: '', prochain: '', notes: '',
  };
}

// ——— Validation stricte (import d'une sauvegarde) ———
// Toute la structure est contrôlée : clés connues seulement, types, bornes, listes fermées.
// Le résultat est une copie neuve construite champ par champ (jamais l'objet reçu).

class Invalide extends Error {}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?Z$/;
const ID = /^[A-Za-z0-9_-]{1,40}$/;

function estObjet(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

function cles(o, permises, chemin) {
  if (!estObjet(o)) throw new Invalide(`${chemin} : objet attendu`);
  for (const k of Object.keys(o)) {
    if (!permises.includes(k)) throw new Invalide(`${chemin} : champ inconnu « ${k} »`);
  }
}

function texte(v, max, chemin) {
  if (v === undefined) return '';
  if (typeof v !== 'string') throw new Invalide(`${chemin} : texte attendu`);
  if (v.length > max) throw new Invalide(`${chemin} : texte trop long`);
  // Caractères de contrôle refusés (sauf tabulation et retours à la ligne).
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(v)) throw new Invalide(`${chemin} : caractère invalide`);
  return v;
}

function choix(v, liste, chemin) {
  if (v === undefined || v === '') return '';
  if (typeof v !== 'string' || !liste.includes(v)) throw new Invalide(`${chemin} : valeur hors liste`);
  return v;
}

export function dateValide(v) {
  if (typeof v !== 'string' || !ISO_DATE.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && v >= '2000-01-01' && v <= '2099-12-31';
}

function date(v, chemin) {
  if (v === undefined || v === '') return '';
  if (!dateValide(v)) throw new Invalide(`${chemin} : date invalide`);
  return v;
}

function horodatage(v, chemin) {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'string' || !ISO_DATETIME.test(v) || Number.isNaN(Date.parse(v))) throw new Invalide(`${chemin} : horodatage invalide`);
  return v;
}

function nombre(v, min, max, chemin, entier = false) {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new Invalide(`${chemin} : nombre hors bornes`);
  if (entier && !Number.isInteger(v)) throw new Invalide(`${chemin} : nombre entier attendu`);
  return v;
}

function tableau(v, n, chemin) {
  if (!Array.isArray(v) || v.length !== n) throw new Invalide(`${chemin} : liste de ${n} éléments attendue`);
  return v;
}

function booleen(v, chemin) {
  if (v === undefined) return false;
  if (typeof v !== 'boolean') throw new Invalide(`${chemin} : vrai/faux attendu`);
  return v;
}

const { texteCourt: TC, texteLong: TL } = LIMITES;

export function validerEtat(src) {
  try {
    return { ok: true, etat: construireEtat(src) };
  } catch (e) {
    if (e instanceof Invalide) return { ok: false, erreur: e.message };
    throw e;
  }
}

function construireEtat(s) {
  const e = etatVide();
  cles(s, ['format', 'creeLe', 'premiereSaisie', 'derniereSauvegarde', 'fiche', 'diagnostic', 'vision', 'mois', 'habitudes', 'entretiens', 'bilans', 'bilanAnnuel', 'formation', 'progression', 'prefs'], 'dossier');
  if (s.format !== FORMAT) throw new Invalide('dossier : format non reconnu');
  e.creeLe = horodatage(s.creeLe, 'creeLe');
  e.premiereSaisie = horodatage(s.premiereSaisie, 'premiereSaisie');
  e.derniereSauvegarde = horodatage(s.derniereSauvegarde, 'derniereSauvegarde');

  if (s.fiche !== undefined) {
    cles(s.fiche, FICHE.map((f) => f.k), 'fiche');
    for (const f of FICHE) {
      const v = s.fiche[f.k];
      const ch = `fiche.${f.k}`;
      if (f.type === 'select') e.fiche[f.k] = choix(v, f.options, ch);
      else if (f.type === 'date') e.fiche[f.k] = date(v, ch);
      else e.fiche[f.k] = texte(v, f.type === 'long' ? TL : TC, ch);
    }
  }

  if (s.diagnostic !== undefined) {
    const d = s.diagnostic;
    cles(d, ['notes', 'cible', 'commentaire', 'priorite'], 'diagnostic');
    if (d.notes !== undefined) {
      cles(d.notes, NOTE_KEYS, 'diagnostic.notes');
      for (const k of NOTE_KEYS) {
        if (d.notes[k] === undefined) continue;
        tableau(d.notes[k], 46, `diagnostic.notes.${k}`).forEach((v, i) => {
          e.diagnostic.notes[k][i] = nombre(v, 0, 10, `diagnostic.notes.${k}[${i}]`);
        });
      }
    }
    if (d.cible !== undefined) tableau(d.cible, 46, 'diagnostic.cible').forEach((v, i) => { e.diagnostic.cible[i] = nombre(v, 0, 10, `diagnostic.cible[${i}]`); });
    if (d.commentaire !== undefined) tableau(d.commentaire, 46, 'diagnostic.commentaire').forEach((v, i) => { e.diagnostic.commentaire[i] = texte(v, TL, `diagnostic.commentaire[${i}]`); });
    if (d.priorite !== undefined) tableau(d.priorite, 9, 'diagnostic.priorite').forEach((v, i) => { e.diagnostic.priorite[i] = choix(v, PRIORITES, `diagnostic.priorite[${i}]`); });
  }

  if (s.vision !== undefined) {
    tableau(s.vision, 9, 'vision').forEach((v, i) => {
      cles(v, ['vision', 'indicateur', 'commentaire'], `vision[${i}]`);
      e.vision[i] = {
        vision: texte(v.vision, TL, `vision[${i}].vision`),
        indicateur: texte(v.indicateur, TL, `vision[${i}].indicateur`),
        commentaire: texte(v.commentaire, TL, `vision[${i}].commentaire`),
      };
    });
  }

  if (s.mois !== undefined) {
    tableau(s.mois, 12, 'mois').forEach((m, mi) => {
      const ch = `mois[${mi}]`;
      cles(m, ['objectifs', 'bilan'], ch);
      if (m.objectifs !== undefined) {
        tableau(m.objectifs, 9, `${ch}.objectifs`).forEach((axe, ai) => {
          tableau(axe, 3, `${ch}.objectifs[${ai}]`).forEach((o, oi) => {
            const c = `${ch}.objectifs[${ai}][${oi}]`;
            cles(o, ['objectif', 'plan', 'indicateur', 'echeance', 'statut', 'avancement', 'note', 'commentaire'], c);
            e.mois[mi].objectifs[ai][oi] = {
              objectif: texte(o.objectif, TC * 2, `${c}.objectif`),
              plan: texte(o.plan, TL, `${c}.plan`),
              indicateur: texte(o.indicateur, TL, `${c}.indicateur`),
              echeance: date(o.echeance, `${c}.echeance`),
              statut: choix(o.statut, STATUTS, `${c}.statut`),
              avancement: nombre(o.avancement, 0, 1, `${c}.avancement`),
              note: nombre(o.note, 1, 5, `${c}.note`, true),
              commentaire: texte(o.commentaire, TL, `${c}.commentaire`),
            };
          });
        });
      }
      if (m.bilan !== undefined) {
        cles(m.bilan, ['forts', 'ameliorer', 'engagements'], `${ch}.bilan`);
        e.mois[mi].bilan = {
          forts: texte(m.bilan.forts, TL, `${ch}.bilan.forts`),
          ameliorer: texte(m.bilan.ameliorer, TL, `${ch}.bilan.ameliorer`),
          engagements: texte(m.bilan.engagements, TL, `${ch}.bilan.engagements`),
        };
      }
    });
  }

  if (s.habitudes !== undefined) {
    if (!Array.isArray(s.habitudes) || s.habitudes.length > LIMITES.habitudes) throw new Invalide('habitudes : 12 au plus');
    const ids = new Set();
    e.habitudes = s.habitudes.map((h, i) => {
      const ch = `habitudes[${i}]`;
      cles(h, ['id', 'nom', 'axe', 'frequence', 'semaines'], ch);
      if (typeof h.id !== 'string' || !ID.test(h.id) || ids.has(h.id)) throw new Invalide(`${ch}.id : identifiant invalide`);
      ids.add(h.id);
      return {
        id: h.id,
        nom: texte(h.nom, TC, `${ch}.nom`),
        axe: choix(h.axe, AXES, `${ch}.axe`),
        frequence: texte(h.frequence, TC, `${ch}.frequence`),
        semaines: tableau(h.semaines, 52, `${ch}.semaines`).map((v, w) => {
          if (v === null) return null;
          if (v !== 0 && v !== 1) throw new Invalide(`${ch}.semaines[${w}] : 0, 1 ou vide`);
          return v;
        }),
      };
    });
  }

  if (s.entretiens !== undefined) {
    if (!Array.isArray(s.entretiens) || s.entretiens.length > LIMITES.entretiens) throw new Invalide('entretiens : liste invalide');
    const ids = new Set();
    e.entretiens = s.entretiens.map((r, i) => {
      const ch = `entretiens[${i}]`;
      cles(r, ['id', 'date', 'type', 'format', 'duree', 'humeur', 'sujets', 'difficultes', 'decisions', 'tenus', 'prochain', 'notes'], ch);
      if (typeof r.id !== 'string' || !ID.test(r.id) || ids.has(r.id)) throw new Invalide(`${ch}.id : identifiant invalide`);
      ids.add(r.id);
      return {
        id: r.id,
        date: date(r.date, `${ch}.date`),
        type: choix(r.type, TYPES_ENTRETIEN, `${ch}.type`),
        format: choix(r.format, FORMATS_ENTRETIEN, `${ch}.format`),
        duree: nombre(r.duree, 5, 480, `${ch}.duree`, true),
        humeur: nombre(r.humeur, 1, 5, `${ch}.humeur`, true),
        sujets: texte(r.sujets, TL, `${ch}.sujets`),
        difficultes: texte(r.difficultes, TL, `${ch}.difficultes`),
        decisions: texte(r.decisions, TL, `${ch}.decisions`),
        tenus: choix(r.tenus, ENGAGEMENTS_TENUS, `${ch}.tenus`),
        prochain: date(r.prochain, `${ch}.prochain`),
        notes: texte(r.notes, TL, `${ch}.notes`),
      };
    });
  }

  if (s.bilans !== undefined) {
    tableau(s.bilans, 4, 'bilans').forEach((b, bi) => {
      const ch = `bilans[${bi}]`;
      cles(b, ['axes', 'victoires', 'difficultes', 'engagements'], ch);
      if (b.axes !== undefined) {
        tableau(b.axes, 9, `${ch}.axes`).forEach((a, ai) => {
          const c = `${ch}.axes[${ai}]`;
          cles(a, ['priorite', 'fonctionne', 'ajuster', 'decision'], c);
          e.bilans[bi].axes[ai] = {
            priorite: choix(a.priorite, PRIORITES, `${c}.priorite`),
            fonctionne: texte(a.fonctionne, TL, `${c}.fonctionne`),
            ajuster: texte(a.ajuster, TL, `${c}.ajuster`),
            decision: choix(a.decision, DECISIONS, `${c}.decision`),
          };
        });
      }
      e.bilans[bi].victoires = texte(b.victoires, TL, `${ch}.victoires`);
      e.bilans[bi].difficultes = texte(b.difficultes, TL, `${ch}.difficultes`);
      e.bilans[bi].engagements = texte(b.engagements, TL, `${ch}.engagements`);
    });
  }

  if (s.bilanAnnuel !== undefined) {
    const b = s.bilanAnnuel;
    cles(b, ['change', 'atteints', 'reprendre', 'lecons', 'decision'], 'bilanAnnuel');
    e.bilanAnnuel = {
      change: texte(b.change, TL, 'bilanAnnuel.change'),
      atteints: texte(b.atteints, TL, 'bilanAnnuel.atteints'),
      reprendre: texte(b.reprendre, TL, 'bilanAnnuel.reprendre'),
      lecons: texte(b.lecons, TL, 'bilanAnnuel.lecons'),
      decision: choix(b.decision, DECISIONS_2028, 'bilanAnnuel.decision'),
    };
  }

  if (s.formation !== undefined && s.formation !== null) {
    if (!estObjet(s.formation)) throw new Invalide('formation : objet attendu');
    const { recuLe, source, ...bib } = s.formation;
    const r = validerBibliotheque(bib);
    if (!r.ok) throw new Invalide(`formation : ${r.erreur}`);
    e.formation = { ...r.bibliotheque, recuLe: horodatage(recuLe, 'formation.recuLe') };
    // Bibliothèque reçue par lien court : l'adresse du fichier chiffré et sa clé, pour la mise à jour automatique.
    if (source !== undefined) {
      if (!estObjet(source) || Object.keys(source).length !== 2 || typeof source.id !== 'string' || !SOURCE_ID.test(source.id)
        || typeof source.cle !== 'string' || !SOURCE_CLE.test(source.cle)) throw new Invalide('formation.source : invalide');
      e.formation.source = { id: source.id, cle: source.cle };
    }
  }

  if (s.progression !== undefined) {
    if (!estObjet(s.progression)) throw new Invalide('progression : objet attendu');
    const entrees = Object.entries(s.progression);
    if (entrees.length > LIMITES.modules) throw new Invalide('progression : trop de modules');
    for (const [id, p] of entrees) {
      if (!MODULE_ID.test(id)) throw new Invalide('progression : identifiant de module invalide');
      const ch = `progression.${id}`;
      cles(p, ['statut', 'retiens', 'pratique', 'date'], ch);
      e.progression[id] = {
        statut: choix(p.statut, STATUTS_MODULE, `${ch}.statut`),
        retiens: texte(p.retiens, TL, `${ch}.retiens`),
        pratique: texte(p.pratique, TL, `${ch}.pratique`),
        date: date(p.date, `${ch}.date`),
      };
    }
  }

  if (s.prefs !== undefined) {
    cles(s.prefs, ['theme', 'astuceInstallFermee', 'rappelSauvegardeMasqueLe'], 'prefs');
    e.prefs = {
      theme: s.prefs.theme === undefined ? 'system' : choix(s.prefs.theme, ['system', 'light', 'dark'], 'prefs.theme') || 'system',
      astuceInstallFermee: booleen(s.prefs.astuceInstallFermee, 'prefs.astuceInstallFermee'),
      rappelSauvegardeMasqueLe: horodatage(s.prefs.rappelSauvegardeMasqueLe, 'prefs.rappelSauvegardeMasqueLe'),
    };
  }
  return e;
}

// ——— Bibliothèque de formation (format v1 du lien d'invitation) ———
export const MODULE_ID = /^[a-z0-9-]{1,40}$/;
export const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
export const PLAYLIST_ID = /^[A-Za-z0-9_-]{10,64}$/;
export const DRIVE_ID = /^[A-Za-z0-9_-]{20,80}$/;
// Lien court « #b=<identifiant>.<clé> » : fichier chiffré site/b/<identifiant>.json, clé AES 128 bits en base64url.
export const SOURCE_ID = /^[a-z0-9]{6,16}$/;
export const SOURCE_CLE = /^[A-Za-z0-9_-]{22}$/;

function texteSimple(v, max, chemin, requis = false) {
  if (v === undefined || v === '') {
    if (requis) throw new Invalide(`${chemin} manquant`);
    return '';
  }
  if (typeof v !== 'string') throw new Invalide(`${chemin} : texte attendu`);
  if (v.length > max) throw new Invalide(`${chemin} : ${max} caractères au plus`);
  if (/[\u0000-\u001F\u007F]/.test(v)) throw new Invalide(`${chemin} : caractère invalide`);
  return v;
}

export const SECONDES_MAX = 86400;
export const MOMENTS_MAX = 20;

function secondes(v, chemin) {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > SECONDES_MAX) {
    throw new Invalide(`${chemin} : secondes entières entre 0 et ${SECONDES_MAX} attendues`);
  }
  return v;
}

export function validerBibliotheque(src) {
  try {
    cles(src, ['v', 'mentor', 'groupe', 'titre', 'theme', 'playlist', 'modules'], 'invitation');
    if (src.v !== 1) throw new Invalide('version non reconnue (v doit valoir 1)');
    const b = {
      v: 1,
      mentor: texteSimple(src.mentor, 80, 'mentor', true),
      groupe: texteSimple(src.groupe, 80, 'groupe'),
      titre: texteSimple(src.titre, 120, 'titre'),
      theme: texteSimple(src.theme, 120, 'theme'),
      playlist: '',
      modules: [],
    };
    if (src.playlist !== undefined && src.playlist !== '') {
      if (typeof src.playlist !== 'string' || !PLAYLIST_ID.test(src.playlist)) throw new Invalide('playlist : identifiant invalide');
      b.playlist = src.playlist;
    }
    if (!Array.isArray(src.modules) || src.modules.length === 0) throw new Invalide('modules : liste non vide attendue');
    if (src.modules.length > LIMITES.modules) throw new Invalide(`modules : ${LIMITES.modules} au plus`);
    const ids = new Set();
    b.modules = src.modules.map((m, i) => {
      const ch = `modules[${i}]`;
      cles(m, ['id', 't', 'd', 'videos', 'note', 'moments'], ch);
      if (typeof m.id !== 'string' || !MODULE_ID.test(m.id)) throw new Invalide(`${ch}.id : identifiant invalide`);
      if (ids.has(m.id)) throw new Invalide(`${ch}.id : identifiant en double`);
      ids.add(m.id);
      const mod = { id: m.id, t: texteSimple(m.t, 120, `${ch}.t`, true), d: '', videos: [], note: '', moments: [] };
      if (m.d !== undefined && m.d !== '') {
        if (!dateValide(m.d)) throw new Invalide(`${ch}.d : date ISO invalide`);
        mod.d = m.d;
      }
      if (m.videos !== undefined) {
        if (!Array.isArray(m.videos) || m.videos.length > 12) throw new Invalide(`${ch}.videos : 12 parties au plus`);
        // [id, libellé facultatif, début en secondes facultatif]
        mod.videos = m.videos.map((v, j) => {
          if (!Array.isArray(v) || v.length < 1 || v.length > 3) throw new Invalide(`${ch}.videos[${j}] : [id, libellé, secondes] attendu`);
          if (typeof v[0] !== 'string' || !VIDEO_ID.test(v[0])) throw new Invalide(`${ch}.videos[${j}] : identifiant vidéo invalide`);
          const video = [v[0], texteSimple(v[1], 60, `${ch}.videos[${j}] libellé`)];
          if (v.length === 3) video.push(secondes(v[2], `${ch}.videos[${j}] début`));
          return video;
        });
      }
      if (m.moments !== undefined) {
        if (!Array.isArray(m.moments) || m.moments.length > MOMENTS_MAX) throw new Invalide(`${ch}.moments : ${MOMENTS_MAX} moments au plus`);
        if (m.moments.length && mod.videos.length === 0) throw new Invalide(`${ch}.moments : le module n'a pas de vidéo`);
        // [libellé, index de la vidéo (0 par défaut), secondes] ou [libellé, secondes]
        mod.moments = m.moments.map((x, j) => {
          const c = `${ch}.moments[${j}]`;
          if (!Array.isArray(x) || x.length < 2 || x.length > 3) throw new Invalide(`${c} : [libellé, vidéo, secondes] attendu`);
          const libelle = texteSimple(x[0], 120, `${c} libellé`, true);
          const index = x.length === 3 ? x[1] : 0;
          if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= mod.videos.length) {
            throw new Invalide(`${c} : index de vidéo hors liste`);
          }
          return [libelle, index, secondes(x[x.length - 1], c)];
        });
      }
      if (m.note !== undefined && m.note !== '') {
        if (typeof m.note !== 'string' || !DRIVE_ID.test(m.note)) throw new Invalide(`${ch}.note : identifiant de fichier invalide`);
        mod.note = m.note;
      }
      return mod;
    });
    return { ok: true, bibliotheque: b };
  } catch (e) {
    if (e instanceof Invalide) return { ok: false, erreur: e.message };
    throw e;
  }
}
