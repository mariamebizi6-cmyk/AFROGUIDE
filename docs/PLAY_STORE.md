# Préparer une publication Google Play

AFROGUIDE n'est pas publié. Google doit accepter la fiche et le binaire avant toute affirmation de disponibilité.

## Compte développeur

1. Créer un compte développeur Google Play Console au nom du propriétaire responsable.
2. Terminer l'identification du développeur, la vérification d'adresse, téléphone et, si demandé, de l'organisation.
3. Accepter les conditions et payer les frais d'inscription affichés par Google au moment de la création du compte.
4. Pour un compte personnel récent, suivre les exigences de test fermé et les délais indiqués dans la console. Les conditions évoluent : vérifier le centre d'aide Play avant de déposer.

## Avant la première soumission

- Confirmer que `com.afroguide.app` est disponible pour ce compte Play; l'identifiant ne peut ensuite pas être renommé.
- Ajouter le logo maître fourni par le propriétaire dans `assets/branding/afroguide-logo-master.svg`, puis produire l'icône adaptative, le splash et les visuels de boutique à partir de cette source approuvée. Le projet généré contient des ressources de scaffold Capacitor : elles ne constituent pas le logo approuvé et ne doivent pas être utilisées pour la publication.
- Fournir le nom légal du responsable, l'adresse d'assistance, la politique de confidentialité finale, la classification du contenu, la déclaration de sécurité des données, les publics cibles et les justificatifs demandés par Play.
- Créer Firebase Android, télécharger le `google-services.json` propre à l'application et le configurer comme secret GitHub `ANDROID_GOOGLE_SERVICES_JSON_BASE64` (encodage base64 du fichier).
- Vérifier les exigences du moment concernant API Android cible, formats AAB, contenu, publicité, collecte de données et tests. Ne pas traiter les valeurs de cette documentation comme un avis juridique ou comme une dispense des règles Google.

## Signer et obtenir un AAB

Créer une clé d'envoi et la sauvegarder dans un gestionnaire de mots de passe et une sauvegarde chiffrée hors dépôt. Puis définir dans GitHub Settings → Secrets and variables → Actions :

- `ANDROID_KEYSTORE_BASE64` : fichier JKS encodé en base64.
- `ANDROID_KEYSTORE_PASSWORD`.
- `ANDROID_KEY_ALIAS`.
- `ANDROID_KEY_PASSWORD`.
- `AFROGUIDE_RELEASE_BRANDING_READY=true` comme GitHub Actions variable uniquement après remplacement effectif de toutes les ressources de marque du scaffold.
- `ANDROID_GOOGLE_SERVICES_JSON_BASE64` : fichier Android `google-services.json` encodé en base64, si les notifications push sont utilisées.

Lancer manuellement `Android builds` depuis l'onglet Actions. L'action joint un APK debug pour appareils de test. Elle joint `afroguide-play-release-aab` seulement lorsque les quatre secrets de signature sont présents. Vérifier la signature et installer la build sur des appareils de test avant dépôt.

Ne jamais committer le keystore, le fichier Firebase, les mots de passe ou l'AAB de production. Activer Play App Signing et conserver la clé d'envoi. Le compte propriétaire doit examiner les artefacts et téléverser le AAB dans Play Console; aucun workflow ne publie automatiquement sur le Store.

## Texte de fiche provisoire

**Titre :** AFROGUIDE — démarches claires  
**Description courte :** Comprenez et préparez vos démarches administratives en Afrique de l'Ouest.  
**Description longue :** AFROGUIDE est un guide indépendant pour s'orienter dans les démarches administratives. Explorez les pays, recherchez les procédures et consultez les références officielles lorsqu'elles sont disponibles. La consultation des informations essentielles est gratuite. AFROGUIDE n'est pas un service public et les informations doivent être vérifiées auprès de l'administration compétente. Les fiches sans références confirmées sont indiquées comme informations à vérifier.

Le propriétaire doit remplacer cette proposition si elle ne correspond pas exactement aux fonctions réellement actives au moment de la soumission.
