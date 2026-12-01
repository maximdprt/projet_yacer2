import type { Metadata } from "next";
import { VueRegarderServeur } from "@/components/regarder/vue-regarder-serveur";

export const metadata: Metadata = { title: "Regarder" };

/** Vue plein écran ouverte par un lien direct (partage, rechargement de la page). */
export default async function PageRegarder({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, parametres] = await Promise.all([params, searchParams]);
  return <VueRegarderServeur id={id} parametres={parametres} fenetre={false} />;
}
