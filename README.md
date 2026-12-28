# Sizelle, ma vraie taille

La bonne taille de vêtement, de dessous et de chaussures, marque par marque, pour toute la famille. Version de test, en français.

## Essayer

- **Android** : ouvrez l'onglet [Releases](../../releases/latest) et téléchargez `sizelle.apk`.
- **iPhone** : ouvrez le site dans Safari, touchez Partager, puis « Sur l'écran d'accueil ». L'adresse est https://asfarubens.github.io/Sizelle/

## Donner son avis

Dans l'appli, « Réglages », puis « Donner votre avis sur Sizelle », ou dans l'onglet [Issues](../../issues). Ces messages sont publics : n'y mettez pas d'informations personnelles.

## Mise en route du dépôt

1. Créez un dépôt **public** sur GitHub, avec `main` comme branche principale.
2. Dans **Settings > Pages**, choisissez **GitHub Actions** comme source.
3. Déposez-y tous les fichiers, y compris le dossier `.github`.
4. L'onglet **Actions** montre la fabrication. Si « Version web et iPhone » a échoué avant l'étape 2, relancez-la.

## Modifier

- `www/appli.js` et `www/style.css` : les écrans.
- `www/moteur.js` : le calcul des tailles.
- `www/avatar.js` : le personnage 3D (avec three.js, licence MIT, voir `ressources/LICENCE-three.txt`).
- `npm ci`, puis `npm run android` ou `npm run ios` : crée le projet pour Android Studio ou Xcode.

## Ajouter une marque

1. Ajoutez ses lignes dans `donnees/grilles.csv` (ou `donnees/dessous.csv` pour la lingerie, `donnees/collants.csv` pour les collants), avec la source et la date.
   Pour l'écran « Chercher », ajoutez aussi l'adresse de son site dans `donnees/sites.csv`.
2. Déposez le fichier sur GitHub : la liste `tailles.json` est refaite et mise en ligne toute seule. `node outils/tailles.mjs` fait la même chose sur un ordinateur, et signale les lignes mal remplies.
3. Les applications déjà installées reçoivent la nouvelle liste à leur prochaine ouverture avec du réseau. Hors connexion, elles gardent la dernière liste reçue.

Un nouveau type de mesure (des gants, par exemple) demande une nouvelle version de l'appli.

## Avant les magasins d'applications

- `ressources/android/test.keystore` ne sert qu'aux versions de test : elle est publique. Pour le Play Store, créez une clé privée et ne la déposez jamais ici.
- La version de test s'appelle `fr.sizelle.app.test` : elle ne remplacera pas celle du Play Store.
- L'App Store demande un compte développeur Apple et un Mac avec Xcode.

## Données

Les tailles viennent de guides publiés par les marques ou des revendeurs, relevés en décembre 2026. Chaque marque affiche sa source dans l'appli. Projet indépendant, sans lien avec les marques citées. La police Jost est sous licence SIL Open Font License (voir `ressources/LICENCE-Jost.txt`).
