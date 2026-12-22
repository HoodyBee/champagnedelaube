/**
 * Réduit une image importée (photo de domaine, de cuvée, de question) à 1 200 px
 * maximum, en JPEG, pour rester léger dans le stockage du navigateur.
 */
export async function imageVersDataUrl(fichier: File, largeurMax = 1200): Promise<string> {
  if (!fichier.type.startsWith("image/")) throw new Error("Ce fichier n'est pas une image.");
  const url = URL.createObjectURL(fichier);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Image illisible."));
      i.src = url;
    });
    const ratio = Math.min(1, largeurMax / img.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * ratio);
    canvas.height = Math.round(img.naturalHeight * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Impossible de traiter l'image.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
