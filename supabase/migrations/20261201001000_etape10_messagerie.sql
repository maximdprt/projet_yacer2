-- =============================================================================
-- Étape 10 : messagerie 1 à 1 en temps réel (Supabase Realtime).
-- Qui peut écrire en premier à qui : voir peut_ecrire(). Répondre dans une
-- conversation déjà ouverte est toujours possible (sauf blocage).
-- =============================================================================

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  -- Ajout au modèle : sert à la limite de 20 nouvelles conversations par jour.
  cree_par uuid references public.profils (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  profil_id uuid not null references public.profils (id) on delete cascade,
  bloque boolean not null default false,
  primary key (conversation_id, profil_id)
);
create index participants_profil_idx on public.participants (profil_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  -- Les messages sont supprimés avec le compte de leur auteur (règle 6).
  auteur_id uuid not null references public.profils (id) on delete cascade,
  contenu text not null check (char_length(contenu) between 1 and 2000),
  -- Renseigné quand le message vient d'une proposition d'échange (carte « Choisir un créneau »).
  porte_id uuid references public.portes (id) on delete set null,
  created_at timestamptz not null default now(),
  lu_at timestamptz
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index messages_auteur_idx on public.messages (auteur_id, created_at);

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
  select exists (
    select 1 from public.participants where conversation_id = p_conversation and bloque
  );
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
  limit 1;
$$;
revoke execute on function public.conversation_entre(uuid, uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- peut_ecrire(a, b) : a peut-il écrire EN PREMIER à b ?
--  - un membre en poste peut écrire à un junior « Visible et joignable par les recruteurs » ;
--  - n'importe quel membre peut écrire à quelqu'un qui a interagi avec lui
--    (commentaire ou like sur ses projets, porte ouverte vers lui) ;
--  - une conversation déjà ouverte permet toujours de répondre ;
--  - jamais si la conversation entre eux est bloquée.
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
      or exists (
        select 1 from public.likes l join public.projets p on p.id = l.projet_id
        where l.profil_id = b and p.auteur_id = a
      )
      or exists (select 1 from public.portes where pro_id = b and junior_id = a)
      or public.conversation_entre(a, b) is not null
    );
$$;
grant execute on function public.peut_ecrire(uuid, uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- RLS : seuls les participants voient et écrivent.
-- -----------------------------------------------------------------------------
alter table public.conversations enable row level security;
alter table public.participants enable row level security;
alter table public.messages enable row level security;

revoke all on public.conversations from anon, authenticated;
revoke all on public.participants from anon, authenticated;
revoke all on public.messages from anon, authenticated;

grant select on public.conversations to authenticated;
grant select on public.participants to authenticated;
grant update (bloque) on public.participants to authenticated;
grant select on public.messages to authenticated;
grant insert (conversation_id, auteur_id, contenu) on public.messages to authenticated;
grant update (lu_at) on public.messages to authenticated;

create policy conversations_lecture on public.conversations
  for select to authenticated using (public.est_participant(id));
-- Pas d'insertion directe : demarrer_conversation() vérifie peut_ecrire().

create policy participants_lecture on public.participants
  for select to authenticated using (public.est_participant(conversation_id));
create policy participants_blocage on public.participants
  for update to authenticated using (profil_id = auth.uid()) with check (profil_id = auth.uid());

create policy messages_lecture on public.messages
  for select to authenticated using (public.est_participant(conversation_id));
create policy messages_envoi on public.messages
  for insert to authenticated with check (
    auteur_id = auth.uid()
    and public.est_participant(conversation_id)
    and not public.conversation_bloquee(conversation_id)
  );
create policy messages_lecture_marquee on public.messages
  for update to authenticated
  using (public.est_participant(conversation_id) and auteur_id <> auth.uid())
  with check (public.est_participant(conversation_id) and auteur_id <> auth.uid());

-- Limite : 50 messages par heure et par membre.
create or replace function public.limiter_messages()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not public.contexte_confiance() and (
    select count(*) from public.messages
    where auteur_id = new.auteur_id and created_at > now() - interval '1 hour'
  ) >= 50 then
    raise exception 'Limite atteinte : 50 messages par heure.';
  end if;
  return new;
end;
$$;

create trigger messages_limite
  before insert on public.messages
  for each row execute function public.limiter_messages();

-- -----------------------------------------------------------------------------
-- Démarrer (ou reprendre) une conversation avec un premier message.
-- -----------------------------------------------------------------------------
create or replace function public.demarrer_conversation(p_dest uuid, p_contenu text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_moi uuid := auth.uid();
  v_conv uuid;
begin
  if v_moi is null then
    raise exception 'Connexion requise.';
  end if;
  if char_length(coalesce(trim(p_contenu), '')) = 0 or char_length(p_contenu) > 2000 then
    raise exception 'Message vide ou trop long.';
  end if;

  v_conv := public.conversation_entre(v_moi, p_dest);

  if v_conv is null then
    if not public.peut_ecrire(v_moi, p_dest) then
      raise exception 'Tu ne peux pas écrire en premier à ce membre.';
    end if;
    -- Limite : 20 nouvelles conversations par jour.
    if (
      select count(*) from public.conversations
      where cree_par = v_moi and created_at > now() - interval '1 day'
    ) >= 20 then
      raise exception 'Limite atteinte : 20 nouvelles conversations par jour.';
    end if;
    insert into public.conversations (cree_par) values (v_moi) returning id into v_conv;
    insert into public.participants (conversation_id, profil_id) values (v_conv, v_moi), (v_conv, p_dest);
  elsif public.conversation_bloquee(v_conv) then
    raise exception 'Cette conversation est bloquée.';
  end if;

  -- Limite de 50 messages par heure (le trigger ne la voit pas en contexte de confiance).
  if (
    select count(*) from public.messages
    where auteur_id = v_moi and created_at > now() - interval '1 hour'
  ) >= 50 then
    raise exception 'Limite atteinte : 50 messages par heure.';
  end if;

  insert into public.messages (conversation_id, auteur_id, contenu) values (v_conv, v_moi, trim(p_contenu));
  return v_conv;
end;
$$;
revoke execute on function public.demarrer_conversation(uuid, text) from public, anon;
grant execute on function public.demarrer_conversation(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Premier message d'une conversation : notification + e-mail au destinataire.
-- (Sauf si le message vient d'une porte : la notification de porte suffit.)
-- -----------------------------------------------------------------------------
create or replace function public.apres_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dest uuid;
begin
  update public.profils set derniere_activite_at = now()
  where id = new.auteur_id and derniere_activite_at < now() - interval '10 minutes';

  if new.porte_id is null and (
    select count(*) from public.messages where conversation_id = new.conversation_id
  ) = 1 then
    for v_dest in
      select profil_id from public.participants
      where conversation_id = new.conversation_id and profil_id <> new.auteur_id
    loop
      perform public.notifier(
        v_dest, 'message',
        jsonb_build_object('conversation_id', new.conversation_id, 'auteur_nom', public.nom_court(new.auteur_id)),
        'message'
      );
    end loop;
  end if;
  return null;
end;
$$;

create trigger messages_apres
  after insert on public.messages
  for each row execute function public.apres_message();

-- -----------------------------------------------------------------------------
-- Proposer un échange ouvre une conversation avec une carte « Choisir un créneau ».
-- Aucune donnée du junior n'est transmise.
-- -----------------------------------------------------------------------------
create or replace function public.ouvrir_conversation_echange()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conv uuid;
begin
  if new.type <> 'echange' then
    return null;
  end if;
  v_conv := public.conversation_entre(new.pro_id, new.junior_id);
  if v_conv is null then
    insert into public.conversations (cree_par) values (new.pro_id) returning id into v_conv;
    insert into public.participants (conversation_id, profil_id)
    values (v_conv, new.pro_id), (v_conv, new.junior_id);
  end if;
  insert into public.messages (conversation_id, auteur_id, contenu, porte_id)
  values (v_conv, new.pro_id, new.message, new.id);
  return null;
end;
$$;

create trigger portes_echange_conversation
  after insert on public.portes
  for each row execute function public.ouvrir_conversation_echange();

-- -----------------------------------------------------------------------------
-- Temps réel : messages, notifications, projets (résumé IA qui arrive).
-- La RLS s'applique aussi aux événements Realtime.
-- -----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages, public.notifications, public.projets;
  end if;
end;
$$;
