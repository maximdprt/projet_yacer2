"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Maximize2, Volume2, VolumeX } from "lucide-react";
import { urlMedia } from "@/lib/format";
import type { Media } from "@/lib/types";

/**
 * Le grand média d'un post dans le fil (coins de 14 px, environ 300 px de haut) :
 * - vidéo : démarre sans le son quand elle est visible à plus de 60 %, en pause sinon ;
 * - carrousel d'images (Embla) avec l'indicateur « 1/5 » ;
 * - GIF ou motion design.
 * Toucher le média ou le bouton ⤢ ouvre la vue plein écran.
 */
export function MediaPost({ medias, onOuvrir, lectureAuto = true }: { medias: Media[]; onOuvrir: (index: number) => void; lectureAuto?: boolean }) {
  if (!medias.length) return null;
  const premier = medias[0];
  return (
    <div className="relative mt-3 h-[300px] overflow-hidden rounded-[14px] bg-noir">
      {premier.type === "video" ? (
        <Video media={premier} onOuvrir={() => onOuvrir(0)} lectureAuto={lectureAuto} />
      ) : medias.length > 1 ? (
        <Carrousel medias={medias} onOuvrir={onOuvrir} />
      ) : (
        <button type="button" onClick={() => onOuvrir(0)} className="block size-full" aria-label="Ouvrir en plein écran">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlMedia(premier.chemin)!} alt="" className="size-full object-cover" loading="lazy" />
        </button>
      )}
      <button
        type="button"
        onClick={() => onOuvrir(0)}
        aria-label="Ouvrir en plein écran"
        className="absolute right-2.5 top-2.5 flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75"
      >
        <Maximize2 className="size-4" aria-hidden />
      </button>
    </div>
  );
}

function Video({ media, onOuvrir, lectureAuto }: { media: Media; onOuvrir: () => void; lectureAuto: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muet, setMuet] = useState(true);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!lectureAuto || reduit) return;
    const observateur = new IntersectionObserver(
      ([entree]) => {
        if (entree.intersectionRatio >= 0.6) void video.play().catch(() => {});
        else video.pause();
      },
      { threshold: [0, 0.6, 1] },
    );
    observateur.observe(video);
    return () => observateur.disconnect();
  }, [lectureAuto]);

  return (
    <>
      <video
        ref={ref}
        src={urlMedia(media.chemin)!}
        poster={urlMedia(media.couverture) ?? undefined}
        muted={muet}
        loop
        playsInline
        preload="metadata"
        onClick={onOuvrir}
        className="size-full cursor-pointer object-cover"
        aria-label="Vidéo du projet"
      />
      <button
        type="button"
        onClick={() => setMuet((m) => !m)}
        aria-label={muet ? "Activer le son" : "Couper le son"}
        className="absolute bottom-2.5 right-2.5 flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur"
      >
        {muet ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
      </button>
      {media.duree && (
        <span className="absolute bottom-3 left-3 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[11px] text-white">
          0:{String(Math.round(media.duree)).padStart(2, "0")}
        </span>
      )}
    </>
  );
}

function Carrousel({ medias, onOuvrir }: { medias: Media[]; onOuvrir: (index: number) => void }) {
  const [refEmbla, embla] = useEmblaCarousel({ loop: false });
  const [index, setIndex] = useState(0);
  const surSelection = useCallback(() => embla && setIndex(embla.selectedScrollSnap()), [embla]);
  useEffect(() => {
    if (!embla) return;
    embla.on("select", surSelection);
    return () => {
      embla.off("select", surSelection);
    };
  }, [embla, surSelection]);

  return (
    <>
      <div ref={refEmbla} className="size-full overflow-hidden">
        <div className="flex h-full">
          {medias.map((m, i) => (
            <button
              key={m.id}
              type="button"
              className="h-full min-w-0 shrink-0 grow-0 basis-full"
              onClick={() => onOuvrir(i)}
              aria-label={`Image ${i + 1} sur ${medias.length}, ouvrir en plein écran`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlMedia(m.chemin)!} alt="" className="size-full object-cover" loading="lazy" draggable={false} />
            </button>
          ))}
        </div>
      </div>
      <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-black/55 px-2 py-1 font-mono text-[11.5px] text-white">
        {index + 1}/{medias.length}
      </span>
      <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1">
        {medias.map((m, i) => (
          <span key={m.id} className={`size-1.5 rounded-full ${i === index ? "bg-white" : "bg-white/45"}`} />
        ))}
      </div>
    </>
  );
}
