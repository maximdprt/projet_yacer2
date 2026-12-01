import { redirect } from "next/navigation";

import { CONNEXION_ACTIVE } from "@/lib/demo";

// « / » : le proxy envoie les membres connectés (et, en démo, tout le monde) sur l'Accueil.
export default function Racine() {
  redirect(CONNEXION_ACTIVE ? "/connexion" : "/accueil");
}
