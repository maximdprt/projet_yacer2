-- =============================================================================
-- Sezam, migration 8 : les comptes de démo sont partagés par tous les visiteurs
-- (l'app ouvre directement le réseau social, sans écran de connexion).
-- Un visiteur peut publier, aimer, commenter, recommander et écrire, mais il ne
-- peut ni modifier un profil de démo, ni supprimer le compte, ni effacer les
-- posts et les expériences de démo. Les fonctions de confiance (triggers SECURITY
-- DEFINER, service_role) restent autorisées.
-- =============================================================================

-- Vrai si le membre connecté est un compte de démo.
create or replace function prive.moi_demo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select demo from public.profils where id = auth.uid()), false);
$$;
revoke execute on function prive.moi_demo() from public, anon;
grant execute on function prive.moi_demo() to authenticated;

-- 1. Profils de démo : aucune modification directe.
create or replace function public.proteger_profil_demo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.demo and not public.contexte_confiance() then
    raise exception 'Profil de démonstration : modification désactivée.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger profils_protection_demo before update on public.profils
  for each row execute function public.proteger_profil_demo();

-- 2. Comptes de démo : pas de suppression.
create or replace function prive.supprimer_mon_compte()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise.'; end if;
  if prive.moi_demo() then raise exception 'Compte de démonstration : suppression désactivée.'; end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- 3. Posts de démo : ni modifiés ni supprimés (les posts publiés par les visiteurs, oui).
drop policy posts_modif on public.posts;
drop policy posts_suppr on public.posts;
create policy posts_modif on public.posts for update to authenticated
  using (auteur_id = auth.uid() and not demo) with check (auteur_id = auth.uid() and not demo);
create policy posts_suppr on public.posts for delete to authenticated
  using (auteur_id = auth.uid() and not demo);

-- Les médias d'un post de démo ne peuvent pas être retirés.
drop policy medias_suppr on public.medias;
create policy medias_suppr on public.medias for delete to authenticated using (
  exists (select 1 from public.posts p where p.id = post_id and p.auteur_id = auth.uid() and not p.demo)
);

-- 4. Expériences : figées pour les comptes de démo.
drop policy experiences_ajout on public.experiences;
drop policy experiences_modif on public.experiences;
drop policy experiences_suppr on public.experiences;
create policy experiences_ajout on public.experiences for insert to authenticated
  with check (profil_id = auth.uid() and not prive.moi_demo());
create policy experiences_modif on public.experiences for update to authenticated
  using (profil_id = auth.uid() and not prive.moi_demo()) with check (profil_id = auth.uid() and not prive.moi_demo());
create policy experiences_suppr on public.experiences for delete to authenticated
  using (profil_id = auth.uid() and not prive.moi_demo());
