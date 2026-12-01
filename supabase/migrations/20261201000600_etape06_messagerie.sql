-- =============================================================================
-- Étape 6 : messagerie 1 à 1 façon LinkedIn.
-- Temps réel : Realtime (insertions), Presence (en ligne), Broadcast (« écrit… »).
-- Lu / non lu : participants.dernier_lu_at. Archive, sourdine, blocage par participant.
-- =============================================================================

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  -- Ajout au modèle : sert à la limite de 20 nouvelles conversations par jour.
  cree_par uuid references public.profils (id) on delete set null,
  created_at timestamptz not null default now(),
  dernier_message_at timestamptz not null default now()
);

create table public.participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  profil_id uuid not null references public.profils (id) on delete cascade,
  dernier_lu_at timestamptz not null default now(),
  archivee boolean not null default false,
  sourdine boolean not null default false,
  bloque boolean not null default false,
  -- Ajout au modèle : dernière alerte e-mail envoyée (au plus une par conversation et par heure).
  dernier_email_at timestamptz,
  primary key (conversation_id, profil_id)
);
create index participants_profil_idx on public.participants (profil_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  -- Les messages sont supprimés avec le compte de leur auteur (règle 6).
  auteur_id uuid not null references public.profils (id) on delete cascade,
  contenu text not null default '' check (char_length(contenu) <= 2000),
  type text not null default 'texte' check (type in ('texte', 'like', 'post', 'echange', 'systeme')),
  -- Post envoyé (« X a envoyé un post ») : carte du projet.
  projet_id uuid references public.projets (id) on delete set null,
  -- Proposition d'échange (« Choisir un créneau ») ou recommandation reçue (lien vers /demandes).
  porte_id uuid references public.portes (id) on delete set null,
  supprime boolean not null default false,
  created_at timestamptz not null default now(),
  constraint texte_non_vide check (type <> 'texte' or supprime or char_length(trim(contenu)) > 0)
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index messages_auteur_idx on public.messages (auteur_id, created_at);

-- Réactions emoji sur un message (👍 ❤️ 😂 😮 👏 🚀).
create table public.reactions_messages (
  message_id uuid not null references public.messages (id) on delete cascade,
  profil_id uuid not null references public.profils (id) on delete cascade,
  emoji text not null check (emoji in ('👍', '❤️', '😂', '😮', '👏', '🚀')),
  created_at timestamptz not null default now(),
  primary key (message_id, profil_id, emoji)
);

-- -----------------------------------------------------------------------------
-- Fonctions d'aide
-- -----------------------------------------------------------------------------
create or replace function public.est_participant(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.participants
    where conversation_id = p_conversation and profil_id = auth.uid()
  );
$$;

create or replace function public.conversation_bloquee(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.participants where conversation_id = p_conversation and bloque);
$$;

-- Conversation 1 à 1 existante entre a et b (ou null).
create or replace function public.conversation_entre(a uuid, b uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select pa.conversation_id
  from public.participants pa
  join public.participants pb on pb.conversation_id = pa.conversation_id
  where pa.profil_id = a and pb.profil_id = b
  order by pa.conversation_id
  limit 1;
$$;
revoke execute on function public.conversation_entre(uuid, uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- peut_ecrire(a, b) : a peut-il écrire EN PREMIER à b ? (décision 22)
--  - un membre en poste peut écrire à un junior « Visible et joignable par les recruteurs » ;
--  - un membre peut écrire à quelqu'un qui a interagi avec lui (commentaire sur
--    ses projets, porte ouverte vers lui) ;
--  - deux membres qui se suivent mutuellement peuvent s'écrire ;
--  - une conversation déjà ouverte permet toujours de répondre ;
--  - jamais si l'un des deux a bloqué l'autre.
-- -----------------------------------------------------------------------------
create or replace function public.peut_ecrire(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    a is not null and b is not null and a <> b
    and exists (select 1 from public.profils where id = b)
    and not exists (
      select 1 from public.participants pa
      join public.participants pb on pb.conversation_id = pa.conversation_id
      where pa.profil_id = a and pb.profil_id = b and (pa.bloque or pb.bloque)
    )
    and (
      exists (
        select 1 from public.profils pa, public.profils pb
        where pa.id = a and pb.id = b
          and pa.statut = 'en_poste'
          and pb.statut <> 'en_poste'
          and pb.visible_recruteurs
          and not pb.profil_masque
      )
      or exists (
        select 1 from public.commentaires c join public.projets p on p.id = c.projet_id
        where c.auteur_id = b and p.auteur_id = a
      )
      or exists (select 1 from public.portes where pro_id = b and junior_id = a)
      or (
        exists (select 1 from public.abonnements where suiveur_id = a and suivi_id = b)
        and exists (select 1 from public.abonnements where suiveur_id = b and suivi_id = a)
      )
      or public.conversation_entre(a, b) is not null
    );
$$;
grant execute on function public.peut_ecrire(uuid, uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Ouvrir (ou retrouver) la conversation entre a (= moi) et b.
-- Une NOUVELLE conversation n'est créée que si peut_ecrire(a, b).
-- -----------------------------------------------------------------------------
create or replace function public.ouvrir_ou_trouver_conversation(a uuid, b uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conv uuid;
begin
  -- Un membre ne peut ouvrir une conversation qu'en son propre nom.
  if not public.contexte_confiance() and (auth.uid() is null or a <> auth.uid()) then
    raise exception 'Connexion requise.';
  end if;

  v_conv := public.conversation_entre(a, b);
  if v_conv is not null then
    -- Si je l'avais archivée, elle revient dans ma liste.
    update public.participants set archivee = false where conversation_id = v_conv and profil_id = a;
    return v_conv;
  end if;

  if not public.contexte_confiance() then
    if not public.peut_ecrire(a, b) then
      raise exception 'Tu ne peux pas écrire en premier à ce membre.';
    end if;
    -- Limite : 20 nouvelles conversations par jour.
    if (
      select count(*) from public.conversations
      where cree_par = a and created_at > now() - interval '1 day'
    ) >= 20 then
      raise exception 'Limite atteinte : 20 nouvelles conversations par jour.';
    end if;
  end if;

  insert into public.conversations (cree_par) values (a) returning id into v_conv;
  insert into public.participants (conversation_id, profil_id) values (v_conv, a), (v_conv, b);
  return v_conv;
end;
$$;
revoke execute on function public.ouvrir_ou_trouver_conversation(uuid, uuid) from public, anon;
grant execute on function public.ouvrir_ou_trouver_conversation(uuid, uuid) to authenticated;

-- Autocomplétion de « Nouveau message » : seulement les personnes que peut_ecrire autorise.
create or replace function public.contacts_possibles(p_recherche text)
returns table (id uuid, pseudo text, prenom text, nom text, titre text, github_pseudo text, statut text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.pseudo, p.prenom, p.nom, p.titre, p.github_pseudo, p.statut
  from public.profils p
  where auth.uid() is not null
    and not p.profil_masque
    and char_length(trim(coalesce(p_recherche, ''))) >= 1
    and (p.prenom || ' ' || p.nom || ' ' || p.pseudo) ilike
        '%' || replace(replace(replace(trim(p_recherche), '\', '\\'), '%', '\%'), '_', '\_') || '%'
    and public.peut_ecrire(auth.uid(), p.id)
  order by p.prenom, p.nom
  limit 8;
$$;
revoke execute on function public.contacts_possibles(text) from public, anon;
grant execute on function public.contacts_possibles(text) to authenticated;

-- -----------------------------------------------------------------------------
-- RLS : seuls les participants voient et écrivent.
-- -----------------------------------------------------------------------------
alter table public.conversations enable row level security;
alter table public.participants enable row level security;
alter table public.messages enable row level security;
alter table public.reactions_messages enable row level security;

revoke all on public.conversations from anon, authenticated;
revoke all on public.participants from anon, authenticated;
revoke all on public.messages from anon, authenticated;
revoke all on public.reactions_messages from anon, authenticated;

grant select on public.conversations to authenticated;
grant select, delete on public.participants to authenticated;
grant update (dernier_lu_at, archivee, sourdine, bloque) on public.participants to authenticated;
grant select on public.messages to authenticated;
grant insert (conversation_id, auteur_id, contenu, type, projet_id) on public.messages to authenticated;
grant update (supprime) on public.messages to authenticated;
grant select, insert (message_id, profil_id, emoji), delete on public.reactions_messages to authenticated;

create policy conversations_lecture on public.conversations
  for select to authenticated using (public.est_participant(id));
-- Pas d'insertion directe : ouvrir_ou_trouver_conversation() vérifie peut_ecrire().

create policy participants_lecture on public.participants
  for select to authenticated using (public.est_participant(conversation_id));
create policy participants_ma_ligne on public.participants
  for update to authenticated using (profil_id = auth.uid()) with check (profil_id = auth.uid());
-- « Supprimer » une conversation = la quitter (l'autre la garde).
create policy participants_quitter on public.participants
  for delete to authenticated using (profil_id = auth.uid());

create policy messages_lecture on public.messages
  for select to authenticated using (public.est_participant(conversation_id));
-- Un membre bloqué (ou qui a bloqué) ne peut plus écrire dans la conversation.
create policy messages_envoi on public.messages
  for insert to authenticated with check (
    auteur_id = auth.uid()
    and type in ('texte', 'like', 'post')
    and (type <> 'post' or projet_id is not null)
    and public.est_participant(conversation_id)
    and not public.conversation_bloquee(conversation_id)
  );
-- Seul l'auteur peut supprimer son message (« Message supprimé »).
create policy messages_suppression on public.messages
  for update to authenticated using (auteur_id = auth.uid()) with check (auteur_id = auth.uid());

create policy reactions_lecture on public.reactions_messages
  for select to authenticated
  using (public.est_participant((select m.conversation_id from public.messages m where m.id = message_id)));
create policy reactions_ajout on public.reactions_messages
  for insert to authenticated
  with check (
    profil_id = auth.uid()
    and public.est_participant((select m.conversation_id from public.messages m where m.id = message_id))
  );
create policy reactions_retrait on public.reactions_messages
  for delete to authenticated using (profil_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Avant écriture d'un message : limite, « J'aime » rapide, suppression.
-- -----------------------------------------------------------------------------
create or replace function public.preparer_message()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if not public.contexte_confiance() and (
      select count(*) from public.messages
      where auteur_id = new.auteur_id and created_at > now() - interval '1 hour'
    ) >= 50 then
      raise exception 'Limite atteinte : 50 messages par heure.';
    end if;
    if new.type = 'like' then
      new.contenu := '👍';
    end if;
    if not public.contexte_confiance() then
      new.created_at := now();
      new.supprime := false;
    end if;
    return new;
  end if;

  -- UPDATE : seule la suppression est permise ; le texte est effacé.
  if new.supprime and not old.supprime then
    new.contenu := '';
    new.projet_id := null;
  elsif not public.contexte_confiance() then
    new.supprime := old.supprime;
  end if;
  return new;
end;
$$;

create trigger messages_preparation
  before insert or update on public.messages
  for each row execute function public.preparer_message();

-- -----------------------------------------------------------------------------
-- Après un message : date de la conversation, lecture par l'auteur, retour
-- d'archive, et e-mail selon la règle 7.4 :
--  - seulement pour le PREMIER message non lu de la conversation ;
--  - seulement si le destinataire n'est pas en ligne (vu il y a plus de 2 min) ;
--  - au plus un e-mail par conversation et par heure ; jamais en sourdine.
-- -----------------------------------------------------------------------------
create or replace function public.apres_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dest record;
  v_non_lus int;
  v_prefs jsonb;
  v_vu timestamptz;
begin
  update public.conversations set dernier_message_at = new.created_at where id = new.conversation_id;
  update public.participants set dernier_lu_at = new.created_at, archivee = false
  where conversation_id = new.conversation_id and profil_id = new.auteur_id;
  update public.participants set archivee = false
  where conversation_id = new.conversation_id and profil_id <> new.auteur_id and not sourdine;
  update public.profils set derniere_activite_at = now()
  where id = new.auteur_id and derniere_activite_at < now() - interval '10 minutes';

  for v_dest in
    select * from public.participants
    where conversation_id = new.conversation_id and profil_id <> new.auteur_id
  loop
    if v_dest.sourdine or v_dest.bloque then
      continue;
    end if;
    select count(*) into v_non_lus from public.messages
    where conversation_id = new.conversation_id
      and auteur_id <> v_dest.profil_id
      and created_at > v_dest.dernier_lu_at;
    select prefs_emails, vu_en_ligne_at into v_prefs, v_vu from public.profils where id = v_dest.profil_id;

    if v_non_lus = 1
       and (v_vu is null or v_vu < now() - interval '2 minutes')
       and (v_dest.dernier_email_at is null or v_dest.dernier_email_at < now() - interval '1 hour')
       and coalesce((v_prefs ->> 'message')::boolean, true)
    then
      update public.participants set dernier_email_at = now()
      where conversation_id = new.conversation_id and profil_id = v_dest.profil_id;
      perform public.creer_tache(
        'email',
        jsonb_build_object(
          'profil_id', v_dest.profil_id,
          'modele', 'message',
          'conversation_id', new.conversation_id,
          'auteur_nom', public.nom_court(new.auteur_id)
        ),
        'message:' || new.conversation_id || ':' || v_dest.profil_id || ':' || to_char(now(), 'YYYYMMDDHH24')
      );
    end if;
  end loop;
  return null;
end;
$$;

create trigger messages_apres
  after insert on public.messages
  for each row execute function public.apres_message();

-- -----------------------------------------------------------------------------
-- Une porte ouvre (ou retrouve) la conversation entre le pro et le junior :
--  - échange : carte « Choisir un créneau » (type 'echange') ;
--  - recommandation : carte « Recommandation reçue » (type 'systeme', lien vers /demandes).
-- Aucune donnée du junior n'est transmise.
-- -----------------------------------------------------------------------------
create or replace function public.porte_dans_messagerie()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conv uuid;
begin
  v_conv := public.ouvrir_ou_trouver_conversation(new.pro_id, new.junior_id);
  insert into public.messages (conversation_id, auteur_id, contenu, type, porte_id, projet_id)
  values (
    v_conv, new.pro_id, new.message,
    case when new.type = 'echange' then 'echange' else 'systeme' end,
    new.id, new.projet_id
  );
  return null;
end;
$$;

create trigger portes_messagerie
  after insert on public.portes
  for each row execute function public.porte_dans_messagerie();

-- -----------------------------------------------------------------------------
-- Vue de la liste des conversations (panneau ancré et page /messagerie), pour
-- le membre connecté : interlocuteur, dernier message et son aperçu, date,
-- non lus, archive, sourdine, blocage.
-- -----------------------------------------------------------------------------
create view public.conversations_liste with (security_invoker = true) as
select
  c.id as conversation_id,
  c.dernier_message_at,
  moi.archivee,
  moi.sourdine,
  moi.bloque as bloque_par_moi,
  autre.bloque as bloque_par_autre,
  moi.dernier_lu_at,
  autre.dernier_lu_at as autre_dernier_lu_at,
  interlocuteur.id as interlocuteur_id,
  interlocuteur.pseudo as interlocuteur_pseudo,
  interlocuteur.prenom as interlocuteur_prenom,
  interlocuteur.nom as interlocuteur_nom,
  interlocuteur.titre as interlocuteur_titre,
  interlocuteur.github_pseudo as interlocuteur_github,
  interlocuteur.statut as interlocuteur_statut,
  interlocuteur.recrute as interlocuteur_recrute,
  dernier.id as dernier_message_id,
  dernier.type as dernier_type,
  dernier.auteur_id as dernier_auteur_id,
  dernier.created_at as dernier_created_at,
  case
    when dernier.id is null then ''
    when dernier.supprime then 'Message supprimé'
    when dernier.type = 'post' then
      case when dernier.auteur_id = auth.uid() then 'Vous avez envoyé un post'
           else interlocuteur.prenom || ' a envoyé un post' end
    when dernier.type = 'echange' then
      case when dernier.auteur_id = auth.uid() then 'Vous : proposition d''échange'
           else interlocuteur.prenom || ' propose un échange' end
    when dernier.type = 'systeme' then
      case when dernier.auteur_id = auth.uid() then 'Vous avez envoyé une recommandation'
           else interlocuteur.prenom || ' vous a recommandé' end
    else
      case when dernier.auteur_id = auth.uid() then 'Vous : ' else interlocuteur.prenom || ' : ' end
      || left(dernier.contenu, 120)
  end as apercu,
  (
    select count(*)::int from public.messages m
    where m.conversation_id = c.id and m.auteur_id <> auth.uid() and m.created_at > moi.dernier_lu_at
  ) as nb_non_lus
from public.conversations c
join public.participants moi on moi.conversation_id = c.id and moi.profil_id = auth.uid()
join public.participants autre on autre.conversation_id = c.id and autre.profil_id <> auth.uid()
join public.profils interlocuteur on interlocuteur.id = autre.profil_id
left join lateral (
  select m.* from public.messages m
  where m.conversation_id = c.id
  order by m.created_at desc
  limit 1
) dernier on true;

grant select on public.conversations_liste to authenticated;

-- Nombre total de conversations non lues (pastille de la barre du haut).
create or replace function public.nb_conversations_non_lues()
returns int
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from public.participants moi
  where moi.profil_id = auth.uid()
    and not moi.archivee
    and exists (
      select 1 from public.messages m
      where m.conversation_id = moi.conversation_id
        and m.auteur_id <> auth.uid()
        and m.created_at > moi.dernier_lu_at
    );
$$;
revoke execute on function public.nb_conversations_non_lues() from public, anon;
grant execute on function public.nb_conversations_non_lues() to authenticated;

-- -----------------------------------------------------------------------------
-- Temps réel : messages, réactions, notifications, participants (« Vu »).
-- -----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime
      add table public.messages, public.reactions_messages, public.notifications, public.participants;
  end if;
end;
$$;
