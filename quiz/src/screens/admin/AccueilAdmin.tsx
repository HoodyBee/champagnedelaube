import { useState } from "react";
import { AdminLayout } from "./AdminLayout";
import { Carte, Surtitre } from "../../components/ui/Carte";
import { Bouton } from "../../components/ui/Bouton";
import { ChampTexte } from "../../components/ui/Champ";
import { useBibliotheque } from "../../state/bibliotheque-hook";
import { dupliquerQuiz, creerQuizVide, enregistrerQuiz, problemesQuiz, supprimerQuiz, restaurerDemo } from "../../lib/bibliotheque";
import { analyserQuiz, quizVersExport } from "../../lib/quiz-json";
import { naviguer } from "../../lib/routeur";
import { effacerCodeAdmin } from "../../lib/acces-admin";
import { SITE_VIGNERONS } from "../../lib/site";

export function AccueilAdmin() {
  const quizzes = useBibliotheque();
  const [importTexte, setImportTexte] = useState("");
  const [importErreurs, setImportErreurs] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  function nouveau() {
    const q = creerQuizVide(`Nouveau quiz ${quizzes.length + 1}`);
    enregistrerQuiz(q);
    naviguer(`/admin/quiz/${q.id}`);
  }

  function exporter(id: string) {
    const q = quizzes.find((x) => x.id === id);
    if (!q) return;
    const blob = new Blob([quizVersExport(q)], { type: "application/json" });
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(blob);
    lien.download = `quiz-${q.titre.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.json`;
    lien.click();
    URL.revokeObjectURL(lien.href);
  }

  function importer() {
    setImportErreurs([]);
    const r = analyserQuiz(importTexte);
    if (!r.quiz) {
      setImportErreurs(r.erreurs);
      return;
    }
    enregistrerQuiz(r.quiz);
    setImportTexte("");
    setMessage(`Quiz « ${r.quiz.titre} » importé.`);
  }

  async function fichier(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) setImportTexte(await f.text());
  }

  return (
    <AdminLayout titre="Vos quiz">
      {message && <p role="status" className="mb-6 rounded-carte border border-or bg-or-pale p-4">{message}</p>}

      <div className="mb-8 flex flex-wrap gap-3">
        <Bouton onClick={nouveau}>Créer un quiz</Bouton>
        <Bouton variante="contour" onClick={() => naviguer("/admin/generateur")}>Générateur de questions</Bouton>
      </div>

      <ul className="grid gap-4">
        {quizzes.map((q) => {
          const problemes = problemesQuiz(q);
          return (
            <li key={q.id}>
              <Carte className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl">{q.titre}</h2>
                    {q.demo && <span className="rounded-bouton bg-or-pale px-2 py-0.5 text-xs font-medium">Fictif – démonstration</span>}
                  </div>
                  <p className="text-sm text-noir-doux">
                    {q.manches.filter((m) => m.actif).length} manche(s) active(s) · barème {q.bareme.pointsMax} pts
                    {q.bareme.bonusRapidite ? " avec bonus de rapidité" : ""}
                  </p>
                  <p className={`text-sm ${problemes.length ? "text-bordeaux" : "text-noir-doux"}`}>
                    {problemes.length ? `À compléter : ${problemes.length} point(s)` : "Prêt à être joué"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Bouton variante="contour" className="text-sm" onClick={() => naviguer(`/admin/quiz/${q.id}`)}>Modifier</Bouton>
                  <Bouton variante="discret" className="text-sm" onClick={() => dupliquerQuiz(q.id)}>Dupliquer</Bouton>
                  <Bouton variante="discret" className="text-sm" onClick={() => exporter(q.id)}>Exporter (JSON)</Bouton>
                  <Bouton
                    variante="danger"
                    className="text-sm"
                    onClick={() => {
                      if (window.confirm(`Supprimer définitivement « ${q.titre} » ?`)) supprimerQuiz(q.id);
                    }}
                  >
                    Supprimer
                  </Bouton>
                </div>
              </Carte>
            </li>
          );
        })}
      </ul>

      <section className="mt-12 grid gap-6 md:grid-cols-2">
        <Carte className="space-y-4">
          <Surtitre>Importer un quiz (JSON)</Surtitre>
          <p className="text-sm text-noir-doux">Fichier exporté depuis cette administration. Rien n'est enregistré si une question est incomplète ou sans source.</p>
          <input type="file" accept="application/json,.json" onChange={fichier} className="text-sm" aria-label="Choisir un fichier JSON" />
          <ChampTexte label="Ou collez le contenu du fichier" value={importTexte} onChange={(e) => setImportTexte(e.target.value)} rows={5} />
          {importErreurs.length > 0 && (
            <ul className="space-y-1 rounded-carte border border-bordeaux bg-blanc p-3 text-sm text-bordeaux">
              {importErreurs.map((er) => (
                <li key={er}>{er}</li>
              ))}
            </ul>
          )}
          <Bouton variante="contour" onClick={importer} disabled={!importTexte.trim()}>Importer</Bouton>
        </Carte>

        <Carte className="space-y-4">
          <Surtitre>Configuration</Surtitre>
          <div className="flex flex-col items-start gap-2">
            <Bouton variante="discret" onClick={() => naviguer("/admin/generateur")}>Générateur de questions</Bouton>
            <Bouton
              variante="discret"
              onClick={() => {
                if (window.confirm("Restaurer le jeu de démonstration ? Ses modifications seront remises à zéro.")) {
                  restaurerDemo();
                  setMessage("Jeu de démonstration restauré.");
                }
              }}
            >
              Restaurer le jeu de démonstration
            </Bouton>
            <Bouton
              variante="discret"
              onClick={() => {
                if (window.confirm("Effacer le code d'accès ? Un nouveau code vous sera demandé. Les quiz sont conservés.")) {
                  effacerCodeAdmin();
                  naviguer("/admin");
                }
              }}
            >
              Changer le code d'accès
            </Bouton>
          </div>
          <p className="text-xs text-noir-doux">
            Site des vignerons (page de fin de dégustation) : {SITE_VIGNERONS}
          </p>
        </Carte>
      </section>
    </AdminLayout>
  );
}
