import { Logo } from "../components/brand/Logo";
import { Bouton } from "../components/ui/Bouton";
import { Filet, Surtitre } from "../components/ui/Carte";
import { naviguer } from "../lib/routeur";

export function Accueil() {
  return (
    <main className="apparition flex min-h-dvh flex-col items-center justify-center gap-10 px-6 py-12 text-center">
      <Logo variante="sans-terroirs" className="h-56 w-56 md:h-72 md:w-72" />
      <div className="space-y-4">
        <Surtitre>Champagne de l'Aube</Surtitre>
        <h1 className="text-5xl md:text-6xl">Le Quiz des Terroirs</h1>
        <Filet className="mx-auto" />
        <p className="font-texte text-xl italic text-noir-doux">Terroirs et champagnes de caractère.</p>
      </div>
      <Bouton taille="grand" variante="principal" onClick={() => naviguer("/mode")} className="w-full max-w-sm">
        Commencer une dégustation
      </Bouton>
      <button
        type="button"
        onClick={() => naviguer("/admin")}
        className="rounded-bouton px-4 py-2 text-sm text-noir-doux underline-offset-4 hover:underline"
      >
        Administration des quiz
      </button>
    </main>
  );
}
