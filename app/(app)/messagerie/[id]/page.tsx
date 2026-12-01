import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { VueMessagerie } from "@/components/messagerie/vue-messagerie";

export const metadata: Metadata = { title: "Conversation" };

/** Une conversation ouverte dans la page complète (la RLS vérifie que je suis participant). */
export default async function PageConversation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("conversations").select("id").eq("id", id).maybeSingle();
  if (!data) notFound();
  return <VueMessagerie moi={moi} conversationId={id} />;
}
