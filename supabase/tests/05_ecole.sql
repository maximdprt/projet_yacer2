-- =============================================================================
-- Étape 11 : espace école. L'administrateur de l'école A ne voit rien de l'école B ;
-- un élève ne peut pas se déclarer placé ; la validation passe l'élève en alternance ;
-- les invitations sont réservées au service_role.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', 'ad000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', 'admin-a@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'e1000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', 'eleve-a@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'e1000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated', 'eleve-b@test.example', '', now(), '{}', '{}', now(), now());

insert into public.ecoles (id, nom, code_invitation) values
  ('ec000000-0000-4000-8000-00000000000a', 'École A', 'CODEA'),
  ('ec000000-0000-4000-8000-00000000000b', 'École B', 'CODEB');

insert into public.profils (id, pseudo, prenom, nom, statut, github_pseudo, ecole_id) values
  ('ad000000-0000-4000-8000-00000000000a', 'admin-a', 'Anne', 'Admin', 'en_poste', null, null),
  ('e1000000-0000-4000-8000-00000000000a', 'eleve-a', 'Éli', 'Ea', 'en_recherche', 'elia', 'ec000000-0000-4000-8000-00000000000a'),
  ('e1000000-0000-4000-8000-00000000000b', 'eleve-b', 'Eva', 'Eb', 'en_recherche', 'evab', 'ec000000-0000-4000-8000-00000000000b');

insert into public.ecole_admins (ecole_id, profil_id) values ('ec000000-0000-4000-8000-00000000000a', 'ad000000-0000-4000-8000-00000000000a');

insert into public.preuves (id, etudiant_id, ecole_id, entreprise_nom, date_debut, fichier_chemin) values
  ('9e000000-0000-4000-8000-00000000000a', 'e1000000-0000-4000-8000-00000000000a', 'ec000000-0000-4000-8000-00000000000a', 'Entreprise A', current_date, 'ec000000-0000-4000-8000-00000000000a/e1000000-0000-4000-8000-00000000000a/a.pdf'),
  ('9e000000-0000-4000-8000-00000000000b', 'e1000000-0000-4000-8000-00000000000b', 'ec000000-0000-4000-8000-00000000000b', 'Entreprise B', current_date, 'ec000000-0000-4000-8000-00000000000b/e1000000-0000-4000-8000-00000000000b/b.pdf');

-- ---------------------------------------------------------------- Admin de l'école A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ad000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select is(
  (select count(*)::int from public.preuves where ecole_id = 'ec000000-0000-4000-8000-00000000000b'),
  0,
  'L''admin de l''école A ne voit aucune preuve de l''école B'
);

select throws_ok(
  $$select public.stats_ecole('ec000000-0000-4000-8000-00000000000b')$$,
  'P0001', null,
  'L''admin de l''école A ne lit pas les chiffres de l''école B'
);

select throws_ok(
  $$select * from public.eleves_ecole('ec000000-0000-4000-8000-00000000000b')$$,
  'P0001', null,
  'L''admin de l''école A ne voit pas les élèves de l''école B'
);

select is(
  public.code_invitation_ecole('ec000000-0000-4000-8000-00000000000b'),
  null,
  'L''admin de l''école A ne lit pas le code d''invitation de l''école B'
);

select lives_ok(
  $$select public.valider_preuve('9e000000-0000-4000-8000-00000000000a', true)$$,
  'L''admin de l''école A valide la preuve de son élève'
);

-- ---------------------------------------------------------------- Élève de l'école B
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

select throws_ok(
  $$update public.profils set statut = 'en_alternance' where id = 'e1000000-0000-4000-8000-00000000000b'$$,
  'P0001', 'Seule ton école peut déclarer ton alternance.',
  'Un élève ne peut pas se déclarer placé lui-même'
);

select throws_ok(
  $$select * from public.invitations$$,
  '42501', null,
  'Les invitations sont réservées au service_role'
);

select throws_ok(
  $$select code_invitation from public.ecoles$$,
  '42501', null,
  'Le code d''invitation d''une école n''est pas lisible publiquement'
);

reset role;

select is(
  (select statut from public.profils where id = 'e1000000-0000-4000-8000-00000000000a'),
  'en_alternance',
  'La validation de la preuve passe l''élève en alternance'
);

select * from finish();
rollback;
