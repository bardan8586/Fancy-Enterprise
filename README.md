# Fancy Enterprise

Fancy Enterprise is a full-stack e-commerce demo: React, Redux Toolkit, Express, MongoDB, and JWT auth.

The previous public demo at `https://d1byhkw9eqezvg.cloudfront.net/` no longer connects. The current hosted frontend is `https://fancy-enterprise.vercel.app`. Production `/login` still 404s until this branch is merged, because Vercel needs the SPA rewrite. The Render API currently crashes because MongoDB Atlas host `cluster0.i9ke73s.mongodb.net` has no SRV record.

This branch can start without that Atlas cluster. If the configured MongoDB host is unreachable, the API starts a seeded in-memory demo database with the catalog and demo accounts.

## What works in the app

- Product catalog, search, collections, and product details
- Guest and logged-in carts
- Register, login, and JWT-protected profile routes
- Checkout records payment method and status in the app

## Payments

Payment provider integrations are not implemented server-side. The backend records payment method and status, but Stripe and PayPal provider webhooks are not implemented. Live card charging needs provider SDKs and webhook handling before real payments.

If `VITE_PAYPAL_CLIENT_ID` is set, checkout can show the PayPal button. That client flow still does not add server webhook verification.

## Local setup

1. Start MongoDB locally, or leave `MONGODB_URI` pointing at an unreachable host and let the demo fallback start.

2. Backend

```bash
cd backend
cp .env.example .env
# set JWT_SECRET. MONGODB_URI is optional when DEMO_DB_FALLBACK is not false
npm install
npm start
```

The API listens on `http://localhost:3000`. Health check: `http://localhost:3000/health`.

3. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

### Demo accounts created by the seeder

- Customer: `demo@example.com` / `Demo1234`
- Admin: `admin@example.com` / `123456`

These are demo seed accounts, not production secrets.

## Environment variables

Use the placeholder files only. Do not commit real `.env` files.

- Root: `.env.example`
- Backend: `backend/.env.example`
- Frontend: `frontend/.env.example`

Backend values:

- `JWT_SECRET` required unless the demo memory database is active
- `MONGODB_URI` optional when demo fallback is enabled
- `PORT`
- `FRONTEND_URL` in production, for CORS
- `NODE_ENV`
- `SEED_ON_START=true` seeds sample products and demo users when the catalog is empty
- `DEMO_DB_FALLBACK=true` starts a seeded in-memory MongoDB if the configured host is unreachable. Set `false` to disable fallback.
- Optional: `FRONTEND_URLS`, Cloudinary, email, and Google keys

Required frontend value:

- `VITE_BACKEND_URL` API origin with no trailing slash

Optional frontend values:

- `VITE_GOOGLE_CLIENT_ID`
- `VITE_PAYPAL_CLIENT_ID`

## Deploy on free hosts

This repo already has a Vercel frontend and a Render API. Do not create paid services for the demo.

The in-memory demo database is ephemeral. Render restarts and free-tier sleep wipe carts, orders, and newly registered users. The catalog and demo accounts are reseeded on boot. That is enough for a founder walkthrough. It is not a persistent store.

### 1. Backend on Render

Existing service: `fancy-enterprise-api`

- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/health`

Environment variables already expected on the existing service:

- `JWT_SECRET`
- `NODE_ENV=production`
- `FRONTEND_URL=https://fancy-enterprise.vercel.app`
- `PORT` is provided by Render

`MONGODB_URI` can stay as the old Atlas string. After this branch is deployed, a failed Atlas connection falls back to the seeded demo database. No new database account is required.

Optional:

- `SEED_ON_START=true`
- `DEMO_DB_FALLBACK=true` (default when unset)

### 2. Frontend on Vercel

Existing project: `fancy-enterprise`

- Root directory: `frontend`
- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

Environment variables:

- `VITE_BACKEND_URL=https://fancy-enterprise-api.onrender.com`
- Optional: `VITE_GOOGLE_CLIENT_ID`, `VITE_PAYPAL_CLIENT_ID`

`frontend/vercel.json` rewrites client routes to `index.html`. Without that rewrite, `/login` and collection URLs return 404.

### 3. What still has to happen before the public URL works

1. Merge this pull request. Render and Vercel auto-deploy from `main`.
2. Wait for the Render API deploy to finish and open `https://fancy-enterprise-api.onrender.com/health`. Confirm `"success": true`.
3. Wait for the Vercel frontend deploy, then open `https://fancy-enterprise.vercel.app/login`.

No new Atlas cluster is required for the demo fallback. A host setting change is not required if the current Render env vars stay in place.

Render free services sleep after idle time. The first API request after sleep can take up to a minute.

## Tests

```bash
cd backend
npm test
```

```bash
cd frontend
npm test -- --run
```

## Limitations

- Payments are recorded in the app. Stripe and PayPal provider webhooks are not implemented.
- The demo memory database is not persistent across Render restarts.
- Google Sign-In needs matching Google client IDs on the frontend and backend.
- Image upload to Cloudinary needs Cloudinary keys. Catalog seed images use public URLs.
- Production still needs secret management, monitoring, and tighter security headers before a public store launch.
