import { LETTRES, type Chrono, type Difficulte, type IndexReponse, type Question } from "../types/quiz";
import { nouvelId } from "./ids";

/**
 * Format JSON des questions d'un manche (cahier des charges) :
 *
 * {
 *   "questions": [
 *     {
 *       "intitule": "…",
 *       "reponses": ["…", "…", "…", "…"],
 *       "bonneReponse": "A",            // A, B, C ou D
 *       "explication": "…",
 *       "chrono": 20,                   // 10, 20 ou 30 secondes
 *       "difficulte": "moyen",          // facile, moyen ou difficile
 *       "indice": "…",                  // facultatif
 *       "image": "https://…",           // facultatif
 *       "source": "…"                   // obligatoire : comment vérifier la question
 *     }
 *   ]
 * }
 *
 * Exactement trois questions par manche.
 */

export interface ResultatAnalyse {
  questions: Question[];
  erreurs: string[];
}

const DIFFICULTES: Difficulte[] = ["facile", "moyen", "difficile"];
const CHRONOS: Chrono[] = [10, 20, 30];

/** Retire les balises ```json … ``` et le texte qui entoure l'objet JSON, si on en a collé. */
export function extraireJson(texte: string): unknown {
  let t = texte.trim();
  const cloture = t.match(/^```[a-zA-Z]*\s*([\s\S]*?)\s*```$/);
  if (cloture) t = cloture[1].trim();
  try {
    return JSON.parse(t);
  } catch {
    const debut = t.indexOf("{");
    const fin = t.lastIndexOf("}");
    if (debut >= 0 && fin > debut) {
      return JSON.parse(t.slice(debut, fin + 1));
    }
    throw new Error("Le texte collé n'est pas du JSON valide.");
  }
}

function texteObligatoire(valeur: unknown, libelle: string, max: number, erreurs: string[]): string {
  if (typeof valeur !== "string" || valeur.trim() === "") {
    erreurs.push(`${libelle} : champ manquant ou vide.`);
    return "";
  }
  if (valeur.length > max) erreurs.push(`${libelle} : ${valeur.length} caractères, maximum ${max}.`);
  return valeur.trim();
}

function texteFacultatif(valeur: unknown, libelle: string, erreurs: string[]): string | undefined {
  if (valeur === undefined || valeur === null || valeur === "") return undefined;
  if (typeof valeur !== "string") {
    erreurs.push(`${libelle} : texte attendu.`);
    return undefined;
  }
  return valeur.trim() || undefined;
}

/** Une image est acceptée seulement en https (ou déjà importée dans l'application). */
export function imageValide(url: string | undefined): boolean {
  return !url || url.startsWith("https://") || url.startsWith("data:image/");
}

/** Vérifie une question au format JSON et la convertit en modèle interne. */
export function questionDepuisJson(brut: unknown, numero: number): { question?: Question; erreurs: string[] } {
  const erreurs: string[] = [];
  const pre = `Question ${numero}`;
  if (typeof brut !== "object" || brut === null || Array.isArray(brut)) {
    return { erreurs: [`${pre} : objet attendu.`] };
  }
  const o = brut as Record<string, unknown>;

  const intitule = texteObligatoire(o.intitule, `${pre} – intitulé`, 220, erreurs);

  let reponses: [string, string, string, string] = ["", "", "", ""];
  if (!Array.isArray(o.reponses) || o.reponses.length !== 4) {
    erreurs.push(`${pre} : « reponses » doit contenir exactement 4 réponses.`);
  } else {
    const textes = o.reponses.map((r, i) => texteObligatoire(r, `${pre} – réponse ${LETTRES[i]}`, 140, erreurs));
    if (new Set(textes.map((t) => t.toLowerCase())).size !== textes.length && textes.every(Boolean)) {
      erreurs.push(`${pre} : les 4 réponses doivent être différentes.`);
    }
    reponses = [textes[0], textes[1], textes[2], textes[3]];
  }

  let bonneReponse: IndexReponse = 0;
  const lettre = typeof o.bonneReponse === "string" ? o.bonneReponse.trim().toUpperCase() : "";
  const index = LETTRES.indexOf(lettre as (typeof LETTRES)[number]);
  if (index < 0) erreurs.push(`${pre} : « bonneReponse » doit valoir A, B, C ou D.`);
  else bonneReponse = index as IndexReponse;

  const explication = texteObligatoire(o.explication, `${pre} – explication`, 600, erreurs);

  const chrono = Number(o.chrono) as Chrono;
  if (!CHRONOS.includes(chrono)) erreurs.push(`${pre} : « chrono » doit valoir 10, 20 ou 30.`);

  const difficulte = o.difficulte as Difficulte;
  if (!DIFFICULTES.includes(difficulte)) erreurs.push(`${pre} : « difficulte » doit valoir facile, moyen ou difficile.`);

  const indice = texteFacultatif(o.indice, `${pre} – indice`, erreurs);
  const image = texteFacultatif(o.image, `${pre} – image`, erreurs);
  if (image && !imageValide(image)) erreurs.push(`${pre} : l'image doit être une adresse https://.`);

  const source = texteObligatoire(o.source, `${pre} – source (obligatoire pour vérifier la question)`, 400, erreurs);

  if (erreurs.length > 0) return { erreurs };
  return {
    question: {
      id: nouvelId("q-"),
      intitule,
      reponses,
      bonneReponse,
      explication,
      chrono,
      difficulte,
      indice,
      image: image && imageValide(image) ? image : undefined,
      source,
    },
    erreurs: [],
  };
}

/** Lit le texte collé : doit contenir exactement trois questions. */
export function analyserQuestions(texte: string): ResultatAnalyse {
  let brut: unknown;
  try {
    brut = extraireJson(texte);
  } catch (e) {
    return { questions: [], erreurs: [(e as Error).message] };
  }
  const liste = Array.isArray(brut) ? brut : (brut as { questions?: unknown })?.questions;
  if (!Array.isArray(liste)) {
    return { questions: [], erreurs: ['Le JSON doit contenir un tableau « questions ».'] };
  }
  if (liste.length !== 3) {
    return { questions: [], erreurs: [`Un manche comporte exactement 3 questions : ${liste.length} trouvée(s).`] };
  }
  const questions: Question[] = [];
  const erreurs: string[] = [];
  liste.forEach((q, i) => {
    const r = questionDepuisJson(q, i + 1);
    if (r.question) questions.push(r.question);
    erreurs.push(...r.erreurs);
  });
  return { questions: erreurs.length ? [] : questions, erreurs };
}

/** Transforme une question interne en objet JSON au format du cahier des charges. */
export function questionVersJson(q: Question): Record<string, unknown> {
  return {
    intitule: q.intitule,
    reponses: [...q.reponses],
    bonneReponse: LETTRES[q.bonneReponse],
    explication: q.explication,
    chrono: q.chrono,
    difficulte: q.difficulte,
    ...(q.indice ? { indice: q.indice } : {}),
    ...(q.image ? { image: q.image } : {}),
    source: q.source,
  };
}
