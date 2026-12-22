/** Chronomètre circulaire, lisible à distance. `restant` et `total` en secondes. */
export function Chronometre({ restant, total, className = "h-28 w-28" }: { restant: number; total: number; className?: string }) {
  const rayon = 46;
  const perimetre = 2 * Math.PI * rayon;
  const ratio = total > 0 ? Math.min(Math.max(restant / total, 0), 1) : 0;
  const alerte = restant <= 5;
  return (
    <div className={`relative ${className}`} role="timer" aria-label={`${Math.ceil(restant)} secondes restantes`}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={rayon} fill="none" stroke="var(--color-beige)" strokeWidth="6" />
        <circle
          cx="50"
          cy="50"
          r={rayon}
          fill="none"
          stroke={alerte ? "var(--color-reponse-c)" : "var(--color-or)"}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={perimetre}
          strokeDashoffset={perimetre * (1 - ratio)}
          style={{ transition: "stroke-dashoffset 250ms linear, stroke 300ms" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-texte text-4xl font-bold tabular-nums">
        {Math.max(0, Math.ceil(restant))}
      </span>
    </div>
  );
}
