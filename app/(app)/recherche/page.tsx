import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/champs";
import { Avatar } from "@/components/avatar";
import { BadgesMembre } from "@/components/badges-membre";
import { CartePost } from "@/components/post/carte-post";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { SELECT_PROJET, completerProjets } from "@/lib/requetes";
import { echapperIlike, nomComplet } from "@/lib/utils";
import type { ProfilPublic } from "@/lib/types";

export const metadata: Metadata = { title: "Recherche" };

/**
 * Nettoie la saisie : on ne garde que lettres, chiffres, espaces et quelques
 * caractères utiles aux noms de technos (+ # . -), pour ne pas casser la
 * syntaxe des filtres PostgREST.
 */
function nettoyer(q: string) {
  return q.replace(/[^\p{L}\p{N} .+#-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

/**
 * Recherche simple de membres et de projets.
 * Aucun classement « intelligent » : membres par ordre alphabétique,
 * projets du plus récent au plus ancien. Les profils masqués sont exclus (RLS).
 */
export default async function PageRecherche({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const moi = await exigerProfil();
  const { q = "" } = await searchParams;
  const terme = nettoyer(q);
  const supabase = await creerClientServeur();

  let membres: ProfilPublic[] = [];
  let projets: Awaited<ReturnType<typeof completerProjets>> = [];

  if (terme.length >= 2) {
    const motif = `%${echapperIlike(terme)}%`;
    const [resMembres, resProjets] = await Promise.all([
      supabase
        .from("profils_publics")
        .select("*")
        .or(
          [
            `prenom.ilike.${motif}`,
            `nom.ilike.${motif}`,
            `pseudo.ilike.${motif}`,
            `titre.ilike.${motif}`,
            `competences.cs.{"${terme}"}`,
          ].join(","),
        )
        .order("nom")
        .order("prenom")
        .limit(20),
      supabase
        .from("projets")
        .select(SELECT_PROJET)
        .or([`titre.ilike.${motif}`, `stack.cs.{"${terme}"}`].join(","))
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    membres = (resMembres.data ?? []) as ProfilPublic[];
    projets = await completerProjets(supabase, resProjets.data, moi.id);
  }

  return (
    <div className="mx-auto max-w-[760px] space-y-6 px-4 sm:px-0">
      <form action="/recherche" method="get" role="search" className="flex gap-2">
        <label htmlFor="q" className="sr-only">
          Rechercher
        </label>
        <Input id="q" name="q" type="search" defaultValue={q} placeholder="Un nom, un pseudo, une techno, un projet…" />
        <Button type="submit">
          <Search className="h-4 w-4" aria-hidden />
          Rechercher
        </Button>
      </form>

      {terme.length < 2 ? (
        <p className="text-sm text-texte-doux">Tape au moins 2 caractères.</p>
      ) : (
        <>
          <section aria-labelledby="titre-membres" className="space-y-3">
            <h2 id="titre-membres" className="text-lg font-medium">
              Membres ({membres.length})
            </h2>
            {membres.length === 0 ? (
              <p className="text-sm text-texte-doux">Aucun membre trouvé.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {membres.map((m) => (
                  <li key={m.id}>
                    <Card className="flex h-full gap-3 p-4">
                      <Avatar prenom={m.prenom} nom={m.nom} githubPseudo={m.github_pseudo} statut={m.statut} />
                      <div className="min-w-0">
                        <Link href={`/in/${m.pseudo}`} className="font-medium hover:underline">
                          {nomComplet(m)}
                        </Link>
                        {m.titre && <p className="truncate text-sm text-texte-doux">{m.titre}</p>}
                        <div className="mt-1">
                          <BadgesMembre membre={m} />
                        </div>
                        {m.competences.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {m.competences.slice(0, 5).map((c) => (
                              <Badge key={c} couleur="violet">
                                {c}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="titre-projets" className="space-y-3">
            <h2 id="titre-projets" className="text-lg font-medium">
              Projets ({projets.length})
            </h2>
            {projets.length === 0 ? (
              <p className="text-sm text-texte-doux">Aucun projet trouvé.</p>
            ) : (
              <div className="mx-auto max-w-[560px] space-y-4">
                {projets.map((p) => (
                  <CartePost key={p.id} projet={p} moi={moi} />
                ))}
              </div>
            )}
          </section>
          <p className="text-xs text-texte-doux">
            Ordre fixe : membres par ordre alphabétique, projets du plus récent au plus ancien. Aucun tri automatique.
          </p>
        </>
      )}
    </div>
  );
}
