import { useEffect, useState } from "react";

/**
 * Décompte en secondes pour le mode animateur. Repart à zéro à chaque changement de `cle`.
 * Il s'agit d'un repère visuel : l'animateur décide de la validation des points.
 */
export function useMinuteur(total: number, cle: string) {
  const [restant, setRestant] = useState(total);
  const [enMarche, setEnMarche] = useState(true);

  useEffect(() => {
    setRestant(total);
    setEnMarche(true);
  }, [total, cle]);

  useEffect(() => {
    if (!enMarche || restant <= 0) return;
    const id = window.setInterval(() => setRestant((r) => Math.max(0, +(r - 0.25).toFixed(2))), 250);
    return () => window.clearInterval(id);
  }, [enMarche, restant]);

  return {
    restant,
    enMarche,
    basculer: () => setEnMarche((v) => !v),
    relancer: () => {
      setRestant(total);
      setEnMarche(true);
    },
  };
}
