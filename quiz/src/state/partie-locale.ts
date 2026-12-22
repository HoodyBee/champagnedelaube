import type { Quiz } from "../types/quiz";
import { pointsPourReponse } from "../lib/scoring";
import { construireEtapes, estQuestion, type Etape } from "../lib/flow";
import type { Question } from "../types/quiz";

/** Mode animateur : tout l'état d'une partie locale. Fonctions pures, sans React. */

export type TypeParticipants = "joueurs" | "equipes";

export interface Participant {
  id: string;
  nom: string;
  score: number;
}

/** Ce qui change d'une étape à l'autre : c'est ce qu'on restaure avec « Retour ». */
export interface Instantane {
  etape: number;
  participants: Participant[];
  /** Choix de chaque participant sur la question en cours (null = pas de réponse). */
  reponses: Record<string, number | null>;
  /** Points saisis à la main pour la question en cours (remplacent le calcul automatique). */
  pointsManuels: Record<string, number>;
  /** Points gagnés sur la dernière question validée, affichés à la correction. */
  gains: Record<string, number>;
}

export interface PartieLocale {
  version: 1;
  quiz: Quiz;
  type: TypeParticipants;
  etapes: Etape[];
  courant: Instantane;
  historique: Instantane[];
  demarreeLe: string;
}

const CLE = "cda-quiz.partie-locale.v1";

export function creerPartieLocale(quiz: Quiz, type: TypeParticipants, noms: string[]): PartieLocale {
  const participants = noms
    .map((n) => n.trim())
    .filter(Boolean)
    .map((nom, i) => ({ id: `p${i + 1}`, nom, score: 0 }));
  return {
    version: 1,
    quiz: structuredClone(quiz),
    type,
    etapes: construireEtapes(quiz),
    courant: { etape: 0, participants, reponses: {}, pointsManuels: {}, gains: {} },
    historique: [],
    demarreeLe: new Date().toISOString(),
  };
}

export function etapeCourante(p: PartieLocale): Etape {
  return p.etapes[p.courant.etape];
}

/** La question affichée à l'étape courante, s'il s'agit d'une question. */
export function questionCourante(p: PartieLocale): Question | undefined {
  const e = etapeCourante(p);
  if (!estQuestion(e)) return undefined;
  return p.quiz.manches[e.manche - 1].questions[e.index];
}

export function repondre(p: PartieLocale, participantId: string, choix: number | null): PartieLocale {
  if (!questionCourante(p)) return p;
  return { ...p, courant: { ...p.courant, reponses: { ...p.courant.reponses, [participantId]: choix } } };
}

export function definirPoints(p: PartieLocale, participantId: string, points: number | null): PartieLocale {
  const pointsManuels = { ...p.courant.pointsManuels };
  if (points === null) delete pointsManuels[participantId];
  else pointsManuels[participantId] = Math.max(0, Math.round(points));
  return { ...p, courant: { ...p.courant, pointsManuels } };
}

/** Points calculés pour un participant sur la question en cours (sans saisie manuelle). */
export function pointsAutomatiques(p: PartieLocale, participantId: string): number {
  const question = questionCourante(p);
  if (!question) return 0;
  const choix = p.courant.reponses[participantId];
  const bonne = choix !== null && choix !== undefined && choix === question.bonneReponse;
  const e = etapeCourante(p);
  const chrono = estQuestion(e) ? question.chrono : 20;
  // Sans chronomètre individuel en mode animateur, une bonne réponse vaut le barème complet.
  return pointsPourReponse({ bonne, tempsMs: 0, chrono, bareme: { ...p.quiz.bareme, bonusRapidite: false } });
}

function pointsRetenus(p: PartieLocale, participantId: string): number {
  return p.courant.pointsManuels[participantId] ?? pointsAutomatiques(p, participantId);
}

function enAvant(p: PartieLocale, participants: Participant[], gains: Record<string, number>, etape: number): PartieLocale {
  return {
    ...p,
    historique: [...p.historique, p.courant],
    courant: { etape, participants, reponses: {}, pointsManuels: {}, gains },
  };
}

/** Valide la question : les points sont ajoutés au score, puis on passe à la correction. */
export function validerQuestion(p: PartieLocale): PartieLocale {
  if (!questionCourante(p)) return p;
  const gains: Record<string, number> = {};
  const participants = p.courant.participants.map((pt) => {
    const gain = pointsRetenus(p, pt.id);
    gains[pt.id] = gain;
    return { ...pt, score: pt.score + gain };
  });
  return enAvant(p, participants, gains, p.courant.etape + 1);
}

/** Étape suivante. Sur une question, « Suivant » valide d'abord les points. */
export function suivant(p: PartieLocale): PartieLocale {
  if (p.courant.etape >= p.etapes.length - 1) return p;
  if (questionCourante(p)) return validerQuestion(p);
  return enAvant(p, p.courant.participants, {}, p.courant.etape + 1);
}

/** Retour arrière : annule la dernière action (y compris une validation de points). */
export function retour(p: PartieLocale): PartieLocale {
  const precedent = p.historique[p.historique.length - 1];
  if (!precedent) return p;
  return { ...p, courant: precedent, historique: p.historique.slice(0, -1) };
}

export function estTerminee(p: PartieLocale): boolean {
  return p.courant.etape >= p.etapes.length - 1;
}

export function sauvegarderPartie(p: PartieLocale) {
  try {
    localStorage.setItem(CLE, JSON.stringify(p));
  } catch {
    /* stockage plein : la partie reste en mémoire */
  }
}

export function chargerPartie(): PartieLocale | null {
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return null;
    const p = JSON.parse(brut) as PartieLocale;
    return p?.version === 1 ? p : null;
  } catch {
    return null;
  }
}

export function effacerPartie() {
  localStorage.removeItem(CLE);
}
