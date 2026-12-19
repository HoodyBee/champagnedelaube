/**
 * Affiche un texte saisi en plusieurs paragraphes (séparés par une ligne vide, dans le Studio ou
 * dans messages/*.json) : un <p> par paragraphe, avec la même mise en forme.
 */
export function Paragraphes({ texte, className = "", espace = "mt-space-2" }: { texte?: string | null; className?: string; espace?: string }) {
  if (!texte) return null;
  const blocs = texte.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <>
      {blocs.map((p, i) => (
        <p key={i} className={`${i ? espace : ""} ${className}`}>
          {p}
        </p>
      ))}
    </>
  );
}
