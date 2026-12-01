-- =============================================================================
-- Étape 5 : portes et consentements.
-- Refus pour un pro qui n'a pas commenté ; aucune fiche avant l'accord ;
-- consentements en ajout seul ; le junior ne modifie que affichee et statut.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', '1a000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', 'junior@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '2a000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', 'pro@test.example', '', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '2b000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated', 'nonverifie@test.example', '', now(), '{}', '{}', now(), now());

insert into public.entreprises (id, nom) values ('e0000000-0000-4000-8000-000000000001', 'Entreprise Test');

insert into public.profils (id, pseudo, prenom, nom, statut, github_pseudo, pro_verifie, entreprise_id) values
  ('1a000000-0000-4000-8000-00000000000a', 'junior-test', 'Julie', 'Junior', 'en_recherche', 'julie', false, null),
  ('2a000000-0000-4000-8000-00000000000a', 'pro-test', 'Karim', 'Pro', 'en_poste', null, true, 'e0000000-0000-4000-8000-000000000001'),
  ('2b000000-0000-4000-8000-00000000000b', 'pro-non-verifie', 'Paul', 'Pasverifie', 'en_poste', null, false, null);

insert into public.projets (id, auteur_id, titre, texte, github_url)
values ('9a000000-0000-4000-8000-00000000000a', '1a000000-0000-4000-8000-00000000000a', 'Projet de Julie', 'Texte', 'https://github.com/julie/projet');

-- ---------------------------------------------------------------- Pro vérifié, sans commentaire
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"2a000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select throws_ok(
  $$insert into public.portes (type, pro_id, junior_id, projet_id, message, transmission_demandee)
    values ('recommandation', '2a000000-0000-4000-8000-00000000000a', '1a000000-0000-4000-8000-00000000000a',
            '9a000000-0000-4000-8000-00000000000a', 'Très bon travail', true)$$,
  '42501', null,
  'Un pro qui n''a pas commenté ce projet ne peut pas recommander'
);

insert into public.commentaires (projet_id, auteur_id, contenu)
values ('9a000000-0000-4000-8000-00000000000a', '2a000000-0000-4000-8000-00000000000a', 'Bon découpage des modules.');

select lives_ok(
  $$insert into public.portes (id, type, pro_id, junior_id, projet_id, message, poste_vise, transmission_demandee)
    values ('90000000-0000-4000-8000-000000000001', 'recommandation', '2a000000-0000-4000-8000-00000000000a',
            '1a000000-0000-4000-8000-00000000000a', '9a000000-0000-4000-8000-00000000000a', 'Très bon travail',
            'alternance back-end', true)$$,
  'Après un commentaire, le pro vérifié peut recommander'
);

-- ---------------------------------------------------------------- Pro non vérifié, avec commentaire
select set_config('request.jwt.claims', '{"sub":"2b000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
insert into public.commentaires (projet_id, auteur_id, contenu)
values ('9a000000-0000-4000-8000-00000000000a', '2b000000-0000-4000-8000-00000000000b', 'Sympa.');

select throws_ok(
  $$insert into public.portes (type, pro_id, junior_id, projet_id, message, lien_rdv)
    values ('echange', '2b000000-0000-4000-8000-00000000000b', '1a000000-0000-4000-8000-00000000000a',
            '9a000000-0000-4000-8000-00000000000a', 'On en parle ?', 'https://cal.example/rdv')$$,
  '42501', null,
  'Un membre sans badge Pro vérifié ne peut pas ouvrir de porte'
);

-- ---------------------------------------------------------------- Anonyme
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(
  (select count(*)::int from public.portes where id = '90000000-0000-4000-8000-000000000001'),
  0,
  'Une recommandation non affichée est invisible pour le public'
);
reset role;

select is(
  (select count(*)::int from public.taches where donnees ->> 'modele' = 'fiche_recap'),
  0,
  'Aucune fiche récapitulative avant l''accord du junior'
);

-- ---------------------------------------------------------------- Junior
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"1a000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select throws_ok(
  $$update public.portes set message = 'Texte modifié' where id = '90000000-0000-4000-8000-000000000001'$$,
  '42501', null,
  'Le junior ne peut pas modifier le texte de la recommandation'
);

select throws_ok(
  $$insert into public.consentements (profil_id, type, porte_id, contenu, accorde)
    values ('1a000000-0000-4000-8000-00000000000a', 'transmission', '90000000-0000-4000-8000-000000000001', 'Texte libre', true)$$,
  '42501', null,
  'Un consentement de transmission ne peut pas être rédigé par le client'
);

select matches(
  (select contenu from public.texte_consentement('90000000-0000-4000-8000-000000000001')),
  'Karim P\. transmette mon profil public, mon lien de CV et le projet "Projet de Julie" à l''équipe recrutement de Entreprise Test, pour le poste "alternance back-end"',
  'Le texte du consentement dit exactement qui reçoit quoi et pourquoi'
);

select lives_ok(
  $$select public.repondre_transmission('90000000-0000-4000-8000-000000000001', true)$$,
  'Le junior accepte la transmission'
);

select lives_ok(
  $$update public.portes set affichee = true where id = '90000000-0000-4000-8000-000000000001'$$,
  'Le junior affiche la recommandation sur son profil'
);

select lives_ok(
  $$select public.repondre_transmission('90000000-0000-4000-8000-000000000001', false)$$,
  'Le junior retire son accord'
);

reset role;

select is(
  (select count(*)::int from public.consentements
   where porte_id = '90000000-0000-4000-8000-000000000001' and type = 'transmission'),
  2,
  'L''accord puis le retrait sont enregistrés (deux lignes)'
);

select throws_ok(
  $$update public.consentements set accorde = true where porte_id = '90000000-0000-4000-8000-000000000001'$$,
  'P0001', 'La table consentements est en ajout seul.',
  'Les consentements ne se modifient jamais, même en superutilisateur'
);

select * from finish();
rollback;
