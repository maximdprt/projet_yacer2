-- =============================================================================
-- Étape 6 : les « portes » (recommandation, échange) et les consentements.
-- Règle L1 : rien n'est transmis au clic du pro. Le junior décide, et chaque
-- accord ou retrait est enregistré dans `consentements` (table en ajout seul).
-- =============================================================================

revoke execute on function public.nom_court(uuid) from public, anon, authenticated;

create table public.portes (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('recommandation', 'echange')),
  pro_id uuid not null references public.profils (id) on delete cascade,
  junior_id uuid not null references public.profils (id) on delete cascade,
  -- La porte est toujours rattachée au projet relu (preuve).
  projet_id uuid not null references public.projets (id) on delete cascade,
  message text not null check (
    (type = 'recommandation' and char_length(message) between 1 and 300)
    or (type = 'echange' and char_length(message) between 1 and 1000)
  ),
  lien_rdv text check (lien_rdv is null or lien_rdv ~ '^https://'),
  poste_vise text check (char_length(poste_vise) <= 120),
  transmission_demandee boolean not null default false,
  affichee boolean not null default false,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'acceptee', 'refusee')),
  created_at timestamptz not null default now(),
  repondu_at timestamptz,
  constraint echange_avec_lien check (type <> 'echange' or lien_rdv is not null),
  constraint pas_soi_meme check (pro_id <> junior_id)
);
-- Une recommandation par pro et par junior ; un échange par pro et par projet.
create unique index portes_une_reco on public.portes (pro_id, junior_id) where type = 'recommandation';
create unique index portes_un_echange on public.portes (pro_id, projet_id) where type = 'echange';
create index portes_junior_idx on public.portes (junior_id, created_at desc);

-- -----------------------------------------------------------------------------
-- peut_ouvrir_porte : un pro vérifié, en poste, qui a commenté CE projet,
-- et qui n'en est pas l'auteur.
-- -----------------------------------------------------------------------------
create or replace function public.peut_ouvrir_porte(p_pro uuid, p_projet uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profils p
    join public.projets pr on pr.id = p_projet
    where p.id = p_pro
      and p.pro_verifie
      and p.statut = 'en_poste'
      and pr.auteur_id <> p_pro
      and exists (
        select 1 from public.commentaires c
        where c.projet_id = p_projet and c.auteur_id = p_pro
      )
  );
$$;
grant execute on function public.peut_ouvrir_porte(uuid, uuid) to anon, authenticated;

alter table public.portes enable row level security;
revoke all on public.portes from anon, authenticated;
grant select on public.portes to anon, authenticated;
grant insert (type, pro_id, junior_id, projet_id, message, lien_rdv, poste_vise, transmission_demandee)
  on public.portes to authenticated;
-- Le junior ne modifie que l'affichage et le statut.
grant update (affichee, statut) on public.portes to authenticated;

create policy portes_lecture on public.portes
  for select using (affichee or pro_id = auth.uid() or junior_id = auth.uid());
create policy portes_creation on public.portes
  for insert to authenticated with check (
    pro_id = auth.uid()
    and public.peut_ouvrir_porte(auth.uid(), projet_id)
    and junior_id = (select auteur_id from public.projets where id = projet_id)
  );
create policy portes_reponse_junior on public.portes
  for update to authenticated using (junior_id = auth.uid()) with check (junior_id = auth.uid());

-- Avant écriture : valeurs initiales forcées, cohérence affichage / statut.
create or replace function public.preparer_porte()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if not public.contexte_confiance() then
      new.statut := 'en_attente';
      new.affichee := false;
      new.repondu_at := null;
      new.created_at := now();
    end if;
    if new.type = 'echange' then
      new.transmission_demandee := false;
      new.affichee := false;
    end if;
    return new;
  end if;

  -- UPDATE (par le junior)
  if new.type = 'echange' then
    new.affichee := false; -- un échange ne s'affiche pas sur le profil
  end if;
  if new.affichee and not old.affichee then
    new.statut := 'acceptee'; -- afficher = accepter la recommandation
  end if;
  if new.statut = 'refusee' then
    new.affichee := false;
  end if;
  if new.statut is distinct from old.statut then
    new.repondu_at := now();
  end if;
  return new;
end;
$$;

create trigger portes_preparation
  before insert or update on public.portes
  for each row execute function public.preparer_porte();

-- Après écriture : notifications (demande au junior, réponse au pro).
create or replace function public.apres_porte()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_donnees jsonb;
begin
  v_donnees := jsonb_build_object(
    'porte_id', new.id,
    'porte_type', new.type,
    'projet_id', new.projet_id,
    'projet_titre', (select titre from public.projets where id = new.projet_id),
    'pro_nom', public.nom_court(new.pro_id),
    'junior_nom', public.nom_court(new.junior_id)
  );

  if tg_op = 'INSERT' then
    update public.profils set derniere_activite_at = now() where id = new.pro_id;
    perform public.notifier(new.junior_id, 'porte_' || new.type, v_donnees, 'porte');
  elsif new.statut = 'acceptee' and old.statut <> 'acceptee' then
    perform public.notifier(new.pro_id, 'porte_acceptee', v_donnees, 'porte');
  end if;
  return null;
end;
$$;

create trigger portes_apres
  after insert or update on public.portes
  for each row execute function public.apres_porte();

-- -----------------------------------------------------------------------------
-- Consentements : table en AJOUT SEUL (jamais modifiée ni supprimée, sauf avec
-- le compte). Un retrait d'accord = une nouvelle ligne accorde = false.
-- -----------------------------------------------------------------------------
create table public.consentements (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  type text not null check (type in ('transmission', 'regles', 'confidentialite', 'annonce_alternance')),
  porte_id uuid references public.portes (id) on delete set null,
  destinataire text,
  contenu text not null,
  finalite text,
  accorde boolean not null,
  created_at timestamptz not null default now()
);
create index consentements_profil_idx on public.consentements (profil_id, created_at desc);
create index consentements_porte_idx on public.consentements (porte_id, created_at desc);

alter table public.consentements enable row level security;
revoke all on public.consentements from anon, authenticated;
grant select on public.consentements to authenticated;
grant insert (profil_id, type, porte_id, destinataire, contenu, finalite, accorde)
  on public.consentements to authenticated;
create policy consentements_lecture on public.consentements
  for select to authenticated using (profil_id = auth.uid());
create policy consentements_insertion on public.consentements
  for insert to authenticated with check (profil_id = auth.uid() and type <> 'transmission');
-- Les consentements de transmission passent obligatoirement par repondre_transmission(),
-- qui rédige lui-même le texte exact (destinataire, contenu, finalité).

create or replace function public.consentements_ajout_seul()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- La suppression en cascade avec le compte reste possible (droit à l'effacement).
  if tg_op = 'DELETE' and not exists (select 1 from public.profils where id = old.profil_id) then
    return old;
  end if;
  raise exception 'La table consentements est en ajout seul.';
end;
$$;

create trigger consentements_proteges
  before update or delete on public.consentements
  for each row execute function public.consentements_ajout_seul();

-- -----------------------------------------------------------------------------
-- Texte exact du consentement de transmission, affiché AVANT l'accord.
-- Ex. : « J'accepte que Karim B. transmette mon profil public, mon lien de CV et
-- le projet "X" à l'équipe recrutement de Doctolib, pour le poste "alternance back-end". »
-- -----------------------------------------------------------------------------
create or replace function public.texte_consentement(p_porte uuid)
returns table (destinataire text, contenu text, finalite text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_porte public.portes%rowtype;
  v_pro text;
  v_entreprise text;
  v_projet text;
begin
  select * into v_porte from public.portes
  where id = p_porte and junior_id = auth.uid() and type = 'recommandation' and transmission_demandee;
  if not found then
    return;
  end if;
  v_pro := public.nom_court(v_porte.pro_id);
  select e.nom into v_entreprise
  from public.profils p join public.entreprises e on e.id = p.entreprise_id
  where p.id = v_porte.pro_id;
  v_entreprise := coalesce(v_entreprise, 'son entreprise');
  select titre into v_projet from public.projets where id = v_porte.projet_id;

  destinataire := v_pro || ', pour l''équipe recrutement de ' || v_entreprise;
  contenu := 'J''accepte que ' || v_pro || ' transmette mon profil public, mon lien de CV et le projet "'
    || coalesce(v_projet, '') || '" à l''équipe recrutement de ' || v_entreprise
    || coalesce(', pour le poste "' || nullif(v_porte.poste_vise, '') || '"', '') || '.';
  finalite := 'Recommandation interne pour un recrutement chez ' || v_entreprise
    || coalesce(' (poste : ' || nullif(v_porte.poste_vise, '') || ')', '');
  return next;
end;
$$;
revoke execute on function public.texte_consentement(uuid) from public, anon;
grant execute on function public.texte_consentement(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Le junior accorde ou retire la transmission. Après un accord, une tâche
-- `email` envoie la fiche récapitulative au pro (et seulement après l'accord).
-- -----------------------------------------------------------------------------
create or replace function public.repondre_transmission(p_porte uuid, p_accorde boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_porte public.portes%rowtype;
  v_texte record;
  v_consentement uuid;
begin
  select * into v_porte from public.portes
  where id = p_porte and junior_id = auth.uid() and type = 'recommandation' and transmission_demandee;
  if not found then
    raise exception 'Demande de transmission introuvable.';
  end if;

  select * into v_texte from public.texte_consentement(p_porte);

  insert into public.consentements (profil_id, type, porte_id, destinataire, contenu, finalite, accorde)
  values (
    auth.uid(), 'transmission', p_porte, v_texte.destinataire,
    case when p_accorde then v_texte.contenu else 'Retrait de l''accord : ' || v_texte.contenu end,
    v_texte.finalite, p_accorde
  )
  returning id into v_consentement;

  if p_accorde then
    if v_porte.statut = 'en_attente' then
      update public.portes set statut = 'acceptee' where id = p_porte;
    end if;
    perform public.creer_tache(
      'email',
      jsonb_build_object(
        'profil_id', v_porte.pro_id,
        'modele', 'fiche_recap',
        'porte_id', p_porte,
        'consentement_id', v_consentement
      ),
      'fiche:' || v_consentement
    );
  else
    perform public.notifier(
      v_porte.pro_id, 'transmission_retiree',
      jsonb_build_object('porte_id', p_porte, 'junior_nom', public.nom_court(v_porte.junior_id)),
      null
    );
  end if;
end;
$$;
revoke execute on function public.repondre_transmission(uuid, boolean) from public, anon;
grant execute on function public.repondre_transmission(uuid, boolean) to authenticated;

-- Dernier état du consentement de transmission d'une porte (vrai = accord en cours).
create or replace function public.transmission_accordee(p_porte uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select accorde from public.consentements
    where porte_id = p_porte and type = 'transmission'
    order by created_at desc
    limit 1
  ), false);
$$;
revoke execute on function public.transmission_accordee(uuid) from public, anon, authenticated;
grant execute on function public.transmission_accordee(uuid) to service_role;
