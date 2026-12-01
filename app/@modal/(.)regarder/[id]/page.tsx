import { VueRegarderServeur } from "@/components/regarder/vue-regarder-serveur";

/**
 * Vue plein écran ouverte depuis l'app (route interceptée) : elle s'affiche par-dessus
 * la page, qui reste montée dessous. Fermer = retour, au même endroit du fil.
 */
export default async function FenetreRegarder({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, parametres] = await Promise.all([params, searchParams]);
  return <VueRegarderServeur id={id} parametres={parametres} fenetre />;
}
