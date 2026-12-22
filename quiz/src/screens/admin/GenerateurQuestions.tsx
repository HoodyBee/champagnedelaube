import { useMemo, useState } from "react";
import { AdminLayout } from "./AdminLayout";
import { Carte, Surtitre } from "../../components/ui/Carte";
import { Bouton } from "../../components/ui/Bouton";
import { Champ, ChampListe, ChampTexte } from "../../components/ui/Champ";
import { useBibliotheque } from "../../state/bibliotheque-hook";
import { enregistrerQuiz } from "../../lib/bibliotheque";
import { analyserQuestions } from "../../lib/questions-json";
import {
  construireConsigne,
  enregistrerCleIA,
  genererAvecIA,
  lireCleIA,
  MODELE_IA,
  THEMES,
  URL_API_IA,
} from "../../lib/generateur-ia";
import { LETTRES, type NumeroManche, type Question, type ThemeGenerateur } from "../../types/quiz";

/**
 * Générateur de questions. Trois manières d'alimenter une manche, toutes passent
 * par le même aperçu et la même vérification humaine :
 *  1. copier la consigne, la coller dans un assistant, puis coller la réponse ;
 *  2. (facultatif) générer avec une clé d'API, stockée dans ce navigateur ;
 *  3. coller directement un JSON écrit à la main.
 */
export function GenerateurQuestions() {
  const quizzes = useBibliotheque();
  const [theme, setTheme] = useState<ThemeGenerateur>("Champagne");
  const [nomCuvee, setNomCuvee] = useState("");
  const [descriptionCuvee, setDescriptionCuvee] = useState("");
  const [cle, setCle] = useState(() => lireCleIA());
  const [cleEnregistree, setCleEnregistree] = useState(() => lireCleIA() !== "");
  const [afficherCle, setAfficherCle] = useState(false);
  const [json, setJson] = useState("");
  const [analyse, setAnalyse] = useState<ReturnType<typeof analyserQuestions> | null>(null);
  const [quizId, setQuizId] = useState(quizzes[0]?.id ?? "");
  const [manche, setManche] = useState<NumeroManche>(1);
  const [miseAJourCuvee, setMiseAJourCuvee] = useState(true);
  const [verifie, setVerifie] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);

  const consigne = useMemo(
    () => construireConsigne({ theme, nomCuvee, descriptionCuvee }),
    [theme, nomCuvee, descriptionCuvee],
  );
  const quiz = quizzes.find((q) => q.id === quizId);
  const mancheCible = quiz?.manches[manche - 1];
  const sansSource = analyse?.questions.some((q) => !q.source.trim()) ?? false;

  async function copierConsigne() {
    try {
      await navigator.clipboard.writeText(consigne);
      setCopie(true);
      window.setTimeout(() => setCopie(false), 2000);
    } catch {
      setErreur("Copie impossible sur cet appareil : sélectionnez le texte de la consigne et copiez-le.");
    }
  }

  function enregistrerCle() {
    enregistrerCleIA(cle);
    setCleEnregistree(cle.trim() !== "");
    setMessage(cle.trim() ? "Clé enregistrée dans ce navigateur." : "Clé effacée de ce navigateur.");
  }

  async function genererIA() {
    setErreur(null);
    setMessage(null);
    setOccupe(true);
    try {
      const reponse = await genererAvecIA(cle.trim(), consigne);
      setJson(reponse);
      setAnalyse(analyserQuestions(reponse));
      setVerifie(false);
      setMessage("Réponse reçue. Vérifiez l'aperçu avant d'enregistrer.");
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  }

  function apercu() {
    setErreur(null);
    setMessage(null);
    setVerifie(false);
    setAnalyse(analyserQuestions(json));
  }

  function coller() {
    if (!quiz || !mancheCible || !analyse || analyse.questions.length !== 3) return;
    const remplacees = mancheCible.questions.map((q) => q.intitule || "(question vide)").join("\n- ");
    if (!window.confirm(`Remplacer les 3 questions de la manche ${manche} de « ${quiz.titre} » ?\n\n- ${remplacees}`)) return;
    const nouvelles = analyse.questions as [Question, Question, Question];
    const manches = quiz.manches.map((m) =>
      m.numero !== manche
        ? m
        : {
            ...m,
            questions: nouvelles,
            cuvee: miseAJourCuvee && nomCuvee.trim()
              ? { ...m.cuvee, nom: nomCuvee.trim(), description: descriptionCuvee.trim() || m.cuvee.description }
              : m.cuvee,
          },
    ) as typeof quiz.manches;
    try {
      enregistrerQuiz({ ...quiz, manches });
      setMessage(`Questions enregistrées dans la manche ${manche} de « ${quiz.titre} ».`);
      setAnalyse(null);
      setJson("");
      setVerifie(false);
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  const peutColler = !!analyse && analyse.questions.length === 3 && verifie && !sansSource && !!quiz;

  return (
    <AdminLayout titre="Générateur de questions" retour={{ libelle: "Configuration", chemin: "/admin/accueil" }}>
      <p className="mb-8 max-w-3xl text-lg leading-relaxed text-noir-doux">
        Préparez trois questions pour une manche. Chaque question doit pouvoir être vérifiée : vérifiez-les une à une avant de les enregistrer.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <Carte className="space-y-5">
          <Surtitre>1 · Thème et cuvée</Surtitre>
          <ChampListe label="Thème" value={theme} onChange={(e) => setTheme(e.target.value as ThemeGenerateur)}>
            {THEMES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </ChampListe>
          <Champ label="Nom de la cuvée" value={nomCuvee} onChange={(e) => setNomCuvee(e.target.value)} placeholder="Ex. : Cuvée Opéra" />
          <ChampTexte
            label="Description de la cuvée (ou sujet, si le thème est « Libre »)"
            value={descriptionCuvee}
            onChange={(e) => setDescriptionCuvee(e.target.value)}
            aide="Modifiable à chaque génération. C'est la seule information sur la cuvée que la consigne transmet."
          />
          <details className="rounded-carte border border-beige p-4">
            <summary className="cursor-pointer text-sm font-medium">Voir la consigne</summary>
            <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-noir-doux">{consigne}</pre>
          </details>
          <Bouton variante="contour" onClick={copierConsigne} className="w-full">
            {copie ? "Consigne copiée" : "Copier la consigne (pour un assistant)"}
          </Bouton>
        </Carte>

        <Carte className="space-y-5">
          <Surtitre>2 · Clé d'API (facultative)</Surtitre>
          <p className="text-sm leading-relaxed text-noir-doux">
            Sans clé, copiez la consigne dans l'assistant de votre choix, puis collez sa réponse ci-dessous.
            Avec une clé, la consigne est envoyée à l'API Anthropic ({URL_API_IA}, modèle {MODELE_IA}) et à elle seule.
            La clé reste dans ce navigateur : elle n'est jamais envoyée ailleurs et n'apparaît dans aucun export.
          </p>
          <div className="flex gap-2">
            <input
              type={afficherCle ? "text" : "password"}
              value={cle}
              onChange={(e) => setCle(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              aria-label="Clé d'API"
              placeholder="Clé d'API (facultatif)"
              className="min-h-11 flex-1 rounded-bouton border border-beige bg-blanc px-3 focus:border-or focus:outline-none"
            />
            <Bouton variante="discret" className="text-sm" onClick={() => setAfficherCle((v) => !v)}>
              {afficherCle ? "Masquer" : "Afficher"}
            </Bouton>
          </div>
          <div className="flex flex-wrap gap-2">
            <Bouton variante="contour" onClick={enregistrerCle}>Enregistrer la clé sur cet appareil</Bouton>
            {cleEnregistree && (
              <Bouton variante="danger" onClick={() => { setCle(""); enregistrerCleIA(""); setCleEnregistree(false); setMessage("Clé effacée de ce navigateur."); }}>
                Effacer la clé
              </Bouton>
            )}
          </div>
          <Bouton onClick={genererIA} disabled={!cleEnregistree || occupe} className="w-full">
            {occupe ? "Génération en cours…" : "Générer 3 questions avec l'API"}
          </Bouton>
          {!cleEnregistree && <p className="text-xs text-noir-doux">Enregistrez une clé pour activer la génération automatique.</p>}
        </Carte>
      </div>

      <Carte className="mt-6 space-y-5">
        <Surtitre>3 · Coller le JSON et vérifier l'aperçu</Surtitre>
        <ChampTexte
          label="Réponse de l'assistant ou JSON écrit à la main"
          value={json}
          onChange={(e) => setJson(e.target.value)}
          rows={8}
          className="font-mono text-sm"
          aide="Format : un objet « questions » avec exactement 3 questions (intitule, reponses, bonneReponse A–D, explication, chrono 10/20/30, difficulte, indice, image, source)."
        />
        <div className="flex flex-wrap gap-3">
          <Bouton variante="contour" onClick={apercu} disabled={!json.trim()}>Analyser et afficher l'aperçu</Bouton>
          {json && (
            <Bouton variante="discret" onClick={() => { setJson(""); setAnalyse(null); }}>Vider</Bouton>
          )}
        </div>

        {erreur && <p role="alert" className="rounded-carte border border-bordeaux bg-blanc p-4 text-bordeaux">{erreur}</p>}
        {message && <p role="status" className="rounded-carte border border-or bg-or-pale p-4">{message}</p>}

        {analyse && analyse.erreurs.length > 0 && (
          <div className="rounded-carte border border-bordeaux bg-blanc p-4">
            <p className="mb-2 font-medium text-bordeaux">Le JSON ne peut pas être enregistré en l'état :</p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-bordeaux">
              {analyse.erreurs.map((er) => (
                <li key={er}>{er}</li>
              ))}
            </ul>
          </div>
        )}

        {analyse && analyse.questions.length === 3 && (
          <section aria-label="Aperçu des questions" className="space-y-4">
            <Surtitre>Aperçu : 3 questions</Surtitre>
            {analyse.questions.map((q, i) => (
              <article key={q.id} className="rounded-carte border border-beige p-5">
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-noir-doux">
                  <span className="font-medium text-noir">Question {i + 1}</span>
                  <span>· {q.chrono} s</span>
                  <span>· {q.difficulte}</span>
                  {q.image && <span>· image</span>}
                </div>
                <h3 className="text-xl">{q.intitule}</h3>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {q.reponses.map((r, j) => (
                    <li
                      key={LETTRES[j]}
                      className={`rounded-bouton border px-3 py-2 text-sm ${j === q.bonneReponse ? "border-or bg-or-pale font-medium" : "border-beige"}`}
                    >
                      <span className="font-texte font-bold">{LETTRES[j]}.</span> {r}
                      {j === q.bonneReponse && <span className="ml-2 text-xs">(bonne réponse)</span>}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm"><span className="font-medium">Explication :</span> {q.explication}</p>
                {q.indice && <p className="mt-1 text-sm"><span className="font-medium">Indice :</span> {q.indice}</p>}
                <p className={`mt-2 text-sm ${q.source.trim() ? "text-noir-doux" : "font-medium text-bordeaux"}`}>
                  Source à vérifier : {q.source.trim() || "absente"}
                </p>
              </article>
            ))}

            <div className="space-y-4 rounded-carte border border-or bg-blanc p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <ChampListe label="Quiz de destination" value={quizId} onChange={(e) => setQuizId(e.target.value)}>
                  {quizzes.map((q) => (
                    <option key={q.id} value={q.id}>{q.titre}</option>
                  ))}
                </ChampListe>
                <ChampListe label="Manche" value={manche} onChange={(e) => setManche(Number(e.target.value) as NumeroManche)}>
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>Manche {n}{quiz?.manches[n - 1]?.cuvee.nom ? ` – ${quiz.manches[n - 1].cuvee.nom}` : ""}</option>
                  ))}
                </ChampListe>
              </div>
              {mancheCible && (
                <p className="text-sm text-noir-doux">
                  Les 3 questions actuelles de la manche {manche} seront remplacées.
                </p>
              )}
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" checked={miseAJourCuvee} onChange={(e) => setMiseAJourCuvee(e.target.checked)} className="mt-1 h-4 w-4 accent-noir" />
                <span>Mettre aussi à jour le nom et la description de la cuvée de cette manche avec les champs ci-dessus</span>
              </label>
              <label className="flex items-start gap-3 font-medium">
                <input type="checkbox" checked={verifie} onChange={(e) => setVerifie(e.target.checked)} className="mt-1 h-5 w-5 accent-noir" />
                <span>J'ai vérifié chaque question à partir de sa source. Je suis responsable de leur exactitude.</span>
              </label>
              {sansSource && <p className="text-sm text-bordeaux">Une question n'a pas de source : elle ne peut pas être enregistrée.</p>}
              <Bouton onClick={coller} disabled={!peutColler} taille="grand" className="w-full">
                Coller ces 3 questions dans la manche {manche}
              </Bouton>
            </div>
          </section>
        )}
      </Carte>
    </AdminLayout>
  );
}
