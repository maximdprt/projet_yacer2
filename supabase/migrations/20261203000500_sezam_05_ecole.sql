-- =============================================================================
-- Sezam, migration 5 : espace école (alternances et preuves, certifications,
-- statistiques, élèves, lien d'invitation, admins) et publication temps réel.
-- Les écoles voient des NOMBRES de messages et de candidatures, jamais leur contenu.
-- =============================================================================

create table public.alternances (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.profils (id) on delete cascade,
  ecole_id uuid not null references public.ecoles (id) on delete cascade,
  entreprise text not null check (char_length(entreprise) between 1 and 120),
  debut date not null,
  preuve_chemin text,
  statut text not null default 'a_valider' check (statut in ('a_valider', 'validee', 'refusee', 'sans_preuve')),
  created_at timestamptz not null default now()
);
create index alternances_ecole_idx on public.alternances (ecole_id, statut);
alter table public.alternances enable row level security;
revoke all on public.alternances from anon, authenticated;
grant select on public.alternances to authenticated;
grant insert (eleve_id, ecole_id, entreprise, debut, preuve_chemin) on public.alternances to authenticated;
create policy alternances_lecture on public.alternances for select to authenticated
  using (eleve_id = auth.uid() or prive.est_admin_ecole(ecole_id));
create policy alternances_declaration on public.alternances for insert to authenticated
  with check (eleve_id = auth.uid()
              and ecole_id = (select ecole_id from public.profils where id = auth.uid())
              and (preuve_chemin is null or split_part(preuve_chemin, '/', 1) = auth.uid()::text));

-- Sans PDF, l'alternance est « sans preuve » (affichée « non vérifiée »).
create or replace function public.preparer_alternance()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.contexte_confiance() then
    new.statut := case when new.preuve_chemin is null then 'sans_preuve' else 'a_valider' end;
    new.created_at := now();
  end if;
  return new;
end;
$$;
create trigger alternances_preparation before insert on public.alternances
  for each row execute function public.preparer_alternance();

-- Preuves : lisibles par l'élève et les admins de son école.
create policy sezam_preuves_ecole on storage.objects for select to authenticated
  using (bucket_id = 'preuves' and exists (
    select 1 from public.alternances a
    where a.preuve_chemin = name and prive.est_admin_ecole(a.ecole_id)));

create or replace function prive.valider_alternance(p_id uuid, decision boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alt record;
begin
  select * into v_alt from public.alternances where id = p_id;
  if v_alt.id is null or not prive.est_admin_ecole(v_alt.ecole_id) then
    raise exception 'Action réservée aux admins de l''école.';
  end if;
  update public.alternances set statut = case when decision then 'validee' else 'refusee' end where id = p_id;
  if decision then
    perform prive.notifier(v_alt.eleve_id, 'alternance_validee', auth.uid(), p_id, v_alt.entreprise);
  end if;
end;
$$;
revoke execute on function prive.valider_alternance(uuid, boolean) from public, anon;
grant execute on function prive.valider_alternance(uuid, boolean) to authenticated;

create or replace function prive.certifier_eleve(p_demande uuid, decision boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dem record;
begin
  select * into v_dem from public.demandes_ecole where id = p_demande;
  if v_dem.id is null or not prive.est_admin_ecole(v_dem.ecole_id) then
    raise exception 'Action réservée aux admins de l''école.';
  end if;
  update public.demandes_ecole set statut = case when decision then 'certifie' else 'refuse' end where id = p_demande;
  if decision then
    update public.profils set ecole_id = v_dem.ecole_id, eleve_verifie = true where id = v_dem.eleve_id;
  else
    update public.profils set eleve_verifie = false, ecole_id = null
    where id = v_dem.eleve_id and ecole_id = v_dem.ecole_id;
  end if;
end;
$$;
revoke execute on function prive.certifier_eleve(uuid, boolean) from public, anon;
grant execute on function prive.certifier_eleve(uuid, boolean) to authenticated;

-- Une ligne par élève : nombres seulement, et statut calculé.
create or replace function prive.eleves_ecole_tout(p_ecole uuid)
returns table (
  id uuid, pseudo text, prenom text, nom text, avatar_url text, formation text, secteur text,
  commune_nom text, eleve_verifie boolean, nb_recos int, msg_recruteurs int, msg_recruteurs_30j int,
  candidatures int, entretiens int, statut text, entreprise_alternance text
)
language sql
stable
security definer
set search_path = ''
as $$
  with eleves as (
    select p.* from public.profils p
    where p.ecole_id = p_ecole and p.type = 'membre' and prive.est_admin_ecole(p_ecole)
  ),
  messages_recruteurs as (
    select pe.profil_id as eleve_id, m.created_at
    from public.participants pe
    join public.messages m on m.conversation_id = pe.conversation_id and m.auteur_id <> pe.profil_id
    join public.profils r on r.id = m.auteur_id and r.entreprise_id is not null
    where pe.profil_id in (select id from eleves)
  ),
  alt as (
    select distinct on (eleve_id) eleve_id, statut, entreprise
    from public.alternances where ecole_id = p_ecole and statut <> 'refusee'
    order by eleve_id, (statut = 'validee') desc, created_at desc
  )
  select e.id, e.pseudo, e.prenom, e.nom, e.avatar_url, e.formation, e.secteurs[1], e.commune_nom, e.eleve_verifie,
         e.nb_recos,
         (select count(*)::int from messages_recruteurs mr where mr.eleve_id = e.id),
         (select count(*)::int from messages_recruteurs mr where mr.eleve_id = e.id and mr.created_at > now() - interval '30 days'),
         (select count(*)::int from public.candidatures c where c.membre_id = e.id),
         (select count(*)::int from public.candidatures c where c.membre_id = e.id and c.statut = 'entretien'),
         case
           when a.statut = 'validee' then 'alternance_validee'
           when a.statut in ('a_valider', 'sans_preuve') then 'alternance_sans_preuve'
           when exists (select 1 from public.candidatures c where c.membre_id = e.id and c.statut = 'entretien') then 'entretien'
           when not exists (select 1 from messages_recruteurs mr where mr.eleve_id = e.id and mr.created_at > now() - interval '30 days')
             then 'a_accompagner'
           else 'en_recherche'
         end,
         a.entreprise
  from eleves e left join alt a on a.eleve_id = e.id;
$$;
revoke execute on function prive.eleves_ecole_tout(uuid) from public, anon, authenticated;

-- filtre : 'tous', 'en_recherche', 'alternance', 'a_accompagner' ; formation facultative.
create or replace function prive.eleves_ecole(p_ecole uuid, filtre text default 'tous', p_formation text default null)
returns table (
  id uuid, pseudo text, prenom text, nom text, avatar_url text, formation text, secteur text,
  commune_nom text, eleve_verifie boolean, nb_recos int, msg_recruteurs int, msg_recruteurs_30j int,
  candidatures int, entretiens int, statut text, entreprise_alternance text
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from prive.eleves_ecole_tout(p_ecole) e
  where (p_formation is null or p_formation = '' or e.formation = p_formation)
    and case coalesce(filtre, 'tous')
          when 'en_recherche' then e.statut in ('en_recherche', 'entretien', 'a_accompagner')
          when 'alternance' then e.statut in ('alternance_validee', 'alternance_sans_preuve')
          when 'a_accompagner' then e.statut = 'a_accompagner'
          else true
        end
  order by e.nom, e.prenom;
$$;
revoke execute on function prive.eleves_ecole(uuid, text, text) from public, anon;
grant execute on function prive.eleves_ecole(uuid, text, text) to authenticated;

-- Les 5 chiffres du tableau de bord.
create or replace function prive.stats_ecole(p_ecole uuid, p_formation text default null)
returns table (
  inscrits int, verifies int, recos int, recos_mois int, msg_recruteurs int,
  candidatures int, entretiens int, alternances int, taux_placement int, a_valider int
)
language sql
stable
security definer
set search_path = ''
as $$
  with e as (select * from prive.eleves_ecole(p_ecole, 'tous', p_formation))
  select
    (select count(*)::int from e),
    (select count(*)::int from e where eleve_verifie),
    (select coalesce(sum(nb_recos), 0)::int from e),
    (select count(*)::int from public.recommandations r
      where r.cible_id in (select id from e) and r.created_at > date_trunc('month', now())),
    (select coalesce(sum(msg_recruteurs), 0)::int from e),
    (select coalesce(sum(candidatures), 0)::int from e),
    (select coalesce(sum(entretiens), 0)::int from e),
    (select count(*)::int from e where statut in ('alternance_validee', 'alternance_sans_preuve')),
    (select case when count(*) = 0 then 0
            else round(100.0 * count(*) filter (where statut in ('alternance_validee', 'alternance_sans_preuve')) / count(*))::int end
     from e),
    (select count(*)::int from public.alternances a where a.ecole_id = p_ecole and a.statut in ('a_valider', 'sans_preuve'))
    + (select count(*)::int from public.demandes_ecole d where d.ecole_id = p_ecole and d.statut = 'a_valider')
  where prive.est_admin_ecole(p_ecole);
$$;
revoke execute on function prive.stats_ecole(uuid, text) from public, anon;
grant execute on function prive.stats_ecole(uuid, text) to authenticated;

create or replace function prive.code_invitation_ecole(p_ecole uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select code_invitation from public.ecoles where id = p_ecole and prive.est_admin_ecole(p_ecole);
$$;
revoke execute on function prive.code_invitation_ecole(uuid) from public, anon;
grant execute on function prive.code_invitation_ecole(uuid) to authenticated;

create or replace function prive.regenerer_code_ecole(p_ecole uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
begin
  if not prive.est_admin_ecole(p_ecole) then raise exception 'Action réservée aux admins de l''école.'; end if;
  update public.ecoles set code_invitation = v_code where id = p_ecole;
  return v_code;
end;
$$;
revoke execute on function prive.regenerer_code_ecole(uuid) from public, anon;
grant execute on function prive.regenerer_code_ecole(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Enveloppes publiques
-- -----------------------------------------------------------------------------
create or replace function public.valider_alternance(p_id uuid, decision boolean)
returns void language sql security invoker set search_path = ''
as $$ select prive.valider_alternance(p_id, decision) $$;
revoke execute on function public.valider_alternance(uuid, boolean) from public;
grant execute on function public.valider_alternance(uuid, boolean) to authenticated;

create or replace function public.certifier_eleve(p_demande uuid, decision boolean)
returns void language sql security invoker set search_path = ''
as $$ select prive.certifier_eleve(p_demande, decision) $$;
revoke execute on function public.certifier_eleve(uuid, boolean) from public;
grant execute on function public.certifier_eleve(uuid, boolean) to authenticated;

create or replace function public.eleves_ecole(p_ecole uuid, filtre text default 'tous', p_formation text default null)
returns table (
  id uuid, pseudo text, prenom text, nom text, avatar_url text, formation text, secteur text,
  commune_nom text, eleve_verifie boolean, nb_recos int, msg_recruteurs int, msg_recruteurs_30j int,
  candidatures int, entretiens int, statut text, entreprise_alternance text
)
language sql security invoker set search_path = ''
as $$ select * from prive.eleves_ecole(p_ecole, filtre, p_formation) $$;
revoke execute on function public.eleves_ecole(uuid, text, text) from public;
grant execute on function public.eleves_ecole(uuid, text, text) to authenticated;

create or replace function public.stats_ecole(p_ecole uuid, p_formation text default null)
returns table (
  inscrits int, verifies int, recos int, recos_mois int, msg_recruteurs int,
  candidatures int, entretiens int, alternances int, taux_placement int, a_valider int
)
language sql security invoker set search_path = ''
as $$ select * from prive.stats_ecole(p_ecole, p_formation) $$;
revoke execute on function public.stats_ecole(uuid, text) from public;
grant execute on function public.stats_ecole(uuid, text) to authenticated;

create or replace function public.code_invitation_ecole(p_ecole uuid)
returns text language sql security invoker set search_path = ''
as $$ select prive.code_invitation_ecole(p_ecole) $$;
revoke execute on function public.code_invitation_ecole(uuid) from public;
grant execute on function public.code_invitation_ecole(uuid) to authenticated;

create or replace function public.regenerer_code_ecole(p_ecole uuid)
returns text language sql security invoker set search_path = ''
as $$ select prive.regenerer_code_ecole(p_ecole) $$;
revoke execute on function public.regenerer_code_ecole(uuid) from public;
grant execute on function public.regenerer_code_ecole(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- RGPD : suppression de mon compte (cascade sur toutes mes données).
-- Les fichiers du Storage sont supprimés par l'app juste avant (mon dossier).
-- -----------------------------------------------------------------------------
create or replace function prive.supprimer_mon_compte()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise.'; end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke execute on function prive.supprimer_mon_compte() from public, anon;
grant execute on function prive.supprimer_mon_compte() to authenticated;

create or replace function public.supprimer_mon_compte()
returns void language sql security invoker set search_path = ''
as $$ select prive.supprimer_mon_compte() $$;
revoke execute on function public.supprimer_mon_compte() from public;
grant execute on function public.supprimer_mon_compte() to authenticated;

-- -----------------------------------------------------------------------------
-- Temps réel : messages, participants (« vu »), notifications, candidatures.
-- -----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime
      add table public.messages, public.participants, public.notifications, public.candidatures;
  end if;
end;
$$;
