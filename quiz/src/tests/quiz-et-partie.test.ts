import { describe, expect, it, beforeEach } from "vitest";
import { creerQuizDemo } from "../lib/demo-quiz";
import { analyserQuiz, quizVersExport } from "../lib/quiz-json";
import { construireEtapes, libelleEtape } from "../lib/flow";
import { problemesQuiz, creerQuizVide } from "../lib/bibliotheque";
import {
  creerPartieLocale,
  definirPoints,
  etapeCourante,
  repondre,
  retour,
  suivant,
  validerQuestion,
  questionCourante,
  chargerPartie,
  sauvegarderPartie,
  effacerPartie,
} from "../state/partie-locale";
import { construireConsigne, genererAvecIA } from "../lib/generateur-ia";

describe("quiz de démonstration", () => {
  it("est complet (3 manches, 3 questions, sources) et prêt à être joué", () => {
    const q = creerQuizDemo();
    expect(problemesQuiz(q)).toEqual([]);
    q.manches.forEach((m) => {
      expect(m.questions).toHaveLength(3);
      m.questions.forEach((x) => expect(x.source).toMatch(/FICTIF/));
    });
  });
  it("répartit les bonnes réponses sur plusieurs positions (pas toujours A)", () => {
    const positions = creerQuizDemo().manches.flatMap((m) => m.questions.map((x) => x.bonneReponse));
    expect(new Set(positions).size).toBeGreaterThan(1);
  });
  it("survit à un export puis un import sans perte", () => {
    const q = creerQuizDemo();
    const r = analyserQuiz(quizVersExport(q));
    expect(r.erreurs).toEqual([]);
    expect(r.quiz?.manches.map((m) => m.questions.map((x) => x.intitule))).toEqual(
      q.manches.map((m) => m.questions.map((x) => x.intitule)),
    );
    expect(r.quiz?.bareme).toEqual(q.bareme);
  });
  it("refuse un fichier d'export dont une question n'a pas de source", () => {
    const q = creerQuizDemo();
    q.manches[0].questions[0].source = "";
    const r = analyserQuiz(JSON.stringify({ format: "champagne-de-l-aube-quiz", quiz: q }));
    expect(r.quiz).toBeUndefined();
    expect(r.erreurs.length).toBeGreaterThan(0);
  });
});

describe("déroulé des étapes", () => {
  it("compte 3 manches × (présentation, dégustation, 3 questions + 3 corrections, classement) + finale", () => {
    const etapes = construireEtapes(creerQuizDemo());
    expect(etapes).toHaveLength(3 * (2 + 6 + 1) + 3);
    expect(etapes[0]).toEqual({ genre: "cuvee", manche: 1 });
    expect(etapes[etapes.length - 1]).toEqual({ genre: "fin" });
  });
  it("saute les manches désactivées", () => {
    const q = creerQuizDemo();
    q.manches[1].actif = false;
    const etapes = construireEtapes(q);
    expect(etapes.some((e) => "manche" in e && e.manche === 2)).toBe(false);
    expect(libelleEtape({ genre: "question", manche: 3, index: 1 })).toBe("Manche 3 · Question 2 sur 3");
  });
});

describe("mode animateur", () => {
  beforeEach(() => effacerPartie());

  it("valide une question : bonnes réponses marquées, points ajoutés, retour possible", () => {
    let p = creerPartieLocale(creerQuizDemo(), "joueurs", ["Anaïs", "Basile"]);
    expect(questionCourante(p)).toBeUndefined(); // présentation de la cuvée
    p = suivant(p); // dégustation
    expect(questionCourante(p)).toBeUndefined();
    p = suivant(p); // question 1
    const q = questionCourante(p)!;
    expect(q).toBeDefined();
    expect(q).toBeDefined();
    p = repondre(p, "p1", q.bonneReponse);
    p = repondre(p, "p2", (q.bonneReponse + 1) % 4);
    p = suivant(p); // valide les points
    expect(etapeCourante(p).genre).toBe("correction");
    expect(p.courant.participants.map((x) => x.score)).toEqual([1000, 0]);
    p = retour(p); // annule la validation
    expect(etapeCourante(p).genre).toBe("question");
    expect(p.courant.participants.map((x) => x.score)).toEqual([0, 0]);
    expect(p.courant.reponses.p1).toBe(q.bonneReponse);
  });

  it("une saisie manuelle de points remplace le calcul automatique", () => {
    let p = creerPartieLocale(creerQuizDemo(), "equipes", ["Équipe bleue"]);
    p = suivant(p); // dégustation
    p = suivant(p); // question 1
    expect(questionCourante(p)).toBeDefined();
    p = definirPoints(p, "p1", 750);
    p = validerQuestion(p);
    expect(p.courant.participants[0].score).toBe(750);
  });

  it("la partie reste reprenable après rechargement", () => {
    const p = creerPartieLocale(creerQuizDemo(), "joueurs", ["A"]);
    sauvegarderPartie(suivant(p));
    const relue = chargerPartie();
    expect(relue?.courant.etape).toBe(1);
    effacerPartie();
    expect(chargerPartie()).toBeNull();
  });
});

describe("générateur de questions", () => {
  it("la consigne contient le thème, la cuvée et le format attendu, sans clé d'API", () => {
    const c = construireConsigne({ theme: "Histoire", nomCuvee: "Cuvée Test", descriptionCuvee: "Sujet libre" });
    expect(c).toContain("Histoire");
    expect(c).toContain("Cuvée Test");
    expect(c).toContain("exactement 3 questions");
    expect(c).toContain('"bonneReponse": "C"');
    expect(c).toMatch(/source/);
    expect(c).not.toMatch(/sk-ant/);
  });
  it("sans clé ni réseau, l'appel échoue avec un message clair, sans exposer la clé", async () => {
    const fauxFetch = (() => Promise.reject(new TypeError("offline"))) as unknown as typeof fetch;
    const original = globalThis.fetch;
    globalThis.fetch = fauxFetch;
    try {
      await expect(genererAvecIA("sk-ant-SECRET", "x")).rejects.toThrow(/Connexion impossible/);
      await genererAvecIA("sk-ant-SECRET", "x").catch((e: Error) => expect(e.message).not.toContain("SECRET"));
    } finally {
      globalThis.fetch = original;
    }
  });
  it("un quiz vide signale toutes les questions à compléter", () => {
    const vide = creerQuizVide();
    expect(problemesQuiz(vide).length).toBeGreaterThan(3);
  });
});
