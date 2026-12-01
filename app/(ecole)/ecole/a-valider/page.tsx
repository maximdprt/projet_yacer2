import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
import { getEspaceEcole } from "@/lib/ecole";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { dateCourte, ilYA, moisAnnee } from "@/lib/format";
import { Avatar } from "@/components/avatar";
import { BoutonsDecision } from "@/components/ecole/boutons-decision";

export const metadata: Metadata = { title: "À valider" };

type EleveResume = { id: string; pseudo: string; prenom: string; nom: string; avatar_url: string | null; formation: string | null; commune_nom: string | null };

type Alternance = {
  id: string;
  entreprise: string;
  debut: string;
  preuve_chemin: string | null;
  statut: "a_valider" | "validee" | "refusee" | "sans_preuve";
  created_at: string;
  eleve: EleveResume | null;
};

type Demande = { id: string; created_at: string; eleve: EleveResume | null };

const COLONNES_ELEVE = "id, pseudo, prenom, nom, avatar_url, formation, commune_nom";

/**
 * À valider (section 7.2) :
 *  - les preuves d'alternance déclarées par les élèves (« Valider » ou « Refuser ») ;
 *    une alternance déclarée sans PDF est affichée « non vérifiée » ;
 *  - les demandes de certification (« Certifier l'élève » ou « Ce n'est pas un élève »).
 */
export default async function AValiderEcole() {
  const espace = await getEspaceEcole();
  if (!espace) return null;
  const { ecole } = espace;
  const supabase = await creerClientServeur();

  const [alternances, demandes, traitees] = await Promise.all([
    supabase
      .from("alternances")
      .select(`id, entreprise, debut, preuve_chemin, statut, created_at, eleve:profils(${COLONNES_ELEVE})`)
      .eq("ecole_id", ecole.id)
      .in("statut", ["a_valider", "sans_preuve"])
      .order("created_at", { ascending: false }),
    supabase
      .from("demandes_ecole")
      .select(`id, created_at, eleve:profils(${COLONNES_ELEVE})`)
      .eq("ecole_id", ecole.id)
      .eq("statut", "a_valider")
      .order("created_at", { ascending: false }),
    supabase
      .from("alternances")
      .select(`id, entreprise, debut, preuve_chemin, statut, created_at, eleve:profils(${COLONNES_ELEVE})`)
      .eq("ecole_id", ecole.id)
      .in("statut", ["validee", "refusee"])
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const listeAlternances = (alternances.data as unknown as Alternance[] | null) ?? [];
  const listeDemandes = (demandes.data as unknown as Demande[] | null) ?? [];
  const listeTraitees = (traitees.data as unknown as Alternance[] | null) ?? [];

  // Preuves : fichiers de démo statiques (« /demo/… ») ou PDF du bucket privé « preuves » (lien signé, 10 min).
  const liens = new Map<string, string>();
  await Promise.all(
    [...listeAlternances, ...listeTraitees]
      .filter((a) => a.preuve_chemin)
      .map(async (a) => {
        const chemin = a.preuve_chemin!;
        if (chemin.startsWith("/")) {
          liens.set(a.id, chemin);
          return;
        }
        const { data } = await supabase.storage.from("preuves").createSignedUrl(chemin, 600);
        if (data?.signedUrl) liens.set(a.id, data.signedUrl);
      }),
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight">À valider</h1>
        <p className="text-[14px] text-gris-500">
          L&apos;élève est prévenu de chaque décision. Une alternance validée compte dans votre taux de placement.
        </p>
      </div>

      <section aria-labelledby="titre-preuves" className="space-y-3">
        <h2 id="titre-preuves" className="flex items-center gap-2 text-[17px] font-semibold">
          Preuves d&apos;alternance
          <Compteur n={listeAlternances.length} />
        </h2>
        {listeAlternances.length === 0 ? (
          <Vide texte="Aucune alternance à valider pour le moment." />
        ) : (
          <ul className="space-y-3">
            {listeAlternances.map((a) => (
              <li key={a.id} className="rounded-2xl border border-accent bg-white p-4">
                <div className="flex flex-wrap items-start gap-4">
                  <LigneEleve eleve={a.eleve} />
                  <div className="min-w-[200px] flex-1">
                    <p className="text-[14.5px] font-semibold">{a.entreprise}</p>
                    <p className="text-[13px] text-gris-500">
                      Début : {moisAnnee(a.debut)} · déclarée il y a {ilYA(a.created_at)}
                    </p>
                    <div className="mt-2">
                      {liens.get(a.id) ? (
                        <a
                          href={liens.get(a.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-[13px] font-medium hover:bg-gris-100"
                        >
                          <FileText className="size-4" aria-hidden /> Voir la preuve (PDF)
                        </a>
                      ) : (
                        <span className="inline-flex rounded-full border border-dashed border-gris-500 px-3 py-1 text-[12.5px] font-medium text-gris-600">
                          Non vérifiée · déclarée sans preuve
                        </span>
                      )}
                    </div>
                  </div>
                  <BoutonsDecision type="alternance" id={a.id} nom={a.eleve ? `${a.eleve.prenom} ${a.eleve.nom}` : a.entreprise} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="titre-certifications" className="space-y-3">
        <h2 id="titre-certifications" className="flex items-center gap-2 text-[17px] font-semibold">
          Certifications d&apos;inscription
          <Compteur n={listeDemandes.length} />
        </h2>
        <p className="text-[13.5px] text-gris-500">
          Ces membres disent être élèves chez vous. Une fois certifiés, le badge « Élève vérifié » apparaît sur leur profil.
        </p>
        {listeDemandes.length === 0 ? (
          <Vide texte="Aucune demande de certification en attente." />
        ) : (
          <ul className="space-y-3">
            {listeDemandes.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-accent bg-white p-4">
                <LigneEleve eleve={d.eleve} />
                <p className="min-w-[160px] flex-1 text-[13px] text-gris-500">Demande envoyée il y a {ilYA(d.created_at)}</p>
                <BoutonsDecision type="certification" id={d.id} nom={d.eleve ? `${d.eleve.prenom} ${d.eleve.nom}` : "cet élève"} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {listeTraitees.length > 0 && (
        <section aria-labelledby="titre-historique" className="space-y-3">
          <h2 id="titre-historique" className="text-[17px] font-semibold">Dernières décisions</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-white">
            {listeTraitees.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-[14px]">
                <LigneEleve eleve={a.eleve} compact />
                <span className="min-w-[140px] flex-1 text-gris-600">
                  {a.entreprise} · {dateCourte(a.debut)}
                </span>
                <span
                  className={
                    a.statut === "validee"
                      ? "rounded-full bg-noir px-2.5 py-0.5 text-[12px] font-medium text-white"
                      : "rounded-full border border-border px-2.5 py-0.5 text-[12px] font-medium text-gris-600"
                  }
                >
                  {a.statut === "validee" ? "Validée" : "Refusée"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function LigneEleve({ eleve, compact = false }: { eleve: EleveResume | null; compact?: boolean }) {
  if (!eleve) return <span className="text-gris-500">Élève supprimé</span>;
  return (
    <Link href={`/in/${eleve.pseudo}`} className="flex min-w-[200px] items-center gap-3 hover:opacity-80">
      <Avatar profil={eleve} taille={compact ? 32 : 42} />
      <span className="min-w-0">
        <span className="block truncate font-medium">
          {eleve.prenom} {eleve.nom}
        </span>
        {!compact && (
          <span className="block truncate text-[12.5px] text-gris-500">
            {[eleve.formation, eleve.commune_nom].filter(Boolean).join(" · ") || `@${eleve.pseudo}`}
          </span>
        )}
      </span>
    </Link>
  );
}

function Compteur({ n }: { n: number }) {
  if (!n) return null;
  return <span className="rounded-full bg-accent px-2 text-[12px] font-semibold leading-5 text-accent-foreground">{n}</span>;
}

function Vide({ texte }: { texte: string }) {
  return <p className="rounded-2xl border border-border bg-white px-4 py-6 text-center text-[14px] text-gris-500">{texte}</p>;
}
