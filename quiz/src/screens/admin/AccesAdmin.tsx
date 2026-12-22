import { useState } from "react";
import { Entete, Page } from "../../components/ui/Page";
import { Carte, Surtitre } from "../../components/ui/Carte";
import { Bouton } from "../../components/ui/Bouton";
import { Champ } from "../../components/ui/Champ";
import { codeDejaDefini, definirCode, verifierCode } from "../../lib/acces-admin";
import { naviguer } from "../../lib/routeur";

export function AccesAdmin() {
  const premiereFois = !codeDejaDefini();
  const [code, setCode] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);

  async function valider(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    setOccupe(true);
    try {
      if (premiereFois) {
        if (code.length < 6) throw new Error("Le code doit comporter au moins 6 caractères.");
        if (code !== confirmation) throw new Error("Les deux codes ne sont pas identiques.");
        await definirCode(code);
        naviguer("/admin/accueil");
      } else {
        if (await verifierCode(code)) naviguer("/admin/accueil");
        else setErreur("Code incorrect.");
      }
    } catch (err) {
      setErreur((err as Error).message);
    } finally {
      setOccupe(false);
    }
  }

  return (
    <>
      <Entete retour={{ libelle: "Accueil", chemin: "/" }} />
      <Page etroite>
        <Carte className="space-y-6 p-8">
          <div className="space-y-2">
            <Surtitre>Accès réservé</Surtitre>
            <h1 className="text-3xl">{premiereFois ? "Créer le code d'accès" : "Administration"}</h1>
            <p className="text-sm leading-relaxed text-noir-doux">
              {premiereFois
                ? "Choisissez un code d'au moins 6 caractères. Il protège l'administration sur cet appareil. Il est enregistré sous forme chiffrée et ne quitte jamais le navigateur."
                : "Saisissez le code d'accès de l'administration."}
            </p>
          </div>
          <form onSubmit={valider} className="space-y-4">
            <Champ label="Code d'accès" type="password" autoComplete={premiereFois ? "new-password" : "current-password"} value={code} onChange={(e) => setCode(e.target.value)} required />
            {premiereFois && (
              <Champ label="Confirmer le code" type="password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} required />
            )}
            {erreur && <p role="alert" className="text-sm text-bordeaux">{erreur}</p>}
            <Bouton type="submit" taille="grand" className="w-full" disabled={occupe}>
              {premiereFois ? "Créer le code et entrer" : "Entrer"}
            </Bouton>
          </form>
        </Carte>
      </Page>
    </>
  );
}
