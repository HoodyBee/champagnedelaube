import { useState } from "react";
import { AdminLayout } from "./AdminLayout";
import { Carte, Surtitre } from "../../components/ui/Carte";
import { Bouton } from "../../components/ui/Bouton";
import { Champ, ChampTexte } from "../../components/ui/Champ";
import { ChampImage } from "../../components/admin/ChampImage";
import { trouverQuiz, enregistrerQuiz, problemesQuiz } from "../../lib/bibliotheque";
import type { Manche, NumeroManche, Quiz } from "../../types/quiz";
import { EditionQuestion } from "./EditionQuestion";

export function EditionQuiz({ id }: { id: string }) {
  const original = trouverQuiz(id);
  const [brouillon, setBrouillon] = useState<Quiz | null>(() => (original ? structuredClone(original) : null));
  const [onglet, setOnglet] = useState<NumeroManche | 0>(1);
  const [message, setMessage] = useState<string | null>(null);

  if (!brouillon) {
    return (
      <AdminLayout titre="Quiz introuvable">
        <p>Ce quiz n'existe plus dans la bibliothèque.</p>
      </AdminLayout>
    );
  }
  const quiz = brouillon;
  const problemes = problemesQuiz(quiz);

  function majManche(numero: NumeroManche, fn: (m: Manche) => Manche) {
    setBrouillon((q) => (q ? { ...q, manches: q.manches.map((m) => (m.numero === numero ? fn(m) : m)) as Quiz["manches"] } : q));
    setMessage(null);
  }

  function enregistrer() {
    try {
      enregistrerQuiz(quiz);
      setMessage("Modifications enregistrées.");
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  return (
    <AdminLayout titre={quiz.titre} retour={{ libelle: "Vos quiz", chemin: "/admin/accueil" }}>
      <div className="sticky top-0 z-10 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-beige bg-ivoire/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <nav className="flex flex-wrap gap-2" aria-label="Sections du quiz">
          {([0, 1, 2, 3] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setOnglet(n === 0 ? 0 : (n as NumeroManche))}
              aria-current={onglet === n ? "page" : undefined}
              className={`min-h-11 rounded-bouton px-4 text-sm font-medium ${onglet === n ? "bg-noir text-ivoire" : "bg-blanc text-noir hover:bg-beige"}`}
            >
              {n === 0 ? "Réglages" : `Manche ${n}`}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {message && <span role="status" className="text-sm text-noir-doux">{message}</span>}
          <Bouton onClick={enregistrer}>Enregistrer</Bouton>
        </div>
      </div>

      {problemes.length > 0 && (
        <details className="mb-6 rounded-carte border border-or bg-or-pale p-4 text-sm">
          <summary className="cursor-pointer font-medium">{problemes.length} point(s) à compléter avant de jouer</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {problemes.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </details>
      )}

      {onglet === 0 && (
        <div className="grid gap-6">
          <Carte className="space-y-5">
            <Champ label="Titre du quiz" value={quiz.titre} onChange={(e) => setBrouillon({ ...quiz, titre: e.target.value })} />
          </Carte>
          <Carte className="space-y-5">
            <Surtitre>Barème</Surtitre>
            <Champ
              label="Points pour une bonne réponse (100 à 1 000)"
              type="number"
              min={100}
              max={1000}
              step={10}
              value={quiz.bareme.pointsMax}
              onChange={(e) => setBrouillon({ ...quiz, bareme: { ...quiz.bareme, pointsMax: Number(e.target.value) } })}
            />
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                checked={quiz.bareme.bonusRapidite}
                onChange={(e) => setBrouillon({ ...quiz, bareme: { ...quiz.bareme, bonusRapidite: e.target.checked } })}
                className="h-5 w-5 accent-noir"
              />
              <span>Bonus de rapidité (en multijoueur : moitié du barème pour une réponse au dernier instant)</span>
            </label>
            <p className="text-sm text-noir-doux">En mode animateur, les points se valident à la main ou automatiquement sans bonus de rapidité.</p>
          </Carte>
          <Carte className="space-y-4">
            <Surtitre>Manches actives</Surtitre>
            {quiz.manches.map((m) => (
              <label key={m.numero} className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={m.actif}
                  onChange={(e) => majManche(m.numero, (x) => ({ ...x, actif: e.target.checked }))}
                  className="h-5 w-5 accent-noir"
                />
                <span>Manche {m.numero} – {m.cuvee.nom || "cuvée non nommée"}</span>
              </label>
            ))}
          </Carte>
        </div>
      )}

      {onglet !== 0 && (() => {
        const m = quiz.manches[onglet - 1];
        return (
          <div className="grid gap-6">
            <Carte className="space-y-5">
              <Surtitre>Cuvée – manche {m.numero}</Surtitre>
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" checked={m.actif} onChange={(e) => majManche(m.numero, (x) => ({ ...x, actif: e.target.checked }))} className="h-5 w-5 accent-noir" />
                <span>Manche active (jouée dans la dégustation)</span>
              </label>
              <Champ label="Nom de la cuvée" value={m.cuvee.nom} onChange={(e) => majManche(m.numero, (x) => ({ ...x, cuvee: { ...x.cuvee, nom: e.target.value } }))} />
              <Champ label="Domaine" value={m.cuvee.domaine} onChange={(e) => majManche(m.numero, (x) => ({ ...x, cuvee: { ...x.cuvee, domaine: e.target.value } }))} />
              <ChampTexte label="Présentation de la cuvée" value={m.cuvee.description} onChange={(e) => majManche(m.numero, (x) => ({ ...x, cuvee: { ...x.cuvee, description: e.target.value } }))} />
              <ChampTexte label="Consigne de dégustation" value={m.cuvee.consigneDegustation} onChange={(e) => majManche(m.numero, (x) => ({ ...x, cuvee: { ...x.cuvee, consigneDegustation: e.target.value } }))} />
              <ChampImage label="Photographie du domaine ou de la cuvée" valeur={m.cuvee.photo} onChange={(v) => majManche(m.numero, (x) => ({ ...x, cuvee: { ...x.cuvee, photo: v } }))} />
            </Carte>
            {m.questions.map((q, i) => (
              <EditionQuestion
                key={q.id}
                numero={i + 1}
                question={q}
                onChange={(nouvelle) =>
                  majManche(m.numero, (x) => ({ ...x, questions: x.questions.map((y, j) => (j === i ? nouvelle : y)) as Manche["questions"] }))
                }
              />
            ))}
          </div>
        );
      })()}
    </AdminLayout>
  );
}
