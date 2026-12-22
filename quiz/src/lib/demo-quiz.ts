import type { IndexReponse, Question, Quiz } from "../types/quiz";

/**
 * JEU DE DÉMONSTRATION. Toutes les questions sont fictives : elles servent à
 * tester l'application. Les cuvées n'ont pas encore leurs textes officiels :
 * les champs « À compléter » doivent être remplacés dans l'administration.
 * Aucun assemblage, dosage ou terroir de cuvée n'est inventé ici.
 */
const SOURCE_FICTIVE = "FICTIF – question de démonstration (à remplacer avant tout usage réel)";

/** La bonne réponse est donnée en premier puis placée à la position voulue (les réponses ne sont jamais toujours en A). */
function q(
  id: string,
  intitule: string,
  bonne: string,
  fausses: [string, string, string],
  position: IndexReponse,
  explication: string,
  chrono: Question["chrono"],
  difficulte: Question["difficulte"],
): Question {
  const reponses = [...fausses] as string[];
  reponses.splice(position, 0, bonne);
  return {
    id,
    intitule,
    reponses: reponses as [string, string, string, string],
    bonneReponse: position,
    explication,
    chrono,
    difficulte,
    source: SOURCE_FICTIVE,
  };
}

export function creerQuizDemo(maintenant = new Date().toISOString()): Quiz {
  return {
    id: "demo",
    titre: "Démonstration – Le Quiz des Terroirs (fictif)",
    demo: true,
    bareme: { pointsMax: 1000, bonusRapidite: true },
    misAJourLe: maintenant,
    manches: [
      {
        numero: 1,
        actif: true,
        cuvee: {
          nom: "Cuvée Opéra",
          domaine: "Moutard-Dangin",
          description: "Présentation à compléter avec la fiche de la cuvée fournie par le domaine.",
          consigneDegustation: "Observez la couleur et les bulles, puis dégustez en petites gorgées.",
        },
        questions: [
          q("demo-1-1", "Quels sont les trois cépages les plus utilisés en Champagne ?",
            "Chardonnay, pinot noir et pinot meunier",
            ["Merlot, cabernet et syrah", "Sauvignon, riesling et gewurztraminer", "Grenache, mourvèdre et carignan"], 2,
            "Le chardonnay (blanc), le pinot noir et le pinot meunier (noirs) sont les trois cépages principaux de l'appellation.", 20, "facile"),
          q("demo-1-2", "Qu'appelle-t-on un champagne « millésimé » ?",
            "Un champagne issu d'une seule année de récolte",
            ["Un champagne sans sucre ajouté", "Un champagne rosé", "Un champagne issu de plusieurs domaines"], 0,
            "Le millésime est l'année de récolte. Un champagne millésimé ne vient que d'une année jugée exceptionnelle.", 20, "facile"),
          q("demo-1-3", "Quelle est la préfecture du département de l'Aube ?",
            "Troyes",
            ["Reims", "Épernay", "Charleville-Mézières"], 1,
            "Troyes est la préfecture de l'Aube. Reims et Épernay sont dans la Marne.", 10, "facile"),
        ],
      },
      {
        numero: 2,
        actif: true,
        cuvee: {
          nom: "Cuvée Légende",
          domaine: "À compléter",
          description: "Assemblage autour des trois cépages les plus connus de Champagne : cuvée généreuse et festive.",
          consigneDegustation: "Laissez le vin s'ouvrir, puis comparez l'attaque et la finale.",
        },
        questions: [
          q("demo-2-1", "Quelle pression règne environ dans une bouteille de champagne ?",
            "Environ 6 bars",
            ["Environ 1 bar", "Environ 12 bars", "Environ 2 bars"], 3,
            "La seconde fermentation en bouteille produit du gaz carbonique : la pression atteint environ 6 bars.", 20, "moyen"),
          q("demo-2-2", "Quelle étape donne au champagne ses bulles ?",
            "La prise de mousse (seconde fermentation en bouteille)",
            ["Le remuage", "Le dosage", "Le filtrage"], 1,
            "La prise de mousse est la seconde fermentation, réalisée en bouteille, qui produit le gaz à l'origine des bulles.", 30, "moyen"),
          q("demo-2-3", "Comment s'appelle l'opération qui élimine le dépôt de levures de la bouteille ?",
            "Le dégorgement",
            ["Le pressurage", "Le tirage", "Le cuvage"], 2,
            "Le dégorgement retire le dépôt de levures avant la mise en vente.", 30, "difficile"),
        ],
      },
      {
        numero: 3,
        actif: true,
        cuvee: {
          nom: "Nom de la cuvée à définir",
          domaine: "Maison Mennetrier",
          description: "Présentation à compléter avec les informations fournies par la maison.",
          consigneDegustation: "Regardez la robe, puis goûtez en prenant le temps de la finale.",
        },
        questions: [
          q("demo-3-1", "Dans quel département se trouve Les Riceys ?",
            "L'Aube",
            ["La Marne", "La Haute-Marne", "L'Aisne"], 0,
            "Les Riceys se trouve dans l'Aube, où est produit le Rosé des Riceys à partir de pinot noir.", 10, "facile"),
          q("demo-3-2", "Quel cépage domine sur la Côte des Bar ?",
            "Le pinot noir",
            ["Le chardonnay", "Le pinot blanc", "Le petit meslier"], 3,
            "La Côte des Bar, dans l'Aube, est majoritairement plantée en pinot noir.", 20, "moyen"),
          q("demo-3-3", "Quel terroir aubois, proche de Troyes, est réputé pour le chardonnay ?",
            "Montgueux",
            ["Les Riceys", "Villenauxe-la-Grande", "La Côte des Bar"], 1,
            "Montgueux, près de Troyes, est un terroir reconnu pour le chardonnay.", 30, "difficile"),
        ],
      },
    ],
  };
}
