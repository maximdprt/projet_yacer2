import type { Metadata } from "next";
import { PageTexte } from "@/components/page-texte";

export const metadata: Metadata = { title: "Confidentialité" };

/** Politique de confidentialité et sous-traitants (section 11 : RGPD). */
export default function PageConfidentialite() {
  return (
    <PageTexte titre="Confidentialité" intro="Ce que Sezam fait de tes données, en clair.">
      <section>
        <h2>Les données que nous gardons</h2>
        <ul>
          <li>Ton profil : nom, pseudo, accroche, école, commune (le centre de la commune, jamais ton adresse), secteurs, compétences, liens.</li>
          <li>Ce que tu publies : posts, médias, commentaires, recommandations, messages.</li>
          <li>Tes candidatures et, si tu le déposes, ton CV.</li>
          <li>La date de ton consentement aux règles et à cette politique.</li>
        </ul>
      </section>
      <section>
        <h2>Qui voit quoi</h2>
        <ul>
          <li>Ton CV n&apos;est transmis qu&apos;aux recruteurs des offres auxquelles tu as postulé.</li>
          <li>Tes messages ne sont lisibles que par les personnes de la conversation.</li>
          <li>Ton école voit des nombres (messages de recruteurs, candidatures), jamais leur contenu.</li>
          <li>« Visible des recruteurs » se désactive à tout moment dans les réglages.</li>
        </ul>
      </section>
      <section>
        <h2>Tes droits</h2>
        <p>
          Dans les réglages, tu peux exporter toutes tes données (fichier JSON) et supprimer ton compte : tout est effacé, médias compris. Pour toute question,
          écris à l&apos;équipe depuis le bouton Signaler ou par e-mail.
        </p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>Seulement les cookies de session nécessaires pour rester connecté. Aucun cookie publicitaire, aucune mesure d&apos;audience tierce.</p>
      </section>
      <section>
        <h2>Sous-traitants</h2>
        <ul>
          <li>Supabase : base de données, authentification, fichiers et temps réel, hébergés dans l&apos;Union européenne (Irlande).</li>
          <li>Vercel : hébergement de l&apos;application.</li>
          <li>GitHub : lecture publique des dépôts affichés sur les profils et les posts, depuis ton navigateur, sans compte.</li>
          <li>geo.api.gouv.fr : recherche des communes françaises (service public, sans clé).</li>
        </ul>
      </section>
      <section>
        <h2>Pas d&apos;IA</h2>
        <p>
          Aucune intelligence artificielle n&apos;est utilisée dans Sezam. Le classement des offres et des candidatures suit des règles fixes et publiques (page
          « Comment ça marche »).
        </p>
      </section>
    </PageTexte>
  );
}
