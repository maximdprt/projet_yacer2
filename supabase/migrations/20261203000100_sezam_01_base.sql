-- =============================================================================
-- Sezam, migration 1 : secteurs, réglages du classement, écoles, entreprises,
-- profils, admins d'école, demandes de certification, inscription, présence.
-- RLS sur chaque table dès sa création. Noms en français sans accents.
--
-- Organisation des fonctions :
--  - schéma « prive » (non exposé par l'API) : fonctions SECURITY DEFINER ;
--  - schéma « public » : petites enveloppes SECURITY INVOKER appelées par l'app
--    avec supabase.rpc() (recommandation des conseillers de sécurité Supabase).
-- =============================================================================

create schema if not exists prive;
revoke all on schema prive from public;
grant usage on schema prive to anon, authenticated, service_role;

-- Vrai pour le service_role et dans une fonction SECURITY DEFINER ; faux pour un
-- appel direct d'un membre (authenticated) ou d'un visiteur (anon).
create or replace function public.contexte_confiance()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user not in ('authenticated', 'anon');
$$;

-- Distance en km entre deux points (formule de haversine). Même formule en TypeScript
-- dans lib/regles/classement.ts.
create or replace function public.distance_km(lat1 double precision, lng1 double precision,
                                              lat2 double precision, lng2 double precision)
returns double precision
language sql
immutable
set search_path = ''
as $$
  select case when lat1 is null or lng1 is null or lat2 is null or lng2 is null then null else
    2 * 6371 * asin(sqrt(
      power(sin(radians(lat2 - lat1) / 2), 2)
      + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
    ))
  end;
$$;

-- -----------------------------------------------------------------------------
-- Secteurs (les 8 tuiles d'Explorer) et leurs secteurs voisins
-- -----------------------------------------------------------------------------
create table public.secteurs (
  code text primary key check (code ~ '^[a-z0-9-]{2,30}$'),
  nom text not null,
  voisins text[] not null default '{}',
  ordre int not null default 0
);
alter table public.secteurs enable row level security;
revoke all on public.secteurs from anon, authenticated;
grant select on public.secteurs to anon, authenticated;
create policy secteurs_lecture on public.secteurs for select using (true);

insert into public.secteurs (code, nom, voisins, ordre) values
  ('jeux-video',    'Jeux vidéo',     '{3d-motion,mobile}',          1),
  ('cybersecurite', 'Cybersécurité',  '{reseaux,web}',               2),
  ('web',           'Web',            '{mobile,data-ia,cybersecurite}', 3),
  ('data-ia',       'Data et IA',     '{web,robotique}',             4),
  ('3d-motion',     '3D et Motion',   '{jeux-video}',                5),
  ('reseaux',       'Réseaux',        '{cybersecurite,robotique}',   6),
  ('mobile',        'Mobile',         '{web,jeux-video}',            7),
  ('robotique',     'Robotique',      '{data-ia,reseaux}',           8);

-- -----------------------------------------------------------------------------
-- Poids du classement (section 6), affichés sur /comment-ca-marche
-- -----------------------------------------------------------------------------
create table public.reglages_classement (
  cle text primary key,
  valeur double precision not null,
  libelle text not null,
  ordre int not null default 0
);
alter table public.reglages_classement enable row level security;
revoke all on public.reglages_classement from anon, authenticated;
grant select on public.reglages_classement to anon, authenticated;
create policy reglages_lecture on public.reglages_classement for select using (true);

insert into public.reglages_classement (cle, valeur, libelle, ordre) values
  ('secteur',        30,   'Secteur identique',                                        1),
  ('secteur_voisin', 10,   'Secteur voisin',                                           2),
  ('distance',       20,   'Distance à l''intérieur du rayon de mobilité (dégressif)', 3),
  ('disponibilite',  15,   'Disponibilité compatible avec la date de début',           4),
  ('recos',          20,   'Recommandations dans le secteur',                          5),
  ('recos_plafond',  1000, 'Nombre de recommandations pour atteindre le plafond',      6),
  ('activite',       10,   'Activité de moins de 30 jours',                            7),
  ('complet',        5,    'Profil complet (CV, GitHub, au moins 1 projet)',           8);

-- -----------------------------------------------------------------------------
-- Écoles
-- -----------------------------------------------------------------------------
create table public.ecoles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  nom text not null check (char_length(nom) between 2 and 120),
  ville text check (char_length(ville) <= 120),
  logo_url text,
  description text check (char_length(description) <= 2000),
  formations text[] not null default '{}',
  -- Code du lien /rejoindre/<code> : jamais lisible publiquement.
  code_invitation text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  demo boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.ecoles enable row level security;
revoke all on public.ecoles from anon, authenticated;
grant select (id, slug, nom, ville, logo_url, description, formations, demo, created_at) on public.ecoles to anon, authenticated;
create policy ecoles_lecture on public.ecoles for select using (true);

-- -----------------------------------------------------------------------------
-- Entreprises
-- -----------------------------------------------------------------------------
create table public.entreprises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  nom text not null check (char_length(nom) between 2 and 120),
  logo_url text,
  description text check (char_length(description) <= 3000),
  site text check (site is null or site ~ '^https://'),
  secteurs text[] not null default '{}',
  villes text[] not null default '{}',
  demo boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.entreprises enable row level security;
revoke all on public.entreprises from anon, authenticated;
grant select on public.entreprises to anon, authenticated;
create policy entreprises_lecture on public.entreprises for select using (true);

-- -----------------------------------------------------------------------------
-- Profils (un par compte)
-- -----------------------------------------------------------------------------
create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  type text not null default 'membre' check (type in ('membre', 'entreprise_admin', 'ecole_admin')),
  statut text not null default 'etudiant' check (statut in ('etudiant', 'pro')),
  pseudo text not null unique check (pseudo ~ '^[a-z0-9][a-z0-9_.-]{2,29}$'),
  prenom text not null check (char_length(prenom) between 1 and 60),
  nom text not null check (char_length(nom) between 1 and 60),
  accroche text check (char_length(accroche) <= 160),
  titre text check (char_length(titre) <= 120),
  avatar_url text,
  ecole_id uuid references public.ecoles (id) on delete set null,
  formation text check (char_length(formation) <= 120),
  eleve_verifie boolean not null default false,
  entreprise_id uuid references public.entreprises (id) on delete set null,
  -- Commune (geo.api.gouv.fr) : coordonnées du centre de la commune, jamais l'adresse.
  commune_insee text check (commune_insee ~ '^[0-9AB]{5}$'),
  commune_nom text check (char_length(commune_nom) <= 120),
  code_postal text check (code_postal ~ '^[0-9]{5}$'),
  departement text check (char_length(departement) <= 80),
  region text check (char_length(region) <= 80),
  lat double precision,
  lng double precision,
  mobilite_km int not null default 30 check (mobilite_km between 0 and 1000),
  regions_acceptees text[] not null default '{}',
  teletravail_ok boolean not null default false,
  recherche_contrats text[] not null default '{}'
    check (recherche_contrats <@ array['alternance', 'stage', 'cdi']),
  rythme text check (char_length(rythme) <= 80),
  disponibilite date,
  secteurs text[] not null default '{}' check (cardinality(secteurs) <= 3),
  competences text[] not null default '{}' check (cardinality(competences) <= 20),
  github_pseudo text check (github_pseudo ~ '^[A-Za-z0-9-]{1,39}$'),
  portfolio_url text check (portfolio_url is null or portfolio_url ~ '^https://'),
  -- Lien vers un CV en ligne (https), ou CV de démo statique (/demo/cv/…).
  cv_url text check (cv_url is null or cv_url ~ '^(https://|/demo/cv/)'),
  cv_chemin text,
  visible_recruteurs boolean not null default true,
  afficher_en_ligne boolean not null default true,
  lecture_auto boolean not null default true,
  vu_en_ligne_at timestamptz,
  -- Compteurs tenus à jour par les triggers des recommandations (migration 2).
  nb_recos int not null default 0,
  recos_par_secteur jsonb not null default '{}',
  -- Démo seulement : recommandations « historiques » (voir DECISIONS.md).
  recos_base jsonb not null default '{}',
  etoile boolean not null default false,
  consentement_at timestamptz,
  demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index profils_ecole_idx on public.profils (ecole_id);
create index profils_entreprise_idx on public.profils (entreprise_id);

alter table public.profils enable row level security;
revoke all on public.profils from anon, authenticated;
-- Tout est public sauf : vu_en_ligne_at (présence : rpc presences), cv_chemin (CV privé),
-- consentement_at et recos_base.
grant select (
  id, type, statut, pseudo, prenom, nom, accroche, titre, avatar_url, ecole_id, formation, eleve_verifie,
  entreprise_id, commune_insee, commune_nom, code_postal, departement, region, lat, lng, mobilite_km,
  regions_acceptees, teletravail_ok, recherche_contrats, rythme, disponibilite, secteurs, competences,
  github_pseudo, portfolio_url, cv_url, visible_recruteurs, afficher_en_ligne, lecture_auto,
  nb_recos, recos_par_secteur, etoile, demo, created_at
) on public.profils to anon, authenticated;
grant update (
  statut, pseudo, prenom, nom, accroche, titre, avatar_url, formation, commune_insee, commune_nom, code_postal,
  departement, region, lat, lng, mobilite_km, regions_acceptees, teletravail_ok, recherche_contrats,
  rythme, disponibilite, secteurs, competences, github_pseudo, portfolio_url, cv_url, cv_chemin,
  visible_recruteurs, afficher_en_ligne, lecture_auto
) on public.profils to authenticated;

create policy profils_lecture on public.profils for select using (true);
create policy profils_mise_a_jour on public.profils
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Garde-fou : le CV déposé doit être dans le dossier du membre.
create or replace function public.verifier_profil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.cv_chemin is not null and split_part(new.cv_chemin, '/', 1) <> new.id::text then
    raise exception 'Chemin de CV invalide.';
  end if;
  return new;
end;
$$;
create trigger profils_verification before insert or update on public.profils
  for each row execute function public.verifier_profil();

-- -----------------------------------------------------------------------------
-- Admins d'école
-- -----------------------------------------------------------------------------
create table public.ecole_admins (
  ecole_id uuid not null references public.ecoles (id) on delete cascade,
  profil_id uuid not null references public.profils (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (ecole_id, profil_id)
);
alter table public.ecole_admins enable row level security;
revoke all on public.ecole_admins from anon, authenticated;
grant select on public.ecole_admins to authenticated;
create policy ecole_admins_lecture on public.ecole_admins for select to authenticated using (true);

create or replace function prive.est_admin_ecole(e uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.ecole_admins where ecole_id = e and profil_id = auth.uid());
$$;

-- Entreprise dont le membre connecté est recruteur (ou null).
create or replace function prive.mon_entreprise()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select entreprise_id from public.profils where id = auth.uid();
$$;

grant update (nom, ville, logo_url, description, formations) on public.ecoles to authenticated;
create policy ecoles_modification on public.ecoles
  for update to authenticated using (prive.est_admin_ecole(id)) with check (prive.est_admin_ecole(id));

grant update (nom, logo_url, description, site, secteurs, villes) on public.entreprises to authenticated;
create policy entreprises_modification on public.entreprises
  for update to authenticated using (id = prive.mon_entreprise()) with check (id = prive.mon_entreprise());

-- -----------------------------------------------------------------------------
-- Demandes de certification : un élève dit appartenir à une école
-- -----------------------------------------------------------------------------
create table public.demandes_ecole (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.profils (id) on delete cascade,
  ecole_id uuid not null references public.ecoles (id) on delete cascade,
  statut text not null default 'a_valider' check (statut in ('a_valider', 'certifie', 'refuse')),
  created_at timestamptz not null default now(),
  unique (eleve_id, ecole_id)
);
alter table public.demandes_ecole enable row level security;
revoke all on public.demandes_ecole from anon, authenticated;
grant select on public.demandes_ecole to authenticated;
create policy demandes_lecture on public.demandes_ecole for select to authenticated
  using (eleve_id = auth.uid() or prive.est_admin_ecole(ecole_id));

-- -----------------------------------------------------------------------------
-- Protection des colonnes sensibles du profil (type, école, certification,
-- entreprise, compteurs, étoile, démo) : modifiables seulement par les fonctions.
-- -----------------------------------------------------------------------------
create or replace function public.proteger_profil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.contexte_confiance() then
    return new;
  end if;
  new.type := old.type;
  new.ecole_id := old.ecole_id;
  new.eleve_verifie := old.eleve_verifie;
  new.entreprise_id := old.entreprise_id;
  new.nb_recos := old.nb_recos;
  new.recos_par_secteur := old.recos_par_secteur;
  new.recos_base := old.recos_base;
  new.etoile := old.etoile;
  new.consentement_at := old.consentement_at;
  new.vu_en_ligne_at := old.vu_en_ligne_at;
  new.demo := old.demo;
  return new;
end;
$$;
create trigger profils_protection before update on public.profils
  for each row execute function public.proteger_profil();

-- -----------------------------------------------------------------------------
-- Inscription : le profil est créé à partir des métadonnées du formulaire.
--  type = membre             : étudiant ou en poste ; ecole_id → demande de certification ;
--                              ecole_code (lien d'invitation) → rattaché et certifié.
--  type = entreprise_admin   : crée la page entreprise (nom saisi) et en devient recruteur.
--  type = ecole_admin        : crée la page école (nom saisi) et en devient admin.
-- -----------------------------------------------------------------------------
create or replace function prive.slug_libre(p_table text, p_texte text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_base text;
  v_slug text;
  n int := 1;
  v_existe boolean;
begin
  v_base := lower(regexp_replace(
    translate(coalesce(p_texte, ''), 'àâäéèêëîïôöùûüçÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ', 'aaaeeeeiioouuucAAAEEEEIIOOUUUC'),
    '[^a-zA-Z0-9]+', '-', 'g'));
  v_base := left(trim(both '-' from v_base), 50);
  if char_length(v_base) < 2 then v_base := 'page-' || v_base; end if;
  v_slug := v_base;
  loop
    execute format('select exists (select 1 from public.%I where slug = $1)', p_table) into v_existe using v_slug;
    exit when not v_existe;
    n := n + 1;
    v_slug := v_base || '-' || n;
  end loop;
  return v_slug;
end;
$$;
revoke execute on function prive.slug_libre(text, text) from public, anon, authenticated;

create or replace function prive.creer_profil_inscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}');
  v_prenom text := coalesce(nullif(trim(m ->> 'prenom'), ''), split_part(new.email, '@', 1));
  v_nom text := coalesce(nullif(trim(m ->> 'nom'), ''), '-');
  v_type text := case when m ->> 'type' in ('membre', 'entreprise_admin', 'ecole_admin') then m ->> 'type' else 'membre' end;
  v_statut text := case when m ->> 'statut' = 'pro' then 'pro' else 'etudiant' end;
  v_base text;
  v_pseudo text;
  v_ecole uuid;
  v_certifie boolean := false;
  v_entreprise uuid;
  n int := 1;
begin
  -- Les comptes de démo créés par le seed ont déjà leur profil.
  if m ? 'seed' then
    return new;
  end if;

  -- Pseudo lisible et unique : prenom.nom, puis prenom.nom2…
  v_base := lower(regexp_replace(
    translate(v_prenom || '.' || v_nom, 'àâäéèêëîïôöùûüçÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ', 'aaaeeeeiioouuucAAAEEEEIIOOUUUC'),
    '[^a-zA-Z0-9.]+', '', 'g'));
  v_base := left(trim(both '.' from v_base), 26);
  if char_length(v_base) < 3 then v_base := 'membre' || v_base; end if;
  v_pseudo := v_base;
  while exists (select 1 from public.profils where pseudo = v_pseudo) loop
    n := n + 1;
    v_pseudo := v_base || n;
  end loop;

  if v_type = 'membre' then
    if nullif(m ->> 'ecole_code', '') is not null then
      select id into v_ecole from public.ecoles where code_invitation = upper(trim(m ->> 'ecole_code'));
      v_certifie := v_ecole is not null;
    elsif nullif(m ->> 'ecole_id', '') is not null then
      select id into v_ecole from public.ecoles where id = (m ->> 'ecole_id')::uuid;
    end if;
  elsif v_type = 'entreprise_admin' then
    insert into public.entreprises (slug, nom)
    values (prive.slug_libre('entreprises', coalesce(nullif(m ->> 'organisation', ''), v_nom)),
            left(coalesce(nullif(trim(m ->> 'organisation'), ''), 'Mon entreprise'), 120))
    returning id into v_entreprise;
    v_statut := 'pro';
  elsif v_type = 'ecole_admin' then
    insert into public.ecoles (slug, nom)
    values (prive.slug_libre('ecoles', coalesce(nullif(m ->> 'organisation', ''), v_nom)),
            left(coalesce(nullif(trim(m ->> 'organisation'), ''), 'Mon école'), 120))
    returning id into v_ecole;
    v_statut := 'pro';
  end if;

  insert into public.profils (
    id, type, statut, pseudo, prenom, nom, titre, ecole_id, eleve_verifie, entreprise_id,
    recherche_contrats, secteurs, consentement_at
  ) values (
    new.id, v_type, v_statut, v_pseudo, left(v_prenom, 60), left(v_nom, 60),
    left(nullif(m ->> 'titre', ''), 120),
    case when v_type = 'membre' then v_ecole else null end,
    v_certifie,
    v_entreprise,
    coalesce(array(select jsonb_array_elements_text(m -> 'recherche_contrats')), '{}'),
    coalesce(array(select jsonb_array_elements_text(m -> 'secteurs')), '{}'),
    case when m ? 'consentement' then now() else null end
  );

  if v_type = 'ecole_admin' then
    insert into public.ecole_admins (ecole_id, profil_id) values (v_ecole, new.id);
  elsif v_type = 'membre' and v_ecole is not null then
    insert into public.demandes_ecole (eleve_id, ecole_id, statut)
    values (new.id, v_ecole, case when v_certifie then 'certifie' else 'a_valider' end);
  end if;
  return new;
end;
$$;

create trigger inscription_creer_profil
  after insert on auth.users
  for each row execute function prive.creer_profil_inscription();

-- Un membre déclare son école depuis « Modifier le profil » : demande à certifier.
create or replace function prive.declarer_ecole(p_ecole uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise.'; end if;
  update public.profils
     set ecole_id = p_ecole,
         eleve_verifie = coalesce(p_ecole is not null and exists (
           select 1 from public.demandes_ecole where eleve_id = auth.uid() and ecole_id = p_ecole and statut = 'certifie'), false)
   where id = auth.uid() and type = 'membre' and ecole_id is distinct from p_ecole;
  if p_ecole is not null then
    insert into public.demandes_ecole (eleve_id, ecole_id) values (auth.uid(), p_ecole)
    on conflict (eleve_id, ecole_id) do nothing;
  end if;
end;
$$;
revoke execute on function prive.declarer_ecole(uuid) from public, anon;
grant execute on function prive.declarer_ecole(uuid) to authenticated;

-- Un membre déjà inscrit ouvre un lien d'invitation : rattaché et certifié.
create or replace function prive.rejoindre_ecole(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ecole uuid;
begin
  if auth.uid() is null then raise exception 'Connexion requise.'; end if;
  select id into v_ecole from public.ecoles where code_invitation = upper(trim(p_code));
  if v_ecole is null then raise exception 'Lien d''invitation inconnu.'; end if;
  update public.profils set ecole_id = v_ecole, eleve_verifie = true where id = auth.uid() and type = 'membre';
  insert into public.demandes_ecole (eleve_id, ecole_id, statut) values (auth.uid(), v_ecole, 'certifie')
  on conflict (eleve_id, ecole_id) do update set statut = 'certifie';
  return v_ecole;
end;
$$;
revoke execute on function prive.rejoindre_ecole(text) from public, anon;
grant execute on function prive.rejoindre_ecole(text) to authenticated;

-- Page /rejoindre/<code> : nom de l'école, sans exposer les codes.
create or replace function prive.ecole_par_code(p_code text)
returns table (id uuid, nom text, ville text, logo_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select id, nom, ville, logo_url from public.ecoles where code_invitation = upper(trim(p_code));
$$;
grant execute on function prive.ecole_par_code(text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Présence en ligne (point noir dans la messagerie)
-- -----------------------------------------------------------------------------
create or replace function prive.marquer_en_ligne()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profils set vu_en_ligne_at = now() where id = auth.uid();
$$;
revoke execute on function prive.marquer_en_ligne() from public, anon;
grant execute on function prive.marquer_en_ligne() to authenticated;

create or replace function prive.presences(p_ids uuid[])
returns table (id uuid, vu_en_ligne_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.vu_en_ligne_at from public.profils p
  where p.id = any (p_ids) and p.afficher_en_ligne and auth.uid() is not null;
$$;
revoke execute on function prive.presences(uuid[]) from public, anon;
grant execute on function prive.presences(uuid[]) to authenticated;

-- -----------------------------------------------------------------------------
-- Enveloppes publiques
-- -----------------------------------------------------------------------------
create or replace function public.declarer_ecole(p_ecole uuid)
returns void language sql security invoker set search_path = ''
as $$ select prive.declarer_ecole(p_ecole) $$;
revoke execute on function public.declarer_ecole(uuid) from public;
grant execute on function public.declarer_ecole(uuid) to authenticated;

create or replace function public.rejoindre_ecole(p_code text)
returns uuid language sql security invoker set search_path = ''
as $$ select prive.rejoindre_ecole(p_code) $$;
revoke execute on function public.rejoindre_ecole(text) from public;
grant execute on function public.rejoindre_ecole(text) to authenticated;

create or replace function public.ecole_par_code(p_code text)
returns table (id uuid, nom text, ville text, logo_url text) language sql security invoker set search_path = ''
as $$ select * from prive.ecole_par_code(p_code) $$;
revoke execute on function public.ecole_par_code(text) from public;
grant execute on function public.ecole_par_code(text) to anon, authenticated;

create or replace function public.marquer_en_ligne()
returns void language sql security invoker set search_path = ''
as $$ select prive.marquer_en_ligne() $$;
revoke execute on function public.marquer_en_ligne() from public;
grant execute on function public.marquer_en_ligne() to authenticated;

create or replace function public.presences(p_ids uuid[])
returns table (id uuid, vu_en_ligne_at timestamptz) language sql security invoker set search_path = ''
as $$ select * from prive.presences(p_ids) $$;
revoke execute on function public.presences(uuid[]) from public;
grant execute on function public.presences(uuid[]) to authenticated;
