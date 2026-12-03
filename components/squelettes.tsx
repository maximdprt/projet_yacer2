import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Squelettes affichés par les fichiers loading.tsx pendant que le serveur lit les données.
 * Mêmes formes que les vraies pages (cartes 14 px, bordure, fond blanc) pour éviter les sauts.
 */

/** Conteneur annoncé aux lecteurs d'écran. */
function Chargement({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-label="Chargement" className={className}>
      <span className="sr-only">Chargement…</span>
      {children}
    </div>
  );
}

/** Carte blanche comme celles des pages (bord à bord sur téléphone). */
function Carte({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("bg-white p-4 md:rounded-[14px] md:border md:border-border", className)}>{children}</div>;
}

/** En-tête collant de 56 px : retour, titre. */
function Entete() {
  return (
    <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-white/95 px-4 backdrop-blur">
      <Skeleton className="h-5 w-36" />
    </div>
  );
}

/** Ligne de liste : avatar rond et deux lignes de texte. */
function Ligne({ avatar = 44 }: { avatar?: number }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Skeleton className="shrink-0 rounded-full" style={{ width: avatar, height: avatar }} />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-3.5 w-2/5" />
        <Skeleton className="h-3 w-3/5" />
      </div>
    </div>
  );
}

/** Onglets en capsule. */
function Onglets({ nombre = 3 }: { nombre?: number }) {
  return (
    <div className="flex gap-2">
      {Array.from({ length: nombre }, (_, i) => (
        <Skeleton key={i} className="h-9 flex-1 rounded-full" />
      ))}
    </div>
  );
}

/** Une carte de post : auteur, texte, média. */
function CartePost() {
  return (
    <Carte className="space-y-3 px-0">
      <Ligne avatar={40} />
      <div className="space-y-2 px-4">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-4/5" />
      </div>
      <Skeleton className="aspect-[4/5] w-full rounded-none md:aspect-video" />
    </Carte>
  );
}

/** Fil (Accueil) : onglets, filtres, posts. */
export function SqueletteFil() {
  return (
    <Chargement className="space-y-3">
      <Carte className="space-y-3">
        <Onglets nombre={2} />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>
      </Carte>
      <CartePost />
      <CartePost />
    </Chargement>
  );
}

/** Page avec en-tête, onglets et liste de lignes (notifications, explorer…). */
export function SqueletteListe({ onglets = 3, lignes = 8 }: { onglets?: number; lignes?: number }) {
  return (
    <Chargement className="space-y-3">
      <Entete />
      {onglets > 0 && (
        <Carte>
          <Onglets nombre={onglets} />
        </Carte>
      )}
      <Carte className="divide-y divide-border px-0 py-1">
        {Array.from({ length: lignes }, (_, i) => (
          <Ligne key={i} />
        ))}
      </Carte>
    </Chargement>
  );
}

/** Explorer : recherche, onglets, tuiles des secteurs, liste. */
export function SqueletteExplorer() {
  return (
    <Chargement className="space-y-3">
      <Carte className="space-y-3">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-12 w-full rounded-full" />
        <Onglets nombre={4} />
      </Carte>
      <Carte className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </Carte>
      <Carte className="divide-y divide-border px-0 py-1">
        {Array.from({ length: 4 }, (_, i) => (
          <Ligne key={i} />
        ))}
      </Carte>
    </Chargement>
  );
}

/** Opportunités : onglets, filtres et cartes d'offre. */
export function SqueletteOffres() {
  return (
    <Chargement className="space-y-3">
      <Entete />
      <Carte className="space-y-3">
        <Onglets nombre={3} />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </Carte>
      {Array.from({ length: 4 }, (_, i) => (
        <Carte key={i} className="space-y-3">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
            </div>
          </div>
          <div className="flex gap-1.5">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
        </Carte>
      ))}
    </Chargement>
  );
}

/** Profil d'un membre, d'une entreprise ou d'une école : identité, chiffres, onglets, grille. */
export function SqueletteProfil({ grille = true }: { grille?: boolean }) {
  return (
    <Chargement className="space-y-3">
      <Entete />
      <Carte className="space-y-4">
        <div className="flex items-start gap-4">
          <Skeleton className="size-[84px] shrink-0 rounded-full" />
          <div className="flex-1 space-y-2 pt-2">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-3.5 w-4/5" />
          </div>
        </div>
        <div className="flex gap-6">
          <Skeleton className="h-9 w-16" />
          <Skeleton className="h-9 w-16" />
          <Skeleton className="h-9 w-16" />
        </div>
        <Skeleton className="h-11 w-full rounded-full" />
      </Carte>
      {grille ? (
        <>
          <Carte>
            <Onglets nombre={4} />
          </Carte>
          <Carte className="grid grid-cols-3 gap-1 p-1">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="aspect-[4/5] rounded-md" />
            ))}
          </Carte>
        </>
      ) : (
        <Carte className="divide-y divide-border px-0 py-1">
          {Array.from({ length: 5 }, (_, i) => (
            <Ligne key={i} />
          ))}
        </Carte>
      )}
    </Chargement>
  );
}

/** Formulaire : en-tête puis des champs (modifier le profil, créer un post, réglages). */
export function SqueletteFormulaire({ champs = 6, entete = true }: { champs?: number; entete?: boolean }) {
  return (
    <Chargement className="space-y-3">
      {entete && <Entete />}
      <Carte className="space-y-5">
        {Array.from({ length: champs }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ))}
        <Skeleton className="h-11 w-40 rounded-full" />
      </Carte>
    </Chargement>
  );
}

/** Une conversation : en-tête, bulles, champ de saisie. */
export function SqueletteConversation() {
  return (
    <Chargement className="flex min-h-[calc(100dvh-88px)] flex-1 flex-col lg:min-h-0">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
        <Skeleton className="size-9 rounded-full" />
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="flex-1 space-y-3 p-4">
        {[60, 45, 70, 35, 55].map((largeur, i) => (
          <div key={i} className={cn("flex", i % 2 ? "justify-end" : "justify-start")}>
            <Skeleton className="h-10 rounded-2xl" style={{ width: `${largeur}%` }} />
          </div>
        ))}
      </div>
      <div className="border-t border-border p-3">
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    </Chargement>
  );
}

/** Espaces école et entreprise : titre, chiffres, puis une liste. */
export function SqueletteEspace({ chiffres = 0, lignes = 6 }: { chiffres?: number; lignes?: number }) {
  return (
    <Chargement className="space-y-5">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {chiffres > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: chiffres }, (_, i) => (
            <div key={i} className="space-y-3 rounded-2xl border border-border bg-white p-5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-16" />
            </div>
          ))}
        </div>
      )}
      <div className="divide-y divide-border rounded-2xl border border-border bg-white py-1">
        {Array.from({ length: lignes }, (_, i) => (
          <Ligne key={i} avatar={40} />
        ))}
      </div>
    </Chargement>
  );
}

/** Page de texte publique (comment ça marche, inscription). */
export function SqueletteTexte() {
  return (
    <Chargement className="mx-auto max-w-[720px] space-y-4 px-5 pb-16 pt-6">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <div className="space-y-3 pt-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    </Chargement>
  );
}

/** Vue plein écran (fond noir, comme la vraie vue). */
export function SqueletteRegarder() {
  return (
    <Chargement className="fixed inset-0 z-[60] flex items-center justify-center bg-noir">
      <div className="aspect-[9/16] h-full max-h-dvh w-auto max-w-full animate-pulse bg-white/10" />
    </Chargement>
  );
}
