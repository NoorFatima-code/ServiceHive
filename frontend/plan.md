# Mistri Connect Frontend Plan

## Scope

Integrate the ServiceHive React/Vite frontend with the existing Node.js/Express API and MongoDB collections while preserving the current marketplace and dashboard design. Marketplace and account data should come from the API; static copy and decorative imagery may remain local.

## Implementation approach

- Use Vite with React and JavaScript.
- Use React Router for public, customer, worker, and admin routes.
- Use Tailwind CSS for utility styling and a small custom CSS layer for the brand system, charts, responsive polish, and reusable surface treatments.
- Use Lucide React for all interface icons.
- Keep API access in `src/services/`; do not use `src/data/mockData.js` for live marketplace or account data.
- Use reusable primitives for buttons, cards, badges, avatars, tables, form fields, empty states, and dashboard shells.
- Use local UI state for search, filters, form validation, and transient interaction states; persist account changes through the API.
- Serve `public/manus-routes.json` so every application route is discoverable by the managed preview and future deployment.

## Project structure

- `src/components/`: reusable marketplace UI, navigation, dashboards, cards, and primitives.
- `src/pages/`: public marketing/discovery pages and role-specific dashboard screens.
- `src/data/`: legacy sample data, not a source for live marketplace or account screens.
- `src/services/`: backend-ready API modules for auth, workers, bookings, reviews, and admin.
- `src/styles.css`: brand tokens, responsive layout rules, and visual effects.
- `public/images/`: selected home-service imagery used by cards and hero sections.

## Design direction

### Style options

1. **Editorial service concierge** — a premium local marketplace with warm ivory surfaces, navy ink, and orange wayfinding. Probability: 0.05.
2. **Utility-first civic grid** — a highly structured blue dashboard with dense data blocks and bold municipal signage. Probability: 0.04.
3. **Soft neighborhood studio** — a pastel, rounded booking experience with illustrated service scenes. Probability: 0.03.

**Chosen style: Editorial service concierge.**

- **Design movement:** contemporary editorial commerce, borrowing the hierarchy and confidence of premium booking platforms without becoming sterile.
- **Core principles:** trust before conversion; compact information density; strong spatial rhythm; warm human details inside an operational system.
- **Color philosophy:** deep navy communicates competence and verification, ivory keeps the marketplace approachable, and a single tangerine orange makes actions and live status feel unmistakable.
- **Layout paradigm:** asymmetric split compositions, narrow content rails, and offset card clusters rather than a repetitive centered grid. Dashboards use a persistent left rail with strong section headers.
- **Signature elements:** orange location pin and service marker, navy cards with a soft orange glow, and thin route-line dividers that suggest proximity and movement.
- **Interaction philosophy:** every important action has a visible next step; filters update immediately; status is shown with plain language and backed by persistent API operations where supported.
- **Animation:** short 160–220ms ease-out transitions for hover, filter changes, and modals; subtle hero drift and chart reveal only where it improves orientation; no distracting infinite motion.
- **Typography system:** use Plus Jakarta Sans for UI clarity and Fraunces for a few editorial display moments. Headlines are compact and confident; supporting text is muted slate; labels are uppercase with generous tracking.
- **Brand essence:** the trusted way for Pakistani households to find and book skilled local professionals. Personality: dependable, neighborly, capable.
- **Brand voice:** direct, warm, and practical. Example lines: “Good help, close to home.” and “Book the right person before the small problem becomes a big one.”
- **Wordmark & logo:** a compact `MC` monogram inside a rounded navy tile paired with a custom orange location notch, used as a recognizable app mark beside the wordmark.
- **Signature brand color:** `Mistri orange` `#F47B45`, reserved for booking actions, active markers, and trust-positive moments.

## Product surfaces

### Public

Home, categories, services, packages, approved worker search, worker profile, password authentication, and booking requests are backed by the existing API. OTP verification and payment checkout are not provided by the backend.

### Customer dashboard

Overview, worker discovery, bookings, booking detail, payment records, reviews, complaints, notifications, subscriptions, and profile settings use account-scoped API data.

### Worker dashboard

Overview, profile, services, booking requests/history, reviews, payment records, and notifications use the authenticated worker profile and API records.

### Admin dashboard

Analytics overview, customer status, worker approvals, categories, packages, subscriptions, bookings, and complaint resolution use role-protected admin endpoints.

## Backend integration boundary

`src/services/api.js` uses `VITE_API_BASE_URL` (default `http://localhost:5000/api`) and attaches the JWT. The Express API authorizes account-specific operations and excludes password hashes and encrypted CNIC data from public profile responses. Worker applications require a server-side `CNIC_ENCRYPTION_KEY`; payment records are readable, but no payment-provider flow exists. New write flows must be validated on a staging database before production release.

## Delivery workflow

1. Reuse the existing Vite/Tailwind foundation and brand tokens.
2. Keep feature API modules aligned with the backend collection fields.
3. Use loading, empty, and error states in public and dashboard data flows.
4. Preserve role-based route guards and API authorization.
5. Run the frontend build and API smoke tests; perform write-flow testing against staging.
