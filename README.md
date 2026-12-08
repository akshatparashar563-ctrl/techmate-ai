# Tech Mate

Tech Mate is a React/Vite + Node.js/Express/MongoDB **Teacher Lecture Monitoring System** built for Oriental College of Technology, Bhopal. It monitors scheduled teacher lectures, classroom-specific QR check-ins, late-teacher detection, real-time alerts, lecture history, and punctuality analytics.

## Technology

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, Recharts
- **Backend:** Node.js, Express, MongoDB Atlas, Mongoose, Socket.IO
- **Authentication:** JWT (HttpOnly session cookie + Bearer fallback for cross-origin deployments) and `bcryptjs` password hashing
- **Security & Validation:** Helmet, CORS allowlist, express-rate-limit, Zod, role middleware
- **QR & Camera:** `qrcode.react` generation, `@zxing/browser` live camera scanning, Web Audio API beep alerts, browser `Notification` API

## Run locally

Install frontend dependencies and create the frontend environment file from the project root:

```powershell
npm install
Copy-Item .env.example .env.local
```

For local development, leave `VITE_API_BASE_URL` empty so requests use the Vite proxy targeting `http://127.0.0.1:3002`.

Install and configure the backend in `backend/`:

```powershell
Set-Location backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` with your MongoDB Atlas URI (`MONGODB_URI`), a random `JWT_SECRET` (at least 32 characters), and `FRONTEND_ORIGINS`. Never commit `.env` or expose secrets in `VITE_*` variables.

Start the backend (`backend/`):

```powershell
npm run dev
```

Start the frontend (project root):

```powershell
npm run dev
```

## Separate Production Deployment (Recommended)

Because Vercel serverless functions do not maintain persistent Socket.IO connections or background `setTimeout` lecture-delay monitors, deploy the frontend and backend separately for full real-time monitoring:

1. **Backend (Render, Railway, Fly.io, or VPS)** — root directory `backend/`, start command `npm start`:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<random-32+-char-secret>`
   - `FRONTEND_ORIGINS=https://<your-vercel-domain>`
   - `COOKIE_SAME_SITE=none`
   - `GRACE_PERIOD_MINUTES=10`
   - `QR_TOKEN_TTL_SECONDS=90`
   - `CAMPUS_TIME_ZONE=Asia/Kolkata`
2. **Frontend (Vercel)** — keep the root `vercel.json` and set:
   - `VITE_API_BASE_URL=https://<your-backend-domain>`

Verify backend readiness at `GET /api/health` or `GET /api/v1/health`.

## Checks & Tests

```powershell
# Backend tests (in-memory model stubs + Supertest)
npm --prefix backend test

# Frontend lint & production build
npm run lint
npm run build
```
