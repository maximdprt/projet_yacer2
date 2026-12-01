-- =============================================================================
-- Sezam, migration 7 : les comptes créés avant Sezam reçoivent un profil.
-- Le trigger d'inscription ne s'applique qu'aux nouveaux comptes ; sans profil,
-- un ancien compte ne pourrait rien faire dans l'app le jour où la connexion
-- sera ouverte. Pseudo neutre (membre-xxxxxxxx), modifiable ensuite.
-- =============================================================================

insert into public.profils (id, pseudo, prenom, nom)
select u.id,
       'membre-' || left(replace(u.id::text, '-', ''), 8),
       left(coalesce(nullif(split_part(u.email, '@', 1), ''), 'Membre'), 60),
       '-'
from auth.users u
where not exists (select 1 from public.profils p where p.id = u.id)
  and coalesce(u.raw_user_meta_data, '{}') ? 'seed' is false;
