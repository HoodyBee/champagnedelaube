import { useEffect, useRef, useState } from "react";
import { Scene, type DonneesScene } from "../../components/jeu/Scene";
import { Bouton } from "../../components/ui/Bouton";
import { Carte, Surtitre, Filet } from "../../components/ui/Carte";
import { QrCode } from "../../components/ui/QrCode";
import { Entete } from "../../components/ui/Page";
import { IconeFleche } from "../../components/jeu/icones";
import { Logo } from "../../components/brand/Logo";
import { hoteAvancer, hoteRetour, hoteResultats, hoteTerminer, lireJeton, type EtatSession, type ResultatsHote } from "../../lib/multijoueur";
import { classer } from "../../lib/ranking";
import { urlPourChemin, naviguer } from "../../lib/routeur";
import { useSession, tempsRestant, useTick } from "../../state/session-en-ligne";
import type { Etape } from "../../lib/flow";
import type { Question } from "../../types/quiz";

/** Écran de l'hôte (projecteur). Il pilote la partie : salle d'attente, puis chaque étape. */
export function Hote({ code }: { code: string }) {
  const jeton = lireJeton(code);
  const { etat, erreur, decalage, rafraichir } = useSession(code);
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [resultats, setResultats] = useState<ResultatsHote | null>(null);
  /** L'indice reste masqué tant que l'animateur ne l'affiche pas. */
  const [indice, setIndice] = useState(false);
  const dejaAvance = useRef<string | null>(null);
  const indiceDejaAffiche = useRef<string | null>(null);
  useTick(250);

  // Nouvelle question : l'indice repart masqué.
  useEffect(() => {
    const cle = String(etat?.session.etapeIndex ?? "");
    if (indiceDejaAffiche.current !== cle) {
      indiceDejaAffiche.current = cle;
      setIndice(false);
    }
  }, [etat?.session.etapeIndex]);

  const restant = tempsRestant(etat, decalage);
  const genre = etat?.session.genre ?? null;
  const etapeIndex = etat?.session.etapeIndex ?? -1;

  async function action(fn: (c: string, j: string) => Promise<unknown>) {
    setOccupe(true);
    setMessage(null);
    try {
      await fn(code, jeton);
      await rafraichir();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setOccupe(false);
    }
  }

  // Résultats en direct pendant une question.
  useEffect(() => {
    if (genre !== "question" || !jeton) return;
    let annule = false;
    const charger = () => hoteResultats(code, jeton).then((r) => !annule && setResultats(r)).catch(() => {});
    void charger();
    const id = window.setInterval(() => void charger(), 1500);
    return () => {
      annule = true;
      window.clearInterval(id);
    };
  }, [genre, code, jeton, etapeIndex]);

  // Fin du chrono : la correction s'affiche automatiquement, une seule fois par question.
  useEffect(() => {
    if (genre !== "question" || restant === null || restant > 0) return;
    const cle = String(etapeIndex);
    if (dejaAvance.current === cle) return;
    dejaAvance.current = cle;
    void action(hoteAvancer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restant, genre, etapeIndex]);

  if (!jeton) {
    return (
      <>
        <Entete retour={{ libelle: "Accueil", chemin: "/" }} />
        <main className="mx-auto max-w-xl p-8">
          <h1 className="text-3xl">Partie non pilotable depuis cet appareil</h1>
          <p className="mt-4 text-noir-doux">
            Le jeton de l'animateur est absent sur cet appareil. Ouvrez la partie depuis l'appareil qui l'a créée.
          </p>
        </main>
      </>
    );
  }
  if (!etat) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-8 text-center">
        {erreur ? (
          <div className="space-y-4">
            <p role="alert" className="text-bordeaux">{erreur}</p>
            <Bouton variante="contour" onClick={() => void rafraichir()}>Réessayer</Bouton>
          </div>
        ) : (
          <p className="pulsation text-noir-doux">Connexion à la partie…</p>
        )}
      </main>
    );
  }

  const s = etat.session;
  const lien = urlPourChemin(`/rejoindre/${code}`);
  const termine = s.statut === "termine";

  return (
    <div className="flex min-h-dvh flex-col bg-ivoire">
      <Entete
        retour={{ libelle: "Accueil", chemin: "/" }}
        actions={
          <span className="font-texte text-sm text-noir-doux">
            Code <strong className="tracking-[0.2em] text-noir">{code}</strong>
          </span>
        }
      />
      {erreur && <p role="status" className="bg-or-pale px-4 py-2 text-center text-sm">Connexion interrompue, nouvelle tentative automatique…</p>}

      {genre === null ? (
        <div className="mx-auto grid w-full max-w-6xl flex-1 gap-10 p-6 md:grid-cols-[auto_1fr] md:p-10">
          <div className="flex flex-col items-center gap-6">
            <Logo variante="sans-terroirs" className="h-40 w-40" />
            <QrCode valeur={lien} taille={300} />
          </div>
          <div className="flex flex-col gap-6">
            <Surtitre>Salle d'attente · {s.titre}</Surtitre>
            <h1 className="text-5xl md:text-6xl">Rejoignez la dégustation</h1>
            <Filet />
            <p className="text-xl">
              Sur votre smartphone, ouvrez <strong className="break-all">{lien}</strong> ou saisissez le code{" "}
              <strong className="font-texte text-3xl tracking-[0.25em]">{code}</strong>.
            </p>
            <Carte>
              <p className="mb-3 font-texte text-lg">
                {etat.participants} participant(s) connecté(s)
              </p>
              <ul className="flex flex-wrap gap-2">
                {etat.joueurs.map((j) => (
                  <li key={j.id} className="rounded-bouton border border-beige bg-ivoire px-3 py-1.5 text-base">
                    {j.pseudo}
                  </li>
                ))}
                {etat.joueurs.length === 0 && <li className="text-noir-doux">En attente des premiers participants…</li>}
              </ul>
            </Carte>
            <div className="flex flex-wrap gap-3">
              <Bouton taille="grand" onClick={() => void action(hoteAvancer)} disabled={occupe || termine} icone={<IconeFleche />}>
                Lancer la dégustation
              </Bouton>
              <Bouton variante="discret" onClick={() => naviguer("/")}>Quitter l'écran</Bouton>
            </div>
            {message && <p role="alert" className="text-bordeaux">{message}</p>}
          </div>
        </div>
      ) : (
        <div className="grid flex-1 gap-0 lg:grid-cols-[1fr_340px]">
          <div className="min-h-[60dvh] overflow-y-auto lg:h-[calc(100dvh-68px)]">
            <Scene donnees={{ ...donneesPourScene(etat, resultats, restant), indiceAffiche: indice }} />
          </div>
          <aside className="flex flex-col gap-4 border-t border-beige bg-blanc p-5 lg:overflow-y-auto lg:border-l lg:border-t-0">
            <Surtitre>Commandes de l'animateur</Surtitre>
            {genre === "question" && (
              <div className="space-y-3">
                <p className="text-sm text-noir-doux">
                  {resultats?.repondus ?? 0} / {etat.participants} réponses reçues. La correction s'affiche à la fin du chrono ou dès que vous révélez.
                </p>
                {(etat.session.payload as { indice?: string }).indice && (
                  <Bouton variante="contour" className="w-full text-sm" onClick={() => setIndice((v) => !v)}>
                    {indice ? "Masquer l'indice" : "Afficher l'indice"}
                  </Bouton>
                )}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Bouton variante="contour" onClick={() => void action(hoteRetour)} disabled={occupe || termine || etapeIndex <= 0} icone={<IconeFleche sens="gauche" />}>
                Retour
              </Bouton>
              <Bouton variante={genre === "question" ? "or" : "principal"} onClick={() => void action(hoteAvancer)} disabled={occupe || termine} icone={<IconeFleche />}>
                {genre === "question" ? "Révéler" : "Suivant"}
              </Bouton>
            </div>
            <section aria-label="Classement" className="space-y-2">
              <Surtitre>Classement</Surtitre>
              {classer(etat.classement.map((c) => ({ id: c.id, nom: c.pseudo, score: c.total }))).slice(0, 10).map((l) => (
                <div key={l.id} className="flex justify-between rounded-carte border border-beige px-3 py-2 text-sm">
                  <span>{l.rang}. {l.nom}</span>
                  <span className="font-texte font-bold tabular-nums">{l.score} pts</span>
                </div>
              ))}
              {etat.classement.length === 0 && <p className="text-sm text-noir-doux">Les scores apparaîtront après la première correction.</p>}
            </section>
            <div className="mt-auto space-y-2 pt-4">
              {message && <p role="alert" className="text-sm text-bordeaux">{message}</p>}
              <Bouton variante="danger" className="w-full text-sm" disabled={occupe || termine} onClick={() => {
                if (window.confirm("Terminer la partie maintenant ? Les participants ne pourront plus répondre.")) void action(hoteTerminer);
              }}>
                Terminer la partie
              </Bouton>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

/** Étape du déroulé reconstruite à partir de l'état serveur. */
function etapeDepuisSession(s: EtatSession["session"]): Etape {
  switch (s.genre) {
    case "cuvee":
    case "degustation":
    case "classement":
      return { genre: s.genre, manche: (s.manche ?? 1) as 1 | 2 | 3 };
    case "question":
    case "correction":
      return { genre: s.genre, manche: (s.manche ?? 1) as 1 | 2 | 3, index: (s.question ?? 0) as 0 | 1 | 2 };
    case "final":
    case "podium":
    case "fin":
      return { genre: s.genre };
    default:
      return { genre: "fin" };
  }
}

function donneesPourScene(etat: EtatSession, resultats: ResultatsHote | null, restant: number | null): DonneesScene {
  const s = etat.session;
  const p = s.payload as Record<string, unknown>;
  const etape = etapeDepuisSession(s);
  const texte = (v: unknown) => (typeof v === "string" ? v : "");
  const reponses = Array.isArray(p.reponses) ? (p.reponses as string[]) : [];

  const question: Question | undefined =
    (s.genre === "question" || s.genre === "correction") && reponses.length === 4
      ? {
          id: "",
          intitule: texte(p.intitule),
          reponses: reponses as Question["reponses"],
          bonneReponse: (typeof p.bonneReponse === "number" ? p.bonneReponse : 0) as Question["bonneReponse"],
          explication: texte(p.explication),
          chrono: (s.chrono ?? 20) as Question["chrono"],
          difficulte: "moyen",
          indice: texte(p.indice) || undefined,
          image: texte(p.image) || undefined,
          source: texte(p.source),
        }
      : undefined;

  return {
    etape,
    cuvee:
      s.genre === "cuvee" || s.genre === "degustation"
        ? { nom: texte(p.nom), domaine: texte(p.domaine), description: texte(p.description), consigneDegustation: texte(p.consigne), photo: texte(p.photo) || undefined }
        : undefined,
    question,
    classement: classer(etat.classement.map((c) => ({ id: c.id, nom: c.pseudo, score: c.total }))),
    reponses: s.genre === "question" ? { repondus: resultats?.repondus ?? 0, total: etat.participants } : undefined,
    repartition: s.genre === "question" ? resultats?.repartition : undefined,
    chrono: s.genre === "question" && restant !== null ? { restant, total: s.chrono ?? 20 } : undefined,
    indiceAffiche: false,
  };
}
