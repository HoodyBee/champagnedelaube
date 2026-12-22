// Modèle de données de l'application. Les noms de champs sont en français
// (comme dans le cahier des charges) : ils apparaissent tels quels dans les
// fichiers JSON que vous importez, exportez ou générez.

export type NumeroManche = 1 | 2 | 3;
export type Chrono = 10 | 20 | 30;
export type Difficulte = "facile" | "moyen" | "difficile";
export type IndexReponse = 0 | 1 | 2 | 3;

/** Lettres affichées pour les quatre réponses (A, B, C, D). */
export const LETTRES = ["A", "B", "C", "D"] as const;

/** Une question : intitulé, quatre réponses, une seule bonne réponse. */
export interface Question {
  id: string;
  intitule: string;
  reponses: [string, string, string, string];
  bonneReponse: IndexReponse;
  explication: string;
  chrono: Chrono;
  difficulte: Difficulte;
  /** Indice facultatif, affiché sur demande de l'animateur. */
  indice?: string;
  /** Image facultative : adresse https ou image importée (data URL). */
  image?: string;
  /**
   * Référence qui permet de vérifier la question (livre, site officiel, fiche
   * du domaine…). Obligatoire : une question sans source ne peut pas être validée.
   */
  source: string;
}

/** Présentation d'une cuvée, saisie par l'animateur. */
export interface Cuvee {
  nom: string;
  domaine: string;
  description: string;
  consigneDegustation: string;
  /** Photo facultative du domaine ou de la cuvée : adresse https ou image importée. */
  photo?: string;
}

export interface Manche {
  numero: NumeroManche;
  actif: boolean;
  cuvee: Cuvee;
  /** Exactement trois questions par manche. */
  questions: [Question, Question, Question];
}

export interface Bareme {
  /** Points pour une bonne réponse donnée immédiatement (jusqu'à 1 000). */
  pointsMax: number;
  /** Bonus de rapidité : plus la réponse est rapide, plus elle rapporte. */
  bonusRapidite: boolean;
}

export interface Quiz {
  id: string;
  titre: string;
  /** Vrai pour le jeu de démonstration (questions fictives). */
  demo: boolean;
  bareme: Bareme;
  manches: [Manche, Manche, Manche];
  misAJourLe: string;
}

/** Thèmes proposés par le générateur de questions. */
export const THEMES_GENERATEUR = [
  "Troyes",
  "Champagne",
  "Musique",
  "Gastronomie",
  "Histoire",
  "Libre",
] as const;
export type ThemeGenerateur = (typeof THEMES_GENERATEUR)[number];
