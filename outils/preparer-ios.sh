#!/bin/sh
# Crée le projet iPhone (dossier ios/). Pour l'installer sur un iPhone, il faut un Mac avec Xcode.
set -e
cd "$(dirname "$0")/.."
rm -rf ios
npx cap add ios
A=ios/App/App/Assets.xcassets
cp ressources/icone-1024.png "$A/AppIcon.appiconset/AppIcon-512@2x.png"
echo "Projet iPhone prêt."
