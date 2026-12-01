-- =============================================================================
-- Étape 11 : invitations des pros par l'équipe (/api/ops/inviter-pro ou scripts/admin.ts).
-- Un pro n'est invité que si l'équipe a obtenu son accord AVANT.
-- À l'inscription, l'invitation préremplit le profil et pose pro_verifie.
-- =============================================================================

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  prenom text check (char_length(prenom) <= 60),
  entreprise text check (char_length(entreprise) <= 120),
  poste text check (char_length(poste) <= 120),
  domaines text[] not null default '{}',
  invite_par text,
  statut text not null default 'envoyee' check (statut in ('envoyee', 'acceptee', 'expiree')),
  created_at timestamptz not null default now(),
  acceptee_at timestamptz
);
create unique index invitations_email_en_cours on public.invitations (lower(email)) where statut = 'envoyee';

-- Réservée au service_role.
alter table public.invitations enable row level security;
revoke all on public.invitations from anon, authenticated;

-- Insertion → e-mail d'invitation (lien magique d'invitation Supabase, généré par le worker).
create or replace function public.apres_invitation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.creer_tache(
    'email',
    jsonb_build_object(
      'email', new.email,
      'modele', 'invitation',
      'invitation_id', new.id,
      'prenom', new.prenom,
      'entreprise', new.entreprise
    ),
    'invitation:' || new.id
  );
  return null;
end;
$$;

create trigger invitations_apres
  after insert on public.invitations
  for each row execute function public.apres_invitation();

-- Les invitations non acceptées expirent après 30 jours (appelé par purge_conservation).
create or replace function public.expirer_invitations()
returns int
language sql
security definer
set search_path = public
as $$
  with maj as (
    update public.invitations set statut = 'expiree'
    where statut = 'envoyee' and created_at < now() - interval '30 days'
    returning 1
  )
  select count(*)::int from maj;
$$;
revoke execute on function public.expirer_invitations() from public, anon, authenticated;
grant execute on function public.expirer_invitations() to service_role;
