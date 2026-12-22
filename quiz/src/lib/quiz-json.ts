import type { Manche, NumeroManche, Quiz } from "../types/quiz";
import { questionDepuisJson, questionVersJson, extraireJson, imageValide } from "./questions-json";

export const FORMAT_EXPORT = "champagne-de-l-aube-quiz";
export const VERSION_EXPORT = 1;

/**
 * Fichier d'export d'un quiz complet (toutes les manches, toutes les questions).
 * Les questions utilisent exactement le même format que le générateur (bonneReponse = A à D),
 * pour qu'un export puisse toujours être réimporté.
 */
export function quizVersExport(quiz: Quiz): string {
  const corps = {
    format: FORMAT_EXPORT,
    version: VERSION_EXPORT,
    exporteLe: new Date().toISOString(),
    quiz: {
      titre: quiz.titre,
      bareme: quiz.bareme,
      manches: quiz.manches.map((m) => ({
        numero: m.numero,
        actif: m.actif,
        cuvee: m.cuvee,
        questions: m.questions.map(questionVersJson),
      })),
    },
  };
  return JSON.stringify(corps, null, 2);
}

function texte(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/**
 * Lit un fichier d'export complet. Toute erreur bloque l'import :
 * on n'enregistre jamais un quiz incomplet ou une question sans source.
 */
export function analyserQuiz(texteBrut: string): { quiz?: Quiz; erreurs: string[] } {
  let brut: unknown;
  try {
    brut = extraireJson(texteBrut);
  } catch (e) {
    return { erreurs: [(e as Error).message] };
  }
  const racine = brut as { format?: string; quiz?: Record<string, unknown> };
  const src = racine?.format === FORMAT_EXPORT && racine.quiz ? racine.quiz : (brut as Record<string, unknown>);
  if (typeof src !== "object" || src === null || !Array.isArray(src.manches) || src.manches.length !== 3) {
    return { erreurs: ["Le fichier doit contenir un quiz avec exactement 3 manches."] };
  }

  const erreurs: string[] = [];
  const manches: Manche[] = [];
  src.manches.forEach((m: Record<string, unknown>, i) => {
    const pre = `Manche ${i + 1}`;
    const cuvee = (m.cuvee ?? {}) as Record<string, unknown>;
    if (!Array.isArray(m.questions) || m.questions.length !== 3) {
      erreurs.push(`${pre} : 3 questions attendues.`);
      return;
    }
    const questions = m.questions.map((qq, j) => {
      const r = questionDepuisJson(qq, j + 1);
      erreurs.push(...r.erreurs.map((e) => `${pre} – ${e}`));
      return r.question;
    });
    const nomCuvee = texte(cuvee.nom, 120);
    if (!nomCuvee) erreurs.push(`${pre} : nom de cuvée manquant.`);
    const photo = texte(cuvee.photo, 2_000_000) || undefined;
    if (photo && !imageValide(photo)) erreurs.push(`${pre} : la photo doit être une adresse https://.`);
    if (questions.every(Boolean) && nomCuvee) {
      manches.push({
        numero: (i + 1) as NumeroManche,
        actif: m.actif !== false,
        cuvee: {
          nom: nomCuvee,
          domaine: texte(cuvee.domaine, 120),
          description: texte(cuvee.description, 800),
          consigneDegustation: texte(cuvee.consigneDegustation, 400),
          photo,
        },
        questions: questions as Manche["questions"],
      });
    }
  });

  const bareme = (src.bareme ?? {}) as Record<string, unknown>;
  const pointsMax = Number(bareme.pointsMax ?? 1000);
  if (!Number.isInteger(pointsMax) || pointsMax < 100 || pointsMax > 1000) {
    erreurs.push("Le barème « pointsMax » doit être un nombre entier entre 100 et 1 000.");
  }
  const titre = texte(src.titre, 120);
  if (!titre) erreurs.push("Le quiz doit avoir un titre.");

  if (erreurs.length > 0 || manches.length !== 3) return { erreurs };
  const quiz: Quiz = {
    id: `q-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    titre,
    demo: false,
    bareme: { pointsMax, bonusRapidite: bareme.bonusRapidite !== false },
    manches: manches as Quiz["manches"],
    misAJourLe: new Date().toISOString(),
  };
  return { quiz, erreurs: [] };
}
