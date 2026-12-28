create or replace function public.has_role(role_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid() and r.name = role_name
  );
$$;

create or replace function public.has_any_admin_role()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.name in ('MASTER','ADMINISTRATEUR GENERAL','ADMINISTRATEUR DE PAYS','EDITEUR','MODERATEUR','GESTIONNAIRE PUBLICITE')
  );
$$;

create or replace function public.can_manage_country(country_uuid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role('MASTER')
    or public.has_role('ADMINISTRATEUR GENERAL')
    or exists (
      select 1 from public.user_roles ur
      join public.roles r on r.id = ur.role_id
      where ur.user_id = auth.uid()
        and r.name = 'ADMINISTRATEUR DE PAYS'
        and ur.country_id = country_uuid
    );
$$;

alter table public.countries enable row level security;
alter table public.regions enable row level security;
alter table public.cities enable row level security;
alter table public.categories enable row level security;
alter table public.institutions enable row level security;
alter table public.official_sources enable row level security;
alter table public.procedures enable row level security;
alter table public.procedure_steps enable row level security;
alter table public.required_documents enable row level security;
alter table public.procedure_sources enable row level security;
alter table public.faqs enable row level security;
alter table public.articles enable row level security;
alter table public.users_profiles enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.favorites enable row level security;
alter table public.search_history enable row level security;
alter table public.user_reminders enable row level security;
alter table public.notifications enable row level security;
alter table public.comments enable row level security;
alter table public.reports enable row level security;
alter table public.advertisements enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_logs enable row level security;

create policy "Public read active countries" on public.countries for select using (active);
create policy "Admin manage countries" on public.countries for all
  using (public.has_role('MASTER') or public.has_role('ADMINISTRATEUR GENERAL'))
  with check (public.has_role('MASTER') or public.has_role('ADMINISTRATEUR GENERAL'));

create policy "Public read regions" on public.regions for select using (true);
create policy "Public read cities" on public.cities for select using (true);
create policy "Public read categories" on public.categories for select using (active);
create policy "Public read institutions" on public.institutions for select using (active);
create policy "Public read sources" on public.official_sources for select using (active);
create policy "Admin manage categories" on public.categories for all
  using (public.has_role('MASTER') or public.has_role('ADMINISTRATEUR GENERAL'))
  with check (public.has_role('MASTER') or public.has_role('ADMINISTRATEUR GENERAL'));
create policy "Admin manage institutions" on public.institutions for all
  using (public.can_manage_country(country_id))
  with check (public.can_manage_country(country_id));
create policy "Admin manage sources" on public.official_sources for all
  using (public.can_manage_country(country_id))
  with check (public.can_manage_country(country_id));
create policy "Admin manage faqs" on public.faqs for all
  using (public.has_role('MASTER') or public.has_role('ADMINISTRATEUR GENERAL') or
         (country_id is not null and public.can_manage_country(country_id)))
  with check (public.has_role('MASTER') or public.has_role('ADMINISTRATEUR GENERAL') or
         (country_id is not null and public.can_manage_country(country_id)));
create policy "Admin manage articles" on public.articles for all
  using (public.can_manage_country(country_id))
  with check (public.can_manage_country(country_id));

create policy "Published procedures public" on public.procedures for select
  using (status = 'published');
create policy "Editors draft read" on public.procedures for select
  using (public.has_any_admin_role() and public.can_manage_country(country_id));
create policy "Editors manage local procedures" on public.procedures for all
  using (public.has_any_admin_role() and public.can_manage_country(country_id))
  with check (public.has_any_admin_role() and public.can_manage_country(country_id));

create policy "Published procedure content" on public.procedure_steps for select
  using (exists (select 1 from public.procedures p where p.id = procedure_id and p.status = 'published'));
create policy "Manage procedure steps" on public.procedure_steps for all
  using (exists (select 1 from public.procedures p where p.id = procedure_id and public.can_manage_country(p.country_id)))
  with check (exists (select 1 from public.procedures p where p.id = procedure_id and public.can_manage_country(p.country_id)));

create policy "Published documents" on public.required_documents for select
  using (exists (select 1 from public.procedures p where p.id = procedure_id and p.status = 'published'));
create policy "Manage required documents" on public.required_documents for all
  using (exists (select 1 from public.procedures p where p.id = procedure_id and public.can_manage_country(p.country_id)))
  with check (exists (select 1 from public.procedures p where p.id = procedure_id and public.can_manage_country(p.country_id)));

create policy "Public procedure sources" on public.procedure_sources for select using (true);
create policy "Public faqs" on public.faqs for select using (active);
create policy "Published articles" on public.articles for select using (status = 'published');
create policy "Own profile read" on public.users_profiles for select using (auth.uid() = user_id);
create policy "Own profile insert" on public.users_profiles for insert with check (auth.uid() = user_id);
create policy "Own profile update" on public.users_profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Admin read profiles" on public.users_profiles for select using (public.has_role('MASTER') or public.has_role('ADMINISTRATEUR GENERAL'));

create policy "Own favorites" on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own search history" on public.search_history for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own reminders" on public.user_reminders for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own notifications" on public.notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Own comments" on public.comments for select using (auth.uid() = user_id or status = 'approved');
create policy "Create comments" on public.comments for insert with check (auth.uid() = user_id);
create policy "Update own pending comments" on public.comments for update
  using (auth.uid() = user_id and status = 'pending')
  with check (auth.uid() = user_id and status = 'pending');

create policy "Create reports" on public.reports for insert with check (auth.uid() = reporter_id);
create policy "Manage reports" on public.reports for all
  using (public.has_role('MASTER') or public.has_role('MODERATEUR') or public.has_role('ADMINISTRATEUR GENERAL'))
  with check (public.has_role('MASTER') or public.has_role('MODERATEUR') or public.has_role('ADMINISTRATEUR GENERAL'));

create policy "Public active ads" on public.advertisements for select
  using (active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()));
create policy "Admin ads" on public.advertisements for all
  using (public.has_role('MASTER') or public.has_role('GESTIONNAIRE PUBLICITE'))
  with check (public.has_role('MASTER') or public.has_role('GESTIONNAIRE PUBLICITE'));

create policy "Admin read roles" on public.roles for select using (public.has_role('MASTER'));
create policy "Admin read permissions" on public.permissions for select using (public.has_role('MASTER'));
create policy "Admin role permissions" on public.role_permissions for all
  using (public.has_role('MASTER')) with check (public.has_role('MASTER'));
create policy "Read own roles" on public.user_roles for select using (auth.uid() = user_id);
create policy "Master read all roles" on public.user_roles for select using (public.has_role('MASTER'));
create policy "Master read audit" on public.audit_logs for select using (public.has_role('MASTER'));

-- Explicitly no public INSERT/UPDATE/DELETE policy for user_roles or app_settings.
-- MASTER is assigned only by an authenticated service-side migration/SQL procedure.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare user_role_id uuid;
begin
  insert into public.users_profiles(user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name','Utilisateur'));
  select id into user_role_id from public.roles where name = 'UTILISATEUR';
  insert into public.user_roles(user_id, role_id) values(new.id, user_role_id)
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
