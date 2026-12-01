-- =============================================================================
-- Étape 1 : écoles, entreprises, profils (membres), administrateurs d'école.
-- Règle T3 : RLS activée sur chaque table dès sa création.
-- Convention : noms en français sans accents, clés uuid, horodatage timestamptz.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Fonction utilitaire : sommes-nous dans un contexte de confiance ?
-- Vrai pour la clé service_role et pour les fonctions SECURITY DEFINER
-- (current_user vaut alors le propriétaire, « postgres »).
-- Faux pour un appel direct d'un membre (rôle « authenticated ») ou d'un anonyme.
-- -----------------------------------------------------------------------------
create or replace function public.contexte_confiance()
returns boolean
language sql
stable
set search_path = public
as $$
  select current_user not in ('authenticated', 'anon');
$$;

-- -----------------------------------------------------------------------------
-- Écoles
-- -----------------------------------------------------------------------------
create table public.ecoles (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(nom) between 2 and 120),
  ville text check (char_length(ville) <= 80),
  -- Code secret utilisé dans le lien d'invitation de la promo (jamais lisible publiquement).
  code_invitation text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  demo boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.ecoles enable row level security;
revoke all on public.ecoles from anon, authenticated;
-- Lecture publique de toutes les colonnes SAUF code_invitation.
grant select (id, nom, ville, demo, created_at) on public.ecoles to anon, authenticated;
create policy ecoles_lecture_publique on public.ecoles for select using (true);

-- -----------------------------------------------------------------------------
-- Entreprises (fiche minimale : nom, site)
-- -----------------------------------------------------------------------------
create table public.entreprises (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(nom) between 1 and 120),
  site_url text check (site_url is null or site_url ~ '^https?://'),
  demo boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index entreprises_nom_unique on public.entreprises (lower(nom));

alter table public.entreprises enable row level security;
revoke all on public.entreprises from anon, authenticated;
grant select on public.entreprises to anon, authenticated;
create policy entreprises_lecture_publique on public.entreprises for select using (true);
-- Création uniquement côté serveur (service_role), à l'inscription d'un pro.

-- -----------------------------------------------------------------------------
-- Profils : un seul type de compte, le « membre ».
-- -----------------------------------------------------------------------------
create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudo text not null unique check (pseudo ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
  prenom text not null check (char_length(prenom) between 1 and 60),
  nom text not null check (char_length(nom) between 1 and 60),
  titre text check (char_length(titre) <= 120),
  ville text check (char_length(ville) <= 80),
  banniere_couleur text not null default 'violet'
    check (banniere_couleur in ('violet', 'corail', 'vert', 'ambre', 'rose')),
  statut text not null check (statut in ('en_recherche', 'en_alternance', 'en_poste')),
  pro_verifie boolean not null default false,
  recrute boolean not null default false,
  recherche_contrats text[] not null default '{}',
  domaines text[] not null default '{}',
  disponibilite date,
  a_propos text check (char_length(a_propos) <= 2000),
  competences text[] not null default '{}' check (cardinality(competences) <= 30),
  github_pseudo text check (github_pseudo ~ '^[A-Za-z0-9-]{1,39}$'),
  linkedin_url text check (linkedin_url is null or linkedin_url ~ '^https://'),
  portfolio_url text check (portfolio_url is null or portfolio_url ~ '^https://'),
  cv_url text check (cv_url is null or cv_url ~ '^https://'),
  ecole_id uuid references public.ecoles (id) on delete set null,
  entreprise_id uuid references public.entreprises (id) on delete set null,
  poste text check (char_length(poste) <= 120),
  visible_recruteurs boolean not null default false,
  profil_masque boolean not null default false,
  -- « Afficher mon statut en ligne » (activé par défaut, désactivable dans les réglages).
  afficher_en_ligne boolean not null default true,
  -- Mis à jour toutes les 60 s tant que l'onglet est actif (jamais exposé directement).
  vu_en_ligne_at timestamptz,
  digest_quotidien boolean not null default false,
  prefs_emails jsonb not null
    default '{"conseil": true, "reponse": true, "porte": true, "message": true, "preuve": true}',
  regles_acceptees_at timestamptz,
  derniere_activite_at timestamptz not null default now(),
  -- Date de la prévenance d'inactivité (2 ans) ; remise à null dès que le membre revient.
  inactivite_prevenue_at timestamptz,
  demo boolean not null default false,
  created_at timestamptz not null default now(),
  -- Le lien GitHub est obligatoire pour un junior.
  constraint github_obligatoire_junior check (statut = 'en_poste' or github_pseudo is not null),
  -- « Je recrute » n'a de sens que pour un membre en poste.
  constraint recrute_si_en_poste check (not recrute or statut = 'en_poste')
);

create index profils_ecole_idx on public.profils (ecole_id);
create index profils_talents_idx on public.profils (statut, visible_recruteurs, profil_masque);

alter table public.profils enable row level security;

-- Droits par colonne : cv_url, prefs_emails, profil_masque, digest, etc. ne sont
-- jamais lisibles directement (lecture de son propre profil complet : mon_profil()).
revoke all on public.profils from anon, authenticated;
grant select (
  id, pseudo, prenom, nom, titre, ville, banniere_couleur, statut, pro_verifie, recrute,
  recherche_contrats, domaines, disponibilite, a_propos, competences, github_pseudo,
  linkedin_url, portfolio_url, ecole_id, entreprise_id, poste, visible_recruteurs,
  derniere_activite_at, demo, created_at
) on public.profils to anon, authenticated;
grant insert (
  id, pseudo, prenom, nom, titre, ville, banniere_couleur, statut, recrute,
  recherche_contrats, domaines, disponibilite, a_propos, competences, github_pseudo,
  linkedin_url, portfolio_url, cv_url, entreprise_id, poste, visible_recruteurs,
  profil_masque, afficher_en_ligne, digest_quotidien, prefs_emails
) on public.profils to authenticated;
grant update (
  pseudo, prenom, nom, titre, ville, banniere_couleur, statut, recrute,
  recherche_contrats, domaines, disponibilite, a_propos, competences, github_pseudo,
  linkedin_url, portfolio_url, cv_url, entreprise_id, poste, visible_recruteurs,
  profil_masque, afficher_en_ligne, digest_quotidien, prefs_emails
) on public.profils to authenticated;

-- Un profil masqué n'est visible que par son propriétaire.
create policy profils_lecture on public.profils
  for select using (not profil_masque or id = auth.uid());
create policy profils_insertion on public.profils
  for insert to authenticated with check (id = auth.uid());
create policy profils_mise_a_jour on public.profils
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- -----------------------------------------------------------------------------
-- Trigger de protection : pro_verifie, demo, ecole_id et statut « en_alternance »
-- ne peuvent pas être posés par le membre lui-même.
-- (SECURITY INVOKER volontairement : contexte_confiance() doit voir le vrai rôle.)
-- -----------------------------------------------------------------------------
create or replace function public.proteger_profil()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.contexte_confiance() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.pro_verifie := false;
    new.demo := false;
    new.ecole_id := null;
    new.regles_acceptees_at := now();
    if new.statut = 'en_alternance' then
      raise exception 'Seule ton école peut déclarer ton alternance.';
    end if;
  else
    new.pro_verifie := old.pro_verifie;
    new.demo := old.demo;
    new.ecole_id := old.ecole_id;
    new.regles_acceptees_at := old.regles_acceptees_at;
    new.created_at := old.created_at;
    if new.statut = 'en_alternance' and old.statut <> 'en_alternance' then
      raise exception 'Seule ton école peut déclarer ton alternance.';
    end if;
  end if;
  return new;
end;
$$;

create trigger profils_protection
  before insert or update on public.profils
  for each row execute function public.proteger_profil();

-- -----------------------------------------------------------------------------
-- Vue publique : n'expose ni cv_url, ni préférences ; les profils masqués sont
-- filtrés par la RLS (security_invoker = la RLS de l'appelant s'applique).
-- -----------------------------------------------------------------------------
create view public.profils_publics with (security_invoker = true) as
select
  id, pseudo, prenom, nom, titre, ville, banniere_couleur, statut, pro_verifie, recrute,
  recherche_contrats, domaines, disponibilite, a_propos, competences, github_pseudo,
  linkedin_url, portfolio_url, ecole_id, entreprise_id, poste, derniere_activite_at,
  demo, created_at
from public.profils;

grant select on public.profils_publics to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Administrateurs d'école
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
-- Un admin voit sa propre ligne (pour savoir s'il a accès à l'espace école).
create policy ecole_admins_lecture on public.ecole_admins
  for select to authenticated using (profil_id = auth.uid());
-- Ajout uniquement par scripts/admin.ts (service_role).

-- -----------------------------------------------------------------------------
-- Fonctions d'aide (SECURITY DEFINER, search_path fixé)
-- -----------------------------------------------------------------------------

-- Le profil p est-il visible par l'appelant ? (non masqué, ou c'est le sien)
create or replace function public.profil_visible(p uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select not profil_masque or id = auth.uid() from public.profils where id = p),
    false
  );
$$;

-- L'appelant est-il administrateur de l'école e ?
create or replace function public.est_admin_ecole(e uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.ecole_admins where ecole_id = e and profil_id = auth.uid()
  );
$$;

-- Mon profil complet (y compris cv_url, préférences, visibilité).
create or replace function public.mon_profil()
returns setof public.profils
language sql
stable
security definer
set search_path = public
as $$
  select * from public.profils where id = auth.uid();
$$;
revoke execute on function public.mon_profil() from public, anon;
grant execute on function public.mon_profil() to authenticated;

-- Lien du CV : visible uniquement par les membres connectés (décision 22).
create or replace function public.cv_url_de(p uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select cv_url from public.profils
  where id = p
    and auth.uid() is not null
    and (not profil_masque or id = auth.uid());
$$;
revoke execute on function public.cv_url_de(uuid) from public, anon;
grant execute on function public.cv_url_de(uuid) to authenticated;

-- Code d'invitation d'une école : réservé à ses administrateurs.
create or replace function public.code_invitation_ecole(e uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select code_invitation from public.ecoles where id = e and public.est_admin_ecole(e);
$$;
revoke execute on function public.code_invitation_ecole(uuid) from public, anon;
grant execute on function public.code_invitation_ecole(uuid) to authenticated;

-- Un élève rejoint son école avec le code reçu dans le lien d'invitation.
create or replace function public.rejoindre_ecole(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ecole uuid;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise.';
  end if;
  select id into v_ecole from public.ecoles where code_invitation = upper(trim(p_code));
  if v_ecole is null then
    raise exception 'Code d''école inconnu.';
  end if;
  update public.profils set ecole_id = v_ecole where id = auth.uid();
  return v_ecole;
end;
$$;
revoke execute on function public.rejoindre_ecole(text) from public, anon;
grant execute on function public.rejoindre_ecole(text) to authenticated;

-- Mise à jour de la dernière activité (appelée au plus une fois par heure par l'app).
-- Remet aussi à zéro la prévenance d'inactivité.
create or replace function public.marquer_activite()
returns void
language sql
security definer
set search_path = public
as $$
  update public.profils
  set derniere_activite_at = now(), inactivite_prevenue_at = null
  where id = auth.uid() and derniere_activite_at < now() - interval '1 hour';
$$;
revoke execute on function public.marquer_activite() from public, anon;
grant execute on function public.marquer_activite() to authenticated;

-- -----------------------------------------------------------------------------
-- Présence en ligne (messagerie façon LinkedIn).
-- Le temps réel passe par Supabase Presence ; vu_en_ligne_at sert à l'anneau
-- « actif il y a moins de 15 minutes » et à la règle d'e-mail des messages.
-- -----------------------------------------------------------------------------
create or replace function public.marquer_en_ligne()
returns void
language sql
security definer
set search_path = public
as $$
  update public.profils set vu_en_ligne_at = now() where id = auth.uid();
$$;
revoke execute on function public.marquer_en_ligne() from public, anon;
grant execute on function public.marquer_en_ligne() to authenticated;

-- Dernière présence des membres demandés, uniquement s'ils affichent leur statut.
create or replace function public.presences(p_ids uuid[])
returns table (id uuid, vu_en_ligne_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.vu_en_ligne_at
  from public.profils p
  where p.id = any (p_ids)
    and p.afficher_en_ligne
    and not p.profil_masque
    and auth.uid() is not null;
$$;
revoke execute on function public.presences(uuid[]) from public, anon;
grant execute on function public.presences(uuid[]) to authenticated;

-- Vues du profil : un simple compteur par jour, SANS identité du visiteur
-- (carte « Vues du profil » du fil, données minimales).
create table public.vues_profil (
  profil_id uuid not null references public.profils (id) on delete cascade,
  jour date not null default current_date,
  nombre int not null default 0,
  primary key (profil_id, jour)
);
alter table public.vues_profil enable row level security;
revoke all on public.vues_profil from anon, authenticated;
grant select on public.vues_profil to authenticated;
create policy vues_profil_lecture on public.vues_profil
  for select to authenticated using (profil_id = auth.uid());

create or replace function public.compter_vue_profil(p_profil uuid)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.vues_profil (profil_id, jour, nombre)
  select p_profil, current_date, 1
  where p_profil is distinct from auth.uid()
    and exists (select 1 from public.profils where id = p_profil)
  on conflict (profil_id, jour) do update set nombre = public.vues_profil.nombre + 1;
$$;
grant execute on function public.compter_vue_profil(uuid) to anon, authenticated;
