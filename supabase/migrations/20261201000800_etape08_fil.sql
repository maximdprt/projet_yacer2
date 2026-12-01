-- =============================================================================
-- Étape 8 : fil d'actualité, republications, page Réseau et suggestions.
-- Règle L2 : AUCUN algorithme ne choisit quels juniors montrer. Le fil est un
-- filtre (suivis, domaines, école) trié du plus récent au plus ancien ; les
-- suggestions suivent des règles simples, écrites ici et sur /comment-ca-marche.
-- (La table `abonnements` est créée à l'étape 4.)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Republications : « Karim a republié » dans le fil de ses abonnés.
-- -----------------------------------------------------------------------------
create table public.republications (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  projet_id uuid not null references public.projets (id) on delete cascade,
  commentaire text check (char_length(commentaire) <= 1000),
  created_at timestamptz not null default now(),
  unique (profil_id, projet_id)
);
create index republications_recentes_idx on public.republications (created_at desc);
create index republications_projet_idx on public.republications (projet_id);

alter table public.republications enable row level security;
revoke all on public.republications from anon, authenticated;
grant select on public.republications to anon, authenticated;
grant insert (profil_id, projet_id, commentaire), delete on public.republications to authenticated;

create policy republications_lecture on public.republications
  for select using (public.profil_visible(profil_id));
create policy republications_insertion on public.republications
  for insert to authenticated with check (profil_id = auth.uid());
create policy republications_suppression on public.republications
  for delete to authenticated using (profil_id = auth.uid());

-- Notification à l'auteur (onglet « Mes projets »), sans e-mail.
create or replace function public.apres_republication()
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
      v_auteur, 'republication',
      jsonb_build_object('projet_id', new.projet_id, 'projet_titre', v_titre, 'auteur_nom', public.nom_court(new.profil_id)),
      null
    );
  end if;
  return null;
end;
$$;

create trigger republications_apres
  after insert on public.republications
  for each row execute function public.apres_republication();

-- -----------------------------------------------------------------------------
-- Fil : posts et republications
--  - des membres que je suis ;
--  - des membres qui partagent un de mes domaines ;
--  - des membres de mon école ;
--  - et les miens.
-- Ordre : date décroissante (publication ou republication), puis id (stable).
-- Déconnecté : tous les posts visibles. Pagination « Voir plus » par décalage.
-- SECURITY INVOKER : la RLS de l'appelant s'applique (profils masqués exclus).
-- -----------------------------------------------------------------------------
create or replace function public.fil(p_limite int default 10, p_decalage int default 0)
returns table (projet_id uuid, republie_par uuid, republication_commentaire text, date_fil timestamptz)
language sql
stable
set search_path = public
as $$
  with moi as (
    select id, domaines, ecole_id from public.profils where id = auth.uid()
  ),
  -- Un membre est « dans mon fil » s'il remplit l'une des règles ci-dessus.
  membres_du_fil as (
    select p.id
    from public.profils p
    left join moi on true
    where auth.uid() is null
       or p.id = auth.uid()
       or p.id in (select suivi_id from public.abonnements where suiveur_id = auth.uid())
       or (moi.id is not null and p.domaines && moi.domaines)
       or (moi.ecole_id is not null and p.ecole_id = moi.ecole_id)
  ),
  elements as (
    select pr.id as projet_id, null::uuid as republie_par, null::text as republication_commentaire,
           pr.created_at as date_fil, pr.id as cle
    from public.projets pr
    where pr.auteur_id in (select id from membres_du_fil)
    union all
    select r.projet_id, r.profil_id, r.commentaire, r.created_at, r.id
    from public.republications r
    join public.projets pr on pr.id = r.projet_id
    where r.profil_id in (select id from membres_du_fil)
  )
  select projet_id, republie_par, republication_commentaire, date_fil
  from elements
  order by date_fil desc, cle desc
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
  id uuid, pseudo text, prenom text, nom text, titre text, github_pseudo text, statut text,
  derniere_recommandation timestamptz
)
language sql
stable
set search_path = public
as $$
  select p.id, p.pseudo, p.prenom, p.nom, p.titre, p.github_pseudo, p.statut, max(po.repondu_at)
  from public.portes po
  join public.profils p on p.id = po.junior_id
  where po.type = 'recommandation'
    and po.affichee
    and po.repondu_at > now() - interval '7 days'
  group by p.id, p.pseudo, p.prenom, p.nom, p.titre, p.github_pseudo, p.statut
  order by max(po.repondu_at) desc, p.id
  limit 5;
$$;
grant execute on function public.juniors_recommandes_semaine() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Suggestions (page Réseau et encart « Ajouter à votre fil »), règles simples :
--  1. même école ;
--  2. a commenté les mêmes projets que moi ;
--  3. partage un de mes domaines.
-- Ordre fixe : nombre de règles remplies (décroissant), puis inscription la plus
-- récente. Exclus : moi, les membres que je suis déjà, les profils masqués.
-- -----------------------------------------------------------------------------
create or replace function public.suggestions_reseau(p_limite int default 12)
returns table (
  id uuid, pseudo text, prenom text, nom text, titre text, github_pseudo text, statut text,
  pro_verifie boolean, banniere_couleur text, raison text
)
language sql
stable
security definer
set search_path = public
as $$
  with moi as (
    select id, domaines, ecole_id from public.profils where id = auth.uid()
  ),
  mes_projets_commentes as (
    select distinct projet_id from public.commentaires where auteur_id = auth.uid()
  ),
  candidats as (
    select
      p.*,
      (moi.ecole_id is not null and p.ecole_id = moi.ecole_id) as meme_ecole,
      exists (
        select 1 from public.commentaires c
        where c.auteur_id = p.id and c.projet_id in (select projet_id from mes_projets_commentes)
      ) as memes_projets,
      (p.domaines && moi.domaines) as meme_domaine
    from public.profils p, moi
    where p.id <> moi.id
      and not p.profil_masque
      and not exists (select 1 from public.abonnements a where a.suiveur_id = moi.id and a.suivi_id = p.id)
  )
  select id, pseudo, prenom, nom, titre, github_pseudo, statut, pro_verifie, banniere_couleur,
    case
      when meme_ecole then 'Même école'
      when memes_projets then 'A commenté les mêmes projets'
      else 'Même domaine'
    end
  from candidats
  where meme_ecole or memes_projets or meme_domaine
  order by (meme_ecole::int + memes_projets::int + meme_domaine::int) desc, created_at desc, id
  limit least(greatest(p_limite, 1), 50);
$$;
revoke execute on function public.suggestions_reseau(int) from public, anon;
grant execute on function public.suggestions_reseau(int) to authenticated;
