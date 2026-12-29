create table public.notification_devices (
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique,
  platform text not null check (platform in ('android','ios','web')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(user_id, token)
);

alter table public.notification_devices enable row level security;
create policy "Users manage own notification devices"
  on public.notification_devices for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
