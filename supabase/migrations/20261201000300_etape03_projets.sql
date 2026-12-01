-- =============================================================================
-- Étape 3 : onglets de rangement et projets (= les posts).
-- On n'héberge ni code ni fichier (T1) : uniquement des liens.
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
  construit_avec text not null default 'sans_ia'
    check (construit_avec in ('sans_ia', 'avec_ia', 'les_deux')),
  usage_ia text check (char_length(usage_ia) <= 1500),
  -- Choix du junior : résumé IA activé (coché par défaut), supprimable à tout moment.
  resume_active boolean not null default true,
  resume_ia jsonb,
  resume_statut text not null default 'desactive'
    check (resume_statut in ('desactive', 'en_attente', 'ok', 'indisponible')),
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
-- resume_ia, resume_statut, premier_conseil_at et demo ne sont jamais écrits par le membre.
grant insert (
  auteur_id, onglet_id, titre, texte, github_url, demo_url, stack, fait_moi_meme,
  a_relire, construit_avec, usage_ia, resume_active
) on public.projets to authenticated;
grant update (
  onglet_id, titre, texte, github_url, demo_url, stack, fait_moi_meme,
  a_relire, construit_avec, usage_ia, resume_active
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

-- -----------------------------------------------------------------------------
-- Avant écriture : limite anti-abus, onglet du bon propriétaire, statut du résumé.
-- -----------------------------------------------------------------------------
create or replace function public.preparer_projet()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_confiance boolean := public.contexte_confiance();
begin
  -- L'onglet doit appartenir à l'auteur du projet.
  if new.onglet_id is not null and not exists (
    select 1 from public.onglets where id = new.onglet_id and profil_id = new.auteur_id
  ) then
    raise exception 'Onglet invalide.';
  end if;

  if tg_op = 'INSERT' then
    -- Limite : 10 projets par jour et par membre (règle 23).
    if not v_confiance and (
      select count(*) from public.projets
      where auteur_id = new.auteur_id and created_at > now() - interval '1 day'
    ) >= 10 then
      raise exception 'Limite atteinte : 10 projets par jour.';
    end if;
    -- Statut du résumé (les données de démo peuvent fournir un résumé déjà prêt).
    if not (v_confiance and new.resume_ia is not null) then
      new.resume_ia := null;
      new.resume_statut := case when new.resume_active then 'en_attente' else 'desactive' end;
    end if;
    return new;
  end if;

  -- UPDATE
  if not v_confiance then
    new.updated_at := now();
  end if;
  if not new.resume_active then
    -- Le junior retire son accord : le résumé est supprimé immédiatement.
    new.resume_ia := null;
    new.resume_statut := 'desactive';
  elsif new.github_url is distinct from old.github_url or not old.resume_active then
    -- Le résumé n'est recalculé que si le lien GitHub change (décision 10),
    -- ou si le junior réactive le résumé.
    new.resume_ia := null;
    new.resume_statut := 'en_attente';
  end if;
  return new;
end;
$$;

create trigger projets_preparation
  before insert or update on public.projets
  for each row execute function public.preparer_projet();

-- -----------------------------------------------------------------------------
-- Après écriture : création de la tâche `resume_ia` (traitée par le worker).
-- -----------------------------------------------------------------------------
create or replace function public.planifier_resume()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.resume_statut = 'en_attente' and (
    tg_op = 'INSERT'
    or old.resume_statut <> 'en_attente'
    or new.github_url is distinct from old.github_url
  ) then
    perform public.creer_tache(
      'resume_ia',
      jsonb_build_object('projet_id', new.id),
      'resume:' || new.id || ':' || md5(new.github_url) || ':' || to_char(now(), 'YYYYMMDDHH24MISS')
    );
  end if;
  return null;
end;
$$;

create trigger projets_resume
  after insert or update on public.projets
  for each row execute function public.planifier_resume();
