# AFROGUIDE

**L'Afrique simplifie vos démarches.**

AFROGUIDE est un guide indépendant, gratuit à consulter sans compte, pour comprendre et préparer des démarches administratives en Afrique de l'Ouest. Ce n'est pas un service administratif officiel.

## Technologies et état de livraison

- Frontend : HTML5, CSS3, JavaScript moderne, PWA.
- Services serveur : Supabase Auth et PostgreSQL avec migrations SQL et RLS.
- Android : Capacitor 9 avec projets natifs et plugins App, Browser, Network, Push Notifications, Splash Screen et Status Bar.
- Publication web : GitHub Actions et GitHub Pages (fichiers statiques publics uniquement).
- Intégration continue : vérification syntaxique, tests Node et génération de build web.

Les services Supabase, Pages, notifications push et les signatures Play demandent les configurations du propriétaire ci-dessous. Le fichier du logo officiel n'a pas été fourni : aucun dérivé de marque ne peut donc être publié et les ressources générées par le gabarit Capacitor ne sont pas un logo AFROGUIDE approuvé.

## Démarrer

Servir le dossier avec un serveur HTTP local pour activer le mode PWA et le cache hors connexion. Par exemple :

```sh
python3 -m http.server 8080
```

Ouvrir `http://localhost:8080`. L'installation PWA doit être testée sur HTTPS ou localhost. Les fichiers déjà visités sont mis en cache ; les polices Poppins et Inter ne sont utilisées que si elles sont installées sur l'appareil, avec des polices système de remplacement sinon. Incrémenter la version du cache dans `sw.js` lors d'une publication qui modifie les ressources mises en cache.

## Installation locale et vérifications

```sh
npm ci
npm run check
npm test
npm run build
```

Le build prêt à héberger se trouve dans `dist/`. Il contient uniquement le frontend, l'administration web et les pages publiques ; les migrations SQL, fichiers d'environnement et sources natives ne sont pas publiés.

Pour prévisualiser le build, utilisez un serveur HTTP local et ouvrez `http://localhost:8080`. L'installabilité PWA exige HTTPS ou localhost. En mode hors connexion, seules les ressources déjà récupérées peuvent être servies par le cache.

## Application Android — Capacitor

1. Installer JDK 21, Android SDK/Build Tools compatibles avec le projet Capacitor généré et accepter les licences Android.
2. À la racine du dépôt, exécuter `npm ci && npm run android:sync`.
3. Ouvrir `android/` dans Android Studio, synchroniser Gradle, puis exécuter sur un appareil ou émulateur.
4. Pour une compilation locale, utiliser `cd android && ./gradlew assembleDebug`.
5. Pour les contrôles natifs de liens externes, retour Android, réseau et push, configurer Firebase et tester sur appareil; le navigateur seul ne prouve pas ces fonctions.

L'identifiant configuré est `com.afroguide.app`; vérifier sa disponibilité dans le compte Play du propriétaire avant adoption. L'icône et le splash générés par l'échafaudage sont temporaires et doivent être remplacés à partir du logo maître officiel fourni.

## Publication GitHub Pages

1. Dans GitHub → Settings → Pages, choisir **GitHub Actions** comme source. Le dépôt actuel est privé : vérifier que le plan GitHub permet Pages pour un dépôt privé; sinon, ne le rendre public qu'après décision explicite du propriétaire.
2. Dans Settings → Secrets and variables → Actions → Variables, configurer `AFROGUIDE_SUPABASE_URL` et `AFROGUIDE_SUPABASE_ANON_KEY`. Ces deux valeurs sont publiques côté navigateur; ne pas créer de variable avec une clé secrète.
3. Facultatif : définir `AFROGUIDE_PUBLIC_URL` pour le domaine complet (ex. `https://guides.exemple.tld`) et `AFROGUIDE_CUSTOM_DOMAIN` pour le seul nom de domaine; configurer également le domaine et DNS dans Pages. Ne pas utiliser un domaine d'exemple en production.
4. Fusionner sur `main`. Le workflow `.github/workflows/pages.yml` exécute `npm ci`, contrôles et tests, construit `dist/`, vérifie les sorties et publie le frontend. Les pull requests valident le build mais ne déploient pas.

Les clés privées, migrations, données utilisateur et opérations serveur ne sont jamais mises dans l'artefact Pages. La clé `anon` est publique et n'est sûre qu'avec des politiques RLS correctement appliquées.

## Android CI et Google Play

Le workflow `.github/workflows/android.yml` prépare les ressources via Capacitor et téléverse un APK debug de test. L'AAB release signé est conditionné par les secrets de signature. Firebase push est facultatif et nécessite son secret. Lire [`docs/PLAY_STORE.md`](docs/PLAY_STORE.md) et [`docs/RELEASE_CHECKLIST.md`](docs/RELEASE_CHECKLIST.md) avant publication; le projet n'est pas publié sur Google Play.

## Contenu administratif

Le registre `countries` de `app.js` sépare les cinq espaces nationaux (Côte d'Ivoire, Burkina Faso, Mali, Sénégal, Bénin). Les catégories sont centralisées et les cartes de démarches sont reliées au pays sélectionné. Les fiches sont explicitement présentées « en préparation » : aucun frais, délai, document requis ou lien institutionnel n'est inventé. Ajouter ces informations seulement après vérification par pays et inclure pour chaque fiche l'institution compétente, les pièces, les frais, le délai, l'URL officielle et la date de vérification.

L'interface s'appuie sur un dictionnaire de messages `translations` en français. Ajouter un dictionnaire par langue et un sélecteur lorsque des traductions sont disponibles.

## Identité visuelle et logo manquant

Le dépôt reçu était vide et ne contient pas le logo original. **Fichier source à ajouter : `assets/branding/afroguide-logo-master.svg`** (ou le fichier maître vectoriel/PNG fourni par le propriétaire). Ne pas recréer le symbole ni dériver d'icône, favicon ou visuel de boutique avant réception de cette source. La page utilise actuellement le nom en texte, sans prétendre reproduire le logo.

Après ajout du fichier maître, produire les déclinaisons demandées (transparent, fond clair/sombre, monochrome, sans slogan), les icônes Android et favicon, ainsi que les visuels de présentation en conservant exactement les proportions et couleurs approuvées.

## Vérification rapide

```sh
npm run check
npm test
npm run build
npm run android:sync
```

## Configuration Supabase

1. Créer un projet Supabase PostgreSQL.
2. Appliquer les migrations dans l'ordre avec `npx supabase db push`.
3. Fournir l'URL et la clé `anon` publique via les variables GitHub Pages ou `supabase-config.js` en développement. La génération du build produit une configuration frontend publique.
4. Ne jamais placer `service_role`, ni aucune clé privée, dans `supabase-config.js`, Android ou GitHub.
5. Définir les URL de redirection d'authentification et activer la confirmation e-mail dans Supabase Dashboard.
6. Ajouter un premier compte, confirmer son e-mail, puis attribuer le rôle MASTER depuis SQL Editor selon `BACKUP_RESTORE.md`.
7. Déployer l'Edge Function de suppression avec `npx supabase functions deploy delete-account --project-ref <ref>`. Définir `AFROGUIDE_ALLOWED_ORIGINS` dans les secrets Edge Function avec les origines exactes du site et de l'application native, séparées par des virgules (par défaut `https://mariamebizi6-cmyk.github.io,https://localhost`). Configurer le secret serveur `SUPABASE_SERVICE_ROLE_KEY` dans Supabase, jamais dans GitHub Pages ou l'application. Le service role n'est lu que par cette fonction serveur.

Les informations publiques restent accessibles sans compte. Les favoris, historique, rappels et notifications nécessitent une session. Les migrations comprennent RLS, rôles, permissions, procédures, actualités, recherche, signalements, publicités, logs et fonctions RPC protégées.

## Configuration et guides

- `supabase/migrations/` : migrations SQL ordonnées; appliquer avec `npx supabase link --project-ref <ref>` puis `npx supabase db push`.
- `capacitor.config.json` : nom, identifiant, webDir et options Android.
- `scripts/build.mjs` : build statique et bundle des plugins Capacitor.
- `scripts/sync-android.mjs` : build et synchronisation native Capacitor.
- `tests/` : tests de contrat structurels; ils ne remplacent pas une validation des migrations sur Supabase.
- `docs/TERMUX.md` : développement et déclenchement CI depuis un téléphone Android.
- `docs/PLAY_STORE.md` : compte développeur, configuration, signature et texte provisoire.
- `docs/RELEASE_CHECKLIST.md` : étapes de configuration propriétaire avant lancement.
- `BACKUP_RESTORE.md` : sauvegardes et récupération PostgreSQL.

Toutes les procédures doivent citer les sources officielles et passer par une vérification avant publication. Les informations inconnues restent « Information à vérifier ». Le logo source attendu est `assets/branding/afroguide-logo-master.svg`.
