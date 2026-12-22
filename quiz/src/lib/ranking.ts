export interface LigneClassement {
  id: string;
  nom: string;
  score: number;
  /** Rang « compétition » : deux ex æquo partagent le même rang (1, 1, 3…). */
  rang: number;
  exAequo: boolean;
}

/** Classe les participants par score décroissant. Les égalités donnent un rang partagé. */
export function classer(entrees: { id: string; nom: string; score: number }[]): LigneClassement[] {
  const tries = [...entrees].sort((a, b) => b.score - a.score || a.nom.localeCompare(b.nom, "fr"));
  return tries.map((e) => {
    const rang = tries.findIndex((x) => x.score === e.score) + 1;
    const exAequo = tries.filter((x) => x.score === e.score).length > 1;
    return { ...e, rang, exAequo };
  });
}

/** Les trois premières places (podium), ex æquo inclus. */
export function podium(lignes: LigneClassement[]): LigneClassement[] {
  return lignes.filter((l) => l.rang <= 3);
}
