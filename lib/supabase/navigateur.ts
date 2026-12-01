"use client";
import { createBrowserClient } from "@supabase/ssr";

/**
 * Client Supabase côté navigateur (temps réel, petites lectures).
 * Utilise uniquement la clé publique « anon » : la RLS protège les données.
 */
export function creerClientNavigateur() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
