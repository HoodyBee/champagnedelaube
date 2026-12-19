import type { ReactNode } from "react";
import type { LineIconName } from "@/lib/line-icons";
import { LineIcon } from "./LineIcon";
import { Paragraphes } from "./Paragraphes";

type Props = {
  id?: string;
  surTitre?: string;
  titre?: string;
  intro?: string;
  /** "blanc" (par défaut) ou "chaude" : fond crème clair bordé d'un filet doré. */
  fond?: "blanc" | "chaude";
  /** Titre et intro centrés (par défaut) ou alignés à gauche. */
  align?: "centre" | "gauche";
  className?: string;
  /** Petit picto doré au-dessus du sur-titre (touche discrète). */
  ornement?: LineIconName;
  children?: ReactNode;
};

/** Section de page : marges, largeur maximale, sur-titre, titre H2 et introduction. */
export function Section({ id, surTitre, titre, intro, fond = "blanc", align = "centre", className = "", ornement, children }: Props) {
  const headingId = id ? `${id}-titre` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={titre ? headingId : undefined}
      data-fond={fond}
      className={`${fond === "chaude" ? "border-y border-filet bg-creme-clair" : ""} py-space-4 lg:py-[56px] ${className}`}
    >
      <div data-reveal className="mx-auto max-w-7xl px-space-2 sm:px-space-4">
        {(surTitre || titre || intro) && (
          <header className={`${align === "centre" ? "mx-auto text-center" : ""} mb-space-3 max-w-3xl lg:mb-space-4`}>
            {ornement && <LineIcon name={ornement} size={28} className={`mb-space-1 block text-or ${align === "centre" ? "mx-auto" : ""}`} />}
            {surTitre && <p className="text-sur-titre text-bronze">{surTitre}</p>}
            {titre && (
              <h2 id={headingId} className="mt-space-1 text-titre-section sm:text-[2rem]">
                {titre}
              </h2>
            )}
            {intro && (
              <div className="mt-space-2">
                <Paragraphes texte={intro} className="text-[1.0625rem] text-gris-chaud" />
              </div>
            )}
          </header>
        )}
        {children}
      </div>
    </section>
  );
}
