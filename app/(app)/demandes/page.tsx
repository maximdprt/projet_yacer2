import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, DoorOpen } from "lucide-react";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { SELECT_AUTEUR } from "@/lib/requetes";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/avatar";
import { BadgesMembre } from "@/components/badges-membre";
import { BoutonRetirerAccord, ChoixAffichage, ChoixEchange, ChoixTransmission } from "@/components/portes/actions-demande";
import { dateCourte, dateRelative, nomComplet } from "@/lib/utils";
import type { AuteurResume, Consentement, Porte } from "@/lib/types";

export const metadata: Metadata = { title: "Mes demandes" };

type PorteDetaillee = Porte & {
  projet: { id: string; titre: string } | null;
  pro?: AuteurResume | null;
  junior?: AuteurResume | null;
};

const LIBELLE_STATUT = { en_attente: "En attente", acceptee: "Acceptée", refusee: "Refusée" } as const;

/**
 * Demandes : les portes reçues (recommandations, échanges) avec les deux choix séparés
 * du junior (afficher / accepter la transmission), l'historique des transmissions et,
 * pour un pro, les portes qu'il a ouvertes.
 */
export default async function PageDemandes() {
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();

  const [recuesRes, ouvertesRes, consentementsRes] = await Promise.all([
    supabase
      .from("portes")
      .select(`*, projet:projets(id, titre), pro:profils!portes_pro_id_fkey(${SELECT_AUTEUR})`)
      .eq("junior_id", moi.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("portes")
      .select(`*, projet:projets(id, titre), junior:profils!portes_junior_id_fkey(${SELECT_AUTEUR})`)
      .eq("pro_id", moi.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("consentements")
      .select("*")
      .eq("profil_id", moi.id)
      .eq("type", "transmission")
      .order("created_at", { ascending: false }),
  ]);

  const recues = (recuesRes.data ?? []) as unknown as PorteDetaillee[];
  const ouvertes = (ouvertesRes.data ?? []) as unknown as PorteDetaillee[];
  const consentements = (consentementsRes.data ?? []) as Consentement[];

  // Dernier état du consentement par porte (le plus récent fait foi).
  const dernierConsentement = new Map<string, Consentement>();
  for (const c of consentements) {
    if (c.porte_id && !dernierConsentement.has(c.porte_id)) dernierConsentement.set(c.porte_id, c);
  }

  // Texte exact du consentement, rédigé par la base, pour chaque demande de transmission.
  const textes = new Map<string, string>();
  await Promise.all(
    recues
      .filter((p) => p.type === "recommandation" && p.transmission_demandee)
      .map(async (p) => {
        const { data } = await supabase.rpc("texte_consentement", { p_porte: p.id }).maybeSingle();
        const ligne = data as { contenu: string } | null;
        if (ligne?.contenu) textes.set(p.id, ligne.contenu);
      }),
  );

  const recommandations = recues.filter((p) => p.type === "recommandation");
  // Aucune porte encore acceptée : la prochaine acceptation déclenche des confettis discrets.
  const premiere = !recues.some((p) => p.statut === "acceptee");
  const echanges = recues.filter((p) => p.type === "echange");

  return (
    <div className="mx-auto max-w-[760px] space-y-6 px-4 sm:px-0">
      <div>
        <h1 className="text-xl font-medium">Mes demandes</h1>
        <p className="text-sm text-texte-doux">
          Rien n&apos;est transmis sans ton accord. Tu choisis séparément d&apos;afficher une recommandation et d&apos;accepter une transmission.
        </p>
      </div>

      {/* Recommandations reçues */}
      <section aria-labelledby="titre-recos" className="space-y-3">
        <h2 id="titre-recos" className="flex items-center gap-2 text-base font-medium">
          <DoorOpen className="h-4 w-4 text-corail" aria-hidden />
          Recommandations reçues ({recommandations.length})
        </h2>
        {recommandations.length === 0 && (
          <Card className="p-4 text-sm text-texte-doux">Aucune recommandation pour l&apos;instant. Publie un projet et demande des conseils.</Card>
        )}
        {recommandations.map((p) => {
          const consentement = dernierConsentement.get(p.id);
          return (
            <Card key={p.id} className="space-y-3 p-4">
              <EnTetePorte membre={p.pro ?? null} porte={p} />
              <p className="whitespace-pre-wrap break-words rounded-lg bg-corail-clair px-3 py-2 text-sm text-corail-texte">{p.message}</p>
              {p.poste_vise && <p className="text-xs text-texte-doux">Poste visé : {p.poste_vise}</p>}
              <div>
                <h3 className="mb-1 text-sm font-medium">1. Afficher sur mon profil</h3>
                <ChoixAffichage porteId={p.id} affichee={p.affichee} statut={p.statut} premiere={premiere} />
              </div>
              {p.transmission_demandee && (
                <div>
                  <h3 className="mb-1 text-sm font-medium">2. Transmission à l&apos;entreprise du pro</h3>
                  <ChoixTransmission
                    porteId={p.id}
                    texteConsentement={textes.get(p.id) ?? null}
                    accordEnCours={consentement?.accorde === true}
                  />
                </div>
              )}
            </Card>
          );
        })}
      </section>

      {/* Échanges proposés */}
      <section aria-labelledby="titre-echanges" className="space-y-3">
        <h2 id="titre-echanges" className="flex items-center gap-2 text-base font-medium">
          <CalendarClock className="h-4 w-4 text-vert" aria-hidden />
          Échanges proposés ({echanges.length})
        </h2>
        {echanges.length === 0 && <Card className="p-4 text-sm text-texte-doux">Aucune proposition d&apos;échange.</Card>}
        {echanges.map((p) => (
          <Card key={p.id} className="space-y-3 p-4">
            <EnTetePorte membre={p.pro ?? null} porte={p} />
            <p className="whitespace-pre-wrap break-words rounded-lg bg-vert-clair px-3 py-2 text-sm text-vert-texte">{p.message}</p>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {p.lien_rdv && (
                <a href={p.lien_rdv} target="_blank" rel="noopener noreferrer" className="font-medium text-vert-texte underline">
                  Choisir un créneau
                </a>
              )}
              <Link href="/messagerie" className="text-texte-doux underline">
                Répondre dans la messagerie
              </Link>
            </div>
            <ChoixEchange porteId={p.id} statut={p.statut} premiere={premiere} />
          </Card>
        ))}
      </section>

      {/* Historique des transmissions */}
      <section aria-labelledby="titre-historique" className="space-y-3">
        <h2 id="titre-historique" className="text-base font-medium">
          Historique des transmissions
        </h2>
        {consentements.length === 0 ? (
          <Card className="p-4 text-sm text-texte-doux">Aucune transmission accordée ou retirée.</Card>
        ) : (
          <Card className="divide-y divide-bordure">
            {consentements.map((c) => {
              const actif = c.porte_id ? dernierConsentement.get(c.porte_id)?.id === c.id && c.accorde : false;
              return (
                <div key={c.id} className="space-y-1 p-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge couleur={c.accorde ? "vert" : "gris"}>{c.accorde ? "Accord" : "Retrait"}</Badge>
                    <span className="text-xs text-texte-doux">le {dateCourte(c.created_at)}</span>
                  </div>
                  <p>{c.contenu}</p>
                  {c.destinataire && <p className="text-xs text-texte-doux">Destinataire : {c.destinataire}</p>}
                  {c.finalite && <p className="text-xs text-texte-doux">Finalité : {c.finalite}</p>}
                  {actif && c.porte_id && <BoutonRetirerAccord porteId={c.porte_id} />}
                </div>
              );
            })}
          </Card>
        )}
      </section>

      {/* Portes ouvertes par moi (pro) */}
      {(moi.pro_verifie || ouvertes.length > 0) && (
        <section aria-labelledby="titre-ouvertes" className="space-y-3">
          <h2 id="titre-ouvertes" className="text-base font-medium">
            Portes que j&apos;ai ouvertes ({ouvertes.length})
          </h2>
          {ouvertes.length === 0 && <Card className="p-4 text-sm text-texte-doux">Tu n&apos;as encore ouvert aucune porte.</Card>}
          {ouvertes.map((p) => (
            <Card key={p.id} className="space-y-2 p-4">
              <EnTetePorte membre={p.junior ?? null} porte={p} />
              <p className="whitespace-pre-wrap break-words text-sm text-texte-doux">{p.message}</p>
              {p.type === "recommandation" && p.transmission_demandee && (
                <p className="text-xs text-texte-doux">
                  Transmission demandée : tu recevras la fiche récapitulative par e-mail seulement si le junior donne son accord.
                </p>
              )}
            </Card>
          ))}
        </section>
      )}
    </div>
  );
}

function EnTetePorte({ membre, porte }: { membre: AuteurResume | null; porte: PorteDetaillee }) {
  return (
    <div className="flex items-start gap-3">
      {membre && <Avatar prenom={membre.prenom} nom={membre.nom} githubPseudo={membre.github_pseudo} statut={membre.statut} taille="sm" />}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1">
          {membre && (
            <Link href={`/in/${membre.pseudo}`} className="text-sm font-medium hover:underline">
              {nomComplet(membre)}
            </Link>
          )}
          {membre && <BadgesMembre membre={membre} />}
        </div>
        <p className="text-xs text-texte-doux">
          {porte.type === "recommandation" ? "Recommandation" : "Proposition d'échange"} · {dateRelative(porte.created_at)}
          {porte.projet && (
            <>
              {" "}· projet{" "}
              <Link href={`/projet/${porte.projet.id}`} className="underline">
                {porte.projet.titre}
              </Link>
            </>
          )}
        </p>
      </div>
      <Badge couleur={porte.statut === "acceptee" ? "vert" : porte.statut === "refusee" ? "gris" : "ambre"}>
        {LIBELLE_STATUT[porte.statut]}
      </Badge>
    </div>
  );
}
