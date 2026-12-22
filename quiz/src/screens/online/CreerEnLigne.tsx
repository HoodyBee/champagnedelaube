import { useState } from "react";
import { Entete, Page } from "../../components/ui/Page";
import { Carte, Surtitre } from "../../components/ui/Carte";
import { Bouton } from "../../components/ui/Bouton";
import { Champ, ChampListe } from "../../components/ui/Champ";
import { useBibliotheque } from "../../state/bibliotheque-hook";
import { problemesQuiz } from "../../lib/bibliotheque";
import { construireEtapes } from "../../lib/flow";
import { creerPartieEnLigne, genererJeton, memoriserJeton, multijoueurDisponible } from "../../lib/multijoueur";
import { naviguer } from "../../lib/routeur";

export function CreerEnLigne() {
  const quizzes = useBibliotheque();
  const [quizId, setQuizId] = useState(quizzes[0]?.id ?? "");
  const [titre, setTitre] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const quiz = quizzes.find((q) => q.id === quizId);
  const problemes = quiz ? problemesQuiz(quiz) : ["Aucun quiz sélectionné."];

  async function creer() {
    if (!quiz) return;
    setErreur(null);
    setOccupe(true);
    const jeton = genererJeton();
    try {
      const { code } = await creerPartieEnLigne(titre.trim() || quiz.titre, quiz, construireEtapes(quiz), jeton);
      memoriserJeton(code, jeton);
      naviguer(`/multi/hote/${code}`);
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  }

  return (
    <>
      <Entete retour={{ libelle: "Modes de jeu", chemin: "/mode" }} />
      <Page etroite>
        <div className="mb-8 space-y-3">
          <Surtitre>Mode multijoueur</Surtitre>
          <h1 className="text-4xl">Créer la partie</h1>
        </div>

        {!multijoueurDisponible && (
          <Carte className="mb-6 border-or bg-or-pale">
            <p className="font-medium">Le mode multijoueur n'est pas encore configuré sur cet appareil.</p>
            <p className="mt-2 text-sm leading-relaxed">
              Renseignez <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> dans le fichier <code>.env.local</code>,
              puis relancez l'application. La marche à suivre est dans <code>docs/SUPABASE.md</code>.
              Le mode animateur reste utilisable sans configuration.
            </p>
          </Carte>
        )}

        <Carte className="space-y-5">
          <ChampListe label="Quiz à jouer" value={quizId} onChange={(e) => setQuizId(e.target.value)}>
            {quizzes.map((q) => (
              <option key={q.id} value={q.id}>{q.titre}</option>
            ))}
          </ChampListe>
          <Champ label="Titre affiché sur l'écran (facultatif)" value={titre} onChange={(e) => setTitre(e.target.value)} placeholder={quiz?.titre ?? ""} />
          {problemes.length > 0 && (
            <ul className="list-disc space-y-1 rounded-carte border border-or bg-or-pale p-4 pl-8 text-sm">
              {problemes.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
          {erreur && <p role="alert" className="text-bordeaux">{erreur}</p>}
          <Bouton taille="grand" className="w-full" disabled={!multijoueurDisponible || !quiz || problemes.length > 0 || occupe} onClick={creer}>
            {occupe ? "Création…" : "Créer la partie et afficher le code"}
          </Bouton>
        </Carte>
        <p className="mt-6 text-sm leading-relaxed text-noir-doux">
          Le jeton de l'animateur est enregistré sur cet appareil uniquement. Ouvrez la partie depuis ce même appareil pour la piloter.
        </p>
      </Page>
    </>
  );
}
