import "server-only";
import type { EntreeResume, FournisseurIA, SortieResume } from "@/lib/ia/fournisseur";
import { validerResume } from "@/lib/ia/fournisseur";
import { PROMPT_SYSTEME, construireMessageUtilisateur } from "@/lib/ia/prompt";

/**
 * Implémentation Mistral AI (offre gratuite, entraînement désactivé côté compte).
 * API « chat completions », température 0, sortie JSON imposée.
 * Pas de SDK : un simple fetch, plus facile à expliquer et sans dépendance.
 */
export class FournisseurMistral implements FournisseurIA {
  private readonly modele = process.env.MISTRAL_MODEL || "mistral-small-latest";

  async resumer(entree: EntreeResume): Promise<SortieResume> {
    const cle = process.env.MISTRAL_API_KEY;
    if (!cle) throw new Error("MISTRAL_API_KEY manquante.");

    const reponse = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${cle}`,
      },
      body: JSON.stringify({
        model: this.modele,
        temperature: 0,
        max_tokens: 800,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: PROMPT_SYSTEME },
          { role: "user", content: construireMessageUtilisateur(entree) },
        ],
      }),
      signal: AbortSignal.timeout(40_000),
    });

    if (!reponse.ok) {
      // On ne journalise jamais le corps de la requête (il contient le dépôt).
      throw new Error(`Mistral a répondu ${reponse.status}`);
    }

    const json = (await reponse.json()) as {
      model?: string;
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const contenu = json.choices?.[0]?.message?.content;
    if (!contenu) throw new Error("Réponse Mistral vide.");

    let brut: unknown;
    try {
      brut = JSON.parse(contenu);
    } catch {
      throw new Error("Réponse Mistral non JSON.");
    }

    return {
      resume: validerResume(brut),
      tokensEntree: json.usage?.prompt_tokens,
      tokensSortie: json.usage?.completion_tokens,
      modele: json.model ?? this.modele,
    };
  }
}
