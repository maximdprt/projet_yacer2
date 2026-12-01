-- =============================================================================
-- Sezam, migration 10 : nombre de candidatures affiché sur les cartes d'offre.
-- Les candidatures ne sont lisibles que par le candidat et les recruteurs (RLS) :
-- cette fonction ne renvoie qu'un NOMBRE par offre, jamais qui a postulé.
-- =============================================================================

create or replace function prive.nb_candidatures(p_offres uuid[])
returns table (offre_id uuid, nb int)
language sql
stable
security definer
set search_path = ''
as $$
  select c.offre_id, count(*)::int
  from public.candidatures c
  join public.offres o on o.id = c.offre_id
  where c.offre_id = any (p_offres)
    and (o.statut <> 'close' or o.entreprise_id = prive.mon_entreprise())
  group by c.offre_id;
$$;
revoke execute on function prive.nb_candidatures(uuid[]) from public;
grant execute on function prive.nb_candidatures(uuid[]) to anon, authenticated;

create or replace function public.nb_candidatures(p_offres uuid[])
returns table (offre_id uuid, nb int)
language sql security invoker set search_path = ''
as $$ select * from prive.nb_candidatures(p_offres) $$;
revoke execute on function public.nb_candidatures(uuid[]) from public;
grant execute on function public.nb_candidatures(uuid[]) to anon, authenticated;
