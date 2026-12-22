# Champagne de l'Aube – Le Quiz des Terroirs

Application pour animer des dégustations de champagne : trois manches, neuf questions, classement et podium.
Elle se pilote depuis un seul ordinateur ou une tablette (**mode animateur**), ou avec un écran principal et les smartphones des participants (**mode multijoueur**).

- **Mode animateur** : fonctionne **sans internet ni configuration**.
- **Mode multijoueur** : nécessite une connexion internet et un projet Supabase gratuit (voir [docs/SUPABASE.md](docs/SUPABASE.md)).
- **Administration** : création et modification des quiz, cuvées, questions, barème, photos ; import et export JSON ; **Générateur de questions** (voir [docs/GENERATEUR.md](docs/GENERATEUR.md)).

## Documentation

| Document | Contenu |
| --- | --- |
| [docs/INSTALLATION.md](docs/INSTALLATION.md) | Installer, lancer, utiliser le mode animateur et l'administration |
| [docs/SUPABASE.md](docs/SUPABASE.md) | Créer le projet Supabase, exécuter le schéma, renseigner la configuration |
| [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md) | Mettre l'application en ligne (hébergement statique) |
| [docs/GENERATEUR.md](docs/GENERATEUR.md) | Générateur de questions : thèmes, format JSON, clé d'API facultative, vérification |

## Démarrage rapide

```bash
npm install
npm run dev        # http://localhost:5173
```

Prérequis : Node.js 22 ou plus.

## Vérifications

```bash
npm run typecheck  # TypeScript
npm test           # tests unitaires : points, classement, format JSON, déroulé, générateur
npm run build      # build de production dans dist/
```

Schéma multijoueur (base PostgreSQL de **test**, jamais votre projet de production) :

```bash
PGHOST=localhost PGPORT=5432 PGUSER=postgres ./supabase/tests/lancer-tests-sql.sh qztest
```

Ce test rejoue une partie complète avec le rôle `anon` : création, pseudonymes, réponses, délai, double réponse, contrôle de l'hôte, retour arrière, fin de partie. Il vérifie aussi que les bonnes réponses ne sont jamais lisibles par les participants.

## Organisation du code

| Dossier | Rôle |
| --- | --- |
| `src/types/quiz.ts` | Modèle de données (questions, cuvées, manches, barème) |
| `src/lib/` | Logique pure : barème, classement, JSON, déroulé, bibliothèque, générateur, multijoueur |
| `src/state/` | Moteur du mode animateur, synchronisation multijoueur |
| `src/components/jeu/Scene.tsx` | Rendu unique de chaque étape (utilisé par l'animateur et par l'hôte en ligne) |
| `src/screens/` | Écrans : accueil, modes, animateur, multijoueur, administration |
| `supabase/schema.sql` | Tables, sécurité (RLS), fonctions serveur du multijoueur |
| `supabase/tests/` | Scénario de test SQL et jeux de données |
| `public/brand/logos/` | Logos officiels copiés du site, non retouchés |

## Limites connues

- **Vrai/faux** : le modèle de question n'a que quatre réponses. L'ajout des questions vrai/faux est prévu mais n'est pas encore dans l'interface.
- **Images** : pendant une partie en ligne, seules les images et photos en `https://` sont transmises aux smartphones et à l'écran de l'hôte.
- **Stockage** : les quiz et photos importés sont conservés dans le navigateur (quelques mégaoctets). Préférez des adresses `https://` pour les photos.
- **Accès à l'administration** : le code d'accès protège l'administration sur un appareil partagé ; ce n'est pas une barrière de sécurité serveur.
- **Bonus de rapidité** : il n'est calculé qu'en mode multijoueur. En mode animateur, une bonne réponse vaut le barème complet, sauf correction à la main.
- **Realtime** : la synchronisation temps réel passe par Supabase Realtime ; un sondage toutes les 1,5 s la complète en cas de coupure.
