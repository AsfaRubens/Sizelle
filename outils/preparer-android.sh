#!/bin/sh
# Crée le projet Android (dossier android/) avec l'icône, les couleurs et la version de Sizelle.
set -e
cd "$(dirname "$0")/.."
rm -rf android
npx cap add android
R=android/app/src/main/res
rm -f "$R"/mipmap-*dpi/ic_launcher*.png
rm -rf "$R"/drawable-land-* "$R"/drawable-port-* "$R"/drawable/splash.png
cp ressources/android/ic_launcher.png ressources/android/ic_launcher_foreground.png "$R/mipmap-xxxhdpi/"
cp ressources/android/ic_launcher.png "$R/mipmap-xxxhdpi/ic_launcher_round.png"
cat > "$R/values/ic_launcher_background.xml" <<X
<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ic_launcher_background">#FFD42E</color></resources>
X
cat > "$R/drawable/splash.xml" <<X
<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="#FFD42E"/></shape>
X
cp ressources/android/test.keystore android/app/test.keystore
node - <<'J'
const fs = require('fs'), f = 'android/app/build.gradle', n = process.env.NUMERO || '1';
let s = fs.readFileSync(f, 'utf8');
const change = (a, b) => { if (!s.includes(a)) throw new Error('Introuvable dans build.gradle : ' + a); s = s.replace(a, b); };
change('versionCode 1\n', `versionCode ${n}\n`);
change('versionName "1.0"', `versionName "1.0.${n}"`);
// La version de test a sa propre identité et une signature fixe, pour que les mises à jour s'installent par-dessus.
change('    buildTypes {\n', `    signingConfigs {
        test {
            storeFile file('test.keystore')
            storePassword 'sizelle-test'
            keyAlias 'sizelle'
            keyPassword 'sizelle-test'
        }
    }
    buildTypes {
        debug {
            applicationIdSuffix ".test"
            signingConfig signingConfigs.test
        }
`);
fs.writeFileSync(f, s);
J
echo "Projet Android prêt."
