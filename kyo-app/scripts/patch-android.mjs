// Ajuste le projet Android généré : nom de l'app, couleur de la barre d'état, clavier.
import fs from 'node:fs';

const name = process.env.APP_NAME;
const brand = process.env.BRAND;
const res = 'android/app/src/main/res/values';

function edit(file, fn) {
  if (!fs.existsSync(file)) return;
  const a = fs.readFileSync(file, 'utf8');
  const b = fn(a);
  if (a !== b) fs.writeFileSync(file, b);
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, "\\'");

edit(`${res}/strings.xml`, (s) =>
  s.replace(/(<string name="app_name">)[^<]*(<\/string>)/, (_, a, b) => a + esc(name) + b)
   .replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/, (_, a, b) => a + esc(name) + b));

edit(`${res}/colors.xml`, (s) =>
  s.replace(/(<color name="colorPrimaryDark">)[^<]*(<\/color>)/, (_, a, b) => a + brand + b)
   .replace(/(<color name="colorPrimary">)[^<]*(<\/color>)/, (_, a, b) => a + brand + b));

edit('android/app/src/main/AndroidManifest.xml', (s) =>
  s.includes('windowSoftInputMode')
    ? s
    : s.replace('android:launchMode="singleTask"', 'android:launchMode="singleTask"\n            android:windowSoftInputMode="adjustResize"'));


// Micro : permission et visibilité du service de reconnaissance (si le plugin est installé)
if (fs.existsSync('node_modules/@capacitor-community/speech-recognition')) {
  edit('android/app/src/main/AndroidManifest.xml', (s) => {
    if (!s.includes('android.permission.RECORD_AUDIO'))
      s = s.replace('<application', '<uses-permission android:name="android.permission.RECORD_AUDIO" />\n    <application');
    if (!s.includes('android.speech.RecognitionService'))
      s = s.replace('<application', '<queries><intent><action android:name="android.speech.RecognitionService" /></intent></queries>\n    <application');
    return s;
  });
}

// Photo : permission caméra pour le sélecteur d'images
edit('android/app/src/main/AndroidManifest.xml', (s) =>
  s.includes('android.permission.CAMERA')
    ? s
    : s.replace('<application', '<uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />\n    <application'));

// Version (permet d'installer par-dessus l'ancienne)
const ver = process.env.APP_VERSION || '1.0';
const code = Math.max(1, Math.round(parseFloat(ver) * 100) || 1);
edit('android/app/build.gradle', (s) =>
  s.replace(/versionCode\s+\d+/, 'versionCode ' + code).replace(/versionName\s+"[^"]*"/, 'versionName "' + ver + '"'));

console.log('Projet Android ajusté.');
