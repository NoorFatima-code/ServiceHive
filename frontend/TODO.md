# ServiceHive integration status

The React/Vite frontend uses the Express API at `http://localhost:5000/api` by default. Configure `VITE_API_BASE_URL` when deploying elsewhere.

## Connected

- Password registration/login, profile refresh/update, local JWT logout, and role-protected customer, worker, and admin workspaces.
- Live categories, services, approved workers, worker profiles, ratings, reviews, and packages.
- Nearby professional search uses saved worker GeoJSON points and the MongoDB `2dsphere` index; customers can use browser location or enter latitude/longitude and select a radius.
- Customer booking creation/history/cancellation, review submission, complaints, booking-triggered notifications, subscriptions, and payment-record reads including worker-confirmed cash receipts.
- Worker profile/service management, booking requests and status updates with notifications, booking history, reviews, notifications, payment-record reads, and cash-receipt recording.
- Admin overview, user status, worker approvals, categories, packages, subscriptions, bookings, and complaint resolution.
- Backend authorization scopes private reads and writes by JWT identity and role; public worker/service responses omit identity/contact secrets.

## Backend/configuration constraints

- Worker applications require a server-side `CNIC_ENCRYPTION_KEY`. A random local development key is now configured in the git-ignored `backend/.env`; restart the backend to load it. Configure a separate persistent secret for staging/production and preserve it to decrypt previously stored CNIC data.
- Workers must set their work location in their profile for nearby search; exact coordinates are excluded from public worker results. Customer location is used only for the nearby query.
- Cash payments can be recorded by the worker after they physically receive cash; this only records the offline payment and does not charge the customer. Online payment-provider/checkout is not configured.
- No staging MongoDB URI is configured, so successful write flows have not been tested against a database.
- No payment provider has been selected or configured. Checkout and subscription activation remain unavailable until one is chosen and its credentials are configured securely.
- OTP verification is not implemented by the existing backend, so login/register use its supported email/password flow instead of a simulated OTP screen.
- Subscription creation is recorded as pending payment; it cannot become active until a payment flow is integrated.

## Validation performed

- `npm run build` in `frontend`.
- `node --check backend/routes/api.js`.
- Live API smoke checks against MongoDB-backed categories, services, workers, packages, bookings, reviews, notifications, subscriptions, complaints, payments, and admin reads.
- Verified missing-token responses, role denials, input validation, and omission of password/CNIC fields from public profile responses.
- Browser smoke checks for public marketplace data, worker profile, packages, login error handling, and protected dashboard redirects.

Successful write flows should additionally be exercised against a staging/test database before production release; the live Atlas collections were not modified for test data. After restarting the local backend, verify `/api/workers/application/status` reports the encryption feature as available.
