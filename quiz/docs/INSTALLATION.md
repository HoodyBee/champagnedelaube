# Installation et lancement

## 1. Installer

Il faut Node.js 22 ou plus, recommandé (`node -v`).

```bash
cd quiz
npm install
```

## 2. Lancer en local

```bash
npm run dev
```

Ouvrez <http://localhost:5173>. Le jeu de démonstration est déjà installé (questions **fictives**, clairement signalées).

Pour tester depuis une tablette du même réseau, ajoutez `--host` (déjà activé dans la configuration) et ouvrez l'adresse affichée par Vite. L'administration et le presse-papiers demandent une connexion sécurisée (`https://` ou `localhost`) : pour un test sur tablette, préférez le déploiement (voir [DEPLOIEMENT.md](DEPLOIEMENT.md)).

## 3. Utiliser le mode animateur (un seul écran)

1. Accueil → **Commencer une dégustation** → **Mode animateur** → **Préparer la partie**.
2. Choisissez le quiz, **Joueurs individuels** ou **Équipes**, puis saisissez les noms (un par ligne).
3. **Lancer la dégustation**.
4. Pendant la partie :
   - **Suivant** passe à l'étape suivante ; sur une question, il valide les points.
   - **Retour** annule la dernière action (y compris une validation de points).
   - Sur une question, touchez la lettre donnée par chaque participant (ou « Aucune »). Le champ « Points à la main » remplace le calcul automatique.
   - Le chronomètre se lance à l'ouverture de la question ; **Pause**, **Relancer** et **Afficher l'indice** sont à côté des réponses.
   - Les flèches du clavier (droite / gauche) font la même chose que Suivant et Retour.
5. La partie est sauvegardée automatiquement sur l'appareil : vous pouvez fermer l'onglet et reprendre plus tard (**Reprendre la partie en cours**).

## 4. Administration

1. Accueil → **Administration des quiz**.
2. Au premier accès, créez un code d'au moins 6 caractères. Il est conservé sous forme chiffrée dans ce navigateur.
3. Depuis la liste des quiz :
   - **Créer un quiz** : un gabarit vide, à compléter (la liste « points à compléter » indique ce qui manque).
   - **Modifier** : onglets **Réglages** (titre, barème, manches actives) et **Manche 1 / 2 / 3** (cuvée, photo, trois questions).
   - **Dupliquer**, **Exporter (JSON)**, **Supprimer**.
   - **Importer un quiz (JSON)** : fichier exporté depuis l'administration. Un quiz incomplet ou une question sans source est refusé avec la liste des erreurs.
4. Pour chaque question : intitulé, quatre réponses (cochez la bonne), explication, **source** (obligatoire), chronomètre (10, 20 ou 30 s), difficulté, indice et image facultatifs.
5. **Enregistrer** en haut de l'éditeur. Un quiz est jouable lorsque la liste « points à compléter » est vide.

### Configuration

Depuis la liste des quiz, le bloc **Configuration** donne accès au **Générateur de questions**, à la restauration du jeu de démonstration et au changement du code d'accès. Voir [GENERATEUR.md](GENERATEUR.md).

## 5. Ce qu'il reste à compléter avec votre contenu

Les textes officiels des cuvées ne sont pas inventés dans l'application : les champs « À compléter » (présentation, domaine, nom de la cuvée de la manche 3, photographies) doivent être renseignés à partir de vos fiches. Les questions du jeu de démonstration sont fictives ; remplacez-les avant toute dégustation réelle.
