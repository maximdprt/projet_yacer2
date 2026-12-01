import { avatarParDefaut, initiales, teinteAvatar } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Avatar d'un membre (rond) ou d'une entreprise (carré). Un membre sans photo reçoit une
 * illustration par défaut (toujours la même pour lui) ; une entreprise sans logo, ses initiales.
 * Le point noir indique que la personne est en ligne.
 */
export function Avatar({
  profil,
  taille = 40,
  carre = false,
  enLigne = false,
  className,
}: {
  profil: { id: string; prenom?: string; nom?: string | null; avatar_url?: string | null; logo_url?: string | null };
  taille?: number;
  carre?: boolean;
  enLigne?: boolean;
  className?: string;
}) {
  const image = profil.avatar_url ?? profil.logo_url ?? (carre ? null : avatarParDefaut(profil.id));
  const texte = initiales(profil.prenom ?? profil.nom ?? "?", profil.prenom ? profil.nom : null);
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: taille, height: taille }}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          width={taille}
          height={taille}
          className={cn("size-full object-cover", carre ? "rounded-[10px]" : "rounded-full")}
        />
      ) : (
        <span
          aria-hidden
          className={cn("flex size-full items-center justify-center font-semibold text-noir", carre ? "rounded-[10px]" : "rounded-full")}
          style={{ background: teinteAvatar(profil.id), fontSize: Math.max(11, taille * 0.36) }}
        >
          {texte}
        </span>
      )}
      {enLigne && (
        <span
          className="absolute bottom-0 right-0 rounded-full bg-noir ring-2 ring-white"
          style={{ width: Math.max(9, taille * 0.24), height: Math.max(9, taille * 0.24) }}
          aria-label="En ligne"
        />
      )}
    </span>
  );
}
