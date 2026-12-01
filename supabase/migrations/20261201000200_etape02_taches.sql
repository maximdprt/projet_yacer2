-- =============================================================================
-- Étape 2 : file de tâches unique (table `taches`) + réservation concurrente +
-- appel du worker chaque minute par pg_cron / pg_net.
-- Pour ajouter un traitement : un gestionnaire dans lib/taches/, rien d'autre
-- (et la valeur du type dans la contrainte ci-dessous).
-- =============================================================================

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create table public.taches (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in (
    'email', 'resume_ia', 'digest_pros', 'purge_conservation', 'alerte_equipe',
    'stats_quotidiennes', 'relance_sans_conseil', 'prevenance_inactivite', 'test'
  )),
  donnees jsonb not null default '{}',
  statut text not null default 'a_faire' check (statut in ('a_faire', 'en_cours', 'faite', 'echec')),
  tentatives int not null default 0,
  prochaine_tentative_at timestamptz not null default now(),
  derniere_erreur text,
  -- Idempotence : une clé donnée ne peut exister qu'une fois (ex. un digest par pro et par jour).
  cle_unicite text unique,
  created_at timestamptz not null default now(),
  termine_at timestamptz
);

create index taches_a_prendre_idx on public.taches (statut, prochaine_tentative_at);
create index taches_type_jour_idx on public.taches (type, statut, termine_at);

-- Réservée au service_role : aucune politique, aucun droit pour anon/authenticated.
alter table public.taches enable row level security;
revoke all on public.taches from anon, authenticated;

-- -----------------------------------------------------------------------------
-- Créer une tâche (utilisée par les triggers et les planifications).
-- -----------------------------------------------------------------------------
create or replace function public.creer_tache(
  p_type text,
  p_donnees jsonb default '{}',
  p_cle text default null,
  p_quand timestamptz default now()
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.taches (type, donnees, cle_unicite, prochaine_tentative_at)
  values (p_type, coalesce(p_donnees, '{}'), p_cle, p_quand)
  on conflict (cle_unicite) do nothing;
$$;
revoke execute on function public.creer_tache(text, jsonb, text, timestamptz) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Réserver n tâches. FOR UPDATE SKIP LOCKED : deux workers ne prennent jamais
-- la même tâche. Une tâche restée « en_cours » plus de 10 minutes (worker
-- interrompu) est reprise.
-- -----------------------------------------------------------------------------
create or replace function public.prendre_taches(n int default 10)
returns setof public.taches
language sql
security definer
set search_path = public
as $$
  with choisies as (
    select id
    from public.taches
    where (statut = 'a_faire' and prochaine_tentative_at <= now())
       or (statut = 'en_cours' and prochaine_tentative_at <= now() - interval '10 minutes')
    order by prochaine_tentative_at
    limit greatest(1, least(n, 50))
    for update skip locked
  )
  update public.taches t
  set statut = 'en_cours',
      tentatives = t.tentatives + 1,
      prochaine_tentative_at = now()
  from choisies
  where t.id = choisies.id
  returning t.*;
$$;
revoke execute on function public.prendre_taches(int) from public, anon, authenticated;
grant execute on function public.prendre_taches(int) to service_role;

-- -----------------------------------------------------------------------------
-- Appel du worker : les secrets (URL du site, WORKER_SECRET) sont lus dans
-- Supabase Vault (créés par scripts/configurer-vault.sql, jamais dans le dépôt).
-- -----------------------------------------------------------------------------
create or replace function public.appeler_worker()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'site_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'worker_secret';
  if v_url is null or v_secret is null then
    return; -- Vault pas encore configuré : on ne fait rien.
  end if;
  perform net.http_post(
    url := rtrim(v_url, '/') || '/api/worker',
    body := '{}'::jsonb,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_secret
    ),
    timeout_milliseconds := 55000
  );
end;
$$;
revoke execute on function public.appeler_worker() from public, anon, authenticated;

-- Chaque minute : traite la file. Garde aussi le projet Supabase actif (pas de pause).
select cron.schedule('porte-worker', '* * * * *', 'select public.appeler_worker()');
