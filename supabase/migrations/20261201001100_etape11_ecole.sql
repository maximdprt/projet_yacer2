-- =============================================================================
-- Étape 11 : espace école — preuves de signature, statistiques, élèves.
-- Les preuves (PDF) sont le SEUL fichier stocké (exception à T1) : bucket privé,
-- lisible par l'élève et les administrateurs de son école, effacé 12 mois après
-- la validation (purger_conservation).
-- =============================================================================

create table public.preuves (
  id uuid primary key default gen_random_uuid(),
  etudiant_id uuid not null references public.profils (id) on delete cascade,
  ecole_id uuid not null references public.ecoles (id) on delete cascade,
  entreprise_nom text not null check (char_length(entreprise_nom) between 1 and 120),
  date_debut date not null,
  -- Chemin dans le bucket : <ecole_id>/<etudiant_id>/<fichier>.pdf (null après effacement).
  fichier_chemin text,
  statut text not null default 'a_valider' check (statut in ('a_valider', 'validee', 'refusee')),
  valide_par uuid references public.profils (id) on delete set null,
  valide_at timestamptz,
  annonce_acceptee boolean not null default false,
  created_at timestamptz not null default now()
);
create index preuves_ecole_idx on public.preuves (ecole_id, created_at desc);
create index preuves_etudiant_idx on public.preuves (etudiant_id);

alter table public.preuves enable row level security;
revoke all on public.preuves from anon, authenticated;
grant select on public.preuves to authenticated;
grant insert (etudiant_id, ecole_id, entreprise_nom, date_debut, fichier_chemin) on public.preuves to authenticated;

create policy preuves_lecture on public.preuves
  for select to authenticated
  using (etudiant_id = auth.uid() or public.est_admin_ecole(ecole_id));
create policy preuves_depot on public.preuves
  for insert to authenticated
  with check (
    public.est_admin_ecole(ecole_id)
    and exists (select 1 from public.profils where id = etudiant_id and ecole_id = preuves.ecole_id)
  );
-- Validation et annonce : uniquement par les fonctions ci-dessous.

-- -----------------------------------------------------------------------------
-- Validation (ou refus) par un administrateur de l'école.
-- La validation passe l'élève à « en_alternance » : l'élève ne peut jamais se
-- déclarer placé lui-même (trigger proteger_profil).
-- -----------------------------------------------------------------------------
create or replace function public.valider_preuve(p_preuve uuid, p_valider boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_preuve public.preuves%rowtype;
begin
  select * into v_preuve from public.preuves where id = p_preuve;
  if not found or not public.est_admin_ecole(v_preuve.ecole_id) then
    raise exception 'Preuve introuvable.';
  end if;
  if v_preuve.statut <> 'a_valider' then
    raise exception 'Cette preuve a déjà été traitée.';
  end if;

  update public.preuves
  set statut = case when p_valider then 'validee' else 'refusee' end,
      valide_par = auth.uid(),
      valide_at = now()
  where id = p_preuve;

  if p_valider then
    update public.profils
    set statut = 'en_alternance', recrute = false
    where id = v_preuve.etudiant_id;
    perform public.notifier(
      v_preuve.etudiant_id, 'preuve_validee',
      jsonb_build_object('preuve_id', p_preuve, 'entreprise_nom', v_preuve.entreprise_nom),
      'preuve'
    );
  end if;
end;
$$;
revoke execute on function public.valider_preuve(uuid, boolean) from public, anon;
grant execute on function public.valider_preuve(uuid, boolean) to authenticated;

-- L'annonce dans le fil n'est publiée que si l'élève l'accepte (consentement tracé).
create or replace function public.repondre_annonce(p_preuve uuid, p_accepte boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_preuve public.preuves%rowtype;
begin
  select * into v_preuve from public.preuves
  where id = p_preuve and etudiant_id = auth.uid() and statut = 'validee';
  if not found then
    raise exception 'Preuve introuvable.';
  end if;
  update public.preuves set annonce_acceptee = p_accepte where id = p_preuve;
  insert into public.consentements (profil_id, type, destinataire, contenu, finalite, accorde)
  values (
    auth.uid(), 'annonce_alternance', 'Membres de la plateforme',
    'J''accepte que mon alternance chez ' || v_preuve.entreprise_nom || ' soit annoncée dans le fil.',
    'Annonce publique de l''alternance signée', p_accepte
  );
end;
$$;
revoke execute on function public.repondre_annonce(uuid, boolean) from public, anon;
grant execute on function public.repondre_annonce(uuid, boolean) to authenticated;

-- Annonces acceptées (colonne de droite du fil).
create or replace function public.annonces_alternance()
returns table (pseudo text, prenom text, nom text, entreprise_nom text, ecole_nom text, valide_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select p.pseudo, p.prenom, left(p.nom, 1) || '.', pv.entreprise_nom, e.nom, pv.valide_at
  from public.preuves pv
  join public.profils p on p.id = pv.etudiant_id
  join public.ecoles e on e.id = pv.ecole_id
  where pv.statut = 'validee' and pv.annonce_acceptee and not p.profil_masque
  order by pv.valide_at desc
  limit 5;
$$;
grant execute on function public.annonces_alternance() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Statistiques de l'école (calculées par le code, pas déclarées).
-- -----------------------------------------------------------------------------
create or replace function public.stats_ecole(p_ecole uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_inscrits int;
  v_portes int;
  v_signees int;
begin
  if not (public.est_admin_ecole(p_ecole) or public.contexte_confiance()) then
    raise exception 'Accès réservé aux administrateurs de l''école.';
  end if;
  select count(*) into v_inscrits from public.profils where ecole_id = p_ecole and statut <> 'en_poste';
  select count(*) into v_portes
  from public.portes po join public.profils p on p.id = po.junior_id
  where p.ecole_id = p_ecole;
  select count(*) into v_signees from public.preuves where ecole_id = p_ecole and statut = 'validee';
  return jsonb_build_object(
    'eleves_inscrits', v_inscrits,
    'portes_ouvertes', v_portes,
    'alternances_signees', v_signees,
    'taux_placement', case when v_inscrits = 0 then 0 else round(100.0 * v_signees / v_inscrits, 1) end
  );
end;
$$;
revoke execute on function public.stats_ecole(uuid) from public, anon;
grant execute on function public.stats_ecole(uuid) to authenticated, service_role;

-- Liste des élèves avec leur statut (administrateurs uniquement).
create or replace function public.eleves_ecole(p_ecole uuid)
returns table (
  id uuid, pseudo text, prenom text, nom text, statut text,
  nb_portes int, nb_projets int, derniere_activite_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  if not public.est_admin_ecole(p_ecole) then
    raise exception 'Accès réservé aux administrateurs de l''école.';
  end if;
  return query
  select p.id, p.pseudo, p.prenom, p.nom, p.statut,
    (select count(*)::int from public.portes po where po.junior_id = p.id),
    (select count(*)::int from public.projets pr where pr.auteur_id = p.id),
    p.derniere_activite_at
  from public.profils p
  where p.ecole_id = p_ecole and p.statut <> 'en_poste'
  order by p.nom, p.prenom;
end;
$$;
revoke execute on function public.eleves_ecole(uuid) from public, anon;
grant execute on function public.eleves_ecole(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Bucket privé « preuves » (PDF, 5 Mo max).
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('preuves', 'preuves', false, 5242880, array['application/pdf'])
on conflict (id) do nothing;

create policy preuves_fichiers_lecture on storage.objects
  for select to authenticated
  using (
    bucket_id = 'preuves'
    and (
      (storage.foldername(name))[2] = auth.uid()::text
      or public.est_admin_ecole(((storage.foldername(name))[1])::uuid)
    )
  );
create policy preuves_fichiers_depot on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'preuves'
    and public.est_admin_ecole(((storage.foldername(name))[1])::uuid)
  );
create policy preuves_fichiers_suppression on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'preuves'
    and public.est_admin_ecole(((storage.foldername(name))[1])::uuid)
  );
