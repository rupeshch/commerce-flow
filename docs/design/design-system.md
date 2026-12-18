# CommerceFlow – design direction (CF-012)

Proposed visual direction for review, not a frozen brand contract. Shared identity, distinct task-oriented interfaces. Storefront: warm editorial retail, product imagery and clear INR prices. Admin: compact MUI-oriented workspace, restrained surfaces and scan-friendly tables. Original brand mark uses a simple geometric C/flow symbol.

| Token | Customer | Admin |
|---|---|---|
| Primary/action | #17664F evergreen | #2457B7 blue |
| Text | #172924 | #18243A |
| Muted text | #52645D | #58677D |
| Page | #FAF9F5 | #F4F6FA |
| Surface | #FFFFFF | #FFFFFF |
| Border | #DBE2DB | #D9E0EA |
| Focus | #1266CC | #1266CC |
| Success | #17664F | #14643B |
| Error | #B42318 | #B42318 |
| Warning text | #83510C | #83510C |

- Typography: system stack (Segoe UI, Arial, sans-serif); customer hero may use Georgia for character; 16px body, 14px supporting text; admin data/UI typically 14px.
- Spacing: 4/8/12/16/24/32/48px. Radius: 8px common, 12px cards, 24px hero. Controls generally at least 44px touch height.
- Storefront: CSS variables and future CSS Modules. Responsive grid 1–4 columns, filter drawer/stacking, flexible detail columns, image aspect ratios stable.
- Admin: production React uses MUI ThemeProvider, palette, typography, shape and spacing; use MUI responsive breakpoint and Drawer. This HTML prototype only demonstrates visual direction. Tables may horizontally scroll within their container on small screens.
- Keyboard: visible focus outline, skip link, logical order, real buttons/links/labels. Status includes text; form errors accompany field labels. Avoid color-only meaning and avoid hidden focus.
- Accessibility target: WCAG 2.2 AA for core journeys; manual and automated testing required in implementation. Check 390/768/1440px, zoom, keyboard and screen reader; prototype review is not certification.
- Shared code should contain only feature-independent utilities, not a forced shared React design system for both portals.

Prototype CSS files implement these semantic tokens; actual MUI theme introduced in CF-018. Stock/availability, cart, identity and orders are not represented as functioning capabilities.
