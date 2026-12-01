import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { chargerConversations } from "@/components/messagerie/donnees";
import { ListeConversations } from "@/components/messagerie/liste-conversations";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Messages" };

/** Messagerie : liste des conversations (et zone vide à droite sur grand écran). */
export default async function PageMessages() {
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();
  const conversations = await chargerConversations(supabase, moi.id);

  return (
    <div className="grid gap-4 md:grid-cols-[320px_1fr]">
      <ListeConversations conversations={conversations} moiId={moi.id} />
      <Card className="hidden min-h-[420px] flex-col items-center justify-center gap-2 p-6 text-center text-sm text-texte-doux md:flex">
        <MessageSquare className="h-8 w-8 text-violet" aria-hidden />
        <p>Choisis une conversation pour l&apos;afficher.</p>
        <p className="max-w-sm text-xs">
          Un membre en poste peut écrire à un junior visible par les recruteurs. Un junior peut écrire à un membre qui a
          interagi avec lui. Tout le monde peut répondre dans une conversation ouverte.
        </p>
      </Card>
    </div>
  );
}
