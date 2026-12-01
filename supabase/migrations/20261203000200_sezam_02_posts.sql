-- =============================================================================
-- Sezam, migration 2 : posts, médias, J'aime, commentaires, abonnements (avec
-- cloche), recommandations (règles d'activité, anti-abus, étoile), expériences,
-- blocages, signalements, stockage, fil et suite de la vue plein écran.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Blocages (« Bloquer » sur un profil ou une conversation)
-- -----------------------------------------------------------------------------
create table public.blocages (
  auteur_id uuid not null references public.profils (id) on delete cascade,
  cible_id uuid not null references public.profils (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (auteur_id, cible_id),
  constraint blocage_pas_soi check (auteur_id <> cible_id)
);
alter table public.blocages enable row level security;
revoke all on public.blocages from anon, authenticated;
grant select, insert (auteur_id, cible_id), delete on public.blocages to authenticated;
create policy blocages_mes on public.blocages for select to authenticated using (auteur_id = auth.uid() or cible_id = auth.uid());
create policy blocages_ajout on public.blocages for insert to authenticated with check (auteur_id = auth.uid());
create policy blocages_retrait on public.blocages for delete to authenticated using (auteur_id = auth.uid());

create or replace function prive.bloque_entre(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.blocages
                 where (auteur_id = a and cible_id = b) or (auteur_id = b and cible_id = a));
$$;

-- -----------------------------------------------------------------------------
-- Abonnements (avec la cloche : être prévenu des nouveaux posts)
-- -----------------------------------------------------------------------------
create table public.abonnements (
  suiveur_id uuid not null references public.profils (id) on delete cascade,
  suivi_id uuid not null references public.profils (id) on delete cascade,
  cloche boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (suiveur_id, suivi_id),
  constraint abonnement_pas_soi check (suiveur_id <> suivi_id)
);
create index abonnements_suivi_idx on public.abonnements (suivi_id);
alter table public.abonnements enable row level security;
revoke all on public.abonnements from anon, authenticated;
grant select on public.abonnements to anon, authenticated;
grant insert (suiveur_id, suivi_id, cloche), update (cloche), delete on public.abonnements to authenticated;
create policy abonnements_lecture on public.abonnements for select using (true);
create policy abonnements_ajout on public.abonnements for insert to authenticated
  with check (suiveur_id = auth.uid() and not prive.bloque_entre(suiveur_id, suivi_id));
create policy abonnements_cloche on public.abonnements for update to authenticated
  using (suiveur_id = auth.uid()) with check (suiveur_id = auth.uid());
create policy abonnements_retrait on public.abonnements for delete to authenticated using (suiveur_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Posts et médias
-- -----------------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid not null references public.profils (id) on delete cascade,
  texte text not null check (char_length(trim(texte)) between 1 and 3000),
  github_url text check (github_url is null or github_url ~ '^https://github\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/?$'),
  secteur text references public.secteurs (code),
  hashtags text[] not null default '{}' check (cardinality(hashtags) <= 10),
  visibilite text not null default 'public' check (visibilite in ('public', 'abonnes')),
  demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index posts_recents_idx on public.posts (created_at desc, id desc);
create index posts_auteur_idx on public.posts (auteur_id, created_at desc);
create index posts_secteur_idx on public.posts (secteur, created_at desc);

alter table public.posts enable row level security;
revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon, authenticated;
grant insert (auteur_id, texte, github_url, secteur, hashtags, visibilite) on public.posts to authenticated;
grant update (texte, github_url, secteur, hashtags, visibilite) on public.posts to authenticated;
grant delete on public.posts to authenticated;

-- Visible : public, ou mon post, ou « abonnés seulement » si je suis l'auteur.
create policy posts_lecture on public.posts for select using (
  visibilite = 'public'
  or auteur_id = auth.uid()
  or exists (select 1 from public.abonnements a where a.suiveur_id = auth.uid() and a.suivi_id = posts.auteur_id)
);
create policy posts_creation on public.posts for insert to authenticated with check (auteur_id = auth.uid());
create policy posts_modif on public.posts for update to authenticated using (auteur_id = auth.uid()) with check (auteur_id = auth.uid());
create policy posts_suppr on public.posts for delete to authenticated using (auteur_id = auth.uid());

create table public.medias (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  type text not null check (type in ('image', 'video', 'gif')),
  -- Chemin dans le bucket « medias » (<id du membre>/<fichier>), ou fichier statique
  -- de démo commençant par « / » (public/demo/…).
  chemin text not null,
  couverture_chemin text,
  largeur int,
  hauteur int,
  duree_s numeric(5, 1) check (duree_s is null or duree_s <= 60),
  ordre int not null default 0,
  created_at timestamptz not null default now()
);
create index medias_post_idx on public.medias (post_id, ordre);

alter table public.medias enable row level security;
revoke all on public.medias from anon, authenticated;
grant select on public.medias to anon, authenticated;
grant insert (post_id, type, chemin, couverture_chemin, largeur, hauteur, duree_s, ordre), delete on public.medias to authenticated;
create policy medias_lecture on public.medias for select using (exists (select 1 from public.posts p where p.id = post_id));
create policy medias_ajout on public.medias for insert to authenticated with check (
  exists (select 1 from public.posts p where p.id = post_id and p.auteur_id = auth.uid())
  and split_part(chemin, '/', 1) = auth.uid()::text
);
create policy medias_suppr on public.medias for delete to authenticated using (
  exists (select 1 from public.posts p where p.id = post_id and p.auteur_id = auth.uid())
);

-- Règles des médias d'un post : 10 images, ou 1 vidéo, ou 1 GIF.
create or replace function prive.verifier_medias()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_images int;
  v_autres int;
begin
  select count(*) filter (where type = 'image'), count(*) filter (where type <> 'image')
    into v_images, v_autres
  from public.medias where post_id = new.post_id;
  if v_images > 10 or v_autres > 1 or (v_autres = 1 and v_images > 0) then
    raise exception 'Un post contient jusqu''à 10 images, ou une vidéo, ou un GIF.';
  end if;
  return null;
end;
$$;
create trigger medias_verification after insert on public.medias
  for each row execute function prive.verifier_medias();

-- -----------------------------------------------------------------------------
-- J'aime et commentaires (un niveau de réponse)
-- -----------------------------------------------------------------------------
create table public.jaime (
  post_id uuid not null references public.posts (id) on delete cascade,
  profil_id uuid not null references public.profils (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profil_id)
);
create index jaime_profil_idx on public.jaime (profil_id);
alter table public.jaime enable row level security;
revoke all on public.jaime from anon, authenticated;
grant select on public.jaime to anon, authenticated;
grant insert (post_id, profil_id), delete on public.jaime to authenticated;
create policy jaime_lecture on public.jaime for select using (true);
create policy jaime_ajout on public.jaime for insert to authenticated with check (profil_id = auth.uid());
create policy jaime_retrait on public.jaime for delete to authenticated using (profil_id = auth.uid());

create table public.commentaires (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  auteur_id uuid not null references public.profils (id) on delete cascade,
  parent_id uuid references public.commentaires (id) on delete cascade,
  contenu text not null check (char_length(trim(contenu)) between 1 and 1500),
  created_at timestamptz not null default now()
);
create index commentaires_post_idx on public.commentaires (post_id, created_at);
create index commentaires_auteur_idx on public.commentaires (auteur_id, created_at desc);
alter table public.commentaires enable row level security;
revoke all on public.commentaires from anon, authenticated;
grant select on public.commentaires to anon, authenticated;
grant insert (post_id, auteur_id, parent_id, contenu), delete on public.commentaires to authenticated;
create policy commentaires_lecture on public.commentaires for select using (true);
create policy commentaires_ajout on public.commentaires for insert to authenticated with check (auteur_id = auth.uid());
create policy commentaires_suppr on public.commentaires for delete to authenticated using (auteur_id = auth.uid());

create or replace function public.verifier_reponse()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_parent_post uuid;
  v_parent_parent uuid;
begin
  if new.parent_id is not null then
    select post_id, parent_id into v_parent_post, v_parent_parent from public.commentaires where id = new.parent_id;
    if v_parent_post is null or v_parent_parent is not null or v_parent_post <> new.post_id then
      raise exception 'On ne répond qu''à un commentaire de premier niveau du même post.';
    end if;
  end if;
  return new;
end;
$$;
create trigger commentaires_reponse before insert on public.commentaires
  for each row execute function public.verifier_reponse();

-- -----------------------------------------------------------------------------
-- Expériences
-- -----------------------------------------------------------------------------
create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  poste text not null check (char_length(poste) between 2 and 120),
  entreprise text not null check (char_length(entreprise) between 1 and 120),
  ville text check (char_length(ville) <= 120),
  debut date not null,
  fin date,
  technologies text[] not null default '{}' check (cardinality(technologies) <= 15),
  description text check (char_length(description) <= 1500),
  created_at timestamptz not null default now(),
  constraint dates_experience check (fin is null or fin >= debut)
);
create index experiences_profil_idx on public.experiences (profil_id, debut desc);
alter table public.experiences enable row level security;
revoke all on public.experiences from anon, authenticated;
grant select on public.experiences to anon, authenticated;
grant insert (profil_id, poste, entreprise, ville, debut, fin, technologies, description),
      update (poste, entreprise, ville, debut, fin, technologies, description), delete
  on public.experiences to authenticated;
create policy experiences_lecture on public.experiences for select using (true);
create policy experiences_ajout on public.experiences for insert to authenticated with check (profil_id = auth.uid());
create policy experiences_modif on public.experiences for update to authenticated using (profil_id = auth.uid()) with check (profil_id = auth.uid());
create policy experiences_suppr on public.experiences for delete to authenticated using (profil_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Recommandations (section 6)
--  - une par personne et par profil, jamais soi-même ;
--  - secteur = celui du post d'origine, sinon le secteur principal du profil ;
--  - « compte » seulement si l'auteur est actif (profil complété et 7 jours
--    d'ancienneté, ou au moins un post) ;
--  - 20 par jour maximum par auteur ; on peut retirer la sienne.
-- -----------------------------------------------------------------------------
create table public.recommandations (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid not null references public.profils (id) on delete cascade,
  cible_id uuid not null references public.profils (id) on delete cascade,
  post_id uuid references public.posts (id) on delete set null,
  secteur text references public.secteurs (code),
  message text check (char_length(message) <= 280),
  compte boolean not null default false,
  created_at timestamptz not null default now(),
  unique (auteur_id, cible_id),
  constraint reco_pas_soi check (auteur_id <> cible_id)
);
create index recommandations_cible_idx on public.recommandations (cible_id, created_at desc);
create index recommandations_post_idx on public.recommandations (post_id);
alter table public.recommandations enable row level security;
revoke all on public.recommandations from anon, authenticated;
grant select on public.recommandations to anon, authenticated;
grant insert (auteur_id, cible_id, post_id, message), delete on public.recommandations to authenticated;
create policy recommandations_lecture on public.recommandations for select using (true);
create policy recommandations_ajout on public.recommandations for insert to authenticated
  with check (auteur_id = auth.uid() and not prive.bloque_entre(auteur_id, cible_id));
create policy recommandations_retrait on public.recommandations for delete to authenticated using (auteur_id = auth.uid());

-- Un auteur « actif » : profil complété (titre ou accroche, et au moins un secteur)
-- avec 7 jours d'ancienneté, ou au moins un post.
create or replace function prive.auteur_actif(p_auteur uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profils p
    where p.id = p_auteur
      and ((coalesce(p.titre, p.accroche) is not null and cardinality(p.secteurs) > 0
            and p.created_at <= now() - interval '7 days')
           or exists (select 1 from public.posts where auteur_id = p_auteur))
  );
$$;

create or replace function prive.preparer_recommandation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.contexte_confiance_appelant() then
    if (select count(*) from public.recommandations
        where auteur_id = new.auteur_id and created_at > now() - interval '1 day') >= 20 then
      raise exception 'Limite atteinte : 20 recommandations par jour.';
    end if;
    new.created_at := now();
  end if;
  if new.post_id is not null and not exists (
    select 1 from public.posts where id = new.post_id and auteur_id = new.cible_id) then
    new.post_id := null;
  end if;
  new.secteur := coalesce(
    (select secteur from public.posts where id = new.post_id),
    (select secteurs[1] from public.profils where id = new.cible_id)
  );
  new.compte := prive.auteur_actif(new.auteur_id);
  return new;
end;
$$;

-- Dans un trigger SECURITY DEFINER, current_user est le propriétaire : on regarde
-- donc le rôle de la session (authenticated / anon = appel d'un membre).
create or replace function public.contexte_confiance_appelant()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'service_role')
         not in ('authenticated', 'anon');
$$;

create trigger recommandations_preparation before insert on public.recommandations
  for each row execute function prive.preparer_recommandation();

-- Recalcule les compteurs d'un profil : recommandations qui comptent + base de démo.
create or replace function prive.recalculer_recos(p_cible uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_par_secteur jsonb;
  v_total int;
begin
  with reelles as (
    select coalesce(secteur, 'autre') as s, count(*)::int as n
    from public.recommandations where cible_id = p_cible and compte group by 1
  ),
  base as (
    select key as s, value::int as n
    from public.profils, jsonb_each_text(recos_base) where id = p_cible
  ),
  tout as (
    select s, sum(n)::int as n from (select * from reelles union all select * from base) x group by s
  )
  select coalesce(jsonb_object_agg(s, n), '{}'), coalesce(sum(n), 0)::int into v_par_secteur, v_total from tout;

  update public.profils
     set recos_par_secteur = v_par_secteur,
         nb_recos = v_total,
         etoile = v_total >= coalesce((select valeur from public.reglages_classement where cle = 'recos_plafond'), 1000)
   where id = p_cible;
end;
$$;
revoke execute on function prive.recalculer_recos(uuid) from public, anon, authenticated;

create or replace function prive.apres_recommandation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform prive.recalculer_recos(coalesce(new.cible_id, old.cible_id));
  return null;
end;
$$;
create trigger recommandations_compteurs after insert or delete on public.recommandations
  for each row execute function prive.apres_recommandation();

-- -----------------------------------------------------------------------------
-- Signalements (DSA) : posts, commentaires, profils, messages, offres
-- -----------------------------------------------------------------------------
create table public.signalements (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid references public.profils (id) on delete set null,
  cible_type text not null check (cible_type in ('post', 'commentaire', 'profil', 'message', 'offre')),
  cible_id uuid not null,
  raison text not null check (char_length(raison) between 3 and 1000),
  created_at timestamptz not null default now()
);
alter table public.signalements enable row level security;
revoke all on public.signalements from anon, authenticated;
grant insert (auteur_id, cible_type, cible_id, raison) on public.signalements to authenticated;
-- Lecture réservée à l'équipe de modération (service_role, tableau de bord Supabase).
create policy signalements_ajout on public.signalements for insert to authenticated with check (auteur_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Stockage : « medias » public en lecture ; chacun n'écrit que dans son dossier.
-- « cv » et « preuves » sont privés (politiques de lecture : migrations 4 et 5).
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('medias', 'medias', true, 52428800, array['image/webp', 'image/gif', 'image/jpeg', 'image/png', 'video/mp4']),
  ('cv', 'cv', false, 5242880, array['application/pdf']),
  ('preuves', 'preuves', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy sezam_fichiers_ajout on storage.objects for insert to authenticated
  with check (bucket_id in ('medias', 'cv', 'preuves') and (storage.foldername(name))[1] = auth.uid()::text);
create policy sezam_fichiers_modif on storage.objects for update to authenticated
  using (bucket_id in ('medias', 'cv', 'preuves') and (storage.foldername(name))[1] = auth.uid()::text);
create policy sezam_fichiers_suppr on storage.objects for delete to authenticated
  using (bucket_id in ('medias', 'cv', 'preuves') and (storage.foldername(name))[1] = auth.uid()::text);
create policy sezam_fichiers_lecture_proprietaire on storage.objects for select to authenticated
  using (bucket_id in ('medias', 'cv', 'preuves') and (storage.foldername(name))[1] = auth.uid()::text);

-- -----------------------------------------------------------------------------
-- Vue des posts prêts à afficher : compteurs, médias, auteur, mes interactions.
-- security_invoker : la RLS des tables s'applique (posts « abonnés seulement »).
-- -----------------------------------------------------------------------------
create view public.posts_details with (security_invoker = true) as
select
  p.id, p.auteur_id, p.texte, p.github_url, p.secteur, p.hashtags, p.visibilite, p.demo, p.created_at,
  (select count(*)::int from public.jaime j where j.post_id = p.id) as nb_jaime,
  (select count(*)::int from public.commentaires c where c.post_id = p.id) as nb_commentaires,
  (select count(*)::int from public.recommandations r where r.post_id = p.id) as nb_recos,
  exists (select 1 from public.jaime j where j.post_id = p.id and j.profil_id = auth.uid()) as moi_jaime,
  exists (select 1 from public.recommandations r where r.cible_id = p.auteur_id and r.auteur_id = auth.uid()) as moi_recommande,
  exists (select 1 from public.abonnements a where a.suivi_id = p.auteur_id and a.suiveur_id = auth.uid()) as moi_abonne,
  coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'type', m.type, 'chemin', m.chemin, 'couverture', m.couverture_chemin,
      'largeur', m.largeur, 'hauteur', m.hauteur, 'duree', m.duree_s) order by m.ordre)
    from public.medias m where m.post_id = p.id
  ), '[]'::jsonb) as medias,
  jsonb_build_object(
    'id', a.id, 'pseudo', a.pseudo, 'prenom', a.prenom, 'nom', a.nom, 'avatar_url', a.avatar_url,
    'statut', a.statut, 'titre', a.titre, 'eleve_verifie', a.eleve_verifie, 'etoile', a.etoile,
    'commune_nom', a.commune_nom, 'ecole_nom', e.nom, 'entreprise_nom', en.nom
  ) as auteur,
  a.lat as auteur_lat,
  a.lng as auteur_lng
from public.posts p
join public.profils a on a.id = p.auteur_id
left join public.ecoles e on e.id = a.ecole_id
left join public.entreprises en on en.id = a.entreprise_id;
grant select on public.posts_details to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Filtre commun au fil, à Explorer et à la vue plein écran.
--   p_onglet   : 'decouvrir' (tout) ou 'abonnements' (comptes suivis)
--   p_secteurs : secteurs cochés (vide = tous)
--   p_lat/p_lng/p_rayon : ville et rayon (null = toute la France)
--   p_auteur   : projets d'un profil
--   p_avec_media : vue plein écran (seulement les posts avec un média)
-- Ordre chronologique, sans aucun tri automatique.
-- -----------------------------------------------------------------------------
create or replace function public.posts_filtres(
  p_onglet text default 'decouvrir',
  p_secteurs text[] default '{}',
  p_lat double precision default null,
  p_lng double precision default null,
  p_rayon int default null,
  p_auteur uuid default null,
  p_avec_media boolean default false
)
returns setof public.posts_details
language sql
stable
security invoker
set search_path = ''
as $$
  select d.* from public.posts_details d
  where (p_onglet <> 'abonnements'
         or d.auteur_id in (select suivi_id from public.abonnements where suiveur_id = auth.uid()))
    and (cardinality(coalesce(p_secteurs, '{}')) = 0 or d.secteur = any (p_secteurs))
    and (p_lat is null or p_rayon is null
         or public.distance_km(p_lat, p_lng, d.auteur_lat, d.auteur_lng) <= p_rayon)
    and (p_auteur is null or d.auteur_id = p_auteur)
    and (not p_avec_media or jsonb_array_length(d.medias) > 0)
    and (auth.uid() is null or not exists (
      select 1 from public.blocages b
      where (b.auteur_id = auth.uid() and b.cible_id = d.auteur_id)
         or (b.cible_id = auth.uid() and b.auteur_id = d.auteur_id)));
$$;
grant execute on function public.posts_filtres(text, text[], double precision, double precision, int, uuid, boolean) to anon, authenticated;

-- Fil : 10 posts à la fois, du plus récent au plus ancien ; curseur = date du dernier post.
create or replace function public.fil(
  onglet text default 'decouvrir',
  secteurs text[] default '{}',
  lat double precision default null,
  lng double precision default null,
  rayon_km int default null,
  limite int default 10,
  curseur timestamptz default null
)
returns setof public.posts_details
language sql
stable
security invoker
set search_path = ''
as $$
  select * from public.posts_filtres(onglet, secteurs, lat, lng, rayon_km, null, false) d
  where curseur is null or d.created_at < curseur
  order by d.created_at desc, d.id desc
  limit least(greatest(limite, 1), 30);
$$;
grant execute on function public.fil(text, text[], double precision, double precision, int, int, timestamptz) to anon, authenticated;

-- Vue plein écran : post suivant (plus ancien) ou précédent (plus récent) dans le
-- même contexte. contexte = {"depuis": "fil|profil|explorer", "onglet", "secteurs",
-- "secteur", "lat", "lng", "rayon", "auteur"}.
create or replace function public.suite_regarder(contexte jsonb, post_id uuid, sens text default 'suivant')
returns uuid
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_date timestamptz;
  v_secteurs text[];
  v_resultat uuid;
begin
  select created_at into v_date from public.posts where id = post_id;
  if v_date is null then return null; end if;

  v_secteurs := coalesce(array(select jsonb_array_elements_text(contexte -> 'secteurs')), '{}');
  if nullif(contexte ->> 'secteur', '') is not null then
    v_secteurs := array[contexte ->> 'secteur'];
  end if;

  select d.id into v_resultat
  from public.posts_filtres(
    coalesce(contexte ->> 'onglet', 'decouvrir'),
    v_secteurs,
    (contexte ->> 'lat')::double precision,
    (contexte ->> 'lng')::double precision,
    (contexte ->> 'rayon')::int,
    case when contexte ->> 'depuis' = 'profil' then (contexte ->> 'auteur')::uuid end,
    true
  ) d
  where case when sens = 'precedent'
             then (d.created_at, d.id) > (v_date, post_id)
             else (d.created_at, d.id) < (v_date, post_id) end
  order by
    case when sens = 'precedent' then d.created_at end asc,
    case when sens = 'precedent' then d.id end asc,
    case when sens <> 'precedent' then d.created_at end desc,
    case when sens <> 'precedent' then d.id end desc
  limit 1;
  return v_resultat;
end;
$$;
grant execute on function public.suite_regarder(jsonb, uuid, text) to anon, authenticated;
