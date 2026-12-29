# Liste de contrôle de livraison

## Configuration propriétaire requise

- [ ] Ajouter le logo officiel maître dans `assets/branding/afroguide-logo-master.svg`.
- [ ] Créer un projet Supabase et exécuter toutes les migrations, y compris les migrations datées les plus récentes.
- [ ] Configurer l'URL et la clé publique Supabase en GitHub repository variables.
- [ ] Déployer et vérifier les politiques RLS/authentification dans un projet de préproduction.
- [ ] Attribuer le premier MASTER depuis une procédure privée documentée.
- [ ] Fournir les coordonnées d'assistance et compléter la politique de confidentialité.
- [ ] Activer GitHub Pages avec la source GitHub Actions; confirmer que le plan GitHub autorise Pages pour ce dépôt privé, ou rendre explicitement le dépôt public si le propriétaire l'approuve.
- [ ] Définir `AFROGUIDE_PUBLIC_URL` pour un domaine personnalisé et configurer le DNS/HTTPS, si souhaité.
- [ ] Vérifier les sources, contenus, délais et tarifs de chaque fiche avant publication.
- [ ] Configurer Firebase, les secrets push, les secrets de signature et le compte Play Console si la publication est souhaitée.

## Vérifications d'équipe

- [ ] `npm ci`, `npm run check`, `npm test`, `npm run build`.
- [ ] Ouvrir l'URL HTTPS de préproduction depuis Chrome Android et bureau.
- [ ] Contrôler pages sociales/canonical, sitemap, 404, installation PWA et retour hors ligne après première visite.
- [ ] Appliquer les migrations sur une base de préproduction vierge et vérifier les rôles/accès anonymes et authentifiés.
- [ ] Tester l'application Android native sur un appareil, les liens, l'état réseau, le bouton retour et l'absence de fuite de données.
- [ ] Tester sauvegarde et restauration avant import de données réelles.
- [ ] Examiner la fiche et les APK/AAB dans Play Console; publier seulement après validation Google.
