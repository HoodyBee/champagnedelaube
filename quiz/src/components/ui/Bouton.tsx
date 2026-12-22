import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variante = "principal" | "or" | "contour" | "discret" | "danger";
type Taille = "normal" | "grand";

const VARIANTES: Record<Variante, string> = {
  principal: "bg-noir text-ivoire hover:bg-noir-doux",
  or: "bg-or text-noir hover:brightness-95",
  contour: "border border-or text-noir bg-blanc hover:bg-or-pale",
  discret: "text-noir hover:bg-beige",
  danger: "border border-bordeaux text-bordeaux bg-blanc hover:bg-beige",
};

const TAILLES: Record<Taille, string> = {
  normal: "min-h-12 px-5 text-base",
  grand: "min-h-16 px-8 text-xl",
};

export function Bouton({
  variante = "principal",
  taille = "normal",
  icone,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante;
  taille?: Taille;
  icone?: ReactNode;
}) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-bouton font-medium tracking-wide transition duration-200 ease-out select-none disabled:cursor-not-allowed disabled:opacity-40 active:scale-[0.99] ${VARIANTES[variante]} ${TAILLES[taille]} ${className}`}
    >
      {icone}
      {children}
    </button>
  );
}
