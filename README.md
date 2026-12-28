# AFROGUIDE

**L'Afrique simplifie vos démarches.**

Base de plateforme web responsive et installable (PWA), en français, avec un shell Android natif. Le site constitue un guide indépendant, pas un service administratif officiel.

## Démarrer

Servir le dossier avec un serveur HTTP local pour activer le mode PWA et le cache hors connexion. Par exemple :

```sh
python3 -m http.server 8080
```

Ouvrir `http://localhost:8080`. L'installation PWA doit être testée sur HTTPS ou localhost. Les fichiers déjà visités sont mis en cache ; les polices Poppins et Inter ne sont utilisées que si elles sont installées sur l'appareil, avec des polices système de remplacement sinon. Incrémenter la version du cache dans `sw.js` lors d'une publication qui modifie les ressources mises en cache.

## Application Android

1. Installer un JDK et Android SDK compatibles avec Android Gradle Plugin 8.7.
2. À la racine du dépôt, exécuter `npm run android:sync`.
3. Ouvrir le dossier `android/` dans Android Studio, synchroniser Gradle et créer une build.
4. Ajouter le logo source avant de préparer les icônes de lancement ou les visuels de publication.

La configuration Android est un shell WebView minimal ; la publication Play Store nécessite encore une signature, une fiche de publication, des visuels et des tests sur appareils.

## Contenu administratif

Le registre `countries` de `app.js` sépare les cinq espaces nationaux (Côte d'Ivoire, Burkina Faso, Mali, Sénégal, Bénin). Les catégories sont centralisées et les cartes de démarches sont reliées au pays sélectionné. Les fiches sont explicitement présentées « en préparation » : aucun frais, délai, document requis ou lien institutionnel n'est inventé. Ajouter ces informations seulement après vérification par pays et inclure pour chaque fiche l'institution compétente, les pièces, les frais, le délai, l'URL officielle et la date de vérification.

L'interface s'appuie sur un dictionnaire de messages `translations` en français. Ajouter un dictionnaire par langue et un sélecteur lorsque des traductions sont disponibles.

## Identité visuelle et logo manquant

Le dépôt reçu était vide et ne contient pas le logo original. **Fichier source à ajouter : `public/branding/afroguide-logo-master.svg`** (ou le fichier maître vectoriel/PNG fourni par le propriétaire). Ne pas recréer le symbole ni dériver d'icône, favicon ou visuel de boutique avant réception de cette source. La page utilise actuellement le nom en texte, sans prétendre reproduire le logo.

Après ajout du fichier maître, produire les déclinaisons demandées (transparent, fond clair/sombre, monochrome, sans slogan), les icônes Android et favicon, ainsi que les visuels de présentation en conservant exactement les proportions et couleurs approuvées.

## Vérification rapide

```sh
npm run check
npm run android:sync
```

## Configuration Supabase

1. Créer un projet Supabase PostgreSQL.
2. Appliquer les migrations dans l'ordre avec `npx supabase db push`.
3. Remplacer les valeurs publiques dans `supabase-config.js` ou fournir les variables pendant le déploiement. Seules l'URL et l'clé `anon` sont autorisées côté navigateur.
4. Ne jamais placer `service_role`, ni aucune clé privée, dans `supabase-config.js`, Android ou GitHub.
5. Définir les URL de redirection d'authentification et activer la confirmation e-mail dans Supabase Dashboard.
6. Ajouter un premier compte, confirmer son e-mail, puis attribuer le rôle MASTER depuis SQL Editor selon `BACKUP_RESTORE.md`.

Les informations publiques restent accessibles sans compte. Les favoris, historique, rappels et notifications nécessitent une session. Les migrations comprennent RLS, rôles, permissions, procédures, actualités, recherche, signalements, publicités, logs et fonctions RPC protégées.
