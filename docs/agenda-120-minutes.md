# Agenda détaillé — 120 minutes, un seul présentateur

Les durées viennent de l’attribut `data-min` de chaque diapositive de `index.html`.
Le chronomètre du diaporama (touche **T**) compare le temps écoulé à la colonne « Fin prévue ».

| Partie | Contenu | Diapositives | Durée | Début | Fin prévue |
|---|---|---|---:|---:|---:|
| 1 | Le problème et ses utilisateurs | 1 – 4 | 6 min | 0:00 | 0:06 |
| 2 | Laravel : ce qu’est un framework, où il aide | 5 – 8 | 8 min | 0:06 | 0:14 |
| 3 | Comparaison avec le PHP natif | 9 – 11 | 6 min | 0:14 | 0:20 |
| 4 | Architecture et trajet d’une requête | 12 – 15 | 10 min | 0:20 | 0:30 |
| 5 | Base de données : entités, relations, contraintes, migrations, seeders | 16 – 21 | 12 min | 0:30 | 0:42 |
| 6 | Côté client (dont **démonstration de 10 min**) | 22 – 30 | 22 min | 0:42 | 1:04 |
| 7 | Côté administrateur (dont **démonstration de 9 min**) | 31 – 37 | 18 min | 1:04 | 1:22 |
| 8 | Sécurité, validation, erreurs, règles métier | 38 – 45 | 14 min | 1:22 | 1:36 |
| 9 | Tests, limites, améliorations | 46 – 49 | 10 min | 1:36 | 1:46 |
| 10 | Récapitulatif et questions | 50 – 51 | 14 min | 1:46 | 2:00 |
| | **Total** | 51 diapositives | **120 min** | | |
| Annexe | Plan B (captures réelles) et aide-mémoire | 52 – 55 | 0 min | — | — |

## Détail par diapositive

| N° | Titre | Min | Cumul |
|---:|---|---:|---:|
| 1 | Lara-Shop (titre) | 1 | 1 |
| 2 | Une papeterie veut vendre en ligne | 2 | 3 |
| 3 | Trois profils, trois niveaux d’accès | 2 | 5 |
| 4 | Dix parties (plan) | 1 | 6 |
| 5 | Qu’est-ce qu’un framework ? | 2 | 8 |
| 6 | Ce que Laravel fournit | 2 | 10 |
| 7 | Où Laravel aide dans Lara-Shop | 2 | 12 |
| 8 | Composer, Artisan et les versions vérifiées | 2 | 14 |
| 9 | La même boutique en PHP natif | 2 | 16 |
| 10 | Afficher la fiche d’un produit | 2 | 18 |
| 11 | Valider une inscription | 2 | 20 |
| 12 | Où trouver chaque chose | 2 | 22 |
| 13 | Du clic à la page affichée | 3 | 25 |
| 14 | La fiche produit, étape par étape | 3 | 28 |
| 15 | Quatre groupes de routes | 2 | 30 |
| 16 | Cinq entités du sujet, deux tables ajoutées | 3 | 33 |
| 17 | Les relations deviennent des méthodes | 2 | 35 |
| 18 | La base protège aussi les données | 2 | 37 |
| 19 | Le schéma écrit en PHP | 2 | 39 |
| 20 | Codes métier et archivage | 1,5 | 40,5 |
| 21 | Des données de démonstration réalistes | 1,5 | 42 |
| 22 | Ce que le client peut faire | 1 | 43 |
| 23 | Les filtres vivent dans l’adresse | 2 | 45 |
| 24 | Stock visible, produits masqués protégés | 1 | 46 |
| 25 | Le panier vit dans la session | 2 | 48 |
| 26 | S’inscrire crée deux enregistrements | 2 | 50 |
| 27 | Vérifier et confirmer | 1,5 | 51,5 |
| 28 | Historique, suivi, PDF et annulation | 1,5 | 53 |
| 29 | Favoris, profil, « Mes données » | 1 | 54 |
| 30 | **Démo client** | 10 | 64 |
| 31 | L’essentiel en un écran (tableau de bord) | 1,5 | 65,5 |
| 32 | CRUD : une ligne, six routes, plus « restaurer » | 2 | 67,5 |
| 33 | Clients, fournisseurs, produits : les différences | 1,5 | 69 |
| 34 | Prix, stock, image et visibilité | 1,5 | 70,5 |
| 35 | Un parcours, des étapes autorisées (statuts) | 1,5 | 72 |
| 36 | Un jeu de données, trois formats (exports) | 1 | 73 |
| 37 | **Démo administrateur** | 9 | 82 |
| 38 | Les protections, et qui les fournit | 2 | 84 |
| 39 | Deux façons de valider, un même résultat | 1,5 | 85,5 |
| 40 | Middleware pour les pages, policy pour les objets | 2 | 87,5 |
| 41 | Échappement et jeton CSRF | 1,5 | 89 |
| 42 | OrderService : tout ou rien | 2,5 | 91,5 |
| 43 | Un double clic ne crée qu’une commande | 1,5 | 93 |
| 44 | L’argent se calcule en centimes entiers | 1,5 | 94,5 |
| 45 | Quand quelque chose se passe mal | 1,5 | 96 |
| 46 | 64 tests, 446 vérifications, tous verts | 2 | 98 |
| 47 | Le double envoi, vérifié automatiquement | 2 | 100 |
| 48 | Ce que l’application ne fait pas | 3,5 | 103,5 |
| 49 | Des améliorations réalistes | 2,5 | 106 |
| 50 | Ce qu’il faut retenir | 2 | 108 |
| 51 | Questions | 12 | **120** |

## Où rattraper du temps si je suis en retard

| Si le retard est de… | Je raccourcis |
|---|---|
| 2 à 3 min à la fin de la partie 5 | diapositives 20 et 21 en une phrase chacune |
| plus de 3 min avant la démo client | démo client : je saute l’étape 7 (Mes données / 403), déjà montrée à la diapositive 40 |
| plus de 3 min avant la démo admin | démo admin : je saute l’étape 5 (remise 150), expliquée à la diapositive 39 |
| encore en retard en partie 9 | diapositive 49 : je lis seulement les titres des six cartes |
| en dernier recours | le temps des questions (12 min) absorbe le reste |

Si je suis **en avance**, j’ouvre les fichiers montrés sur les diapositives de code
(`app/Services/OrderService.php`, `routes/web.php`) dans l’éditeur pendant les questions.
