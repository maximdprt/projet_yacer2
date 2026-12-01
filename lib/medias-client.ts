"use client";
// Préparation des médias dans le navigateur, avant l'envoi (section 3) :
// - images converties en WebP, 2 000 px de large au maximum ;
// - vidéos MP4 de 60 secondes et 50 Mo au maximum, avec une image de couverture.

export const LARGEUR_MAX = 2000;
export const DUREE_VIDEO_MAX = 60;
export const TAILLE_VIDEO_MAX = 50 * 1024 * 1024;

export type MediaPrepare = {
  cle: string;
  type: "image" | "video" | "gif";
  fichier: Blob;
  extension: "webp" | "mp4" | "gif";
  apercu: string; // URL locale (blob:) pour l'aperçu
  couverture?: Blob;
  largeur: number;
  hauteur: number;
  duree?: number;
};

function canvasVersWebp(canvas: HTMLCanvasElement, qualite = 0.85): Promise<Blob> {
  return new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error("Conversion impossible"))), "image/webp", qualite));
}

/** Image → WebP, redimensionnée à 2 000 px de large au maximum. */
export async function preparerImage(fichier: File): Promise<MediaPrepare> {
  const bitmap = await createImageBitmap(fichier);
  const echelle = Math.min(1, LARGEUR_MAX / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * echelle);
  canvas.height = Math.round(bitmap.height * echelle);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const webp = await canvasVersWebp(canvas);
  return { cle: crypto.randomUUID(), type: "image", fichier: webp, extension: "webp", apercu: URL.createObjectURL(webp), largeur: canvas.width, hauteur: canvas.height };
}

/** GIF gardé tel quel (l'animation serait perdue en WebP fixe). */
export async function preparerGif(fichier: File): Promise<MediaPrepare> {
  if (fichier.size > 15 * 1024 * 1024) throw new Error("GIF trop lourd (15 Mo maximum).");
  const bitmap = await createImageBitmap(fichier);
  return { cle: crypto.randomUUID(), type: "gif", fichier, extension: "gif", apercu: URL.createObjectURL(fichier), largeur: bitmap.width, hauteur: bitmap.height };
}

/** Vidéo MP4 : contrôle de la durée et du poids, puis couverture prise à 0,5 s. */
export async function preparerVideo(fichier: File): Promise<MediaPrepare> {
  if (fichier.type !== "video/mp4") throw new Error("La vidéo doit être au format MP4.");
  if (fichier.size > TAILLE_VIDEO_MAX) throw new Error("Vidéo trop lourde (50 Mo maximum).");
  const url = URL.createObjectURL(fichier);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  await new Promise<void>((ok, ko) => {
    video.onloadedmetadata = () => ok();
    video.onerror = () => ko(new Error("Vidéo illisible."));
  });
  if (video.duration > DUREE_VIDEO_MAX + 0.5) {
    URL.revokeObjectURL(url);
    throw new Error(`Vidéo trop longue (${Math.round(video.duration)} s) : 60 secondes maximum.`);
  }
  video.currentTime = Math.min(0.5, video.duration / 2);
  await new Promise<void>((ok) => (video.onseeked = () => ok()));
  const echelle = Math.min(1, 1080 / video.videoWidth);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * echelle);
  canvas.height = Math.round(video.videoHeight * echelle);
  canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
  const couverture = await canvasVersWebp(canvas, 0.8);
  return {
    cle: crypto.randomUUID(),
    type: "video",
    fichier,
    extension: "mp4",
    apercu: url,
    couverture,
    largeur: video.videoWidth,
    hauteur: video.videoHeight,
    duree: Math.round(video.duration * 10) / 10,
  };
}
