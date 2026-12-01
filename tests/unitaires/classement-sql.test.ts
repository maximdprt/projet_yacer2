import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { classerOffres, POIDS_PAR_DEFAUT, type CriteresMembre, type CriteresOffre, type Poids } from "@/lib/regles/classement";

// Vérifie que la fonction SQL classer_offres() et la règle TypeScript donnent le MÊME ordre,
// avec les vraies données de démo (compte de Léa). Nécessite la base (locale ou distante).
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
// Mot de passe secret des comptes de démo (.env.local, voir scripts/charger-demo.mjs).
const motDePasse = process.env.DEMO_MOT_DE_PASSE;

describe.skipIf(!url || !cle || !motDePasse)("classement SQL = classement TypeScript", () => {
  it("donne le même ordre et les mêmes raisons pour Léa", async () => {
    const supabase = createClient(url!, cle!, { auth: { persistSession: false } });
    const { error: erreurConnexion } = await supabase.auth.signInWithPassword({ email: "etudiant@demo.fr", password: motDePasse! });
    expect(erreurConnexion).toBeNull();

    const [sql, criteres, offres, secteurs, reglages] = await Promise.all([
      supabase.rpc("classer_offres", { filtres: {} }),
      supabase.rpc("criteres_classement_moi"),
      supabase.from("offres").select("id, created_at, secteur, lat, lng, region, mode, type, debut").eq("statut", "ouverte"),
      supabase.from("secteurs").select("code, nom, voisins"),
      supabase.from("reglages_classement").select("cle, valeur"),
    ]);
    for (const r of [sql, criteres, offres, secteurs, reglages]) expect(r.error).toBeNull();

    const membre = (criteres.data as CriteresMembre[])[0];
    const poids = { ...POIDS_PAR_DEFAUT, ...Object.fromEntries((reglages.data ?? []).map((r) => [r.cle, r.valeur])) } as Poids;
    const ts = classerOffres(membre, offres.data as (CriteresOffre & { id: string; created_at: string })[], secteurs.data ?? [], poids);

    const ordreSql = (sql.data as { offre_id: string; raisons: string[] }[]).map((r) => r.offre_id);
    expect(ordreSql.length).toBeGreaterThan(0);
    expect(ts.map((o) => o.id)).toEqual(ordreSql);
    expect(ts.map((o) => o.raisons)).toEqual((sql.data as { raisons: string[] }[]).map((r) => r.raisons));
  });
});
