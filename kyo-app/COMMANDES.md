# kyo.ia : construire l'APK avec Codespaces

## 1. Ouvrir Codespaces
1. Allez sur https://github.com et connectez-vous (compte gratuit).
2. Ouvrez https://github.com/codespaces puis **New codespace**.
3. Choisissez le modèle **Blank** (ou n'importe quel dépôt), machine **2-core**, puis **Create codespace**.
4. Attendez 1 à 2 minutes : l'éditeur VS Code s'ouvre dans le navigateur.

## 2. Envoyer le projet
- Dans l'explorateur (colonne de gauche), clic droit dans la zone vide > **Upload...** > choisissez `kyo-app.zip`.
- Sur téléphone : appui long sur la zone vide, ou menu « ... » de l'explorateur > Upload.

## 3. Ouvrir le terminal
Menu ☰ > Terminal > **New Terminal** (ou Ctrl + `).

## 4. Les commandes (dans l'ordre)
```bash
unzip kyo-app.zip
cd kyo-app
bash build.sh
```
Compter 5 à 10 minutes la première fois. À la fin : `Terminé : dist/kyo.ia.apk`.

## 5. Récupérer l'APK
Dans l'explorateur : dossier `dist` > clic droit sur `kyo.ia.apk` > **Download**.
Envoyez-le sur votre téléphone (WhatsApp, Drive, câble) et ouvrez-le.
Android demande d'autoriser « sources inconnues » : acceptez. Si Play Protect avertit, choisissez « Installer quand même ».

## Changer le nom ou l'icône
```bash
APP_NAME="kyo.ia" APP_ID="com.kyo.ia" ICON=8 bash build.sh
```
Icônes : 1 Gumzo, 2 Robo, 3 Uliza, 4 Rafiki, 5 Mwanga, 6 bulle K, 7 K lumineux, 8 K orbital (par défaut).

## Si ça échoue
```bash
# Recommencer proprement
rm -rf android node_modules dist && bash build.sh

# Vérifier les outils
node -v        # doit être 18 ou plus
java -version  # doit afficher 17 (le script l'installe)

# Relancer les tests du bot
node test/engine.test.js
```
Plus d'espace disque : `rm -rf ~/.gradle/caches/build-cache-1` puis relancer.
Si une erreur rouge apparaît, copiez les 20 dernières lignes du terminal et envoyez-les.

## Autre méthode sans terminal (GitHub Actions)
1. Créez un dépôt GitHub, envoyez-y tout le contenu du dossier `kyo-app` (y compris `.github`).
2. Onglet **Actions** > « Construire l'APK » > **Run workflow**.
3. Quand c'est vert, ouvrez l'exécution et téléchargez l'artefact **apk**.

## Mettre à jour l'app (version avec IA)
Importez `kyo-app-v2.zip` dans le dossier du Codespace (celui qui contient `kyo-app`), puis :
```bash
cd /workspaces/Kyo-.ia
unzip -o kyo-app-v2.zip
cd kyo-app
bash build.sh
```
Le 2e build est plus rapide (2 à 4 minutes). Installez le nouvel APK par-dessus l'ancien.

## Activer l'IA dans l'app
1. Touchez l'icône étincelle en haut de l'app.
2. Choisissez Google Gemini (gratuit) et collez votre clé (aistudio.google.com/apikey).
3. **Enregistrer et tester**. Quand c'est écrit « Connecté », posez vos questions.

## Version 3 : discussions, styles, voix, réponses fluides
```bash
cd /workspaces/Kyo-.ia
unzip -o kyo-app-v3.zip
cd kyo-app
bash build.sh
```
- Menu ☰ : plusieurs discussions et 5 styles (Assistant, Professeur, Traducteur, Coach, Développeur).
- ✦ : clé API, mémoire (« ce que kyo.ia doit savoir sur vous ») et lecture à voix haute.
- Micro : la première fois, autorisez-le quand Android le demande.
- Si la ligne « Plugin voix indisponible » apparaît pendant le build, l'app est construite sans micro : le reste fonctionne.

## Version 4 : nouveau design
Même procédure avec `kyo-app-v4.zip` :
```bash
cd /workspaces/Kyo-.ia
unzip -o kyo-app-v4.zip
cd kyo-app
bash build.sh
```

## Version 5 : photo, recherche, alerte sans internet, couleurs
```bash
cd /workspaces/Kyo-.ia
unzip -o kyo-app-v5.zip
cd kyo-app
bash build.sh
```

## Version 6 : version complète
Voir aussi RELAIS.md pour partager l'app sans clé.
```bash
cd /workspaces/Kyo.ia.v5
unzip -o kyo-app-v6.zip
cd kyo-app
echo "https://kyo-relay.VOTRE-NOM.workers.dev" > relay.txt   # une seule fois
bash build.sh
```
Pour garder la même signature (installer les mises à jour par-dessus) :
```bash
git add -A && git commit -m "kyo.ia v6" && git push
```
