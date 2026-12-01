"use client";
import { useEffect, useRef, useState } from "react";
import { chargerFil, type FiltresFil } from "@/lib/actions/posts";
import { CartePost } from "@/components/post/carte-post";
import type { PostDetail } from "@/lib/types";

/**
 * Fil vertical : 10 posts à la fois, la suite se charge en approchant de la fin
 * (un repère invisible observé 800 px avant le bas). Ordre chronologique.
 */
export function FilInfini({
  initiaux,
  filtres,
  moiId,
  nomsSecteurs,
  contexte,
  lectureAuto,
  vide,
}: {
  initiaux: PostDetail[];
  filtres: FiltresFil;
  moiId: string | null;
  nomsSecteurs: Record<string, string>;
  contexte: string;
  lectureAuto: boolean;
  vide: React.ReactNode;
}) {
  const [posts, setPosts] = useState(initiaux);
  const [fini, setFini] = useState(initiaux.length < 10);
  const [charge, setCharge] = useState(false);
  const repere = useRef<HTMLDivElement>(null);
  const cleFiltres = JSON.stringify(filtres);

  // Nouveaux filtres → on repart des posts rendus par le serveur (mise à jour pendant le rendu,
  // recommandée par React plutôt qu'un effet : https://react.dev/learn/you-might-not-need-an-effect).
  const [source, setSource] = useState({ initiaux, cleFiltres });
  if (source.initiaux !== initiaux || source.cleFiltres !== cleFiltres) {
    setSource({ initiaux, cleFiltres });
    setPosts(initiaux);
    setFini(initiaux.length < 10);
  }

  useEffect(() => {
    const el = repere.current;
    if (!el || fini) return;
    const observateur = new IntersectionObserver(
      async ([entree]) => {
        if (!entree.isIntersecting || charge) return;
        setCharge(true);
        const dernier = posts[posts.length - 1];
        const suite = await chargerFil({ ...filtres, curseur: dernier?.created_at ?? null });
        setPosts((p) => [...p, ...suite.filter((s) => !p.some((x) => x.id === s.id))]);
        if (suite.length < 10) setFini(true);
        setCharge(false);
      },
      { rootMargin: "800px 0px" },
    );
    observateur.observe(el);
    return () => observateur.disconnect();
  }, [posts, fini, charge, filtres]);

  if (posts.length === 0) return <>{vide}</>;

  return (
    <div className="space-y-0 md:space-y-3">
      {posts.map((p) => (
        <CartePost key={p.id} post={p} moiId={moiId} nomsSecteurs={nomsSecteurs} contexte={contexte} lectureAuto={lectureAuto} />
      ))}
      <div ref={repere} aria-hidden className="h-px" />
      {charge && <p className="py-6 text-center text-[13px] text-gris-500">Chargement…</p>}
      {fini && <p className="py-8 text-center text-[13px] text-gris-400">Tu es à jour ✓</p>}
    </div>
  );
}
