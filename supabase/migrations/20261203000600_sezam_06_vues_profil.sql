-- =============================================================================
-- Sezam, migration 6 : vues du profil (carte « mon profil » de la colonne de droite,
-- section 8 : vues du profil et recruteurs intéressés).
-- =============================================================================

create table public.vues_profil (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  vu_par uuid not null references public.profils (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index vues_profil_idx on public.vues_profil (profil_id, created_at desc);

alter table public.vues_profil enable row level security;
revoke all on public.vues_profil from anon, authenticated;
grant select, insert (profil_id, vu_par) on public.vues_profil to authenticated;
-- Je vois les vues de MON profil ; j'enregistre mes propres visites (jamais sur moi-même).
create policy vues_lecture on public.vues_profil for select to authenticated using (profil_id = auth.uid());
create policy vues_ajout on public.vues_profil for insert to authenticated
  with check (vu_par = auth.uid() and profil_id <> auth.uid());

-- Chiffres de la carte « mon profil » : vues sur 30 jours, et recruteurs distincts qui
-- ont vu mon profil ou m'ont écrit sur 30 jours.
create or replace function prive.stats_profil_moi()
returns table (vues_30j int, recruteurs_interesses int)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*)::int from public.vues_profil v where v.profil_id = auth.uid() and v.created_at > now() - interval '30 days'),
    (select count(distinct r.id)::int from public.profils r
     where r.entreprise_id is not null and r.id <> auth.uid() and (
       exists (select 1 from public.vues_profil v where v.profil_id = auth.uid() and v.vu_par = r.id and v.created_at > now() - interval '30 days')
       or exists (select 1 from public.messages m join public.participants p on p.conversation_id = m.conversation_id and p.profil_id = auth.uid()
                  where m.auteur_id = r.id and m.created_at > now() - interval '30 days')))
  where auth.uid() is not null;
$$;
revoke execute on function prive.stats_profil_moi() from public, anon;
grant execute on function prive.stats_profil_moi() to authenticated;

create or replace function public.stats_profil_moi()
returns table (vues_30j int, recruteurs_interesses int) language sql security invoker set search_path = ''
as $$ select * from prive.stats_profil_moi() $$;
revoke execute on function public.stats_profil_moi() from public;
grant execute on function public.stats_profil_moi() to authenticated;
