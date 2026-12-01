"use client";
import { Briefcase, FolderGit2 } from "lucide-react";
import { PanneauBas } from "@/components/panneau-bas";

/** Un projet ou une offre qu'on peut joindre à un message. */
export type ElementJoignable = { id: string; titre: string; detail: string | null };

/** Panneau du « + » : joindre un de mes projets ou une offre à la conversation. */
export function PanneauJoindre({
  ouvert,
  onOuvertChange,
  projets,
  offres,
  onChoisir,
}: {
  ouvert: boolean;
  onOuvertChange: (o: boolean) => void;
  projets: ElementJoignable[];
  offres: ElementJoignable[];
  onChoisir: (type: "post" | "offre", el: ElementJoignable) => void;
}) {
  return (
    <PanneauBas ouvert={ouvert} onOuvertChange={onOuvertChange} titre="Joindre" description="Partage un de tes projets ou une offre dans la conversation.">
      <Section titre="Mes projets" vide="Tu n'as pas encore publié de projet." icone={<FolderGit2 className="size-4" aria-hidden />} elements={projets} onChoisir={(el) => onChoisir("post", el)} />
      <Section titre="Offres" vide="Aucune offre à partager pour l'instant." icone={<Briefcase className="size-4" aria-hidden />} elements={offres} onChoisir={(el) => onChoisir("offre", el)} />
    </PanneauBas>
  );
}

function Section({
  titre,
  vide,
  icone,
  elements,
  onChoisir,
}: {
  titre: string;
  vide: string;
  icone: React.ReactNode;
  elements: ElementJoignable[];
  onChoisir: (el: ElementJoignable) => void;
}) {
  return (
    <section className="mb-5">
      <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-gris-500">{titre}</h3>
      {elements.length === 0 ? (
        <p className="text-[14px] text-gris-500">{vide}</p>
      ) : (
        <ul className="space-y-2">
          {elements.map((el) => (
            <li key={el.id}>
              <button
                type="button"
                onClick={() => onChoisir(el)}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-border px-3 py-2 text-left hover:border-noir"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gris-100">{icone}</span>
                <span className="min-w-0">
                  <span className="line-clamp-1 text-[14px] font-medium">{el.titre}</span>
                  {el.detail && <span className="block truncate text-[12.5px] text-gris-500">{el.detail}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
