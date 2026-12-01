import type { Metadata } from "next";
import { exigerProfil } from "@/lib/auth";
import { VueMessagerie } from "@/components/messagerie/vue-messagerie";

export const metadata: Metadata = { title: "Messagerie" };

/** Page complète de la messagerie (liste ; sur mobile, c'est la vue principale). */
export default async function PageMessagerie() {
  const moi = await exigerProfil();
  return <VueMessagerie moi={moi} conversationId={null} />;
}
