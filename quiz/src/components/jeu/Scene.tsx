import type { Etape } from "../../lib/flow";
import { libelleEtape } from "../../lib/flow";
import { LETTRES, type Cuvee, type Question } from "../../types/quiz";
import type { LigneClassement } from "../../lib/ranking";
import { podium } from "../../lib/ranking";
import { Chronometre } from "../ui/Chronometre";
import { EmplacementPhoto } from "../brand/EmplacementPhoto";
import { Filet, Surtitre } from "../ui/Carte";
import { IconeCoche } from "./icones";
import { SITE_VIGNERONS } from "../../lib/site";

/**
 * Rendu d'une étape sur l'écran principal (projecteur, télévision ou tablette).
 * Utilisé à l'identique par le mode animateur et par l'écran de l'hôte multijoueur :
 * seules les données fournies changent.
 */
export interface DonneesScene {
  etape: Etape;
  /** Cuvée de la manche (étapes présentation et dégustation). */
  cuvee?: Cuvee;
  /** Question affichée ; à la correction, elle contient la bonne réponse et l'explication. */
  question?: Question;
  /** Classement actuel (étapes classement, final, podium). */
  classement?: LigneClassement[];
  /** Points gagnés à la dernière question (correction). */
  gains?: { nom: string; points: number }[];
  /** Nombre de réponses par choix, pendant la question (multijoueur). */
  repartition?: number[];
  /** Nombre de participants ayant répondu / total. */
  reponses?: { repondus: number; total: number };
  chrono?: { restant: number; total: number };
  indiceAffiche?: boolean;
}

export function Scene({ donnees }: { donnees: DonneesScene }) {
  const { etape, cuvee, question, classement = [], gains, repartition, reponses, chrono, indiceAffiche } = donnees;

  return (
    <section key={JSON.stringify(etape)} className="apparition mx-auto flex min-h-full w-full max-w-6xl flex-col gap-6 p-6 md:p-10">
      <header className="flex items-center justify-between gap-4">
        <Surtitre>{libelleEtape(etape)}</Surtitre>
        {reponses && etape.genre === "question" && (
          <span className="whitespace-nowrap font-texte text-sm text-noir-doux">
            {reponses.repondus} / {reponses.total} réponses
          </span>
        )}
      </header>

      {etape.genre === "cuvee" && cuvee && (
        <div className="grid flex-1 items-center gap-8 md:grid-cols-2">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-carte border border-beige bg-blanc">
            <EmplacementPhoto src={cuvee.photo} legende={cuvee.nom || `Manche ${etape.genre === "cuvee" ? etape.manche : ""}`} />
          </div>
          <div className="space-y-5">
            <Surtitre>Manche {etape.manche}</Surtitre>
            <h1 className="text-5xl md:text-6xl">{cuvee.nom || "Nom de la cuvée à compléter"}</h1>
            {cuvee.domaine && <p className="font-texte text-2xl text-noir-doux">{cuvee.domaine}</p>}
            <Filet />
            <p className="text-xl leading-relaxed">{cuvee.description || "Présentation à compléter."}</p>
          </div>
        </div>
      )}

      {etape.genre === "degustation" && cuvee && (
        <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
          <Surtitre>Dégustation</Surtitre>
          <h1 className="text-5xl md:text-6xl">{cuvee.nom}</h1>
          <Filet />
          <p className="max-w-3xl text-2xl leading-relaxed">{cuvee.consigneDegustation || "Prenez le temps de goûter."}</p>
        </div>
      )}

      {etape.genre === "question" && question && (
        <div className="flex flex-1 flex-col gap-8">
          <div className="flex items-start justify-between gap-6">
            <h1 className="max-w-4xl text-4xl leading-tight md:text-5xl">{question.intitule}</h1>
            {chrono && <Chronometre restant={chrono.restant} total={chrono.total} />}
          </div>
          {question.image && <img src={question.image} alt="" className="max-h-64 self-center rounded-carte object-contain" />}
          {indiceAffiche && question.indice && (
            <p className="apparition rounded-carte border border-or bg-or-pale px-5 py-3 font-texte text-lg">
              Indice : {question.indice}
            </p>
          )}
          <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
            {question.reponses.map((texte, i) => (
              <ReponseTuile
                key={LETTRES[i]}
                lettre={LETTRES[i]}
                texte={texte}
                indice={i}
                pourcentage={repartition && reponses?.total ? Math.round((repartition[i] / Math.max(reponses.total, 1)) * 100) : undefined}
              />
            ))}
          </div>
        </div>
      )}

      {etape.genre === "correction" && question && (
        <div className="flex flex-1 flex-col gap-8">
          <h1 className="max-w-4xl text-3xl leading-snug md:text-4xl">{question.intitule}</h1>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {question.reponses.map((texte, i) => (
              <ReponseTuile
                key={LETTRES[i]}
                lettre={LETTRES[i]}
                texte={texte}
                indice={i}
                bonne={i === question.bonneReponse}
                attenuee={i !== question.bonneReponse}
              />
            ))}
          </div>
          <div className="apparition lueur-or rounded-carte border border-or bg-blanc p-6">
            <Surtitre>Explication</Surtitre>
            <p className="mt-2 font-texte text-xl leading-relaxed">{question.explication}</p>
            <p className="mt-3 text-sm text-noir-doux">Source : {question.source}</p>
          </div>
          {gains && gains.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {gains.map((g) => (
                <span key={g.nom} className="rounded-bouton border border-beige bg-blanc px-4 py-2 text-base">
                  <strong className="font-medium">{g.nom}</strong> <span className="text-noir-doux">+{g.points}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {etape.genre === "classement" && <Liste titre={`Classement après la manche ${etape.manche}`} lignes={classement} />}
      {etape.genre === "final" && <Liste titre="Classement final" lignes={classement} />}

      {etape.genre === "podium" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-10">
          <Surtitre>Podium</Surtitre>
          <div className="flex items-end justify-center gap-4 md:gap-8">
            {[2, 1, 3].map((rang) => {
              const lignes = podium(classement).filter((l) => l.rang === rang);
              const hauteur = rang === 1 ? "h-64" : rang === 2 ? "h-48" : "h-36";
              return (
                <div key={rang} className="flex w-44 flex-col items-center gap-3 md:w-60">
                  <div className="min-h-16 text-center">
                    {lignes.map((l) => (
                      <p key={l.id} className="text-xl font-medium md:text-2xl">
                        {l.nom}
                      </p>
                    ))}
                    {lignes.length > 0 && (
                      <p className="font-texte text-sm text-noir-doux">
                        {lignes[0].score} pts{lignes.length > 1 ? " · ex æquo" : ""}
                      </p>
                    )}
                  </div>
                  <div
                    className={`${hauteur} flex w-full items-start justify-center rounded-t-carte border border-b-0 pt-4 ${
                      rang === 1 ? "border-or bg-or-pale" : "border-beige bg-blanc"
                    }`}
                  >
                    <span className="font-texte text-5xl font-bold">{rang}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {etape.genre === "fin" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
          <img src={`${import.meta.env.BASE_URL}brand/logos/avatar.png`} alt="" className="h-28 w-28" />
          <h1 className="text-5xl md:text-6xl">Merci pour cette dégustation</h1>
          <Filet />
          <p className="max-w-2xl text-xl leading-relaxed">Découvrez les vignerons de Champagne de l'Aube et leurs cuvées de caractère.</p>
          <a
            href={SITE_VIGNERONS}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-14 items-center rounded-bouton bg-noir px-8 text-lg font-medium text-ivoire hover:bg-noir-doux"
          >
            Découvrir les vignerons
          </a>
        </div>
      )}
    </section>
  );
}

const STYLE_TUILE = ["bg-reponse-a text-blanc", "bg-reponse-b text-noir", "bg-reponse-c text-blanc", "bg-reponse-d text-blanc"];

function ReponseTuile({
  lettre,
  texte,
  indice,
  bonne,
  attenuee,
  pourcentage,
}: {
  lettre: string;
  texte: string;
  indice: number;
  bonne?: boolean;
  attenuee?: boolean;
  pourcentage?: number;
}) {
  return (
    <div
      className={`relative flex min-h-24 items-center gap-5 overflow-hidden rounded-carte px-6 py-5 transition duration-500 ${STYLE_TUILE[indice]} ${
        attenuee ? "opacity-30" : ""
      } ${bonne ? "lueur-or ring-4 ring-or ring-offset-2 ring-offset-ivoire" : ""}`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-current font-texte text-2xl font-bold">
        {lettre}
      </span>
      <span className="flex-1 text-2xl leading-snug md:text-3xl">{texte}</span>
      {bonne && (
        <span className="flex items-center gap-1 rounded-bouton bg-noir px-3 py-1 text-sm font-medium text-ivoire">
          <IconeCoche className="h-4 w-4" /> Bonne réponse
        </span>
      )}
      {pourcentage !== undefined && <span className="whitespace-nowrap font-texte text-2xl font-bold tabular-nums opacity-90">{pourcentage} %</span>}
    </div>
  );
}

function Liste({ titre, lignes }: { titre: string; lignes: LigneClassement[] }) {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <h1 className="text-4xl md:text-5xl">{titre}</h1>
      <ol className="mx-auto w-full max-w-3xl space-y-3">
        {lignes.slice(0, 12).map((l) => (
          <li
            key={l.id}
            className={`flex items-center gap-4 rounded-carte border px-5 py-3 text-xl ${
              l.rang === 1 ? "border-or bg-or-pale" : "border-beige bg-blanc"
            }`}
          >
            <span className="w-14 font-texte text-2xl font-bold tabular-nums">{l.rang}</span>
            <span className="flex-1 font-medium">
              {l.nom}
              {l.exAequo && <span className="ml-2 text-sm font-normal text-noir-doux">ex æquo</span>}
            </span>
            <span className="font-texte text-2xl font-bold tabular-nums">{l.score} pts</span>
          </li>
        ))}
        {lignes.length === 0 && <li className="text-noir-doux">Aucun participant pour le moment.</li>}
      </ol>
    </div>
  );
}
