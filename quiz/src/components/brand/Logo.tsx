/**
 * Logo officiel Champagne de l'Aube (fichiers copiés du site, non retouchés).
 * Ne jamais recréer ni modifier le logo : seul le fichier officiel est affiché.
 */
export function Logo({ variante = "sans-terroirs", className = "h-40 w-40" }: { variante?: "bandeau" | "sans-terroirs" | "noir"; className?: string }) {
  const fichier = {
    bandeau: "logo-empile-carre-bandeau.png",
    "sans-terroirs": "logo-empile-sans-terroirs.png",
    noir: "logo-empile-carre-noir.png",
  }[variante];
  return (
    <img
      src={`${import.meta.env.BASE_URL}brand/logos/${fichier}`}
      alt="Champagne de l'Aube"
      className={`max-w-full select-none object-contain ${className}`}
      draggable={false}
    />
  );
}
