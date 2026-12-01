import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { BadgesMembre } from "@/components/badges-membre";
import { BoutonSignaler } from "@/components/signaler";
import { Card } from "@/components/ui/card";
import { BoutonSupprimerCommentaire, FormulaireCommentaire, ZoneReponse } from "@/components/post/formulaire-commentaire";
import { dateRelative, nomComplet } from "@/lib/utils";
import type { Commentaire, MonProfil } from "@/lib/types";

/**
 * Commentaires d'un projet, avec réponses sur UN niveau (comme sur LinkedIn).
 * Un pro vérifié porte le badge « Pro · poste, entreprise ».
 */
export function Commentaires({
  projetId,
  commentaires,
  moi,
}: {
  projetId: string;
  commentaires: Commentaire[];
  moi: MonProfil | null;
}) {
  const principaux = commentaires.filter((c) => !c.parent_id);
  const reponses = (id: string) => commentaires.filter((c) => c.parent_id === id);

  return (
    <Card id="commentaires" className="p-4">
      <h2 className="mb-3 text-base font-medium">
        Conseils et commentaires <span className="text-texte-doux">({commentaires.length})</span>
      </h2>

      {moi ? (
        <div className="mb-4">
          <FormulaireCommentaire projetId={projetId} />
        </div>
      ) : (
        <p className="mb-4 text-sm text-texte-doux">
          <Link href="/connexion" className="font-medium text-violet-texte underline">
            Connecte-toi
          </Link>{" "}
          pour laisser un conseil.
        </p>
      )}

      {principaux.length === 0 && <p className="text-sm text-texte-doux">Aucun conseil pour l&apos;instant.</p>}

      <ul className="space-y-4">
        {principaux.map((c) => (
          <li key={c.id}>
            <LigneCommentaire c={c} moi={moi} projetId={projetId} />
            <ul className="ml-11 mt-2 space-y-3 border-l border-bordure pl-3">
              {reponses(c.id).map((r) => (
                <li key={r.id}>
                  <LigneCommentaire c={r} moi={moi} projetId={projetId} estReponse />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function LigneCommentaire({
  c,
  moi,
  projetId,
  estReponse = false,
}: {
  c: Commentaire;
  moi: MonProfil | null;
  projetId: string;
  estReponse?: boolean;
}) {
  const auteur = c.auteur;
  return (
    <div className="flex gap-2">
      {auteur ? (
        <Link href={`/in/${auteur.pseudo}`} className="shrink-0">
          <Avatar prenom={auteur.prenom} nom={auteur.nom} githubPseudo={auteur.github_pseudo} statut={auteur.statut} taille="sm" />
        </Link>
      ) : (
        <Avatar prenom="?" nom="?" taille="sm" />
      )}
      <div className="min-w-0 flex-1">
        <div className="rounded-lg bg-fond px-3 py-2">
          <div className="flex flex-wrap items-center gap-1">
            {auteur && (
              <Link href={`/in/${auteur.pseudo}`} className="text-sm font-medium hover:underline">
                {nomComplet(auteur)}
              </Link>
            )}
            {auteur && <BadgesMembre membre={auteur} />}
            <span className="text-xs text-texte-doux">· {dateRelative(c.created_at)}</span>
          </div>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.contenu}</p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {moi && !estReponse && <ZoneReponse projetId={projetId} parentId={c.id} />}
          {moi?.id === c.auteur_id && <BoutonSupprimerCommentaire commentaireId={c.id} projetId={projetId} />}
          {moi && moi.id !== c.auteur_id && <BoutonSignaler cibleType="commentaire" cibleId={c.id} />}
        </div>
      </div>
    </div>
  );
}
