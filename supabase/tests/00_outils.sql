-- =============================================================================
-- Vérifie que l'extension pgTAP est disponible. Chaque fichier de test est
-- autonome : il ouvre une transaction, crée ses données fictives, change de rôle
-- avec `set local role` + `request.jwt.claims`, puis annule tout (rollback).
--
-- Rappel du mécanisme :
--   set local role authenticated;
--   select set_config('request.jwt.claims', '{"sub":"<uuid>","role":"authenticated"}', true);
--   ... requêtes soumises à la RLS, auth.uid() = <uuid> ...
--   reset role;   -- retour au superutilisateur pour préparer ou vérifier
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(1);
select has_extension('pgtap', 'pgTAP est installé');
select * from finish();
rollback;
