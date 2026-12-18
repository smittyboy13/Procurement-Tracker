# Procurement Tracker

A Next.js 15 (App Router, React 19, TypeScript) app for tracking project materials and labor:

- **Projects** with a materials budget and a labor budget.
- **Purchase orders** with lines, tax and shipping, optional PDF import (`pdf-parse`, plus OpenAI when `OPENAI_API_KEY` is set), partial receipts with undo.
- **Card purchases** that count against the materials budget.
- **Labor** entries (hours x hourly rate, with a live total preview) against the labor budget.

## Running

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### Stale dev server cache

If the dev server shows odd errors after switching branches or changing config (missing chunks, stale CSS, `Cannot find module './NNN.js'`), clear the build cache and restart:

```bash
npm run dev:clean
```

`dev:clean` runs `rm -rf .next && next dev`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run dev:clean` | Delete `.next`, then start the dev server |
| `npm run build` | Production build, then apply SQL migrations when `DATABASE_URL` is set |
| `npm start` | Start the production server |

## Storage

| `DATABASE_URL` | Backend |
| --- | --- |
| unset | JSON file store at `data/store.json` (created on first write; override with `STORE_PATH`) |
| set | PostgreSQL via `pg`; `migrations/*.sql` are applied in order at build time (`scripts/migrate.mjs`) and again lazily on first query |

`cursor-app.json` declares `{ "database": "postgres" }` so a published app gets its own Postgres database.

## Environment

- `DATABASE_URL` - optional, selects PostgreSQL.
- `OPENAI_API_KEY` - optional, used to parse attached PO PDFs. Without it a simple text matcher fills what it can.
- `OPENAI_MODEL` - optional, defaults to `gpt-4o-mini`.
- `STORE_PATH` - optional, alternate path for the JSON file store.
- `SHARE_ACCESS_PASSWORD` - optional, enables **shared-password access** when the app is **not** hosted on Grok Build (`CURSOR_APP_ID` unset). See [docs/SHARING-OUTSIDERS.md](docs/SHARING-OUTSIDERS.md).

## API

| Route | Methods |
| --- | --- |
| `/api/projects` | `GET` (summaries), `POST` |
| `/api/projects/[id]` | `GET` (summary), `PATCH` (name, budget, laborBudget), `DELETE` |
| `/api/projects/[id]/purchase-orders` | `GET`, `POST` |
| `/api/projects/[id]/purchase-orders/[poId]` | `GET`, `DELETE` |
| `/api/projects/[id]/receipts` | `POST` |
| `/api/projects/[id]/receipts/[receiptId]` | `DELETE` (undo receipt) |
| `/api/projects/[id]/card-purchases` | `GET`, `POST` |
| `/api/projects/[id]/card-purchases/[cardId]` | `DELETE` |
| `/api/projects/[id]/labor` | `GET`, `POST` |
| `/api/projects/[id]/labor/[entryId]` | `DELETE` |
| `/api/parse-po` | `POST` multipart `file` (PDF) |
