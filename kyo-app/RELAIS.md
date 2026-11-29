# Serveur relais kyo.ia (gratuit, 10 minutes)

Le relais permet de partager kyo.ia : les gens installent l'APK et ça marche,
sans créer de clé. Votre clé Gemini reste cachée sur le serveur, jamais dans l'APK.

## 1. Créer le serveur (depuis le téléphone ou un ordinateur)
1. Allez sur https://dash.cloudflare.com et créez un compte gratuit (e-mail + mot de passe).
2. Menu > **Compute (Workers)** > **Workers & Pages** > **Create** > **Create Worker**
   (ou « Start with Hello World »).
3. Nom : `kyo-relay` > **Deploy**.
4. **Edit code** : effacez tout le code affiché, collez le contenu du fichier `relay/worker.js`
   (dans Codespaces : ouvrez-le, Ctrl+A puis Ctrl+C), puis **Deploy**.

## 2. Ajouter votre clé Gemini (en secret)
1. Dans le Worker : **Settings** > **Variables and Secrets** > **Add**.
2. Type : **Secret**. Nom : `GEMINI_KEY`. Valeur : votre clé Gemini > **Deploy**.
3. Facultatif : variable `LIMIT` = nombre de questions par minute et par téléphone (15 par défaut).

## 3. Vérifier
Ouvrez l'adresse du Worker dans le navigateur, du type
`https://kyo-relay.VOTRE-NOM.workers.dev`. Vous devez voir : `"ready":true`.
(`"ready":false` = le secret GEMINI_KEY manque.)

## 4. Construire l'APK avec le relais
Dans le terminal de Codespaces, dans le dossier `kyo-app` :
```bash
echo "https://kyo-relay.VOTRE-NOM.workers.dev" > relay.txt
echo "Votre nom" > author.txt
bash build.sh
```
L'adresse est gardée dans `relay.txt` pour les prochaines compilations.

## Bon à savoir
- Tous les utilisateurs partagent la limite gratuite de votre clé Google. Si beaucoup de gens
  utilisent l'app, passez à une clé payante (Google AI Studio > Billing).
- Le Worker gratuit de Cloudflare accepte 100 000 requêtes par jour.
- Si l'app affiche « serveur mal configuré », vérifiez le secret GEMINI_KEY.
- Un utilisateur peut toujours mettre sa propre clé dans ☰ > Réglages.
