# CommerceFlow – journeys and sitemap (CF-011)

Baseline: requirements and architecture v1.3. The full sitemap is a planning aid, not a promise that all pages exist. Detailed designs concentrate on Catalog; future modules are expanded as their tickets begin.

## Customer journey

```mermaid
flowchart LR
  Home --> Browse[Browse / Search]
  Browse --> Detail[Product detail and variant]
  Detail --> Cart[Cart - future]
  Cart --> Auth[Sign in / address - future]
  Auth --> Checkout[Checkout and delivery - future]
  Checkout --> Pay{Payment choice}
  Pay --> Online[Simulated online]
  Pay --> COD[Cash on delivery]
  Online --> Result[Order status / pending / failure]
  COD --> Result
  Result --> Track[Tracking - future]
  Track --> Returns[Returns / support - future]
```

Anonymous users can discover active products. Cart/checkout/account policies will be refined in their tickets. Online uncertain outcomes must remain pending until resolved. Order and Inventory own reservation and confirmation; Catalog does not. 

## Admin journey

```mermaid
flowchart LR
  Login[Sign in + permissions - future] --> Shell[Operations shell]
  Shell --> Products[Products / Categories]
  Products --> Edit[Create / Edit product and variants]
  Edit --> Validate{Valid?}
  Validate -->|No| Correct[Correct fields or conflict]
  Correct --> Edit
  Validate -->|Yes| Save[Save and confirm]
  Save --> Products
  Shell --> Stock[Inventory / warehouses - future]
  Shell --> Fulfill[Orders / fulfillment - future]
  Shell --> Finance[Payments / returns - future]
  Shell --> Reports[Reports / audit - future]
```

## Sitemap and scope

| Portal | Route concept | Module | Scope |
|---|---|---|---|
| Customer | / | Brand/home, navigation | Designed |
| Customer | /products, /search?q= | Catalog list/search | Designed |
| Customer | /products/:id | Catalog detail and variants | Designed |
| Customer | /cart, /checkout | Cart and checkout | Later P0 |
| Customer | /signin, /account, /account/addresses | Identity/customer | Later P0 |
| Customer | /account/orders, /account/orders/:id | Order history/status | Later P0 |
| Customer | /account/returns, order tracking | Returns, Shipping, support | Later P1 |
| Customer | /assistant | AI discovery/support | Later P2 |
| Admin | /, /products | Shell/product listing | Designed (Catalog landing) |
| Admin | /products/new, /products/:id/edit | Product/variant management | Designed |
| Admin | /categories | Category management | Designed |
| Admin | /signin | Identity + authorization | Later P0 |
| Admin | /warehouses, /inventory | Warehouses and stock/reservations | Later P0 |
| Admin | /orders, /orders/:id, /payments | Order lifecycle / Payment | Later P0 |
| Admin | /customers | Customer administration as authorized | Later P0 |
| Admin | /fulfillment, /returns, /promotions, /reports | Operations expansion | Later P1 |
| Admin | /audit, /settings | Restricted audit/configuration | Later, refine requirements |
| Admin | AI assisted tools | Restricted AI capabilities | Later P2 |

Route names are proposed UI routes, not API contracts. Admin's initial home routes to Catalog, avoiding an empty fabricated dashboard. Every eventual business API must go through YARP and the single shared BFF. Customer catalog reads may allow anonymous access by explicit policy; admin access requires permissions. A portal header is not authorization.

## Catalog scenarios to review

- Customer discovers via home, category or query, filters and sorts, pages, chooses variant, reads price. Empty results allow clear filters; transient failures allow retry; unavailable/inactive product has a safe return path.
- Admin searches/filter products, creates and edits variants/base prices, validates unique SKU, changes status, saves and sees feedback; category create/edit. Recover from validation, network failure, duplicate SKU and concurrency conflict. Confirm destructive operations later; physical delete is not in prototype.
- All screens need loading feedback, accessible focus/labels, meaningful status text, and responsive behavior. See catalog-screen-spec for detailed review states.
