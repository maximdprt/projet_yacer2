-- =============================================================================
-- Étape 7 : profil complet — expériences tech uniquement.
-- (À propos, compétences, liens et CV sont des colonnes de `profils` ;
-- les onglets existent depuis l'étape 3.)
-- =============================================================================

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  titre text not null check (char_length(titre) between 2 and 120),
  organisation text not null check (char_length(organisation) between 1 and 120),
  type text not null check (type in (
    'alternance', 'stage', 'cdi', 'cdd', 'freelance', 'projet_associatif', 'hackathon', 'autre'
  )),
  debut date not null,
  fin date,
  stack text[] not null default '{}' check (cardinality(stack) <= 15),
  description text check (char_length(description) <= 1500),
  created_at timestamptz not null default now(),
  constraint dates_coherentes check (fin is null or fin >= debut)
);
create index experiences_profil_idx on public.experiences (profil_id, debut desc);

alter table public.experiences enable row level security;
revoke all on public.experiences from anon, authenticated;
grant select on public.experiences to anon, authenticated;
grant insert (profil_id, titre, organisation, type, debut, fin, stack, description),
      update (titre, organisation, type, debut, fin, stack, description),
      delete
  on public.experiences to authenticated;

create policy experiences_lecture on public.experiences
  for select using (public.profil_visible(profil_id));
create policy experiences_insertion on public.experiences
  for insert to authenticated with check (profil_id = auth.uid());
create policy experiences_mise_a_jour on public.experiences
  for update to authenticated using (profil_id = auth.uid()) with check (profil_id = auth.uid());
create policy experiences_suppression on public.experiences
  for delete to authenticated using (profil_id = auth.uid());
