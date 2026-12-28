# Sauvegarde et restauration PostgreSQL/Supabase

## Sauvegardes

- Dans Supabase Dashboard, activer les sauvegardes automatiques adaptées à l'offre.
- Avant toute migration, créer une sauvegarde/PITR disponible via Supabase.
- Conserver séparément les migrations versionnées de `supabase/migrations/`.
- Tester les sauvegardes sur un projet Supabase distinct.

## Publication des migrations

```sh
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

Ne jamais utiliser ni exposer la clé `service_role`.

## Attribution du compte MASTER

Le rôle MASTER ne doit être attribué que depuis le SQL Editor Supabase authentifié comme administrateur de projet, ou via un backend avec `service_role` isolé.

```sql
insert into public.user_roles(user_id, role_id, granted_by)
select '<UUID_UTILISATEUR>'::uuid, r.id, null
from public.roles r
where r.name = 'MASTER'
on conflict do nothing;
```

Cette opération ne doit pas être appelée depuis le navigateur ni ajoutée aux réglages publics.

## Restauration

1. Déterminer l'heure ou le point de restauration approuvé.
2. Suspendre les publications et les écritures.
3. Restaurer le projet Supabase dans un nouvel environnement.
4. Vérifier les migrations, RLS, fonctions et rôles.
5. Rejouer les migrations si la restauration utilise uniquement une base SQL vierge.
6. Tester l'authentification, les droits utilisateurs, les procédures publiées et les journaux.
7. Rediriger le DNS uniquement après validation.
