import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { APP_NAME, MENTION_JURISTE } from "@/lib/config";

export const metadata: Metadata = { title: "Comment ça marche" };

/**
 * Information préalable sur les méthodes (non-discrimination, règle 13) :
 * ce que voient les recruteurs, comment chaque liste est ordonnée.
 * Les règles de la page Talents sont reprises MOT POUR MOT de la section 8 du
 * cadrage et de la fonction SQL talents() (supabase/migrations/..._etape09_talents.sql).
 * Les règles du fil et des suggestions viennent de ..._etape08_fil.sql.
 */
export default function PageCommentCaMarche() {
  return (
    <article className="mx-auto max-w-[760px] space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-medium">Comment ça marche</h1>
        <p className="text-texte-doux">
          {APP_NAME} est un réseau social réservé à la tech : les juniors publient leurs projets, des pros en poste les
          relisent, et un pro convaincu peut ouvrir une porte. Cette page explique, avant toute utilisation, ce que
          voient les recruteurs et comment chaque liste est ordonnée. Aucune méthode cachée.
        </p>
      </header>

      <Section titre="Aucune intelligence artificielle dans l'app">
        <p>
          {APP_NAME} n&apos;utilise <strong className="font-medium">aucune IA</strong> : pas de résumé automatique, pas de
          suggestion par IA, pas de note, pas de tri ni de sélection de juniors par un système automatisé. Toutes les
          listes suivent des règles fixes, publiées sur cette page, et c&apos;est toujours une personne qui décide.
        </p>
        <p>
          Le badge « Construit avec l&apos;IA » ou « Sans IA » d&apos;un projet est une simple déclaration du junior. Il est
          neutre : il ne change ni l&apos;ordre d&apos;affichage ni la visibilité du projet.
        </p>
      </Section>

      <Section titre="Le parcours en 5 étapes">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Le junior publie un projet, toujours avec le lien vers son dépôt GitHub.</li>
          <li>Un pro en poste relit le projet et laisse un conseil en commentaire.</li>
          <li>Un pro vérifié qui a commenté ce projet peut recommander le junior ou lui proposer un échange.</li>
          <li>Le junior est prévenu, décide, et la porte ne s&apos;ouvre que s&apos;il accepte.</li>
          <li>Le pro et le junior discutent dans la messagerie.</li>
        </ol>
        <p className="text-sm text-texte-doux">
          Les liens GitHub sont seulement affichés : la plateforme ne lit pas le contenu des dépôts et n&apos;en stocke rien.
        </p>
      </Section>

      <Section titre="Ce que voient les recruteurs">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Le profil public d&apos;un junior (<code className="font-mono text-sm">/in/pseudo</code>) sert de portfolio : nom,
            titre, projets et recommandations qu&apos;il a choisi d&apos;afficher.
          </li>
          <li>Le lien du CV n&apos;est visible que par les membres connectés.</li>
          <li>
            La page Talents ne montre que les juniors qui ont activé « Visible et joignable par les recruteurs ». Ce choix
            est désactivable à tout moment dans les réglages.
          </li>
          <li>L&apos;option « Profil masqué » retire le profil du fil, de la recherche et de la page Talents.</li>
          <li>
            Aucune donnée n&apos;est transmise à une entreprise sans l&apos;accord explicite du junior, donné pour un
            destinataire nommé, un contenu et une finalité précis. L&apos;accord peut être retiré à tout moment.
          </li>
          <li>
            Les filtres sont uniquement professionnels : domaine, contrat, ville, disponibilité, stack. Jamais d&apos;âge,
            de genre, d&apos;origine, de photo ni de critère personnel.
          </li>
        </ul>
      </Section>

      <Section titre="Ordre d'affichage des talents (règles fixes)" id="talents">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <strong className="font-medium">Qui apparaît</strong> : les membres en recherche d&apos;alternance, avec « Visible
            et joignable par les recruteurs » activé et sans profil masqué, qui correspondent à{" "}
            <strong className="font-medium">tous</strong> les filtres (domaine, contrat, ville, disponibilité, stack).
          </li>
          <li>
            <strong className="font-medium">« Plus récents »</strong> (par défaut) : dernière activité décroissante, puis la
            date d&apos;inscription.
          </li>
          <li>
            <strong className="font-medium">« Plus recommandés »</strong> : le nombre de recommandations{" "}
            <strong className="font-medium">affichées</strong> venant de pros vérifiés (décroissant), puis la dernière
            activité, puis la date d&apos;inscription.
          </li>
          <li>Chaque carte affiche les éléments du tri. En cas d&apos;égalité parfaite, l&apos;ordre est départagé par l&apos;identifiant technique, pour rester stable.</li>
        </ol>
        <p className="text-sm text-texte-doux">
          Accès : membres en poste ayant activé « Je recrute ». Une recommandation que le junior n&apos;a pas affichée sur
          son profil ne compte jamais. La règle existe en SQL et en TypeScript, et des tests vérifient que les deux
          donnent le même ordre.
        </p>
      </Section>

      <Section titre="Le fil d'accueil" id="fil">
        <p>Le fil montre les posts et les republications :</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>des membres que tu suis ;</li>
          <li>des membres qui partagent un de tes domaines ;</li>
          <li>des membres de ton école ;</li>
          <li>et tes propres posts.</li>
        </ul>
        <p>
          Ordre : <strong className="font-medium">du plus récent au plus ancien</strong> (date de publication ou de
          republication). Aucun algorithme ne choisit quels juniors montrer. Pas de défilement infini : un bouton « Voir
          plus » charge la suite.
        </p>
      </Section>

      <Section titre="« Juniors recommandés cette semaine »" id="juniors-recommandes">
        <p>
          Les juniors qui ont une recommandation <strong className="font-medium">affichée</strong> sur leur profil depuis
          moins de 7 jours, de la plus récente à la plus ancienne, 5 au maximum. Rien d&apos;autre n&apos;entre en compte.
        </p>
      </Section>

      <Section titre="Les suggestions du Réseau" id="suggestions">
        <p>Les suggestions (« Ajouter à votre fil », page Réseau) suivent trois règles simples :</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>même école ;</li>
          <li>a commenté les mêmes projets que toi ;</li>
          <li>partage un de tes domaines.</li>
        </ol>
        <p>
          Ordre fixe : le nombre de règles remplies (décroissant), puis l&apos;inscription la plus récente. Les membres que tu
          suis déjà et les profils masqués n&apos;apparaissent pas.
        </p>
      </Section>

      <Section titre="La messagerie" id="messagerie">
        <ul className="list-disc space-y-1 pl-5">
          <li>Un membre en poste peut écrire à un junior qui a activé « Visible et joignable par les recruteurs ».</li>
          <li>Un junior peut écrire à un pro qui a interagi avec lui (commentaire, porte, abonnement réciproque).</li>
          <li>Deux membres qui se suivent mutuellement peuvent s&apos;écrire.</li>
          <li>Tout le monde peut répondre dans une conversation déjà ouverte. Chaque conversation a Bloquer et Signaler.</li>
          <li>
            Le statut « en ligne » et l&apos;indication « Vu » sont visibles par tes interlocuteurs. « Afficher mon statut en
            ligne » est activé par défaut et désactivable à tout moment dans les réglages.
          </li>
        </ul>
      </Section>

      <Section titre="Gratuité et neutralité">
        <ul className="list-disc space-y-1 pl-5">
          <li>Gratuit pour les juniors, toujours : pas de frais, pas d&apos;abonnement, aucun boost payant.</li>
          <li>Les pros ne sont jamais payés par la plateforme pour relire ou recommander.</li>
          <li>Aucune promesse sur les aides à l&apos;embauche.</li>
        </ul>
        <p className="text-sm">
          Voir aussi les <Link href="/regles" className="text-violet-texte underline">règles de la communauté</Link> et la{" "}
          <Link href="/confidentialite" className="text-violet-texte underline">politique de confidentialité</Link>.
        </p>
      </Section>

      <p className="text-sm italic text-texte-doux">{MENTION_JURISTE}</p>
    </article>
  );
}

function Section({ titre, id, children }: { titre: string; id?: string; children: React.ReactNode }) {
  return (
    <Card className="scroll-mt-20 space-y-3 p-6" id={id}>
      <h2 className="text-lg font-medium">{titre}</h2>
      <div className="space-y-3 text-[15px] leading-relaxed">{children}</div>
    </Card>
  );
}
