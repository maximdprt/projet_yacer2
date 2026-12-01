import * as React from "react";
import { cn } from "@/lib/utils";
import { RAPPEL_DONNEES_SENSIBLES } from "@/lib/config";

const base =
  "w-full rounded-lg border border-bordure bg-white px-3 py-2 text-sm text-texte placeholder:text-texte-doux/70 focus-visible:border-violet";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(base, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, "min-h-24", className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(base, "h-10", className)} {...props} />;
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1 block text-sm font-medium text-texte", className)} {...props} />;
}

/** Petit texte d'aide sous un champ. */
export function Aide({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("mt-1 text-xs text-texte-doux", className)} {...props}>
      {children}
    </p>
  );
}

/** Rappel obligatoire sous chaque champ libre (données minimales). */
export function RappelSensible() {
  return <Aide>{RAPPEL_DONNEES_SENSIBLES}</Aide>;
}

/** Case à cocher avec libellé cliquable. */
export function CaseACocher({
  libelle,
  aide,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { libelle: React.ReactNode; aide?: React.ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-2 text-sm", className)}>
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-violet" {...props} />
      <span>
        {libelle}
        {aide && <span className="mt-0.5 block text-xs text-texte-doux">{aide}</span>}
      </span>
    </label>
  );
}

/** Message d'erreur ou de succès d'un formulaire. */
export function MessageFormulaire({ erreur, succes }: { erreur?: string | null; succes?: string | null }) {
  if (erreur)
    return (
      <p role="alert" className="rounded-lg bg-rose-clair px-3 py-2 text-sm text-rose-texte">
        {erreur}
      </p>
    );
  if (succes)
    return (
      <p role="status" className="rounded-lg bg-vert-clair px-3 py-2 text-sm text-vert-texte">
        {succes}
      </p>
    );
  return null;
}
