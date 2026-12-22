import { describe, expect, it } from "vitest";
import { pointsPourReponse, reponseDansLeDelai } from "../lib/scoring";
import { classer, podium } from "../lib/ranking";

describe("points", () => {
  const bareme = { pointsMax: 1000, bonusRapidite: true };
  it("une mauvaise réponse ou une absence de réponse vaut 0", () => {
    expect(pointsPourReponse({ bonne: false, tempsMs: 100, chrono: 20, bareme })).toBe(0);
  });
  it("une bonne réponse immédiate vaut le barème complet", () => {
    expect(pointsPourReponse({ bonne: true, tempsMs: 0, chrono: 20, bareme })).toBe(1000);
  });
  it("une bonne réponse au dernier instant vaut la moitié du barème", () => {
    expect(pointsPourReponse({ bonne: true, tempsMs: 20000, chrono: 20, bareme })).toBe(500);
  });
  it("sans bonus de rapidité, une bonne réponse vaut toujours le barème", () => {
    expect(pointsPourReponse({ bonne: true, tempsMs: 19000, chrono: 20, bareme: { ...bareme, bonusRapidite: false } })).toBe(1000);
  });
  it("une réponse hors délai (au-delà de la marge réseau) est refusée", () => {
    expect(reponseDansLeDelai(10_000, 10)).toBe(true);
    expect(reponseDansLeDelai(11_400, 10)).toBe(true);
    expect(reponseDansLeDelai(12_000, 10)).toBe(false);
    expect(reponseDansLeDelai(-1, 10)).toBe(false);
  });
});

describe("classement", () => {
  it("classe par score décroissant et gère les ex æquo (rang partagé)", () => {
    const l = classer([
      { id: "a", nom: "Anaïs", score: 1000 },
      { id: "b", nom: "Basile", score: 2000 },
      { id: "c", nom: "Chloé", score: 1000 },
      { id: "d", nom: "Dimitri", score: 500 },
    ]);
    expect(l.map((x) => [x.nom, x.rang, x.exAequo])).toEqual([
      ["Basile", 1, false],
      ["Anaïs", 2, true],
      ["Chloé", 2, true],
      ["Dimitri", 4, false],
    ]);
  });
  it("le podium garde les ex æquo de première place", () => {
    const l = classer([
      { id: "a", nom: "A", score: 900 },
      { id: "b", nom: "B", score: 900 },
      { id: "c", nom: "C", score: 800 },
      { id: "d", nom: "D", score: 700 },
    ]);
    expect(podium(l).map((x) => x.nom)).toEqual(["A", "B", "C"]);
  });
});
