-- =============================================================================
-- Étape 11 : planifications (Supabase Cron, gratuit, à la minute près),
-- statistiques du RAT, conservation des données (règle 6).
-- Les planifications créent des tâches ; le worker les exécute.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- stats_rat() : les chiffres du RAT, hors données de démo.
-- (plpgsql : la table `preuves` est créée à l'étape 12.)
-- -----------------------------------------------------------------------------
create or replace function public.stats_rat()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_resultat jsonb;
begin
  with conv as (
    select m.conversation_id, count(distinct m.auteur_id) as nb_auteurs
    from public.messages m
    join public.profils p on p.id = m.auteur_id
    where not p.demo
    group by m.conversation_id
  )
  select jsonb_build_object(
    'projets_publies', (select count(*) from public.projets where not demo),
    'projets_relus', (select count(*) from public.projets where not demo and premier_conseil_at is not null),
    'delai_median_heures', (
      select round((percentile_cont(0.5) within group (
        order by extract(epoch from (premier_conseil_at - created_at))
      ) / 3600)::numeric, 1)
      from public.projets where not demo and premier_conseil_at is not null
    ),
    'portes_recommandation', (
      select count(*) from public.portes po join public.projets pr on pr.id = po.projet_id
      where po.type = 'recommandation' and not pr.demo
    ),
    'portes_echange', (
      select count(*) from public.portes po join public.projets pr on pr.id = po.projet_id
      where po.type = 'echange' and not pr.demo
    ),
    'portes_acceptees', (
      select count(*) from public.portes po join public.projets pr on pr.id = po.projet_id
      where po.statut = 'acceptee' and not pr.demo
    ),
    'conversations', (select count(*) from conv),
    -- Une « vraie discussion » = une conversation où les deux personnes ont écrit.
    'taux_vraies_discussions', (
      select case when count(*) = 0 then null
        else round(count(*) filter (where nb_auteurs >= 2)::numeric / count(*), 2) end
      from conv
    ),
    'signatures', (
      select count(*) from public.preuves pv join public.profils p on p.id = pv.etudiant_id
      where pv.statut = 'validee' and not p.demo
    ),
    'calcule_at', now()
  ) into v_resultat;
  return v_resultat;
end;
$$;
revoke execute on function public.stats_rat() from public, anon, authenticated;
grant execute on function public.stats_rat() to service_role;

-- -----------------------------------------------------------------------------
-- Digest quotidien : une tâche `digest_pros` par pro abonné qui a de nouveaux
-- projets dans ses domaines (cle_unicite : un seul digest par pro et par jour).
-- -----------------------------------------------------------------------------
create or replace function public.planifier_digests()
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.taches (type, donnees, cle_unicite)
  select 'digest_pros',
         jsonb_build_object('profil_id', p.id),
         'digest:' || p.id || ':' || to_char(now(), 'YYYY-MM-DD')
  from public.profils p
  where p.digest_quotidien
    and p.statut = 'en_poste'
    and exists (
      select 1
      from public.projets pr
      join public.profils a on a.id = pr.auteur_id
      where pr.created_at > now() - interval '1 day'
        and not a.profil_masque
        and a.id <> p.id
        and a.domaines && p.domaines
    )
  on conflict (cle_unicite) do nothing;
$$;
revoke execute on function public.planifier_digests() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Conservation (règle 6). Supprime les lignes expirées et renvoie au worker :
--  - les chemins des preuves à effacer du bucket (12 mois après la décision) ;
--  - les comptes à supprimer (inactifs 2 ans, prévenus il y a plus de 30 jours).
-- -----------------------------------------------------------------------------
create or replace function public.purger_conservation()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_chemins text[];
  v_comptes uuid[];
begin
  delete from public.journal_ia where created_at < now() - interval '12 months';
  delete from public.signalements where statut = 'traite' and created_at < now() - interval '12 months';
  delete from public.taches where statut in ('faite', 'echec') and termine_at < now() - interval '12 months';
  delete from public.notifications where lu and created_at < now() - interval '6 months';

  select coalesce(array_agg(fichier_chemin), '{}') into v_chemins
  from public.preuves
  where statut in ('validee', 'refusee')
    and valide_at < now() - interval '12 months'
    and fichier_chemin is not null;
  update public.preuves set fichier_chemin = null where fichier_chemin = any (v_chemins);

  select coalesce(array_agg(id), '{}') into v_comptes
  from public.profils
  where inactivite_prevenue_at < now() - interval '30 days'
    and derniere_activite_at < now() - interval '2 years';

  return jsonb_build_object('chemins', to_jsonb(v_chemins), 'comptes', to_jsonb(v_comptes));
end;
$$;
revoke execute on function public.purger_conservation() from public, anon, authenticated;
grant execute on function public.purger_conservation() to service_role;

-- Prévenance : compte inactif depuis 2 ans → notification + e-mail obligatoire.
-- La suppression intervient 30 jours plus tard (purger_conservation).
create or replace function public.prevenir_inactivite()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profil uuid;
  v_nb int := 0;
begin
  for v_profil in
    select id from public.profils
    where derniere_activite_at < now() - interval '2 years'
      and inactivite_prevenue_at is null
      and not demo
  loop
    update public.profils set inactivite_prevenue_at = now() where id = v_profil;
    perform public.notifier(
      v_profil, 'inactivite',
      jsonb_build_object('date_suppression', to_char(now() + interval '30 days', 'DD/MM/YYYY')),
      'obligatoire'
    );
    v_nb := v_nb + 1;
  end loop;
  return v_nb;
end;
$$;
revoke execute on function public.prevenir_inactivite() from public, anon, authenticated;
grant execute on function public.prevenir_inactivite() to service_role;

-- -----------------------------------------------------------------------------
-- Les 5 planifications (UTC). Avec 'porte-worker' (étape 2), cron.job en compte 5.
-- -----------------------------------------------------------------------------
-- 18 h à Paris en hiver : digest des pros abonnés.
select cron.schedule('porte-digest-pros', '0 17 * * *', 'select public.planifier_digests()');

-- 6 h UTC : chiffres du RAT postés sur Discord.
select cron.schedule(
  'porte-stats-quotidiennes', '0 6 * * *',
  $$select public.creer_tache('stats_quotidiennes', '{}'::jsonb, 'stats:' || to_char(now(), 'YYYY-MM-DD'))$$
);

-- Toutes les heures : projets restés sans conseil depuis 48 h → alerte Discord.
select cron.schedule(
  'porte-relance-sans-conseil', '0 * * * *',
  $$select public.creer_tache('relance_sans_conseil', '{}'::jsonb, 'relance:' || to_char(now(), 'YYYY-MM-DD-HH24'))$$
);

-- 3 h UTC : conservation + prévenance d'inactivité.
select cron.schedule(
  'porte-conservation', '0 3 * * *',
  $$select public.creer_tache('purge_conservation', '{}'::jsonb, 'purge:' || to_char(now(), 'YYYY-MM-DD'));
    select public.creer_tache('prevenance_inactivite', '{}'::jsonb, 'prevenance:' || to_char(now(), 'YYYY-MM-DD'))$$
);
