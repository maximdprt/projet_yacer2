import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";

export const metadata: Metadata = { title: "Messages" };

/** /messages : sur ordinateur, le volet de droite invite à choisir une conversation (la liste est dans le gabarit). */
export default function PageMessages() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-10 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-gris-100">
        <MessageCircle className="size-7 text-gris-500" aria-hidden />
      </span>
      <p className="mt-4 text-[16px] font-semibold">Choisis une conversation</p>
      <p className="mt-1 max-w-xs text-[14px] text-gris-500">
        Écris aux étudiants, aux pros et aux recruteurs. Pour démarrer une conversation, ouvre un profil et touche « Message ».
      </p>
    </div>
  );
}
