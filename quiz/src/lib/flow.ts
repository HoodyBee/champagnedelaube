import type { NumeroManche, Quiz } from "../types/quiz";

/**
 * Déroulé d'une partie. Les deux modes (animateur et multijoueur) parcourent
 * exactement la même liste d'étapes ; seule la façon de les piloter change.
 */
export type Etape =
  | { genre: "cuvee"; manche: NumeroManche }
  | { genre: "degustation"; manche: NumeroManche }
  | { genre: "question"; manche: NumeroManche; index: 0 | 1 | 2 }
  | { genre: "correction"; manche: NumeroManche; index: 0 | 1 | 2 }
  | { genre: "classement"; manche: NumeroManche }
  | { genre: "final" }
  | { genre: "podium" }
  | { genre: "fin" };

export function construireEtapes(quiz: Quiz): Etape[] {
  const etapes: Etape[] = [];
  for (const m of quiz.manches) {
    if (!m.actif) continue;
    etapes.push({ genre: "cuvee", manche: m.numero });
    etapes.push({ genre: "degustation", manche: m.numero });
    for (const index of [0, 1, 2] as const) {
      etapes.push({ genre: "question", manche: m.numero, index });
      etapes.push({ genre: "correction", manche: m.numero, index });
    }
    etapes.push({ genre: "classement", manche: m.numero });
  }
  etapes.push({ genre: "final" }, { genre: "podium" }, { genre: "fin" });
  return etapes;
}

export function estQuestion(e: Etape): e is Extract<Etape, { genre: "question" }> {
  return e.genre === "question";
}

/** Libellé court affiché en haut de l'écran (« Manche 2 · Question 1 sur 3 »). */
export function libelleEtape(e: Etape): string {
  switch (e.genre) {
    case "cuvee":
      return `Manche ${e.manche} · Présentation de la cuvée`;
    case "degustation":
      return `Manche ${e.manche} · Dégustation`;
    case "question":
      return `Manche ${e.manche} · Question ${e.index + 1} sur 3`;
    case "correction":
      return `Manche ${e.manche} · Correction ${e.index + 1} sur 3`;
    case "classement":
      return `Manche ${e.manche} · Classement intermédiaire`;
    case "final":
      return "Classement final";
    case "podium":
      return "Podium";
    case "fin":
      return "Merci";
  }
}

/** Nombre d'étapes avant le début du jeu : utile pour les barres de progression. */
export function progression(etapes: Etape[], index: number): number {
  return etapes.length <= 1 ? 1 : Math.min(index / (etapes.length - 1), 1);
}
