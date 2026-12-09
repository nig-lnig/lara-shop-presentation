# Questions probables de l’enseignant — et réponses vérifiées

Règle pour répondre : partir du trajet **route → contrôleur → service / modèle → base → vue**, nommer le fichier,
et l’ouvrir si besoin. Si je ne sais pas, je le dis et je regarde le code avec le public.

---

## Laravel et choix techniques

**1. Pourquoi Laravel plutôt que du PHP natif ?**
Parce que les besoins du sujet (authentification, validation, accès à la base, sécurité des formulaires, PDF, tests) sont
déjà résolus par le framework. En PHP natif il faudrait écrire et sécuriser soi-même le routage, les requêtes préparées,
le jeton CSRF, l’échappement HTML, le hachage, la session… Laravel impose aussi une organisation (MVC) qui rend le code
plus facile à relire. Diapositives 9 à 11.

**2. Quelle version, et comment le prouvez-vous ?**
Laravel **v12.73.0** et PHP 8.2 (`composer.json` demande `^8.2`). La version exacte est écrite dans `composer.lock`.
`php artisan --version` l’affiche aussi.

**3. Pourquoi SQLite et pas MySQL ?**
SQLite est un simple fichier (`database/database.sqlite`) : rien à installer, idéal pour un projet d’école et une démo.
Le code n’utilise qu’Eloquent et les migrations, donc il fonctionne aussi avec MySQL en changeant les lignes `DB_*`
de `.env`. En production, je choisirais MySQL (meilleure gestion des accès simultanés, `lockForUpdate` réellement actif).

**4. Avez-vous utilisé un kit comme Breeze ou Jetstream ?**
Non. L’inscription et la connexion sont écrites dans `app/Http/Controllers/Auth/RegisterController.php` et
`LoginController.php`, avec les outils de base de Laravel (`Auth::attempt`, `Auth::login`, règles `Password`).
C’était nécessaire pour créer, à l’inscription, le compte **et** la fiche client dans une même transaction.

**5. Il y a du JavaScript ? Un framework front ?**
Pas de framework ni de compilation (pas de `npm run build`). Un seul fichier `public/js/app.js` en JavaScript simple :
menus, filtres sur mobile, sélecteurs de quantité, ajout au panier sans recharger la page, aperçu d’image, affichage des
règles du mot de passe, confirmations. Le site fonctionne aussi sans JavaScript (formulaires classiques).

## Base de données

**6. Quelles sont les tables et pourquoi `users` en plus de `clients` ?**
Les cinq entités du sujet : clients, commandes, fournisseurs, produits, lignes de commande. Ajouts : `users`
(identifiants de connexion, rôle) et `favorites`. Un client du sujet peut exister sans compte (créé par l’admin) ;
un compte client est relié à une fiche par `users.client_id`. L’administrateur a un compte sans fiche client.
(Les tables techniques de Laravel — sessions, cache… — ne sont pas des entités métier.)

**7. Comment garantissez-vous qu’une ligne de commande n’apparaît pas deux fois pour le même produit ?**
Index unique sur la paire (commande, produit) dans la migration ; vérifié par le test
`test_order_line_pair_is_unique_in_database`.

**8. Pourquoi les montants sont-ils copiés dans la commande ?**
Pour que l’historique ne change jamais : si le prix d’un produit ou la remise d’un client changent, les anciennes
commandes gardent les valeurs du jour (dans les données de démo, une ramette commandée à 45,00 DH vaut 49,90 DH aujourd’hui).
Test : `test_historical_prices_and_discount_do_not_change`.

**9. Pourquoi archiver au lieu de supprimer ?**
Les clés étrangères (`restrictOnDelete`) empêchent de supprimer un client, un produit ou un fournisseur utilisé dans une
commande, et l’historique doit rester complet. Un enregistrement jamais utilisé est vraiment supprimé ; sinon on remplit
`archived_at` et il peut être restauré.

**10. D’où viennent les codes Pr-000001, Com-000017… ?**
Du trait `HasBusinessCode` : le code est calculé à partir de l’identifiant automatique de la ligne, juste après sa création.
L’utilisateur ne le saisit jamais, donc il ne peut pas y avoir de doublon.

## Règles métier

**11. Comment la remise est-elle appliquée ?**
Chaque fiche client a une `special_discount` de 0 à 100 %. Au moment de la commande, `OrderService` relit la remise
**actuelle** du client et `PriceCalculator` calcule en centimes : remise = arrondi(sous-total × taux / 100).
Le taux et les montants sont copiés dans la commande.

**12. Pourquoi des centimes entiers ?**
Les nombres à virgule flottante ne représentent pas exactement 0,1 ou 0,2 (`0.1 + 0.2 = 0.30000000000000004`).
`PriceCalculator::toCents` découpe le texte « 12.50 » sans jamais passer par un float. Tests : `Unit/PriceCalculatorTest`.

**13. Que se passe-t-il si deux clients achètent le dernier article en même temps ?**
Le retrait du stock est une requête conditionnelle : `UPDATE … SET stock = stock - N WHERE id = … AND stock >= N`.
Une seule des deux peut réussir ; pour l’autre, 0 ligne modifiée → exception → la transaction annule toute sa commande et
le client voit « Le stock a changé pendant la commande ». Le stock ne peut pas devenir négatif.

**14. Et un double clic sur « Confirmer » ?**
Le formulaire contient un jeton UUID neuf. Le service renvoie la commande déjà créée avec ce jeton ; si deux envois arrivent
au même instant, l’index unique sur `checkout_token` bloque le second et on renvoie la commande du premier. Test :
`test_repeated_submission_creates_only_one_order`.

**15. Un client peut-il annuler une commande expédiée ?**
Non. `OrderPolicy::cancel` n’autorise l’annulation que pour une commande en attente du client, et `Order::NEXT_STATUSES`
interdit tout retour en arrière. À l’annulation, le stock est rendu **une seule fois** (`stock_restored_at`), même si la
demande arrive deux fois. Tests : `test_cancelling_restores_stock_only_once`, `test_admin_status_workflow`.

**16. Le visiteur perd-il son panier en se connectant ?**
Non : `session()->regenerate()` change l’identifiant de session (contre la fixation de session) mais garde son contenu.
Test : `test_guest_must_sign_in_before_checkout_but_keeps_cart`.

## Sécurité

**17. Comment empêchez-vous l’injection SQL ?**
Toutes les requêtes passent par Eloquent / le constructeur de requêtes, qui envoie les valeurs comme paramètres liés,
jamais collées dans le SQL. Même la recherche (`where('designation', 'like', "%{$search}%")`) passe la chaîne comme paramètre.

**18. Et le XSS ?**
Toutes les vues affichent avec `{{ }}`, qui échappe le HTML. La seule sortie non échappée (`{!! !!}`) est dans
`resources/views/components/icon.blade.php`, pour des dessins SVG écrits dans le code et jamais saisis par un utilisateur.

**19. Comment sont stockés les mots de passe ? Quelles règles ?**
Hachés automatiquement (cast `hashed` du modèle `User`, algorithme bcrypt par défaut). À l’inscription : au moins 10
caractères avec majuscules, minuscules, chiffres et symboles, et refus des mots de passe déjà apparus dans des fuites
publiques (`SHOP_PASSWORD_LEAK_CHECK=true`, nécessite Internet). Connexion limitée à 10 essais par minute.

**20. Un client peut-il voir la commande d’un autre en changeant l’adresse ?**
Non : `OrderPolicy::view` compare `client_id` ; réponse 403. Test : `test_customer_cannot_open_another_customers_order_by_url`.
Même chose pour les PDF (`test_order_pdf_respects_ownership`) et les exports (`test_customer_exports_contain_only_their_own_data`).

**21. Que se passe-t-il si quelqu’un met `=SOMME(...)` dans son nom puis que l’admin exporte ?**
CSV : une valeur commençant par `=`, `+`, `-`, `@` est préfixée d’une apostrophe (`CsvExport`). Excel : chaque texte est écrit
explicitement comme texte (`TYPE_STRING`). La formule n’est jamais exécutée. Tests : `test_formula_injection_is_neutralised`,
`test_xlsx_never_turns_user_text_into_a_formula_and_keeps_leading_zeros`.

## Tests et qualité

**22. Combien de tests, et que prouvent-ils ?**
64 tests, 446 assertions, tous réussis le 9 décembre 2026 (38,24 s). Ils couvrent l’authentification, le catalogue, le
panier et la commande, les droits, le CRUD admin, les exports et le calcul des prix.

**23. Les tests modifient-ils la base de démonstration ?**
Non : `phpunit.xml` configure une base SQLite en mémoire, recréée par les migrations avant chaque test.

**24. Qu’est-ce qui n’est pas testé ?**
Le rendu visuel et le JavaScript (pas de tests dans un navigateur réel comme Laravel Dusk), la mise en page des pages
d’erreur, et les accès simultanés réels sur MySQL.

## Limites

**25. Qu’est-ce qui manque pour une vraie boutique ?**
Paiement en ligne, mot de passe oublié, vérification d’e-mail, e-mails de confirmation, TVA et frais de port, plusieurs
images par produit, journal des actions de l’administrateur. Diapositives 48 et 49.

**26. Y a-t-il des défauts connus ?**
Oui, je préfère les citer : le « chiffre d’affaires » du tableau de bord compte aussi les commandes en attente ;
`FavoriteController::toggle` ne vérifie pas qu’un produit est visible avant de l’ajouter aux favoris ; les exports sont
construits en mémoire (suffisant pour une petite boutique) ; la recherche `LIKE` ne tolère pas les fautes de frappe.

**27. Si vous aviez une semaine de plus ?**
Mot de passe oublié + e-mails de confirmation (outils déjà fournis par Laravel), passage à MySQL avec configuration de
production (`APP_DEBUG=false`, HTTPS), correction des deux défauts ci-dessus, et quelques tests en navigateur.
