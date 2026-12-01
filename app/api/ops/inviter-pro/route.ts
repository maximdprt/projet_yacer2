import { NextResponse } from "next/server";
import { z } from "zod";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { refuserSansOpsSecret } from "@/app/api/ops/_auth";
import { DOMAINES } from "@/lib/constantes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALEURS_DOMAINES = DOMAINES.map((d) => d.valeur) as string[];

const schemaInvitation = z.object({
  prenom: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().email().max(200),
  entreprise: z.string().trim().min(1).max(120),
  poste: z.string().trim().min(1).max(120),
  // Accepte une liste ou un texte « back-end, data ».
  domaines: z
    .union([z.array(z.string()), z.string()])
    .transform((v) => (Array.isArray(v) ? v : v.split(",")).map((d) => d.trim().toLowerCase()).filter(Boolean))
    .transform((liste) => liste.filter((d) => VALEURS_DOMAINES.includes(d))),
  invite_par: z.string().trim().max(120).optional(),
});

/**
 * Invitation d'un pro par l'équipe (appel protégé par OPS_SECRET ; équivalent en
 * ligne de commande : npm run admin -- inviter-pro).
 * Précondition : l'équipe a obtenu l'accord du pro AVANT.
 * Crée la ligne `invitations` ; le trigger SQL crée la tâche e-mail (lien d'invitation).
 * À l'inscription, le profil est prérempli et reçoit le badge Pro vérifié.
 */
export async function POST(request: Request) {
  const refus = refuserSansOpsSecret(request);
  if (refus) return refus;

  let corps: unknown;
  try {
    corps = await request.json();
  } catch {
    return NextResponse.json({ erreur: "JSON invalide." }, { status: 400 });
  }
  const analyse = schemaInvitation.safeParse(corps);
  if (!analyse.success) {
    return NextResponse.json({ erreur: "Champs invalides.", details: analyse.error.issues.map((i) => i.path.join(".")) }, { status: 400 });
  }

  const admin = creerClientAdmin();
  const { data, error } = await admin
    .from("invitations")
    .insert({
      email: analyse.data.email,
      prenom: analyse.data.prenom,
      entreprise: analyse.data.entreprise,
      poste: analyse.data.poste,
      domaines: analyse.data.domaines,
      invite_par: analyse.data.invite_par ?? "api-ops",
    })
    .select("id")
    .single();

  if (error) {
    // 23505 = une invitation est déjà en cours pour cette adresse.
    if (error.code === "23505") return NextResponse.json({ erreur: "Invitation déjà en cours." }, { status: 409 });
    return NextResponse.json({ erreur: "Invitation impossible." }, { status: 500 });
  }
  return NextResponse.json({ id: data.id }, { status: 201 });
}
