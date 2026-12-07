#!/bin/sh
# Prépare dist/ pour Cloudflare Pages : site/ tel quel, plus les réglages propres à Cloudflare.
# Les fichiers de cloudflare/ restent hors de site/ : le service worker ne les met pas en cache et GitHub Pages ne les voit pas.
#   sh cloudflare/assembler.sh   (commande de build Cloudflare Pages ; dossier publié : dist)
set -eu
cd "$(dirname "$0")/.."
rm -rf dist
cp -R site dist
cp cloudflare/_headers cloudflare/_redirects cloudflare/404.html dist/
echo "dist/ prêt ($(find dist -type f | wc -l | tr -d ' ') fichiers)"
