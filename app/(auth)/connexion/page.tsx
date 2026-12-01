import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { FormulaireConnexion } from "@/components/auth/formulaire-connexion";
import { getUtilisateur } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { suiteSure } from "@/lib/validation/profil";

export const metadata: Metadata = { title: "Connexion" };

/**
 * Connexion / inscription : une seule porte d'entrée, le lien magique.
 * ?profil=junior|pro (depuis l'accueil) oriente l'inscription qui suit.
 */
export default async function PageConnexion({
  searchParams,
}: {
  searchParams: Promise<{ suite?: string; profil?: string; erreur?: string }>;
}) {
  const { suite, profil, erreur } = await searchParams;
  if (await getUtilisateur()) redirect(suiteSure(suite));

  const suiteFinale = suite
    ? suiteSure(suite)
    : profil === "pro" || profil === "junior"
      ? `/inscription?profil=${profil}`
      : "/fil";

  const titre =
    profil === "pro" ? "Ouvre des portes aux juniors" : profil === "junior" ? "Fais relire ton projet" : `Bienvenue sur ${APP_NAME}`;

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-medium">{titre}</h1>
      <p className="mt-2 text-sm text-texte-doux">
        Connecte-toi ou crée ton compte avec ton adresse e-mail. C&apos;est gratuit, et ça le restera pour les juniors.
      </p>
      {erreur && (
        <p role="alert" className="mt-4 rounded-lg bg-rose-clair px-3 py-2 text-sm text-rose-texte">
          Le lien de connexion est invalide ou a expiré. Demande-en un nouveau.
        </p>
      )}
      <div className="mt-6">
        <FormulaireConnexion suite={suiteFinale} />
      </div>
      <p className="mt-6 text-xs text-texte-doux">
        En continuant, tu confirmes avoir lu les{" "}
        <Link href="/regles" className="underline">
          règles
        </Link>{" "}
        et la{" "}
        <Link href="/confidentialite" className="underline">
          politique de confidentialité
        </Link>
        .
      </p>
    </Card>
  );
}
