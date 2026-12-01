import * as React from "react";
import { Body, Button, Container, Head, Hr, Html, Link, Preview, Section, Text } from "@react-email/components";

/**
 * Gabarit commun à tous les e-mails (cadrage, section 9) :
 * « [Nom] », une phrase, un bouton, et un lien « Gérer mes e-mails ».
 * `details` ajoute une courte liste (fiche récapitulative, digest) ;
 * `lignes` ajoute des lignes de texte brut (e-mails internes à l'équipe).
 */
export type GabaritProps = {
  appName: string;
  phrase: string;
  bouton: { texte: string; url: string };
  gererUrl: string;
  details?: { libelle: string; valeur: string; lien?: string }[];
  lignes?: string[];
  /** Les e-mails d'invitation n'ont pas de lien « Gérer mes e-mails » (pas encore membre). */
  sansLienGestion?: boolean;
};

const violet = "#534AB7";

export function GabaritEmail({ appName, phrase, bouton, gererUrl, details, lignes, sansLienGestion }: GabaritProps) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>{phrase}</Preview>
      <Body style={{ backgroundColor: "#F4F2EE", fontFamily: "Inter, Arial, sans-serif", margin: 0, padding: "24px 0" }}>
        <Container
          style={{ backgroundColor: "#ffffff", border: "1px solid #E0DFDC", borderRadius: 16, maxWidth: 520, padding: 24 }}
        >
          <Text style={{ color: violet, fontSize: 16, fontWeight: 500, margin: "0 0 16px" }}>{appName}</Text>
          <Text style={{ color: "#1F1F1F", fontSize: 15, lineHeight: "22px", margin: "0 0 20px" }}>{phrase}</Text>

          {lignes && lignes.length > 0 && (
            <Section style={{ margin: "0 0 20px" }}>
              {lignes.map((l, i) => (
                <Text key={i} style={{ color: "#1F1F1F", fontSize: 14, lineHeight: "20px", margin: "0 0 6px" }}>
                  {l}
                </Text>
              ))}
            </Section>
          )}

          {details && details.length > 0 && (
            <Section style={{ margin: "0 0 20px" }}>
              {details.map((d, i) => (
                <Text key={i} style={{ color: "#1F1F1F", fontSize: 14, lineHeight: "20px", margin: "0 0 6px" }}>
                  <strong style={{ fontWeight: 500 }}>{d.libelle} : </strong>
                  {d.lien ? (
                    <Link href={d.lien} style={{ color: violet }}>
                      {d.valeur}
                    </Link>
                  ) : (
                    d.valeur
                  )}
                </Text>
              ))}
            </Section>
          )}

          <Button
            href={bouton.url}
            style={{
              backgroundColor: violet,
              borderRadius: 999,
              color: "#ffffff",
              fontSize: 14,
              fontWeight: 500,
              padding: "10px 20px",
              textDecoration: "none",
            }}
          >
            {bouton.texte}
          </Button>

          <Hr style={{ borderColor: "#E0DFDC", margin: "24px 0 12px" }} />
          {!sansLienGestion && (
            <Text style={{ color: "#5C5C5C", fontSize: 12, margin: 0 }}>
              <Link href={gererUrl} style={{ color: "#5C5C5C" }}>
                Gérer mes e-mails
              </Link>
            </Text>
          )}
        </Container>
      </Body>
    </Html>
  );
}
