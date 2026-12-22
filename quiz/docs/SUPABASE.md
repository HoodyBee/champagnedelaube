# Configuration de Supabase (mode multijoueur)

Le mode animateur n'a pas besoin de Supabase. Ce document sert uniquement au **mode multijoueur**.

## 1. Créer le projet

1. Créez un compte sur <https://supabase.com> et un nouveau projet (région Europe).
2. Notez le mot de passe de la base, conservez-le dans un gestionnaire de mots de passe.

## 2. Créer les tables et les fonctions

1. Dans le projet : **SQL Editor** → **New query**.
2. Copiez tout le contenu de `supabase/schema.sql` et cliquez sur **Run**.
3. Le script commence par supprimer et recréer les tables. **Le relancer efface donc toutes les parties en cours et leurs scores** : ne le faites qu'à la mise en place, ou sur un projet sans partie active.

Ce que le script crée :

| Élément | Rôle |
| --- | --- |
| `qz_sessions` | Les parties (code, étape en cours, contenu public de l'étape). Lecture publique. |
| `qz_participants` | Les pseudonymes. Lecture publique, unicité sans tenir compte de la casse et des accents. |
| `qz_scores` | Les totaux. Lecture publique, mis à jour seulement à la correction. |
| `qz_secrets` | Le quiz complet, avec les bonnes réponses. **Aucun accès direct** pour les visiteurs. |
| `qz_reponses` | Les réponses. **Aucun accès direct** : seul le serveur les lit et les note. |
| `qz_creer_session`, `qz_rejoindre`, `qz_etat`, `qz_repondre`, `qz_hote_*` | Les seules actions autorisées, toutes contrôlées côté serveur. |

## 3. Vérifier le temps réel

Dans **Database → Replication** (ou **Realtime**), vérifiez que les tables `qz_sessions`, `qz_participants` et `qz_scores` figurent dans la publication `supabase_realtime`. Le script tente de les ajouter ; si la liste est vide, ajoutez-les à la main. Sans cela, l'application continue de fonctionner grâce au sondage toutes les 1,5 s, mais avec un léger retard.

## 4. Renseigner la configuration de l'application

Dans **Project Settings → API**, copiez :

- **Project URL** → `VITE_SUPABASE_URL`
- **anon public key** → `VITE_SUPABASE_ANON_KEY`

Créez le fichier `quiz/.env.local` (non versionné) à partir de `.env.example` :

```bash
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Relancez `npm run dev`. Ces deux valeurs sont **publiques par conception** : la sécurité repose sur les règles d'accès ci-dessus. Ne mettez **jamais** la clé `service_role` dans l'application.

Pour la mise en ligne, renseignez les mêmes variables dans les paramètres d'environnement de l'hébergeur (voir [DEPLOIEMENT.md](DEPLOIEMENT.md)).

## 5. Tester le schéma (facultatif, sur une base de test)

Sur un PostgreSQL 16 local, créez une base **UTF-8** de test (surtout pas votre projet de production) puis :

```bash
createdb -E UTF8 qztest
PGHOST=localhost PGPORT=5432 PGUSER=postgres ./supabase/tests/lancer-tests-sql.sh qztest
```

Le script affiche « aucun échec » lorsque toutes les règles sont respectées.

## 6. Nettoyage des anciennes parties

Les parties de plus de trois jours peuvent être supprimées automatiquement. Dans le SQL Editor :

```sql
select qz_nettoyer();   -- à lancer à la main, ou à planifier (pg_cron, si disponible)
```

Pour planifier chaque nuit avec `pg_cron` (extension disponible dans les projets Supabase) :

```sql
select cron.schedule('qz-nettoyage', '0 3 * * *', $$select public.qz_nettoyer()$$);
```

## 7. Sécurité : ce qui est protégé et ce qui ne l'est pas

Protégé :

- les bonnes réponses ne sont lisibles qu'à la correction ;
- une seule réponse par participant et par question (contrainte en base) ;
- le délai est mesuré par le serveur, pas par le téléphone (marge de 1,5 s pour le réseau) ;
- seul le condensat SHA-256 du jeton de l'animateur est stocké ;
- aucune donnée personnelle n'est collectée (pseudonyme seulement).

Non protégé (à connaître) :

- le code de partie est court et partagé : quelqu'un qui le connaît peut rejoindre la partie avec un pseudonyme. C'est voulu pour une dégustation, mais refusez la partie publiquement si besoin (**Terminer la partie**) ;
- l'application ne contrôle pas l'identité des participants.
