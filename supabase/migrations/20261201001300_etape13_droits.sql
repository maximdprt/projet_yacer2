-- =============================================================================
-- Étape 13 : droits RGPD en libre-service (export JSON) et purge des données de démo.
-- La suppression du compte passe par l'API admin (auth.admin.deleteUser) :
-- toutes les tables référencent profils / auth.users en « on delete cascade ».
-- =============================================================================

-- Export complet de MES données (droit d'accès et de portabilité, règle 7).
create or replace function public.exporter_mes_donnees()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_moi uuid := auth.uid();
begin
  if v_moi is null then
    raise exception 'Connexion requise.';
  end if;

  return jsonb_build_object(
    'exporte_at', now(),
    'compte', (select jsonb_build_object('email', email, 'cree_le', created_at, 'derniere_connexion', last_sign_in_at)
               from auth.users where id = v_moi),
    'profil', (select to_jsonb(p) from public.profils p where id = v_moi),
    'ecole', (select to_jsonb(e) - 'code_invitation' from public.ecoles e
              join public.profils p on p.ecole_id = e.id where p.id = v_moi),
    'formations', coalesce((select jsonb_agg(to_jsonb(x)) from public.formations x where profil_id = v_moi), '[]'),
    'republications', coalesce((select jsonb_agg(to_jsonb(x)) from public.republications x where profil_id = v_moi), '[]'),
    'enregistrements', coalesce((select jsonb_agg(to_jsonb(x)) from public.enregistrements x where profil_id = v_moi), '[]'),
    'reactions_messages', coalesce((select jsonb_agg(to_jsonb(x)) from public.reactions_messages x where profil_id = v_moi), '[]'),
    'vues_profil', coalesce((select jsonb_agg(to_jsonb(x)) from public.vues_profil x where profil_id = v_moi), '[]'),
    'experiences', coalesce((select jsonb_agg(to_jsonb(x)) from public.experiences x where profil_id = v_moi), '[]'),
    'onglets', coalesce((select jsonb_agg(to_jsonb(x)) from public.onglets x where profil_id = v_moi), '[]'),
    'projets', coalesce((select jsonb_agg(to_jsonb(x)) from public.projets x where auteur_id = v_moi), '[]'),
    'likes', coalesce((select jsonb_agg(to_jsonb(x)) from public.likes x where profil_id = v_moi), '[]'),
    'commentaires', coalesce((select jsonb_agg(to_jsonb(x)) from public.commentaires x where auteur_id = v_moi), '[]'),
    'portes_recues', coalesce((select jsonb_agg(to_jsonb(x)) from public.portes x where junior_id = v_moi), '[]'),
    'portes_ouvertes', coalesce((select jsonb_agg(to_jsonb(x)) from public.portes x where pro_id = v_moi), '[]'),
    'consentements', coalesce((select jsonb_agg(to_jsonb(x) order by created_at) from public.consentements x where profil_id = v_moi), '[]'),
    'abonnements', coalesce((select jsonb_agg(to_jsonb(x)) from public.abonnements x where suiveur_id = v_moi), '[]'),
    'nb_abonnes', (select count(*) from public.abonnements where suivi_id = v_moi),
    'conversations', coalesce((select jsonb_agg(to_jsonb(x)) from public.participants x where profil_id = v_moi), '[]'),
    'messages_ecrits', coalesce((select jsonb_agg(to_jsonb(x) order by created_at) from public.messages x where auteur_id = v_moi), '[]'),
    'notifications', coalesce((select jsonb_agg(to_jsonb(x)) from public.notifications x where profil_id = v_moi), '[]'),
    'preuves', coalesce((select jsonb_agg(to_jsonb(x)) from public.preuves x where etudiant_id = v_moi), '[]'),
    'signalements_envoyes', coalesce((select jsonb_agg(to_jsonb(x)) from public.signalements x where auteur_id = v_moi), '[]')
  );
end;
$$;
revoke execute on function public.exporter_mes_donnees() from public, anon;
grant execute on function public.exporter_mes_donnees() to authenticated;

-- Purge des données de démo (npm run demo:purge). Les comptes auth des profils
-- démo sont supprimés, ce qui efface en cascade tout leur contenu.
create or replace function public.purger_demo()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_comptes int;
begin
  with suppr as (
    delete from auth.users where id in (select id from public.profils where demo) returning 1
  )
  select count(*) into v_comptes from suppr;
  delete from public.ecoles where demo;
  delete from public.entreprises where demo;
  return jsonb_build_object('comptes_supprimes', v_comptes);
end;
$$;
revoke execute on function public.purger_demo() from public, anon, authenticated;
grant execute on function public.purger_demo() to service_role;

-- Santé de la file (pour /api/ops/sante) : chiffres uniquement.
create or replace function public.sante_file()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'a_faire_en_retard', (select count(*) from public.taches
                          where statut = 'a_faire' and prochaine_tentative_at < now() - interval '15 minutes'),
    'en_cours_bloquees', (select count(*) from public.taches
                          where statut = 'en_cours' and prochaine_tentative_at < now() - interval '15 minutes'),
    'echecs_24h', (select count(*) from public.taches
                   where statut = 'echec' and termine_at > now() - interval '24 hours'),
    'echecs_anciens_non_traites', (select count(*) from public.taches
                   where statut = 'echec' and termine_at <= now() - interval '24 hours'
                     and termine_at > now() - interval '7 days'),
    'derniere_tache_faite', (select max(termine_at) from public.taches where statut = 'faite')
  );
$$;
revoke execute on function public.sante_file() from public, anon, authenticated;
grant execute on function public.sante_file() to service_role;
