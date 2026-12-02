import Image from "next/image";
import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";

/**
 * Logo de Sezam : le chat-terminal sur fond menthe (public/marque/sezam-logo.png).
 * Fichiers d'origine dans assets/ (logo fixe, logo animé, mot « SEZAM » en plusieurs versions).
 */
export function LogoSezam({ className, taille = 28 }: { className?: string; taille?: number }) {
  return (
    <Image
      src="/marque/sezam-logo.png"
      alt=""
      width={taille}
      height={taille}
      className={cn("shrink-0", className)}
      priority
    />
  );
}

/** Logo + le mot « SEZAM » (version sticker claire : blanc, contour vert foncé, ombre menthe). */
export function NomSezam({ className, sansLogo = false }: { className?: string; sansLogo?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[22px] leading-none", className)}>
      {!sansLogo && <LogoSezam className="size-[1.35em]" />}
      {/* Le mot fait 571.7 × 136 : on le cale sur la hauteur du texte */}
      <Image src="/marque/sezam-nom.svg" alt={APP_NAME} width={571} height={136} className="h-[1.1em] w-auto" priority />
    </span>
  );
}
