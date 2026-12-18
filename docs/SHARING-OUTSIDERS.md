# Sharing with people outside Grok Build / Cursor

The copy hosted on Grok Build is **private**. Visitors must sign in to Grok Build, and your team settings do **not** offer a fully public app on that host. You cannot give a no-account link on that same URL without a team policy change.

## Shared-password hosting (for clients, vendors, etc.)

This repo supports a **second deployment** (Railway, Render, Fly.io, Vercel, your server) that does **not** use Grok Build’s login. Outsiders open your URL and enter one shared password.

### How it works

- Set environment variable **`SHARE_ACCESS_PASSWORD`** to a strong passphrase you send to trusted outsiders.
- Do **not** set `CURSOR_APP_ID` on that host (only Grok Build sets that). Share mode turns on automatically when the password is set and the app is not Cursor-hosted.
- Set **`DATABASE_URL`** to the same PostgreSQL database if you want one copy of the data, or a new database for a read-only clone.

### Deploy checklist

1. Deploy this repository (build: `npm run build`, start: `npm start`).
2. Configure:
   - `DATABASE_URL` — Postgres connection string; migrations run at build.
   - `SHARE_ACCESS_PASSWORD` — shared gate password (server-only; never commit).
   - Optional: App Secrets for PO PDF parsing (AI), when configured on that host.
3. Open the deployment URL → `/share` → enter the password.
4. Send outsiders **the deployment URL** and the password (use a separate channel for the password).

### Security notes

- Everyone with the password has full access to that deployment (same as a team member using the app).
- Rotate `SHARE_ACCESS_PASSWORD` and redeploy to revoke access; clear browsers’ cookies or wait for session expiry.
- Your Grok Build private URL is unchanged; this is an additional host, not a change to Grok visibility.