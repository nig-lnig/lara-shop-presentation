# Présentation finale — Lara-Shop (2 heures, un seul présentateur)

Diaporama HTML en français, **sans installation ni compilation** : il suffit d’ouvrir `index.html` dans Chrome, Edge ou Firefox
(double-clic). Tout est local : aucune police, bibliothèque ou image n’est chargée depuis Internet.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | Les 55 diapositives : 51 minutées (120 min au total) + 4 diapositives « Plan B » en annexe. Aucune note n’y figure : le public ne voit que la diapositive. |
| `script.html` | **Script du présentateur**, page séparée : pour chaque diapositive, le texte à dire, le code expliqué (ce que veut dire chaque ligne et son effet dans l’application), les questions probables, la transition, la durée et l’heure prévue. Chronomètre intégré, version imprimable A4. |
| `styles.css`, `presentation.js` | Mise en page et moteur du diaporama (navigation, aller à une diapositive, plein écran, liaison avec le script). |
| `img/captures/` | Captures prises sur l’application réelle en rejouant la démonstration sur une base de démonstration neuve (`tools/capture-screens.mjs`). Les autres images de `img/` sont les anciennes captures, conservées. |
| `docs/agenda-120-minutes.md` | Minutage précis, par partie et par diapositive, et où rattraper du temps. |
| `docs/demo-deroule.md` | Fiche de démonstration : installation, comptes, étapes client et admin avec résultat attendu et fichier à montrer, plan B, remise à zéro. |
| `docs/guide-etude.md` | Guide de révision pour débutant : trajet d’une requête et extraits de code expliqués ligne par ligne. |
| `docs/checklist-fonctionnalites.md` | Fonctionnalité → route → code → capture / étape de démo → diapositive, plus les tests qui vérifient chaque règle. |
| `docs/questions-probables.md` | 27 questions probables de l’enseignant avec des réponses vérifiées dans le code. |
| `tools/check.sh` | Vérification automatique du diaporama (Chrome sans fenêtre) : débordements, lignes de code coupées, images rognées ou manquantes. |
| `tools/capture-screens.mjs` | Refait les captures de `img/captures/` à partir de l’application (jamais sur la vraie base). |

## Pendant la présentation

**Installation avec un projecteur :** écran étendu (pas dupliqué). `index.html` en plein écran sur le projecteur,
`script.html` sur mon écran (touche **P** dans le diaporama : le script s’ouvre dans sa propre fenêtre et suit la diapositive affichée).
Si le navigateur bloque la fenêtre, autoriser les fenêtres surgissantes pour ce fichier, ou ouvrir `script.html` à la main.

| Touche (diaporama) | Action |
|---|---|
| → / Espace / Page suivante | diapositive suivante |
| ← / Page précédente | diapositive précédente |
| Début / Fin | première / dernière diapositive |
| numéro puis **Entrée** (ex. `4` `2` Entrée) | aller directement à cette diapositive ; un clic sur le compteur « n / 55 » fait la même chose |
| **P** | ouvre le script du présentateur (`script.html`) |
| **T** | démarre / met en pause le chronomètre du script |
| **F** | plein écran |

En **plein écran**, la diapositive occupe tout l’écran : la barre de navigation est cachée et ne réapparaît que si la souris bouge
(elle disparaît après environ 2 secondes) ; le bouton « Script » et le nom de la partie n’y sont jamais affichés.

Dans `script.html` : ← → font aussi avancer le diaporama, **T** gère le chronomètre (il survit à un rechargement de la page),
un clic sur l’en-tête d’une fiche affiche cette diapositive au projecteur. L’étiquette à côté du chronomètre indique
« dans les temps », « x min d’avance » ou « x min de retard ». Pour une version papier : bouton « Imprimer le script » en haut de la page.

## Ce qui a été vérifié

- Total des durées : **120 minutes exactement** (somme des attributs `data-min`), réparties 6 / 8 / 6 / 10 / 12 / 22 / 18 / 14 / 10 / 14.
- Les 36 images utilisées existent dans `img/` ; `sh tools/check.sh` ne signale aucun débordement, aucune ligne de code coupée et aucune image rognée.
- `script.html` et `index.html` ont les mêmes 55 diapositives, avec les mêmes titres et les mêmes durées.
- Les extraits de code sont copiés du dépôt (chemins indiqués sur chaque diapositive).
- Versions : Laravel v12.73.0 (`composer.lock`), PHP 8.2.
- Tests : `php artisan test` → **64 tests réussis (446 assertions)**, exécution du 9 décembre 2026, base en mémoire.

## Non fourni

- **Pas de fichier PowerPoint (.pptx).** La conversion automatique ne conserverait pas fidèlement les notes et la mise en page.
  Le diaporama HTML fonctionne hors ligne ; pour un PDF du script, ouvrir `script.html` puis « Imprimer le script ».
