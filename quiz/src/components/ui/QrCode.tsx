import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** QR code généré dans le navigateur (aucune adresse n'est envoyée à un service tiers). */
export function QrCode({ valeur, taille = 280 }: { valeur: string; taille?: number }) {
  const [image, setImage] = useState<string | null>(null);
  useEffect(() => {
    let annule = false;
    QRCode.toDataURL(valeur, { margin: 1, width: taille, color: { dark: "#211F1C", light: "#FFFFFF" } })
      .then((u) => !annule && setImage(u))
      .catch(() => !annule && setImage(null));
    return () => {
      annule = true;
    };
  }, [valeur, taille]);
  if (!image) return <div className="h-72 w-72 animate-pulse rounded-carte bg-beige" aria-label="QR code en préparation" />;
  return <img src={image} alt={`QR code pour rejoindre la partie : ${valeur}`} width={taille} height={taille} className="rounded-carte bg-blanc p-3" />;
}
