create table public.user_dossiers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_dossiers enable row level security;
create policy "Users manage own dossiers"
  on public.user_dossiers for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
