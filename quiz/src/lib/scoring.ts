import type { Bareme, Chrono } from "../types/quiz";

/** Marge de tolérance (ms) accordée au réseau pour les réponses en multijoueur. */
export const MARGE_RESEAU_MS = 1500;

/**
 * Points d'une réponse.
 * - Mauvaise réponse ou absence de réponse : 0 point.
 * - Bonne réponse sans bonus de rapidité : pointsMax.
 * - Bonne réponse avec bonus de rapidité : pointsMax × (1 − ½ × temps écoulé / chrono).
 *   Réponse immédiate = pointsMax ; réponse au dernier instant = la moitié de pointsMax.
 */
export function pointsPourReponse(params: {
  bonne: boolean;
  tempsMs: number;
  chrono: Chrono;
  bareme: Bareme;
}): number {
  const { bonne, tempsMs, chrono, bareme } = params;
  if (!bonne) return 0;
  if (!bareme.bonusRapidite) return bareme.pointsMax;
  const ratio = Math.min(Math.max(tempsMs / (chrono * 1000), 0), 1);
  return Math.round(bareme.pointsMax * (1 - ratio / 2));
}

/** Une réponse n'est acceptée que pendant le temps imparti (plus une petite marge réseau). */
export function reponseDansLeDelai(tempsMs: number, chrono: Chrono): boolean {
  return tempsMs >= 0 && tempsMs <= chrono * 1000 + MARGE_RESEAU_MS;
}
