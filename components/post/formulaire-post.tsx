"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Reorder } from "framer-motion";
import { toast } from "sonner";
import { FolderGit2, Globe, Hash, ImagePlus, Users, X } from "lucide-react";
import { creerPost } from "@/lib/actions/posts";
import { creerClientNavigateur } from "@/lib/supabase/navigateur";
import { preparerGif, preparerImage, preparerVideo, type MediaPrepare } from "@/lib/medias-client";
import { Avatar } from "@/components/avatar";
import { cn } from "@/lib/utils";

/**
 * Créer un post (section 5.4) : texte obligatoire (3 000 caractères), jusqu'à 10 images,
 * ou 1 vidéo de 60 s, ou un GIF ; réordonner en faisant glisser ; lien GitHub, secteur, hashtags.
 */
export function FormulairePost({
  moi,
  secteurs,
}: {
  moi: { id: string; prenom: string; nom: string; avatar_url: string | null };
  secteurs: { code: string; nom: string }[];
}) {
  const router = useRouter();
  const entree = useRef<HTMLInputElement>(null);
  const [texte, setTexte] = useState("");
  const [visibilite, setVisibilite] = useState<"public" | "abonnes">("public");
  const [medias, setMedias] = useState<MediaPrepare[]>([]);
  const [github, setGithub] = useState("");
  const [secteur, setSecteur] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [preparation, setPreparation] = useState(false);
  const [envoi, setEnvoi] = useState<string | null>(null);

  const githubValide = !github || /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\/?$/.test(github.trim());
  const peutPublier = texte.trim().length > 0 && texte.length <= 3000 && githubValide && !envoi && !preparation;

  async function ajouter(fichiers: FileList | null) {
    if (!fichiers?.length) return;
    setPreparation(true);
    try {
      const nouveaux: MediaPrepare[] = [];
      for (const f of Array.from(fichiers)) {
        const actuels = [...medias, ...nouveaux];
        const aVideoOuGif = actuels.some((m) => m.type !== "image");
        if (f.type.startsWith("video/")) {
          if (actuels.length) throw new Error("Une vidéo se publie seule (sans image ni autre vidéo).");
          nouveaux.push(await preparerVideo(f));
        } else if (f.type === "image/gif") {
          if (actuels.length) throw new Error("Un GIF se publie seul.");
          nouveaux.push(await preparerGif(f));
        } else if (f.type.startsWith("image/")) {
          if (aVideoOuGif) throw new Error("Pas d'image avec une vidéo ou un GIF.");
          if (actuels.length >= 10) throw new Error("10 images maximum.");
          nouveaux.push(await preparerImage(f));
        } else {
          throw new Error("Format non pris en charge.");
        }
      }
      setMedias((m) => [...m, ...nouveaux]);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPreparation(false);
      if (entree.current) entree.current.value = "";
    }
  }

  async function publier() {
    if (!peutPublier) return;
    setEnvoi("Envoi des médias…");
    const supabase = creerClientNavigateur();
    try {
      const envoyes = [];
      for (const [i, m] of medias.entries()) {
        setEnvoi(`Envoi des médias… ${i + 1}/${medias.length}`);
        const chemin = `${moi.id}/${m.cle}.${m.extension}`;
        const { error } = await supabase.storage.from("medias").upload(chemin, m.fichier, {
          contentType: m.extension === "mp4" ? "video/mp4" : m.extension === "gif" ? "image/gif" : "image/webp",
        });
        if (error) throw new Error("Un média n'a pas pu être envoyé.");
        let couverture: string | null = null;
        if (m.couverture) {
          couverture = `${moi.id}/${m.cle}-couverture.webp`;
          await supabase.storage.from("medias").upload(couverture, m.couverture, { contentType: "image/webp" });
        }
        envoyes.push({ type: m.type, chemin, couverture_chemin: couverture, largeur: m.largeur, hauteur: m.hauteur, duree_s: m.duree ?? null });
      }
      setEnvoi("Publication…");
      const r = await creerPost({
        texte,
        visibilite,
        github_url: github.trim(),
        secteur,
        hashtags: hashtags.split(/[\s,]+/).map((h) => h.replace(/^#/, "")).filter(Boolean),
        medias: envoyes,
      });
      if (!r.ok) throw new Error(r.erreur);
      toast.success("Post publié !");
      router.push("/accueil");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
      setEnvoi(null);
    }
  }

  return (
    <div className="min-h-dvh bg-white">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-white px-3">
        <button type="button" onClick={() => router.back()} className="min-h-11 px-2 text-[15px] text-gris-600 hover:text-noir">
          Annuler
        </button>
        <h1 className="text-[16px] font-semibold">Nouveau post</h1>
        <button
          type="button"
          onClick={publier}
          disabled={!peutPublier}
          className="h-9 rounded-full bg-noir px-4 text-[14px] font-semibold text-white disabled:opacity-35"
        >
          {envoi ? "…" : "Publier"}
        </button>
      </header>

      <div className="mx-auto max-w-[600px] px-4 pb-16 pt-4">
        {/* Auteur et visibilité */}
        <div className="flex items-center gap-3">
          <Avatar profil={moi} taille={44} />
          <div>
            <p className="text-[15px] font-semibold">
              {moi.prenom} {moi.nom}
            </p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {(
                [
                  ["public", "Visible par tout le monde", Globe],
                  ["abonnes", "Abonnés seulement", Users],
                ] as const
              ).map(([v, libelle, Icone]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={visibilite === v}
                  onClick={() => setVisibilite(v)}
                  className={cn("inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[12.5px] font-medium", visibilite === v ? "border-noir bg-noir text-white" : "border-border text-gris-600")}
                >
                  <Icone className="size-3.5" aria-hidden /> {libelle}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Texte */}
        <label className="mt-4 block">
          <span className="sr-only">Texte du post</span>
          <textarea
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            placeholder="Raconte ton projet : ce que tu as fait, ce que tu as appris…"
            rows={6}
            maxLength={3000}
            className="w-full resize-none border-0 text-[16px] leading-relaxed outline-none placeholder:text-gris-400"
          />
          <span className={cn("block text-right font-mono text-[11.5px]", texte.length > 2900 ? "text-noir" : "text-gris-400")}>{texte.length}/3000</span>
        </label>

        {/* Médias, réordonnables */}
        {medias.length > 0 && (
          <Reorder.Group axis="x" values={medias} onReorder={setMedias} className="mt-2 flex gap-2 overflow-x-auto pb-2 sans-barre" aria-label="Médias (fais glisser pour réordonner)">
            {medias.map((m, i) => (
              <Reorder.Item key={m.cle} value={m} className="relative h-40 w-32 shrink-0 cursor-grab overflow-hidden rounded-[14px] bg-noir active:cursor-grabbing">
                {m.type === "video" ? (
                  <video src={m.apercu} muted playsInline className="size-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.apercu} alt="" className="pointer-events-none size-full object-cover" draggable={false} />
                )}
                <span className="absolute left-1.5 top-1.5 rounded-full bg-black/60 px-1.5 font-mono text-[11px] text-white">
                  {m.type === "video" ? `${Math.round(m.duree ?? 0)} s` : i + 1}
                </span>
                <button
                  type="button"
                  onClick={() => setMedias((liste) => liste.filter((x) => x.cle !== m.cle))}
                  aria-label="Retirer ce média"
                  className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-black/60 text-white"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </Reorder.Item>
            ))}
          </Reorder.Group>
        )}

        <input ref={entree} type="file" accept="image/*,video/mp4" multiple hidden onChange={(e) => ajouter(e.target.files)} aria-label="Ajouter des médias" />
        <button
          type="button"
          onClick={() => entree.current?.click()}
          disabled={preparation || medias.some((m) => m.type !== "image") || medias.length >= 10}
          className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-dashed border-gris-400 text-[14px] font-medium text-gris-600 hover:border-noir hover:text-noir disabled:opacity-40"
        >
          <ImagePlus className="size-5" aria-hidden />
          {preparation ? "Préparation…" : "Photos (10 max), une vidéo (60 s) ou un GIF"}
        </button>

        {/* Bloc de champs */}
        <div className="mt-5 divide-y divide-border rounded-[14px] border border-border">
          <label className="flex items-center gap-3 px-3.5">
            <FolderGit2 className="size-4 shrink-0 text-gris-500" aria-hidden />
            <span className="sr-only">Lien GitHub (facultatif)</span>
            <input
              value={github}
              onChange={(e) => setGithub(e.target.value)}
              placeholder="https://github.com/owner/repo (facultatif)"
              className="h-12 w-full bg-transparent font-mono text-[13px] outline-none"
              aria-invalid={!githubValide}
            />
          </label>
          <label className="flex items-center gap-3 px-3.5">
            <span className="size-2 shrink-0 rounded-full bg-accent" aria-hidden />
            <span className="sr-only">Secteur (facultatif)</span>
            <select value={secteur} onChange={(e) => setSecteur(e.target.value)} className="h-12 w-full bg-transparent text-[14px] outline-none">
              <option value="">Secteur (facultatif)</option>
              {secteurs.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.nom}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-3 px-3.5">
            <Hash className="size-4 shrink-0 text-gris-500" aria-hidden />
            <span className="sr-only">Hashtags</span>
            <input value={hashtags} onChange={(e) => setHashtags(e.target.value)} placeholder="Hashtags : rust gamedev" className="h-12 w-full bg-transparent text-[14px] outline-none" />
          </label>
        </div>
        {!githubValide && <p className="mt-2 text-[13px] text-destructive">Le lien doit avoir la forme https://github.com/owner/repo</p>}
        <p className="mt-3 text-[13px] leading-relaxed text-gris-500">
          Le secteur fait apparaître ton post dans le bon fil, et aide les recruteurs du secteur à trouver ton profil.
        </p>
        {envoi && <p className="mt-4 text-center text-[13px] font-medium">{envoi}</p>}
      </div>
    </div>
  );
}
