import { Carte, Surtitre } from "../../components/ui/Carte";
import { Champ, ChampListe, ChampTexte } from "../../components/ui/Champ";
import { ChampImage } from "../../components/admin/ChampImage";
import { LETTRES, type Chrono, type Difficulte, type IndexReponse, type Question } from "../../types/quiz";

/** Édition d'une question : intitulé, quatre réponses, bonne réponse, explication, chrono, difficulté, indice, image, source. */
export function EditionQuestion({ numero, question, onChange }: { numero: number; question: Question; onChange: (q: Question) => void }) {
  const set = <K extends keyof Question>(cle: K, valeur: Question[K]) => onChange({ ...question, [cle]: valeur });
  const setReponse = (i: number, texte: string) => {
    const reponses = [...question.reponses] as Question["reponses"];
    reponses[i] = texte;
    onChange({ ...question, reponses });
  };

  return (
    <Carte className="space-y-5">
      <Surtitre>Question {numero}</Surtitre>
      <ChampTexte label="Intitulé" value={question.intitule} onChange={(e) => set("intitule", e.target.value)} rows={2} />

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Réponses (cochez la bonne réponse)</legend>
        {question.reponses.map((r, i) => (
          <div key={LETTRES[i]} className="flex items-center gap-3">
            <label className="flex min-h-11 shrink-0 items-center gap-2 rounded-bouton border border-beige px-3">
              <input
                type="radio"
                name={`bonne-${question.id}`}
                checked={question.bonneReponse === i}
                onChange={() => set("bonneReponse", i as IndexReponse)}
                className="h-4 w-4 accent-noir"
              />
              <span className="font-texte font-bold">{LETTRES[i]}</span>
            </label>
            <input
              aria-label={`Réponse ${LETTRES[i]}`}
              value={r}
              onChange={(e) => setReponse(i, e.target.value)}
              className="min-h-11 flex-1 rounded-bouton border border-beige bg-blanc px-3 focus:border-or focus:outline-none"
            />
          </div>
        ))}
      </fieldset>

      <ChampTexte label="Explication (affichée à la correction)" value={question.explication} onChange={(e) => set("explication", e.target.value)} />
      <ChampTexte
        label="Source pour vérifier la question"
        value={question.source}
        onChange={(e) => set("source", e.target.value)}
        aide="Obligatoire : site officiel, ouvrage, fiche du domaine… Une question sans source ne peut pas être jouée."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <ChampListe label="Chronomètre" value={question.chrono} onChange={(e) => set("chrono", Number(e.target.value) as Chrono)}>
          {[10, 20, 30].map((s) => (
            <option key={s} value={s}>
              {s} secondes
            </option>
          ))}
        </ChampListe>
        <ChampListe label="Difficulté" value={question.difficulte} onChange={(e) => set("difficulte", e.target.value as Difficulte)}>
          <option value="facile">Facile</option>
          <option value="moyen">Moyen</option>
          <option value="difficile">Difficile</option>
        </ChampListe>
        <Champ label="Indice (facultatif)" value={question.indice ?? ""} onChange={(e) => set("indice", e.target.value || undefined)} />
      </div>
      <ChampImage label="Image de la question" valeur={question.image} onChange={(v) => set("image", v)} />
    </Carte>
  );
}
