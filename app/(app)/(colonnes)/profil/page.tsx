import { redirect } from "next/navigation";
import { exigerMoi } from "@/lib/auth";

/** « Profil » (onglet en bas à droite) : mon profil public. */
export default async function MonProfil() {
  const moi = await exigerMoi();
  redirect(`/in/${moi.pseudo}`);
}
