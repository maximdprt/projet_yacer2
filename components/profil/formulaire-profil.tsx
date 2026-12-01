"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, FileText, Plus, Trash2 } from "lucide-react";
import { ajouterExperience, lienCvPrive, mettreAJourProfil, supprimerExperience, type DonneesProfil } from "@/lib/actions/profil";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { preparerImage } from "@/lib/medias-client";
import { Avatar } from "@/components/avatar";
import { ChampCommune } from "@/components/champ-commune";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { moisCourt } from "@/lib/format";
import type { Commune, Profil, Secteur } from "@/lib/types";
import { cn } from "@/lib/utils";

const REGIONS = [
  "Auvergne-Rhône-Alpes", "Bourgogne-Franche-Comté", "Bretagne", "Centre-Val de Loire", "Corse", "Grand Est", "Hauts-de-France",
  "Île-de-France", "Normandie", "Nouvelle-Aquitaine", "Occitanie", "Pays de la Loire", "Provence-Alpes-Côte d'Azur",
];
type Experience = { id: string; poste: string; entreprise: string; ville: string | null; debut: string; fin: string | null };

/** « Modifier le profil » (section 5.8). */
export function FormulaireProfil({
  moi,
  ecoles,
  experiences: experiencesInitiales,
  secteurs,
  cvDepose: cvDeposeInitial,
}: {
  moi: Profil;
  ecoles: { id: string; nom: string; ville: string | null }[];
  experiences: Experience[];
  secteurs: Secteur[];
  cvDepose: boolean;
}) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const [d, setD] = useState({
    prenom: moi.prenom,
    nom: moi.nom,
    pseudo: moi.pseudo,
    accroche: moi.accroche ?? "",
    titre: moi.titre ?? "",
    statut: moi.statut,
    formation: moi.formation ?? "",
    avatar_url: moi.avatar_url ?? "",
    mobilite_km: moi.mobilite_km,
    regions_acceptees: moi.regions_acceptees,
    teletravail_ok: moi.teletravail_ok,
    recherche_contrats: moi.recherche_contrats,
    rythme: moi.rythme ?? "",
    disponibilite: moi.disponibilite ?? "",
    secteurs: moi.secteurs,
    competences: moi.competences.join(", "),
    github_pseudo: moi.github_pseudo ?? "",
    portfolio_url: moi.portfolio_url ?? "",
    cv_url: moi.cv_url?.startsWith("https://") ? moi.cv_url : "",
    visible_recruteurs: moi.visible_recruteurs,
    afficher_en_ligne: moi.afficher_en_ligne,
    lecture_auto: moi.lecture_auto,
    ecole_id: moi.ecole_id ?? "",
  });
  const [commune, setCommune] = useState<Commune | null>(
    moi.commune_insee && moi.lat !== null && moi.lng !== null
      ? { commune_insee: moi.commune_insee, commune_nom: moi.commune_nom ?? "", code_postal: moi.code_postal ?? "", departement: moi.departement ?? "", region: moi.region ?? "", lat: moi.lat, lng: moi.lng }
      : null,
  );
  const [cvChemin, setCvChemin] = useState<string | null>(cvDeposeInitial ? `${moi.id}/cv.pdf` : null);
  const [experiences, setExperiences] = useState(experiencesInitiales);
  const [nouvelle, setNouvelle] = useState({ poste: "", entreprise: "", ville: "", debut: "", fin: "", technologies: "" });
  const photo = useRef<HTMLInputElement>(null);
  const fichierCv = useRef<HTMLInputElement>(null);
  const maj = <K extends keyof typeof d>(cle: K, valeur: (typeof d)[K]) => setD((x) => ({ ...x, [cle]: valeur }));
  const basculer = (cle: "regions_acceptees" | "recherche_contrats" | "secteurs", valeur: string, max = 99) =>
    setD((x) => {
      const liste = x[cle] as string[];
      return { ...x, [cle]: liste.includes(valeur) ? liste.filter((v) => v !== valeur) : liste.length < max ? [...liste, valeur] : liste };
    });

  async function envoyerPhoto(fichier: File) {
    try {
      const img = await preparerImage(fichier);
      const supabase = creerClientNavigateur();
      const chemin = `${moi.id}/avatar-${Date.now()}.webp`;
      const { error } = await supabase.storage.from("medias").upload(chemin, img.fichier, { contentType: "image/webp" });
      if (error) throw error;
      maj("avatar_url", supabase.storage.from("medias").getPublicUrl(chemin).data.publicUrl);
      toast("Photo prête : pense à enregistrer.");
    } catch {
      toast.error("Photo non envoyée.");
    }
  }

  async function envoyerCv(fichier: File) {
    if (fichier.type !== "application/pdf") return void toast.error("Le CV doit être un PDF.");
    if (fichier.size > 5 * 1024 * 1024) return void toast.error("CV trop lourd (5 Mo maximum).");
    const supabase = creerClientNavigateur();
    const chemin = `${moi.id}/cv.pdf`;
    const { error } = await supabase.storage.from("cv").upload(chemin, fichier, { contentType: "application/pdf", upsert: true });
    if (error) return void toast.error("CV non envoyé.");
    setCvChemin(chemin);
    toast("CV déposé : pense à enregistrer.");
  }

  function enregistrer() {
    demarrer(async () => {
      const donnees: DonneesProfil = {
        ...d,
        competences: d.competences.split(",").map((c) => c.trim()).filter(Boolean),
        commune_insee: commune?.commune_insee ?? "",
        commune_nom: commune?.commune_nom ?? "",
        code_postal: commune?.code_postal ?? "",
        departement: commune?.departement ?? "",
        region: commune?.region ?? "",
        lat: commune?.lat ?? null,
        lng: commune?.lng ?? null,
        cv_chemin: cvChemin ?? "",
        cv_url: d.cv_url || null,
      } as DonneesProfil;
      // Le CV de démo statique (/demo/cv/…) est conservé tel quel.
      if (moi.cv_url && !moi.cv_url.startsWith("https://") && !d.cv_url) delete (donnees as Record<string, unknown>).cv_url;
      const r = await mettreAJourProfil(donnees);
      if (!r.ok) return void toast.error(r.erreur);
      toast.success("Profil enregistré");
      router.push(`/in/${d.pseudo}`);
      router.refresh();
    });
  }

  const section = "space-y-3 border-b border-border bg-white px-4 py-5 md:rounded-xl md:border";
  const titreSection = "text-[15px] font-semibold";
  const libelle = "mb-1.5 block text-[13px] font-medium text-gris-600";
  const puce = (actif: boolean) => cn("min-h-9 rounded-full border px-3 text-[13px]", actif ? "border-noir bg-noir text-white" : "border-border bg-white text-gris-600");

  return (
    <div className="space-y-0 pb-28 md:space-y-3 md:pt-3">
      <section className={section}>
        <h2 className={titreSection}>Identité</h2>
        <div className="flex items-center gap-4">
          <Avatar profil={{ id: moi.id, prenom: d.prenom, nom: d.nom, avatar_url: d.avatar_url || null }} taille={72} />
          <input ref={photo} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && envoyerPhoto(e.target.files[0])} aria-label="Changer la photo" />
          <Button variant="outline" onClick={() => photo.current?.click()}>
            <Camera className="size-4" aria-hidden /> Changer la photo
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className={libelle}>Prénom</span>
            <Input value={d.prenom} onChange={(e) => maj("prenom", e.target.value)} />
          </label>
          <label>
            <span className={libelle}>Nom</span>
            <Input value={d.nom} onChange={(e) => maj("nom", e.target.value)} />
          </label>
        </div>
        <label className="block">
          <span className={libelle}>Pseudo</span>
          <Input value={d.pseudo} onChange={(e) => maj("pseudo", e.target.value.toLowerCase())} className="font-mono" />
        </label>
        <label className="block">
          <span className={libelle}>Accroche (une phrase)</span>
          <Input value={d.accroche} maxLength={160} onChange={(e) => maj("accroche", e.target.value)} placeholder="Je casse des applis web pour apprendre à les protéger." />
        </label>
        <label className="block">
          <span className={libelle}>Titre</span>
          <Input value={d.titre} maxLength={120} onChange={(e) => maj("titre", e.target.value)} placeholder="Étudiante en cybersécurité" />
        </label>
        {moi.type === "membre" && (
          <div className="flex gap-2">
            {(["etudiant", "pro"] as const).map((s) => (
              <button key={s} type="button" aria-pressed={d.statut === s} onClick={() => maj("statut", s)} className={puce(d.statut === s)}>
                {s === "etudiant" ? "Étudiant" : "En poste"}
              </button>
            ))}
          </div>
        )}
      </section>

      {moi.type === "membre" && (
        <section className={section}>
          <h2 className={titreSection}>École</h2>
          <label className="block">
            <span className={libelle}>École (elle confirmera que tu en fais partie)</span>
            <select value={d.ecole_id} onChange={(e) => maj("ecole_id", e.target.value)} className="h-11 w-full rounded-xl border border-input bg-white px-3 text-[14px]">
              <option value="">Aucune</option>
              {ecoles.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nom}
                  {e.ville ? ` — ${e.ville}` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={libelle}>Formation</span>
            <Input value={d.formation} onChange={(e) => maj("formation", e.target.value)} placeholder="Bachelor Cybersécurité" />
          </label>
          {moi.eleve_verifie && d.ecole_id === moi.ecole_id && <p className="text-[13px] text-gris-500">✓ Élève vérifié par ton école.</p>}
          {d.ecole_id && d.ecole_id !== (moi.ecole_id ?? "") && <p className="text-[13px] text-gris-500">L&apos;école recevra une demande de certification.</p>}
        </section>
      )}

      <section className={section}>
        <h2 className={titreSection}>Commune et mobilité</h2>
        <ChampCommune valeur={commune} onChange={setCommune} placeholder="Ta commune" />
        {commune && (
          <p className="text-[12.5px] text-gris-500">
            {commune.commune_nom} · {commune.code_postal} · {commune.departement} · {commune.region}
          </p>
        )}
        <label className="block">
          <span className={libelle}>Rayon de mobilité : {d.mobilite_km} km</span>
          <input type="range" min={0} max={300} step={10} value={d.mobilite_km} onChange={(e) => maj("mobilite_km", Number(e.target.value))} className="w-full accent-[#0a0a0a]" />
        </label>
        <div>
          <span className={libelle}>Régions acceptées (même hors du rayon)</span>
          <div className="flex flex-wrap gap-2">
            {REGIONS.map((r) => (
              <button key={r} type="button" aria-pressed={d.regions_acceptees.includes(r)} onClick={() => basculer("regions_acceptees", r)} className={puce(d.regions_acceptees.includes(r))}>
                {r}
              </button>
            ))}
          </div>
        </div>
        <label className="flex min-h-11 items-center justify-between text-[14px]">
          Télétravail accepté
          <Interrupteur actif={d.teletravail_ok} onChange={(v) => maj("teletravail_ok", v)} libelle="Télétravail accepté" />
        </label>
      </section>

      {moi.type === "membre" && (
        <section className={section}>
          <h2 className={titreSection}>Ce que je recherche</h2>
          <div className="flex gap-2">
            {(["alternance", "stage", "cdi"] as const).map((c) => (
              <button key={c} type="button" aria-pressed={d.recherche_contrats.includes(c)} onClick={() => basculer("recherche_contrats", c)} className={puce(d.recherche_contrats.includes(c))}>
                {c === "alternance" ? "Alternance" : c === "stage" ? "Stage" : "CDI"}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className={libelle}>Rythme</span>
              <Input value={d.rythme} onChange={(e) => maj("rythme", e.target.value)} placeholder="3 sem. / 1 sem." />
            </label>
            <label>
              <span className={libelle}>Disponible le</span>
              <Input type="date" value={d.disponibilite} onChange={(e) => maj("disponibilite", e.target.value)} />
            </label>
          </div>
        </section>
      )}

      <section className={section}>
        <h2 className={titreSection}>Secteurs (3 maximum) et compétences</h2>
        <div className="flex flex-wrap gap-2">
          {secteurs.map((s) => (
            <button key={s.code} type="button" aria-pressed={d.secteurs.includes(s.code)} onClick={() => basculer("secteurs", s.code, 3)} className={puce(d.secteurs.includes(s.code))}>
              {s.nom}
            </button>
          ))}
        </div>
        <label className="block">
          <span className={libelle}>Compétences (séparées par des virgules)</span>
          <Input value={d.competences} onChange={(e) => maj("competences", e.target.value)} placeholder="Python, Linux, Docker" />
        </label>
      </section>

      <section className={section} id="cv">
        <h2 className={titreSection}>GitHub, portfolio et CV</h2>
        <label className="block">
          <span className={libelle}>Pseudo GitHub</span>
          <Input value={d.github_pseudo} onChange={(e) => maj("github_pseudo", e.target.value)} className="font-mono" placeholder="mon-pseudo" />
        </label>
        <label className="block">
          <span className={libelle}>Portfolio</span>
          <Input value={d.portfolio_url} onChange={(e) => maj("portfolio_url", e.target.value)} placeholder="https://…" />
        </label>
        <div>
          <span className={libelle}>CV : un PDF de 5 Mo maximum (envoyé seulement aux recruteurs des offres où tu postules), ou un lien</span>
          <input ref={fichierCv} type="file" accept="application/pdf" hidden onChange={(e) => e.target.files?.[0] && envoyerCv(e.target.files[0])} aria-label="Déposer mon CV" />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => fichierCv.current?.click()}>
              <FileText className="size-4" aria-hidden /> {cvChemin ? "Remplacer le PDF" : "Déposer un PDF"}
            </Button>
            {cvChemin && (
              <button
                type="button"
                className="text-[13px] font-medium underline"
                onClick={async () => {
                  const r = await lienCvPrive(moi.id);
                  if (r.ok) window.open(r.donnees!.url, "_blank");
                  else toast.error(r.erreur);
                }}
              >
                Voir mon CV
              </button>
            )}
            {!cvChemin && moi.cv_url && !moi.cv_url.startsWith("https://") && <span className="text-[13px] text-gris-500">CV de démo en place</span>}
          </div>
          <Input value={d.cv_url} onChange={(e) => maj("cv_url", e.target.value)} placeholder="ou https://lien-vers-mon-cv" className="mt-2" />
        </div>
      </section>

      <section className={section}>
        <h2 className={titreSection}>Expériences</h2>
        <ul className="space-y-2">
          {experiences.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium">{x.poste}</p>
                <p className="truncate text-[12.5px] text-gris-500">
                  {x.entreprise} · {moisCourt(x.debut)} – {x.fin ? moisCourt(x.fin) : "aujourd'hui"}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Supprimer ${x.poste}`}
                onClick={() =>
                  demarrer(async () => {
                    const r = await supprimerExperience(x.id);
                    if (!r.ok) return void toast.error(r.erreur);
                    setExperiences((l) => l.filter((e) => e.id !== x.id));
                  })
                }
                className="flex size-9 items-center justify-center rounded-full hover:bg-gris-100"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <div className="space-y-2 rounded-xl bg-gris-50 p-3">
          <div className="grid grid-cols-2 gap-2">
            <Input value={nouvelle.poste} onChange={(e) => setNouvelle({ ...nouvelle, poste: e.target.value })} placeholder="Poste" aria-label="Poste" />
            <Input value={nouvelle.entreprise} onChange={(e) => setNouvelle({ ...nouvelle, entreprise: e.target.value })} placeholder="Entreprise" aria-label="Entreprise" />
            <Input value={nouvelle.ville} onChange={(e) => setNouvelle({ ...nouvelle, ville: e.target.value })} placeholder="Ville" aria-label="Ville" />
            <Input value={nouvelle.technologies} onChange={(e) => setNouvelle({ ...nouvelle, technologies: e.target.value })} placeholder="Technologies" aria-label="Technologies" />
            <label className="text-[12px] text-gris-500">
              Début
              <Input type="date" value={nouvelle.debut} onChange={(e) => setNouvelle({ ...nouvelle, debut: e.target.value })} />
            </label>
            <label className="text-[12px] text-gris-500">
              Fin (vide = en cours)
              <Input type="date" value={nouvelle.fin} onChange={(e) => setNouvelle({ ...nouvelle, fin: e.target.value })} />
            </label>
          </div>
          <Button
            variant="outline"
            onClick={() =>
              demarrer(async () => {
                const r = await ajouterExperience({ ...nouvelle, technologies: nouvelle.technologies.split(",").map((t) => t.trim()).filter(Boolean), description: null });
                if (!r.ok) return void toast.error(r.erreur);
                setExperiences((l) => [{ id: r.donnees!.id, poste: nouvelle.poste, entreprise: nouvelle.entreprise, ville: nouvelle.ville, debut: nouvelle.debut, fin: nouvelle.fin || null }, ...l]);
                setNouvelle({ poste: "", entreprise: "", ville: "", debut: "", fin: "", technologies: "" });
              })
            }
          >
            <Plus className="size-4" aria-hidden /> Ajouter l&apos;expérience
          </Button>
        </div>
      </section>

      <section className={section}>
        <h2 className={titreSection}>Confidentialité</h2>
        <label className="flex min-h-11 items-center justify-between gap-3 text-[14px]">
          <span>
            Profil visible des recruteurs
            <span className="block text-[12.5px] text-gris-500">Tu apparais dans « Chercher des talents ».</span>
          </span>
          <Interrupteur actif={d.visible_recruteurs} onChange={(v) => maj("visible_recruteurs", v)} libelle="Profil visible des recruteurs" />
        </label>
        <label className="flex min-h-11 items-center justify-between gap-3 text-[14px]">
          Statut en ligne affiché
          <Interrupteur actif={d.afficher_en_ligne} onChange={(v) => maj("afficher_en_ligne", v)} libelle="Statut en ligne affiché" />
        </label>
        <label className="flex min-h-11 items-center justify-between gap-3 text-[14px]">
          Lecture automatique des vidéos
          <Interrupteur actif={d.lecture_auto} onChange={(v) => maj("lecture_auto", v)} libelle="Lecture automatique des vidéos" />
        </label>
      </section>

      <div className="fixed inset-x-0 bottom-[72px] z-30 border-t border-border bg-white/95 px-4 py-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:px-0">
        <Button className="w-full" onClick={enregistrer} disabled={enCours}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </div>
    </div>
  );
}

function Interrupteur({ actif, onChange, libelle }: { actif: boolean; onChange: (v: boolean) => void; libelle: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={actif}
      aria-label={libelle}
      onClick={() => onChange(!actif)}
      className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", actif ? "bg-noir" : "bg-gris-200")}
    >
      <span className={cn("absolute top-1 size-5 rounded-full bg-white transition-transform", actif ? "translate-x-6" : "translate-x-1")} />
    </button>
  );
}
