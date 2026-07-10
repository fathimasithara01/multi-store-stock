# Multi-Store Stock Movement

A small full-stack app (MongoDB, Express, React, Node) for tracking product
stock across multiple stores, with admin-only stock adjustments and
transfers. See `DESIGN.md` for the data model and how negative stock /
non-atomic transfers are prevented, and `backend/openapi.yaml` for the
full API spec.

## Prerequisites

- Node.js 18+
- Docker (for the bundled MongoDB replica set) — or your own MongoDB 6+
  instance already configured as a replica set (required for the
  multi-document transactions used by stock transfers)

## 1. Start MongoDB

```bash
docker compose up -d
```

This starts a single-node MongoDB replica set on `localhost:27017` and
initializes it automatically (see the healthcheck in `docker-compose.yml`).
Give it a few seconds on first run before starting the backend.

If you'd rather use your own MongoDB, it must be reachable as a replica
set — a standalone `mongod` will fail on the transaction used for
transfers.

## 2. Backend

```bash
cd backend
cp .env.example .env   # adjust values if needed
npm install
npm run dev             # starts on http://localhost:5000
```

Environment variables (`backend/.env.example`):

| Variable         | Description                              |
|------------------|-------------------------------------------|
| `PORT`           | API port (default 5000)                   |
| `MONGO_URI`      | Mongo connection string, must target a replica set |
| `JWT_SECRET`     | Secret used to sign JWTs                  |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`)                |

### Tests

```bash
cd backend
npm test
```

Tests use `mongodb-memory-server` to spin up a temporary single-node
replica set, so no running MongoDB is required to run them — but the
package does download a MongoDB binary the first time it runs, so an
internet connection is needed for that initial run.

Coverage includes: the never-negative guarantee under 10 concurrent
decrements against 10 units of stock, a correct end-to-end transfer,
rejection of a transfer exceeding available stock, rejection of a
same-store transfer, and SKU uniqueness at the data layer.

## 3. Frontend

```bash
cd frontend
cp .env.example .env   # adjust VITE_API_URL if the backend isn't on :5000
npm install
npm run dev              # starts on http://localhost:5173
```

## Using the app

1. Register a user. Pick `admin` if you want to create products/stores
   and adjust/transfer stock; pick `shopper` for read-only browsing.
2. As an admin: create at least one product and one store, then use the
   "Adjust stock" form to restock it, and "Transfer stock" to move units
   between stores.
3. Use the "Low-stock threshold" field above the stock table to filter
   down to entries at or below a given quantity (calculated server-side
   via `GET /api/stock?threshold=N`).

## Project structure

```
backend/
  src/
    config/       # Mongo connection
    models/       # Mongoose schemas (User, Store, Product, Stock)
    middleware/    # JWT auth, role guard, error handler
    controllers/   # Request/response glue
    services/      # stockService.js - the atomic adjust/transfer logic
    routes/
  tests/           # Jest + mongodb-memory-server
  openapi.yaml
frontend/
  src/
    api/           # fetch wrapper
    context/       # auth context (JWT in memory + localStorage)
    pages/         # Login, Register, Dashboard
docker-compose.yml # single-node Mongo replica set for local dev
DESIGN.md
```

## Assumptions / trade-offs

- Stock is stored as one row per `(product, store)` pair rather than
  derived from a movement ledger, which keeps reads and the low-stock
  filter simple at the cost of needing atomic/transactional writes
  (see `DESIGN.md`).
- The frontend is intentionally minimal — no client-side routing guards
  beyond a basic protected route, no pagination, no design polish —
  since the assessment is scoped around backend correctness.
- `transferStock` returns the destination stock row; the source row can
  be fetched via `GET /api/stock` if needed.
- JWTs are stored in `localStorage` on the client for simplicity; a
  production app would likely use an httpOnly cookie instead.
