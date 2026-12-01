"use client";
import { toast } from "sonner";

/** Partage natif du téléphone, ou copie du lien dans le presse-papiers. */
export async function partagerLien(chemin: string, titre: string) {
  const url = new URL(chemin, window.location.origin).toString();
  if (navigator.share) {
    try {
      await navigator.share({ url, title: titre });
      return;
    } catch {
      // partage annulé : on ne fait rien
      return;
    }
  }
  await navigator.clipboard.writeText(url);
  toast.success("Lien copié");
}
