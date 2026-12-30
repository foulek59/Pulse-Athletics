-- À exécuter dans le SQL Editor du projet Supabase créé par l'adulte responsable.
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  stripe_session_id text unique not null,
  payment_status text not null,
  customer_email text,
  customer_name text,
  shipping_address jsonb,
  amount_total integer not null,
  currency text not null default 'eur',
  items jsonb not null default '[]'::jsonb,
  status text not null default 'À traiter',
  created_at timestamptz not null default now()
);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
-- Important : RLS activée et aucun accès public. Le serveur seul utilise la clé service_role.
alter table public.orders enable row level security;
revoke all on table public.orders from anon, authenticated;
