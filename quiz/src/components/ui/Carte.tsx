import type { ReactNode } from "react";

/** Carte blanche, filet beige : la base de toutes les surfaces de l'application. */
export function Carte({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-carte border border-beige bg-blanc p-6 shadow-[0_1px_2px_rgba(33,31,28,0.04)] ${className}`}>
      {children}
    </div>
  );
}

/** Petite étiquette en capitales espacées (sur-titre), Inter comme le prévoit la charte. */
export function Surtitre({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`font-texte text-xs font-bold tracking-[0.22em] uppercase text-noir-doux ${className}`}>{children}</p>
  );
}

export function Filet({ className = "" }: { className?: string }) {
  return <div className={`h-px w-16 bg-or ${className}`} aria-hidden="true" />;
}
