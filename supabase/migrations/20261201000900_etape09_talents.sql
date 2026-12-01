-- =============================================================================
-- Étape 9 : page Talents. Règles FIXES, écrites ici et dans
-- lib/regles/ordre-talents.ts (mêmes règles, testables), affichées mot pour mot
-- sur /comment-ca-marche. Aucune IA, aucune note (RGPD art. 22, AI Act annexe III).
--
-- 1. Qui apparaît : statut « en_recherche », « Visible et joignable par les
--    recruteurs » activé, profil non masqué, et TOUS les filtres respectés.
-- 2. « Plus récents » (défaut) : dernière activité décroissante, puis date
--    d'inscription décroissante.
-- 3. « Plus recommandés » : nombre de recommandations AFFICHÉES venant de pros
--    vérifiés (décroissant), puis dernière activité, puis date d'inscription.
-- Départage final (stabilité) : identifiant croissant.
--
-- Accès : membres en poste ayant activé « Je recrute ».
-- Filtres acceptés (jsonb) : domaine, contrat, ville, disponible_avant (date), stack.
-- =============================================================================

create or replace function public.talents(
  p_filtres jsonb default '{}',
  p_tri text default 'recents',
  p_limite int default 20,
  p_decalage int default 0
)
returns table (
  id uuid,
  pseudo text,
  prenom text,
  nom text,
  titre text,
  ville text,
  github_pseudo text,
  ecole_nom text,
  competences text[],
  recherche_contrats text[],
  domaines text[],
  disponibilite date,
  derniere_activite_at timestamptz,
  created_at timestamptz,
  nb_recommandations int
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  -- Seuls les membres en poste qui recrutent ont accès à la liste.
  if not exists (
    select 1 from public.profils me
    where me.id = auth.uid() and me.statut = 'en_poste' and me.recrute
  ) then
    return;
  end if;

  return query
  with base as (
    select
      p.*,
      (
        select count(*)::int
        from public.portes po
        join public.profils pro on pro.id = po.pro_id
        where po.junior_id = p.id
          and po.type = 'recommandation'
          and po.affichee
          and pro.pro_verifie
      ) as nb
    from public.profils p
    where p.statut = 'en_recherche'
      and p.visible_recruteurs
      and not p.profil_masque
      and (nullif(p_filtres ->> 'domaine', '') is null or (p_filtres ->> 'domaine') = any (p.domaines))
      and (nullif(p_filtres ->> 'contrat', '') is null or (p_filtres ->> 'contrat') = any (p.recherche_contrats))
      and (nullif(p_filtres ->> 'ville', '') is null or lower(p.ville) = lower(p_filtres ->> 'ville'))
      and (
        nullif(p_filtres ->> 'disponible_avant', '') is null
        or (p.disponibilite is not null and p.disponibilite <= (p_filtres ->> 'disponible_avant')::date)
      )
      and (
        nullif(p_filtres ->> 'stack', '') is null
        or lower(p_filtres ->> 'stack') in (select lower(c) from unnest(p.competences) c)
      )
  )
  select
    b.id, b.pseudo, b.prenom, b.nom, b.titre, b.ville, b.github_pseudo, e.nom,
    b.competences, b.recherche_contrats, b.domaines, b.disponibilite,
    b.derniere_activite_at, b.created_at, b.nb
  from base b
  left join public.ecoles e on e.id = b.ecole_id
  order by
    case when p_tri = 'recommandes' then b.nb end desc nulls last,
    b.derniere_activite_at desc,
    b.created_at desc,
    b.id asc
  limit least(greatest(p_limite, 1), 50)
  offset greatest(p_decalage, 0);
end;
$$;
revoke execute on function public.talents(jsonb, text, int, int) from public, anon;
grant execute on function public.talents(jsonb, text, int, int) to authenticated;
