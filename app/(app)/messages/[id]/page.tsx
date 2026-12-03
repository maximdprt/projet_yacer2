import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { exigerMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { LIBELLE_CONTRAT } from "@/lib/format";
import type { Contrat } from "@/lib/types";
import { Conversation } from "@/components/messagerie/conversation";
import { chargerCartes, COLONNES_MESSAGE, type LigneConversation, type Message } from "@/components/messagerie/donnees";
import type { ElementJoignable } from "@/components/messagerie/panneau-joindre";

export const metadata: Metadata = { title: "Conversation" };

type OffreCourte = { id: string; titre: string; type: string; commune_nom: string | null; entreprises: { nom: string } | null };

/** Une conversation : la RLS ne la renvoie que si je suis l'un des deux participants. */
export default async function PageConversation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await creerClientServeur();

  const [moi, { data: conv }] = await Promise.all([
    exigerMoi(),
    supabase.from("conversations_liste").select("*").eq("conversation_id", id).maybeSingle(),
  ]);
  if (!conv) notFound();
  const ligne = conv as LigneConversation;

  const [messages, autre, projets, enregistrees, recentes, maBoite] = await Promise.all([
    supabase.from("messages").select(COLONNES_MESSAGE).eq("conversation_id", id).order("created_at", { ascending: false }).limit(200),
    supabase.from("participants").select("bloque").eq("conversation_id", id).eq("profil_id", ligne.interlocuteur_id).maybeSingle(),
    supabase.from("posts").select("id, texte, secteur").eq("auteur_id", moi.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("offres_enregistrees").select("offre_id").eq("membre_id", moi.id).limit(20),
    supabase.from("offres").select("id, titre, type, commune_nom, entreprises(nom)").eq("statut", "ouverte").order("created_at", { ascending: false }).limit(10),
    moi.entreprise_id
      ? supabase.from("offres").select("id, titre, type, commune_nom, entreprises(nom)").eq("entreprise_id", moi.entreprise_id).eq("statut", "ouverte").order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  const liste = ((messages.data as Message[] | null) ?? []).reverse();

  // Offres à joindre : celles de mon entreprise, puis celles que j'ai enregistrées, puis les plus récentes.
  const idsEnregistres = (enregistrees.data ?? []).map((e) => e.offre_id as string);
  const [cartes, { data: offresEnregistrees }] = await Promise.all([
    chargerCartes(supabase, liste),
    idsEnregistres.length
      ? supabase.from("offres").select("id, titre, type, commune_nom, entreprises(nom)").in("id", idsEnregistres)
      : Promise.resolve({ data: [] }),
  ]);
  const vues = new Set<string>();
  const offres: ElementJoignable[] = [
    ...((maBoite.data ?? []) as unknown as OffreCourte[]),
    ...((offresEnregistrees ?? []) as unknown as OffreCourte[]),
    ...((recentes.data ?? []) as unknown as OffreCourte[]),
  ]
    .filter((o) => (vues.has(o.id) ? false : (vues.add(o.id), true)))
    .slice(0, 15)
    .map((o) => ({
      id: o.id,
      titre: o.titre,
      detail: [o.entreprises?.nom, LIBELLE_CONTRAT[o.type as Contrat] ?? o.type, o.commune_nom].filter(Boolean).join(" · "),
    }));

  const mesProjets: ElementJoignable[] = ((projets.data ?? []) as { id: string; texte: string; secteur: string | null }[]).map((p) => ({
    id: p.id,
    titre: p.texte.split("\n")[0].slice(0, 90),
    detail: null,
  }));

  return (
    <Conversation
      key={id}
      moiId={moi.id}
      conv={ligne}
      messagesInitiaux={liste}
      cartesInitiales={cartes}
      bloqueParAutre={!!autre.data?.bloque}
      projets={mesProjets}
      offres={offres}
    />
  );
}
