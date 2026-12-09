# Fiche de démonstration — Lara-Shop

Deux démonstrations en direct : **client (10 min, diapositive 30)** puis **administrateur (9 min, diapositive 37)**.
Tout ce qui suit a été vérifié dans le code et dans les données de démonstration (`database/seeders/`).

---

## 1. Préparation (la veille, puis 15 min avant)

### Installation (une seule fois, commandes du README)

```bash
composer install
copy .env.example .env          # sous Linux/macOS : cp .env.example .env
php artisan key:generate
php artisan migrate --seed      # crée database/database.sqlite et les données de démo
php artisan storage:link        # nécessaire pour les images des produits
php artisan serve               # http://127.0.0.1:8000
```

Configuration par défaut de `.env.example` : SQLite (`DB_CONNECTION=sqlite`), sessions en base
(`SESSION_DRIVER=database`). MySQL est possible en décommentant les lignes `DB_*`.

### Remettre les données de démonstration à zéro

```bash
copy database\database.sqlite database\database.sqlite.bak   # optionnel : garder une copie
php artisan migrate:fresh --seed
```

> ⚠️ `migrate:fresh` **supprime toutes les tables** puis les recrée. À lancer seulement sur la base de démonstration.

Après cette commande, les numéros annoncés ci-dessous sont exacts : la prochaine commande créée sera **Com-000018**
et le prochain produit **Pr-000031**.

### Liste de contrôle 15 min avant

- [ ] `php artisan serve` tourne ; http://127.0.0.1:8000 affiche le catalogue avec des images.
- [ ] Navigateur : zoom 125 %, aucun compte connecté, onglets inutiles fermés.
- [ ] Un deuxième onglet avec le diaporama (`presentation-finale/index.html`), un troisième avec l’éditeur de code.
- [ ] Script du présentateur (`script.html`, touche **P**) ouvert sur mon écran, diaporama en plein écran (touche **F**) sur le projecteur.
- [ ] Notifications du système coupées.
- [ ] Fichiers à montrer déjà ouverts dans l’éditeur : `routes/web.php`, `app/Services/OrderService.php`,
      `app/Services/PriceCalculator.php`, `app/Http/Controllers/CartController.php`, `app/Models/Order.php`.

### Comptes de démonstration (tous avec le mot de passe `password`)

| E-mail | Rôle | Fiche client | Utilisé dans la démo |
|---|---|---|---|
| `admin@larashop.test` | administrateur | — | démo admin |
| `client@larashop.test` | client | Cli-000001 Khadija Benali, remise **10 %** | démo client |
| `sara@larashop.test` | client | Cli-000008, commande en attente Com-000017 | non (sa commande sert dans la démo admin) |
| `youssef@larashop.test`, `cabinet.amrani@larashop.test`, `iqraa@larashop.test` | clients | — | réserve |

Ces comptes sont créés par `database/seeders/ClientSeeder.php` et documentés dans le README.

---

## 2. Démonstration client — 10 minutes (diapositive 30)

| # | Ce que je fais | Résultat attendu | Fichier à nommer / montrer |
|---|---|---|---|
| 1 | En visiteur, taper « cahier » dans la recherche. Puis « Réinitialiser », cocher la famille **Bureautique** et « en stock », trier par **prix croissant**. | « cahier » : 2 produits (famille Papeterie). Ensuite la liste Bureautique en stock, du moins cher au plus cher. L’adresse contient les filtres (`?family=BU…`). | `CatalogController@index`, `Product::scopeFilter` (diapo 23) |
| 2 | Ouvrir **Pr-000015** (Étiqueteuse portable, 349 DH, 2 en stock). Mettre 2, « Ajouter au panier ». Puis cliquer encore « Ajouter ». | 1er ajout accepté. 2e refusé : « Stock insuffisant : il reste 2 exemplaire(s) de « Étiqueteuse portable » ». (Le sélecteur bloque déjà au-delà de 2.) | `CartController@store` : `$newQuantity > $product->stock` |
| 3 | Aller au panier, retirer l’étiqueteuse (×). Ajouter 3 × **Pr-000002** (Cahier 96 pages, 12,50 DH). | Panier : 3 × 12,50 = **37,50 DH**, pas de remise (visiteur). Bouton « Se connecter pour commander ». | `CartController@destroy`, `Cart::summary` (diapo 25) |
| 4 | Cliquer « Se connecter pour commander » → `client@larashop.test` / `password`. Revenir au panier. | Le panier est conservé. Remise 10 % : 3,75 DH. Total **33,75 DH**. | `LoginController@store` : `session()->regenerate()` garde le contenu de la session |
| 5 | « Passer la commande ». Cliquer « Confirmer » **sans** choisir de condition de paiement. Puis choisir **À 30 jours** et confirmer. | D’abord : message d’erreur sur la condition de paiement. Ensuite : page « Merci, votre commande est confirmée », numéro **Com-000018**. | `CheckoutController@store`, `OrderService::placeOrder` (diapo 42) |
| 6 | Ouvrir la commande : montrer le suivi (« En attente »), télécharger le PDF. Puis « Annuler la commande » et confirmer. | PDF téléchargé. Après annulation : statut « Annulée », le stock du cahier revient à 200. | `OrderPolicy::cancel`, `OrderService::changeStatus` |
| 7 | Menu compte → « Mes données » → Commandes en Excel. Puis taper `/admin` dans l’adresse. Se déconnecter. | Fichier `mes-donnees-commandes.xlsx`. Puis page **403** « Accès réservé aux administrateurs ». | `AccountDataController@download`, `EnsureUserIsAdmin` (diapo 40) |

**Phrase de transition :** « Tout ce que vous venez de voir, l’administrateur le voit de l’autre côté. »

---

## 3. Démonstration administrateur — 9 minutes (diapositive 37)

| # | Ce que je fais | Résultat attendu | Fichier à nommer / montrer |
|---|---|---|---|
| 1 | Se connecter `admin@larashop.test` / `password`. | Tableau de bord : chiffres clés, « Commandes récentes » (dont Com-000018 annulée), « Stock faible ». | `Admin\DashboardController` (diapo 31) |
| 2 | Commandes → filtre « En attente » → ouvrir **Com-000017** (Sara). Passer à « En préparation », puis à « Expédiée ». | Chaque fois, seuls les statuts autorisés sont proposés. Après « Expédiée », l’annulation n’est plus possible. | `Admin\OrderController@updateStatus`, `Order::NEXT_STATUSES` (diapo 35) |
| 3 | Produits → Nouveau. Prix « abc » → Enregistrer. Puis : désignation « Taille-crayon métal », prix **4,50**, famille **Fourniture**, un fournisseur, stock 20. | D’abord : « Le prix doit être un nombre avec au plus 2 décimales (ex. 12,50). », saisies conservées. Ensuite : produit créé, code **Pr-000031**. | `ProductRequest` (virgule → point, regex), `HasBusinessCode` (diapo 34) |
| 4 | Supprimer ce nouveau produit. Puis supprimer **Pr-000001** (Ramette). Filtre « Archivés » → « Restaurer » Pr-000001. | Le nouveau produit est vraiment **supprimé** (aucune commande). Pr-000001 est **archivé** (« il figure dans des commandes »), puis restauré. | `Admin\ProductController@destroy`, trait `Archivable` (diapo 32) |
| 5 | Clients → modifier **Cli-000001** : remise 150 → Enregistrer. Puis Annuler. | Le navigateur refuse (champ limité à 100). Je montre que le serveur vérifie aussi : `between:0,100`. | `ClientRequest` (diapo 39) |
| 6 | Produits → filtre « Stock faible » → « Exporter ces résultats » → Excel. Puis Exports → archive ZIP complète. | Un classeur avec seulement les produits filtrés ; une archive ZIP de fichiers CSV. | `Admin\ExportController`, `XlsxExport`, `CsvExport` (diapo 36) |

À la fin : se déconnecter et revenir au diaporama (Alt+Tab, diapositive 38).

---

## 4. Actions à éviter pendant la démo

- Ne pas supprimer un client ou un fournisseur réel des données de démo (ils seraient archivés, mais cela change les listes).
- Ne pas passer Com-000017 à « Livrée » : inutile, et le statut ne peut plus revenir en arrière.
- Ne pas modifier le compte `client@larashop.test` (mot de passe, e-mail) : je ne pourrais plus me reconnecter facilement.
- Ne pas tester le blocage après 10 essais de connexion ratés (`throttle:10,1`) : il bloque une minute.
- Ne jamais lancer `migrate:fresh` pendant la séance.

## 5. Si quelque chose ne marche pas (plan B)

| Problème | Réaction |
|---|---|
| Le serveur ne répond pas | Relancer `php artisan serve` (10 s). Sinon : touche **Fin** puis ←, diapositives 52 à 54 (captures réelles). |
| Images de produits absentes | `php artisan storage:link`, puis recharger la page. |
| « 419 Page expirée » | La session a expiré : recharger la page et recommencer l’action. |
| Les numéros ne correspondent pas (Com-0000xx) | La base n’a pas été remise à zéro : je le dis simplement, la démo reste valable. |
| Je ne retrouve pas un bouton | Je montre la capture correspondante du plan B et je continue. |

Les captures du plan B (`img/captures/`) ont été prises sur l’application réelle en rejouant exactement cette démonstration
sur une base neuve (`tools/capture-screens.mjs`) : numéros et montants correspondent à ceux annoncés ici,
y compris l’étape admin 5 (remise 150 refusée par le serveur).

## 6. Après la séance

```bash
php artisan migrate:fresh --seed     # remet les données de démonstration
```
