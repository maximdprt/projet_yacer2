import type { Metadata } from "next";
import { exigerMoi } from "@/lib/auth";
import { getSecteurs } from "@/lib/donnees";
import { FormulairePost } from "@/components/post/formulaire-post";

export const metadata: Metadata = { title: "Nouveau post" };

export default async function PageCreer() {
  const [moi, secteurs] = await Promise.all([exigerMoi(), getSecteurs()]);
  return <FormulairePost moi={moi} secteurs={secteurs} />;
}
