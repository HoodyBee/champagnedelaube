import { useEffect, useState } from "react";
import { Entete } from "../../components/ui/Page";
import { Bouton } from "../../components/ui/Bouton";
import { Surtitre } from "../../components/ui/Carte";
import { Scene, type DonneesScene } from "../../components/jeu/Scene";
import { IconeFleche } from "../../components/jeu/icones";
import { estQuestion, progression } from "../../lib/flow";
import { LETTRES } from "../../types/quiz";
import { classer } from "../../lib/ranking";
import { naviguer } from "../../lib/routeur";
import { useMinuteur } from "../../state/minuteur";
import {
  chargerPartie,
  definirPoints,
  effacerPartie,
  estTerminee,
  etapeCourante,
  pointsAutomatiques,
  repondre,
  retour,
  sauvegarderPartie,
  suivant,
  type PartieLocale,
} from "../../state/partie-locale";

/** Écran de jeu du mode animateur : l'écran principal à gauche, les commandes à droite. */
export function JeuAnimateur() {
  const [partie, setPartie] = useState<PartieLocale | null>(() => chargerPartie());
  const [indiceAffiche, setIndiceAffiche] = useState(false);

  useEffect(() => {
    if (partie) sauvegarderPartie(partie);
  }, [partie]);

  const etape = partie ? etapeCourante(partie) : undefined;
  // La question est affichée pendant la question ET pendant sa correction.
  const question =
    partie && etape && (etape.genre === "question" || etape.genre === "correction")
      ? partie.quiz.manches[etape.manche - 1].questions[etape.index]
      : undefined;
  const chrono = question ? question.chrono : 20;
  const minuteur = useMinuteur(chrono, `${partie?.courant.etape}`);

  // Raccourcis clavier : flèches pour avancer et revenir (pratique sur tablette avec clavier).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.target instanceof HTMLElement) || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight") setPartie((p) => (p ? suivant(p) : p));
      if (e.key === "ArrowLeft") setPartie((p) => (p ? retour(p) : p));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => setIndiceAffiche(false), [partie?.courant.etape]);

  if (!partie || !etape) {
    return (
      <>
        <Entete retour={{ libelle: "Accueil", chemin: "/" }} />
        <main className="mx-auto max-w-xl p-8 text-center">
          <h1 className="text-3xl">Aucune partie en cours</h1>
          <p className="mt-4 text-noir-doux">Préparez une dégustation pour la commencer.</p>
          <Bouton className="mt-8" onClick={() => naviguer("/animateur")}>Préparer une partie</Bouton>
        </main>
      </>
    );
  }

  const participants = partie.courant.participants;
  const lignes = classer(participants);
  const estQ = estQuestion(etape);

  const cuvee = etape.genre === "cuvee" || etape.genre === "degustation"
    ? partie.quiz.manches[etape.manche - 1].cuvee
    : undefined;

  const donnees: DonneesScene = {
    etape,
    cuvee,
    question,
    classement: lignes,
    indiceAffiche,
    chrono: estQ ? { restant: minuteur.restant, total: chrono } : undefined,
    reponses: estQ
      ? {
          repondus: Object.values(partie.courant.reponses).filter((v) => v !== null && v !== undefined).length,
          total: participants.length,
        }
      : undefined,
    repartition: estQ && question
      ? question.reponses.map((_, i) => Object.values(partie.courant.reponses).filter((v) => v === i).length)
      : undefined,
  };
  if (etape.genre === "correction") {
    donnees.gains = participants
      .map((p) => ({ nom: p.nom, points: partie.courant.gains[p.id] ?? 0 }))
      .filter((g) => g.points > 0);
  }

  const termine = estTerminee(partie);
  const libelleSuivant = estQ ? "Valider" : termine ? "Terminé" : "Suivant";

  return (
    <div className="flex min-h-dvh flex-col bg-ivoire">
      <Entete
        retour={{ libelle: "Accueil", chemin: "/" }}
        actions={
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Réinitialiser cette partie ? Les scores seront perdus.")) {
                effacerPartie();
                setPartie(null);
              }
            }}
            className="rounded-bouton px-3 py-2 text-sm text-bordeaux hover:bg-beige"
          >
            Réinitialiser la partie
          </button>
        }
      />
      <div className="h-1 w-full bg-beige" aria-hidden="true">
        <div className="h-full bg-or transition-all duration-500" style={{ width: `${progression(partie.etapes, partie.courant.etape) * 100}%` }} />
      </div>

      <div className="grid flex-1 gap-0 lg:grid-cols-[1fr_380px]">
        <div className="min-h-[60dvh] overflow-y-auto lg:h-[calc(100dvh-68px)]">
          <Scene donnees={donnees} />
        </div>

        <aside className="flex flex-col gap-4 border-t border-beige bg-blanc p-5 lg:overflow-y-auto lg:border-l lg:border-t-0">
          <Surtitre>Commandes de l'animateur</Surtitre>

          {estQ && question && (
            <section className="space-y-3" aria-label="Réponses des participants">
              <p className="text-sm text-noir-doux">Touchez la réponse donnée par chacun (ou « Aucune »).</p>
              {participants.map((p) => {
                const choix = partie.courant.reponses[p.id];
                const auto = pointsAutomatiques(partie, p.id);
                const manuel = partie.courant.pointsManuels[p.id];
                return (
                  <div key={p.id} className="rounded-carte border border-beige p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-medium">{p.nom}</span>
                      <span className="text-sm tabular-nums text-noir-doux">{manuel ?? auto} pts</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {question.reponses.map((_, i) => (
                        <button
                          key={LETTRES[i]}
                          type="button"
                          aria-pressed={choix === i}
                          onClick={() => setPartie((pp) => (pp ? repondre(pp, p.id, choix === i ? null : i) : pp))}
                          className={`min-h-11 rounded-bouton border text-base font-bold transition ${
                            choix === i ? "border-noir bg-noir text-ivoire" : "border-beige bg-blanc hover:bg-or-pale"
                          }`}
                        >
                          {LETTRES[i]}
                        </button>
                      ))}
                      <button
                        type="button"
                        aria-pressed={choix === null}
                        onClick={() => setPartie((pp) => (pp ? repondre(pp, p.id, null) : pp))}
                        className={`min-h-11 rounded-bouton border text-xs ${
                          choix === null ? "border-noir bg-beige" : "border-beige bg-blanc hover:bg-or-pale"
                        }`}
                      >
                        Aucune
                      </button>
                    </div>
                    <label className="mt-2 flex items-center justify-between gap-2 text-xs text-noir-doux">
                      Points à la main (facultatif)
                      <input
                        type="number"
                        min={0}
                        step={10}
                        value={manuel ?? ""}
                        placeholder={String(auto)}
                        onChange={(e) =>
                          setPartie((pp) =>
                            pp ? definirPoints(pp, p.id, e.target.value === "" ? null : Number(e.target.value)) : pp,
                          )
                        }
                        className="w-24 rounded-bouton border border-beige px-2 py-1 text-right text-sm text-noir"
                      />
                    </label>
                  </div>
                );
              })}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Bouton variante="contour" onClick={minuteur.relancer} className="text-sm">
                  Relancer le chrono ({chrono} s)
                </Bouton>
                <Bouton variante="discret" onClick={minuteur.basculer} className="text-sm">
                  {minuteur.enMarche ? "Pause" : "Reprendre"}
                </Bouton>
                {question.indice && (
                  <Bouton variante="discret" onClick={() => setIndiceAffiche((v) => !v)} className="text-sm">
                    {indiceAffiche ? "Masquer l'indice" : "Afficher l'indice"}
                  </Bouton>
                )}
              </div>
            </section>
          )}

          {!estQ && (
            <section className="space-y-2" aria-label="Scores">
              {lignes.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-carte border border-beige px-4 py-2">
                  <span>
                    <span className="mr-2 font-texte font-bold">{l.rang}.</span>
                    {l.nom}
                    {l.exAequo && <span className="ml-2 text-xs text-noir-doux">ex æquo</span>}
                  </span>
                  <span className="font-texte font-bold tabular-nums">{l.score} pts</span>
                </div>
              ))}
            </section>
          )}

          <div className="mt-auto grid grid-cols-2 gap-3 pt-4">
            <Bouton
              variante="contour"
              onClick={() => setPartie((p) => (p ? retour(p) : p))}
              disabled={partie.historique.length === 0}
              icone={<IconeFleche sens="gauche" />}
            >
              Retour
            </Bouton>
            {etape.genre === "fin" ? (
              <Bouton
                variante="or"
                onClick={() => {
                  effacerPartie();
                  naviguer("/");
                }}
              >
                Terminer
              </Bouton>
            ) : (
              <Bouton
                variante={estQ ? "or" : "principal"}
                onClick={() => setPartie((p) => (p ? suivant(p) : p))}
                disabled={termine}
                icone={<IconeFleche />}
              >
                {libelleSuivant}
              </Bouton>
            )}
          </div>
          <p className="text-xs text-noir-doux">Raccourcis : flèche droite (suivant), flèche gauche (retour).</p>
        </aside>
      </div>
    </div>
  );
}
