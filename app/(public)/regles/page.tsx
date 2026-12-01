import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { APP_NAME, MENTION_JURISTE } from "@/lib/config";

export const metadata: Metadata = { title: "Règles de la communauté" };

/** Règles de la communauté, modération et signalement (DSA). */
export default function PageRegles() {
  const contact = process.env.CONTACT_EMAIL;
  return (
    <article className="mx-auto max-w-[760px] space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-medium">Règles de la communauté</h1>
        <p className="text-texte-doux">
          {APP_NAME} existe pour qu&apos;un projet soit relu et qu&apos;une porte puisse s&apos;ouvrir. Ces règles
          s&apos;appliquent à tous les membres, juniors comme pros.
        </p>
      </header>

      <Bloc titre="1. Publier">
        <ul className="list-disc space-y-1 pl-5">
          <li>Un post est toujours un projet, avec un lien GitHub public.</li>
          <li>Tu publies ton propre travail, ou un travail collectif en précisant honnêtement ce que tu as fait toi-même.</li>
          <li>Utiliser l&apos;IA pour construire ton projet est permis et jamais pénalisé ; indique-le dans « Comment je l&apos;ai construit ». La plateforme elle-même n&apos;utilise aucune IA.</li>
          <li>Pas de code ou de fichier hébergé ici : uniquement des liens.</li>
          <li>Limite : 10 projets par jour.</li>
        </ul>
      </Bloc>

      <Bloc titre="2. Conseiller et échanger">
        <ul className="list-disc space-y-1 pl-5">
          <li>Les commentaires sont des conseils : précis, bienveillants, techniques.</li>
          <li>Interdits : insultes, harcèlement, propos discriminatoires, contenus illicites, spam, démarchage commercial.</li>
          <li>Une recommandation engage son auteur : elle ne porte que sur un projet réellement relu.</li>
          <li>Les questions sur l&apos;âge, la situation familiale, l&apos;origine, la santé, la religion ou toute autre donnée personnelle sans lien avec le poste sont interdites.</li>
          <li>Limites : 60 commentaires par heure, 50 messages par heure, 20 nouvelles conversations par jour.</li>
        </ul>
      </Bloc>

      <Bloc titre="3. Gratuité et équité">
        <ul className="list-disc space-y-1 pl-5">
          <li>Le service est gratuit pour les juniors, sans abonnement, sans frais et sans boost payant.</li>
          <li>La plateforme ne verse aucune somme aux pros, ni prime aux recommandeurs.</li>
          <li>Aucun algorithme ne choisit quels juniors montrer : les règles d&apos;ordre sont publiques.</li>
        </ul>
      </Bloc>

      <Bloc titre="4. Signaler">
        <p>
          Chaque post, commentaire, profil et message a un bouton « Signaler ». Chaque signalement part
          immédiatement en alerte par e-mail vers l&apos;équipe, qui l&apos;examine. Tu peux aussi bloquer une conversation à
          tout moment.
        </p>
        <p>
          L&apos;équipe vérifie chaque signalement de façon non automatisée et peut retirer un contenu, puis informer
          la personne concernée de la décision et de ses motifs.
          {contact ? ` Pour contester une décision : ${contact}.` : ""}
        </p>
      </Bloc>

      <Bloc titre="5. Sanctions">
        <ul className="list-disc space-y-1 pl-5">
          <li>Retrait du contenu concerné.</li>
          <li>Retrait du badge « Pro vérifié ».</li>
          <li>Suspension ou suppression du compte en cas de manquement grave ou répété.</li>
          <li>Signalement aux autorités pour un contenu manifestement illicite.</li>
        </ul>
      </Bloc>

      <p className="border-t border-bordure pt-4 text-sm italic text-texte-doux">{MENTION_JURISTE}</p>
    </article>
  );
}

function Bloc({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <Card className="space-y-3 p-5">
      <h2 className="text-lg font-medium">{titre}</h2>
      <div className="space-y-3 text-sm leading-relaxed">{children}</div>
    </Card>
  );
}
