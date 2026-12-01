-- =============================================================================
-- Étape 6 : messagerie. Un non-participant ne lit rien ; un junior ne peut pas
-- écrire en premier à un pro inconnu ; un membre bloqué ne peut plus écrire ;
-- l'aperçu « Vous : 👍 » est correct ; abonnement réciproque autorisé.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', '1a000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', 'junior@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '1b000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated', 'junior2@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '2a000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', 'pro@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '2b000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated', 'pro2@test.example', '', now(), '{}', '{}', now(), now());

insert into public.profils (id, pseudo, prenom, nom, statut, github_pseudo, pro_verifie, visible_recruteurs) values
  ('1a000000-0000-4000-8000-00000000000a', 'junior-visible', 'Julie', 'Junior', 'en_recherche', 'julie', false, true),
  ('1b000000-0000-4000-8000-00000000000b', 'junior-deux', 'Jules', 'Deux', 'en_recherche', 'jules', false, false),
  ('2a000000-0000-4000-8000-00000000000a', 'pro-recruteur', 'Karim', 'Pro', 'en_poste', null, true, false),
  ('2b000000-0000-4000-8000-00000000000b', 'pro-inconnu', 'Paula', 'Inconnue', 'en_poste', null, true, false);

-- ---------------------------------------------------------------- Junior → pro inconnu
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"1a000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select is(
  public.peut_ecrire('1a000000-0000-4000-8000-00000000000a', '2b000000-0000-4000-8000-00000000000b'),
  false,
  'Un junior ne peut pas écrire en premier à un pro inconnu'
);

select throws_ok(
  $$select public.ouvrir_ou_trouver_conversation('1a000000-0000-4000-8000-00000000000a', '2b000000-0000-4000-8000-00000000000b')$$,
  'P0001', 'Tu ne peux pas écrire en premier à ce membre.',
  'La base refuse d''ouvrir cette conversation'
);

select throws_ok(
  $$select public.ouvrir_ou_trouver_conversation('2a000000-0000-4000-8000-00000000000a', '1a000000-0000-4000-8000-00000000000a')$$,
  'P0001', 'Connexion requise.',
  'On ne peut pas ouvrir une conversation au nom d''un autre membre'
);

-- ---------------------------------------------------------------- Pro → junior visible
select set_config('request.jwt.claims', '{"sub":"2a000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select ok(
  public.peut_ecrire('2a000000-0000-4000-8000-00000000000a', '1a000000-0000-4000-8000-00000000000a'),
  'Un membre en poste peut écrire à un junior « Visible et joignable par les recruteurs »'
);

-- La conversation est ouverte en superutilisateur pour pouvoir garder son id dans une
-- table temporaire ; peut_ecrire vient d'être vérifié ci-dessus.
reset role;
create temporary table conv_test as
select public.ouvrir_ou_trouver_conversation('2a000000-0000-4000-8000-00000000000a', '1a000000-0000-4000-8000-00000000000a') as id;
grant select on conv_test to authenticated, anon;
-- Dans une transaction, now() ne bouge pas : on recule la dernière lecture du junior
-- pour que le message qui suit compte bien comme non lu.
update public.participants set dernier_lu_at = now() - interval '1 minute'
where conversation_id = (select id from conv_test) and profil_id = '1a000000-0000-4000-8000-00000000000a';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"2a000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.messages (conversation_id, auteur_id, type)
    select id, '2a000000-0000-4000-8000-00000000000a', 'like' from conv_test$$,
  'Le pro envoie un 👍 rapide'
);

select is(
  (select apercu from public.conversations_liste where conversation_id = (select id from conv_test)),
  'Vous : 👍',
  'L''aperçu de la liste affiche « Vous : 👍 »'
);

-- ---------------------------------------------------------------- Non-participant
select set_config('request.jwt.claims', '{"sub":"1b000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

select is(
  (select count(*)::int from public.messages where conversation_id = (select id from conv_test)),
  0,
  'Un non-participant ne lit aucun message'
);

select throws_ok(
  $$insert into public.messages (conversation_id, auteur_id, contenu)
    select id, '1b000000-0000-4000-8000-00000000000b', 'Intrus' from conv_test$$,
  '42501', null,
  'Un non-participant ne peut pas écrire dans la conversation'
);

-- ---------------------------------------------------------------- Junior : non lus puis blocage
select set_config('request.jwt.claims', '{"sub":"1a000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select is(
  (select nb_non_lus from public.conversations_liste where conversation_id = (select id from conv_test)),
  1,
  'Le junior a un message non lu'
);

update public.participants set bloque = true
where conversation_id = (select id from conv_test) and profil_id = '1a000000-0000-4000-8000-00000000000a';

select set_config('request.jwt.claims', '{"sub":"2a000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select throws_ok(
  $$insert into public.messages (conversation_id, auteur_id, contenu)
    select id, '2a000000-0000-4000-8000-00000000000a', 'Tu es là ?' from conv_test$$,
  '42501', null,
  'Un membre bloqué ne peut plus écrire'
);

-- ---------------------------------------------------------------- Abonnement réciproque
reset role;
insert into public.abonnements (suiveur_id, suivi_id) values
  ('1b000000-0000-4000-8000-00000000000b', '2b000000-0000-4000-8000-00000000000b'),
  ('2b000000-0000-4000-8000-00000000000b', '1b000000-0000-4000-8000-00000000000b');

select ok(
  public.peut_ecrire('1b000000-0000-4000-8000-00000000000b', '2b000000-0000-4000-8000-00000000000b'),
  'Deux membres qui se suivent mutuellement peuvent s''écrire'
);

select is(
  public.peut_ecrire('1b000000-0000-4000-8000-00000000000b', '2a000000-0000-4000-8000-00000000000a'),
  false,
  'Un abonnement à sens unique ne suffit pas (aucun abonnement ici)'
);

select * from finish();
rollback;
