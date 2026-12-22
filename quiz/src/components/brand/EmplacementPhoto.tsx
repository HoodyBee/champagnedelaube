/**
 * Emplacement photo : affiche la photographie du domaine ou de la cuvée si elle existe,
 * sinon un cadre vide clairement signalé (rien n'est inventé à sa place).
 */
export function EmplacementPhoto({
  src,
  legende,
  className = "",
}: {
  src?: string;
  legende: string;
  className?: string;
}) {
  if (src) {
    return <img src={src} alt={legende} className={`h-full w-full object-cover ${className}`} />;
  }
  return (
    <div
      role="img"
      aria-label={`Emplacement photo : ${legende}`}
      className={`flex h-full w-full items-center justify-center border border-dashed border-or bg-or-pale p-4 text-center font-texte text-sm text-noir-doux ${className}`}
    >
      <span>
        Photographie à ajouter
        <br />
        <span className="text-xs">{legende}</span>
      </span>
    </div>
  );
}
