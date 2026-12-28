create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
create extension if not exists unaccent;

create table public.countries (
  id uuid primary key default gen_random_uuid(),
  code char(2) unique not null,
  name text not null,
  flag text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.regions (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id) on delete cascade,
  name text not null,
  unique(country_id, name)
);

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references public.regions(id) on delete cascade,
  name text not null,
  unique(region_id, name)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  icon text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id) on delete cascade,
  name text not null,
  address text,
  phone text,
  email text,
  website_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.official_sources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  url text not null,
  institution_id uuid references public.institutions(id) on delete set null,
  country_id uuid references public.countries(id) on delete cascade,
  verified_at date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create type public.procedure_status as enum ('draft','pending','published','unpublished');

create table public.procedures (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id),
  category_id uuid not null references public.categories(id),
  institution_id uuid references public.institutions(id),
  slug text not null,
  title text not null,
  description text,
  eligibility text,
  fees text not null default 'Information à vérifier',
  processing_time text not null default 'Information à vérifier',
  payment_methods text not null default 'Information à vérifier',
  status public.procedure_status not null default 'draft',
  last_verified_at date,
  published_at timestamptz,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(country_id, slug)
);

create table public.procedure_steps (
  id uuid primary key default gen_random_uuid(),
  procedure_id uuid not null references public.procedures(id) on delete cascade,
  position integer not null check (position > 0),
  title text not null,
  content text not null,
  unique(procedure_id, position)
);

create table public.required_documents (
  id uuid primary key default gen_random_uuid(),
  procedure_id uuid not null references public.procedures(id) on delete cascade,
  name text not null,
  details text,
  required boolean not null default true,
  position integer not null default 1
);

create table public.procedure_sources (
  procedure_id uuid not null references public.procedures(id) on delete cascade,
  source_id uuid not null references public.official_sources(id) on delete cascade,
  primary key(procedure_id, source_id)
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  procedure_id uuid references public.procedures(id) on delete cascade,
  country_id uuid references public.countries(id) on delete cascade,
  question text not null,
  answer text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  country_id uuid references public.countries(id) on delete cascade,
  category_id uuid references public.categories(id),
  title text not null,
  summary text,
  body text not null,
  source_name text,
  source_url text,
  published_at timestamptz,
  status public.procedure_status not null default 'draft',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.users_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  locale text not null default 'fr',
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  description text
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  description text
);

create table public.role_permissions (
  role_id uuid references public.roles(id) on delete cascade,
  permission_id uuid references public.permissions(id) on delete cascade,
  primary key(role_id, permission_id)
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  country_id uuid references public.countries(id),
  granted_by uuid references auth.users(id),
  granted_at timestamptz not null default now(),
  primary key(user_id, role_id, country_id)
);

create table public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  procedure_id uuid not null references public.procedures(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, procedure_id)
);

create table public.search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  query text not null,
  country_id uuid references public.countries(id),
  category_id uuid references public.categories(id),
  searched_at timestamptz not null default now()
);

create table public.user_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  procedure_id uuid references public.procedures(id) on delete cascade,
  title text not null,
  due_at timestamptz,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  procedure_id uuid references public.procedures(id) on delete cascade,
  article_id uuid references public.articles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  check ((procedure_id is null) <> (article_id is null))
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id),
  procedure_id uuid references public.procedures(id) on delete cascade,
  article_id uuid references public.articles(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'open',
  resolved_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.advertisements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  target_url text,
  placement text not null,
  sponsored boolean not null default true,
  active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip inet,
  created_at timestamptz not null default now()
);

create index procedures_search_idx on public.procedures using gin (
  to_tsvector('french', coalesce(title,'') || ' ' || coalesce(description,''))
);
create index procedures_country_category_idx on public.procedures(country_id, category_id, status);
create index required_documents_procedure_idx on public.required_documents(procedure_id);
create index articles_published_idx on public.articles(status, published_at desc);
create index search_history_user_idx on public.search_history(user_id, searched_at desc);
create index notifications_user_idx on public.notifications(user_id, created_at desc);

insert into public.roles(name, description) values
  ('MASTER','Contrôle global'), ('ADMINISTRATEUR GENERAL','Gestion générale'),
  ('ADMINISTRATEUR DE PAYS','Gestion locale'), ('EDITEUR','Création et édition'),
  ('MODERATEUR','Modération'), ('GESTIONNAIRE PUBLICITE','Publicité'),
  ('UTILISATEUR','Utilisateur');

insert into public.permissions(name, description) values
  ('procedures.read','Lire les procédures'),
  ('procedures.manage','Gérer les procédures'),
  ('procedures.validate','Valider les procédures'),
  ('countries.manage','Gérer les pays'),
  ('institutions.manage','Gérer les institutions'),
  ('articles.manage','Gérer les actualités'),
  ('users.manage','Gérer les utilisateurs'),
  ('reports.manage','Gérer les signalements'),
  ('ads.manage','Gérer les publicités'),
  ('audit.read','Lire les journaux'),
  ('roles.manage','Gérer les rôles');

insert into public.countries(code,name,flag,active) values
  ('CI','Côte d’Ivoire','🇨🇮',true), ('BF','Burkina Faso','🇧🇫',true),
  ('ML','Mali','🇲🇱',true), ('SN','Sénégal','🇸🇳',true), ('BJ','Bénin','🇧🇯',true)
on conflict(code) do nothing;
