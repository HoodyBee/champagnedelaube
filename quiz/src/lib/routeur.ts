import { useSyncExternalStore } from "react";

/** Routage par hash (#/…) : aucune réécriture d'URL n'est nécessaire chez l'hébergeur. */
function lire(): string {
  const h = window.location.hash.replace(/^#/, "");
  return h.startsWith("/") ? h : "/";
}

function abonner(f: () => void) {
  window.addEventListener("hashchange", f);
  return () => window.removeEventListener("hashchange", f);
}

export function useChemin(): { chemin: string; segments: string[] } {
  const chemin = useSyncExternalStore(abonner, lire, () => "/");
  const segments = chemin.split("/").filter(Boolean).map((s) => decodeURIComponent(s));
  return { chemin, segments };
}

export function naviguer(chemin: string) {
  window.location.hash = chemin;
}

/** Adresse complète pour le QR code et les liens partagés. */
export function urlPourChemin(chemin: string): string {
  const base = window.location.href.split("#")[0];
  return `${base}#${chemin}`;
}
