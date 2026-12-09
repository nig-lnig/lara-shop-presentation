# Guide d’étude — comprendre Lara-Shop avant de le présenter

Ce guide sert à **réviser**. Chaque extrait vient du dépôt (chemin exact indiqué) et est expliqué ligne par ligne,
en partant de ce que l’on voit à l’écran. À lire dans l’ordre : chaque section s’appuie sur la précédente.

---

## 0. Le vocabulaire minimum

| Mot | Ce que cela veut dire ici |
|---|---|
| **Framework** | Un ensemble de code déjà écrit et organisé (Laravel) dans lequel on range notre propre code. Il impose une structure et fournit les outils courants. |
| **Route** | La règle « telle adresse + telle méthode HTTP → telle fonction ». Toutes sont dans `routes/web.php`. |
| **Contrôleur** | Une classe dont chaque méthode traite une requête : elle lit la demande, appelle le reste et renvoie une réponse. |
| **Modèle (Eloquent)** | Une classe PHP qui représente une table : `Product` ↔ table `products`. Une ligne = un objet. |
| **Service** | Une classe du projet qui contient une règle métier importante (`OrderService`, `PriceCalculator`), pour ne pas la mettre dans un contrôleur. |
| **Vue (Blade)** | Un fichier HTML avec quelques instructions (`{{ }}`, `@csrf`, `@foreach`) qui produit la page. |
| **Middleware** | Un contrôle exécuté **avant** le contrôleur (connecté ? administrateur ?). |
| **Policy** | Une classe qui répond à « cet utilisateur peut-il agir sur **cet** objet ? » (`OrderPolicy`). |
| **Migration** | Un fichier PHP qui crée ou modifie une table. On peut reconstruire la base entière avec. |
| **Seeder** | Un fichier PHP qui remplit la base de données de démonstration. |
| **Session** | Une mémoire côté serveur liée au navigateur par un cookie (panier, connexion). |
| **Transaction** | Un groupe d’écritures en base : soit tout est enregistré, soit rien. |

## 1. Le trajet d’une requête (à savoir redessiner)

```
Navigateur ──► routes/web.php ──► middleware (auth, customer, admin) ──► Contrôleur
                                                                           │
                                         Service (règles) / Modèle (Eloquent)
                                                                           │
                                                                  Base de données
                                                                           │
Navigateur ◄── HTML ◄── Vue Blade (resources/views/...) ◄──────────────────┘
```

Exemple concret : le visiteur clique sur un produit dont le code est Pr-000015.

### 1.1 La route — `routes/web.php`

```php
Route::get('/produits/{product:code}', [CatalogController::class, 'show'])->name('catalog.show');
```

- `Route::get` : la route répond aux requêtes **GET** (afficher une page).
- `'/produits/{product:code}'` : l’adresse contient un morceau variable. `:code` dit à Laravel de chercher le produit **par sa colonne `code`** (Pr-000015) et non par son id.
- `[CatalogController::class, 'show']` : la méthode `show` de `CatalogController` traitera la requête.
- `->name('catalog.show')` : un nom pour générer l’adresse dans les vues avec `route('catalog.show', $product)`.

Si aucun produit n’a ce code, Laravel répond automatiquement **404** : c’est le *route model binding*.

### 1.2 Le contrôleur — `app/Http/Controllers/CatalogController.php`

```php
public function show(Request $request, Product $product)
{
    // Hidden or archived products: 404 for customers. Admins may preview them.
    abort_unless($product->isPurchasable() || $request->user()?->isAdmin(), 404);

    $product->load('supplier');
    $isFavorite = $request->user()?->favoriteProducts()->whereKey($product->id)->exists() ?? false;

    $related = Product::available()
        ->where('family', $product->family)
        ->whereKeyNot($product->id)
        ->inRandomOrder()->limit(4)->get();

    return view('catalog.show', compact('product', 'isFavorite', 'related'));
}
```

Ligne par ligne :
1. `Product $product` : Laravel a **déjà** trouvé le produit grâce à la route ; on le reçoit tout prêt.
2. `abort_unless(…, 404)` : si le produit est masqué ou archivé et que l’on n’est pas administrateur, on répond « introuvable ». Sans cette ligne, quelqu’un pourrait voir un produit retiré en tapant son code.
3. `$request->user()?->isAdmin()` : `?->` évite une erreur quand personne n’est connecté (`user()` vaut alors `null`).
4. `$product->load('supplier')` : charge le fournisseur lié (relation Eloquent) en une requête.
5. `$isFavorite` : vrai si ce produit est dans les favoris de l’utilisateur connecté ; `?? false` pour un visiteur.
6. `$related` : jusqu’à 4 autres produits disponibles de la même famille, au hasard. Chaque méthode ajoute une condition SQL, `get()` exécute la requête.
7. `view('catalog.show', …)` : envoie ces trois variables à `resources/views/catalog/show.blade.php`.

**Ce qui peut mal tourner :** oublier le `abort_unless` (produit retiré visible) ; faire une requête par produit dans une boucle au lieu d’utiliser `load`.

## 2. La base de données

### 2.1 Une migration — `database/migrations/2026_11_23_000004_create_orders_table.php` (extrait)

```php
$table->enum('payment_terms', ['LIV', 'T30']);
$table->foreignId('client_id')->constrained()->restrictOnDelete();
$table->enum('status', ['pending', 'preparing', 'shipped', 'delivered', 'cancelled'])->default('pending');
$table->unsignedTinyInteger('discount_rate')->default(0);
$table->decimal('subtotal', 10, 2);
$table->decimal('discount_amount', 10, 2);
$table->decimal('total', 10, 2);
$table->string('checkout_token', 64)->nullable()->unique();
$table->timestamp('stock_restored_at')->nullable();
```

- `enum` : la base n’accepte que ces valeurs (LIV = à la livraison, T30 = à 30 jours).
- `foreignId('client_id')->constrained()` : clé étrangère vers `clients.id` ; la base refuse une commande liée à un client inexistant.
- `restrictOnDelete()` : la base **refuse** de supprimer un client qui a des commandes. D’où l’archivage dans l’application.
- `discount_rate`, `subtotal`, `discount_amount`, `total` : les montants sont **copiés** au moment de la commande. Si le prix ou la remise changent ensuite, l’historique ne bouge pas.
- `decimal(10, 2)` : nombre exact avec 2 décimales (pas de float).
- `checkout_token … unique()` : deux commandes ne peuvent pas avoir le même jeton → protection contre le double envoi.
- `stock_restored_at` : date à laquelle le stock a été rendu après annulation ; sert à ne le rendre **qu’une fois**.

Commandes : `php artisan migrate` crée les tables, `php artisan migrate:fresh --seed` les supprime, les recrée et les remplit.

### 2.2 Les relations (modèles Eloquent)

Une commande **appartient à** un client (`belongsTo`), un client **a plusieurs** commandes (`hasMany`), une commande a plusieurs lignes, chaque ligne pointe vers un produit, un produit appartient à un fournisseur. En PHP : `$order->client->name`, `$order->lines`, `$product->supplier` — Laravel écrit le SQL.

### 2.3 Les seeders — `database/seeders/`

Ils créent 6 fournisseurs, 30 produits, 8 clients (dont 5 avec un compte), l’administrateur et 17 commandes. Ils permettent de démontrer l’application sans rien saisir, et de tout remettre à zéro avec `migrate:fresh --seed`.

## 3. Le panier — `app/Services/Cart.php`

```php
public function set(int $productId, int $quantity): void
{
    $items = $this->items();

    if ($quantity <= 0) {
        unset($items[$productId]);
    } else {
        $items[$productId] = $quantity;
    }

    session([self::KEY => $items]);
}
```

- Le panier est un simple tableau `[id du produit => quantité]` rangé dans la **session**.
- `items()` lit ce tableau ; une quantité 0 ou négative retire la ligne.
- `session([...])` réécrit le tableau en session.
- **Aucun prix n’est stocké dans le panier** : à l’affichage et à la commande, les prix sont relus dans la base. Un utilisateur ne peut donc pas modifier un prix en trafiquant son navigateur.

Le contrôle du stock à l’ajout est dans `CartController@store` :

```php
$newQuantity = $cart->quantityOf($product->id) + ($data['quantity'] ?? 1);
if ($newQuantity > $product->stock) {
    $message = "Stock insuffisant : il reste {$product->stock} exemplaire(s) de « {$product->designation} ».";
```

On additionne ce qui est **déjà** dans le panier et ce que l’on ajoute : c’est pourquoi le deuxième ajout de l’étiqueteuse (2 + 1 > 2) est refusé pendant la démo.

Après la connexion, `session()->regenerate()` change l’identifiant de session (contre le vol de session) **mais garde son contenu** : le panier du visiteur est conservé (test `test_guest_must_sign_in_before_checkout_but_keeps_cart`).

## 4. La commande

### 4.1 Le contrôleur — `app/Http/Controllers/CheckoutController.php`

```php
$data = $request->validate([
    'payment_terms' => ['required', Rule::in(array_keys(Order::PAYMENT_TERMS))],
    'checkout_token' => ['required', 'uuid'],
], [
    'payment_terms.required' => 'Choisissez une condition de paiement.',
]);

try {
    $order = $orders->placeOrder($request->user()->client, $cart->items(), $data['payment_terms'], $data['checkout_token']);
} catch (CheckoutException $e) {
    return redirect()->route('cart.index')->with('error', $e->getMessage());
}

$cart->clear();
```

- `validate` : la condition de paiement est obligatoire et doit être LIV ou T30 ; le jeton doit être un UUID. En cas d’échec, Laravel revient au formulaire avec le message « Choisissez une condition de paiement. » (étape 5 de la démo).
- `placeOrder(...)` : tout le travail est délégué au service.
- `catch (CheckoutException $e)` : erreur prévue (stock insuffisant, panier vide) → retour au panier avec le message.
- `$cart->clear()` : le panier n’est vidé **qu’après** une commande réussie.

### 4.2 Le service — `app/Services/OrderService.php`, `placeOrder`

Les étapes, telles que les commentaires du code les numérotent :
1. **Même formulaire envoyé deux fois ?** On cherche une commande avec ce `checkout_token` pour ce client ; si elle existe, on la renvoie.
2. **Relire les produits en base** (`lockForUpdate()`, qui fait attendre les autres commandes sur MySQL). Pour chaque ligne : produit indisponible ou quantité > stock → erreur.
3. **Totaux calculés côté serveur** avec la remise **actuelle** du client (`$client->fresh()->special_discount`) et `PriceCalculator::totals`.
4. **Enregistrer la commande** (son numéro Com-xxxxxx est généré automatiquement).
5. **Enregistrer les lignes et retirer le stock** :

```php
$updated = Product::whereKey($line['product_id'])
    ->where('stock', '>=', $line['quantity'])
    ->decrement('stock', $line['quantity']);

if ($updated === 0) {
    throw new CheckoutException(['Le stock a changé pendant la commande. Veuillez réessayer.']);
}
```

La requête SQL dit : « retire N du stock **seulement si** le stock est encore ≥ N ». Si un autre client a pris le dernier article entre-temps, aucune ligne n’est modifiée (`$updated === 0`), on lance une exception et la **transaction annule tout** (commande et lignes déjà écrites comprises).

Enfin, autour de tout cela :

```php
} catch (UniqueConstraintViolationException) {
    // Two identical submits arrived at the same moment: the first one won.
    return Order::where('checkout_token', $checkoutToken)->firstOrFail();
}
```

Si deux envois identiques arrivent **exactement** en même temps, l’étape 1 ne voit rien pour aucun des deux ; c’est l’index unique de la base qui fait échouer le second, et on renvoie la commande du premier.

**Nuance à connaître :** sur SQLite, `lockForUpdate()` n’a pas d’effet (SQLite verrouille la base entière pendant une écriture). La vraie garantie est le `where stock >= quantité` + la transaction, qui fonctionnent sur les deux bases.

### 4.3 L’argent — `app/Services/PriceCalculator.php`

```php
public static function toCents(string|int $amount): int
{
    $amount = trim((string) $amount);
    [$units, $decimals] = array_pad(explode('.', $amount, 2), 2, '0');
    $decimals = substr(str_pad($decimals, 2, '0'), 0, 2);

    return ((int) $units) * 100 + (int) $decimals;
}

public static function discount(int $subtotalCents, int $rate): int
{
    return intdiv($subtotalCents * $rate + 50, 100);
}
```

- `toCents("12.50")` : on coupe le texte autour du point → `"12"` et `"50"` → 12 × 100 + 50 = **1250**. Aucun float n’est utilisé. `"12.5"` devient `"50"` grâce à `str_pad`.
- `discount(3750, 10)` : (3750 × 10 + 50) ÷ 100 en division entière = 37 550 ÷ 100 = **375** centimes. Ajouter 50 avant de diviser par 100 arrondit au centime le plus proche (les demis vers le haut).
- Pourquoi ? En PHP, `0.1 + 0.2` donne `0.30000000000000004` : avec des floats, des erreurs d’un centime apparaissent sur des factures.

Calcul de la démo : 3 × 12,50 = 3 750 c ; remise 375 c ; total 3 375 c = **33,75 DH**.

## 5. Les droits

### 5.1 Les groupes de routes — `routes/web.php`

- Public : catalogue, fiche produit, panier.
- `middleware('guest')` : inscription, connexion (connexion limitée à 10 essais par minute : `throttle:10,1`).
- `middleware(['auth', 'customer'])` : profil, commande, mes commandes, favoris, mes données.
- `middleware(['auth', 'admin'])->prefix('admin')` : tout l’espace administrateur.

### 5.2 Le middleware — `app/Http/Middleware/EnsureUserIsAdmin.php`

```php
abort_unless($request->user()?->isAdmin(), 403, 'Accès réservé aux administrateurs.');
return $next($request);
```

Si l’utilisateur n’est pas administrateur → page 403. Sinon `$next($request)` laisse la requête continuer vers le contrôleur.

### 5.3 La policy — `app/Policies/OrderPolicy.php`

```php
return $user->isAdmin() || ($user->client_id !== null && $user->client_id === $order->client_id);
```

Un client ne voit **que** ses commandes. La vérification `client_id !== null` évite que deux valeurs `null` soient considérées comme égales. Dans la vue, `@can('cancel', $order)` affiche le bouton « Annuler » seulement si la policy l’autorise.

## 6. Blade et CSRF

```blade
<form action="{{ route('cart.store') }}" method="post" …>
    @csrf
    <input type="hidden" name="product_id" value="{{ $product->id }}">
```

- `{{ … }}` : affiche une valeur **échappée** (`<script>` devient du texte inoffensif) → protection XSS.
- `@csrf` : ajoute un champ caché contenant un jeton secret de la session. Laravel refuse (page **419**) tout POST/PUT/PATCH/DELETE sans le bon jeton → protection CSRF.
- `@method('PUT')` / `@method('DELETE')` (dans les formulaires d’administration) : les navigateurs ne savent envoyer que GET et POST ; ce champ caché indique à Laravel la vraie méthode.

## 7. L’administration : le CRUD une fois, puis les différences

`Route::resource('produits', Admin\ProductController::class)` crée en une ligne les routes **index, create, store, edit, update, destroy** (la 7e, `show`, est exclue avec `->except('show')`). Clients, fournisseurs et produits suivent ce même schéma, plus une route `restaurer`.

Différences à retenir :
- **Produits** : `ProductRequest` (virgule acceptée dans le prix, au plus 2 décimales, prix > 0), image envoyée, visibilité, seuil de stock faible.
- **Clients** : `ClientRequest`, remise entre 0 et 100, type de client.
- **Fournisseurs** : peu de champs, validation directement dans le contrôleur.
- **Supprimer** : si l’enregistrement est utilisé dans une commande → **archivé** (`archived_at` rempli, restaurable) ; sinon → vraiment supprimé.

Statuts de commande (`app/Models/Order.php`) :

```php
public const NEXT_STATUSES = [
    'pending' => ['preparing', 'cancelled'],
    'preparing' => ['shipped', 'cancelled'],
    'shipped' => ['delivered'],
    'delivered' => [],
    'cancelled' => [],
];
```

Depuis chaque statut, seuls les suivants listés sont possibles : on ne revient jamais en arrière et on n’annule plus une commande expédiée.

## 8. Les tests

- Lancement : `php artisan test`. Résultat du 9 décembre 2026 : **64 tests, 446 vérifications, tous réussis** (38,24 s).
- Ils utilisent une base SQLite **en mémoire** (`phpunit.xml`) recréée pour chaque test : ils ne touchent jamais à `database.sqlite`.
- Un test suit toujours : **préparer** (créer des données, se connecter avec `actingAs`), **agir** (envoyer une requête), **vérifier** (`assertSame`, `assertStatus`…).

## 9. Auto-évaluation (répondre sans regarder)

1. Que se passe-t-il si l’adresse contient un code produit qui n’existe pas ? *(404 automatique par le route model binding)*
2. Pourquoi le panier ne contient-il pas de prix ? *(pour qu’on ne puisse pas les modifier ; ils sont relus en base)*
3. Que fait la transaction si le stock manque sur la 2e ligne ? *(elle annule aussi la commande et la 1re ligne)*
4. Différence entre middleware et policy ? *(type de page / objet précis)*
5. Pourquoi `intdiv(… + 50, 100)` ? *(division entière avec arrondi au centime le plus proche)*
6. Pourquoi archiver au lieu de supprimer ? *(la clé étrangère `restrictOnDelete` et l’historique des commandes)*
7. Que montre une page 419 ? *(jeton CSRF absent ou session expirée)*
8. Pourquoi deux clics ne créent-ils qu’une commande ? *(jeton UUID par formulaire, recherche par jeton, index unique)*
