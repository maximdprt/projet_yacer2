import type { Metadata } from "next";
import { PageTexte } from "@/components/page-texte";

export const metadata: Metadata = { title: "Règles de la communauté" };

/** Règles de la communauté et modération (section 11 : DSA). */
export default function PageRegles() {
  return (
    <PageTexte
      titre="Règles de la communauté"
      intro="Sezam sert à montrer ses projets et à trouver une alternance, un stage ou un emploi. Pour que ça reste un endroit utile et bienveillant, quelques règles simples."
    >
      <section>
        <h2>Ce qu&apos;on attend de chacun</h2>
        <ul>
          <li>Publier ses propres projets, ou dire clairement d&apos;où vient le travail montré.</li>
          <li>Rester respectueux dans les commentaires et les messages, même en désaccord.</li>
          <li>Recommander quelqu&apos;un pour un travail qu&apos;on a vraiment vu.</li>
          <li>Pour les recruteurs : publier de vraies offres, répondre aux candidats, et ne jamais demander d&apos;argent.</li>
        </ul>
      </section>
      <section>
        <h2>Ce qui est interdit</h2>
        <ul>
          <li>Le harcèlement, les propos haineux ou discriminatoires, les menaces.</li>
          <li>Le spam, les fausses offres, les arnaques et l&apos;usurpation d&apos;identité.</li>
          <li>Les contenus illégaux, violents ou à caractère sexuel.</li>
          <li>La publication d&apos;informations personnelles d&apos;autrui, de clés d&apos;API ou de mots de passe.</li>
          <li>L&apos;achat ou l&apos;échange de recommandations.</li>
        </ul>
      </section>
      <section>
        <h2>Signaler</h2>
        <p>
          Un bouton « Signaler » se trouve sur chaque post, commentaire, profil, message et offre. Chaque signalement est relu par l&apos;équipe. Un contenu
          contraire à ces règles est retiré, et un compte qui les enfreint de façon répétée peut être suspendu.
        </p>
      </section>
      <section>
        <h2>Gratuit pour les candidats</h2>
        <p>
          Sezam est gratuit pour les candidats, toujours : aucun boost payant, et aucune prime versée aux personnes qui recommandent (article L5321-3 du Code du
          travail).
        </p>
      </section>
    </PageTexte>
  );
}
