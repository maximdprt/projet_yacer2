-- =============================================================================
-- Étape 8 : abonnements et fil d'actualité.
-- Règle L2.4 : AUCUN algorithme ne choisit quels juniors montrer. Le fil est
-- un filtre (suivis, domaines, école) trié du plus récent au plus ancien.
-- =============================================================================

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

-- -----------------------------------------------------------------------------
-- Fil : projets des membres suivis, de mes domaines, de mon école, et les miens.
-- Ordre : created_at décroissant, puis id (stable). Pagination par décalage.
-- Déconnecté : tous les projets visibles, du plus récent au plus ancien.
-- SECURITY INVOKER : la RLS de l'appelant s'applique (profils masqués exclus).
-- -----------------------------------------------------------------------------
create or replace function public.fil(p_limite int default 10, p_decalage int default 0)
returns setof public.projets
language sql
stable
set search_path = public
as $$
  select pr.*
  from public.projets pr
  where auth.uid() is null
     or pr.auteur_id = auth.uid()
     or pr.auteur_id in (select suivi_id from public.abonnements where suiveur_id = auth.uid())
     or exists (
       select 1
       from public.profils moi, public.profils a
       where moi.id = auth.uid()
         and a.id = pr.auteur_id
         and (
           moi.domaines && a.domaines
           or (moi.ecole_id is not null and moi.ecole_id = a.ecole_id)
         )
     )
  order by pr.created_at desc, pr.id desc
  limit least(greatest(p_limite, 1), 50)
  offset greatest(p_decalage, 0);
$$;
grant execute on function public.fil(int, int) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- « Juniors recommandés cette semaine » : règle fixe, affichée sur
-- /comment-ca-marche : juniors ayant une recommandation AFFICHÉE dans les
-- 7 derniers jours, de la plus récente à la plus ancienne, 5 au maximum.
-- -----------------------------------------------------------------------------
create or replace function public.juniors_recommandes_semaine()
returns table (
  id uuid, pseudo text, prenom text, nom text, titre text, github_pseudo text,
  derniere_recommandation timestamptz
)
language sql
stable
set search_path = public
as $$
  select p.id, p.pseudo, p.prenom, p.nom, p.titre, p.github_pseudo, max(po.repondu_at)
  from public.portes po
  join public.profils p on p.id = po.junior_id
  where po.type = 'recommandation'
    and po.affichee
    and po.repondu_at > now() - interval '7 days'
  group by p.id, p.pseudo, p.prenom, p.nom, p.titre, p.github_pseudo
  order by max(po.repondu_at) desc, p.id
  limit 5;
$$;
grant execute on function public.juniors_recommandes_semaine() to anon, authenticated;

-- « Pros à suivre » : pros vérifiés que je ne suis pas encore, les plus récents.
create or replace function public.pros_a_suivre()
returns table (
  id uuid, pseudo text, prenom text, nom text, titre text, poste text,
  github_pseudo text, entreprise_nom text
)
language sql
stable
set search_path = public
as $$
  select p.id, p.pseudo, p.prenom, p.nom, p.titre, p.poste, p.github_pseudo, e.nom
  from public.profils p
  left join public.entreprises e on e.id = p.entreprise_id
  where p.pro_verifie
    and p.statut = 'en_poste'
    and p.id is distinct from auth.uid()
    and not exists (
      select 1 from public.abonnements a where a.suiveur_id = auth.uid() and a.suivi_id = p.id
    )
  order by p.created_at desc, p.id
  limit 5;
$$;
grant execute on function public.pros_a_suivre() to anon, authenticated;
