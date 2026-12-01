"use client";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useToast } from "@/components/ui/toast";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { ouvrirConversation } from "@/lib/actions/messagerie";
import type { Statut } from "@/lib/types";

export type Contact = {
  id: string;
  pseudo: string;
  prenom: string;
  nom: string;
  titre: string | null;
  github_pseudo: string | null;
  statut: Statut;
};

/** Autocomplétion limitée aux personnes que peut_ecrire() autorise (rpc contacts_possibles). */
export function useContactsPossibles(recherche: string) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [chargement, setChargement] = useState(false);
  const terme = recherche.trim();

  useEffect(() => {
    let annule = false;
    const t = setTimeout(async () => {
      if (!terme) {
        setContacts([]);
        return;
      }
      setChargement(true);
      const supabase = creerClientNavigateur();
      const { data } = await supabase.rpc("contacts_possibles", { p_recherche: terme });
      if (!annule) {
        setContacts((data ?? []) as Contact[]);
        setChargement(false);
      }
    }, 250);
    return () => {
      annule = true;
      clearTimeout(t);
    };
  }, [terme]);

  return { contacts, chargement };
}

/**
 * « Nouveau message » : champ « Saisir un nom », puis ouverture (ou reprise) de la
 * conversation avec la personne choisie.
 */
export function NouveauMessage({ onConversation }: { onConversation: (conversationId: string) => void }) {
  const [recherche, setRecherche] = useState("");
  const { contacts, chargement } = useContactsPossibles(recherche);
  const toast = useToast();

  async function choisir(c: Contact) {
    const r = await ouvrirConversation(c.id);
    if (r.ok && r.donnees) onConversation(r.donnees);
    else toast(r.ok ? "Action impossible." : r.erreur, "erreur");
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-bordure px-3 py-2">
        <label htmlFor="nouveau-message-nom" className="sr-only">Saisir un nom</label>
        <input
          id="nouveau-message-nom"
          autoFocus
          type="text"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Saisir un nom"
          autoComplete="off"
          className="w-full bg-transparent py-1 text-sm placeholder:text-texte-doux focus-visible:outline-none"
          role="combobox"
          aria-expanded={contacts.length > 0}
          aria-controls="nouveau-message-resultats"
        />
      </div>
      <ul id="nouveau-message-resultats" role="listbox" className="min-h-0 flex-1 overflow-y-auto">
        {chargement && <li className="px-3 py-2 text-sm text-texte-doux">Recherche…</li>}
        {!chargement && recherche.trim() && contacts.length === 0 && (
          <li className="px-3 py-3 text-xs text-texte-doux">
            Personne ne correspond parmi les membres à qui tu peux écrire : un pro qui a commenté tes projets ou t&apos;a
            ouvert une porte, un membre qui te suit en retour, ou un junior visible par les recruteurs si tu es en poste.
          </li>
        )}
        {contacts.map((c) => (
          <li key={c.id} role="option" aria-selected={false}>
            <button
              type="button"
              onClick={() => void choisir(c)}
              className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-fond"
            >
              <Avatar prenom={c.prenom} nom={c.nom} githubPseudo={c.github_pseudo} statut={c.statut} taille="sm" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{c.prenom} {c.nom}</span>
                <span className="block truncate text-xs text-texte-doux">{c.titre}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
