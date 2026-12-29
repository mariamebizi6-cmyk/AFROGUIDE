# Développer AFROGUIDE depuis Termux

Cette procédure ne nécessite pas Android Studio pour modifier le site, lancer les vérifications ou déclencher la compilation Android hébergée sur GitHub Actions.

## Préparer Termux

Installer Termux depuis une source maintenue par le projet Termux, puis :

```sh
pkg update && pkg upgrade
pkg install git nodejs-lts python
git clone https://github.com/mariamebizi6-cmyk/AFROGUIDE.git
cd AFROGUIDE
npm ci
```

Le dépôt peut être privé : l'accès Git nécessite alors une authentification GitHub autorisée (par exemple GitHub CLI ou clé SSH). Ne collez jamais de jeton dans un fichier versionné ou une commande enregistrée dans l'historique shell.

## Tester et prévisualiser

```sh
npm run check
npm test
npm run build
python -m http.server --directory dist 8080
```

Ouvrir l'URL localhost affichée dans Chrome Android. Le mode installable exige HTTPS ou localhost. Une connexion Supabase n'est disponible qu'après configuration des variables publiques correspondantes.

## Modifier et publier

```sh
git switch -c feature/ma-modification
# modifier les fichiers avec l'éditeur de votre choix
npm run check && npm test && npm run build
git add .
git commit -m "Describe the change"
git push -u origin feature/ma-modification
```

Ouvrez une pull request sur GitHub depuis le navigateur ou `gh`, puis fusionnez-la après vérification des workflows.

## Compiler l'application Android

L'action GitHub `Android builds` construit automatiquement un APK debug après une mise à jour Android/frontend. Depuis l'onglet Actions, téléchargez l'artefact `afroguide-android-debug` et installez-le pour les essais (autorisez les installations de cette source Android si nécessaire).

Un AAB Play Store signé n'est généré que lorsque le propriétaire configure les secrets du keystore décrits dans [Publication Play Store](PLAY_STORE.md). Termux seul ne fournit pas automatiquement le SDK Android ni une clé de signature sûre.

## Valeurs de configuration

Utilisez GitHub repository variables pour `AFROGUIDE_SUPABASE_URL`, `AFROGUIDE_SUPABASE_ANON_KEY` (clé publique). N'ajoutez jamais de clé `service_role`, keystore, mot de passe, ou JSON Firebase privé au dépôt.
