# Customer storefront foundation (CF-017 and CF-019)

From `frontend/`, with the workspace's pinned Node/pnpm versions and installed dependencies:

```powershell
pnpm.cmd --filter customer-storefront dev
pnpm.cmd --filter customer-storefront test
pnpm.cmd --filter customer-storefront lint
pnpm.cmd --filter customer-storefront typecheck
pnpm.cmd --filter customer-storefront build
pnpm.cmd --filter customer-storefront preview
```

The dev server uses localhost:5173. Preview serves the production build, normally on localhost:4173.

`src/app/App.tsx` composes `StorefrontLayout` and `pages/home/HomePage`. The page composes its hero and the Catalog placeholder feature. `components/` holds feature-independent brand, header/navigation/footer, buttons, labelled inputs and loading/empty/error feedback. Shared components do not import feature data. `styles/` contains semantic tokens, a small reset and global typography/focus rules; component styles use CSS Modules. React Router renders Home at `/` and Products at `/products` inside the same layout. AppProviders owns the query cache. See the [development guide](../../../docs/development-guide.md#frontend-routes-fixtures-and-gateway-configuration-cf-019) for fixture controls and gateway configuration.

The four JPEGs in `src/assets/` were extracted from the existing approved customer HTML design reference. They are illustrative assets, not approved live products. Product fixtures live only in `features/catalog/fixtures/catalogPreview.ts`. Development shows labelled sample cards and an expandable, development-only feedback preview. The production build shows the unavailable Catalog placeholder instead of sample product cards and feedback controls. Category names/images and hero artwork remain static visual content; no search, category filtering, product detail, price lookup, inventory, authentication, cart or checkout is implemented. Disabled controls and visible text identify unavailable functionality. The storefront makes no live business requests and uses no external fonts or images.

Vitest runs colocated `*.test.tsx` files once with one worker to limit memory use. React Testing Library and user-event exercise the rendered UI in jsdom. The shared setup registers jest-dom assertions and cleans up the DOM after each test. The Catalog tests exercise both development and production behavior.

Review at 390, 768 and 1440 CSS pixels. Check the skip link with Tab/Enter, navigate Home and Catalog preview with the keyboard, inspect disabled search, open the development feedback examples, and verify no document-wide horizontal overflow. Check the production preview separately: it should show the Catalog unavailable state without sample product cards or feedback controls. Loading animation respects reduced-motion preferences. These browser checks cover layout and focus behavior that jsdom cannot fully verify.
