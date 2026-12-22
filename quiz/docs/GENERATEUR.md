# Générateur de questions

Accessible depuis **Administration → Configuration → Générateur de questions**.

Il sert à préparer les trois questions d'une manche. **Il ne publie rien sans votre vérification** : chaque question affiche sa source, et l'enregistrement exige de cocher « J'ai vérifié chaque question à partir de sa source ».

## Principe

1. **Thème** : Troyes, Champagne, Musique, Gastronomie, Histoire ou Libre.
2. **Nom de la cuvée** et **description** : modifiables à chaque génération. La description est la seule information sur la cuvée transmise à la consigne : rien d'autre (assemblage, dosage, terroir) n'est supposé.
3. La **consigne** est générée. Elle impose notamment :
   - exactement 3 questions au format JSON ci-dessous ;
   - aucun fait inventé : seulement des faits établis et vérifiables ;
   - une **source précise** pour chaque question ;
   - pas d'incitation à boire ni d'allusion à la fête (charte de la marque).
4. Vous obtenez la réponse de deux façons :
   - **Sans clé d'API** : cliquez sur **Copier la consigne**, collez-la dans l'assistant de votre choix, puis collez sa réponse dans la zone « Réponse de l'assistant ».
   - **Avec une clé d'API** (facultative) : **Générer 3 questions avec l'API**.
5. **Analyser et afficher l'aperçu** : les trois questions s'affichent, avec la bonne réponse, la source et les erreurs éventuelles.
6. Choisissez le **quiz** et la **manche** de destination. Les trois questions de la manche sont alors remplacées (une confirmation est demandée).
7. Cochez la case de vérification, puis **Coller ces 3 questions dans la manche N**.

## Format JSON

```json
{
  "questions": [
    {
      "intitule": "Texte de la question ?",
      "reponses": ["Réponse A", "Réponse B", "Réponse C", "Réponse D"],
      "bonneReponse": "C",
      "explication": "Explication courte et vérifiable.",
      "chrono": 20,
      "difficulte": "moyen",
      "indice": "Facultatif, sans donner la réponse.",
      "image": "https://exemple.fr/image.jpg",
      "source": "Nom de la source vérifiable (site officiel, ouvrage, fiche)"
    }
  ]
}
```

| Champ | Règle |
| --- | --- |
| `questions` | Exactement 3 questions |
| `intitule` | 220 caractères maximum |
| `reponses` | Exactement 4 réponses, toutes différentes |
| `bonneReponse` | `A`, `B`, `C` ou `D` |
| `explication` | Obligatoire, affichée à la correction |
| `chrono` | `10`, `20` ou `30` (secondes) |
| `difficulte` | `facile`, `moyen` ou `difficile` |
| `indice`, `image` | Facultatifs. Pour l'image, préférez une adresse `https://` (seules celles-ci sont transmises en ligne) |
| `source` | **Obligatoire** : sans source, la question est refusée |

Le texte collé peut être entouré de balises de code (```json) ou d'une phrase d'introduction : l'application extrait l'objet JSON.

## Clé d'API : ce qu'il faut savoir

- La clé est **facultative**. Sans elle, le générateur reste utilisable en collant le JSON à la main.
- Elle est stockée **dans ce navigateur** (localStorage), en clair. Ne l'utilisez que sur un appareil qui vous appartient, et effacez-la (**Effacer la clé**) sur un appareil partagé.
- Elle n'est **jamais envoyée ailleurs** que vers l'API choisie : `https://api.anthropic.com/v1/messages`, modèle `claude-sonnet-5-6`, lors d'une génération. Elle n'apparaît dans aucun export, dans aucune URL ni dans aucun message d'erreur.
- Les frais d'utilisation de l'API sont facturés sur votre compte.

## Vérifier les questions : étape indispensable

Un modèle de langage peut se tromper ou citer une source qui n'existe pas. Avant d'enregistrer :

1. Ouvrez la source indiquée et vérifiez la réponse, la bonne réponse et l'explication.
2. Corrigez ou remplacez toute question douteuse (vous pouvez modifier ensuite dans l'éditeur du quiz).
3. Si vous ne trouvez pas de source fiable, ne gardez pas la question.

L'application ne vérifie pas la vérité des faits : elle vérifie la **forme** (champs complets, sources présentes) et impose votre confirmation.
