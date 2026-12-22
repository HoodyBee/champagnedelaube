import { useState } from "react";
import { Entete, Page } from "../../components/ui/Page";
import { Carte, Surtitre } from "../../components/ui/Carte";
import { Bouton } from "../../components/ui/Bouton";
import { ChampListe, ChampTexte } from "../../components/ui/Champ";
import { useBibliotheque } from "../../state/bibliotheque-hook";
import { problemesQuiz } from "../../lib/bibliotheque";
import { naviguer } from "../../lib/routeur";
import { chargerPartie, creerPartieLocale, effacerPartie, sauvegarderPartie, type TypeParticipants } from "../../state/partie-locale";

export function ConfigAnimateur() {
  const quizzes = useBibliotheque();
  const [quizId, setQuizId] = useState(quizzes[0]?.id ?? "");
  const [type, setType] = useState<TypeParticipants>("joueurs");
  const [noms, setNoms] = useState("Participant 1\nParticipant 2\nParticipant 3");
  const [erreur, setErreur] = useState<string | null>(null);
  const enCours = chargerPartie();

  const quiz = quizzes.find((q) => q.id === quizId);
  const problemes = quiz ? problemesQuiz(quiz) : ["Aucun quiz sélectionné."];
  const listeNoms = noms.split("\n").map((n) => n.trim()).filter(Boolean);

  function lancer() {
    setErreur(null);
    if (!quiz) return;
    if (problemes.length > 0) {
      setErreur("Ce quiz n'est pas prêt : complétez-le dans l'administration.");
      return;
    }
    if (listeNoms.length < 1) {
      setErreur("Ajoutez au moins un participant ou une équipe.");
      return;
    }
    if (enCours && !window.confirm("Une partie est déjà en cours sur cet appareil. La remplacer ?")) return;
    const partie = creerPartieLocale(quiz, type, listeNoms.slice(0, 40));
    effacerPartie();
    sauvegarderPartie(partie);
    naviguer("/animateur/jeu");
  }

  return (
    <>
      <Entete retour={{ libelle: "Modes de jeu", chemin: "/mode" }} />
      <Page etroite>
        <div className="mb-8 space-y-3">
          <Surtitre>Mode animateur</Surtitre>
          <h1 className="text-4xl">Préparer la dégustation</h1>
        </div>
        <div className="space-y-6">
          <Carte className="space-y-5">
            <ChampListe label="Quiz à jouer" value={quizId} onChange={(e) => setQuizId(e.target.value)}>
              {quizzes.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.titre}
                </option>
              ))}
            </ChampListe>
            {problemes.length > 0 && (
              <ul className="space-y-1 rounded-carte border border-or bg-or-pale p-4 text-sm">
                {problemes.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </Carte>
          <Carte className="space-y-5">
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium">Jouer en</legend>
              <div className="flex gap-3">
                {(["joueurs", "equipes"] as const).map((t) => (
                  <label
                    key={t}
                    className={`flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-bouton border px-4 text-base ${
                      type === t ? "border-noir bg-noir text-ivoire" : "border-beige bg-blanc"
                    }`}
                  >
                    <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
                    {t === "joueurs" ? "Joueurs individuels" : "Équipes"}
                  </label>
                ))}
              </div>
            </fieldset>
            <ChampTexte
              label={type === "joueurs" ? "Participants (un par ligne)" : "Équipes (une par ligne)"}
              value={noms}
              onChange={(e) => setNoms(e.target.value)}
              rows={6}
              aide={`${listeNoms.length} ${type === "joueurs" ? "participant(s)" : "équipe(s)"} (40 maximum)`}
            />
          </Carte>
          {erreur && <p role="alert" className="rounded-carte border border-bordeaux bg-blanc p-4 text-bordeaux">{erreur}</p>}
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            {enCours && (
              <Bouton variante="contour" onClick={() => naviguer("/animateur/jeu")}>
                Reprendre la partie en cours
              </Bouton>
            )}
            <Bouton taille="grand" onClick={lancer} disabled={!quiz || problemes.length > 0}>
              Lancer la dégustation
            </Bouton>
          </div>
        </div>
      </Page>
    </>
  );
}
