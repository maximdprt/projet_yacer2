import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { APP_NAME } from "@/lib/config";
import { Fournisseurs } from "@/components/fournisseurs";

// Inter (400, 500, 600) pour le texte ; JetBrains Mono pour les éléments tech (GitHub, heures, @pseudo).
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["400", "500", "600"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Le réseau social des étudiants tech : montre tes projets, trouve ton alternance.",
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// « modal » : la vue plein écran ouverte par-dessus la page (route interceptée /regarder/…).
export default function RootLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="min-h-full bg-background font-sans text-foreground">
        <Fournisseurs>
          {children}
          {modal}
        </Fournisseurs>
      </body>
    </html>
  );
}
