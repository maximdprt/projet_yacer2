import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { peutVoirTalents } from "@/lib/regles/permissions";
import { REGLES_TALENTS } from "@/lib/regles/ordre-talents";
import { CONTRATS, DOMAINES } from "@/lib/constantes";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, styleBouton } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/champs";
import { Avatar } from "@/components/avatar";
import { cn, dateCourte, dateRelative, nomComplet } from "@/lib/utils";
import type { Talent, TriTalents } from "@/lib/types";

export const metadata: Metadata = { title: "Talents" };

const PAR_PAGE = 20;

type Recherche = {
  domaine?: string;
  contrat?: string;
  ville?: string;
  disponible_avant?: string;
  stack?: string;
  tri?: string;
  page?: string;
};

/**
 * Talents : juniors visibles par les recruteurs, filtres PROFESSIONNELS uniquement,
 * deux tris fixes et affichés. Aucune IA, aucune note (RGPD art. 22).
 */
export default async function PageTalents({ searchParams }: { searchParams: Promise<Recherche> }) {
  const moi = await exigerProfil();
  const r = await searchParams;

  if (!peutVoirTalents(moi)) {
    return (
      <Card className="mx-auto max-w-[640px] space-y-3 p-6">
        <h1 className="text-xl font-medium">Talents</h1>
        <p className="text-sm text-texte-doux">
          La page Talents est réservée aux membres en poste qui ont activé « Je recrute » (alternance, stage, CDI).
          {moi.statut !== "en_poste" && " Ton statut actuel ne permet pas d'y accéder."}
        </p>
        {moi.statut === "en_poste" && (
          <Link href="/profil" className={styleBouton({ variante: "principal", taille: "sm" })}>
            Activer « Je recrute » sur mon profil
          </Link>
        )}
      </Card>
    );
  }

  const tri: TriTalents = r.tri === "recommandes" ? "recommandes" : "recents";
  const page = Math.max(0, Number.parseInt(r.page ?? "0", 10) || 0);
  const filtres: Record<string, string> = {};
  for (const cle of ["domaine", "contrat", "ville", "disponible_avant", "stack"] as const) {
    const v = r[cle]?.trim();
    if (v) filtres[cle] = v.slice(0, 80);
  }

  const supabase = await creerClientServeur();
  const { data } = await supabase.rpc("talents", {
    p_filtres: filtres,
    p_tri: tri,
    p_limite: PAR_PAGE + 1,
    p_decalage: page * PAR_PAGE,
  });
  const lignes = (data ?? []) as Talent[];
  const pageSuivante = lignes.length > PAR_PAGE;
  const talents = lignes.slice(0, PAR_PAGE);

  const lienPage = (p: number) => {
    const params = new URLSearchParams({ ...filtres, tri });
    if (p > 0) params.set("page", String(p));
    return `/talents?${params.toString()}`;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Filtres professionnels */}
      <aside aria-label="Filtres">
        <Card className="p-4">
          <form method="get" className="space-y-3">
            <h2 className="text-base font-medium">Filtres</h2>
            <input type="hidden" name="tri" value={tri} />
            <div>
              <Label htmlFor="f-domaine">Domaine</Label>
              <Select id="f-domaine" name="domaine" defaultValue={filtres.domaine ?? ""}>
                <option value="">Tous</option>
                {DOMAINES.map((d) => (
                  <option key={d.valeur} value={d.valeur}>
                    {d.libelle}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="f-contrat">Contrat recherché</Label>
              <Select id="f-contrat" name="contrat" defaultValue={filtres.contrat ?? ""}>
                <option value="">Tous</option>
                {CONTRATS.map((c) => (
                  <option key={c.valeur} value={c.valeur}>
                    {c.libelle}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="f-ville">Ville</Label>
              <Input id="f-ville" name="ville" defaultValue={filtres.ville ?? ""} placeholder="Ex. : Lyon" />
            </div>
            <div>
              <Label htmlFor="f-dispo">Disponible avant le</Label>
              <Input id="f-dispo" name="disponible_avant" type="date" defaultValue={filtres.disponible_avant ?? ""} />
            </div>
            <div>
              <Label htmlFor="f-stack">Stack</Label>
              <Input id="f-stack" name="stack" defaultValue={filtres.stack ?? ""} placeholder="Ex. : TypeScript" />
            </div>
            <div className="flex gap-2">
              <Button type="submit" taille="sm">
                Filtrer
              </Button>
              <Link href={`/talents?tri=${tri}`} className={styleBouton({ variante: "fantome", taille: "sm" })}>
                Réinitialiser
              </Link>
            </div>
          </form>
        </Card>
      </aside>

      <section className="min-w-0 space-y-4" aria-labelledby="titre-talents">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 id="titre-talents" className="text-xl font-medium">
              Talents
            </h1>
            <Link href="/comment-ca-marche#talents" className="inline-flex items-center gap-1 text-xs text-violet-texte underline">
              <Info className="h-3.5 w-3.5" aria-hidden />
              Comment cette liste est ordonnée
            </Link>
          </div>
          <nav aria-label="Tri" className="flex gap-1 rounded-full border border-bordure bg-white p-1 text-sm">
            {(
              [
                { v: "recents", l: "Plus récents" },
                { v: "recommandes", l: "Plus recommandés" },
              ] as const
            ).map((o) => (
              <Link
                key={o.v}
                href={`/talents?${new URLSearchParams({ ...filtres, tri: o.v }).toString()}`}
                aria-current={tri === o.v ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1 font-medium",
                  tri === o.v ? "bg-violet text-white" : "text-texte-doux hover:bg-fond",
                )}
              >
                {o.l}
              </Link>
            ))}
          </nav>
        </div>

        <p className="rounded-lg bg-violet-clair px-3 py-2 text-xs text-violet-texte">
          {tri === "recents" ? REGLES_TALENTS.recents : REGLES_TALENTS.recommandes} {REGLES_TALENTS.sansIA}
        </p>

        {talents.length === 0 && (
          <Card className="p-6 text-center text-sm text-texte-doux">Aucun junior ne correspond à ces filtres.</Card>
        )}

        <ul className="grid gap-3 sm:grid-cols-2">
          {talents.map((t) => (
            <li key={t.id}>
              <Card className="h-full space-y-2 p-4">
                <div className="flex items-start gap-3">
                  <Avatar prenom={t.prenom} nom={t.nom} githubPseudo={t.github_pseudo} />
                  <div className="min-w-0">
                    <Link href={`/u/${t.pseudo}`} className="font-medium hover:underline">
                      {nomComplet(t)}
                    </Link>
                    {t.titre && <p className="truncate text-xs text-texte-doux">{t.titre}</p>}
                    <p className="text-xs text-texte-doux">{[t.ville, t.ecole_nom].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {t.recherche_contrats.map((c) => (
                    <Badge key={c} couleur="vert">
                      {CONTRATS.find((x) => x.valeur === c)?.libelle ?? c}
                    </Badge>
                  ))}
                  {t.competences.slice(0, 6).map((c) => (
                    <Badge key={c} couleur="violet">
                      {c}
                    </Badge>
                  ))}
                </div>
                {/* Éléments du tri, affichés tels quels */}
                <dl className="grid grid-cols-3 gap-2 border-t border-bordure pt-2 text-xs">
                  <div>
                    <dt className="text-texte-doux">Recommandations affichées</dt>
                    <dd className={cn("font-medium", tri === "recommandes" && "text-corail-texte")}>{t.nb_recommandations}</dd>
                  </div>
                  <div>
                    <dt className="text-texte-doux">Dernière activité</dt>
                    <dd className={cn("font-medium", tri === "recents" && "text-violet-texte")}>{dateRelative(t.derniere_activite_at)}</dd>
                  </div>
                  <div>
                    <dt className="text-texte-doux">Inscription</dt>
                    <dd className="font-medium">{dateCourte(t.created_at)}</dd>
                  </div>
                </dl>
                {t.disponibilite && <p className="text-xs text-texte-doux">Disponible à partir du {dateCourte(t.disponibilite)}</p>}
              </Card>
            </li>
          ))}
        </ul>

        {(page > 0 || pageSuivante) && (
          <nav aria-label="Pagination" className="flex items-center justify-between">
            {page > 0 ? (
              <Link href={lienPage(page - 1)} className={styleBouton({ variante: "secondaire", taille: "sm" })}>
                Précédent
              </Link>
            ) : (
              <span />
            )}
            <span className="text-xs text-texte-doux">Page {page + 1}</span>
            {pageSuivante ? (
              <Link href={lienPage(page + 1)} className={styleBouton({ variante: "secondaire", taille: "sm" })}>
                Suivant
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </section>
    </div>
  );
}
