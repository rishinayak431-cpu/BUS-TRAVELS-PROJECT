# Deploying Online Bus Ticket Booking on Vercel

## Live Deployed URLs
- **Frontend (Vercel):** `https://bus-travels-project.vercel.app`
- **Backend (Render):** `https://bus-travels-project.onrender.com`
- **Backend Health Check:** `https://bus-travels-project.onrender.com/api/health`
- **Backend Swagger Docs:** `https://bus-travels-project.onrender.com/docs`

These two URLs are already linked in the codebase:
- `src/api/client.js` uses `https://bus-travels-project.onrender.com/api` in production builds (and local `/api` proxy during `npm run dev`).
- `vercel.json` rewrites `/api/*` requests to `https://bus-travels-project.onrender.com/api/*`.
- `backend/main.py` allows `https://bus-travels-project.vercel.app` in default `CORS_ORIGINS`.

> **Also check Render Dashboard → Environment Variables:** if you manually set `CORS_ORIGINS` on Render, make sure it includes `https://bus-travels-project.vercel.app` (no trailing slash).

This project has:
- **Frontend:** React + Vite + Tailwind CSS (`src/`, builds to `dist/`)
- **Backend:** FastAPI + SQLite (`backend/`)
- **Serverless Entry Point:** `api/index.py` + `vercel.json` + root `requirements.txt`

> **Important SQLite note before you choose an option:**
> Vercel serverless functions have a **read-only filesystem except `/tmp`**, and `/tmp` is **ephemeral** (it resets on cold starts, redeploys, or when Vercel spins up a new instance).
> - Use **Option A (All-in-One on Vercel)** for a quick portfolio/college demo.
> - Use **Option B (Vercel Frontend + Render Backend)** if you want **real, permanent SQLite data** that never resets.

---

## Step 0: Push Your Latest Code to GitHub

Make sure your GitHub repository (`https://github.com/rishinayak431-cpu/BUS-TRAVELS-PROJECT`) has the latest deployment files (`vercel.json`, `api/index.py`, `requirements.txt`, `DEPLOY.md`):

```powershell
cd "C:\project nayak\bus-ticket-booking-setup"
& "C:\Program Files\Git\cmd\git.exe" add .
& "C:\Program Files\Git\cmd\git.exe" commit -m "Add Vercel deployment config and DEPLOY.md"
& "C:\Program Files\Git\cmd\git.exe" push -u origin main
```

---

## Option A: All-in-One Deployment on Vercel (Fastest — Demo / Portfolio)

Both the React frontend and FastAPI backend are already wired to run together on Vercel via:
- `vercel.json` — builds Vite (`dist/`), routes `/api/*` to `api/index.py`, and serves `index.html` for all React Router paths (`/bus`, `/login`, `/admin`, `/tickets`, etc.)
- `api/index.py` — exposes the FastAPI `app` and initializes the seeded SQLite database at `/tmp/bus_booking.db`
- root `requirements.txt` — tells Vercel to install `fastapi` and `uvicorn`

### Steps
1. Go to [https://vercel.com](https://vercel.com) and sign in with your **GitHub** account.
2. Click **Add New… → Project**.
3. Import **`rishinayak431-cpu/BUS-TRAVELS-PROJECT`**.
4. Confirm the build settings (Vercel reads `vercel.json` automatically):
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./` (leave default)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. *(Optional)* Under **Environment Variables**, you do **not** need to set `VITE_API_BASE_URL` for Option A — the frontend defaults to `/api`, which `vercel.json` routes to FastAPI automatically.
6. Click **Deploy** and wait ~1–2 minutes.
7. Test your live URL:
   - Frontend: `https://<your-project>.vercel.app`
   - API health check: `https://<your-project>.vercel.app/api/health`
   - Swagger API Docs: `https://<your-project>.vercel.app/docs` *(if routed to FastAPI)* or call `/api/buses` directly
   - Admin Login: `https://<your-project>.vercel.app/admin/login` (`admin@busticket.com` / `Admin@123`)
   - User Login: `https://<your-project>.vercel.app/login` (`demo@busticket.com` / `User@123`)

> **Limitation of Option A:** Bookings, new users, buses, and contact messages written to `/tmp/bus_booking.db` work while the serverless instance stays warm, but will **reset back to the seeded demo data** after cold starts or redeployments.

---

## Option B: Vercel (Frontend) + Render (Backend with Persistent SQLite) — Recommended for Real Data

Keep the fast React frontend on **Vercel** and host FastAPI + SQLite on **Render** (or Railway) so your database persists across restarts.

### Part 1 — Deploy FastAPI Backend on Render
1. Go to [https://render.com](https://render.com) and sign in with GitHub.
2. Click **New + → Web Service** and select `BUS-TRAVELS-PROJECT`.
3. Configure the service:
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Add **Environment Variables** on Render:
   - `CORS_ORIGINS`: `https://<your-vercel-app>.vercel.app,http://localhost:3000`
   - `DATABASE_PATH`: `/var/data/bus_booking.db` *(if using a Render Persistent Disk mounted at `/var/data`)* — otherwise omit to use `backend/bus_booking.db`.
5. Click **Create Web Service** and copy your backend URL, e.g.:
   `https://bus-travels-api.onrender.com`
6. Verify it works by opening:
   `https://bus-travels-api.onrender.com/api/health`

### Part 2 — Deploy React Frontend on Vercel
1. Go to [https://vercel.com](https://vercel.com) → **Add New… → Project** → import `BUS-TRAVELS-PROJECT`.
2. Add this **Environment Variable** in Vercel:
   - **Name:** `VITE_API_BASE_URL`
   - **Value:** `https://bus-travels-api.onrender.com/api` *(replace with your real Render URL + `/api`)*
3. Because `VITE_API_BASE_URL` calls Render directly, you can keep `vercel.json` as-is (the SPA fallback handles all React Router routes like `/bus/1`, `/admin`, `/login`).
4. Click **Deploy**.
5. Once Vercel gives you your live URL (e.g., `https://bus-travels-project.vercel.app`), make sure that exact URL is included in **`CORS_ORIGINS`** on Render!

---

## Option C: Deploy from Terminal Using Vercel CLI

```powershell
cd "C:\project nayak\bus-ticket-booking-setup"
npm.cmd install -g vercel
vercel login
vercel          # preview deploy
vercel --prod   # production deploy
```

---

## Environment Variables Reference

| Variable | Where | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Vercel (Frontend) | `/api` | Backend API base URL (set to `https://<backend>/api` for Option B) |
| `CORS_ORIGINS` | Backend (Render / Railway) | `http://localhost:3000,...` | Comma-separated allowed frontend origins |
| `DATABASE_PATH` | Backend | `backend/bus_booking.db` (or `/tmp/bus_booking.db` on Vercel) | Custom path to SQLite database file |

---

## Default Login Accounts (Seeded on First Startup)

| Role | Route | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | `/admin/login` | `admin@busticket.com` | `Admin@123` |
| **Demo User** | `/login` | `demo@busticket.com` | `User@123` |

> **Security Tip:** Before sharing a production deployment publicly, change the default admin password or replace the seeded accounts in `backend/database.py`.

---

## Troubleshooting

- **Refreshing `/bus/1` or `/admin` shows 404 on Vercel:**
  Make sure `vercel.json` is in the repo root (already included!) so all non-API routes rewrite to `/index.html`.
- **CORS error when calling Render from Vercel:**
  Check that your exact Vercel domain (with `https://` and no trailing slash) is listed in Render's `CORS_ORIGINS` environment variable, then redeploy Render.
- **Database resets on Option A (Vercel serverless):**
  Expected because Vercel `/tmp` is ephemeral. Switch to **Option B** with a persistent disk (or migrate SQLite to a hosted Postgres database like Supabase/Neon) for permanent storage.
- **API calls return `500` on Vercel:**
  Check Vercel Dashboard → **Project → Logs** to see the Python traceback. Confirm root `requirements.txt` and `api/index.py` are committed and pushed to GitHub.
- **Option B: `/api/*` still hits `api/index.py`:**
  Only happens if `VITE_API_BASE_URL` is NOT set or you didn't redeploy Vercel after adding the env var (Vite bakes `VITE_*` variables in at **build time** — always trigger a **Redeploy** in Vercel after changing `VITE_API_BASE_URL`).
