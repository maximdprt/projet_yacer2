-- =============================================================================
-- Sezam, migration 12 : la page d'une école de démo ne peut pas être modifiée par
-- un visiteur (les comptes de démo sont partagés, voir migration 8). Les fonctions
-- de confiance (regenerer_code_ecole, service_role) restent autorisées.
-- L'app refuse déjà la modification (lib/actions/ecole.ts) ; ceci protège aussi l'API.
-- =============================================================================

create or replace function public.proteger_ecole_demo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.demo and not public.contexte_confiance() then
    raise exception 'Page de démonstration : modification désactivée.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists ecoles_protection_demo on public.ecoles;
create trigger ecoles_protection_demo before update on public.ecoles
  for each row execute function public.proteger_ecole_demo();
