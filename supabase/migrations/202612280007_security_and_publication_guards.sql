alter table public.user_roles drop constraint user_roles_pkey;
alter table public.user_roles alter column country_id drop not null;
alter table public.user_roles add column id uuid not null default gen_random_uuid();
alter table public.user_roles add primary key (id);
create unique index user_roles_assignment_unique
  on public.user_roles(user_id, role_id, coalesce(country_id, '00000000-0000-0000-0000-000000000000'::uuid));

create or replace function public.can_manage_country(country_uuid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role('MASTER')
    or public.has_role('ADMINISTRATEUR GENERAL')
    or exists (
      select 1 from public.user_roles ur
      join public.roles r on r.id = ur.role_id
      where ur.user_id = auth.uid()
        and r.name in ('ADMINISTRATEUR DE PAYS','EDITEUR')
        and ur.country_id = country_uuid
    );
$$;

create or replace function public.can_publish_country(country_uuid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and (
        (r.name in ('MASTER','ADMINISTRATEUR GENERAL') and ur.country_id is null)
        or (r.name = 'ADMINISTRATEUR DE PAYS' and ur.country_id = country_uuid)
      )
  );
$$;

create policy "Manage procedure source links" on public.procedure_sources for all
  using (exists (
    select 1 from public.procedures p
    where p.id = procedure_id and public.can_manage_country(p.country_id)
  ))
  with check (exists (
    select 1 from public.procedures p
    where p.id = procedure_id and public.can_manage_country(p.country_id)
  ));

create or replace function public.require_verified_procedure_before_publish()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'published' then
    if new.last_verified_at is null or new.last_verified_at > current_date then
      raise exception 'Une date de vérification valide est obligatoire avant publication.';
    end if;
    if not public.can_publish_country(new.country_id) then
      raise exception 'Un éditeur peut soumettre un guide mais ne peut pas le publier.';
    end if;
    if not exists (
      select 1 from public.procedure_sources ps
      join public.official_sources s on s.id = ps.source_id
      where ps.procedure_id = new.id
        and s.active
        and s.country_id = new.country_id
        and s.verified_at is not null
        and s.verified_at <= new.last_verified_at
    ) then
      raise exception 'Une source officielle vérifiée pour le pays est obligatoire avant publication.';
    end if;
    if not exists (
      select 1 from public.procedure_steps step
      where step.procedure_id = new.id
    ) then
      raise exception 'Ajoutez au moins une étape avant publication.';
    end if;
  end if;
  return new;
end;
$$;

create trigger require_verified_procedure
  before insert or update
  on public.procedures
  for each row execute function public.require_verified_procedure_before_publish();

create or replace function public.require_verified_article_before_publish()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'published' then
    if not public.can_publish_country(new.country_id) then
      raise exception 'Seuls les administrateurs autorisés peuvent publier une actualité.';
    end if;
    if coalesce(trim(new.source_name),'') = ''
      or coalesce(trim(new.source_url),'') !~ '^https://'
      or new.published_at is null then
      raise exception 'Une source officielle HTTPS et une date de publication sont obligatoires.';
    end if;
    if not exists (
      select 1 from public.official_sources s
      where s.active
        and s.country_id is not distinct from new.country_id
        and s.title = new.source_name
        and s.url = new.source_url
        and s.verified_at is not null
        and s.verified_at <= new.published_at::date
    ) then
      raise exception 'L’actualité doit citer une source officielle déjà vérifiée pour ce pays.';
    end if;
  end if;
  return new;
end;
$$;

create trigger require_verified_article
  before insert or update
  on public.articles
  for each row execute function public.require_verified_article_before_publish();

create or replace function public.prevent_invalidating_published_source()
returns trigger language plpgsql set search_path = public as $$
begin
  if exists (
    select 1 from public.procedure_sources ps
    join public.procedures p on p.id = ps.procedure_id
    where ps.source_id = old.id and p.status = 'published'
  ) then
    if tg_op = 'DELETE' then
      raise exception 'Dépubliez les guides liés avant de supprimer cette source.';
    end if;
    if not new.active
      or new.country_id is distinct from old.country_id
      or new.title is distinct from old.title
      or new.url is distinct from old.url
      or new.verified_at is null
      or exists (
        select 1 from public.procedure_sources ps
        join public.procedures p on p.id = ps.procedure_id
        where ps.source_id = old.id
          and p.status = 'published'
          and new.verified_at > p.last_verified_at
      ) then
      raise exception 'Désactivez ou dépubliez les guides liés avant de modifier cette source vérifiée.';
    end if;
  end if;
  if exists (
    select 1 from public.articles a
    where a.status = 'published' and a.source_url = old.url
  ) then
    if tg_op = 'DELETE'
      or not new.active
      or new.country_id is distinct from old.country_id
      or new.title is distinct from old.title
      or new.url is distinct from old.url
      or new.verified_at is null then
      raise exception 'Dépubliez les actualités liées avant de modifier cette source vérifiée.';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger keep_published_sources_valid
  before update or delete on public.official_sources
  for each row execute function public.prevent_invalidating_published_source();

create or replace function public.prevent_removing_published_procedure_source()
returns trigger language plpgsql set search_path = public as $$
begin
  if exists (
    select 1 from public.procedures p
    where p.id = old.procedure_id and p.status = 'published'
  ) then
    raise exception 'Dépubliez le guide avant de retirer sa source officielle.';
  end if;
  return old;
end;
$$;

create trigger keep_published_procedure_source
  before delete or update on public.procedure_sources
  for each row execute function public.prevent_removing_published_procedure_source();
