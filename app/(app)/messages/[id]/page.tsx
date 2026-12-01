import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { chargerConversations } from "@/components/messagerie/donnees";
import { ListeConversations } from "@/components/messagerie/liste-conversations";
import { FilMessages, type CartePorte } from "@/components/messagerie/fil-messages";
import { Card } from "@/components/ui/card";
import type { Message } from "@/lib/types";

export const metadata: Metadata = { title: "Conversation" };

/** Une conversation 1 à 1 : liste à gauche (desktop), messages en temps réel à droite. */
export default async function PageConversation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const moi = await exigerProfil();
  const supabase = await creerClientServeur();
  const conversations = await chargerConversations(supabase, moi.id);
  const conversation = conversations.find((c) => c.id === id);
  // La RLS ne renvoie que les conversations dont je suis participant.
  if (!conversation) notFound();

  const { data: messages } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true })
    .limit(300);

  // Cartes « Choisir un créneau » : portes d'échange liées aux messages.
  const idsPortes = [...new Set((messages ?? []).map((m) => m.porte_id).filter(Boolean))] as string[];
  const portes: Record<string, CartePorte> = {};
  if (idsPortes.length) {
    const { data } = await supabase.from("portes").select("id, type, lien_rdv, projet_id").in("id", idsPortes);
    for (const p of data ?? []) {
      portes[p.id as string] = {
        id: p.id as string,
        type: p.type as CartePorte["type"],
        lien_rdv: (p.lien_rdv as string | null) ?? null,
        projet_id: p.projet_id as string,
      };
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-[320px_1fr]">
      <div className="hidden md:block">
        <ListeConversations conversations={conversations} actifId={id} moiId={moi.id} />
      </div>
      <div>
        <Link href="/messages" className="mb-3 inline-flex items-center gap-1 text-sm text-texte-doux hover:text-texte md:hidden">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Toutes les conversations
        </Link>
        {conversation.autre ? (
          <FilMessages
            conversationId={id}
            moiId={moi.id}
            autre={conversation.autre}
            messagesInitiaux={(messages ?? []) as Message[]}
            portes={portes}
            bloqueeParMoi={conversation.bloqueeParMoi}
            bloqueeParAutre={conversation.bloqueeParAutre}
          />
        ) : (
          <Card className="p-6 text-sm text-texte-doux">Ce membre n&apos;est plus disponible.</Card>
        )}
      </div>
    </div>
  );
}
