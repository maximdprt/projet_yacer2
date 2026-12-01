import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { APP_NAME, PROMESSE } from "@/lib/config";
import { Fournisseurs } from "@/components/fournisseurs/fournisseurs";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["400", "500"] });
// Police des éléments tech (carte GitHub façon terminal, tags de stack).
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: `Le réseau social des juniors tech. ${PROMESSE}`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="min-h-full bg-fond text-texte">
        <a href="#contenu" className="lien-evitement">Aller au contenu</a>
        <Fournisseurs>{children}</Fournisseurs>
      </body>
    </html>
  );
}
