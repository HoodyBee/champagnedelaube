import type { Manche, Question, Quiz } from "../types/quiz";
import { creerQuizDemo } from "./demo-quiz";
import { nouvelId } from "./ids";

/** Bibliothèque des quiz, stockée dans le navigateur de l'appareil (aucun envoi sur internet). */
const CLE = "cda-quiz.bibliotheque.v1";

let cache: Quiz[] | null = null;
const auteurs = new Set<() => void>();

function questionVide(): Question {
  return {
    id: nouvelId("q-"),
    intitule: "",
    reponses: ["", "", "", ""],
    bonneReponse: 0,
    explication: "",
    chrono: 20,
    difficulte: "moyen",
    source: "",
  };
}

export function creerQuizVide(titre = "Nouveau quiz"): Quiz {
  const manche = (numero: 1 | 2 | 3): Manche => ({
    numero,
    actif: true,
    cuvee: { nom: "", domaine: "", description: "", consigneDegustation: "" },
    questions: [questionVide(), questionVide(), questionVide()],
  });
  return {
    id: nouvelId("quiz-"),
    titre,
    demo: false,
    bareme: { pointsMax: 1000, bonusRapidite: true },
    manches: [manche(1), manche(2), manche(3)],
    misAJourLe: new Date().toISOString(),
  };
}

/** Lit la bibliothèque ; si elle est absente ou illisible, on repart du jeu de démonstration. */
export function lireBibliotheque(): Quiz[] {
  if (cache) return cache;
  let liste: Quiz[] | null = null;
  try {
    const brut = localStorage.getItem(CLE);
    if (brut) {
      const parse = JSON.parse(brut) as Quiz[];
      if (Array.isArray(parse)) liste = parse;
    }
  } catch {
    liste = null;
  }
  cache = liste ?? [creerQuizDemo()];
  return cache;
}

function enregistrer(liste: Quiz[]) {
  cache = liste;
  try {
    localStorage.setItem(CLE, JSON.stringify(liste));
  } catch {
    throw new Error("Espace de stockage plein : supprimez une photo ou un quiz, ou utilisez des adresses https pour les images.");
  }
  auteurs.forEach((f) => f());
}

export function sAbonner(f: () => void): () => void {
  auteurs.add(f);
  return () => auteurs.delete(f);
}

export function trouverQuiz(id: string): Quiz | undefined {
  return lireBibliotheque().find((q) => q.id === id);
}

export function enregistrerQuiz(quiz: Quiz) {
  const liste = lireBibliotheque();
  const maj = { ...quiz, misAJourLe: new Date().toISOString() };
  const existe = liste.some((q) => q.id === quiz.id);
  enregistrer(existe ? liste.map((q) => (q.id === quiz.id ? maj : q)) : [...liste, maj]);
}

export function supprimerQuiz(id: string) {
  enregistrer(lireBibliotheque().filter((q) => q.id !== id));
}

export function dupliquerQuiz(id: string): Quiz | undefined {
  const src = trouverQuiz(id);
  if (!src) return undefined;
  const copie: Quiz = {
    ...structuredClone(src),
    id: nouvelId("quiz-"),
    titre: `${src.titre} (copie)`,
    demo: false,
    misAJourLe: new Date().toISOString(),
  };
  copie.manches.forEach((m) => {
    m.questions.forEach((q) => (q.id = nouvelId("q-")));
  });
  enregistrer([...lireBibliotheque(), copie]);
  return copie;
}

/** Restaure le jeu de démonstration (les quiz créés restent dans la bibliothèque). */
export function restaurerDemo() {
  const liste = lireBibliotheque().filter((q) => q.id !== "demo");
  enregistrer([creerQuizDemo(), ...liste]);
}

/** Un quiz est prêt à être joué si chaque manche active a un nom de cuvée et 3 questions complètes. */
export function problemesQuiz(quiz: Quiz): string[] {
  const problemes: string[] = [];
  if (!quiz.manches.some((m) => m.actif)) problemes.push("Aucune manche n'est active.");
  for (const m of quiz.manches) {
    if (!m.actif) continue;
    if (!m.cuvee.nom.trim()) problemes.push(`Manche ${m.numero} : nom de la cuvée manquant.`);
    m.questions.forEach((q, i) => {
      const incomplete =
        !q.intitule.trim() || q.reponses.some((r) => !r.trim()) || !q.explication.trim() || !q.source.trim();
      if (incomplete) problemes.push(`Manche ${m.numero}, question ${i + 1} : champs manquants (intitulé, réponses, explication ou source).`);
    });
  }
  return problemes;
}
