#!/usr/bin/env bash
# Construit l'APK : bash build.sh
# Réglages possibles :  APP_NAME="Gumzo" ICON=1 bash build.sh
set -euo pipefail
cd "$(dirname "$0")"

# ===== Réglages =====================================================
APP_NAME="${APP_NAME:-kyo.ia}"
APP_ID="${APP_ID:-com.kyo.ia}"   # identifiant unique (change-le pour publier)
ICON="${ICON:-16}"                     # 1 Gumzo, 2 Robo, 3 Uliza, 4 Rafiki, 5 Mwanga, 6 Kairo, 7 K lumineux, 8 K orbital, 9 K orbital sans étincelle, 10-15 voir icones, 16 Lotus or (par défaut)
APP_VERSION="${APP_VERSION:-6.0}"     # version affichée (et code de mise à jour Android)
AUTHOR="${AUTHOR:-$(cat author.txt 2>/dev/null || true)}"     # votre nom, affiché dans « À propos »
RELAY_URL="${RELAY_URL:-$(cat relay.txt 2>/dev/null || true)}" # adresse du serveur relais (voir RELAIS.md)
# =====================================================================

SUDO=""; [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1 && SUDO="sudo"
step() { printf '\n\033[1;36m== %s\033[0m\n' "$*"; }

step "1/7  Vérification de Node"
command -v node >/dev/null || { echo "Node.js est requis (version 18 ou plus)."; exit 1; }
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 18 ] || { echo "Node 18 ou plus est requis."; exit 1; }
node test/engine.test.js

step "2/7  Java 17"
java_major() { java -version 2>&1 | sed -n '1s/.*version "\([0-9]*\).*/\1/p'; }
if ! command -v java >/dev/null 2>&1 || [ "$(java_major)" != "17" ]; then
  JH="$(ls -d /usr/lib/jvm/*17* 2>/dev/null | head -n1 || true)"
  if [ -z "$JH" ]; then
    $SUDO apt-get update -y
    $SUDO apt-get install -y openjdk-17-jdk-headless unzip
    JH="$(ls -d /usr/lib/jvm/*17* | head -n1)"
  fi
  export JAVA_HOME="$JH"
  export PATH="$JAVA_HOME/bin:$PATH"
fi
java -version 2>&1 | head -n1

step "3/7  Android SDK"
export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/android-sdk}}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
if [ ! -d "$ANDROID_HOME/platforms/android-34" ]; then
  command -v unzip >/dev/null || $SUDO apt-get install -y unzip
  mkdir -p "$ANDROID_HOME/cmdline-tools"
  if [ ! -x "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" ]; then
    curl -fsSL -o /tmp/cmdtools.zip "https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
    rm -rf /tmp/cmdtools && unzip -q /tmp/cmdtools.zip -d /tmp/cmdtools
    rm -rf "$ANDROID_HOME/cmdline-tools/latest"
    mv /tmp/cmdtools/cmdline-tools "$ANDROID_HOME/cmdline-tools/latest"
  fi
  SDKM="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
  yes | "$SDKM" --licenses >/dev/null 2>&1 || true
  "$SDKM" "platform-tools" "platforms;android-34" "build-tools;34.0.0"
fi
echo "SDK : $ANDROID_HOME"

step "4/7  Dépendances et icônes"
export APP_NAME APP_ID APP_VERSION AUTHOR RELAY_URL
if [ -n "$RELAY_URL" ]; then echo "Serveur relais : $RELAY_URL"; else echo "Pas de serveur relais : chaque utilisateur devra mettre sa clé (voir RELAIS.md)."; fi
BRAND="$(node scripts/brand.mjs "$ICON")"; export BRAND
node -e '
const fs = require("fs");
const { APP_NAME: name, APP_ID: id, BRAND: brand, APP_VERSION: version, AUTHOR: author, RELAY_URL: relay } = process.env;
fs.writeFileSync("capacitor.config.json", JSON.stringify({
  appId: id, appName: name, webDir: "www", backgroundColor: "#0c0c16",
  android: { allowMixedContent: false }
}, null, 2));
fs.writeFileSync("www/config.js", "window.APP = " + JSON.stringify({ name, brand, version, author: author || "", relay: (relay || "").trim() }) + ";\n");
'
npm install --no-audit --no-fund
npx cap telemetry off >/dev/null 2>&1 || true
# Micro (reconnaissance vocale) : facultatif, le build continue sans si le plugin échoue
npm install --no-audit --no-fund @capacitor-community/speech-recognition@^6.0.0 \
  || echo "Plugin voix indisponible : l'app sera construite sans micro."
node scripts/make-icons.mjs "$ICON"

step "5/7  Projet Android"
# Même signature à chaque compilation (sinon Android refuse d'installer par-dessus)
mkdir -p "$HOME/.android" keystore
if [ -f keystore/debug.keystore ]; then cp keystore/debug.keystore "$HOME/.android/debug.keystore"; fi
[ -d android ] || npx cap add android
npx capacitor-assets generate --android
node scripts/patch-android.mjs
npx cap sync android
echo "sdk.dir=$ANDROID_HOME" > android/local.properties

step "6/7  Compilation (la première fois : 5 à 10 minutes)"
( cd android && chmod +x gradlew && ./gradlew assembleDebug --console=plain )

step "7/7  APK"
if [ ! -f keystore/debug.keystore ] && [ -f "$HOME/.android/debug.keystore" ]; then
  cp "$HOME/.android/debug.keystore" keystore/debug.keystore
  echo "Signature enregistrée dans keystore/ : gardez ce dossier (git add keystore) pour les prochaines versions."
fi
mkdir -p dist
OUT="dist/${APP_NAME// /-}.apk"
cp android/app/build/outputs/apk/debug/app-debug.apk "$OUT"
printf '\n\033[1;32mTerminé : %s (%s)\033[0m\n' "$OUT" "$(du -h "$OUT" | cut -f1)"
echo "Codespaces : clic droit sur le fichier dans l'explorateur > Download."
