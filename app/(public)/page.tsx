import Link from "next/link";
import { redirect } from "next/navigation";
import { DoorOpen, Eye, GitBranch, MessageSquareText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { styleBouton } from "@/components/ui/button";
import { CartePost } from "@/components/post/carte-post";
import { getMonProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { SELECT_PROJET, completerProjets } from "@/lib/requetes";
import { APP_NAME, PROMESSE } from "@/lib/config";

/**
 * Accueil public, façon page d'accueil de LinkedIn : grande promesse à gauche avec
 * les deux portes d'entrée en pilules, encadré « Comment ça marche » à droite,
 * 3 projets récents (du plus récent au plus ancien, sans sélection algorithmique)
 * et les liens légaux.
 */
export default async function Accueil() {
  const moi = await getMonProfil();
  if (moi) redirect("/fil");

  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("projets")
    .select(SELECT_PROJET)
    .order("created_at", { ascending: false })
    .limit(3);
  const projets = await completerProjets(supabase, data, null);

  return (
    <div className="space-y-10">
      {/* Promesse */}
      <section className="grid items-center gap-8 px-4 py-6 sm:px-0 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="font-mono text-sm font-medium text-violet-texte">Le réseau social des juniors tech</p>
          <h1 className="mt-2 text-4xl font-medium leading-tight text-violet-texte sm:text-[56px] sm:leading-[1.1]">{PROMESSE}</h1>
          <p className="mt-4 max-w-xl text-texte-doux">
            Tu publies ton projet avec son lien GitHub. Des développeurs en poste le relisent et te conseillent. Si ton
            travail les convainc, ils te recommandent dans leur entreprise ou te proposent un échange.
          </p>
          <div className="mt-6 flex max-w-sm flex-col gap-3">
            <Link href="/connexion?profil=junior" className={styleBouton({ taille: "lg" })}>
              Je cherche une alternance
            </Link>
            <Link href="/connexion?profil=pro" className={styleBouton({ variante: "secondaire", taille: "lg" })}>
              Je suis en poste
            </Link>
            <p className="text-center text-sm text-texte-doux">
              Déjà membre ?{" "}
              <Link href="/connexion" className="font-medium text-violet-texte underline">
                S&apos;identifier
              </Link>
            </p>
          </div>
          <p className="mt-3 text-xs text-texte-doux">Gratuit pour les juniors, sans abonnement ni option payante.</p>
        </div>

        <Card className="p-5">
          <h2 className="text-base font-medium">Comment ça marche</h2>
          <ol className="mt-4 space-y-4 text-sm">
            <Etape icone={<GitBranch className="h-5 w-5" aria-hidden />} couleur="bg-violet-clair text-violet-texte" titre="Tu publies un projet">
              Toujours avec le lien GitHub. On n&apos;héberge pas ton code.
            </Etape>
            <Etape icone={<MessageSquareText className="h-5 w-5" aria-hidden />} couleur="bg-ambre-clair text-ambre-texte" titre="Un pro le relit">
              Il commente, pose des questions, te conseille.
            </Etape>
            <Etape icone={<DoorOpen className="h-5 w-5" aria-hidden />} couleur="bg-corail-clair text-corail-texte" titre="Une porte s'ouvre">
              Une recommandation rattachée au projet relu, ou un échange.
            </Etape>
            <Etape icone={<Eye className="h-5 w-5" aria-hidden />} couleur="bg-vert-clair text-vert-texte" titre="Tu décides">
              Rien n&apos;est transmis sans ton accord explicite.
            </Etape>
          </ol>
          <Link href="/comment-ca-marche" className="mt-4 inline-block text-sm text-violet-texte underline">
            Ce que voient les recruteurs, et comment les listes sont ordonnées
          </Link>
        </Card>
      </section>

      {/* Projets récents */}
      <section aria-labelledby="titre-recents" className="mx-auto max-w-[560px] space-y-4">
        <h2 id="titre-recents" className="text-lg font-medium">
          Projets récents sur {APP_NAME}
        </h2>
        {projets.length === 0 ? (
          <Card className="p-5 text-sm text-texte-doux">Aucun projet publié pour l&apos;instant. Sois le premier !</Card>
        ) : (
          projets.map((projet) => <CartePost key={projet.id} projet={projet} moi={null} />)
        )}
      </section>

      {/* Liens légaux */}
      <nav aria-label="Informations légales" className="flex flex-wrap justify-center gap-4 text-sm text-texte-doux">
        <Link href="/comment-ca-marche" className="hover:underline">Comment ça marche</Link>
        <Link href="/regles" className="hover:underline">Règles</Link>
        <Link href="/confidentialite" className="hover:underline">Confidentialité</Link>
        <Link href="/mentions-legales" className="hover:underline">Mentions légales</Link>
      </nav>
    </div>
  );
}

function Etape({
  icone,
  couleur,
  titre,
  children,
}: {
  icone: React.ReactNode;
  couleur: string;
  titre: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${couleur}`}>{icone}</span>
      <span>
        <span className="block font-medium">{titre}</span>
        <span className="text-texte-doux">{children}</span>
      </span>
    </li>
  );
}
