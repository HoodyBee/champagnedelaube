import type { ReactNode } from "react";
import { Logo } from "../brand/Logo";
import { naviguer } from "../../lib/routeur";

/** En-tête commun : logo officiel à gauche, liens à droite. */
export function Entete({ retour, actions }: { retour?: { libelle: string; chemin: string }; actions?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-beige bg-blanc/70 px-4 py-3 backdrop-blur md:px-8">
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => naviguer("/")} className="rounded-bouton" aria-label="Retour à l'accueil">
          <Logo variante="noir" className="h-12 w-12" />
        </button>
        {retour && (
          <button
            type="button"
            onClick={() => naviguer(retour.chemin)}
            className="hidden rounded-bouton px-3 py-2 text-sm text-noir-doux hover:bg-beige sm:inline-flex"
          >
            ← {retour.libelle}
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">{actions}</div>
    </header>
  );
}

/** Conteneur de page : largeur maîtrisée, espacements identiques partout. */
export function Page({ children, etroite = false }: { children: ReactNode; etroite?: boolean }) {
  return (
    <main className={`apparition mx-auto w-full px-4 py-8 md:px-8 md:py-12 ${etroite ? "max-w-2xl" : "max-w-5xl"}`}>{children}</main>
  );
}
