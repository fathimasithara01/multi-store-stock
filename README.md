# Multi-Store Stock Movement

A small full-stack app (MongoDB, Express, React, Node) for tracking product
stock across multiple stores, with admin-only stock adjustments and
transfers. 

## Prerequisites

- Node.js 18+
- Docker 

## 1. Start MongoDB

```bash
docker compose up -d
```

## 2. Backend

```bash
cd backend
cp .env.example .env 
npm install
npm run dev            
```

Environment variables (`backend/.env.example`):

| Variable         | Description                              |
|------------------|-------------------------------------------|
| `PORT`           | API port (default 5000)                   |
| `MONGO_URI`      | Mongo connection string, must target a replica set |
| `JWT_SECRET`     | Secret used to sign JWTs                  |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`)                |

## 3. Frontend

```bash
cd frontend
cp .env.example .env 
npm install
npm run dev             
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
