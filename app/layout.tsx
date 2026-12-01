import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { APP_NAME, PROMESSE } from "@/lib/config";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: `Le réseau des juniors tech. ${PROMESSE}`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-fond text-texte">
        <a href="#contenu" className="lien-evitement">Aller au contenu</a>
        {children}
      </body>
    </html>
  );
}
