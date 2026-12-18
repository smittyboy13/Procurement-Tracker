# Live public-style webpage (from GitHub)

GitHub stores the code only. To get a **live URL anyone can open** (with a shared password, no Grok/Cursor account), deploy from this repo to **Vercel** or **Railway** and set the env vars below.

## Vercel + Postgres (recommended)

### 1. Database (Neon or Vercel Postgres)

**Neon (free):**

1. [neon.tech](https://neon.tech) → New project.
2. Copy the **Pooled** connection string (`postgresql://…?sslmode=require`). Serverless needs the pooler, not the direct host.

**Or Vercel Postgres:**

1. In the Vercel project → **Storage** → Create **Postgres**.
2. Vercel injects `POSTGRES_URL` (or similar). Add a project env var **`DATABASE_URL`** set to that same URL so this app’s build and runtime see it.

### 2. Import the GitHub repo

1. [vercel.com/new](https://vercel.com/new) → **Import Git Repository** → `smittyboy13/Procurement-Tracker`.
2. Framework preset: **Next.js** (auto). Build command: **`npm run build`** (default). Install: **`npm install`**.
3. **Environment variables** — add for **Production** (and Preview if you want):
   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | Postgres URL from step 1 |
   | `SHARE_ACCESS_PASSWORD` | Strong passphrase for outsiders (you choose; not stored in GitHub) |
4. **Deploy**.

Build runs SQL migrations from `migrations/` when `DATABASE_URL` is set.

### 3. Test and share

1. Open `https://<your-project>.vercel.app/share` and enter `SHARE_ACCESS_PASSWORD`.
2. Create a test project; confirm PO/card flows work.
3. Give outsiders **`/share`** on that Vercel URL and the password (send the password separately).

Do **not** send the Grok Build URL if they lack Sphere Studios Grok access.

They use **/share** once per browser; then they see the full tracker.

### One-click import link

[Deploy on Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fsmittyboy13%2FProcurement-Tracker&env=DATABASE_URL,SHARE_ACCESS_PASSWORD&envDescription=DATABASE_URL%20(Postgres)%20and%20SHARE_ACCESS_PASSWORD%20(shared%20gate%20for%20outsiders)&project-name=procurement-tracker-public)

After deploy, add the same env vars in the Vercel dashboard if the form did not persist them.

## What this is not

- **Not** the Grok Build URL (`*.apps.grok.bot`): that stays org sign-in for Sphere Studios.
- **Not** GitHub Pages: this app needs a server and database.
- **Not** passwordless public by default: anyone with the URL and password has full edit access. For passwordless internet access you would need extra hardening (not included).

## Same data as Grok Build?

Only if you point `DATABASE_URL` at a copy of production data (export/import). The Grok-hosted database is separate; most teams use a fresh Neon DB for the external site or one-way sync.