"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bell, BellRing, Ban, Flag, KeyRound, Link2, MessageCircle, MoreHorizontal } from "lucide-react";
import { basculerBlocage, basculerCloche } from "@/lib/actions/posts";
import { ouvrirConversation } from "@/lib/actions/messagerie";
import { BoutonSuivre } from "@/components/post/bouton-suivre";
import { DialogueRecommander } from "@/components/post/dialogue-recommander";
import { DialogueSignaler } from "@/components/post/dialogue-signaler";
import { partagerLien } from "@/components/post/partager";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type Cible = { id: string; prenom: string; pseudo: string };

/** Profil d'un autre membre : S'abonner, Recommander (avec un mot), Message, et la cloche. */
export function ActionsProfil({
  profil,
  abonne: abonneInitial,
  cloche: clocheInitiale,
  recommande: recommandeInitial,
  peutRecommander,
}: {
  profil: Cible;
  abonne: boolean;
  cloche: boolean;
  recommande: boolean;
  peutRecommander: boolean;
}) {
  const router = useRouter();
  const [abonne, setAbonne] = useState(abonneInitial);
  const [cloche, setCloche] = useState(clocheInitiale);
  const [recommande, setRecommande] = useState(recommandeInitial);
  const [reco, setReco] = useState(false);
  const [enCours, demarrer] = useTransition();

  return (
    <>
      {/* Téléphone : 2 lignes (S'abonner, Recommander / Message, cloche) ; ordinateur : une ligne. */}
      <div className="grid grid-cols-[1fr_1fr] gap-2 md:flex">
        <BoutonSuivre cibleId={profil.id} abonne={abonne} onChange={(a) => (setAbonne(a), !a && setCloche(false))} className="h-11 flex-1 text-[14px]" />
        {peutRecommander && (
          <button
            type="button"
            onClick={() => setReco(true)}
            aria-pressed={recommande}
            className={cn(
              "flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border text-[14px] font-semibold transition-colors",
              recommande ? "border-accent bg-accent text-accent-foreground" : "border-border bg-white hover:border-noir",
            )}
          >
            <KeyRound className={cn("size-4", recommande ? "text-accent-foreground" : "text-accent-fonce")} aria-hidden />
            {recommande ? "Recommandé" : "Recommander"}
          </button>
        )}
        <button
          type="button"
          disabled={enCours}
          onClick={() =>
            demarrer(async () => {
              const r = await ouvrirConversation(profil.id);
              if (!r.ok) return void toast.error(r.erreur);
              router.push(`/messages/${r.donnees!.id}`);
            })
          }
          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-border bg-white text-[14px] font-semibold hover:border-noir max-md:col-span-1"
        >
          <MessageCircle className="size-4" aria-hidden /> Message
        </button>
        <button
          type="button"
          aria-pressed={cloche}
          aria-label={cloche ? "Ne plus être prévenu des nouveaux posts" : "Être prévenu de ses nouveaux posts"}
          title={cloche ? "Tu es prévenu de ses nouveaux posts" : "Être prévenu de ses nouveaux posts"}
          onClick={() =>
            demarrer(async () => {
              const suivant = !cloche;
              setCloche(suivant);
              if (suivant) setAbonne(true);
              const r = await basculerCloche(profil.id, suivant);
              if (!r.ok) return void (setCloche(!suivant), toast.error(r.erreur));
              toast(suivant ? `Tu seras prévenu des nouveaux posts de ${profil.prenom}` : "Cloche désactivée");
            })
          }
          className={cn("flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border text-[14px] font-semibold md:w-11", cloche ? "border-noir bg-noir text-white" : "border-border")}
        >
          {cloche ? <BellRing className="size-[18px]" aria-hidden /> : <Bell className="size-[18px]" aria-hidden />}
          <span className="md:hidden">{cloche ? "Prévenu" : "Me prévenir"}</span>
        </button>
      </div>
      <DialogueRecommander ouvert={reco} onOuvertChange={setReco} cible={profil} dejaRecommande={recommande} onChange={(r) => (setRecommande(r), router.refresh())} />
    </>
  );
}

/** Menu « … » d'un profil : Partager, Bloquer, Signaler. */
export function MenuProfil({ profil, bloque: bloqueInitial }: { profil: Cible; bloque: boolean }) {
  const router = useRouter();
  const [bloque, setBloque] = useState(bloqueInitial);
  const [signaler, setSignaler] = useState(false);
  const [, demarrer] = useTransition();
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Plus d'actions" className="-mr-2 flex size-11 items-center justify-center rounded-full hover:bg-gris-100">
          <MoreHorizontal className="size-5" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => partagerLien(`/in/${profil.pseudo}`, `Profil de ${profil.prenom}`)}>
            <Link2 className="size-4" aria-hidden /> Partager
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              demarrer(async () => {
                const r = await basculerBlocage(profil.id, !bloque);
                if (!r.ok) return void toast.error(r.erreur);
                setBloque(!bloque);
                toast(bloque ? `${profil.prenom} est débloqué` : `${profil.prenom} est bloqué : vous ne verrez plus ses posts ni ses messages.`);
                router.refresh();
              })
            }
          >
            <Ban className="size-4" aria-hidden /> {bloque ? "Débloquer" : "Bloquer"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setSignaler(true)}>
            <Flag className="size-4" aria-hidden /> Signaler
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DialogueSignaler ouvert={signaler} onOuvertChange={setSignaler} cibleType="profil" cibleId={profil.id} />
    </>
  );
}
