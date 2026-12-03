-- Sezam 14 : politiques RLS plus rapides.
-- auth.uid() appelé directement dans une politique est réévalué pour CHAQUE ligne lue.
-- Écrit (select auth.uid()), Postgres le calcule une seule fois par requête (initPlan).
-- Même logique, mêmes rôles, mêmes commandes : seules les expressions using / with check changent.
-- Liste tirée de pg_policies le 2026-12-03 (44 politiques, aucune n'utilisait déjà select).

alter policy abonnements_ajout on public.abonnements
  with check (((suiveur_id = (select auth.uid())) AND (NOT prive.bloque_entre(suiveur_id, suivi_id))));

alter policy abonnements_cloche on public.abonnements
  using ((suiveur_id = (select auth.uid())))
  with check ((suiveur_id = (select auth.uid())));

alter policy abonnements_retrait on public.abonnements
  using ((suiveur_id = (select auth.uid())));

alter policy alternances_declaration on public.alternances
  with check (((eleve_id = (select auth.uid())) AND (ecole_id = ( SELECT profils.ecole_id
   FROM profils
  WHERE (profils.id = (select auth.uid())))) AND ((preuve_chemin IS NULL) OR (split_part(preuve_chemin, '/'::text, 1) = ((select auth.uid()))::text))));

alter policy alternances_lecture on public.alternances
  using (((eleve_id = (select auth.uid())) OR prive.est_admin_ecole(ecole_id)));

alter policy blocages_ajout on public.blocages
  with check ((auteur_id = (select auth.uid())));

alter policy blocages_mes on public.blocages
  using (((auteur_id = (select auth.uid())) OR (cible_id = (select auth.uid()))));

alter policy blocages_retrait on public.blocages
  using ((auteur_id = (select auth.uid())));

alter policy candidatures_envoi on public.candidatures
  with check (((membre_id = (select auth.uid())) AND (EXISTS ( SELECT 1
   FROM offres o
  WHERE ((o.id = candidatures.offre_id) AND (o.statut = 'ouverte'::text))))));

alter policy candidatures_lecture on public.candidatures
  using (((membre_id = (select auth.uid())) OR prive.recruteur_de_offre(offre_id)));

alter policy commentaires_ajout on public.commentaires
  with check ((auteur_id = (select auth.uid())));

alter policy commentaires_suppr on public.commentaires
  using ((auteur_id = (select auth.uid())));

alter policy demandes_lecture on public.demandes_ecole
  using (((eleve_id = (select auth.uid())) OR prive.est_admin_ecole(ecole_id)));

alter policy experiences_ajout on public.experiences
  with check (((profil_id = (select auth.uid())) AND (NOT prive.moi_demo())));

alter policy experiences_modif on public.experiences
  using (((profil_id = (select auth.uid())) AND (NOT prive.moi_demo())))
  with check (((profil_id = (select auth.uid())) AND (NOT prive.moi_demo())));

alter policy experiences_suppr on public.experiences
  using (((profil_id = (select auth.uid())) AND (NOT prive.moi_demo())));

alter policy jaime_ajout on public.jaime
  with check ((profil_id = (select auth.uid())));

alter policy jaime_retrait on public.jaime
  using ((profil_id = (select auth.uid())));

alter policy medias_ajout on public.medias
  with check (((EXISTS ( SELECT 1
   FROM posts p
  WHERE ((p.id = medias.post_id) AND (p.auteur_id = (select auth.uid()))))) AND (split_part(chemin, '/'::text, 1) = ((select auth.uid()))::text)));

alter policy medias_suppr on public.medias
  using ((EXISTS ( SELECT 1
   FROM posts p
  WHERE ((p.id = medias.post_id) AND (p.auteur_id = (select auth.uid())) AND (NOT p.demo)))));

alter policy messages_envoi on public.messages
  with check (((auteur_id = (select auth.uid())) AND prive.est_participant(conversation_id) AND (NOT prive.conversation_bloquee(conversation_id))));

alter policy messages_suppression on public.messages
  using ((auteur_id = (select auth.uid())))
  with check ((auteur_id = (select auth.uid())));

alter policy notifications_lu on public.notifications
  using ((profil_id = (select auth.uid())))
  with check ((profil_id = (select auth.uid())));

alter policy notifications_mes on public.notifications
  using ((profil_id = (select auth.uid())));

alter policy notifications_suppr on public.notifications
  using ((profil_id = (select auth.uid())));

alter policy offres_creation on public.offres
  with check (((entreprise_id = prive.mon_entreprise()) AND (auteur_id = (select auth.uid()))));

alter policy enregistrees_ajout on public.offres_enregistrees
  with check ((membre_id = (select auth.uid())));

alter policy enregistrees_mes on public.offres_enregistrees
  using ((membre_id = (select auth.uid())));

alter policy enregistrees_retrait on public.offres_enregistrees
  using ((membre_id = (select auth.uid())));

alter policy participants_ma_ligne on public.participants
  using ((profil_id = (select auth.uid())))
  with check ((profil_id = (select auth.uid())));

alter policy posts_creation on public.posts
  with check ((auteur_id = (select auth.uid())));

alter policy posts_lecture on public.posts
  using (((visibilite = 'public'::text) OR (auteur_id = (select auth.uid())) OR (EXISTS ( SELECT 1
   FROM abonnements a
  WHERE ((a.suiveur_id = (select auth.uid())) AND (a.suivi_id = posts.auteur_id))))));

alter policy posts_modif on public.posts
  using (((auteur_id = (select auth.uid())) AND (NOT demo)))
  with check (((auteur_id = (select auth.uid())) AND (NOT demo)));

alter policy posts_suppr on public.posts
  using (((auteur_id = (select auth.uid())) AND (NOT demo)));

alter policy profils_mise_a_jour on public.profils
  using ((id = (select auth.uid())))
  with check ((id = (select auth.uid())));

alter policy recommandations_ajout on public.recommandations
  with check (((auteur_id = (select auth.uid())) AND (NOT prive.bloque_entre(auteur_id, cible_id))));

alter policy recommandations_retrait on public.recommandations
  using ((auteur_id = (select auth.uid())));

alter policy signalements_ajout on public.signalements
  with check ((auteur_id = (select auth.uid())));

alter policy vues_ajout on public.vues_profil
  with check (((vu_par = (select auth.uid())) AND (profil_id <> (select auth.uid()))));

alter policy vues_lecture on public.vues_profil
  using ((profil_id = (select auth.uid())));

alter policy sezam_fichiers_ajout on storage.objects
  with check (((bucket_id = ANY (ARRAY['medias'::text, 'cv'::text, 'preuves'::text])) AND ((storage.foldername(name))[1] = ((select auth.uid()))::text)));

alter policy sezam_fichiers_lecture_proprietaire on storage.objects
  using (((bucket_id = ANY (ARRAY['medias'::text, 'cv'::text, 'preuves'::text])) AND ((storage.foldername(name))[1] = ((select auth.uid()))::text)));

alter policy sezam_fichiers_modif on storage.objects
  using (((bucket_id = ANY (ARRAY['medias'::text, 'cv'::text, 'preuves'::text])) AND ((storage.foldername(name))[1] = ((select auth.uid()))::text)));

alter policy sezam_fichiers_suppr on storage.objects
  using (((bucket_id = ANY (ARRAY['medias'::text, 'cv'::text, 'preuves'::text])) AND ((storage.foldername(name))[1] = ((select auth.uid()))::text)));
