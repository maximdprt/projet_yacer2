-- =============================================================================
-- Modèle : secrets lus par pg_cron pour appeler le worker (public.appeler_worker).
-- NE PAS COMMITER une version remplie. Remplacer les deux valeurs puis exécuter
-- dans l'éditeur SQL de Supabase (ou via un script qui lit .env.local).
--   <SITE_URL>      : URL de production, ex. https://porte-v1.vercel.app
--   <WORKER_SECRET> : même valeur que WORKER_SECRET dans Vercel
-- =============================================================================

-- Supprime d'éventuelles anciennes valeurs (idempotent).
delete from vault.secrets where name in ('site_url', 'worker_secret');

select vault.create_secret('<SITE_URL>', 'site_url', 'URL publique du site (appel du worker)');
select vault.create_secret('<WORKER_SECRET>', 'worker_secret', 'Secret partagé avec /api/worker');

-- Vérification (n'affiche pas les valeurs) :
select name, created_at from vault.secrets where name in ('site_url', 'worker_secret');
