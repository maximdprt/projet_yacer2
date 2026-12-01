"use client";
import { useActionState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { creerOnglet, deplacerOnglet, renommerOnglet, supprimerOnglet } from "@/lib/actions/profil";
import { Button } from "@/components/ui/button";
import { Input, MessageFormulaire } from "@/components/ui/champs";
import type { Onglet } from "@/lib/types";

/** Gestion des onglets de rangement des projets : créer, renommer, ordonner, supprimer. */
export function GestionOnglets({ onglets }: { onglets: Onglet[] }) {
  const [etat, action, enCours] = useActionState(creerOnglet, null);

  return (
    <div className="space-y-3">
      {onglets.length === 0 && <p className="text-sm text-texte-doux">Aucun onglet : tes projets sont tous dans « Tous ».</p>}
      <ul className="space-y-2">
        {onglets.map((o, i) => (
          <li key={o.id} className="flex items-center gap-2">
            <form action={renommerOnglet.bind(null, o.id)} className="flex flex-1 gap-2">
              <label htmlFor={`onglet-${o.id}`} className="sr-only">
                Nom de l&apos;onglet
              </label>
              <Input id={`onglet-${o.id}`} name="nom" defaultValue={o.nom} maxLength={40} className="h-9" />
              <Button type="submit" variante="secondaire" taille="sm">
                Renommer
              </Button>
            </form>
            <form action={deplacerOnglet.bind(null, o.id, -1)}>
              <Button type="submit" variante="fantome" taille="icone" disabled={i === 0} aria-label={`Monter ${o.nom}`}>
                <ArrowUp className="h-4 w-4" aria-hidden />
              </Button>
            </form>
            <form action={deplacerOnglet.bind(null, o.id, 1)}>
              <Button type="submit" variante="fantome" taille="icone" disabled={i === onglets.length - 1} aria-label={`Descendre ${o.nom}`}>
                <ArrowDown className="h-4 w-4" aria-hidden />
              </Button>
            </form>
            <form action={supprimerOnglet.bind(null, o.id)}>
              <Button type="submit" variante="fantome" taille="icone" aria-label={`Supprimer ${o.nom}`}>
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            </form>
          </li>
        ))}
      </ul>
      <form action={action} className="flex gap-2">
        <label htmlFor="nouvel-onglet" className="sr-only">
          Nouvel onglet
        </label>
        <Input id="nouvel-onglet" name="nom" maxLength={40} placeholder="Nouvel onglet (ex. Projets d'école)" className="h-9" />
        <Button type="submit" taille="sm" disabled={enCours}>
          Ajouter
        </Button>
      </form>
      <MessageFormulaire erreur={etat && !etat.ok ? etat.erreur : null} />
    </div>
  );
}
