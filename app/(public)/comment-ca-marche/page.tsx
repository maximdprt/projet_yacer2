import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { APP_NAME, MENTION_JURISTE, MENTION_RESUME_IA } from "@/lib/config";

export const metadata: Metadata = { title: "Comment ça marche" };

/**
 * Information préalable sur les méthodes (L1221-8 du Code du travail) :
 * ce que voient les recruteurs, comment les listes sont ordonnées, ce que fait l'IA.
 * Les règles de la page Talents sont reprises MOT POUR MOT de la fonction SQL
 * talents() (supabase/migrations/20261201000900_etape09_talents.sql).
 */
export default function PageCommentCaMarche() {
  return (
    <article className="mx-auto max-w-[760px] space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-medium">Comment ça marche</h1>
        <p className="text-texte-doux">
          {APP_NAME} est un réseau réservé à la tech : les juniors publient leurs projets, des pros en poste les
          relisent, et un pro convaincu peut ouvrir une porte. Cette page explique, avant toute utilisation, ce que
          voient les recruteurs et comment chaque liste est ordonnée. Aucune méthode cachée.
        </p>
      </header>

      <Section titre="Le parcours en 5 étapes">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Le junior publie un projet, toujours avec son lien GitHub.</li>
          <li>Si le junior l&apos;accepte, une IA rédige un résumé descriptif du dépôt.</li>
          <li>Un pro en poste relit le projet et laisse un conseil en commentaire.</li>
          <li>Un pro vérifié qui a commenté ce projet peut recommander le junior ou lui proposer un échange.</li>
          <li>Le junior est prévenu, décide, et la porte s&apos;ouvre seulement s&apos;il accepte.</li>
        </ol>
      </Section>

      <Section titre="Ce que voient les recruteurs">
        <ul className="list-disc space-y-1 pl-5">
          <li>Le profil public d&apos;un junior sert de portfolio : prénom, nom, titre, ville, école, compétences, projets, expériences tech et recommandations qu&apos;il a choisi d&apos;afficher.</li>
          <li>Le lien du CV n&apos;est visible que par les membres connectés.</li>
          <li>La page Talents ne montre que les juniors qui ont activé « Visible et joignable par les recruteurs ». Ce choix est réversible à tout moment dans les réglages.</li>
          <li>L&apos;option « Profil masqué » retire le profil du fil, de la recherche et de la page Talents.</li>
          <li>Aucune donnée n&apos;est transmise à une entreprise sans l&apos;accord explicite du junior, donné pour un destinataire nommé, un contenu et une finalité précis. L&apos;accord peut être retiré à tout moment.</li>
          <li>Les filtres sont uniquement professionnels : domaine, type de contrat, ville, disponibilité, technologie. Jamais d&apos;âge, de genre, d&apos;origine, de photo ni de critère personnel.</li>
        </ul>
      </Section>

      <Section titre="Comment la page Talents est ordonnée" id="talents">
        <p>
          Règles fixes, écrites dans le code (en SQL et en TypeScript), identiques pour tout le monde. Aucune IA,
          aucune note. Le recruteur décide seul.
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <strong className="font-medium">Qui apparaît</strong> : statut « en_recherche », « Visible et joignable
            par les recruteurs » activé, profil non masqué, et TOUS les filtres respectés.
          </li>
          <li>
            <strong className="font-medium">« Plus récents »</strong> (défaut) : dernière activité décroissante, puis
            date d&apos;inscription décroissante.
          </li>
          <li>
            <strong className="font-medium">« Plus recommandés »</strong> : nombre de recommandations AFFICHÉES
            venant de pros vérifiés (décroissant), puis dernière activité, puis date d&apos;inscription.
          </li>
        </ol>
        <p>Départage final (stabilité) : identifiant croissant.</p>
        <p>
          Accès : membres en poste ayant activé « Je recrute ». Chaque carte affiche les éléments utilisés par le tri
          (dernière activité, date d&apos;inscription, nombre de recommandations affichées).
        </p>
        <p>
          Une recommandation que le junior n&apos;a pas choisi d&apos;afficher ne compte jamais. Il n&apos;existe
          aucun boost payant : rien ne permet d&apos;acheter une meilleure place.
        </p>
      </Section>

      <Section titre="Le fil d'actualité">
        <p>
          Le fil contient les projets des membres que tu suis, de tes domaines et de ton école, ainsi que les tiens,
          <strong className="font-medium"> du plus récent au plus ancien</strong>. Aucun algorithme ne choisit quels
          juniors montrer.
        </p>
        <p>
          <strong className="font-medium">« Juniors recommandés cette semaine »</strong> (colonne de droite) : règle
          fixe — les juniors ayant une recommandation AFFICHÉE dans les 7 derniers jours, de la plus récente à la plus
          ancienne, 5 au maximum.
        </p>
        <p>
          <strong className="font-medium">« Pros à suivre »</strong> : les pros vérifiés que tu ne suis pas encore, du
          plus récemment inscrit au plus ancien, 5 au maximum.
        </p>
      </Section>

      <Section titre="Ce que fait l'IA, et ce qu'elle ne fait pas" id="ia">
        <p>L&apos;IA a un seul usage : rédiger un résumé descriptif du dépôt GitHub public d&apos;un projet.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg bg-vert-clair p-3 text-vert-texte">
            <p className="font-medium">Elle fait</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              <li>dire en une phrase ce que fait le projet ;</li>
              <li>lister les technologies utilisées ;</li>
              <li>rapprocher ce que l&apos;étudiant dit avoir fait de ce que montre le dépôt ;</li>
              <li>proposer 2 questions techniques ouvertes à poser au junior.</li>
            </ul>
          </div>
          <div className="rounded-lg bg-rose-clair p-3 text-rose-texte">
            <p className="font-medium">Elle ne fait jamais</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              <li>noter, classer ou comparer des personnes ;</li>
              <li>donner un avis sur le niveau ou l&apos;employabilité ;</li>
              <li>trier, filtrer ou choisir des juniors ;</li>
              <li>juger l&apos;usage de l&apos;IA par le junior ;</li>
              <li>déclencher une action ou recevoir une donnée personnelle.</li>
            </ul>
          </div>
        </div>
        <ul className="list-disc space-y-1 pl-5">
          <li>Le junior choisit : la case est cochée par défaut, et le résumé peut être supprimé à tout moment.</li>
          <li>L&apos;IA reçoit uniquement le contenu du dépôt public et la déclaration « Ce que j&apos;ai fait moi-même » — jamais le nom, l&apos;e-mail ou le profil.</li>
          <li>Chaque résumé porte la mention « {MENTION_RESUME_IA} ».</li>
          <li>Le badge « Construit avec l&apos;IA » est neutre : utiliser l&apos;IA n&apos;est ni pénalisé ni interdit.</li>
          <li>Le contenu du dépôt est traité comme une donnée, jamais comme une instruction.</li>
          <li>Fournisseur : Mistral AI, utilisation des données pour l&apos;entraînement désactivée.</li>
        </ul>
      </Section>

      <Section titre="Gratuité">
        <p>
          Le service est gratuit pour les juniors, sans abonnement ni frais, même indirects. La plateforme ne verse
          jamais d&apos;argent aux pros. Aucune promesse n&apos;est faite sur les aides à l&apos;embauche.
        </p>
      </Section>

      <p className="text-sm text-texte-doux">
        Pour aller plus loin : <Link href="/regles" className="text-violet-texte underline">règles</Link>,{" "}
        <Link href="/confidentialite" className="text-violet-texte underline">confidentialité</Link>.
      </p>
      <p className="border-t border-bordure pt-4 text-sm italic text-texte-doux">{MENTION_JURISTE}</p>
    </article>
  );
}

function Section({ titre, id, children }: { titre: string; id?: string; children: React.ReactNode }) {
  return (
    <Card className="space-y-3 p-5" id={id}>
      <h2 className="text-lg font-medium">{titre}</h2>
      <div className="space-y-3 text-sm leading-relaxed">{children}</div>
    </Card>
  );
}
