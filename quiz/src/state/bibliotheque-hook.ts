import { useSyncExternalStore } from "react";
import { lireBibliotheque, sAbonner } from "../lib/bibliotheque";
import type { Quiz } from "../types/quiz";

/** Liste des quiz, mise à jour automatiquement quand la bibliothèque change. */
export function useBibliotheque(): Quiz[] {
  return useSyncExternalStore(sAbonner, lireBibliotheque, lireBibliotheque);
}
