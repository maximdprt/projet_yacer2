import "server-only";

/**
 * Envoie une alerte sur le salon Discord #alertes de l'équipe.
 * Règle L1.9 : AUCUNE donnée personnelle — uniquement des chiffres,
 * des identifiants techniques et des liens internes.
 * Sans DISCORD_WEBHOOK_URL (dev local), la fonction ne fait rien.
 */
export async function envoyerAlerteDiscord(message: string): Promise<void> {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) {
    console.info("[discord] webhook absent, alerte ignorée :", message.slice(0, 200));
    return;
  }
  // Discord limite un message à 2000 caractères.
  const contenu = message.length > 1990 ? message.slice(0, 1987) + "…" : message;
  const reponse = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // allowed_mentions vide : aucune mention @everyone accidentelle.
    body: JSON.stringify({ content: contenu, allowed_mentions: { parse: [] } }),
  });
  if (!reponse.ok) {
    throw new Error(`Discord a répondu ${reponse.status}`);
  }
}
