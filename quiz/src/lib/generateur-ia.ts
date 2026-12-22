import { THEMES_GENERATEUR, type ThemeGenerateur } from "../types/quiz";

/**
 * Générateur de questions.
 * - La consigne ci-dessous peut être copiée et collée dans n'importe quel assistant :
 *   c'est le chemin SANS clé d'API.
 * - Avec une clé d'API (facultative), l'application envoie la consigne à l'API choisie
 *   et à elle seule. La clé reste dans ce navigateur ; elle n'est jamais envoyée ailleurs.
 *
 * Aucune question n'est enregistrée sans vérification humaine : la source de chaque
 * question est affichée, et l'animateur doit cocher « J'ai vérifié » avant d'enregistrer.
 */

export const URL_API_IA = "https://api.anthropic.com/v1/messages";
export const MODELE_IA = "claude-sonnet-5-6";
const CLE_STOCKAGE = "cda-quiz.ia.cle";

const FOCUS_THEME: Record<ThemeGenerateur, string> = {
  Troyes: "la ville de Troyes et son patrimoine (histoire, architecture, vitraux, églises)",
  Champagne: "la région Champagne et l'appellation champagne (vignoble, méthode, vocabulaire)",
  Musique: "la musique et les musiciens, en lien avec la culture de l'Aube ou de la Champagne",
  Gastronomie: "les accords mets et vins, la cuisine régionale et les produits de l'Aube",
  Histoire: "l'histoire de la Champagne et de l'Aube (personnages, dates, événements vérifiables)",
  Libre: "le sujet indiqué par l'animateur dans la description de la cuvée",
};

export interface DemandeQuestions {
  theme: ThemeGenerateur;
  nomCuvee: string;
  descriptionCuvee: string;
}

/** Consigne complète, à envoyer à l'assistant (ou à l'API). */
export function construireConsigne(d: DemandeQuestions): string {
  const exemple = {
    questions: [
      {
        intitule: "Texte de la question ?",
        reponses: ["Réponse A", "Réponse B", "Réponse C", "Réponse D"],
        bonneReponse: "C",
        explication: "Explication courte et vérifiable.",
        chrono: 20,
        difficulte: "moyen",
        indice: "Indice facultatif, sans donner la réponse.",
        source: "Nom de la source vérifiable (site officiel, ouvrage, fiche)",
      },
    ],
  };
  return [
    "Tu prépares exactement 3 questions de quiz pour une dégustation de champagne de l'Aube (« Champagne de l'Aube – Le Quiz des Terroirs »).",
    "",
    `Thème : ${d.theme} – ${FOCUS_THEME[d.theme]}.`,
    `Cuvée : ${d.nomCuvee.trim() || "(non précisée)"}.`,
    `Description fournie par l'animateur (seule source d'information sur la cuvée) : ${d.descriptionCuvee.trim() || "(aucune)"}.`,
    "",
    "Règles impératives :",
    "1. N'invente aucun fait. Ne pose que des questions dont la réponse est établie et vérifiable dans une source publique.",
    "2. Ne donne aucune information sur la cuvée (assemblage, dosage, âge, terroir, prix) sauf si elle figure dans la description fournie.",
    "3. Pour chaque question, « source » indique une référence précise et vérifiable (site officiel, ouvrage, fiche). N'invente jamais une adresse. Si tu ne peux pas sourcer un fait avec certitude, choisis un autre fait.",
    "4. Quatre réponses différentes, une seule bonne. Varie la position de la bonne réponse (A, B, C ou D).",
    "5. « difficulte » vaut facile, moyen ou difficile. « chrono » vaut 10, 20 ou 30 (secondes). « indice » est facultatif et ne doit pas donner la réponse.",
    "6. Ton chaleureux et sans jargon. Aucune incitation à boire, aucune allusion à la fête ni à l'ivresse.",
    "7. Réponds uniquement avec un objet JSON, sans texte avant ni après, au format suivant (3 questions, pas une de plus) :",
    JSON.stringify(exemple, null, 2),
  ].join("\n");
}

export const THEMES = THEMES_GENERATEUR;

/* ---- Clé d'API, stockée uniquement dans ce navigateur ---- */

export function lireCleIA(): string {
  return localStorage.getItem(CLE_STOCKAGE) ?? "";
}

export function enregistrerCleIA(cle: string) {
  const propre = cle.trim();
  if (propre) localStorage.setItem(CLE_STOCKAGE, propre);
  else localStorage.removeItem(CLE_STOCKAGE);
}

/**
 * Envoie la consigne à l'API Anthropic et renvoie le texte de la réponse.
 * Seul l'hôte api.anthropic.com est contacté. La clé n'apparaît dans aucun message d'erreur.
 */
export async function genererAvecIA(cle: string, consigne: string): Promise<string> {
  let reponse: Response;
  try {
    reponse = await fetch(URL_API_IA, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": cle,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({ model: MODELE_IA, max_tokens: 2000, messages: [{ role: "user", content: consigne }] }),
    });
  } catch {
    throw new Error("Connexion impossible à l'API. Vérifiez votre connexion internet, ou collez le JSON à la main.");
  }
  if (!reponse.ok) {
    const messages: Record<number, string> = {
      401: "Clé d'API refusée. Vérifiez la clé saisie.",
      403: "Accès refusé par l'API pour cette clé.",
      429: "Limite de requêtes atteinte. Réessayez plus tard.",
    };
    throw new Error(messages[reponse.status] ?? `L'API a répondu avec une erreur (${reponse.status}).`);
  }
  const corps = (await reponse.json()) as { content?: { type: string; text?: string }[] };
  const texte = (corps.content ?? [])
    .filter((b) => b.type === "text" && b.text)
    .map((b) => b.text)
    .join("\n");
  if (!texte) throw new Error("Réponse vide de l'API. Réessayez ou collez le JSON à la main.");
  return texte;
}
