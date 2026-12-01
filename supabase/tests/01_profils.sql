-- =============================================================================
-- Étape 1 : profils. A ne lit ni ne modifie ce qui appartient à B ; un anonyme ne
-- voit que le public ; pro_verifie et le statut en_alternance sont protégés.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- Données fictives (en superutilisateur, contexte de confiance).
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', 'a@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated', 'b@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-4000-8000-00000000000c', 'authenticated', 'authenticated', 'c@test.example', '', now(), '{}', '{}', now(), now());

insert into public.profils (id, pseudo, prenom, nom, statut, github_pseudo, cv_url, profil_masque) values
  ('a0000000-0000-4000-8000-00000000000a', 'test-a', 'Alice', 'Test', 'en_recherche', 'alice', 'https://exemple.test/cv-a.pdf', false),
  ('b0000000-0000-4000-8000-00000000000b', 'test-b', 'Bruno', 'Test', 'en_recherche', 'bruno', 'https://exemple.test/cv-b.pdf', false),
  ('c0000000-0000-4000-8000-00000000000c', 'test-c', 'Chloé', 'Masquée', 'en_recherche', 'chloe', null, true);

-- ---------------------------------------------------------------- Membre A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select lives_ok(
  $$update public.profils set titre = 'Développeuse' where id = 'a0000000-0000-4000-8000-00000000000a'$$,
  'A modifie son propre profil'
);

update public.profils set titre = 'Piraté' where id = 'b0000000-0000-4000-8000-00000000000b';

select throws_ok(
  $$update public.profils set pro_verifie = true where id = 'a0000000-0000-4000-8000-00000000000a'$$,
  '42501', null,
  'A ne peut pas se donner le badge Pro vérifié (droit par colonne)'
);

select throws_ok(
  $$update public.profils set statut = 'en_alternance' where id = 'a0000000-0000-4000-8000-00000000000a'$$,
  'P0001', 'Seule ton école peut déclarer ton alternance.',
  'A ne peut pas se déclarer en alternance lui-même'
);

select throws_ok(
  $$select cv_url from public.profils where id = 'b0000000-0000-4000-8000-00000000000b'$$,
  '42501', null,
  'La colonne cv_url n''est jamais lisible directement'
);

select is(
  (select cv_url from public.mon_profil()),
  'https://exemple.test/cv-a.pdf',
  'mon_profil() renvoie mon CV'
);

select is(
  public.cv_url_de('b0000000-0000-4000-8000-00000000000b'),
  'https://exemple.test/cv-b.pdf',
  'Un membre connecté voit le lien CV d''un autre membre'
);

select is(
  (select count(*)::int from public.profils_publics where id = 'c0000000-0000-4000-8000-00000000000c'),
  0,
  'Un profil masqué est invisible pour les autres membres'
);

reset role;

select is(
  (select titre from public.profils where id = 'b0000000-0000-4000-8000-00000000000b'),
  null,
  'A n''a pas pu modifier le profil de B'
);

select is(
  (select pro_verifie from public.profils where id = 'a0000000-0000-4000-8000-00000000000a'),
  false,
  'pro_verifie de A est resté à faux'
);

-- ---------------------------------------------------------------- Anonyme
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is(
  (select count(*)::int from public.profils_publics where id in (
    'a0000000-0000-4000-8000-00000000000a', 'b0000000-0000-4000-8000-00000000000b', 'c0000000-0000-4000-8000-00000000000c')),
  2,
  'Un anonyme voit les profils publics, pas le profil masqué'
);

select throws_ok(
  $$select public.cv_url_de('a0000000-0000-4000-8000-00000000000a')$$,
  '42501', null,
  'Un anonyme ne peut pas lire un lien de CV'
);

select throws_ok(
  $$update public.profils set titre = 'x' where id = 'a0000000-0000-4000-8000-00000000000a'$$,
  '42501', null,
  'Un anonyme ne peut rien modifier'
);

reset role;
select * from finish();
rollback;
