import { getVignerons } from "@/sanity/content";

/**
 * La sélection est-elle encore vide (aucune fiche vigneron publiée dans le Studio) ?
 * Tant que c'est le cas, les liens « notre sélection » des textes mènent aux dégustations privées,
 * et les boutons « Notre sélection » placés à côté d'un bouton « Dégustations » sont masqués.
 * Dès la première fiche publiée, tout revient automatiquement.
 */
export async function selectionVide(): Promise<boolean> {
  return (await getVignerons("fr")).length === 0;
}
