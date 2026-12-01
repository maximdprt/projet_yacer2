-- =============================================================================
-- Sezam, migration 13 : dernières protections de la démo partagée, et fil lisible
-- sans compte.
--  1. La page d'une entreprise de démo ne peut pas être modifiée par un visiteur.
--  2. Un compte de démo ne peut ni inviter ni retirer de recruteur (sinon un visiteur
--     connecté en Karim pourrait transformer les autres comptes de démo en recruteurs).
--  3. posts_filtres (fil, secteurs, profils) ne lit plus directement la table blocages :
--     un visiteur sans compte (quand la connexion sera ouverte) n'a pas le droit de la lire.
-- =============================================================================

-- 1. Entreprises de démo
create or replace function public.proteger_entreprise_demo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.demo and not public.contexte_confiance() then
    raise exception 'Page de démonstration : modification désactivée.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists entreprises_protection_demo on public.entreprises;
create trigger entreprises_protection_demo before update on public.entreprises
  for each row execute function public.proteger_entreprise_demo();

-- 2. Recruteurs : pas d'invitation ni de retrait depuis un compte de démo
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
  if prive.moi_demo() then raise exception 'Compte de démonstration : invitation désactivée.'; end if;
  select u.id into v_profil from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_profil is null then raise exception 'Aucun compte Sezam avec cet e-mail : la personne doit d''abord s''inscrire.'; end if;
  if (select demo from public.profils where id = v_profil) then
    raise exception 'Ce compte de démonstration ne peut pas être invité.';
  end if;
  select entreprise_id into v_actuelle from public.profils where id = v_profil;
  if v_actuelle is not null and v_actuelle <> v_entreprise then
    raise exception 'Ce membre est déjà recruteur d''une autre entreprise.';
  end if;
  update public.profils set entreprise_id = v_entreprise, type = 'entreprise_admin', statut = 'pro' where id = v_profil;
  return (select prenom || ' ' || nom from public.profils where id = v_profil);
end;
$$;

create or replace function prive.retirer_recruteur(p_profil uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if prive.mon_entreprise() is null then raise exception 'Réservé aux recruteurs.'; end if;
  if prive.moi_demo() then raise exception 'Compte de démonstration : retrait désactivé.'; end if;
  if p_profil = auth.uid() then raise exception 'Vous ne pouvez pas vous retirer vous-même.'; end if;
  update public.profils set entreprise_id = null, type = 'membre'
  where id = p_profil and entreprise_id = prive.mon_entreprise();
end;
$$;

-- 3. Fil : le test de blocage passe par la fonction prive.bloque_entre (SECURITY DEFINER)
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
    and (auth.uid() is null or not prive.bloque_entre(auth.uid(), d.auteur_id));
$$;
