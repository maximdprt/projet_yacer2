-- =============================================================================
-- Étapes 3, 4 et 8 : projets, commentaires, likes, notifications, signalements,
-- republications, enregistrements. Une politique = au moins un test.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', 'a@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated', 'b@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-4000-8000-00000000000c', 'authenticated', 'authenticated', 'c@test.example', '', now(), '{}', '{}', now(), now());

insert into public.profils (id, pseudo, prenom, nom, statut, github_pseudo, profil_masque) values
  ('a0000000-0000-4000-8000-00000000000a', 'test-a', 'Alice', 'Test', 'en_recherche', 'alice', false),
  ('b0000000-0000-4000-8000-00000000000b', 'test-b', 'Bruno', 'Test', 'en_recherche', 'bruno', false),
  ('c0000000-0000-4000-8000-00000000000c', 'test-c', 'Chloé', 'Masquée', 'en_recherche', 'chloe', true);

-- Projet de C (profil masqué), créé en superutilisateur.
insert into public.projets (id, auteur_id, titre, texte, github_url)
values ('9c000000-0000-4000-8000-00000000000c', 'c0000000-0000-4000-8000-00000000000c', 'Projet masqué', 'Texte', 'https://github.com/exemple/masque');

-- ---------------------------------------------------------------- Membre A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.projets (id, auteur_id, titre, texte, github_url)
    values ('9a000000-0000-4000-8000-00000000000a', 'a0000000-0000-4000-8000-00000000000a', 'Mon API', 'Une API en Node', 'https://github.com/alice/api')$$,
  'A publie un projet'
);

select throws_ok(
  $$insert into public.projets (auteur_id, titre, texte, github_url)
    values ('a0000000-0000-4000-8000-00000000000a', 'Mauvais lien', 'Texte', 'https://gitlab.com/alice/api')$$,
  '23514', null,
  'Une URL qui n''est pas https://github.com/<owner>/<repo> est refusée'
);

select throws_ok(
  $$insert into public.projets (auteur_id, titre, texte, github_url)
    values ('b0000000-0000-4000-8000-00000000000b', 'Usurpation', 'Texte', 'https://github.com/bruno/x')$$,
  '42501', null,
  'A ne peut pas publier au nom de B'
);

select lives_ok(
  $$insert into public.commentaires (id, projet_id, auteur_id, contenu)
    values ('8a000000-0000-4000-8000-000000000001', '9a000000-0000-4000-8000-00000000000a', 'a0000000-0000-4000-8000-00000000000a', 'Premier niveau')$$,
  'A commente (premier niveau)'
);

select lives_ok(
  $$insert into public.commentaires (id, projet_id, auteur_id, parent_id, contenu)
    values ('8a000000-0000-4000-8000-000000000002', '9a000000-0000-4000-8000-00000000000a', 'a0000000-0000-4000-8000-00000000000a', '8a000000-0000-4000-8000-000000000001', 'Réponse')$$,
  'A répond (deuxième niveau)'
);

select throws_ok(
  $$insert into public.commentaires (projet_id, auteur_id, parent_id, contenu)
    values ('9a000000-0000-4000-8000-00000000000a', 'a0000000-0000-4000-8000-00000000000a', '8a000000-0000-4000-8000-000000000002', 'Troisième niveau')$$,
  'P0001', null,
  'Une réponse de troisième niveau est refusée'
);

select is(
  (select count(*)::int from public.projets where id = '9c000000-0000-4000-8000-00000000000c'),
  0,
  'Le projet d''un profil masqué est invisible'
);

select throws_ok(
  $$select * from public.signalements$$,
  '42501', null,
  'Un membre ne peut pas lire les signalements'
);

select lives_ok(
  $$insert into public.enregistrements (profil_id, projet_id) values ('a0000000-0000-4000-8000-00000000000a', '9a000000-0000-4000-8000-00000000000a')$$,
  'A enregistre un post'
);

-- ---------------------------------------------------------------- Membre B
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

update public.projets set titre = 'Piraté' where id = '9a000000-0000-4000-8000-00000000000a';
delete from public.commentaires where id = '8a000000-0000-4000-8000-000000000001';

select throws_ok(
  $$insert into public.likes (projet_id, profil_id) values ('9a000000-0000-4000-8000-00000000000a', 'a0000000-0000-4000-8000-00000000000a')$$,
  '42501', null,
  'B ne peut pas liker au nom de A'
);

select throws_ok(
  $$insert into public.republications (profil_id, projet_id) values ('a0000000-0000-4000-8000-00000000000a', '9a000000-0000-4000-8000-00000000000a')$$,
  '42501', null,
  'B ne peut pas republier au nom de A'
);

select lives_ok(
  $$insert into public.likes (projet_id, profil_id) values ('9a000000-0000-4000-8000-00000000000a', 'b0000000-0000-4000-8000-00000000000b')$$,
  'B like le projet de A'
);

select is(
  (select count(*)::int from public.notifications where profil_id = 'a0000000-0000-4000-8000-00000000000a'),
  0,
  'B ne voit pas les notifications de A'
);

select is(
  (select count(*)::int from public.enregistrements where profil_id = 'a0000000-0000-4000-8000-00000000000a'),
  0,
  'B ne voit pas les posts enregistrés de A'
);

reset role;

select is(
  (select titre from public.projets where id = '9a000000-0000-4000-8000-00000000000a'),
  'Mon API',
  'B n''a pas pu modifier le projet de A'
);

select is(
  (select count(*)::int from public.commentaires where id = '8a000000-0000-4000-8000-000000000001'),
  1,
  'B n''a pas pu supprimer le commentaire de A'
);

select * from finish();
rollback;
