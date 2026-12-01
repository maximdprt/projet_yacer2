-- =============================================================================
-- Sezam, migration 0 : on repart d'un schéma propre.
-- L'ancien modèle (clone de LinkedIn, voir _archive/porte/supabase/) ne contenait
-- que des données de démo : on supprime ses tables, vues et fonctions.
-- La fonction Supabase public.rls_auto_enable() et les extensions sont conservées.
-- =============================================================================

-- Comptes de démo de l'ancien modèle (les profils partent en cascade).
delete from auth.users
where email in ('junior@demo.fr', 'pro@demo.fr', 'ecole@demo.fr')
   or email like '%@porte-demo.test'
   or email like '%@demo.example.com';

-- Trigger d'inscription de l'ancien modèle.
drop trigger if exists inscription_creer_profil on auth.users;

-- Politiques de stockage de l'ancien modèle (les buckets avatars/bannieres restent, inutilisés).
drop policy if exists images_ajout on storage.objects;
drop policy if exists images_modif on storage.objects;
drop policy if exists images_suppr on storage.objects;

do $$
declare
  r record;
begin
  -- Retirer les tables de la publication temps réel avant de les supprimer.
  for r in select tablename from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' loop
    execute format('alter publication supabase_realtime drop table public.%I', r.tablename);
  end loop;

  for r in select viewname from pg_views where schemaname = 'public' loop
    execute format('drop view if exists public.%I cascade', r.viewname);
  end loop;

  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('drop table if exists public.%I cascade', r.tablename);
  end loop;

  for r in
    select p.oid::regprocedure as signature
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname <> 'rls_auto_enable'
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('drop function if exists %s cascade', r.signature);
  end loop;
end;
$$;

drop schema if exists prive cascade;
