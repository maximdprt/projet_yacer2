import type { Metadata } from "next";
import Link from "next/link";
import { FormulaireConnexion } from "@/components/auth/formulaire-connexion";
import { PROMESSE } from "@/lib/config";

export const metadata: Metadata = { title: "Connexion" };

export default async function PageConnexion({ searchParams }: { searchParams: Promise<{ suite?: string }> }) {
  const { suite } = await searchParams;
  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-5 pb-10 pt-6 md:grid-cols-2 md:items-center md:pt-16">
      <section>
        <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] text-noir md:text-[48px]">{PROMESSE}</h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-gris-600">
          Le réseau social des étudiants tech : publie tes projets en vidéo, récolte des recommandations, et postule aux
          alternances près de chez toi.
        </p>
        <ul className="mt-6 hidden space-y-2 text-[14px] text-gris-600 md:block">
          <li>· Gratuit pour les candidats, toujours</li>
          <li>· Aucune IA : des règles de classement publiques</li>
          <li>· C&apos;est le recruteur qui décide, pas un algorithme</li>
        </ul>
      </section>
      <section className="w-full max-w-sm md:justify-self-end">
        <FormulaireConnexion suite={suite} />
        <p className="mt-6 text-center text-[14px] text-gris-600">
          Pas encore de compte ?{" "}
          <Link href="/inscription" className="font-semibold text-noir underline underline-offset-4">
            Créer un compte
          </Link>
        </p>
      </section>
    </div>
  );
}
