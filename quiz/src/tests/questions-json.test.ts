import { describe, expect, it } from "vitest";
import { analyserQuestions, extraireJson, imageValide } from "../lib/questions-json";

const question = (extra: Record<string, unknown> = {}) => ({
  intitule: "Quelle est la capitale de l'Aube ?",
  reponses: ["Troyes", "Reims", "Épernay", "Sens"],
  bonneReponse: "A",
  explication: "Troyes est la préfecture de l'Aube.",
  chrono: 20,
  difficulte: "facile",
  source: "Préfecture de l'Aube – présentation du département",
  ...extra,
});
const trois = (extra: Record<string, unknown> = {}) => JSON.stringify({ questions: [question(extra), question(), question()] });

describe("lecture des questions au format du cahier des charges", () => {
  it("accepte trois questions valides et convertit la lettre en index", () => {
    const r = analyserQuestions(trois());
    expect(r.erreurs).toEqual([]);
    expect(r.questions).toHaveLength(3);
    expect(r.questions[0].bonneReponse).toBe(0);
    expect(r.questions[0].chrono).toBe(20);
  });
  it("accepte un JSON entouré de balises de code ou de texte", () => {
    const r = analyserQuestions("Voici :\n```json\n" + trois() + "\n```\nBon courage");
    expect(r.erreurs).toEqual([]);
    expect(r.questions).toHaveLength(3);
  });
  it("refuse une question sans source (on ne peut pas la vérifier)", () => {
    const r = analyserQuestions(trois({ source: "" }));
    expect(r.questions).toEqual([]);
    expect(r.erreurs.some((e) => e.includes("source"))).toBe(true);
  });
  it("refuse un nombre de questions différent de trois", () => {
    const r = analyserQuestions(JSON.stringify({ questions: [question(), question()] }));
    expect(r.erreurs[0]).toMatch(/exactement 3/);
  });
  it("refuse un chronomètre hors de 10, 20, 30 et une bonne réponse hors de A-D", () => {
    expect(analyserQuestions(trois({ chrono: 15 })).erreurs.join(" ")).toMatch(/chrono/);
    expect(analyserQuestions(trois({ bonneReponse: "E" })).erreurs.join(" ")).toMatch(/bonneReponse/);
  });
  it("refuse des réponses identiques ou en nombre incorrect", () => {
    expect(analyserQuestions(trois({ reponses: ["Troyes", "troyes", "Sens", "Reims"] })).erreurs.join(" ")).toMatch(/différentes/);
    expect(analyserQuestions(trois({ reponses: ["A", "B", "C"] })).erreurs.join(" ")).toMatch(/exactement 4/);
  });
  it("refuse une image qui n'est pas en https", () => {
    expect(analyserQuestions(trois({ image: "http://exemple.fr/a.jpg" })).erreurs.join(" ")).toMatch(/https/);
    expect(imageValide("https://exemple.fr/a.jpg")).toBe(true);
    expect(imageValide(undefined)).toBe(true);
  });
  it("signale un texte qui n'est pas du JSON", () => {
    expect(analyserQuestions("bonjour").erreurs[0]).toMatch(/JSON valide/);
    expect(extraireJson('{"a":1}')).toEqual({ a: 1 });
  });
});
