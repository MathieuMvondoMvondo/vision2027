# Rapport — Vision 2027, version web

Ce rapport dit ce qui a été **prouvé**, **comment**, et ce qui **ne l'est pas**. Tous les chiffres viennent d'exécutions réelles, rejouables avec les commandes indiquées (Node 22, Chromium et WebKit de Playwright déjà présents sur la machine).

## 1. Résultats en bref

| Preuve | Commande | Résultat |
|---|---|---|
| Recette chiffrée du § 4 | `node --test tests/recette.test.mjs` | **32/32 contrôles** (33 tests, dont le bilan) |
| Parité avec le classeur réel recalculé par LibreOffice | `node --test tests/parite-libreoffice.test.mjs` | recette : **1 856/1 857** cellules identiques, 1 écart assumé, 0 non expliqué ; démo : **1 857/1 857** |
| Invitation (§ 5 + extension « berger ») | `node --test tests/invitation.test.mjs` | 11/11 |
| Dossier : sauvegarde, restauration, CSV, bilan, report, dates | `node --test tests/dossier.test.mjs` | 12/12 |
| Garde-fous du site publié | `node --test tests/site.test.mjs` | 6/6 |
| **Total tests Node (sans dépendance)** | `node --test tests/*.test.mjs` | **64/64, 0 échec** |
| Preuves dans le navigateur (Chromium + WebKit) | `node tests/e2e/navigateur.mjs` | **33/33** |
| Captures + audit automatique | `node tests/e2e/captures.mjs` | 117 captures (63 écran + 54 pleine page), **0** débordement, **0** cible < 44 px, **0** contraste insuffisant, **0** texte tronqué, **0** message console |

### Recette : « 24/24 » ou « 32/32 » ?

Le § 4 annonce « ces 24 valeurs », mais l'énumération qui précède en contient **32** : 6 pour janvier Spirituel, 1 pour le total du mois, 4 pour le diagnostic, 1 pour la vision, 4 pour l'habitude, 2 pour les entretiens, 1 pour le bilan T1, 9 pour le tableau de bord et 4 pour l'export. Les 32 sont toutes testées, et toutes passent. Les valeurs attendues ont aussi été retrouvées par LibreOffice sur le vrai classeur, rempli avec les mêmes saisies (voir § 2).

## 2. Calculs identiques au classeur

- `site/js/calc.js` est un moteur pur, sans DOM : il reproduit les formules des onglets Mois, Tableau de bord, Habitudes, Diagnostic, Vision, Bilans, Entretiens et Export. Une cellule vide vaut `null`, et une moyenne sans valeur reste vide, comme `SIERREUR(MOYENNE(…);"")`.
- **Contrôle croisé indépendant** : `tools/libreoffice/parite.py` remplit le **modèle réel** (`spec/Modele_Suivi_Leader_Vision2027.xlsx`, hors dépôt) avec un dossier, le recalcule en LibreOffice sans interface, puis relève **1 857 cellules calculées** (les 12 mois, le tableau de bord, les habitudes, le diagnostic, la vision, les bilans, les entretiens et l'export). Le test compare ces cellules une à une avec l'appli, avec une tolérance de 1e-9.
  - Deux dossiers sont contrôlés : la recette, et une démo fictive riche (12 mois, 6 habitudes, 6 entretiens, diagnostic leader et mentor).
- **Écarts assumés et documentés** :
  1. `Export!A21` : le classeur affiche `0` quand le nom est vide (il renvoie une cellule vide), l'appli laisse vide. C'est le seul écart sur 1 857 cellules.
  2. Entretiens : le classeur compte un entretien d'après le numéro du mois, quelle que soit l'année (un entretien du 12/12/2026 compterait en décembre 2027). L'appli ne compte que ceux de 2027. Test : `dossier.test.mjs`.
  3. Un objectif écrit uniquement avec des espaces n'est pas compté (le classeur le compterait). Test : `dossier.test.mjs`.

  Les écarts 2 et 3 sont expliqués aussi dans le Guide de l'appli.

## 3. Ce que prouvent les tests navigateur (`tests/e2e/navigateur.mjs`)

Ces tests tournent dans le Chromium de Playwright (`chromium_headless_shell-1208`, playwright-core 1.58.2) en 390 × 844 tactile, `fr-FR`, Europe/Paris, avec une horloge figée. Un dernier contrôle tourne dans WebKit.

1. **Console propre** sur les 15 écrans et le formulaire d'entretien : aucune erreur, aucun avertissement. **Aucune requête vers un autre domaine.**
2. **Trusted Types actif** : une affectation `innerHTML` est bloquée dans la page.
3. **Saisie, rechargement, données présentes** : fiche, objectif (texte et statut) et habitude cochée sont retrouvés.
4. **Sauvegarde puis restauration à l'identique** :
   - le fichier `vision2027-sauvegarde-2027-04-14.json` est égal au dossier ;
   - le dossier est ensuite abîmé, puis restauré **après confirmation** ;
   - la comparaison JSON complète montre un dossier identique ;
   - un fichier piégé (avancement 7) est refusé et le dossier reste inchangé.
5. **Export CSV** : les en-têtes du classeur sont présents. **Bilan du mois copié** : il ne contient ni la fiche, ni le téléphone, ni les notes personnelles.
6. **Impression** : la vue d'impression produit un PDF A4 de 8 pages (fiche, vision, diagnostic, mois en cours, bilans), sans la navigation. Le texte du PDF a été relu avec `pdftotext`. Résultat : `captures/impression-demo.pdf`.
7. **Invitation valide** :
   - le message « Bibliothèque de formation reçue de Ton mentor » s'affiche ;
   - le fragment est retiré de l'adresse ;
   - la bibliothèque est enregistrée ;
   - un nouveau lien remplace la bibliothèque mais garde la progression pour le même `id`.
8. **Extension « berger »** :
   - le thème est le titre de l'onglet Formation ;
   - 5 moments clés sont cliquables avec `&t=<s>s` ;
   - le lecteur d'écran annonce « Les 3 besoins d'une âme — 1:12:30 (Partie 2) » ;
   - la vidéo avec un début ouvre `…watch?v=exemple0001&list=…&t=95s` ;
   - tous les liens s'ouvrent dans un nouvel onglet avec `noopener noreferrer`, vers YouTube ou Drive uniquement.
9. **Cinq invitations invalides refusées**, chacune avec un message clair, et le dossier reste identique octet pour octet : version 2, début de 90 000 s, 21 moments, base64 abîmé, JSON tronqué.
10. **Titre piège** : `<img src=x onerror=alert(1)>` (titre de module), `<script>` (thème), `<b>` (mentor) et `<svg onload>` (moment) s'affichent **comme du texte**. Aucune alerte, aucune balise créée.
11. **Hors ligne** : après une première visite, l'appli se recharge réseau coupé (Accueil, puis Diagnostic).
12. **Mise à jour** : un `sw.js` modifié déclenche le bandeau « Mettre à jour ». Le rechargement passe à la nouvelle version, et l'ancien cache est supprimé.
13. **Tout effacer** : l'effacement est refusé sans le mot EFFACER, puis il a lieu après la 2e confirmation.
14. **WebKit** (moteur de Safari) : les 15 écrans s'affichent sans erreur, et une saisie est conservée après rechargement.

Les résultats détaillés sont dans `tests/e2e/resultats-navigateur.json`.

## 4. Tests Node : ce qu'ils couvrent en plus

- **Invitation** : chaque règle du § 5 refuse ce qu'elle doit refuser.
  - Champs et clés : version, mentor vide, `id` mal formé ou en double, 61 modules, titre de plus de 120 caractères, date invalide, identifiant YouTube qui n'a pas 11 caractères, clé inconnue, lien trop long.
  - Extension : début non entier, négatif ou supérieur à 86 400 ; moment dont l'index de vidéo est hors liste, décimal, ou dont le module n'a pas de vidéo ; libellé vide ou de plus de 120 caractères ; 21 moments ; thème qui n'est pas un texte ou dépasse 120 caractères.
  - `tools/make-invite.mjs` est exécuté réellement : exemple, lien de 1 502 caractères, sortie 0 ; fichier invalide refusé, sortie 1 ; sans argument, sortie 2.
- **Site** :
  - aucune URL externe chargée ;
  - aucun `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write` ni `eval` ;
  - `noindex`, CSP stricte avec Trusted Types, manifeste et icônes présents ;
  - `sw.js` à jour avec le contenu du site ;
  - aucune donnée personnelle ni identifiant Drive, YouTube ou de playlist réel dans les fichiers suivis par git.

## 5. Captures (`captures/`)

21 vues dans 3 configurations : 390 × 844 clair, 390 × 844 sombre, 1280 × 800 clair (@2x). Cela donne 63 PNG « écran », plus 54 PNG « pleine page » dans `captures/pleine-page/` (non versionnés). Les vues :

01 accueil · 02 objectifs (avril) · 03 habitudes semaine · 04 habitudes année · 05 mes habitudes · 06 entretiens · 07 formulaire d'entretien · 08 plus · 09 ma fiche · 10 diagnostic · 11 ma vision 2027 · 12 bilan T1 · 13 bilan annuel · 14 formation (thème et moments clés) · 15 guide · 16 sauvegarde · 17 premier lancement (dossier vide, 15/12/2026) · 18 objectifs avant 2027 · 19 formation vide · 20 invitation reçue · 21 invitation invalide.

`captures/audit.json` donne, pour chaque capture, les mesures du script : débordement horizontal, cibles tactiles de moins de 44 px, contraste texte/fond calculé, textes coupés par ellipse et messages console. Toutes sont à 0.

**Relecture à l'œil**, page par page (planches de tranches de 1 100 px) : tout le 390 clair, puis des échantillons du sombre et du 1280. Défauts trouvés et corrigés :

- **Erreur console « TrustedScriptURL »** : l'enregistrement du service worker passe maintenant par une politique Trusted Types qui n'accepte que `./sw.js`.
- **Page de 1 051 px de large au lieu de 390** à cause des tableaux. Corrigé par `min-width: 0` sur les éléments de grille ; l'audit vérifie désormais aussi la largeur de la page.
- Noms d'axes coupés par une ellipse dans les tableaux. Ils passent maintenant à la ligne, et une ombre à droite indique qu'on peut faire défiler.
- « Non commencé », « Compétences ministères », « 1 fois par semaine » coupés dans les listes et champs à deux colonnes : largeurs revues, et « Mes habitudes » passe sur une seule colonne.
- « Avanceme/nt moyen » coupé en deux dans Ma vision : grille de 2 × 2 sur téléphone.
- Titres d'habitude écrasés par le badge d'axe : le badge passe désormais à la ligne quand la place manque.
- Libellés collés au champ précédent (Bilans, Formation) : espacement rétabli.
- Ponctuation française : une espace insécable est mise avant « : ; ? ! » et une apostrophe courbe à l'affichage, sans toucher aux données. Plus aucune ligne ne commence par « : ».
- Formation : les moments clés sont présentés comme des chapitres, avec l'horodatage en colonne, le libellé, et « Partie n » dessous. Le menu Plus affiche le thème sous « Formation ».
- Dates au format jj/mm/aaaa : le navigateur des captures est lancé en `--lang=fr-FR`, comme un téléphone réglé en français.

## 6. Sécurité et vie privée

- CSP (en `<meta>`, GitHub Pages ne permettant pas d'en-têtes) : `default-src 'self'`, aucun script ni style en ligne, `connect-src 'self'`, `object-src`/`frame-src 'none'`, `base-uri 'none'`, `require-trusted-types-for 'script'` et `trusted-types vision2027`. Limite : `frame-ancestors` ne peut pas être posé en `<meta>`.
- Tout le DOM est construit par `h()`/`s()` avec des nœuds texte. Aucune donnée saisie ou reçue n'est interprétée comme du HTML.
- Les données restent dans `localStorage` (clé `vision2027.v1`). Un contenu illisible est mis de côté sous `vision2027.v1.illisible`, jamais écrasé en silence. L'appli appelle `navigator.storage.persist()`.
- Le dépôt ne contient ni le classeur, ni le cahier des charges, ni aucun lien ou identifiant réel. La démo et l'exemple d'invitation sont fictifs (« Josué Lemaire », `exemple0001`, `PLexemple…`).

## 7. Limites connues (honnêtes)

- **Pas encore essayé sur de vrais téléphones.** WebKit de Playwright n'est pas Safari iOS : il reste à vérifier sur un iPhone l'installation sur l'écran d'accueil, la feuille de partage (Web Share de fichiers) et le sélecteur de date natif.
- **Service worker et hors ligne** : prouvés dans Chromium seulement. Dans WebKit, seuls les écrans et la persistance sont testés.
- **Web Share API** : la branche « partager le fichier » n'est pas exercée sans interface ; c'est la branche « télécharger » qui est testée. `beforeinstallprompt` (bouton Installer d'Android) n'est pas testable sans interface.
- **Données locales seulement** : si le leader efface les données de son navigateur, ou si iOS les purge (site non installé et non ouvert pendant 7 jours), le dossier est perdu sans sauvegarde. L'appli le dit, propose l'installation et rappelle de sauvegarder après 30 jours, mais ne peut pas l'empêcher.
- **Polices système** : le rendu varie un peu selon l'appareil. Les captures utilisent les polices du serveur (DejaVu), plus larges que San Francisco ou Roboto ; ce qui tient dans les captures devrait tenir sur téléphone.
- **Invitation** : la bibliothèque voyage dans le lien. Quiconque reçoit le lien voit les identifiants YouTube et Drive qu'il contient, ce qui est voulu, puisque les vidéos sont partagées par lien.
- **Écarts assumés avec le classeur** : les 3 points du § 2.
- **Rien n'est publié** : pas de dépôt GitHub, pas de push. La publication suit le `README.md` après relecture.
