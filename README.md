# Vision 2027 — Mon dossier de croissance de leader

Version web du classeur « Vision 2027 — Dossier de suivi d'un leader », à envoyer à chaque leader pour sa propre croissance.
Appli statique en français, pensée d'abord pour le téléphone, installable sur l'écran d'accueil (PWA) et utilisable hors connexion.

- **Les données restent sur l'appareil du leader** (`localStorage`, clé `vision2027.v1`) : pas de compte, pas de serveur, pas de statistiques, aucune ressource chargée depuis un autre domaine.
- **Mêmes calculs que le classeur** : 1 857 cellules calculées comparées à LibreOffice sur le vrai modèle, toutes identiques (voir `RAPPORT.md`).
- 11 écrans : Accueil (tableau de bord), Objectifs du mois, Habitudes, Entretiens, et dans « Plus » : Ma fiche, Diagnostic, Ma vision 2027, Bilans, Formation, Guide, Sauvegarde et partage.

## Contenu du dépôt

| Chemin | Rôle |
|---|---|
| `site/` | **Ce qui est publié** : `index.html`, `app.css`, `js/` (modules ES, sans étape de build), `sw.js`, `manifest.webmanifest`, `icons/` |
| `tools/make-invite.mjs` | Fabrique un lien d'invitation (bibliothèque de formation) : long, ou court avec `--court` |
| `site/b/` | Bibliothèques **chiffrées** des liens courts (la clé n'est que dans le lien) |
| `tools/exemple-invitation.json` | Exemple **fictif** de bibliothèque |
| `tools/version-sw.mjs` | Met à jour la version et la liste des fichiers du service worker |
| `tools/serveur.mjs` | Petit serveur local pour essayer l'appli |
| `tools/demo.mjs` | Données de démonstration fictives (captures, tests) |
| `tools/libreoffice/parite.py` | Contrôle croisé avec le vrai classeur recalculé par LibreOffice |
| `tests/` | Tests Node sans dépendance (`*.test.mjs`) et tests navigateur (`e2e/`) |
| `captures/` | Captures d'écran (390 × 844 clair et sombre, 1280 × 800) ; `captures/pleine-page/` reste en local |
| `.github/workflows/pages.yml` | Publication automatique de `site/` sur GitHub Pages (inactive tant que rien n'est poussé) |
| `cloudflare/` | Réglages Cloudflare Pages (`_redirects`, `_headers`, `404.html`) et `assembler.sh`, hors de `site/` |
| `tools/verifier-deploiement.mjs` | Contrôle d'un site en ligne : en-têtes, 404, aucune injection, service worker, hors ligne |

Le classeur et le cahier des charges (`spec/`, `SPEC.md`) restent **hors du dépôt** (`.gitignore`).

## Essayer en local

```sh
node tools/serveur.mjs        # puis ouvrir http://127.0.0.1:8027/
```

## Publier sur GitHub Pages

À faire après relecture, une seule fois :

1. Créer un dépôt **public** sur GitHub (par exemple `vision2027`), sans README.
2. Dans ce dossier :
   ```sh
   node tools/version-sw.mjs          # à relancer après toute modification de site/
   node --test tests/*.test.mjs       # doit afficher « fail 0 »
   git remote add origin https://github.com/<compte>/vision2027.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Build and deployment → Source : GitHub Actions**.
   Le workflow `pages.yml` rejoue les tests puis publie **uniquement** `site/`.
4. L'adresse sera `https://<compte>.github.io/vision2027/`. C'est l'adresse de base des liens d'invitation.

Chaque nouvelle publication change l'empreinte du service worker : les leaders voient « Une nouvelle version de l'appli est prête » sur l'accueil (ou la reçoivent d'elle-même à la prochaine ouverture une fois l'appli fermée).

La page porte `noindex,nofollow` : elle n'apparaît pas dans les moteurs de recherche, mais quiconque a l'adresse peut l'ouvrir (son propre dossier vide). Aucune donnée d'un leader ne transite par GitHub.

## Publier sur Cloudflare Pages (offre gratuite)

Projet Pages **`vision2027`**, publié par **envoi direct** avec wrangler, actif sur `https://vision2027.pages.dev/`.
Adresse à diffuser : un sous-domaine personnalisé (adresse et compte dans les notes de déploiement hors dépôt), seulement
après un contrôle réussi sur cette adresse. Les deux adresses sont deux origines : les dossiers des leaders ne passent pas
de l'une à l'autre ; n'en diffuser qu'une.

Le dossier `cloudflare/` contient les réglages propres à Cloudflare. Ils restent **hors de `site/`** : le service worker
ne les met pas en cache et GitHub Pages ne les voit pas.

| Fichier | Rôle |
|---|---|
| `cloudflare/_redirects` | **Indispensable.** Pages redirige `/index.html` vers `/` (308) ; le service worker met `./index.html` en cache et le sert à chaque navigation, et une réponse redirigée y provoque une erreur réseau (page blanche dès la 2e visite). La règle `/index.html / 200` le sert directement. |
| `cloudflare/404.html` | Sans lui, Pages renvoie l'accueil en 200 pour toute adresse inconnue : un `b/<id>.json` retiré afficherait « illisible » au lieu de « introuvable ». |
| `cloudflare/_headers` | Interdit l'affichage dans un cadre (`frame-ancestors`, que la CSP en `<meta>` ne peut pas porter), `noindex`, `no-referrer`. **Aucune règle de cache** : le défaut de Pages (`max-age=0, must-revalidate`) garde `sw.js` et `b/<id>.json` frais. |
| `cloudflare/assembler.sh` | Refuse un dépôt avec des changements non commités ou des fichiers non suivis, rejoue les tests, puis extrait `site/` et ces trois fichiers **du commit** (`git archive`) dans `dist/`. Inventaire `dist.sha256` à côté. |

Publier (sur une machine où wrangler est connecté au compte de Math) :

```sh
git switch main && git pull --ff-only \
  && sh cloudflare/assembler.sh \
  && npx wrangler@4 pages deploy dist --project-name vision2027 --branch main \
       --commit-hash "$(git rev-parse HEAD)" --commit-message "$(git log -1 --format=%s)" \
  && node tools/verifier-deploiement.mjs https://<adresse du site>/ --biblio <identifiant>
```

Une seule commande chaînée par `&&` : si une étape avant wrangler échoue (dépôt non propre, test rouge), rien n'est
envoyé. `assembler.sh` efface `dist/` avant tout contrôle, donc un ancien `dist/` ne peut pas repartir. Le contrôle final
vient après l'envoi : un échec n'annule pas la publication, il signale qu'il faut corriger et republier.

Republier une bibliothèque (`site/b/<id>.json`) demande la même publication : sans elle, le site garde l'ancienne.

Réglages de la zone DNS à laisser **désactivés** (ils modifient les pages) : Web Analytics (Pages → Metrics,
et Web Analytics de la zone), Rocket Loader, Email Address Obfuscation, Zaraz, Bot Fight Mode. Le script de contrôle compare
index.html, sw.js et app.js octet pour octet : toute injection le fait échouer.

Autre voie possible, pour un NOUVEAU projet seulement (Cloudflare ne convertit pas un projet en envoi direct en projet relié
à Git) : Workers & Pages → Create → Pages → Connect to Git, branche `main`, build `sh cloudflare/assembler.sh`, dossier
`dist`, variable `NODE_VERSION` = `22`. Le dépôt peut alors être privé.

Essai local avec l'émulateur officiel : `sh cloudflare/assembler.sh && npx wrangler pages dev dist`, puis le script de
contrôle sur `http://127.0.0.1:8788/` (l'émulateur répond 502 sur `_headers` et `_redirects` : 2 échecs attendus en local,
404 sur le vrai Pages).

## Fabriquer un lien d'invitation (bibliothèque de formation)

1. Copier `tools/exemple-invitation.json` **hors du dépôt** (par exemple `~/invitations/berger.json`) et le remplir :

   ```json
   {
     "v": 1,
     "mentor": "<prénom du mentor>",
     "groupe": "<groupe>",
     "titre": "Formation anti-dispersion",
     "theme": "Cœur de berger : prendre soin des âmes",
     "playlist": "PL…",
     "modules": [
       {
         "id": "coeur-de-berger",
         "t": "Cœur de berger",
         "d": "2026-02-26",
         "videos": [["<id YouTube>", "Partie 1", 95], ["<id YouTube>", "Partie 2"]],
         "note": "<id du fichier Drive>",
         "moments": [["Les 3 besoins d'une âme", 1, 4350], ["Écouter avant de conseiller", 840]]
       }
     ]
   }
   ```

   - `id` : minuscules, chiffres et tirets (40 au plus). Garder le **même id** d'une invitation à l'autre : la progression du leader sur ce module est conservée.
   - Vidéo : `[id, libellé, début]` ; l'id est les 11 caractères après `v=` dans l'adresse YouTube ; le début (en secondes entières, 0 à 86 400) est facultatif.
   - `moments` (facultatif, 20 au plus par module) : `[libellé, n° de la vidéo dans "videos" (0 = la première), secondes]`, ou `[libellé, secondes]` pour la première vidéo. Affichés comme « Moments clés » cliquables (ex. « Les 3 besoins d'une âme — 1:12:30 »).
   - `theme` (facultatif) : titre de l'onglet Formation.
   - `playlist` : ce qui suit `list=` dans l'adresse de la playlist. `note` : l'identifiant dans `drive.google.com/file/d/exemple-identifiant/view` (partager le PDF en « Tous les utilisateurs disposant du lien »).
   - 60 modules au plus ; titres de 120 caractères au plus.
2. Fabriquer le lien :
   ```sh
   node tools/make-invite.mjs ~/invitations/berger.json https://<compte>.github.io/vision2027/
   ```
   Le fichier est validé avec exactement les mêmes règles que l'appli ; en cas d'erreur, rien n'est produit. Le lien s'affiche sur la sortie standard.
3. Envoyer le lien au leader (WhatsApp). En l'ouvrant sur son téléphone, il voit « Bibliothèque de formation reçue de <prénom du mentor> » ; le fragment est aussitôt retiré de l'adresse. Un nouveau lien remplace la bibliothèque.

Les identifiants YouTube et Drive voyagent **dans le lien**, jamais dans le dépôt : ne pas committer les fichiers d'invitation réels.

### Lien court, mis à jour tout seul (recommandé pour WhatsApp)

```sh
node tools/make-invite.mjs ~/invitations/berger.json https://<compte>.github.io/vision2027/ --court site
```

- La bibliothèque est chiffrée (AES-GCM, clé de 128 bits) dans `site/b/<identifiant>.json` : c'est ce fichier qu'on publie (commit + push). Le dépôt ne contient que du texte chiffré.
- La clé n'existe que dans le lien (`…/vision2027/#b=<identifiant>.<clé>`, moins de 100 caractères) et dans `berger.cle.json`, écrit à côté du fichier source, **hors du dépôt** (`*.cle.json` est ignoré par Git ; l'outil refuse un fichier source placé dans le site).
- Ajouter ou corriger un module : modifier `berger.json`, relancer la même commande, publier. **Le lien ne change pas** : à l'ouverture suivante (avec Internet), l'appli du leader relit la bibliothèque, la remplace et garde ses notes sur les modules dont l'`id` n'a pas changé.
- Hors ligne, l'appli garde la dernière bibliothèque reçue. Une clé fausse ou un fichier retiré affichent un message clair, et rien n'est écrit.
- Couper l'accès : supprimer `site/b/<identifiant>.json` et publier. Les leaders gardent la version déjà reçue (rien n'est effacé chez eux).

## Sauvegarde (à expliquer aux leaders)

- Tout est sur le téléphone du leader. **Sauvegarde et partage → Sauvegarder mon dossier** crée un fichier `vision2027-sauvegarde-AAAA-MM-JJ.json` (partage via la feuille de partage du téléphone, ou téléchargement). Un rappel discret apparaît après 30 jours sans sauvegarde.
- **Restaurer** recharge ce fichier (sur le même téléphone ou un nouveau) après validation stricte et confirmation.
- Sur iPhone, **ajouter l'appli à l'écran d'accueil** : Safari peut effacer les données d'un site non ouvert pendant 7 jours, pas celles d'une appli installée. L'accueil l'explique.
- **Envoyer mon bilan du mois** prépare un message court pour le mentor (chiffres, avancement par axe, habitudes, bilan écrit) : jamais la fiche ni les notes personnelles des entretiens.
- **Exporter les indicateurs (CSV)** reprend l'onglet Export du classeur (bloc A : 12 mois ; bloc B : la ligne du leader) pour la vue consolidée du mentor.

## Tests

```sh
node --test tests/*.test.mjs        # calculs, invitation, sauvegarde, garde-fous (Node 22, aucune dépendance)
node tests/e2e/navigateur.mjs       # preuves dans Chromium et WebKit sans interface
node tests/e2e/lien-court.mjs       # lien court : réception, mise à jour, mauvaise clé, hors ligne (Chromium)
node tests/e2e/captures.mjs         # captures + audit (débordements, cibles tactiles, contrastes)
```

Outils de test navigateur : `tools/playwright.mjs` charge `playwright-core` 1.58.2 depuis `.deps/playwright-core/` (non versionné ; s'obtient par `npm pack playwright-core@1.58.2` puis extraction), accordé aux navigateurs déjà présents dans `~/.cache/ms-playwright` (chromium-1208, webkit-2248). Rien n'est téléchargé par les tests.

Contrôle croisé avec le classeur (facultatif, nécessite LibreOffice et le modèle dans `spec/`) :

```sh
node tools/fixtures.mjs
uv run --no-project --with openpyxl python tools/libreoffice/parite.py \
    spec/Modele_Suivi_Leader_Vision2027.xlsx tests/fixtures/demo.etat.json tests/fixtures/demo.libreoffice.json
node --test tests/parite-libreoffice.test.mjs
```

D'après le modèle Vision 2027 — Dossier de suivi d'un leader.