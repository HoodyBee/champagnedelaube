import { Entete, Page } from "../components/ui/Page";
import { Carte, Surtitre } from "../components/ui/Carte";
import { Bouton } from "../components/ui/Bouton";
import { naviguer } from "../lib/routeur";
import { chargerPartie } from "../state/partie-locale";
import { IconeFleche } from "../components/jeu/icones";

export function ChoixMode() {
  const enCours = chargerPartie();
  return (
    <>
      <Entete retour={{ libelle: "Accueil", chemin: "/" }} />
      <Page>
        <div className="mb-10 space-y-3">
          <Surtitre>Étape 1</Surtitre>
          <h1 className="text-4xl md:text-5xl">Choisissez le mode de jeu</h1>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Carte className="flex flex-col gap-5 p-8">
            <Surtitre>Un seul écran</Surtitre>
            <h2 className="text-3xl">Mode animateur</h2>
            <p className="flex-1 text-lg leading-relaxed text-noir-doux">
              Vous conduisez toute la dégustation depuis un ordinateur ou une tablette. Les participants répondent à voix haute ou avec des cartes de couleur.
              Fonctionne sans internet ni configuration.
            </p>
            <Bouton variante="principal" taille="grand" onClick={() => naviguer("/animateur")} icone={<IconeFleche />}>
              Préparer la partie
            </Bouton>
            {enCours && (
              <Bouton variante="contour" onClick={() => naviguer("/animateur/jeu")}>
                Reprendre la partie en cours
              </Bouton>
            )}
          </Carte>
          <Carte className="flex flex-col gap-5 p-8">
            <Surtitre>Écran principal et smartphones</Surtitre>
            <h2 className="text-3xl">Mode multijoueur</h2>
            <p className="flex-1 text-lg leading-relaxed text-noir-doux">
              L'écran principal affiche le code et le QR code. Chaque participant répond depuis son smartphone. Les réponses sont validées par le serveur.
              Nécessite une connexion internet et Supabase (voir la documentation).
            </p>
            <Bouton variante="principal" taille="grand" onClick={() => naviguer("/multi")} icone={<IconeFleche />}>
              Créer une partie en ligne
            </Bouton>
          </Carte>
        </div>
      </Page>
    </>
  );
}
