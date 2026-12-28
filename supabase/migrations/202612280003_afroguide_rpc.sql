insert into public.categories(slug,name,icon) values
  ('etat-civil-identite','État civil et identité','◉'),
  ('carte-nationale-identite','Carte nationale d’identité','▣'),
  ('passeport-voyage','Passeport et documents de voyage','✈'),
  ('actes-naissance-mariage','Actes de naissance et de mariage','▤'),
  ('education-formation','Éducation et formation','⌂'),
  ('concours-examens','Concours et examens','✎'),
  ('emploi-recrutement','Emploi et recrutement','↗'),
  ('creation-entreprise','Création d’entreprise','▦'),
  ('commerce-entrepreneuriat','Commerce et entrepreneuriat','◇'),
  ('fiscalite-impots','Fiscalité et impôts','∑'),
  ('permis-transport','Permis et transport','⌁'),
  ('immigration-sejour','Immigration et séjour','◎'),
  ('services-publics','Services publics','▥'),
  ('famille-affaires-sociales','Famille et affaires sociales','♡'),
  ('sante-protection-sociale','Santé et protection sociale','+')
on conflict(slug) do nothing;

create or replace function public.search_procedures(
  search_query text default '',
  country_uuid uuid default null,
  category_uuid uuid default null,
  result_limit integer default 20
)
returns table (
  id uuid,
  title text,
  slug text,
  country_name text,
  category_name text,
  rank real
) language sql stable security definer set search_path = public as $$
  select p.id, p.title, p.slug, c.name, ca.name,
         ts_rank(to_tsvector('french', coalesce(p.title,'') || ' ' || coalesce(p.description,'')),
                 plainto_tsquery('french', unaccent(coalesce(search_query,'')))) +
         greatest(
           similarity(unaccent(p.title), unaccent(coalesce(search_query,''))),
           similarity(unaccent(coalesce(p.description,'')), unaccent(coalesce(search_query,'')))
         )::real as rank
  from public.procedures p
  join public.countries c on c.id = p.country_id
  join public.categories ca on ca.id = p.category_id
  where p.status = 'published'
    and (country_uuid is null or p.country_id = country_uuid)
    and (category_uuid is null or p.category_id = category_uuid)
    and (
      coalesce(search_query,'') = ''
      or to_tsvector('french', unaccent(coalesce(p.title,'') || ' ' || coalesce(p.description,'')))
         @@ plainto_tsquery('french', unaccent(search_query))
      or similarity(unaccent(p.title), unaccent(search_query)) > 0.15
    )
  order by rank desc, p.title
  limit least(greatest(result_limit,1),100);
$$;

create or replace function public.grant_admin_role(
  target_user uuid,
  role_name text,
  country_uuid uuid default null
)
returns void language plpgsql security definer set search_path = public as $$
declare target_role uuid;
begin
  if not public.has_role('MASTER') then
    raise exception 'Seuls les comptes MASTER peuvent attribuer un rôle.';
  end if;
  if role_name = 'MASTER' then
    raise exception 'Le rôle MASTER ne peut être attribué que par la procédure privée côté serveur.';
  end if;
  select id into target_role from public.roles where name = role_name;
  if target_role is null then
    raise exception 'Rôle inconnu.';
  end if;
  insert into public.user_roles(user_id,role_id,country_id,granted_by)
  values(target_user,target_role,country_uuid,auth.uid())
  on conflict do update set country_id = excluded.country_id, granted_by = excluded.granted_by;
end;
$$;

create or replace function public.revoke_admin_role(
  target_user uuid,
  role_name text,
  country_uuid uuid default null
)
returns void language plpgsql security definer set search_path = public as $$
declare target_role uuid;
begin
  if not public.has_role('MASTER') then
    raise exception 'Seuls les comptes MASTER peuvent retirer un rôle.';
  end if;
  select id into target_role from public.roles where name = role_name;
  if target_role is null then
    raise exception 'Rôle inconnu.';
  end if;
  delete from public.user_roles
  where user_id = target_user and role_id = target_role
    and (country_uuid is null or country_id = country_uuid);
end;
$$;

insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r join public.permissions p on
  (r.name='MASTER')
  or (r.name='ADMINISTRATEUR GENERAL' and p.name <> 'roles.manage')
  or (r.name='ADMINISTRATEUR DE PAYS' and p.name in ('procedures.manage','procedures.validate','institutions.manage','articles.manage','reports.manage'))
  or (r.name='EDITEUR' and p.name in ('procedures.read','procedures.manage'))
  or (r.name='MODERATEUR' and p.name in ('reports.manage','procedures.read'))
  or (r.name='GESTIONNAIRE PUBLICITE' and p.name='ads.manage')
on conflict do nothing;
