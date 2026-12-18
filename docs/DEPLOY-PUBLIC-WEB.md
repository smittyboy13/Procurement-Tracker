# Live public-style webpage (from GitHub)

GitHub stores the code only. To get a **live URL anyone can open** (with a shared password, no Grok/Cursor account), deploy from this repo to **Vercel** or **Railway** and set the env vars below.

## Fastest: Vercel + Neon (free tiers)

1. Create a Postgres database at [Neon](https://neon.tech) (or Supabase). Copy the connection string.
2. Open Vercel **New Project** → Import **smittyboy13/Procurement-Tracker** (or your fork).
3. **Environment variables** (Production):
   - `DATABASE_URL` = your Postgres URL
   - `SHARE_ACCESS_PASSWORD` = a strong passphrase you will give to outsiders
4. Deploy. Vercel runs `npm run build` (migrations run when `DATABASE_URL` is set).
5. Share with outsiders: `https://<your-project>.vercel.app/share` and the password (separate message).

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