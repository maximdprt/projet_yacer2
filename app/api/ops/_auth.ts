import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

/**
 * Vérifie l'en-tête `Authorization: Bearer <secret>` à temps constant
 * (les deux valeurs sont hachées pour avoir la même longueur).
 */
export function bearerValide(request: Request, secret: string | undefined): boolean {
  if (!secret) return false; // secret non configuré : tout est refusé
  const entete = request.headers.get("authorization") ?? "";
  const recu = entete.startsWith("Bearer ") ? entete.slice(7) : "";
  const a = createHash("sha256").update(recu).digest();
  const b = createHash("sha256").update(secret).digest();
  return timingSafeEqual(a, b) && recu.length > 0;
}

/** Garde des routes /api/ops/* (sante, stats, inviter-pro) : renvoie une réponse 401, ou null si l'appel est autorisé. */
export function refuserSansOpsSecret(request: Request): NextResponse | null {
  if (bearerValide(request, process.env.OPS_SECRET)) return null;
  return NextResponse.json({ erreur: "Non autorisé." }, { status: 401 });
}
