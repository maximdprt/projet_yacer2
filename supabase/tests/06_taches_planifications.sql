-- =============================================================================
-- Étapes 2 et 10 : file de tâches et planifications.
-- Deux workers ne prennent jamais la même tâche ; cron.job contient les 5 tâches ;
-- la file est réservée au service_role.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

-- ---------------------------------------------------------------- Planifications
select is(
  (select count(*)::int from cron.job where jobname like 'porte-%'),
  5,
  'cron.job contient les 5 planifications du projet'
);

select set_eq(
  $$select jobname::text from cron.job where jobname like 'porte-%'$$,
  array['porte-worker', 'porte-digest-pros', 'porte-stats-quotidiennes', 'porte-relance-sans-conseil', 'porte-conservation'],
  'Les 5 planifications portent les bons noms'
);

select is(
  (select schedule from cron.job where jobname = 'porte-worker'),
  '* * * * *',
  'Le worker est appelé chaque minute'
);

-- ---------------------------------------------------------------- Réservation des tâches
-- Les tâches créées par les données de démo sont mises de côté (annulé au rollback).
update public.taches set statut = 'faite' where statut in ('a_faire', 'en_cours');
insert into public.taches (type, donnees) values ('test', '{"n": 1}'), ('test', '{"n": 2}'), ('test', '{"n": 3}');

create temporary table lot1 as select id from public.prendre_taches(2);
create temporary table lot2 as select id from public.prendre_taches(2);

select is((select count(*)::int from lot1), 2, 'Le premier worker réserve 2 tâches');
select is((select count(*)::int from lot2), 1, 'Le second worker ne reçoit que la tâche restante');
select is(
  (select count(*)::int from lot1 join lot2 using (id)),
  0,
  'Aucune tâche n''est donnée deux fois'
);

-- ---------------------------------------------------------------- Accès réservé au service_role
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select throws_ok(
  $$select * from public.taches$$,
  '42501', null,
  'Un membre ne peut pas lire la file de tâches'
);

select throws_ok(
  $$select * from public.prendre_taches(1)$$,
  '42501', null,
  'Un membre ne peut pas réserver de tâches'
);

reset role;
select * from finish();
rollback;
