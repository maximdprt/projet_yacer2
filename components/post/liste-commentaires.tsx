"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Send, Trash2 } from "lucide-react";
import { chargerCommentaires, commenter, supprimerCommentaire } from "@/lib/actions/posts";
import { Avatar } from "@/components/avatar";
import { NomAvecBadges } from "@/components/badges";
import { ilYA } from "@/lib/format";
import type { Commentaire } from "@/lib/types";

/**
 * Commentaires d'un post et leurs réponses (un niveau), avec la zone de saisie.
 * Utilisé dans le panneau du bas du fil et de la vue plein écran.
 */
export function ListeCommentaires({ postId, moiId, onNombre }: { postId: string; moiId: string | null; onNombre?: (delta: number) => void }) {
  const [commentaires, setCommentaires] = useState<Commentaire[] | null>(null);
  const [texte, setTexte] = useState("");
  const [reponseA, setReponseA] = useState<Commentaire | null>(null);
  const [enCours, demarrer] = useTransition();

  useEffect(() => {
    let actif = true;
    void chargerCommentaires(postId).then((c) => actif && setCommentaires(c));
    return () => {
      actif = false;
    };
  }, [postId]);

  function envoyer(e: React.FormEvent) {
    e.preventDefault();
    if (!texte.trim()) return;
    demarrer(async () => {
      const r = await commenter({ postId, contenu: texte, parentId: reponseA?.id ?? null });
      if (!r.ok) return void toast.error(r.erreur);
      setCommentaires((c) => [...(c ?? []), r.donnees!]);
      setTexte("");
      setReponseA(null);
      onNombre?.(1);
    });
  }

  function supprimer(id: string) {
    demarrer(async () => {
      const r = await supprimerCommentaire(id);
      if (!r.ok) return void toast.error(r.erreur);
      const retires = (commentaires ?? []).filter((c) => c.id === id || c.parent_id === id).length;
      setCommentaires((c) => (c ?? []).filter((x) => x.id !== id && x.parent_id !== id));
      onNombre?.(-retires);
    });
  }

  const racines = (commentaires ?? []).filter((c) => !c.parent_id);
  const reponses = (id: string) => (commentaires ?? []).filter((c) => c.parent_id === id);

  const ligne = (c: Commentaire, reponse = false) => (
    <li key={c.id} className={reponse ? "ml-11 mt-3" : "mt-4 first:mt-0"}>
      <div className="flex gap-3">
        <Link href={`/in/${c.auteur.pseudo}`} className="shrink-0">
          <Avatar profil={c.auteur} taille={reponse ? 28 : 34} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="rounded-2xl bg-gris-100 px-3 py-2">
            <Link href={`/in/${c.auteur.pseudo}`} className="flex items-center gap-1.5 text-[13px] font-semibold">
              <NomAvecBadges prenom={c.auteur.prenom} nom={c.auteur.nom} verifie={c.auteur.eleve_verifie} etoile={c.auteur.etoile} />
            </Link>
            <p className="whitespace-pre-line break-words text-[14px] leading-snug">{c.contenu}</p>
          </div>
          <div className="mt-1 flex items-center gap-3 px-2 text-[12px] text-gris-500">
            <span>{ilYA(c.created_at)}</span>
            {moiId && !reponse && (
              <button type="button" onClick={() => setReponseA(c)} className="font-medium hover:text-noir">
                Répondre
              </button>
            )}
            {moiId === c.auteur_id && (
              <button type="button" onClick={() => supprimer(c.id)} aria-label="Supprimer le commentaire" className="hover:text-noir">
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>
      {!reponse && reponses(c.id).length > 0 && <ul>{reponses(c.id).map((r) => ligne(r, true))}</ul>}
    </li>
  );

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1">
        {commentaires === null ? (
          <p className="py-8 text-center text-[13px] text-gris-500">Chargement…</p>
        ) : racines.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-gris-500">Aucun commentaire. Lance la discussion !</p>
        ) : (
          <ul>{racines.map((c) => ligne(c))}</ul>
        )}
      </div>
      {moiId ? (
        <form onSubmit={envoyer} className="sticky bottom-0 mt-4 bg-white pt-2">
          {reponseA && (
            <p className="mb-1.5 flex items-center justify-between text-[12px] text-gris-500">
              Réponse à {reponseA.auteur.prenom}
              <button type="button" onClick={() => setReponseA(null)} className="font-medium text-noir">
                Annuler
              </button>
            </p>
          )}
          <div className="flex items-center gap-2">
            <label className="flex-1">
              <span className="sr-only">Ton commentaire</span>
              <input
                value={texte}
                onChange={(e) => setTexte(e.target.value)}
                placeholder="Ajouter un commentaire…"
                maxLength={1500}
                className="h-11 w-full rounded-full border border-border bg-gris-50 px-4 text-[14px] outline-none focus:border-noir"
              />
            </label>
            <button
              type="submit"
              disabled={enCours || !texte.trim()}
              aria-label="Envoyer le commentaire"
              className="flex size-11 items-center justify-center rounded-full bg-noir text-white disabled:opacity-40"
            >
              <Send className="size-4" aria-hidden />
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-4 text-center text-[14px]">
          <Link href="/connexion" className="font-semibold underline">Connecte-toi</Link> pour commenter.
        </p>
      )}
    </div>
  );
}
