import type { Metadata } from "next";
import { getEspaceEcole } from "@/lib/ecole";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { LienInvitation } from "@/components/ecole/lien-invitation";

export const metadata: Metadata = { title: "Inviter des élèves" };

/** Inviter des élèves : un élève inscrit par ce lien est rattaché à l'école et certifié automatiquement. */
export default async function InviterEleves() {
  const espace = await getEspaceEcole();
  if (!espace) return null;
  const supabase = await creerClientServeur();
  const { data } = await supabase.rpc("code_invitation_ecole", { p_ecole: espace.ecole.id });
  const code = (data as string | null) ?? "";

  return (
    <div className="max-w-[720px] space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight">Inviter des élèves</h1>
        <p className="text-[14px] text-gris-500">
          Partagez ce lien (e-mail de la promo, ENT, Teams…). Chaque élève qui s&apos;inscrit avec est rattaché à{" "}
          {espace.ecole.nom} et reçoit tout de suite le badge « Élève vérifié ».
        </p>
      </div>
      <section className="rounded-2xl border border-border bg-white p-5">
        {code ? <LienInvitation codeInitial={code} /> : <p className="text-[14px] text-gris-500">Code d&apos;invitation indisponible.</p>}
      </section>
      <section className="rounded-2xl border border-border bg-white p-5 text-[14px] leading-relaxed text-gris-600">
        <h2 className="text-[15px] font-semibold text-noir">Bon à savoir</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Le lien ne donne accès à aucune donnée de l&apos;école : il sert seulement à rattacher l&apos;élève.</li>
          <li>Si le lien circule trop largement, créez-en un nouveau : l&apos;ancien cessera aussitôt de fonctionner.</li>
          <li>Les élèves inscrits sans le lien apparaissent dans « À valider » pour être certifiés.</li>
        </ul>
      </section>
    </div>
  );
}
