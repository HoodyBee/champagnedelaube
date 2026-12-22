import { useCallback, useEffect, useRef, useState } from "react";
import { ecouterSession, etatSession, type EtatSession } from "../lib/multijoueur";

/** Met à jour l'état de la partie : écoute temps réel + sondage toutes les 1,5 s (reprise après coupure). */
export function useSession(code: string, participantId?: string) {
  const [etat, setEtat] = useState<EtatSession | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  /** Écart entre l'horloge du serveur et celle de l'appareil, pour un chronomètre juste. */
  const [decalage, setDecalage] = useState(0);
  const vivant = useRef(true);

  const rafraichir = useCallback(async () => {
    try {
      const e = await etatSession(code, participantId);
      if (!vivant.current) return;
      setDecalage(new Date(e.serveur).getTime() - Date.now());
      setEtat(e);
      setErreur(null);
    } catch (err) {
      if (vivant.current) setErreur((err as Error).message);
    }
  }, [code, participantId]);

  useEffect(() => {
    vivant.current = true;
    void rafraichir();
    const id = window.setInterval(() => void rafraichir(), 1500);
    const quandVisible = () => {
      if (document.visibilityState === "visible") void rafraichir();
    };
    document.addEventListener("visibilitychange", quandVisible);
    window.addEventListener("online", quandVisible);
    return () => {
      vivant.current = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", quandVisible);
      window.removeEventListener("online", quandVisible);
    };
  }, [rafraichir]);

  const sessionId = etat?.session.id;
  useEffect(() => {
    if (!sessionId) return;
    return ecouterSession(sessionId, () => void rafraichir());
  }, [sessionId, rafraichir]);

  return { etat, erreur, decalage, rafraichir };
}

/** Secondes restantes sur la question en cours (null hors question). */
export function tempsRestant(etat: EtatSession | null, decalage: number): number | null {
  const s = etat?.session;
  if (!s || s.genre !== "question" || !s.debut || !s.chrono) return null;
  const ecoule = (Date.now() + decalage - Date.parse(s.debut)) / 1000;
  return Math.max(0, s.chrono - ecoule);
}

/** Force un rendu régulier (chronomètres). */
export function useTick(ms: number) {
  const [, setN] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setN((n) => n + 1), ms);
    return () => window.clearInterval(id);
  }, [ms]);
}
