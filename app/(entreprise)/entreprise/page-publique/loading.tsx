import { SqueletteFormulaire } from "@/components/squelettes";

/** Squelette affiché pendant la lecture des données. */
export default function Chargement() {
  return <SqueletteFormulaire entete={false} champs={5} />;
}
