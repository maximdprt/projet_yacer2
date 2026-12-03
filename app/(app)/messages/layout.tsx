import { exigerMoi } from "@/lib/auth";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { CadreMessagerie } from "@/components/messagerie/cadre-messagerie";
import { ListeConversations } from "@/components/messagerie/liste-conversations";
import { chargerConversations } from "@/components/messagerie/donnees";

/** Messagerie : la liste des conversations (lue ici une fois, puis tenue à jour en temps réel). */
export default async function GabaritMessages({ children }: { children: React.ReactNode }) {
  const supabase = await creerClientServeur();
  const [moi, conversations] = await Promise.all([exigerMoi(), chargerConversations(supabase)]);
  return (
    <CadreMessagerie
      liste={
        <>
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center border-b border-border bg-white/95 px-4 backdrop-blur lg:static">
            <h1 className="text-[17px] font-semibold text-noir">Messages</h1>
          </header>
          <ListeConversations initiales={conversations} moiId={moi.id} />
        </>
      }
    >
      {children}
    </CadreMessagerie>
  );
}
