-- =============================================================================
-- Sezam, migration 3 : messagerie 1 à 1 (tout le monde peut écrire à tout le
-- monde, sauf blocage) et notifications créées par des triggers.
-- Temps réel : insertions (Realtime), présence (Presence), « écrit… » (Broadcast).
-- =============================================================================

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  dernier_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  profil_id uuid not null references public.profils (id) on delete cascade,
  dernier_lu_at timestamptz not null default now(),
  bloque boolean not null default false,
  primary key (conversation_id, profil_id)
);
create index participants_profil_idx on public.participants (profil_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  auteur_id uuid not null references public.profils (id) on delete cascade,
  contenu text not null default '' check (char_length(contenu) <= 3000),
  -- Cartes partagées : une offre, un projet (post) ou un profil.
  type text not null default 'texte' check (type in ('texte', 'offre', 'post', 'profil')),
  ref_id uuid,
  supprime boolean not null default false,
  created_at timestamptz not null default now(),
  constraint message_non_vide check (supprime or type <> 'texte' or char_length(trim(contenu)) > 0),
  constraint carte_avec_ref check (supprime or type = 'texte' or ref_id is not null)
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

create or replace function prive.est_participant(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.participants where conversation_id = p_conversation and profil_id = auth.uid());
$$;

-- Bloquée si l'un des deux a bloqué la conversation ou bloqué l'autre membre.
create or replace function prive.conversation_bloquee(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.participants where conversation_id = p_conversation and bloque)
      or exists (
        select 1 from public.participants a
        join public.participants b on b.conversation_id = a.conversation_id and b.profil_id <> a.profil_id
        where a.conversation_id = p_conversation and prive.bloque_entre(a.profil_id, b.profil_id));
$$;

create or replace function prive.conversation_entre(a uuid, b uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select pa.conversation_id
  from public.participants pa
  join public.participants pb on pb.conversation_id = pa.conversation_id and pb.profil_id = b
  where pa.profil_id = a
  order by pa.conversation_id
  limit 1;
$$;
revoke execute on function prive.conversation_entre(uuid, uuid) from public, anon, authenticated;

-- Ouvre (ou retrouve) la conversation avec autre_id.
create or replace function prive.ouvrir_conversation(autre_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_moi uuid := auth.uid();
  v_conv uuid;
begin
  if v_moi is null then raise exception 'Connexion requise.'; end if;
  if autre_id is null or autre_id = v_moi then raise exception 'Destinataire invalide.'; end if;
  v_conv := prive.conversation_entre(v_moi, autre_id);
  if v_conv is not null then return v_conv; end if;
  if prive.bloque_entre(v_moi, autre_id) then raise exception 'Vous ne pouvez pas écrire à ce membre.'; end if;
  insert into public.conversations default values returning id into v_conv;
  insert into public.participants (conversation_id, profil_id) values (v_conv, v_moi), (v_conv, autre_id);
  return v_conv;
end;
$$;
revoke execute on function prive.ouvrir_conversation(uuid) from public, anon;
grant execute on function prive.ouvrir_conversation(uuid) to authenticated;

alter table public.conversations enable row level security;
alter table public.participants enable row level security;
alter table public.messages enable row level security;
revoke all on public.conversations, public.participants, public.messages from anon, authenticated;

grant select on public.conversations to authenticated;
grant select on public.participants to authenticated;
grant update (dernier_lu_at, bloque) on public.participants to authenticated;
grant select, insert (conversation_id, auteur_id, contenu, type, ref_id) on public.messages to authenticated;
grant update (supprime) on public.messages to authenticated;

create policy conversations_lecture on public.conversations for select to authenticated using (prive.est_participant(id));
create policy participants_lecture on public.participants for select to authenticated using (prive.est_participant(conversation_id));
create policy participants_ma_ligne on public.participants for update to authenticated
  using (profil_id = auth.uid()) with check (profil_id = auth.uid());
create policy messages_lecture on public.messages for select to authenticated using (prive.est_participant(conversation_id));
create policy messages_envoi on public.messages for insert to authenticated
  with check (auteur_id = auth.uid() and prive.est_participant(conversation_id) and not prive.conversation_bloquee(conversation_id));
create policy messages_suppression on public.messages for update to authenticated
  using (auteur_id = auth.uid()) with check (auteur_id = auth.uid());

create or replace function public.preparer_message()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not public.contexte_confiance() then new.created_at := now(); new.supprime := false; end if;
  elsif new.supprime and not old.supprime then
    new.contenu := '';
    new.ref_id := null;
  elsif not public.contexte_confiance() then
    new.supprime := old.supprime;
  end if;
  return new;
end;
$$;
create trigger messages_preparation before insert or update on public.messages
  for each row execute function public.preparer_message();

create or replace function prive.apres_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations set dernier_message_at = new.created_at where id = new.conversation_id;
  update public.participants set dernier_lu_at = greatest(dernier_lu_at, new.created_at)
    where conversation_id = new.conversation_id and profil_id = new.auteur_id;
  return null;
end;
$$;
create trigger messages_apres after insert on public.messages
  for each row execute function prive.apres_message();

-- Liste des conversations du membre connecté (avatar carré + badge RECRUTEUR si
-- l'interlocuteur est recruteur d'une entreprise).
create view public.conversations_liste with (security_invoker = true) as
select
  c.id as conversation_id,
  c.dernier_message_at,
  moi.dernier_lu_at,
  moi.bloque as bloque_par_moi,
  autre.dernier_lu_at as autre_dernier_lu_at,
  i.id as interlocuteur_id,
  i.pseudo as interlocuteur_pseudo,
  i.prenom as interlocuteur_prenom,
  i.nom as interlocuteur_nom,
  i.titre as interlocuteur_titre,
  i.avatar_url as interlocuteur_avatar,
  i.etoile as interlocuteur_etoile,
  i.eleve_verifie as interlocuteur_verifie,
  (i.entreprise_id is not null) as interlocuteur_recruteur,
  en.nom as interlocuteur_entreprise,
  en.logo_url as interlocuteur_entreprise_logo,
  d.id as dernier_message_id,
  d.auteur_id as dernier_auteur_id,
  case
    when d.id is null then ''
    when d.supprime then 'Message supprimé'
    when d.type = 'offre' then 'Offre partagée'
    when d.type = 'post' then 'Projet partagé'
    when d.type = 'profil' then 'Profil partagé'
    else left(d.contenu, 140)
  end as apercu,
  (select count(*)::int from public.messages m
    where m.conversation_id = c.id and m.auteur_id <> auth.uid() and m.created_at > moi.dernier_lu_at) as nb_non_lus
from public.conversations c
join public.participants moi on moi.conversation_id = c.id and moi.profil_id = auth.uid()
join public.participants autre on autre.conversation_id = c.id and autre.profil_id <> auth.uid()
join public.profils i on i.id = autre.profil_id
left join public.entreprises en on en.id = i.entreprise_id
left join lateral (
  select m.* from public.messages m where m.conversation_id = c.id order by m.created_at desc limit 1
) d on true;
grant select on public.conversations_liste to authenticated;

create or replace function prive.nb_non_lus()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.participants moi
  where moi.profil_id = auth.uid()
    and exists (select 1 from public.messages m
                where m.conversation_id = moi.conversation_id and m.auteur_id <> auth.uid()
                  and m.created_at > moi.dernier_lu_at);
$$;
revoke execute on function prive.nb_non_lus() from public, anon;
grant execute on function prive.nb_non_lus() to authenticated;

-- -----------------------------------------------------------------------------
-- Notifications
-- -----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  type text not null check (type in (
    'jaime', 'commentaire', 'reponse', 'abonnement', 'recommandation', 'message',
    'candidature', 'nouvelle_candidature', 'nouveau_post', 'eleve_verifie', 'alternance_validee'
  )),
  acteur_id uuid references public.profils (id) on delete cascade,
  -- Post, conversation, candidature ou alternance concernée selon le type.
  ref_id uuid,
  detail text,
  lu boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_profil_idx on public.notifications (profil_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (lu) on public.notifications to authenticated;
create policy notifications_mes on public.notifications for select to authenticated using (profil_id = auth.uid());
create policy notifications_lu on public.notifications for update to authenticated
  using (profil_id = auth.uid()) with check (profil_id = auth.uid());
create policy notifications_suppr on public.notifications for delete to authenticated using (profil_id = auth.uid());

create or replace function prive.notifier(p_dest uuid, p_type text, p_acteur uuid, p_ref uuid, p_detail text default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (profil_id, type, acteur_id, ref_id, detail)
  select p_dest, p_type, p_acteur, p_ref, p_detail
  where p_dest is not null and p_dest is distinct from p_acteur;
$$;
revoke execute on function prive.notifier(uuid, text, uuid, uuid, text) from public, anon, authenticated;

create or replace function prive.notif_jaime() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform prive.notifier((select auteur_id from public.posts where id = new.post_id), 'jaime', new.profil_id, new.post_id);
  return null;
end; $$;
create trigger jaime_notif after insert on public.jaime for each row execute function prive.notif_jaime();

create or replace function prive.notif_commentaire() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform prive.notifier((select auteur_id from public.posts where id = new.post_id), 'commentaire', new.auteur_id, new.post_id, left(new.contenu, 120));
  if new.parent_id is not null then
    perform prive.notifier((select auteur_id from public.commentaires where id = new.parent_id), 'reponse', new.auteur_id, new.post_id, left(new.contenu, 120));
  end if;
  return null;
end; $$;
create trigger commentaires_notif after insert on public.commentaires for each row execute function prive.notif_commentaire();

create or replace function prive.notif_abonnement() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform prive.notifier(new.suivi_id, 'abonnement', new.suiveur_id, null);
  return null;
end; $$;
create trigger abonnements_notif after insert on public.abonnements for each row execute function prive.notif_abonnement();

create or replace function prive.notif_recommandation() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform prive.notifier(new.cible_id, 'recommandation', new.auteur_id, new.post_id, new.message);
  return null;
end; $$;
create trigger recommandations_notif after insert on public.recommandations for each row execute function prive.notif_recommandation();

-- Nouveau post : les abonnés qui ont activé la cloche sont prévenus.
create or replace function prive.notif_nouveau_post() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (profil_id, type, acteur_id, ref_id, detail)
  select a.suiveur_id, 'nouveau_post', new.auteur_id, new.id, left(new.texte, 120)
  from public.abonnements a where a.suivi_id = new.auteur_id and a.cloche;
  return null;
end; $$;
create trigger posts_notif after insert on public.posts for each row execute function prive.notif_nouveau_post();

-- Message : une notification par conversation tant que le destinataire n'a pas lu.
create or replace function prive.notif_message() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_dest record;
begin
  for v_dest in
    select profil_id, dernier_lu_at from public.participants
    where conversation_id = new.conversation_id and profil_id <> new.auteur_id and not bloque
  loop
    if not exists (
      select 1 from public.messages m
      where m.conversation_id = new.conversation_id and m.id <> new.id
        and m.auteur_id <> v_dest.profil_id and m.created_at > v_dest.dernier_lu_at
    ) then
      perform prive.notifier(v_dest.profil_id, 'message', new.auteur_id, new.conversation_id, left(new.contenu, 120));
    end if;
  end loop;
  return null;
end; $$;
create trigger messages_notif after insert on public.messages for each row execute function prive.notif_message();

-- Élève certifié par son école.
create or replace function prive.notif_eleve_verifie() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.eleve_verifie and not old.eleve_verifie then
    perform prive.notifier(new.id, 'eleve_verifie', null, new.ecole_id,
      (select nom from public.ecoles where id = new.ecole_id));
  end if;
  return null;
end; $$;
create trigger profils_notif_verifie after update of eleve_verifie on public.profils
  for each row execute function prive.notif_eleve_verifie();

-- -----------------------------------------------------------------------------
-- Enveloppes publiques
-- -----------------------------------------------------------------------------
create or replace function public.ouvrir_conversation(autre_id uuid)
returns uuid language sql security invoker set search_path = ''
as $$ select prive.ouvrir_conversation(autre_id) $$;
revoke execute on function public.ouvrir_conversation(uuid) from public;
grant execute on function public.ouvrir_conversation(uuid) to authenticated;

create or replace function public.nb_non_lus()
returns int language sql security invoker set search_path = ''
as $$ select prive.nb_non_lus() $$;
revoke execute on function public.nb_non_lus() from public;
grant execute on function public.nb_non_lus() to authenticated;
