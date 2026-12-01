-- =============================================================================
-- Sezam, migration 4 : offres, candidatures, offres enregistrées, recruteurs,
-- et le classement de la section 6 (règles fixes et publiques, sans IA).
-- La même règle existe en TypeScript pur : lib/regles/classement.ts.
-- =============================================================================

create table public.offres (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises (id) on delete cascade,
  auteur_id uuid references public.profils (id) on delete set null,
  titre text not null check (char_length(titre) between 3 and 120),
  type text not null check (type in ('alternance', 'stage', 'cdi')),
  secteur text references public.secteurs (code),
  commune_insee text check (commune_insee ~ '^[0-9AB]{5}$'),
  commune_nom text check (char_length(commune_nom) <= 120),
  code_postal text,
  departement text,
  region text,
  lat double precision,
  lng double precision,
  mode text not null default 'site' check (mode in ('site', 'hybride', 'teletravail')),
  duree_mois int check (duree_mois between 1 and 60),
  debut date,
  niveau text check (char_length(niveau) <= 60),
  description text check (char_length(description) <= 5000),
  technologies text[] not null default '{}' check (cardinality(technologies) <= 15),
  statut text not null default 'ouverte' check (statut in ('ouverte', 'pause', 'close')),
  demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index offres_entreprise_idx on public.offres (entreprise_id, created_at desc);
create index offres_statut_idx on public.offres (statut, created_at desc);

alter table public.offres enable row level security;
revoke all on public.offres from anon, authenticated;
grant select on public.offres to anon, authenticated;
grant insert (entreprise_id, auteur_id, titre, type, secteur, commune_insee, commune_nom, code_postal, departement,
              region, lat, lng, mode, duree_mois, debut, niveau, description, technologies, statut)
  on public.offres to authenticated;
grant update (titre, type, secteur, commune_insee, commune_nom, code_postal, departement, region, lat, lng, mode,
              duree_mois, debut, niveau, description, technologies, statut)
  on public.offres to authenticated;
-- Les offres clôturées ne sont visibles que par les recruteurs de l'entreprise.
create policy offres_lecture on public.offres for select
  using (statut <> 'close' or entreprise_id = prive.mon_entreprise());
create policy offres_creation on public.offres for insert to authenticated
  with check (entreprise_id = prive.mon_entreprise() and auteur_id = auth.uid());
create policy offres_modif on public.offres for update to authenticated
  using (entreprise_id = prive.mon_entreprise()) with check (entreprise_id = prive.mon_entreprise());

create table public.candidatures (
  id uuid primary key default gen_random_uuid(),
  offre_id uuid not null references public.offres (id) on delete cascade,
  membre_id uuid not null references public.profils (id) on delete cascade,
  message text check (char_length(message) <= 500),
  statut text not null default 'envoyee'
    check (statut in ('envoyee', 'vue', 'discussion', 'entretien', 'retenue', 'non_retenue')),
  created_at timestamptz not null default now(),
  maj_at timestamptz not null default now(),
  unique (offre_id, membre_id)
);
create index candidatures_membre_idx on public.candidatures (membre_id, created_at desc);

create or replace function prive.recruteur_de_offre(p_offre uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.offres o
                 where o.id = p_offre and o.entreprise_id = prive.mon_entreprise());
$$;

alter table public.candidatures enable row level security;
revoke all on public.candidatures from anon, authenticated;
grant select on public.candidatures to authenticated;
grant insert (offre_id, membre_id, message) on public.candidatures to authenticated;
grant update (statut) on public.candidatures to authenticated;
create policy candidatures_lecture on public.candidatures for select to authenticated
  using (membre_id = auth.uid() or prive.recruteur_de_offre(offre_id));
create policy candidatures_envoi on public.candidatures for insert to authenticated
  with check (membre_id = auth.uid()
              and exists (select 1 from public.offres o where o.id = offre_id and o.statut = 'ouverte'));
-- Seuls les recruteurs de l'entreprise changent le statut.
create policy candidatures_statut on public.candidatures for update to authenticated
  using (prive.recruteur_de_offre(offre_id)) with check (prive.recruteur_de_offre(offre_id));

create or replace function public.preparer_candidature()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not public.contexte_confiance() then
      new.statut := 'envoyee';
      new.created_at := now();
      new.maj_at := now();
    end if;
  elsif new.statut is distinct from old.statut then
    new.maj_at := now();
  end if;
  return new;
end;
$$;
create trigger candidatures_preparation before insert or update on public.candidatures
  for each row execute function public.preparer_candidature();

-- Le candidat est prévenu de chaque changement de statut ; les recruteurs, des nouvelles candidatures.
create or replace function prive.notif_candidature() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (profil_id, type, acteur_id, ref_id, detail)
    select p.id, 'nouvelle_candidature', new.membre_id, new.id, o.titre
    from public.offres o join public.profils p on p.entreprise_id = o.entreprise_id
    where o.id = new.offre_id and p.id <> new.membre_id;
  elsif new.statut is distinct from old.statut and new.statut <> 'envoyee' then
    perform prive.notifier(new.membre_id, 'candidature', auth.uid(), new.id, new.statut);
  end if;
  return null;
end; $$;
create trigger candidatures_notif after insert or update of statut on public.candidatures
  for each row execute function prive.notif_candidature();

create table public.offres_enregistrees (
  membre_id uuid not null references public.profils (id) on delete cascade,
  offre_id uuid not null references public.offres (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (membre_id, offre_id)
);
alter table public.offres_enregistrees enable row level security;
revoke all on public.offres_enregistrees from anon, authenticated;
grant select, insert (membre_id, offre_id), delete on public.offres_enregistrees to authenticated;
create policy enregistrees_mes on public.offres_enregistrees for select to authenticated using (membre_id = auth.uid());
create policy enregistrees_ajout on public.offres_enregistrees for insert to authenticated with check (membre_id = auth.uid());
create policy enregistrees_retrait on public.offres_enregistrees for delete to authenticated using (membre_id = auth.uid());

-- CV : lisible par son propriétaire et par les recruteurs des offres où il a postulé.
create policy sezam_cv_recruteurs on storage.objects for select to authenticated
  using (bucket_id = 'cv' and exists (
    select 1 from public.candidatures c join public.offres o on o.id = c.offre_id
    where c.membre_id::text = (storage.foldername(name))[1] and o.entreprise_id = prive.mon_entreprise()));

-- =============================================================================
-- Classement (section 6)
-- =============================================================================

-- Poids (table reglages_classement) sous forme d'objet JSON.
create or replace function prive.poids()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(cle, valeur), '{}') from public.reglages_classement;
$$;

-- Critères d'un membre utilisés par le classement : uniquement professionnels.
-- actif : post, commentaire ou connexion de moins de 30 jours ;
-- complet : CV, GitHub et au moins 1 projet.
create or replace function prive.criteres_membre(p_membre uuid)
returns table (
  id uuid, secteurs text[], lat double precision, lng double precision, mobilite_km int,
  regions_acceptees text[], recherche_contrats text[], disponibilite date, recos_par_secteur jsonb,
  actif boolean, complet boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.secteurs, p.lat, p.lng, p.mobilite_km, p.regions_acceptees, p.recherche_contrats,
         p.disponibilite, p.recos_par_secteur,
         (p.vu_en_ligne_at > now() - interval '30 days'
          or exists (select 1 from public.posts where auteur_id = p.id and created_at > now() - interval '30 days')
          or exists (select 1 from public.commentaires where auteur_id = p.id and created_at > now() - interval '30 days')),
         ((p.cv_url is not null or p.cv_chemin is not null) and p.github_pseudo is not null
          and exists (select 1 from public.posts where auteur_id = p.id))
  from public.profils p where p.id = p_membre;
$$;
revoke execute on function prive.criteres_membre(uuid) from public, anon, authenticated;

-- Évalue un membre face à une offre (ou à une recherche de talents).
-- Renvoie : éliminé ou non, score de 0 à 100, raisons affichées, distance.
create or replace function prive.evaluer(
  p_membre uuid,
  o_secteur text, o_lat double precision, o_lng double precision, o_region text,
  o_mode text, o_type text, o_debut date,
  appliquer_filtres boolean default true,
  out eliminee boolean, out score double precision, out raisons text[], out distance double precision
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  w jsonb := prive.poids();
  m record;
  v_voisin boolean;
  v_nom_secteur text;
  v_rayon int;
  v_n int;
  v_mois text[] := array['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
begin
  eliminee := false;
  score := 0;
  raisons := '{}';
  select * into m from prive.criteres_membre(p_membre);
  if m.id is null then eliminee := true; return; end if;

  distance := public.distance_km(m.lat, m.lng, o_lat, o_lng);
  v_rayon := coalesce(m.mobilite_km, 30);

  -- Filtres éliminatoires
  if appliquer_filtres then
    if o_type is not null and cardinality(m.recherche_contrats) > 0 and not (o_type = any (m.recherche_contrats)) then
      eliminee := true;
    end if;
    if o_mode <> 'teletravail' and distance is not null and distance > v_rayon
       and not (o_region is not null and o_region = any (m.regions_acceptees)) then
      eliminee := true;
    end if;
  end if;

  -- 1. Secteur
  if o_secteur is not null then
    select nom into v_nom_secteur from public.secteurs where code = o_secteur;
    if o_secteur = any (m.secteurs) then
      score := score + (w ->> 'secteur')::double precision;
      raisons := raisons || v_nom_secteur;
    else
      select exists (select 1 from public.secteurs s where s.code = any (m.secteurs) and o_secteur = any (s.voisins))
        into v_voisin;
      if v_voisin then
        score := score + (w ->> 'secteur_voisin')::double precision;
        raisons := raisons || (v_nom_secteur || ' (voisin)');
      end if;
    end if;
  end if;

  -- 2. Distance
  if o_mode = 'teletravail' then
    score := score + (w ->> 'distance')::double precision;
    raisons := raisons || 'Télétravail'::text;
  elsif distance is not null and distance <= v_rayon then
    score := score + (w ->> 'distance')::double precision * (1 - distance / greatest(v_rayon, 1));
    raisons := raisons || (case when distance < 1 then '< 1 km' else round(distance::numeric)::int || ' km' end);
  end if;

  -- 3. Type de contrat (raison affichée, pas de points : c'est un filtre)
  if o_type is not null and o_type = any (m.recherche_contrats) then
    raisons := raisons || (case o_type when 'alternance' then 'Alternance' when 'stage' then 'Stage' else 'CDI' end);
  end if;

  -- 4. Disponibilité
  if m.disponibilite is not null and o_debut is not null and m.disponibilite <= o_debut then
    score := score + (w ->> 'disponibilite')::double precision;
    raisons := raisons || (case when m.disponibilite <= current_date then 'Dispo maintenant'
                                else 'Dispo ' || v_mois[extract(month from m.disponibilite)::int] end);
  end if;

  -- 5. Recommandations dans le secteur : min(1, log10(1 + n) / log10(plafond))
  if o_secteur is not null then
    v_n := coalesce((m.recos_par_secteur ->> o_secteur)::int, 0);
    if v_n > 0 then
      score := score + (w ->> 'recos')::double precision
               * least(1, log(1 + v_n) / log(greatest((w ->> 'recos_plafond')::double precision, 10)));
      raisons := raisons || (v_n || ' recos en ' || v_nom_secteur);
    end if;
  end if;

  -- 6. Activité récente et 7. profil complet
  if m.actif then score := score + (w ->> 'activite')::double precision; end if;
  if m.complet then score := score + (w ->> 'complet')::double precision; end if;

  score := round(score::numeric, 4)::double precision;
end;
$$;
revoke execute on function prive.evaluer(uuid, text, double precision, double precision, text, text, text, date, boolean) from public, anon, authenticated;

-- « Faites pour moi » : les offres ouvertes classées pour le membre connecté.
-- Le score n'est pas renvoyé (jamais affiché à l'étudiant) : seulement le rang et les raisons.
-- filtres = {"type", "secteur", "lat", "lng", "rayon"}
create or replace function prive.classer_offres(filtres jsonb default '{}')
returns table (offre_id uuid, rang int, raisons text[], distance_km double precision)
language sql
stable
security definer
set search_path = ''
as $$
  with evaluees as (
    select o.id, o.created_at, e.*
    from public.offres o
    cross join lateral prive.evaluer(auth.uid(), o.secteur, o.lat, o.lng, o.region, o.mode, o.type, o.debut, true) e
    where o.statut = 'ouverte' and auth.uid() is not null
      and (nullif(filtres ->> 'type', '') is null or o.type = filtres ->> 'type')
      and (nullif(filtres ->> 'secteur', '') is null or o.secteur = filtres ->> 'secteur')
      and (nullif(filtres ->> 'lat', '') is null or nullif(filtres ->> 'rayon', '') is null or o.mode = 'teletravail'
           or public.distance_km((filtres ->> 'lat')::double precision, (filtres ->> 'lng')::double precision, o.lat, o.lng)
              <= (filtres ->> 'rayon')::int)
  )
  select id, (row_number() over (order by score desc, created_at desc, id))::int, raisons, distance
  from evaluees where not eliminee
  order by 2;
$$;
revoke execute on function prive.classer_offres(jsonb) from public, anon;
grant execute on function prive.classer_offres(jsonb) to authenticated;

-- Candidatures d'une offre classées « les plus adaptées » (pour les recruteurs).
-- Aucun candidat n'est écarté : le classement aide, le recruteur décide.
create or replace function prive.classer_candidats(p_offre uuid)
returns table (candidature_id uuid, membre_id uuid, rang int, raisons text[], distance_km double precision)
language sql
stable
security definer
set search_path = ''
as $$
  with evalues as (
    select c.id, c.membre_id, c.created_at, e.*
    from public.candidatures c
    join public.offres o on o.id = c.offre_id
    cross join lateral prive.evaluer(c.membre_id, o.secteur, o.lat, o.lng, o.region, o.mode, o.type, o.debut, false) e
    where c.offre_id = p_offre and prive.recruteur_de_offre(p_offre)
  )
  select id, membre_id, (row_number() over (order by score desc, created_at asc, id))::int, raisons, distance
  from evalues order by 3;
$$;
revoke execute on function prive.classer_candidats(uuid) from public, anon;
grant execute on function prive.classer_candidats(uuid) to authenticated;

-- Recherche de talents (recruteurs seulement) : membres visibles des recruteurs,
-- filtrés puis classés avec la même règle. filtres = {"secteur", "lat", "lng",
-- "rayon", "type", "disponibilite"}.
create or replace function prive.chercher_talents(filtres jsonb default '{}')
returns table (membre_id uuid, rang int, raisons text[], distance_km double precision)
language sql
stable
security definer
set search_path = ''
as $$
  with candidats as (
    select p.id, p.created_at from public.profils p
    where prive.mon_entreprise() is not null
      and p.type = 'membre' and p.visible_recruteurs and p.entreprise_id is null
      and (nullif(filtres ->> 'secteur', '') is null or (filtres ->> 'secteur') = any (p.secteurs))
      and (nullif(filtres ->> 'type', '') is null or (filtres ->> 'type') = any (p.recherche_contrats))
      and (nullif(filtres ->> 'disponibilite', '') is null or p.disponibilite is null
           or p.disponibilite <= (filtres ->> 'disponibilite')::date)
      and (nullif(filtres ->> 'lat', '') is null or nullif(filtres ->> 'rayon', '') is null
           or public.distance_km((filtres ->> 'lat')::double precision, (filtres ->> 'lng')::double precision, p.lat, p.lng)
              <= (filtres ->> 'rayon')::int)
  ),
  evalues as (
    select c.id, c.created_at, e.*
    from candidats c
    cross join lateral prive.evaluer(
      c.id, nullif(filtres ->> 'secteur', ''), (nullif(filtres ->> 'lat', ''))::double precision,
      (nullif(filtres ->> 'lng', ''))::double precision, null, 'site', nullif(filtres ->> 'type', ''),
      (nullif(filtres ->> 'disponibilite', ''))::date, false) e
  )
  select id, (row_number() over (order by score desc, created_at desc, id))::int, raisons, distance
  from evalues order by 2
  limit 60;
$$;
revoke execute on function prive.chercher_talents(jsonb) from public, anon;
grant execute on function prive.chercher_talents(jsonb) to authenticated;

-- Mes critères (pour le test qui compare le classement SQL et TypeScript).
create or replace function prive.criteres_classement_moi()
returns table (
  id uuid, secteurs text[], lat double precision, lng double precision, mobilite_km int,
  regions_acceptees text[], recherche_contrats text[], disponibilite date, recos_par_secteur jsonb,
  actif boolean, complet boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from prive.criteres_membre(auth.uid()) where auth.uid() is not null;
$$;
revoke execute on function prive.criteres_classement_moi() from public, anon;
grant execute on function prive.criteres_classement_moi() to authenticated;

-- Chiffres d'une offre (espace entreprise).
create or replace function prive.stats_offre(p_offre uuid)
returns table (nouvelles int, contactees int, entretiens int, retenues int, total int)
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) filter (where statut in ('envoyee', 'vue'))::int,
         count(*) filter (where statut = 'discussion')::int,
         count(*) filter (where statut = 'entretien')::int,
         count(*) filter (where statut = 'retenue')::int,
         count(*)::int
  from public.candidatures
  where offre_id = p_offre and prive.recruteur_de_offre(p_offre);
$$;
revoke execute on function prive.stats_offre(uuid) from public, anon;
grant execute on function prive.stats_offre(uuid) to authenticated;

-- Le recruteur ouvre le profil d'un candidat : ses candidatures « envoyée » passent à « vue ».
create or replace function prive.marquer_candidatures_vues(p_membre uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.candidatures c set statut = 'vue'
  where c.membre_id = p_membre and c.statut = 'envoyee'
    and exists (select 1 from public.offres o where o.id = c.offre_id and o.entreprise_id = prive.mon_entreprise());
$$;
revoke execute on function prive.marquer_candidatures_vues(uuid) from public, anon;
grant execute on function prive.marquer_candidatures_vues(uuid) to authenticated;

-- Un recruteur invite un autre membre (par son e-mail) à rejoindre son entreprise.
create or replace function prive.inviter_recruteur(p_email text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entreprise uuid := prive.mon_entreprise();
  v_profil uuid;
  v_actuelle uuid;
begin
  if v_entreprise is null then raise exception 'Réservé aux recruteurs.'; end if;
  select u.id into v_profil from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_profil is null then raise exception 'Aucun compte Sezam avec cet e-mail : la personne doit d''abord s''inscrire.'; end if;
  select entreprise_id into v_actuelle from public.profils where id = v_profil;
  if v_actuelle is not null and v_actuelle <> v_entreprise then
    raise exception 'Ce membre est déjà recruteur d''une autre entreprise.';
  end if;
  update public.profils set entreprise_id = v_entreprise, type = 'entreprise_admin', statut = 'pro' where id = v_profil;
  return (select prenom || ' ' || nom from public.profils where id = v_profil);
end;
$$;
revoke execute on function prive.inviter_recruteur(text) from public, anon;
grant execute on function prive.inviter_recruteur(text) to authenticated;

create or replace function prive.retirer_recruteur(p_profil uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if prive.mon_entreprise() is null then raise exception 'Réservé aux recruteurs.'; end if;
  if p_profil = auth.uid() then raise exception 'Vous ne pouvez pas vous retirer vous-même.'; end if;
  update public.profils set entreprise_id = null, type = 'membre'
  where id = p_profil and entreprise_id = prive.mon_entreprise();
end;
$$;
revoke execute on function prive.retirer_recruteur(uuid) from public, anon;
grant execute on function prive.retirer_recruteur(uuid) to authenticated;

-- Explorer : talents près d'un point (profils publics), du plus proche au plus loin.
create or replace function public.talents_proches(p_lat double precision, p_lng double precision,
                                                  p_rayon int default 50, limite int default 12)
returns table (id uuid, distance_km double precision)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.id, public.distance_km(p_lat, p_lng, p.lat, p.lng) as d
  from public.profils p
  where p.type = 'membre' and p.statut = 'etudiant' and p.lat is not null
    and (auth.uid() is null or p.id <> auth.uid())
    and public.distance_km(p_lat, p_lng, p.lat, p.lng) <= p_rayon
  order by d, p.nb_recos desc
  limit least(greatest(limite, 1), 30);
$$;
grant execute on function public.talents_proches(double precision, double precision, int, int) to anon, authenticated;

-- Entreprises qui recrutent en ce moment : nombre d'offres ouvertes et villes.
create or replace function public.entreprises_qui_recrutent(limite int default 8)
returns table (id uuid, slug text, nom text, logo_url text, nb_offres int, villes text[])
language sql
stable
security invoker
set search_path = ''
as $$
  select e.id, e.slug, e.nom, e.logo_url, count(o.id)::int,
         array_remove(array_agg(distinct o.commune_nom), null)
  from public.entreprises e join public.offres o on o.entreprise_id = e.id and o.statut = 'ouverte'
  group by e.id
  order by count(o.id) desc, e.nom
  limit least(greatest(limite, 1), 30);
$$;
grant execute on function public.entreprises_qui_recrutent(int) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Enveloppes publiques
-- -----------------------------------------------------------------------------
create or replace function public.classer_offres(filtres jsonb default '{}')
returns table (offre_id uuid, rang int, raisons text[], distance_km double precision)
language sql security invoker set search_path = ''
as $$ select * from prive.classer_offres(filtres) $$;
revoke execute on function public.classer_offres(jsonb) from public;
grant execute on function public.classer_offres(jsonb) to authenticated;

create or replace function public.classer_candidats(p_offre uuid)
returns table (candidature_id uuid, membre_id uuid, rang int, raisons text[], distance_km double precision)
language sql security invoker set search_path = ''
as $$ select * from prive.classer_candidats(p_offre) $$;
revoke execute on function public.classer_candidats(uuid) from public;
grant execute on function public.classer_candidats(uuid) to authenticated;

create or replace function public.chercher_talents(filtres jsonb default '{}')
returns table (membre_id uuid, rang int, raisons text[], distance_km double precision)
language sql security invoker set search_path = ''
as $$ select * from prive.chercher_talents(filtres) $$;
revoke execute on function public.chercher_talents(jsonb) from public;
grant execute on function public.chercher_talents(jsonb) to authenticated;

create or replace function public.criteres_classement_moi()
returns table (
  id uuid, secteurs text[], lat double precision, lng double precision, mobilite_km int,
  regions_acceptees text[], recherche_contrats text[], disponibilite date, recos_par_secteur jsonb,
  actif boolean, complet boolean
)
language sql security invoker set search_path = ''
as $$ select * from prive.criteres_classement_moi() $$;
revoke execute on function public.criteres_classement_moi() from public;
grant execute on function public.criteres_classement_moi() to authenticated;

create or replace function public.stats_offre(p_offre uuid)
returns table (nouvelles int, contactees int, entretiens int, retenues int, total int)
language sql security invoker set search_path = ''
as $$ select * from prive.stats_offre(p_offre) $$;
revoke execute on function public.stats_offre(uuid) from public;
grant execute on function public.stats_offre(uuid) to authenticated;

create or replace function public.marquer_candidatures_vues(p_membre uuid)
returns void language sql security invoker set search_path = ''
as $$ select prive.marquer_candidatures_vues(p_membre) $$;
revoke execute on function public.marquer_candidatures_vues(uuid) from public;
grant execute on function public.marquer_candidatures_vues(uuid) to authenticated;

create or replace function public.inviter_recruteur(p_email text)
returns text language sql security invoker set search_path = ''
as $$ select prive.inviter_recruteur(p_email) $$;
revoke execute on function public.inviter_recruteur(text) from public;
grant execute on function public.inviter_recruteur(text) to authenticated;

create or replace function public.retirer_recruteur(p_profil uuid)
returns void language sql security invoker set search_path = ''
as $$ select prive.retirer_recruteur(p_profil) $$;
revoke execute on function public.retirer_recruteur(uuid) from public;
grant execute on function public.retirer_recruteur(uuid) to authenticated;
