"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { rejoindreEcole } from "@/lib/actions/profil";
import { Button } from "@/components/ui/button";

export function BoutonRejoindre({ code }: { code: string }) {
  const [enCours, demarrer] = useTransition();
  const router = useRouter();
  return (
    <Button
      className="mt-6"
      disabled={enCours}
      onClick={() =>
        demarrer(async () => {
          const r = await rejoindreEcole(code);
          if (!r.ok) return void toast.error(r.erreur);
          toast.success("Bienvenue ! Tu es maintenant élève vérifié.");
          router.push("/profil");
        })
      }
    >
      Rejoindre l&apos;école
    </Button>
  );
}
