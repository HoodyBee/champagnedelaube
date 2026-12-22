import { useCallback, useEffect, useState } from "react";
import { Bouton } from "../../components/ui/Bouton";
import { Carte, Surtitre, Filet } from "../../components/ui/Carte";
import { Champ } from "../../components/ui/Champ";
import { Chronometre } from "../../components/ui/Chronometre";
import { Logo } from "../../components/brand/Logo";
import { IconeCoche, IconeCroix } from "../../components/jeu/icones";
import { LETTRES } from "../../types/quiz";
import { classer } from "../../lib/ranking";
import { naviguer } from "../../lib/routeur";
import { SITE_VIGNERONS } from "../../lib/site";
import { lireJoueur, memoriserJoueur, oublierJoueur, rejoindrePartie, repondre, type EtatSession } from "../../lib/multijoueur";
import { tempsRestant, useSession, useTick } from "../../state/session-en-ligne";

/** Page de connexion : saisie du code (ou scan du QR code, qui ouvre directement la bonne adresse). */
export function RejoindreCode() {
  const [code, setCode] = useState("");
  return (
    <main className="apparition mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 p-6">
      <div className="text-center">
        <Logo variante="sans-terroirs" className="mx-auto h-36 w-36" />
        <Surtitre className="mt-4">Champagne de l'Aube</Surtitre>
        <h1 className="mt-2 text-4xl">Rejoindre la dégustation</h1>
      </div>
      <Carte className="space-y-5">
        <Champ
          label="Code de la partie"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
          placeholder="ABC123"
          autoCapitalize="characters"
          autoComplete="off"
          className="text-center font-texte text-2xl tracking-[0.3em]"
          aide="Affiché sur l'écran principal, ou scannez le QR code."
        />
        <Bouton taille="grand" className="w-full" disabled={code.length !== 6} onClick={() => naviguer(`/rejoindre/${code}`)}>
          Continuer
        </Bouton>
      </Carte>
    </main>
  );
}

/** Page du participant : pseudonyme, puis suivi de la partie sur son téléphone. */
export function RejoindreAvecCode({ code }: { code: string }) {
  const [joueur, setJoueur] = useState(() => lireJoueur(code));
  const perdreJoueur = useCallback(() => {
    oublierJoueur(code);
    setJoueur(null);
  }, [code]);
  if (!joueur) return <FormulairePseudo code={code} onRejoint={(j) => { memoriserJoueur(code, j); setJoueur(j); }} />;
  return <EcranJoueur code={code} joueur={joueur} onPerdu={perdreJoueur} />;
}

function FormulairePseudo({ code, onRejoint }: { code: string; onRejoint: (j: { id: string; pseudo: string }) => void }) {
  const [pseudo, setPseudo] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  async function valider(e: React.FormEvent) {
    e.preventDefault();
    setOccupe(true);
    setErreur(null);
    try {
      const r = await rejoindrePartie(code, pseudo);
      onRejoint({ id: r.participant, pseudo: r.pseudo });
    } catch (err) {
      setErreur((err as Error).message);
    } finally {
      setOccupe(false);
    }
  }
  return (
    <main className="apparition mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 p-6">
      <div className="text-center">
        <Surtitre>Partie {code}</Surtitre>
        <h1 className="mt-2 text-4xl">Choisissez un pseudonyme</h1>
        <p className="mt-3 text-noir-doux">Un prénom ou un surnom suffit. Aucune donnée personnelle n'est demandée.</p>
      </div>
      <form onSubmit={valider} className="space-y-5">
        <Champ label="Pseudonyme (2 à 20 caractères)" value={pseudo} maxLength={20} minLength={2} onChange={(e) => setPseudo(e.target.value)} required autoComplete="off" />
        {erreur && <p role="alert" className="text-bordeaux">{erreur}</p>}
        <Bouton type="submit" taille="grand" className="w-full" disabled={occupe}>Rejoindre la partie</Bouton>
      </form>
      <button type="button" onClick={() => naviguer("/rejoindre")} className="text-sm text-noir-doux underline">Changer de code</button>
    </main>
  );
}

function EcranJoueur({ code, joueur, onPerdu }: { code: string; joueur: { id: string; pseudo: string }; onPerdu: () => void }) {
  // onPerdu est stable : il ne change pas à chaque rendu.
  const { etat, erreur, decalage, rafraichir } = useSession(code, joueur.id);
  /** Réponse envoyée depuis cet appareil, liée à l'instant de début de la question (une question réouverte repart à zéro). */
  const [envoi, setEnvoi] = useState<{ debut: string | null; choix: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  useTick(250);

  // Le serveur ne reconnaît plus ce participant (partie recréée, par exemple) : on repart du pseudonyme.
  const perdu = etat !== null && !etat.moi && etat.session.statut !== "termine";
  useEffect(() => {
    if (perdu) onPerdu();
  }, [perdu, onPerdu]);
  if (perdu) return null;
  if (!etat) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6 text-center">
        {erreur ? <p role="alert" className="text-bordeaux">{erreur}</p> : <p className="pulsation text-noir-doux">Connexion à la partie…</p>}
      </main>
    );
  }

  const s = etat.session;
  const moi = etat.moi!;
  const rang = `${moi.rang}${moi.rang === 1 ? "er" : "e"}`;

  async function choisir(choix: number) {
    setMessage(null);
    setEnvoi({ debut: s.debut, choix });
    try {
      await repondre(code, moi.id, choix);
      await rafraichir();
    } catch (e) {
      setEnvoi(null);
      setMessage((e as Error).message);
    }
  }

  const bandeau = erreur ? (
    <p role="status" className="bg-or-pale px-4 py-2 text-center text-sm">Connexion interrompue, nouvelle tentative automatique…</p>
  ) : null;

  return (
    <main className="apparition mx-auto flex min-h-dvh max-w-md flex-col gap-6 p-5">
      {bandeau}
      <header className="flex items-center justify-between">
        <span className="font-texte text-lg">{moi.pseudo}</span>
        <span className="text-sm text-noir-doux">Total : <strong className="font-texte text-noir">{moi.total} pts</strong></span>
      </header>

      {s.genre === "question" && (
        <QuestionJoueur
          payload={s.payload}
          restant={tempsRestant(etat, decalage)}
          chrono={s.chrono ?? 20}
          dejaRepondu={envoi && envoi.debut === s.debut ? envoi.choix : moi.choix}
          onChoix={choisir}
          message={message}
        />
      )}

      {s.genre === "correction" && <CorrectionJoueur etat={etat} rang={rang} />}

      {(s.genre === "classement" || s.genre === "final" || s.genre === "podium") && (
        <ClassementJoueur etat={etat} rang={rang} />
      )}

      {(s.genre === "cuvee" || s.genre === "degustation") && (
        <Attente titre={s.genre === "cuvee" ? "Présentation de la cuvée" : "Dégustation"} detail={String(s.payload.nom ?? "")} />
      )}

      {(s.genre === null || s.statut === "attente") && (
        <Attente titre="Bienvenue" detail="La dégustation va bientôt commencer. Gardez les yeux sur l'écran principal." />
      )}

      {s.genre === "fin" && (
        <section className="space-y-4 text-center">
          <h2 className="text-3xl">Merci pour cette dégustation</h2>
          <p>Vous êtes arrivé {rang} avec {moi.total} points.</p>
          <a href={SITE_VIGNERONS} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center rounded-bouton bg-noir px-6 font-medium text-ivoire">
            Découvrir les vignerons
          </a>
        </section>
      )}

      {s.statut === "termine" && s.genre !== "fin" && <p className="text-center text-noir-doux">La partie est terminée.</p>}
    </main>
  );
}

function QuestionJoueur({
  payload,
  restant,
  chrono,
  dejaRepondu,
  onChoix,
  message,
}: {
  payload: Record<string, unknown>;
  restant: number | null;
  chrono: number;
  dejaRepondu: number | null;
  onChoix: (c: number) => void;
  message: string | null;
}) {
  const reponses = (Array.isArray(payload.reponses) ? payload.reponses : []) as string[];
  const ouvert = restant !== null && restant > 0;
  if (dejaRepondu !== null && dejaRepondu !== undefined) {
    return (
      <section className="apparition space-y-6 text-center">
        <Surtitre>Réponse enregistrée</Surtitre>
        <IconeCoche className="mx-auto h-16 w-16 text-or" />
        <p className="text-xl">Votre réponse <strong>{LETTRES[dejaRepondu]}</strong> est prise en compte.</p>
        <p className="text-noir-doux">Regardez l'écran principal pour la correction.</p>
      </section>
    );
  }
  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl leading-snug">{String(payload.intitule ?? "")}</h1>
        {restant !== null && <Chronometre restant={restant} total={chrono} className="h-20 w-20 shrink-0" />}
      </div>
      {!ouvert && <p role="status" className="text-center font-medium text-bordeaux">Temps écoulé.</p>}
      <div className="grid gap-3">
        {reponses.map((texte, i) => (
          <button
            key={LETTRES[i]}
            type="button"
            disabled={!ouvert}
            onClick={() => onChoix(i)}
            className={`flex min-h-20 items-center gap-4 rounded-carte px-4 py-4 text-left text-lg transition active:scale-[0.99] disabled:opacity-40 ${
              ["bg-reponse-a text-blanc", "bg-reponse-b text-noir", "bg-reponse-c text-blanc", "bg-reponse-d text-blanc"][i]
            }`}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-current font-texte text-xl font-bold">{LETTRES[i]}</span>
            <span className="leading-snug">{texte}</span>
          </button>
        ))}
      </div>
      {message && <p role="alert" className="text-center text-bordeaux">{message}</p>}
    </section>
  );
}

function CorrectionJoueur({ etat, rang }: { etat: EtatSession; rang: string }) {
  const p = etat.session.payload as Record<string, unknown>;
  const moi = etat.moi!;
  const reponses = (Array.isArray(p.reponses) ? p.reponses : []) as string[];
  const bonne = typeof p.bonneReponse === "number" ? p.bonneReponse : -1;
  const statut = moi.choix === null ? { titre: "Pas de réponse", icone: <IconeCroix className="h-10 w-10" /> } : moi.bonne ? { titre: "Bonne réponse", icone: <IconeCoche className="h-10 w-10" /> } : { titre: "Mauvaise réponse", icone: <IconeCroix className="h-10 w-10" /> };
  return (
    <section className="apparition space-y-5">
      <div className="flex items-center gap-4 rounded-carte border border-or bg-blanc p-5">
        <span className="text-or">{statut.icone}</span>
        <div>
          <p className="font-texte text-2xl">{statut.titre}</p>
          <p className="text-noir-doux">{moi.points > 0 ? `+${moi.points} points` : "0 point"}</p>
        </div>
      </div>
      <div className="rounded-carte border border-beige bg-blanc p-5">
        <Surtitre>Bonne réponse</Surtitre>
        <p className="mt-2 text-lg">{bonne >= 0 ? `${LETTRES[bonne]} · ${reponses[bonne] ?? ""}` : ""}</p>
        {typeof p.explication === "string" && <p className="mt-3 font-texte leading-relaxed">{p.explication}</p>}
      </div>
      <p className="text-center text-noir-doux">{moi.total} pts · {rang} au classement</p>
    </section>
  );
}

function ClassementJoueur({ etat, rang }: { etat: EtatSession; rang: string }) {
  const lignes = classer(etat.classement.map((c) => ({ id: c.id, nom: c.pseudo, score: c.total })));
  return (
    <section className="apparition space-y-4">
      <Surtitre>Classement</Surtitre>
      <p className="font-texte text-2xl">Vous êtes {rang} avec {etat.moi!.total} points.</p>
      <Filet />
      <ol className="space-y-2">
        {lignes.slice(0, 8).map((l) => (
          <li key={l.id} className={`flex justify-between rounded-carte border px-4 py-2 ${l.id === etat.moi!.id ? "border-or bg-or-pale" : "border-beige bg-blanc"}`}>
            <span>{l.rang}. {l.nom}{l.exAequo ? " (ex æquo)" : ""}</span>
            <span className="font-texte font-bold tabular-nums">{l.score}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Attente({ titre, detail }: { titre: string; detail: string }) {
  return (
    <section className="apparition space-y-3 py-10 text-center">
      <Surtitre>{titre}</Surtitre>
      <p className="font-texte text-2xl">{detail}</p>
      <p className="text-sm text-noir-doux">Regardez l'écran principal.</p>
    </section>
  );
}
