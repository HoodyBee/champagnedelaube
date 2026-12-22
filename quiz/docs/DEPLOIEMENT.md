# Mise en ligne

L'application est un site statique : après `npm run build`, le dossier `dist/` se déploie sur n'importe quel hébergeur de fichiers statiques (Netlify, Vercel, GitHub Pages, serveur Apache ou Nginx…).

## 1. Construire

```bash
cd quiz
npm ci
npm run build
```

Le résultat est dans `quiz/dist/`. `npm run build` vérifie les types puis construit le site ; lancez `npm test` séparément avant une mise en ligne.

## 2. Variables d'environnement (multijoueur seulement)

Déclarez, dans les paramètres de l'hébergeur, **avant le build** :

| Variable | Valeur |
| --- | --- |
| `VITE_SUPABASE_URL` | L'URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | La clé `anon public` |

Ces variables sont intégrées au site à la compilation. Elles ne doivent contenir que ces deux valeurs publiques.

## 3. Exemple Netlify

- Base directory : `quiz`
- Build command : `npm run build`
- Publish directory : `quiz/dist` (ou `dist` si la base directory est `quiz`)
- Variables : les deux ci-dessus

L'application utilise des routes avec `#` (par exemple `#/animateur`) : aucune règle de réécriture n'est nécessaire.

## 4. HTTPS obligatoire

Le presse-papiers (copie de la consigne) et l'administration (code d'accès chiffré) exigent une connexion sécurisée. Déployez toujours en `https://`. `localhost` fonctionne aussi pour les tests.

## 5. Adresse à partager

Le QR code et le lien affichés sur l'écran de l'hôte sont construits à partir de l'adresse où l'application est ouverte. Vérifiez donc que l'hôte ouvre bien l'adresse publique (et non une adresse de test) avant la dégustation.

## 6. Avant la première dégustation : liste de contrôle

- [ ] Quiz complet : **points à compléter** vide pour les manches actives.
- [ ] Toutes les questions réelles ont été **vérifiées** à partir de leur source.
- [ ] Textes et photos officiels renseignés (pas de texte « À compléter » visible).
- [ ] Mode multijoueur : test avec deux téléphones réels sur le réseau de la salle (Wi-Fi), puis fermeture de la partie de test.
- [ ] Mode animateur : test sur la tablette qui servira, avec le navigateur en plein écran.
- [ ] Code d'administration noté dans un lieu sûr (il n'est pas récupérable).

## 7. Mises à jour

Un nouveau déploiement remplace l'application. Les quiz enregistrés sur un appareil restent dans son navigateur : pensez à **Exporter (JSON)** vos quiz pour les conserver ailleurs.
