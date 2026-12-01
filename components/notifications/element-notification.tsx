"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bell, DoorOpen, GraduationCap, MessageCircle, Repeat2, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MessageFormulaire } from "@/components/ui/champs";
import { marquerNotificationLue, repondreAnnonce, toutMarquerLu } from "@/lib/actions/notifications";
import { cn, dateRelative } from "@/lib/utils";

/** Icône et couleur d'accent selon le type de notification (une couleur par élément). */
function iconeType(type: string) {
  if (type === "conseil" || type === "reponse") return { Icone: MessageCircle, classe: "bg-violet-clair text-violet-texte" };
  if (type === "like") return { Icone: ThumbsUp, classe: "bg-violet-clair text-violet-texte" };
  if (type === "republication") return { Icone: Repeat2, classe: "bg-vert-clair text-vert-texte" };
  if (type.startsWith("porte") || type === "transmission_retiree") return { Icone: DoorOpen, classe: "bg-corail-clair text-corail-texte" };
  if (type === "preuve_validee") return { Icone: GraduationCap, classe: "bg-vert-clair text-vert-texte" };
  return { Icone: Bell, classe: "bg-fond text-texte-doux" };
}

/** Une ligne de notification : un clic la marque comme lue puis ouvre le lien. Non lue = fond teinté. */
export function ElementNotification({
  id,
  type,
  texte,
  lien,
  lu,
  creeLe,
  children,
}: {
  id: string;
  type: string;
  texte: string;
  lien: string;
  lu: boolean;
  creeLe: string;
  children?: React.ReactNode;
}) {
  const { Icone, classe } = iconeType(type);
  const router = useRouter();
  const [estLu, setEstLu] = useState(lu);
  const [, demarrer] = useTransition();

  function ouvrir() {
    setEstLu(true);
    demarrer(async () => {
      if (!lu) await marquerNotificationLue(id);
      router.push(lien);
    });
  }

  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("border-b border-bordure px-4 py-3 last:border-b-0", !estLu && "bg-violet-clair/50")}
    >
      <button type="button" onClick={ouvrir} className="flex w-full items-start gap-3 text-left">
        <span
          aria-hidden
          className={cn("mt-4 h-2 w-2 shrink-0 rounded-full", estLu ? "bg-transparent" : "bg-violet")}
        />
        <span aria-hidden className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-full", classe)}>
          <Icone className="h-5 w-5" />
        </span>
        <span className="flex-1">
          <span className={cn("block text-sm", !estLu && "font-medium")}>
            {!estLu && <span className="sr-only">Non lue : </span>}
            {texte}
          </span>
          <span className="text-xs text-texte-doux">{dateRelative(creeLe)}</span>
        </span>
      </button>
      {children && <div className="ml-[76px] mt-2">{children}</div>}
    </motion.li>
  );
}

/** Bouton « Tout marquer comme lu ». */
export function BoutonToutLu({ desactive }: { desactive: boolean }) {
  const [enCours, demarrer] = useTransition();
  const router = useRouter();
  return (
    <Button
      variante="fantome"
      taille="sm"
      disabled={desactive || enCours}
      onClick={() =>
        demarrer(async () => {
          await toutMarquerLu();
          router.refresh();
        })
      }
    >
      Tout marquer comme lu
    </Button>
  );
}

/**
 * Choix de l'élève après validation de son alternance : annoncer ou non dans le fil.
 * Rien n'est publié sans son accord (décision 24).
 */
export function ChoixAnnonce({ preuveId, accepteeInitiale }: { preuveId: string; accepteeInitiale: boolean }) {
  const [acceptee, setAcceptee] = useState(accepteeInitiale);
  const [message, setMessage] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function choisir(valeur: boolean) {
    setErreur(null);
    demarrer(async () => {
      const r = await repondreAnnonce(preuveId, valeur);
      if (r.ok) {
        setAcceptee(valeur);
        setMessage(r.message ?? null);
      } else {
        setErreur(r.erreur);
      }
    });
  }

  return (
    <div className="space-y-2 rounded-[16px] border border-vert/40 bg-vert-clair p-3 text-sm text-vert-texte">
      <p>
        Veux-tu annoncer ton alternance dans le fil ? L&apos;annonce affiche ton prénom, l&apos;initiale de ton nom,
        l&apos;entreprise et ton école. Tu peux changer d&apos;avis à tout moment.
      </p>
      <p className="text-xs">Choix actuel : {acceptee ? "annonce publiée" : "pas d'annonce"}.</p>
      <div className="flex flex-wrap gap-2">
        <Button variante="echange" taille="sm" disabled={enCours || acceptee} onClick={() => choisir(true)}>
          Oui, annoncer mon alternance
        </Button>
        <Button variante="secondaire" taille="sm" disabled={enCours || !acceptee} onClick={() => choisir(false)}>
          Non, ne pas l&apos;annoncer
        </Button>
      </div>
      <MessageFormulaire erreur={erreur} succes={message} />
    </div>
  );
}
