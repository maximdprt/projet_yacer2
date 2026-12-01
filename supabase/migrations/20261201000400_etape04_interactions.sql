-- =============================================================================
-- Étape 4 : likes, commentaires (un niveau de réponse), notifications,
-- signalements (DSA), et les triggers qui créent notifications + e-mails.
-- Rien n'est envoyé depuis une page : tout passe par la file `taches`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Likes (un seul type de réaction)
-- -----------------------------------------------------------------------------
create table public.likes (
  projet_id uuid not null references public.projets (id) on delete cascade,
  profil_id uuid not null references public.profils (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (projet_id, profil_id)
);
create index likes_profil_idx on public.likes (profil_id);

alter table public.likes enable row level security;
revoke all on public.likes from anon, authenticated;
grant select on public.likes to anon, authenticated;
grant insert (projet_id, profil_id), delete on public.likes to authenticated;

create policy likes_lecture on public.likes for select using (public.profil_visible(profil_id));
create policy likes_insertion on public.likes for insert to authenticated with check (profil_id = auth.uid());
create policy likes_suppression on public.likes for delete to authenticated using (profil_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Commentaires (= les conseils des pros)
-- -----------------------------------------------------------------------------
create table public.commentaires (
  id uuid primary key default gen_random_uuid(),
  projet_id uuid not null references public.projets (id) on delete cascade,
  auteur_id uuid not null references public.profils (id) on delete cascade,
  parent_id uuid references public.commentaires (id) on delete cascade,
  contenu text not null check (char_length(contenu) between 1 and 1500),
  created_at timestamptz not null default now()
);
create index commentaires_projet_idx on public.commentaires (projet_id, created_at);
create index commentaires_auteur_idx on public.commentaires (auteur_id, created_at);

alter table public.commentaires enable row level security;
revoke all on public.commentaires from anon, authenticated;
grant select on public.commentaires to anon, authenticated;
grant insert (projet_id, auteur_id, parent_id, contenu), delete on public.commentaires to authenticated;

create policy commentaires_lecture on public.commentaires
  for select using (public.profil_visible(auteur_id));
create policy commentaires_insertion on public.commentaires
  for insert to authenticated with check (auteur_id = auth.uid());
create policy commentaires_suppression on public.commentaires
  for delete to authenticated using (auteur_id = auth.uid());

-- Avant insertion : un seul niveau de réponse + limite de 60 commentaires par heure.
create or replace function public.verifier_commentaire()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_parent public.commentaires%rowtype;
begin
  if new.parent_id is not null then
    select * into v_parent from public.commentaires where id = new.parent_id;
    if not found or v_parent.parent_id is not null or v_parent.projet_id <> new.projet_id then
      raise exception 'On ne peut répondre qu''à un commentaire de premier niveau.';
    end if;
  end if;
  if not public.contexte_confiance() and (
    select count(*) from public.commentaires
    where auteur_id = new.auteur_id and created_at > now() - interval '1 hour'
  ) >= 60 then
    raise exception 'Limite atteinte : 60 commentaires par heure.';
  end if;
  return new;
end;
$$;

create trigger commentaires_verification
  before insert on public.commentaires
  for each row execute function public.verifier_commentaire();

-- -----------------------------------------------------------------------------
-- Notifications (cloche dans l'app)
-- -----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  type text not null,
  donnees jsonb not null default '{}',
  lu boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_profil_idx on public.notifications (profil_id, created_at desc);

alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (lu) on public.notifications to authenticated;

create policy notifications_lecture on public.notifications
  for select to authenticated using (profil_id = auth.uid());
create policy notifications_mise_a_jour on public.notifications
  for update to authenticated using (profil_id = auth.uid()) with check (profil_id = auth.uid());
create policy notifications_suppression on public.notifications
  for delete to authenticated using (profil_id = auth.uid());

-- -----------------------------------------------------------------------------
-- notifier() : crée la notification et, si les préférences le permettent,
-- une tâche `email`. p_categorie = clé de prefs_emails ('conseil', 'reponse',
-- 'porte', 'message', 'preuve'), 'obligatoire' (toujours envoyé) ou null
-- (notification dans l'app seulement).
-- -----------------------------------------------------------------------------
create or replace function public.notifier(
  p_dest uuid,
  p_type text,
  p_donnees jsonb,
  p_categorie text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefs jsonb;
begin
  insert into public.notifications (profil_id, type, donnees) values (p_dest, p_type, p_donnees);

  if p_categorie is null then
    return;
  end if;
  select prefs_emails into v_prefs from public.profils where id = p_dest;
  if p_categorie = 'obligatoire' or coalesce((v_prefs ->> p_categorie)::boolean, true) then
    perform public.creer_tache(
      'email',
      jsonb_build_object('profil_id', p_dest, 'modele', p_type) || coalesce(p_donnees, '{}')
    );
  end if;
end;
$$;
revoke execute on function public.notifier(uuid, text, jsonb, text) from public, anon, authenticated;

-- Nom court affiché dans les notifications et e-mails : « Karim B. »
create or replace function public.nom_court(p uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select prenom || ' ' || left(nom, 1) || '.' from public.profils where id = p;
$$;

-- -----------------------------------------------------------------------------
-- Après un commentaire : activité, premier conseil, notifications.
-- -----------------------------------------------------------------------------
create or replace function public.apres_commentaire()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_projet public.projets%rowtype;
  v_statut_auteur text;
  v_parent_auteur uuid;
  v_donnees jsonb;
begin
  select * into v_projet from public.projets where id = new.projet_id;
  select statut into v_statut_auteur from public.profils where id = new.auteur_id;

  update public.profils set derniere_activite_at = now() where id = new.auteur_id;

  v_donnees := jsonb_build_object(
    'projet_id', v_projet.id,
    'projet_titre', v_projet.titre,
    'commentaire_id', new.id,
    'auteur_nom', public.nom_court(new.auteur_id)
  );

  if new.auteur_id <> v_projet.auteur_id then
    -- Premier conseil d'un membre en poste : sert à mesurer le délai du RAT.
    if v_projet.premier_conseil_at is null and v_statut_auteur = 'en_poste' then
      update public.projets set premier_conseil_at = now() where id = v_projet.id;
    end if;
    if new.parent_id is null then
      perform public.notifier(v_projet.auteur_id, 'conseil', v_donnees, 'conseil');
    end if;
  end if;

  if new.parent_id is not null then
    select auteur_id into v_parent_auteur from public.commentaires where id = new.parent_id;
    if v_parent_auteur is not null and v_parent_auteur <> new.auteur_id then
      perform public.notifier(v_parent_auteur, 'reponse', v_donnees, 'reponse');
    end if;
  end if;

  return null;
end;
$$;

create trigger commentaires_apres
  after insert on public.commentaires
  for each row execute function public.apres_commentaire();

-- -----------------------------------------------------------------------------
-- Signalements (bouton « Signaler » partout). Lecture : service_role uniquement.
-- -----------------------------------------------------------------------------
create table public.signalements (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid references public.profils (id) on delete set null,
  cible_type text not null check (cible_type in ('projet', 'commentaire', 'profil', 'message', 'conversation')),
  cible_id uuid not null,
  raison text not null check (char_length(raison) between 3 and 1000),
  statut text not null default 'ouvert' check (statut in ('ouvert', 'traite')),
  created_at timestamptz not null default now()
);
create index signalements_statut_idx on public.signalements (statut, created_at);

alter table public.signalements enable row level security;
revoke all on public.signalements from anon, authenticated;
grant insert (auteur_id, cible_type, cible_id, raison) on public.signalements to authenticated;
create policy signalements_insertion on public.signalements
  for insert to authenticated with check (auteur_id = auth.uid());

-- Chaque signalement part automatiquement en alerte e-mail vers l'équipe
-- (CONTACT_EMAIL, DSA, règle 15). L'e-mail contient le type et le lien de la cible.
create or replace function public.apres_signalement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.creer_tache(
    'alerte_equipe',
    jsonb_build_object(
      'genre', 'signalement',
      'signalement_id', new.id,
      'cible_type', new.cible_type,
      'cible_id', new.cible_id
    )
  );
  return null;
end;
$$;

create trigger signalements_apres
  after insert on public.signalements
  for each row execute function public.apres_signalement();

-- -----------------------------------------------------------------------------
-- Like : notification dans l'app (onglet « Mes projets »), sans e-mail.
-- -----------------------------------------------------------------------------
create or replace function public.apres_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auteur uuid;
  v_titre text;
begin
  select auteur_id, titre into v_auteur, v_titre from public.projets where id = new.projet_id;
  if v_auteur is not null and v_auteur <> new.profil_id then
    perform public.notifier(
      v_auteur, 'like',
      jsonb_build_object('projet_id', new.projet_id, 'projet_titre', v_titre, 'auteur_nom', public.nom_court(new.profil_id)),
      null
    );
  end if;
  return null;
end;
$$;

create trigger likes_apres
  after insert on public.likes
  for each row execute function public.apres_like();

-- -----------------------------------------------------------------------------
-- Abonnements (« Suivre », à sens unique). Créés ici car la messagerie
-- (peut_ecrire : abonnement réciproque) et le fil en dépendent.
-- -----------------------------------------------------------------------------
create table public.abonnements (
  suiveur_id uuid not null references public.profils (id) on delete cascade,
  suivi_id uuid not null references public.profils (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (suiveur_id, suivi_id),
  constraint pas_soi_meme check (suiveur_id <> suivi_id)
);
create index abonnements_suivi_idx on public.abonnements (suivi_id);

alter table public.abonnements enable row level security;
revoke all on public.abonnements from anon, authenticated;
grant select on public.abonnements to anon, authenticated;
grant insert (suiveur_id, suivi_id), delete on public.abonnements to authenticated;

create policy abonnements_lecture on public.abonnements
  for select using (public.profil_visible(suiveur_id) and public.profil_visible(suivi_id));
create policy abonnements_insertion on public.abonnements
  for insert to authenticated with check (suiveur_id = auth.uid());
create policy abonnements_suppression on public.abonnements
  for delete to authenticated using (suiveur_id = auth.uid());

