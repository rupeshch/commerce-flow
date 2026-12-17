# Catalog screen review (CF-013–015)

Open prototypes/index.html from the extracted folder. Plain HTML/CSS/JS, offline, no API calls or persistence. Images and sample products are illustrative; no actual assortment, stock or price has been approved. Product statuses use Active and Inactive for this prototype; a draft workflow requires a business decision.

| Screen | User action | Required behavior |
|---|---|---|
| C01 Home | Search, select category, browse featured products | Navigate to lists/detail of active products |
| C02 Products / search | Search, filter category, sort, page | Deterministic results; reset filters and show empty results |
| C03 Product details | Select variant, read SKU and base INR price | Display selected variant data; unavailable detail safe back path |
| A01 Product list | Search/name/SKU, category/status filter, page, edit | All product statuses visible; list reflects temporary saves |
| A02 Create product | Enter name, category, description, price and first variant/SKU, add variants, select status | Validate required fields, price and case-insensitive unique SKUs; show save feedback |
| A03 Edit product | Select product, edit details/status/variants | Same validation with own SKU exception; show change feedback |
| A04 Categories | Search/add/edit categories | Reject empty or duplicate names; no delete in prototype |
| Shared | Review loading/error/empty states | Demo via launcher/state links; no real server errors |

## Explicit boundaries
- Catalog owns product descriptions, category, variants/SKUs, base price and active status. No stock counts or warehouse selector. Inventory is future; no availability promise or cart mutation. Taxes, real pricing policy and shipping not implemented.
- Category hierarchy, product image storage, exact variant attributes and final validation rules remain open. Prototype uses flat categories and named options; local image preview only. Product form is a design proposal, not schema.
- Future save failures: keep form values, show inline retry or error summary without losing work; 409 duplicate or concurrency conflict requires refreshed record/explicit reconciliation; do not silently overwrite. Confirm navigation away from dirty form. Real authorization must be server-side.
- Loading/error mock states serve visual review. No production auth, backend, persistent write, checkout, or actual upload. Real UI API path is customer/admin → YARP → CommerceFlow.BFF → Catalog. BFF may later compose Inventory; no direct service calls.
- Customer storefront CSS Modules and MUI admin components will be implemented separately in Sprint 2. Do not ship prototype as production code.

## Review record
- [ ] CF-011 journeys/sitemap approved
- [ ] CF-012 palette/tokens approved
- [ ] CF-013 customer wireframes approved
- [ ] CF-014 admin wireframes approved
- [ ] CF-015 desktop and mobile visual review, keyboard/manual interactions and state review
- [ ] Teammate approval or requested changes recorded in GitHub
