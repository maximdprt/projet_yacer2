import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { APP_NAME, MENTION_JURISTE } from "@/lib/config";

export const metadata: Metadata = { title: "Mentions légales" };

/** Mentions légales (éditeur à compléter avant tout lancement commercial). */
export default function PageMentionsLegales() {
  const contact = process.env.CONTACT_EMAIL || "à compléter";
  return (
    <article className="mx-auto max-w-[760px] space-y-6">
      <h1 className="text-2xl font-medium">Mentions légales</h1>

      <Card className="space-y-3 p-5 text-sm leading-relaxed">
        <h2 className="text-lg font-medium">Éditeur</h2>
        <p>
          {APP_NAME} est un projet étudiant non commercial, développé par une équipe de trois étudiants (direction,
          finances, technique). Raison sociale, adresse et directeur de la publication : à compléter.
        </p>
        <p>Contact : {contact}</p>
      </Card>

      <Card className="space-y-3 p-5 text-sm leading-relaxed">
        <h2 className="text-lg font-medium">Hébergement</h2>
        <p>Application : Vercel Inc., États-Unis — vercel.com (adresse postale à reprendre des conditions de Vercel).</p>
        <p>Données : Supabase, projet hébergé dans l&apos;Union européenne — supabase.com.</p>
      </Card>

      <Card className="space-y-3 p-5 text-sm leading-relaxed">
        <h2 className="text-lg font-medium">Propriété des contenus</h2>
        <p>
          Les membres restent propriétaires de leurs projets. {APP_NAME} n&apos;héberge aucun code : seuls des liens
          vers des dépôts publics et l&apos;image d&apos;aperçu générée par GitHub sont affichés.
        </p>
      </Card>

      <p className="border-t border-bordure pt-4 text-sm italic text-texte-doux">{MENTION_JURISTE}</p>
    </article>
  );
}
