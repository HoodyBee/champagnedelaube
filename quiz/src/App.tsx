import { useChemin, naviguer } from "./lib/routeur";
import { Accueil } from "./screens/Accueil";
import { ChoixMode } from "./screens/ChoixMode";
import { ConfigAnimateur } from "./screens/local/ConfigAnimateur";
import { JeuAnimateur } from "./screens/local/JeuAnimateur";
import { AccesAdmin } from "./screens/admin/AccesAdmin";
import { AccueilAdmin } from "./screens/admin/AccueilAdmin";
import { EditionQuiz } from "./screens/admin/EditionQuiz";
import { GenerateurQuestions } from "./screens/admin/GenerateurQuestions";
import { adminConnecte } from "./lib/acces-admin";
import { CreerEnLigne } from "./screens/online/CreerEnLigne";
import { Hote } from "./screens/online/Hote";
import { RejoindreAvecCode, RejoindreCode } from "./screens/online/Rejoindre";

/** Table des routes. Les chemins sont ceux du hash : #/animateur/jeu, etc. */
export function App() {
  const { segments } = useChemin();
  const [a, b] = segments;

  let ecran;
  if (!a) ecran = <Accueil />;
  else if (a === "mode") ecran = <ChoixMode />;
  else if (a === "animateur" && b === "jeu") ecran = <JeuAnimateur />;
  else if (a === "animateur") ecran = <ConfigAnimateur />;
  else if (a === "multi" && b === "hote" && segments[2]) ecran = <Hote key={segments[2].toUpperCase()} code={segments[2].toUpperCase()} />;
  else if (a === "multi") ecran = <CreerEnLigne />;
  else if (a === "rejoindre" && b) ecran = <RejoindreAvecCode key={b.toUpperCase()} code={b.toUpperCase()} />;
  else if (a === "rejoindre") ecran = <RejoindreCode />;
  else if (a === "admin") {
    if (!adminConnecte()) ecran = <AccesAdmin />;
    else if (b === "quiz" && segments[2]) ecran = <EditionQuiz id={segments[2]} />;
    else if (b === "generateur") ecran = <GenerateurQuestions />;
    else ecran = <AccueilAdmin />;
  }
  else {
    ecran = (
      <main className="mx-auto max-w-md p-10 text-center">
        <h1 className="text-3xl">Page introuvable</h1>
        <button className="mt-6 underline" onClick={() => naviguer("/")}>Retour à l'accueil</button>
      </main>
    );
  }
  return <div className="min-h-dvh">{ecran}</div>;
}
