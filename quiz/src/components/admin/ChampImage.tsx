import { useState } from "react";
import { Bouton } from "../ui/Bouton";
import { imageVersDataUrl } from "../../lib/image";
import { imageValide } from "../../lib/questions-json";

/** Image facultative : adresse https, ou fichier importé (réduit automatiquement). */
export function ChampImage({
  label,
  valeur,
  onChange,
}: {
  label: string;
  valeur: string | undefined;
  onChange: (v: string | undefined) => void;
}) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [saisie, setSaisie] = useState(valeur && !valeur.startsWith("data:") ? valeur : "");

  async function importer(f: File | undefined) {
    if (!f) return;
    setErreur(null);
    try {
      onChange(await imageVersDataUrl(f));
      setSaisie("");
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium">{label} <span className="font-normal text-noir-doux">(facultatif)</span></span>
      <div className="flex flex-wrap items-center gap-3">
        {valeur && (
          <img src={valeur} alt="Aperçu" className="h-16 w-24 rounded-bouton border border-beige object-cover" />
        )}
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-bouton border border-or bg-blanc px-4 text-sm hover:bg-or-pale">
          Importer un fichier
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => importer(e.target.files?.[0])} />
        </label>
        {valeur && (
          <Bouton variante="discret" className="text-sm" onClick={() => onChange(undefined)}>
            Retirer l'image
          </Bouton>
        )}
      </div>
      <input
        type="url"
        value={saisie}
        placeholder="ou une adresse https://…"
        onChange={(e) => {
          setSaisie(e.target.value);
          const v = e.target.value.trim();
          if (!v) onChange(undefined);
          else if (imageValide(v) && v.startsWith("https://")) {
            setErreur(null);
            onChange(v);
          } else setErreur("L'adresse doit commencer par https://");
        }}
        className="w-full rounded-bouton border border-beige bg-blanc px-3 py-2 text-sm focus:border-or focus:outline-none"
      />
      {erreur && <p className="text-sm text-bordeaux">{erreur}</p>}
    </div>
  );
}
