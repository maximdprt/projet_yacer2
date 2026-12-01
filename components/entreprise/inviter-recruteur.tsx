"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { inviterRecruteur } from "@/lib/actions/entreprise";

/** Inviter un recruteur par son e-mail (la personne doit déjà avoir un compte Sezam). */
export function InviterRecruteur() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [enCours, demarrer] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        demarrer(async () => {
          const r = await inviterRecruteur(email);
          if (!r.ok) return void toast.error(r.erreur);
          toast.success(r.message);
          setEmail("");
          router.refresh();
        });
      }}
      className="flex flex-col gap-2 sm:flex-row"
    >
      <label htmlFor="email-recruteur" className="sr-only">
        E-mail du recruteur
      </label>
      <input
        id="email-recruteur"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="prenom.nom@entreprise.fr"
        className="h-11 min-w-0 flex-1 rounded-full border border-input bg-white px-4 text-[14px] outline-none focus:border-noir"
      />
      <button type="submit" disabled={enCours} className="flex h-11 items-center justify-center gap-2 rounded-full bg-noir px-5 text-[14px] font-semibold text-white hover:bg-noir/85 disabled:opacity-50">
        <UserPlus className="size-4" aria-hidden /> Inviter
      </button>
    </form>
  );
}
