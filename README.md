# Fancy Enterprise

Fancy Enterprise is a full-stack e-commerce demo: React, Redux Toolkit, Express, MongoDB, and JWT auth.

The previous public demo at `https://d1byhkw9eqezvg.cloudfront.net/` no longer connects. The current hosted frontend is `https://fancy-enterprise.vercel.app`. It still needs a working API and database before a founder demo.

## What works in the app

- Product catalog, search, collections, and product details
- Guest and logged-in carts
- Register, login, and JWT-protected profile routes
- Checkout records payment method and status in the app

## Payments

Payment provider integrations are not implemented server-side. The backend records payment method and status, but Stripe and PayPal provider webhooks are not implemented. Live card charging needs provider SDKs and webhook handling before real payments.

If `VITE_PAYPAL_CLIENT_ID` is set, checkout can show the PayPal button. That client flow still does not add server webhook verification.

## Local setup

1. Start MongoDB locally, or set `MONGODB_URI` to a reachable MongoDB database.

2. Backend

```bash
cd backend
cp .env.example .env
# set MONGODB_URI and JWT_SECRET
npm install
npm run seed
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

These are local seed accounts, not production secrets.

## Environment variables

Use the placeholder files only. Do not commit real `.env` files.

- Root: `.env.example`
- Backend: `backend/.env.example`
- Frontend: `frontend/.env.example`

Required backend values:

- `MONGODB_URI`
- `JWT_SECRET`
- `PORT`
- `FRONTEND_URL` in production, for CORS
- `NODE_ENV`

Optional:

- `SEED_ON_START=true` seeds sample products and demo users when the catalog is empty
- `FRONTEND_URLS` comma-separated extra CORS origins
- Cloudinary, email, and Google keys

Required frontend value:

- `VITE_BACKEND_URL` API origin with no trailing slash

Optional frontend values:

- `VITE_GOOGLE_CLIENT_ID`
- `VITE_PAYPAL_CLIENT_ID`

## Deploy on free hosts

This repo already has a Vercel frontend and a Render API. Do not create paid services for the demo.

### 1. Database

Create a free MongoDB Atlas cluster, allow Render IPs (or `0.0.0.0/0` for a demo), and copy the connection string.

The current Render API fails because `cluster0.i9ke73s.mongodb.net` no longer has a MongoDB SRV record. Update `MONGODB_URI` on Render after the new cluster exists.

### 2. Backend on Render

Existing service: `fancy-enterprise-api`

- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/health`

Environment variables:

- `MONGODB_URI` = Atlas connection string
- `JWT_SECRET` = long random string
- `NODE_ENV` = `production`
- `FRONTEND_URL` = `https://fancy-enterprise.vercel.app`
- `SEED_ON_START` = `true` for the first boot of an empty database
- `PORT` is provided by Render

After the first successful seed, set `SEED_ON_START` back to `false` if you do not want empty-catalog seeding on later boots. The seed helper does not wipe a catalog that already has products.

### 3. Frontend on Vercel

Existing project: `fancy-enterprise`

- Root directory: `frontend`
- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

Environment variables:

- `VITE_BACKEND_URL` = `https://fancy-enterprise-api.onrender.com`
- Optional: `VITE_GOOGLE_CLIENT_ID`, `VITE_PAYPAL_CLIENT_ID`

`frontend/vercel.json` rewrites client routes to `index.html`. Without that rewrite, `/login` and collection URLs return 404.

Redeploy the frontend after changing `VITE_BACKEND_URL`, because Vite bakes that value in at build time.

### 4. After both deploys

1. Open `https://fancy-enterprise-api.onrender.com/health` and confirm `"success": true`.
2. Open `https://fancy-enterprise.vercel.app`.
3. Browse a collection, open a product, add to cart, register or log in with the seed customer.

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
- Google Sign-In needs matching Google client IDs on the frontend and backend.
- Image upload to Cloudinary needs Cloudinary keys. Catalog seed images use public URLs.
- Production still needs secret management, monitoring, and tighter security headers before a public store launch.
