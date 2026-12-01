-- =============================================================================
-- Étape 3 : onglets de rangement et projets (= les posts).
-- GitHub = des LIENS uniquement : aucun appel à l'API GitHub, aucun jeton,
-- rien du dépôt n'est stocké (règle T1). On vérifie seulement le format de l'URL.
-- Aucune IA dans l'app (règle L2).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Onglets (créés par le junior sur son profil, nom libre, ordre)
-- -----------------------------------------------------------------------------
create table public.onglets (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  nom text not null check (char_length(nom) between 1 and 40),
  ordre int not null default 0,
  created_at timestamptz not null default now()
);
create index onglets_profil_idx on public.onglets (profil_id, ordre);

alter table public.onglets enable row level security;
revoke all on public.onglets from anon, authenticated;
grant select on public.onglets to anon, authenticated;
grant insert (profil_id, nom, ordre), update (nom, ordre), delete on public.onglets to authenticated;

create policy onglets_lecture on public.onglets
  for select using (public.profil_visible(profil_id));
create policy onglets_insertion on public.onglets
  for insert to authenticated with check (profil_id = auth.uid());
create policy onglets_mise_a_jour on public.onglets
  for update to authenticated using (profil_id = auth.uid()) with check (profil_id = auth.uid());
create policy onglets_suppression on public.onglets
  for delete to authenticated using (profil_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Projets
-- -----------------------------------------------------------------------------
create table public.projets (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid not null references public.profils (id) on delete cascade,
  onglet_id uuid references public.onglets (id) on delete set null,
  titre text not null check (char_length(titre) between 3 and 120),
  texte text not null check (char_length(texte) between 1 and 3000),
  -- Lien GitHub obligatoire, au format https://github.com/<owner>/<repo>
  github_url text not null
    check (github_url ~ '^https://github\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/?$'),
  demo_url text check (demo_url is null or demo_url ~ '^https://'),
  stack text[] not null default '{}' check (cardinality(stack) <= 15),
  fait_moi_meme text check (char_length(fait_moi_meme) <= 1500),
  a_relire text check (char_length(a_relire) <= 1500),
  -- « Comment je l'ai construit » : badge neutre, l'IA n'est jamais pénalisée.
  construit_avec text not null default 'sans_ia'
    check (construit_avec in ('sans_ia', 'avec_ia', 'les_deux')),
  premier_conseil_at timestamptz,
  demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projets_recents_idx on public.projets (created_at desc, id desc);
create index projets_auteur_idx on public.projets (auteur_id, created_at desc);

alter table public.projets enable row level security;
revoke all on public.projets from anon, authenticated;
grant select on public.projets to anon, authenticated;
-- premier_conseil_at et demo ne sont jamais écrits par le membre.
grant insert (
  auteur_id, onglet_id, titre, texte, github_url, demo_url, stack, fait_moi_meme, a_relire, construit_avec
) on public.projets to authenticated;
grant update (
  onglet_id, titre, texte, github_url, demo_url, stack, fait_moi_meme, a_relire, construit_avec
) on public.projets to authenticated;
grant delete on public.projets to authenticated;

-- Lecture publique, sauf les projets des profils masqués.
create policy projets_lecture on public.projets
  for select using (public.profil_visible(auteur_id));
create policy projets_insertion on public.projets
  for insert to authenticated with check (auteur_id = auth.uid());
create policy projets_mise_a_jour on public.projets
  for update to authenticated using (auteur_id = auth.uid()) with check (auteur_id = auth.uid());
create policy projets_suppression on public.projets
  for delete to authenticated using (auteur_id = auth.uid());

-- Vue publique (security_invoker : la RLS exclut les profils masqués).
create view public.projets_publics with (security_invoker = true) as
select id, auteur_id, onglet_id, titre, texte, github_url, demo_url, stack, fait_moi_meme,
       a_relire, construit_avec, premier_conseil_at, demo, created_at, updated_at
from public.projets;
grant select on public.projets_publics to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Avant écriture : limite anti-abus (10 projets par jour), onglet du bon
-- propriétaire, date de modification.
-- -----------------------------------------------------------------------------
create or replace function public.preparer_projet()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.onglet_id is not null and not exists (
    select 1 from public.onglets where id = new.onglet_id and profil_id = new.auteur_id
  ) then
    raise exception 'Onglet invalide.';
  end if;

  if tg_op = 'INSERT' then
    if not public.contexte_confiance() and (
      select count(*) from public.projets
      where auteur_id = new.auteur_id and created_at > now() - interval '1 day'
    ) >= 10 then
      raise exception 'Limite atteinte : 10 projets par jour.';
    end if;
  elsif not public.contexte_confiance() then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger projets_preparation
  before insert or update on public.projets
  for each row execute function public.preparer_projet();

-- -----------------------------------------------------------------------------
-- Enregistrés (menu « … » > Enregistrer, raccourci « Enregistrés » du fil).
-- Privés : seul le membre voit ce qu'il a enregistré.
-- -----------------------------------------------------------------------------
create table public.enregistrements (
  profil_id uuid not null references public.profils (id) on delete cascade,
  projet_id uuid not null references public.projets (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profil_id, projet_id)
);
alter table public.enregistrements enable row level security;
revoke all on public.enregistrements from anon, authenticated;
grant select, insert (profil_id, projet_id), delete on public.enregistrements to authenticated;
create policy enregistrements_lecture on public.enregistrements
  for select to authenticated using (profil_id = auth.uid());
create policy enregistrements_insertion on public.enregistrements
  for insert to authenticated with check (profil_id = auth.uid());
create policy enregistrements_suppression on public.enregistrements
  for delete to authenticated using (profil_id = auth.uid());
