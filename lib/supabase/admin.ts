import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Client Supabase « service_role » : CONTOURNE LA RLS.
 * Règle T3 : uniquement côté serveur (worker, routes /api/ops, scripts, actions
 * précises et vérifiées). Jamais dans un composant client.
 */
export function creerClientAdmin() {
  const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!cle) throw new Error("SUPABASE_SERVICE_ROLE_KEY manquante (variable serveur).");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, cle, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
