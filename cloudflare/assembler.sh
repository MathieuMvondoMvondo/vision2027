#!/bin/sh
# Prépare dist/ pour Cloudflare Pages à partir du COMMIT courant, jamais du dossier de travail.
#   sh cloudflare/assembler.sh
# 1. Refuse si le dépôt a des changements non commités ou des fichiers non suivis (hors .gitignore) :
#    un fichier local absent de Git ne doit jamais partir en ligne.
# 2. Rejoue les tests, dont le test de confidentialité du dépôt : rien n'est assemblé s'ils échouent.
# 3. Extrait site/ et cloudflare/ du commit (git archive) ; ajoute _headers, _redirects et 404.html à la racine.
# 4. Écrit l'inventaire dist.sha256 À CÔTÉ de dist/ (dedans, il serait publié).
# dist/ est effacé AVANT tout contrôle : après un refus ou un test rouge, il n'existe plus rien à envoyer.
# Les fichiers de cloudflare/ restent hors de site/ : le service worker ne les met pas en cache et GitHub Pages ne les voit pas.
set -eu
cd "$(dirname "$0")/.."
rm -rf dist dist.sha256
git rev-parse --git-dir >/dev/null 2>&1 || { echo "assembler.sh : à lancer dans un clone Git (le contenu publié vient du commit)." >&2; exit 2; }
sale=$(git status --porcelain --untracked-files=all)
if [ -n "$sale" ]; then
  echo "assembler.sh : changements non commités ou fichiers non suivis, rien n'est assemblé :" >&2
  echo "$sale" >&2
  exit 3
fi
node --test tests/*.test.mjs
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git archive HEAD site cloudflare | tar -x -C "$tmp"
mv "$tmp/site" dist
cp "$tmp/cloudflare/_headers" "$tmp/cloudflare/_redirects" "$tmp/cloudflare/404.html" dist/
(cd dist && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum) > dist.sha256
echo "dist/ prêt : commit $(git rev-parse --short HEAD), $(wc -l < dist.sha256 | tr -d ' ') fichiers (inventaire : dist.sha256)"