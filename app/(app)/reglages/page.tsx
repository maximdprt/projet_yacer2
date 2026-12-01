import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { styleBouton } from "@/components/ui/button";
import { FormulaireEmails, FormulaireSuppression, FormulaireVisibilite } from "@/components/reglages/formulaires-reglages";
import { exigerProfil } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { dateCourte } from "@/lib/utils";
import type { Consentement } from "@/lib/types";

export const metadata: Metadata = { title: "Réglages" };

const LIBELLES_CONSENTEMENT: Record<Consentement["type"], string> = {
  transmission: "Transmission de profil",
  regles: "Règles de la plateforme",
  confidentialite: "Politique de confidentialité",
  annonce_alternance: "Annonce d'alternance",
};

/** Réglages minimaux : visibilité, consentements, e-mails, export JSON, suppression du compte. */
export default async function PageReglages() {
  const moi = await exigerProfil();
  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("consentements")
    .select("*")
    .eq("profil_id", moi.id)
    .order("created_at", { ascending: false })
    .limit(50);
  const consentements = (data ?? []) as Consentement[];

  return (
    <div className="mx-auto max-w-[760px] space-y-4 px-4 sm:px-0">
      <h1 className="text-2xl font-medium">Réglages</h1>

      <Card id="visibilite" className="scroll-mt-20 space-y-3 p-6">
        <h2 className="text-lg font-medium">Visibilité et statut en ligne</h2>
        <FormulaireVisibilite moi={moi} />
      </Card>

      <Card id="emails" className="scroll-mt-20 space-y-3 p-6">
        <h2 className="text-lg font-medium">E-mails</h2>
        <FormulaireEmails moi={moi} />
      </Card>

      <Card className="space-y-3 p-6">
        <h2 className="text-lg font-medium">Mes consentements</h2>
        <p className="text-sm text-texte-doux">
          Chaque accord et chaque retrait est enregistré avec sa date. Pour retirer une transmission, va dans{" "}
          <Link href="/demandes" className="text-violet-texte underline">
            Mes demandes
          </Link>
          .
        </p>
        {consentements.length === 0 ? (
          <p className="text-sm text-texte-doux">Aucun consentement enregistré.</p>
        ) : (
          <ul className="divide-y divide-bordure text-sm">
            {consentements.map((c) => (
              <li key={c.id} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{LIBELLES_CONSENTEMENT[c.type] ?? c.type}</span>
                  <Badge couleur={c.accorde ? "vert" : "rose"}>{c.accorde ? "Accordé" : "Retiré"}</Badge>
                  <span className="text-xs text-texte-doux">{dateCourte(c.created_at)}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap">{c.contenu}</p>
                {c.destinataire && <p className="text-xs text-texte-doux">Destinataire : {c.destinataire}</p>}
                {c.finalite && <p className="text-xs text-texte-doux">Finalité : {c.finalite}</p>}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="space-y-3 p-6">
        <h2 className="text-lg font-medium">Exporter mes données</h2>
        <p className="text-sm text-texte-doux">
          Télécharge toutes tes données au format JSON (profil, projets, commentaires, portes, consentements, messages écrits…).
        </p>
        <a href="/api/export" className={styleBouton({ variante: "secondaire", taille: "sm" })} download>
          <Download className="h-4 w-4" aria-hidden />
          Télécharger mes données
        </a>
      </Card>

      <Card className="space-y-3 border-rose/40 p-6">
        <h2 className="text-lg font-medium text-rose-texte">Supprimer mon compte</h2>
        <FormulaireSuppression />
      </Card>

      <p className="text-sm text-texte-doux">
        Pour toute autre demande sur tes données (rectification, opposition…), écris à l&apos;adresse de contact indiquée sur la page{" "}
        <Link href="/confidentialite" className="text-violet-texte underline">
          Confidentialité
        </Link>
        .
      </p>
    </div>
  );
}
