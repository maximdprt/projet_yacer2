-- =============================================================================
-- Données de DÉMO (toutes marquées demo = true) — règle 24.
-- 1 école, 12 juniors, 5 pros vérifiés, 1 admin d'école, 20 projets pointant vers
-- de vrais dépôts publics open source, des commentaires, des republications,
-- 3 recommandations, 1 échange et 8 conversations réalistes.
--
-- Les profils sont FICTIFS. Les dépôts sont de vrais projets open source utilisés
-- comme exemples : ils n'ont pas été réalisés par ces profils, et chaque projet
-- le dit dans « Ce que j'ai fait moi-même ».
-- Les adresses sont en @demo.example.com (domaine réservé) : aucun e-mail n'est
-- envoyé aux profils démo (le worker les ignore).
-- Suppression : npm run demo:purge (fonction purger_demo()).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Comptes d'authentification (auth.users + auth.identities)
-- -----------------------------------------------------------------------------
with comptes (id, email) as (
  values
    ('10000000-0000-4000-8000-000000000001'::uuid, 'lea.martin@demo.example.com'),
    ('10000000-0000-4000-8000-000000000002'::uuid, 'yanis.haddad@demo.example.com'),
    ('10000000-0000-4000-8000-000000000003'::uuid, 'chloe.bernard@demo.example.com'),
    ('10000000-0000-4000-8000-000000000004'::uuid, 'malik.diallo@demo.example.com'),
    ('10000000-0000-4000-8000-000000000005'::uuid, 'ines.morel@demo.example.com'),
    ('10000000-0000-4000-8000-000000000006'::uuid, 'hugo.lefevre@demo.example.com'),
    ('10000000-0000-4000-8000-000000000007'::uuid, 'sarah.nguyen@demo.example.com'),
    ('10000000-0000-4000-8000-000000000008'::uuid, 'tom.garcia@demo.example.com'),
    ('10000000-0000-4000-8000-000000000009'::uuid, 'amel.benali@demo.example.com'),
    ('10000000-0000-4000-8000-000000000010'::uuid, 'lucas.petit@demo.example.com'),
    ('10000000-0000-4000-8000-000000000011'::uuid, 'nora.fontaine@demo.example.com'),
    ('10000000-0000-4000-8000-000000000012'::uuid, 'adam.roux@demo.example.com'),
    ('20000000-0000-4000-8000-000000000001'::uuid, 'karim.brahimi@demo.example.com'),
    ('20000000-0000-4000-8000-000000000002'::uuid, 'julie.mercier@demo.example.com'),
    ('20000000-0000-4000-8000-000000000003'::uuid, 'olivier.dumas@demo.example.com'),
    ('20000000-0000-4000-8000-000000000004'::uuid, 'fatou.sow@demo.example.com'),
    ('20000000-0000-4000-8000-000000000005'::uuid, 'pierre.lambert@demo.example.com'),
    ('30000000-0000-4000-8000-000000000001'::uuid, 'admin.ecole@demo.example.com')
),
utilisateurs as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  select
    '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email, '',
    now(), '{"provider": "email", "providers": ["email"]}', '{}', now() - interval '20 days', now(),
    '', '', '', ''
  from comptes
  returning id, email
)
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text,
       jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
       'email', now(), now(), now()
from utilisateurs;

-- -----------------------------------------------------------------------------
-- 2. École et entreprises (fictives)
-- -----------------------------------------------------------------------------
insert into public.ecoles (id, nom, ville, code_invitation, demo) values
  ('40000000-0000-4000-8000-000000000001', 'École démo du numérique', 'Lyon', 'DEMO2026', true);

insert into public.entreprises (id, nom, site_url, demo) values
  ('50000000-0000-4000-8000-000000000001', 'Nébula Santé (démo)', null, true),
  ('50000000-0000-4000-8000-000000000002', 'Kiwi Logistique (démo)', null, true),
  ('50000000-0000-4000-8000-000000000003', 'Atelier Pixel (démo)', null, true),
  ('50000000-0000-4000-8000-000000000004', 'Banque Horizon (démo)', null, true),
  ('50000000-0000-4000-8000-000000000005', 'Studio Orbite (démo)', null, true);

-- -----------------------------------------------------------------------------
-- 3. Profils
-- -----------------------------------------------------------------------------
-- Juniors (en recherche d'alternance), rattachés à l'école démo.
insert into public.profils (
  id, pseudo, prenom, nom, titre, ville, banniere_couleur, statut, recherche_contrats, domaines,
  disponibilite, a_propos, competences, github_pseudo, ecole_id, visible_recruteurs,
  regles_acceptees_at, derniere_activite_at, demo, created_at
) values
  ('10000000-0000-4000-8000-000000000001', 'lea-martin', 'Léa', 'Martin', 'Développeuse back-end en formation', 'Lyon', 'violet', 'en_recherche', '{alternance}', '{back-end}', current_date + 30, 'Profil fictif de démonstration. J''aime les API propres et les tests.', '{Node.js,Express,PostgreSQL}', 'expressjs', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '2 hours', true, now() - interval '20 days'),
  ('10000000-0000-4000-8000-000000000002', 'yanis-haddad', 'Yanis', 'Haddad', 'Étudiant en développement Python', 'Lyon', 'vert', 'en_recherche', '{alternance,stage}', '{back-end,data}', current_date + 15, 'Profil fictif de démonstration.', '{Python,Flask,SQL}', 'pallets', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '5 hours', true, now() - interval '19 days'),
  ('10000000-0000-4000-8000-000000000003', 'chloe-bernard', 'Chloé', 'Bernard', 'Future développeuse full-stack', 'Villeurbanne', 'corail', 'en_recherche', '{alternance}', '{full-stack,back-end}', current_date + 45, 'Profil fictif de démonstration.', '{Python,FastAPI,Docker}', 'fastapi', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '1 day', true, now() - interval '18 days'),
  ('10000000-0000-4000-8000-000000000004', 'malik-diallo', 'Malik', 'Diallo', 'Passionné d''outillage front-end', 'Lyon', 'ambre', 'en_recherche', '{alternance}', '{front-end}', current_date + 10, 'Profil fictif de démonstration.', '{TypeScript,Vite,React}', 'vitejs', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '3 hours', true, now() - interval '17 days'),
  ('10000000-0000-4000-8000-000000000005', 'ines-morel', 'Inès', 'Morel', 'Développeuse front-end junior', 'Lyon', 'rose', 'en_recherche', '{alternance}', '{front-end,design-produit}', current_date + 60, 'Profil fictif de démonstration.', '{Svelte,CSS,Accessibilité}', 'sveltejs', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '2 days', true, now() - interval '16 days'),
  ('10000000-0000-4000-8000-000000000006', 'hugo-lefevre', 'Hugo', 'Lefèvre', 'Étudiant, curieux des outils en ligne de commande', 'Grenoble', 'violet', 'en_recherche', '{alternance,stage}', '{back-end,devops}', current_date + 20, 'Profil fictif de démonstration.', '{Go,Rust,Linux}', 'charmbracelet', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '6 hours', true, now() - interval '15 days'),
  ('10000000-0000-4000-8000-000000000007', 'sarah-nguyen', 'Sarah', 'Nguyen', 'Développeuse Go en devenir', 'Lyon', 'vert', 'en_recherche', '{alternance}', '{back-end,devops}', current_date + 30, 'Profil fictif de démonstration.', '{Go,SQLite,Docker}', 'pocketbase', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '8 hours', true, now() - interval '14 days'),
  ('10000000-0000-4000-8000-000000000008', 'tom-garcia', 'Tom', 'Garcia', 'Étudiant full-stack', 'Saint-Étienne', 'corail', 'en_recherche', '{alternance}', '{full-stack}', current_date + 25, 'Profil fictif de démonstration.', '{Next.js,TypeScript,PostgreSQL}', 'umami-software', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '12 hours', true, now() - interval '13 days'),
  ('10000000-0000-4000-8000-000000000009', 'amel-benali', 'Amel', 'Benali', 'Data et machine learning', 'Lyon', 'ambre', 'en_recherche', '{alternance}', '{data,ia}', current_date + 40, 'Profil fictif de démonstration.', '{Python,PyTorch,Algorithmes}', 'TheAlgorithms', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '4 hours', true, now() - interval '12 days'),
  ('10000000-0000-4000-8000-000000000010', 'lucas-petit', 'Lucas', 'Petit', 'Développeur back-end en formation', 'Lyon', 'rose', 'en_recherche', '{alternance,cdd}', '{back-end}', current_date + 35, 'Profil fictif de démonstration.', '{Rust,CLI,Git}', 'tldr-pages', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '1 day', true, now() - interval '11 days'),
  ('10000000-0000-4000-8000-000000000011', 'nora-fontaine', 'Nora', 'Fontaine', 'Étudiante en développement web', 'Annecy', 'violet', 'en_recherche', '{alternance}', '{back-end,full-stack}', current_date + 50, 'Profil fictif de démonstration.', '{Python,Django,HTML}', 'django', '40000000-0000-4000-8000-000000000001', false, now(), now() - interval '3 days', true, now() - interval '10 days'),
  ('10000000-0000-4000-8000-000000000012', 'adam-roux', 'Adam', 'Roux', 'Front-end et design system', 'Lyon', 'vert', 'en_recherche', '{alternance}', '{front-end}', current_date + 30, 'Profil fictif de démonstration.', '{CSS,Tailwind,TypeScript}', 'tailwindlabs', '40000000-0000-4000-8000-000000000001', true, now(), now() - interval '7 hours', true, now() - interval '9 days');

-- github_pseudo : le lien GitHub est obligatoire pour un junior. On pointe vers des
-- comptes d'ORGANISATIONS open source existantes (avatar affiché), jamais vers une personne.

-- Pros vérifiés (en poste).
insert into public.profils (
  id, pseudo, prenom, nom, titre, ville, banniere_couleur, statut, pro_verifie, recrute, domaines,
  a_propos, competences, entreprise_id, poste, digest_quotidien, regles_acceptees_at, demo, created_at
) values
  ('20000000-0000-4000-8000-000000000001', 'karim-brahimi', 'Karim', 'Brahimi', 'Lead développeur back-end', 'Lyon', 'ambre', 'en_poste', true, true, '{back-end,full-stack}', 'Profil fictif de démonstration.', '{Node.js,PostgreSQL,Architecture}', '50000000-0000-4000-8000-000000000001', 'Lead back-end', true, now(), true, now() - interval '20 days'),
  ('20000000-0000-4000-8000-000000000002', 'julie-mercier', 'Julie', 'Mercier', 'Ingénieure data', 'Paris', 'violet', 'en_poste', true, true, '{data,ia,back-end}', 'Profil fictif de démonstration.', '{Python,Spark,MLOps}', '50000000-0000-4000-8000-000000000002', 'Ingénieure data', false, now(), true, now() - interval '20 days'),
  ('20000000-0000-4000-8000-000000000003', 'olivier-dumas', 'Olivier', 'Dumas', 'Développeur front-end senior', 'Lyon', 'corail', 'en_poste', true, false, '{front-end,design-produit}', 'Profil fictif de démonstration.', '{React,TypeScript,Accessibilité}', '50000000-0000-4000-8000-000000000003', 'Front-end senior', true, now(), true, now() - interval '20 days'),
  ('20000000-0000-4000-8000-000000000004', 'fatou-sow', 'Fatou', 'Sow', 'Ingénieure DevOps', 'Grenoble', 'vert', 'en_poste', true, true, '{devops,back-end}', 'Profil fictif de démonstration.', '{Kubernetes,Go,Terraform}', '50000000-0000-4000-8000-000000000004', 'Ingénieure DevOps', false, now(), true, now() - interval '20 days'),
  ('20000000-0000-4000-8000-000000000005', 'pierre-lambert', 'Pierre', 'Lambert', 'CTO de studio', 'Lyon', 'rose', 'en_poste', true, true, '{full-stack,front-end}', 'Profil fictif de démonstration.', '{Next.js,Product,Mentorat}', '50000000-0000-4000-8000-000000000005', 'CTO', false, now(), true, now() - interval '20 days');

-- Administrateur de l'école démo (en poste, non pro vérifié).
insert into public.profils (id, pseudo, prenom, nom, titre, ville, statut, ecole_id, regles_acceptees_at, demo)
values ('30000000-0000-4000-8000-000000000001', 'admin-ecole-demo', 'Camille', 'Durand', 'Chargée des relations entreprises', 'Lyon', 'en_poste', '40000000-0000-4000-8000-000000000001', now(), true);
insert into public.ecole_admins (ecole_id, profil_id)
values ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001');

-- -----------------------------------------------------------------------------
-- 4. Onglets (quelques-uns, pour montrer le rangement)
-- -----------------------------------------------------------------------------
insert into public.onglets (id, profil_id, nom, ordre) values
  ('70000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'API', 1),
  ('70000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Outils', 2),
  ('70000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000006', 'Ligne de commande', 1);

-- -----------------------------------------------------------------------------
-- 5. Projets (20) — vrais dépôts publics open source, profils fictifs.
-- -----------------------------------------------------------------------------
insert into public.projets (
  id, auteur_id, onglet_id, titre, texte, github_url, demo_url, stack, fait_moi_meme, a_relire,
  construit_avec, demo, created_at, updated_at
)
select
  p.id::uuid, p.auteur::uuid, p.onglet::uuid, p.titre, p.texte, p.github, p.demo_url, p.stack,
  'Donnée de démo : ce dépôt open source sert d''exemple, il n''a pas été réalisé par ce profil fictif.',
  p.a_relire, p.construit, true,
  now() - (p.jours || ' days')::interval, now() - (p.jours || ' days')::interval
from (values
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', 'Étude d''un framework web minimaliste pour Node.js', 'J''ai décortiqué le routage et les middlewares pour comprendre comment une requête traverse l''application.', 'https://github.com/expressjs/express', null, '{Node.js,JavaScript,HTTP}', 'L''organisation des middlewares et la gestion des erreurs.', 'sans_ia', null, '12'),
  ('60000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000002', 'Lire le code d''un client API open source', 'Exploration d''un client HTTP open source pour tester des API : architecture, gestion de l''état, extensions.', 'https://github.com/hoppscotch/hoppscotch', 'https://hoppscotch.io', '{TypeScript,Vue,API}', 'La structure du monorepo.', 'les_deux', 'L''IA m''a aidée à résumer l''arborescence, j''ai vérifié moi-même chaque module.', '10'),
  ('60000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', null, 'Micro-framework Python : routes et templates', 'Comment un micro-framework Python organise ses routes, son contexte de requête et ses extensions.', 'https://github.com/pallets/flask', null, '{Python,WSGI,Jinja}', 'Le contexte d''application et de requête.', 'sans_ia', null, '11'),
  ('60000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000003', null, 'API Python typée et documentée automatiquement', 'Étude d''un framework d''API Python basé sur les annotations de type, avec documentation OpenAPI générée.', 'https://github.com/fastapi/fastapi', null, '{Python,FastAPI,OpenAPI}', 'L''injection de dépendances.', 'avec_ia', 'J''ai demandé à l''IA d''expliquer l''injection de dépendances, puis je l''ai reproduite dans un petit exemple.', '9'),
  ('60000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000004', null, 'Outil de build front-end ultra-rapide', 'Comprendre le serveur de développement à modules ES natifs et le passage en production.', 'https://github.com/vitejs/vite', 'https://vite.dev', '{TypeScript,Vite,Rollup}', 'Le fonctionnement du rechargement à chaud.', 'sans_ia', null, '9'),
  ('60000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000005', null, 'Un compilateur d''interfaces web', 'Étude d''un framework qui compile les composants au lieu d''embarquer un runtime lourd.', 'https://github.com/sveltejs/svelte', 'https://svelte.dev', '{JavaScript,Svelte,Compilateur}', 'Le système de réactivité.', 'sans_ia', null, '8'),
  ('60000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000005', null, 'Tableau blanc collaboratif dessiné à la main', 'Exploration d''un tableau blanc open source : rendu canvas, collaboration, export.', 'https://github.com/excalidraw/excalidraw', 'https://excalidraw.com', '{React,TypeScript,Canvas}', 'Le rendu et l''accessibilité des formes.', 'les_deux', 'L''IA m''a servi à générer des tests de rendu que j''ai relus un par un.', '8'),
  ('60000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000012', null, 'Interactions HTML sans écrire de JavaScript', 'Étude d''une bibliothèque qui étend HTML avec des attributs pour faire des requêtes et remplacer du contenu.', 'https://github.com/bigskysoftware/htmx', 'https://htmx.org', '{JavaScript,HTML,Hypermedia}', 'Le cycle de vie d''une requête déclenchée par un attribut.', 'sans_ia', null, '7'),
  ('60000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000006', '70000000-0000-4000-8000-000000000003', 'Interface Git dans le terminal', 'Étude d''une interface terminal pour Git écrite en Go : vues, raccourcis, commandes.', 'https://github.com/jesseduffield/lazygit', null, '{Go,Git,TUI}', 'L''organisation des contrôleurs.', 'sans_ia', null, '7'),
  ('60000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000006', '70000000-0000-4000-8000-000000000003', 'Framework d''applications terminal en Go', 'Comprendre l''architecture modèle-mise à jour-vue appliquée aux interfaces en ligne de commande.', 'https://github.com/charmbracelet/bubbletea', null, '{Go,TUI,Elm architecture}', 'La boucle de messages.', 'avec_ia', 'L''IA m''a expliqué l''architecture Elm ; j''ai écrit un mini-exemple sans aide.', '6'),
  ('60000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000010', null, 'Recherche récursive ultra-rapide dans les fichiers', 'Étude d''un outil de recherche en Rust : parcours de répertoires, regex, respect du .gitignore.', 'https://github.com/BurntSushi/ripgrep', null, '{Rust,Regex,CLI}', 'Le parallélisme du parcours.', 'sans_ia', null, '6'),
  ('60000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000007', null, 'Back-end complet dans un seul binaire', 'Exploration d''un back-end open source en Go avec base SQLite intégrée, authentification et temps réel.', 'https://github.com/pocketbase/pocketbase', 'https://pocketbase.io', '{Go,SQLite,Temps réel}', 'Le système de règles d''accès.', 'sans_ia', null, '5'),
  ('60000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000008', null, 'Statistiques web respectueuses de la vie privée', 'Étude d''un outil d''analyse d''audience open source, sans cookies tiers.', 'https://github.com/umami-software/umami', 'https://umami.is', '{Next.js,TypeScript,PostgreSQL}', 'Le modèle de données des événements.', 'les_deux', 'L''IA m''a aidé à écrire des requêtes SQL d''exemple, que j''ai vérifiées.', '5'),
  ('60000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000009', null, 'Algorithmes classiques implémentés en Python', 'Parcours d''une collection d''algorithmes : tris, graphes, programmation dynamique.', 'https://github.com/TheAlgorithms/Python', null, '{Python,Algorithmes,Tests}', 'Les algorithmes de graphes.', 'sans_ia', null, '4'),
  ('60000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000009', null, 'Entraîner un petit modèle de langage', 'Étude d''un dépôt pédagogique qui entraîne un modèle GPT de taille moyenne.', 'https://github.com/karpathy/nanoGPT', null, '{Python,PyTorch,Transformers}', 'La boucle d''entraînement.', 'avec_ia', 'J''ai utilisé l''IA pour comprendre l''attention ; les notes de lecture sont de moi.', '4'),
  ('60000000-0000-4000-8000-000000000016', '10000000-0000-4000-8000-000000000010', null, 'Un cat avec coloration syntaxique', 'Étude d''un clone de cat en Rust avec coloration syntaxique et intégration Git.', 'https://github.com/sharkdp/bat', null, '{Rust,CLI}', 'La détection du langage.', 'sans_ia', null, '3'),
  ('60000000-0000-4000-8000-000000000017', '10000000-0000-4000-8000-000000000010', null, 'Pages d''aide simplifiées pour la ligne de commande', 'Exploration d''un projet communautaire de pages d''aide courtes et pratiques.', 'https://github.com/tldr-pages/tldr', 'https://tldr.sh', '{Markdown,Communauté}', 'Le processus de contribution.', 'sans_ia', null, '3'),
  ('60000000-0000-4000-8000-000000000018', '10000000-0000-4000-8000-000000000011', null, 'Framework web Python « batteries incluses »', 'Étude de l''ORM et du système de migrations d''un grand framework web Python.', 'https://github.com/django/django', 'https://www.djangoproject.com', '{Python,Django,ORM}', 'Le système de migrations.', 'sans_ia', null, '2'),
  ('60000000-0000-4000-8000-000000000019', '10000000-0000-4000-8000-000000000012', null, 'CSS utilitaire : comment ça marche', 'Comprendre la génération de classes utilitaires et le moteur d''un framework CSS.', 'https://github.com/tailwindlabs/tailwindcss', 'https://tailwindcss.com', '{CSS,TypeScript,Rust}', 'La détection des classes utilisées.', 'les_deux', 'L''IA m''a aidé à lire le moteur en Rust ; j''ai écrit le résumé moi-même.', '2'),
  ('60000000-0000-4000-8000-000000000020', '10000000-0000-4000-8000-000000000008', null, 'Plateforme back-end open source sur PostgreSQL', 'Exploration de l''architecture d''une plateforme back-end open source bâtie sur PostgreSQL.', 'https://github.com/supabase/supabase', 'https://supabase.com', '{PostgreSQL,TypeScript,Auth}', 'La sécurité au niveau des lignes (RLS).', 'sans_ia', null, '1')
) as p(id, auteur, onglet, titre, texte, github, demo_url, stack, a_relire, construit, usage_ia, jours);

-- -----------------------------------------------------------------------------
-- 6. Commentaires des pros (conseils) et réponses des juniors
-- -----------------------------------------------------------------------------
insert into public.commentaires (id, projet_id, auteur_id, parent_id, contenu, created_at) values
  ('80000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', null, 'Bonne lecture du routage. Regarde aussi comment les erreurs asynchrones remontent jusqu''au gestionnaire final.', now() - interval '11 days'),
  ('80000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000001', 'Merci ! Je vais ajouter un exemple qui montre ce cas.', now() - interval '10 days'),
  ('80000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000002', null, 'Explique dans ton README pourquoi tu as choisi l''injection de dépendances plutôt qu''un singleton.', now() - interval '8 days'),
  ('80000000-0000-4000-8000-000000000004', '60000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000003', null, 'Très clair. Prochaine étape : mesurer le temps de démarrage avant et après un plugin.', now() - interval '8 days'),
  ('80000000-0000-4000-8000-000000000005', '60000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000003', null, 'Le point sur l''accessibilité des formes est intéressant : as-tu testé au lecteur d''écran ?', now() - interval '7 days'),
  ('80000000-0000-4000-8000-000000000006', '60000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000004', null, 'Belle analyse des règles d''accès. Comment ferais-tu pour les tester automatiquement ?', now() - interval '4 days'),
  ('80000000-0000-4000-8000-000000000007', '60000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000002', null, 'Ajoute la complexité de chaque algorithme de graphe dans tes notes.', now() - interval '3 days'),
  ('80000000-0000-4000-8000-000000000008', '60000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000005', null, 'Le modèle d''événements est bien expliqué. Pense aux index pour les requêtes par période.', now() - interval '4 days'),
  ('80000000-0000-4000-8000-000000000009', '60000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000004', null, 'Sympa ! Regarde comment les commandes Git sont exécutées et annulées.', now() - interval '6 days'),
  ('80000000-0000-4000-8000-000000000010', '60000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', null, 'Le contexte de requête est souvent mal compris, bravo pour l''explication.', now() - interval '10 days');

-- Le délai du premier conseil reprend la vraie date du premier commentaire d'un pro.
update public.projets pr
set premier_conseil_at = sub.premier
from (
  select c.projet_id, min(c.created_at) as premier
  from public.commentaires c join public.profils p on p.id = c.auteur_id
  where p.statut = 'en_poste'
  group by c.projet_id
) sub
where pr.id = sub.projet_id;

-- -----------------------------------------------------------------------------
-- 7. Likes et abonnements
-- -----------------------------------------------------------------------------
insert into public.likes (projet_id, profil_id) values
  ('60000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001'),
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002'),
  ('60000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000002'),
  ('60000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000003'),
  ('60000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000012'),
  ('60000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000003'),
  ('60000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000004'),
  ('60000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000003');

insert into public.abonnements (suiveur_id, suivi_id) values
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000003'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000005');

-- -----------------------------------------------------------------------------
-- 8. Portes : 3 recommandations (2 affichées, 1 en attente) et 1 échange
-- -----------------------------------------------------------------------------
insert into public.portes (
  id, type, pro_id, junior_id, projet_id, message, lien_rdv, poste_vise,
  transmission_demandee, affichee, statut, created_at, repondu_at
) values
  ('90000000-0000-4000-8000-000000000001', 'recommandation', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001',
   'Léa comprend vraiment ce qu''elle lit : son analyse des middlewares est précise et elle a tenu compte de mes retours.', null, 'Alternance back-end', false, true, 'acceptee', now() - interval '9 days', now() - interval '5 days'),
  ('90000000-0000-4000-8000-000000000002', 'recommandation', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004', '60000000-0000-4000-8000-000000000005',
   'Malik va au fond des outils qu''il utilise. Je le recommande pour une alternance front-end.', null, 'Alternance front-end', false, true, 'acceptee', now() - interval '6 days', now() - interval '3 days'),
  ('90000000-0000-4000-8000-000000000003', 'recommandation', '20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000004',
   'Chloé pose les bonnes questions sur ses choix d''architecture. J''aimerais transmettre son profil à mon équipe.', null, 'Alternance data / back-end', true, false, 'en_attente', now() - interval '2 days', null);

insert into public.portes (id, type, pro_id, junior_id, projet_id, message, lien_rdv, created_at) values
  ('90000000-0000-4000-8000-000000000004', 'echange', '20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000007', '60000000-0000-4000-8000-000000000012',
   'Ton analyse des règles d''accès m''a plu. On en parle 20 minutes ? Choisis un créneau qui t''arrange.', 'https://cal.com/', now() - interval '3 days');

-- -----------------------------------------------------------------------------
-- 9. Formations, republications, enregistrements
-- -----------------------------------------------------------------------------
insert into public.formations (profil_id, ecole_nom, diplome, debut, fin)
select id, 'École démo du numérique', 'Bachelor développement (fictif)', date '2024-09-01', date '2027-06-30'
from public.profils where demo and statut = 'en_recherche';

insert into public.formations (profil_id, ecole_nom, diplome, debut, fin) values
  ('20000000-0000-4000-8000-000000000001', 'Université démo', 'Master informatique (fictif)', date '2012-09-01', date '2017-06-30'),
  ('20000000-0000-4000-8000-000000000003', 'École d''ingénieurs démo', 'Diplôme d''ingénieur (fictif)', date '2010-09-01', date '2015-06-30');

insert into public.republications (profil_id, projet_id, commentaire, created_at) values
  ('20000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', 'Une lecture de code très propre, à suivre.', now() - interval '5 days'),
  ('20000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000005', null, now() - interval '3 days'),
  ('10000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000014', 'Super ressource pour réviser les graphes.', now() - interval '2 days');

insert into public.enregistrements (profil_id, projet_id) values
  ('20000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000015'),
  ('10000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000012');

-- -----------------------------------------------------------------------------
-- 10. Messagerie : 8 conversations réalistes.
-- Les 4 portes ont déjà ouvert 4 conversations (3 cartes « recommandation reçue »
-- et 1 carte « Choisir un créneau ») ; on recale leurs dates, puis on ajoute des
-- réponses et 4 autres conversations (des 👍, des posts envoyés).
-- Le seed tourne en contexte de confiance : les dates fournies sont conservées.
-- -----------------------------------------------------------------------------
update public.messages m set created_at = p.created_at
from public.portes p where m.porte_id = p.id;

do $$
declare
  v_conv uuid;
begin
  -- 1. Échange Fatou ↔ Sarah : la junior répond et réserve un créneau.
  v_conv := public.ouvrir_ou_trouver_conversation('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000007');
  insert into public.messages (conversation_id, auteur_id, contenu, type, created_at) values
    (v_conv, '10000000-0000-4000-8000-000000000007', 'Avec plaisir, merci ! Je réserve un créneau jeudi.', 'texte', now() - interval '2 days 20 hours'),
    (v_conv, '20000000-0000-4000-8000-000000000004', 'Parfait, à jeudi. Prépare deux ou trois questions sur tes tests.', 'texte', now() - interval '2 days 19 hours'),
    (v_conv, '10000000-0000-4000-8000-000000000007', '', 'like', now() - interval '2 days 18 hours');

  -- 2. Recommandation Karim → Léa : la junior remercie.
  v_conv := public.ouvrir_ou_trouver_conversation('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001');
  insert into public.messages (conversation_id, auteur_id, contenu, type, created_at) values
    (v_conv, '10000000-0000-4000-8000-000000000001', 'Merci beaucoup pour la recommandation, ça me touche !', 'texte', now() - interval '5 days'),
    (v_conv, '20000000-0000-4000-8000-000000000001', 'Tu l''as méritée. Tiens-moi au courant de tes candidatures.', 'texte', now() - interval '4 days 23 hours'),
    (v_conv, '10000000-0000-4000-8000-000000000001', '', 'like', now() - interval '4 days 22 hours');

  -- 3. Recommandation Olivier → Malik : un message court.
  v_conv := public.ouvrir_ou_trouver_conversation('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004');
  insert into public.messages (conversation_id, auteur_id, contenu, type, created_at) values
    (v_conv, '10000000-0000-4000-8000-000000000004', 'Merci Olivier ! Je l''affiche sur mon profil.', 'texte', now() - interval '3 days');

  -- 4. Recommandation en attente Julie → Chloé : pas encore de réponse (non lue pour Chloé).

  -- 5. Karim ↔ Yanis : discussion après un conseil.
  v_conv := public.ouvrir_ou_trouver_conversation('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002');
  insert into public.messages (conversation_id, auteur_id, contenu, type, created_at) values
    (v_conv, '20000000-0000-4000-8000-000000000001', 'Salut Yanis, ton explication du contexte de requête m''a plu. Tu cherches pour quand ?', 'texte', now() - interval '9 days'),
    (v_conv, '10000000-0000-4000-8000-000000000002', 'Merci ! Je cherche une alternance à partir de janvier.', 'texte', now() - interval '8 days 22 hours'),
    (v_conv, '20000000-0000-4000-8000-000000000001', 'Noté, je garde ton profil en tête.', 'texte', now() - interval '8 days 21 hours'),
    (v_conv, '10000000-0000-4000-8000-000000000002', '', 'like', now() - interval '8 days 20 hours');

  -- 6. Julie ↔ Amel : un post envoyé.
  v_conv := public.ouvrir_ou_trouver_conversation('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000009');
  insert into public.messages (conversation_id, auteur_id, contenu, type, projet_id, created_at) values
    (v_conv, '20000000-0000-4000-8000-000000000002', 'Regarde ce projet, il rejoint tes notes sur les graphes.', 'texte', null, now() - interval '1 day 4 hours'),
    (v_conv, '20000000-0000-4000-8000-000000000002', '', 'post', '60000000-0000-4000-8000-000000000015', now() - interval '1 day 3 hours 59 minutes'),
    (v_conv, '10000000-0000-4000-8000-000000000009', 'Merci, je regarde ce soir !', 'texte', null, now() - interval '1 day 2 hours');

  -- 7. Malik ↔ Léa (même école) : partage entre juniors.
  v_conv := public.ouvrir_ou_trouver_conversation('10000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001');
  insert into public.messages (conversation_id, auteur_id, contenu, type, projet_id, created_at) values
    (v_conv, '10000000-0000-4000-8000-000000000004', '', 'post', '60000000-0000-4000-8000-000000000020', now() - interval '20 hours'),
    (v_conv, '10000000-0000-4000-8000-000000000004', 'Tu as vu la partie sur la RLS ? Ça pourrait t''aider pour ton API.', 'texte', null, now() - interval '19 hours 59 minutes'),
    (v_conv, '10000000-0000-4000-8000-000000000001', 'Oui, très utile, merci !', 'texte', null, now() - interval '19 hours'),
    (v_conv, '10000000-0000-4000-8000-000000000004', '', 'like', null, now() - interval '18 hours 58 minutes');

  -- 8. Olivier ↔ Inès : conseil sur l'accessibilité (non lu pour Olivier).
  v_conv := public.ouvrir_ou_trouver_conversation('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000005');
  insert into public.messages (conversation_id, auteur_id, contenu, type, created_at) values
    (v_conv, '20000000-0000-4000-8000-000000000003', 'Ton point sur l''accessibilité des formes est intéressant. Tu veux qu''on en parle 15 minutes ?', 'texte', now() - interval '6 hours'),
    (v_conv, '10000000-0000-4000-8000-000000000005', 'Avec grand plaisir ! Je suis disponible demain après-midi.', 'texte', now() - interval '2 hours');
end;
$$;

-- Une réaction emoji, pour l'exemple.
insert into public.reactions_messages (message_id, profil_id, emoji)
select m.id, '20000000-0000-4000-8000-000000000001', '🚀'
from public.messages m
where m.auteur_id = '10000000-0000-4000-8000-000000000001' and m.contenu like 'Merci beaucoup pour la recommandation%';

-- Dates des conversations, et lectures : chacun a tout lu, sauf Chloé
-- (recommandation en attente) et Olivier (réponse d'Inès), qui ont du non lu.
update public.conversations c
set dernier_message_at = sub.dernier
from (select conversation_id, max(created_at) as dernier from public.messages group by conversation_id) sub
where c.id = sub.conversation_id;

update public.participants pa
set dernier_lu_at = coalesce((select max(m.created_at) from public.messages m where m.conversation_id = pa.conversation_id), now())
where pa.profil_id in (select id from public.profils where demo);

update public.participants
set dernier_lu_at = now() - interval '3 days'
where profil_id = '10000000-0000-4000-8000-000000000003';

update public.participants
set dernier_lu_at = now() - interval '5 hours'
where profil_id = '20000000-0000-4000-8000-000000000003'
  and conversation_id = public.conversation_entre('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000005');

-- Les e-mails déclenchés par ces données ne partiraient jamais (profils démo) : on vide la file.
delete from public.taches
where type = 'email'
  and donnees ? 'profil_id'
  and (donnees ->> 'profil_id')::uuid in (select id from public.profils where demo);
