# Liste des fonctionnalités : fonction → route → code → capture / démo → diapositive

Routes relevées dans `routes/web.php` (59 routes de l’application, plus `/up` et 2 routes `storage/…` ajoutées par Laravel = 62 dans `php artisan route:list`).
Captures : dossier `presentation-finale/img/` (anciennes captures, noms ci-dessous) ; le diaporama utilise désormais les captures refaites de `img/captures/`. « D-C n » = étape n de la démo client, « D-A n » = étape n de la démo admin (`demo-deroule.md`).

## Visiteur et client

| Fonctionnalité | Route(s) | Code principal | Capture | Démo | Diapo |
|---|---|---|---|---|---|
| Catalogue, recherche, filtres (famille, prix, stock), tri | `GET /` (`catalog.index`) | `CatalogController@index`, `Product::scopeFilter` | `demo-search.png`, `demo-filters.png`, `mobile-02-filter-sheet.png` | D-C 1 | 22, 23 |
| Fiche produit (par code Pr-xxxxxx), produits masqués → 404 | `GET /produits/{product:code}` | `CatalogController@show`, `Product::isPurchasable` | `demo-product-low.png`, `demo-product-out.png` | D-C 2 | 14, 24 |
| Ajouter au panier (contrôle du stock) | `POST /panier` | `CartController@store`, `Cart::set` | `demo-add-to-cart.png`, `demo-stock-error.png` | D-C 2 | 25 |
| Modifier / retirer une ligne du panier | `PATCH`, `DELETE /panier/{product}` | `CartController@update` / `@destroy` | `desktop-05-cart.png` | D-C 3 | 25 |
| Voir le panier, remise du client connecté | `GET /panier` | `CartController@index`, `Cart::summary`, `PriceCalculator` | `demo-cart-discount.png` | D-C 3–4 | 25, 44 |
| Inscription (compte + fiche client, mot de passe robuste) | `GET`, `POST /inscription` | `RegisterController` (transaction) | `demo-register-filled.png`, `register-errors.png`, `demo-password-error.png`, `demo-register-done.png` | — | 11, 26 |
| Connexion, limite de 10 essais/minute, déconnexion | `GET`, `POST /connexion`, `POST /deconnexion` | `LoginController` | `demo-login-error.png`, `demo-guest-redirect.png` | D-C 4 | 26 |
| Vérifier et confirmer la commande (LIV / T30) | `GET`, `POST /commande` | `CheckoutController`, `OrderService::placeOrder` | `demo-checkout.png`, `demo-checkout-error.png`, `demo-confirmation.png` | D-C 5 | 27, 42, 43 |
| Historique des commandes | `GET /mes-commandes` | `OrderController@index` | `demo-orders-history.png` | — | 28 |
| Détail et suivi d’une commande | `GET /mes-commandes/{order:number}` | `OrderController@show`, `OrderPolicy::view` | `demo-tracking.png`, `demo-403-order.png` | D-C 6 | 28, 40 |
| Imprimer / PDF d’une commande | `…/imprimer`, `…/pdf` | `OrderController@print` / `@pdf` (dompdf) | `demo-order-print.png`, `demo-pdf-commande-Com-000001.png` | D-C 6 | 28 |
| Annuler une commande en attente (stock restitué) | `POST /mes-commandes/{order:number}/annuler` | `OrderController@cancel`, `OrderPolicy::cancel`, `OrderService::changeStatus` | `demo-order-cancelled.png` | D-C 6 | 28 |
| Favoris | `GET /favoris`, `POST /favoris/{product}` | `FavoriteController` | `demo-favorites.png` | — | 29 |
| Profil et mot de passe | `GET`, `PUT /profil`, `PUT /profil/mot-de-passe` | `ProfileController` | `demo-profile.png` | — | 29 |
| « Mes données » : CSV, Excel, PDF, ZIP, classeur, rapport | `GET /mes-donnees`, `/mes-donnees/{dataset}.{format}`, `archive.zip`, `classeur.xlsx`, `rapport.pdf` | `AccountDataController`, `CsvExport`, `XlsxExport`, `PdfExport` | `demo-my-data.png`, `demo-xlsx-commandes.png`, `demo-pdf-mes-donnees-rapport.png` | D-C 7 | 29, 36 |
| Client bloqué sur l’administration | tout `/admin/*` | `EnsureUserIsAdmin` | `demo-403.png` | D-C 7 | 40 |

## Administrateur (préfixe `/admin`, middlewares `auth` + `admin`)

| Fonctionnalité | Route(s) | Code principal | Capture | Démo | Diapo |
|---|---|---|---|---|---|
| Tableau de bord | `GET /admin` | `Admin\DashboardController` | `demo-admin-dashboard.png`, `desktop-20-dashboard.png` | D-A 1 | 31 |
| CRUD clients (+ restaurer) | `Route::resource('clients')` sauf `show`, `PATCH clients/{client}/restaurer` | `Admin\ClientController`, `ClientRequest` | `demo-admin-clients.png`, `demo-admin-client-edit.png` | D-A 5 | 32, 33, 39 |
| CRUD fournisseurs (+ restaurer) | `Route::resource('fournisseurs')`, `PATCH …/restaurer` | `Admin\SupplierController` (validation dans le contrôleur) | `demo-admin-suppliers.png` | — | 32, 33 |
| CRUD produits, image, visibilité (+ restaurer) | `Route::resource('produits')`, `PATCH …/restaurer` | `Admin\ProductController`, `ProductRequest` | `demo-admin-product-form.png`, `demo-admin-product-invalid.png`, `demo-admin-product-created.png`, `admin-image-preview.png` | D-A 3 | 32, 33, 34 |
| Supprimer ou archiver selon l’historique | `DELETE /admin/produits/{product}` (idem clients, fournisseurs) | `destroy()`, trait `Archivable` | `demo-admin-archived.png`, `demo-admin-restored.png` | D-A 4 | 20, 32 |
| Liste des commandes, filtres | `GET /admin/commandes` | `Admin\OrderController@index` | `desktop-21-orders.png` | D-A 2 | 35 |
| Détail, PDF et changement de statut | `GET commandes/{order:number}`, `…/pdf`, `PATCH …/statut` | `Admin\OrderController@updateStatus`, `Order::NEXT_STATUSES`, `OrderService::changeStatus` | `demo-admin-order-show.png`, `demo-admin-order-shipped.png`, `demo-admin-order-cancelled.png`, `demo-admin-stock-after.png` | D-A 2 | 35 |
| Stock faible | filtre `stock=low` de `GET /admin/produits` | `Admin\ProductController@index` | `demo-admin-low-stock.png`, `desktop-24-products-low.png` | D-A 6 | 31 |
| Exports (CSV, Excel, PDF, ZIP, classeur complet) | `GET exports`, `exports/{dataset}.{format}`, `lara-shop-export-complet.zip`, `lara-shop-classeur-complet.xlsx` | `Admin\ExportController`, `ExportDatasets` | `demo-admin-exports.png`, `demo-pdf-produits.png` | D-A 6 | 36 |

## Règles transversales

| Règle | Où dans le code | Test qui la vérifie | Diapo |
|---|---|---|---|
| Prix relus en base et figés dans la ligne | `OrderService::placeOrder` | `test_checkout_applies_client_discount_and_freezes_prices`, `test_historical_prices_and_discount_do_not_change` | 42 |
| Montants en centimes entiers | `PriceCalculator` | `Unit/PriceCalculatorTest` | 44 |
| Stock jamais négatif, rien d’enregistré si refus | `where('stock', '>=', …)->decrement(…)`, transaction | `test_insufficient_stock_is_refused_and_nothing_is_saved` | 42 |
| Annulation : stock rendu une seule fois | `OrderService::changeStatus` | `test_cancelling_restores_stock_only_once`, `test_service_restores_stock_once_even_if_called_directly_twice` | 28 |
| Le visiteur garde son panier après connexion | session régénérée, contenu conservé | `test_guest_must_sign_in_before_checkout_but_keeps_cart` | 25 |
| Une seule commande par jeton | `checkout_token` unique + `UniqueConstraintViolationException` | `test_repeated_submission_creates_only_one_order` | 43, 47 |
| Statuts uniquement vers l’avant | `Order::NEXT_STATUSES` | `test_admin_status_workflow` | 35 |
| Formules neutralisées dans les exports | `CsvExport` (préfixe `'`), `XlsxExport` (`TYPE_STRING`) | `test_formula_injection_is_neutralised`, `test_xlsx_never_turns_user_text_into_a_formula_and_keeps_leading_zeros` | 38 |
| Accès refusé (403) et redirection vers la connexion | middlewares `auth`, `customer`, `admin`, `OrderPolicy` | `test_customers_cannot_reach_admin_pages_or_exports`, `test_guests_are_redirected_to_login`, `test_customer_cannot_open_another_customers_order_by_url` | 40 |
| Pages d’erreur en français | `resources/views/errors/` (403, 404, 419, 429, 500) | pas de test dédié à leur mise en page | 45 |

## Ce qui n’existe pas (à ne pas annoncer)

Paiement en ligne · mot de passe oublié · vérification d’e-mail · envoi d’e-mails · TVA et frais de port ·
plusieurs images par produit · modification d’une commande validée · API · rôles fins / journal d’audit. (Diapo 48.)
