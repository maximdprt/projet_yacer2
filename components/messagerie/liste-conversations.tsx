import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Card } from "@/components/ui/card";
import { cn, dateRelative, nomComplet } from "@/lib/utils";
import type { ResumeConversation } from "@/components/messagerie/donnees";

/** Liste des conversations (colonne de gauche de la messagerie). */
export function ListeConversations({
  conversations,
  actifId,
  moiId,
}: {
  conversations: ResumeConversation[];
  actifId?: string;
  moiId: string;
}) {
  return (
    <Card className="overflow-hidden">
      <h1 className="border-b border-bordure px-4 py-3 text-base font-medium">Messages</h1>
      {conversations.length === 0 ? (
        <p className="px-4 py-6 text-sm text-texte-doux">
          Aucune conversation pour l&apos;instant. Tu peux écrire à un membre depuis son profil.
        </p>
      ) : (
        <ul>
          {conversations.map((c) => {
            const nom = c.autre ? nomComplet(c.autre) : "Membre indisponible";
            const apercu = c.dernierMessage
              ? `${c.dernierMessage.auteur_id === moiId ? "Toi : " : ""}${c.dernierMessage.contenu}`
              : "";
            return (
              <li key={c.id}>
                <Link
                  href={`/messages/${c.id}`}
                  aria-current={c.id === actifId ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 border-b border-bordure px-4 py-3 hover:bg-fond",
                    c.id === actifId && "bg-violet-clair/60",
                  )}
                >
                  <Avatar
                    prenom={c.autre?.prenom ?? "?"}
                    nom={c.autre?.nom ?? "?"}
                    githubPseudo={c.autre?.github_pseudo}
                    taille="sm"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={cn("truncate text-sm", c.nonLus > 0 && "font-medium")}>{nom}</span>
                      {c.dernierMessage && (
                        <span className="shrink-0 text-xs text-texte-doux">{dateRelative(c.dernierMessage.created_at)}</span>
                      )}
                    </span>
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-texte-doux">
                        {c.bloqueeParMoi || c.bloqueeParAutre ? "Conversation bloquée" : apercu}
                      </span>
                      {c.nonLus > 0 && (
                        <span className="shrink-0 rounded-full bg-violet px-1.5 text-xs font-medium text-white">
                          <span className="sr-only">Non lus : </span>
                          {c.nonLus}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
