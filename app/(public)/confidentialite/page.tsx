import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { APP_NAME, MENTION_JURISTE } from "@/lib/config";

export const metadata: Metadata = { title: "Confidentialité" };

// Une ligne par finalité (registre complet : docs/rgpd/registre.md).
const FINALITES = [
  { nom: "Compte", donnees: "E-mail, prénom, nom, pseudo, statut, école, ville", base: "Exécution du contrat (conditions d'utilisation)", duree: "Tant que le compte est actif ; supprimé 30 jours après une prévenance si inactif depuis 2 ans" },
  { nom: "Publication de projets", donnees: "Titre, texte, liens GitHub et démo, stack, déclarations", base: "Exécution du contrat", duree: "Jusqu'à suppression du projet ou du compte" },
  { nom: "Interactions", donnees: "Likes, commentaires, republications, posts enregistrés, abonnements ; nombre de vues du profil (compteur par jour, sans l'identité des visiteurs)", base: "Exécution du contrat", duree: "Jusqu'à suppression par l'auteur ou du compte" },
  { nom: "Recommandation et transmission", donnees: "Texte de recommandation, poste visé, consentement (destinataire, contenu, finalité, date)", base: "Consentement spécifique du junior", duree: "Le consentement et son retrait sont conservés tant que le compte existe (preuve)" },
  { nom: "Messagerie et présence en ligne", donnees: "Messages, réactions, participants, date de dernière lecture (« Vu »), archive, sourdine, blocages ; dernière présence en ligne", base: "Exécution du contrat ; présence en ligne désactivable (« Afficher mon statut en ligne »)", duree: "Messages supprimés avec le compte de leur auteur ; « écrit… » jamais enregistré" },
  { nom: "Visibilité recruteurs", donnees: "Profil, recherche, disponibilité, compétences", base: "Consentement (option « Visible et joignable par les recruteurs »)", duree: "Tant que l'option est active" },
  { nom: "École et preuves de signature", donnees: "Rattachement à l'école, PDF de preuve, entreprise, date de début", base: "Intérêt légitime de l'école (suivi du placement) ; annonce publique sur consentement", duree: "PDF supprimé 12 mois après la décision" },
  { nom: "E-mails", donnees: "Adresse e-mail, préférences ; alertes de l'équipe (chiffres, liens de modération)", base: "Exécution du contrat ; préférences réglables ; intérêt légitime pour la modération", duree: "Tâches d'envoi conservées 12 mois" },
  { nom: "Sauvegardes", donnees: "Copie chiffrée de la base", base: "Intérêt légitime (continuité du service)", duree: "8 semaines" },
];

const SOUS_TRAITANTS = [
  { nom: "Supabase", role: "Base de données, authentification, fichiers (région UE)" },
  { nom: "Vercel", role: "Hébergement de l'application" },
  { nom: "Google (Gmail)", role: "Envoi des e-mails" },
  { nom: "GitHub", role: "Avatars et images d'aperçu des dépôts, chargés directement par ton navigateur (aucun appel de notre serveur, aucun contenu de dépôt stocké) ; hébergement du code et sauvegardes chiffrées" },
];

/** Politique de confidentialité (RGPD). */
export default function PageConfidentialite() {
  const contact = process.env.CONTACT_EMAIL || "l'adresse de contact indiquée dans les mentions légales";
  return (
    <article className="mx-auto max-w-[860px] space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-medium">Confidentialité</h1>
        <p className="text-texte-doux">
          {APP_NAME} collecte le minimum : pas de date de naissance, d&apos;adresse, de nationalité ni de photo
          obligatoire. L&apos;avatar est celui de GitHub, ou tes initiales. La ville est la seule localisation.
        </p>
      </header>

      <Card className="overflow-x-auto p-5">
        <h2 className="mb-3 text-lg font-medium">Finalités, bases légales et durées</h2>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-texte-doux">
            <tr>
              <th scope="col" className="py-2 pr-3 font-medium">Finalité</th>
              <th scope="col" className="py-2 pr-3 font-medium">Données</th>
              <th scope="col" className="py-2 pr-3 font-medium">Base légale</th>
              <th scope="col" className="py-2 font-medium">Durée</th>
            </tr>
          </thead>
          <tbody>
            {FINALITES.map((f) => (
              <tr key={f.nom} className="border-t border-bordure align-top">
                <td className="py-2 pr-3 font-medium">{f.nom}</td>
                <td className="py-2 pr-3">{f.donnees}</td>
                <td className="py-2 pr-3">{f.base}</td>
                <td className="py-2">{f.duree}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-sm text-texte-doux">
          Autres durées appliquées automatiquement chaque nuit : notifications lues supprimées après 6 mois,
          signalements traités et tâches terminées après 12 mois.
        </p>
      </Card>

      <Card className="space-y-3 p-5 text-sm leading-relaxed">
        <h2 className="text-lg font-medium">Transmission à une entreprise</h2>
        <p>
          Rien n&apos;est envoyé automatiquement quand un pro clique sur « Recommander ». Tu reçois une demande qui
          indique exactement qui reçoit quoi et pourquoi. La fiche n&apos;est envoyée au pro qu&apos;après ton accord.
          Tu peux retirer ton accord à tout moment depuis « Mes demandes » ; le retrait est enregistré. Il n&apos;y a
          ni collecte massive ni export en masse de profils.
        </p>
      </Card>

      <Card className="space-y-3 p-5 text-sm leading-relaxed">
        <h2 className="text-lg font-medium">Tes droits</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Export de toutes tes données en JSON et suppression du compte : en libre-service dans les réglages.</li>
          <li>Accès, rectification, opposition, limitation, retrait d&apos;un consentement : dans les réglages ou en écrivant à {contact}.</li>
          <li>Réclamation possible auprès de la CNIL (cnil.fr).</li>
          <li>Aucune décision automatisée te concernant : il n&apos;y a aucune IA dans l&apos;app, et les recruteurs décident seuls, sans note ni tri automatisé.</li>
          <li>Statut en ligne, visibilité recruteurs et profil masqué : modifiables à tout moment dans les réglages.</li>
        </ul>
      </Card>

      <Card className="space-y-3 p-5 text-sm leading-relaxed">
        <h2 className="text-lg font-medium">Cookies</h2>
        <p>
          Seuls les cookies de session, indispensables à la connexion, sont utilisés. Aucun traceur publicitaire ni
          mesure d&apos;audience : c&apos;est pourquoi il n&apos;y a pas de bannière de cookies.
        </p>
      </Card>

      <Card className="space-y-3 p-5 text-sm leading-relaxed">
        <h2 className="text-lg font-medium">Sous-traitants</h2>
        <ul className="list-disc space-y-1 pl-5">
          {SOUS_TRAITANTS.map((s) => (
            <li key={s.nom}>
              <span className="font-medium">{s.nom}</span> : {s.role}.
            </li>
          ))}
        </ul>
        <p>Les sauvegardes sont chiffrées avant de quitter Supabase.</p>
      </Card>

      <p className="border-t border-bordure pt-4 text-sm italic text-texte-doux">{MENTION_JURISTE}</p>
    </article>
  );
}
