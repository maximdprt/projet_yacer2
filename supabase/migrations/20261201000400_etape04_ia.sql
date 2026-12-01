-- =============================================================================
-- Étape 4 : journal des appels IA (résumé descriptif du dépôt GitHub).
-- Aucune donnée personnelle : identifiant du projet, modèle, volumes, durée, statut.
-- =============================================================================

create table public.journal_ia (
  id uuid primary key default gen_random_uuid(),
  projet_id uuid references public.projets (id) on delete set null,
  modele text not null,
  tokens_entree int,
  tokens_sortie int,
  duree_ms int,
  statut text not null check (statut in ('ok', 'erreur', 'refus_limite', 'depot_indisponible')),
  created_at timestamptz not null default now()
);
create index journal_ia_jour_idx on public.journal_ia (created_at);

-- Réservé au service_role.
alter table public.journal_ia enable row level security;
revoke all on public.journal_ia from anon, authenticated;

-- Nombre d'appels IA réellement effectués aujourd'hui (UTC) : sert à la limite
-- SUMMARY_DAILY_LIMIT, vérifiée par le worker AVANT chaque appel.
create or replace function public.nb_resumes_aujourdhui()
returns int
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int from public.journal_ia
  where created_at >= date_trunc('day', now()) and statut in ('ok', 'erreur');
$$;
revoke execute on function public.nb_resumes_aujourdhui() from public, anon, authenticated;
grant execute on function public.nb_resumes_aujourdhui() to service_role;
