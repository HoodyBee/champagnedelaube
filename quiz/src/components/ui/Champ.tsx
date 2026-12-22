import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

const BASE =
  "w-full rounded-bouton border border-beige bg-blanc px-3 py-2.5 text-base text-noir placeholder:text-noir-doux/60 focus:border-or focus:outline-none focus:ring-2 focus:ring-or/30";

export function Champ({ label, aide, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; aide?: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <input {...props} className={`${BASE} ${props.className ?? ""}`} />
      {aide && <span className="block text-xs text-noir-doux">{aide}</span>}
    </label>
  );
}

export function ChampTexte({ label, aide, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; aide?: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <textarea {...props} className={`${BASE} min-h-24 ${props.className ?? ""}`} />
      {aide && <span className="block text-xs text-noir-doux">{aide}</span>}
    </label>
  );
}

export function ChampListe({ label, aide, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; aide?: ReactNode; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <select {...props} className={`${BASE} ${props.className ?? ""}`}>
        {children}
      </select>
      {aide && <span className="block text-xs text-noir-doux">{aide}</span>}
    </label>
  );
}
