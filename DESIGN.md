# Design Notes

## Data model

- **User** — `email` (unique), `passwordHash` (bcrypt), `role` (`admin` | `shopper`).
- **Store** — `name` (unique), `location`.
- **Product** — `name`, `sku` (unique, enforced by a unique index).
- **Stock** — one document per `(product, store)` pair: `{ product, store, quantity }`.
  A compound unique index on `(product, store)` means a store can only ever
  have a single stock row per product, and `quantity` has a schema-level
  `min: 0` as a second line of defense.

Stock levels are derived data, not something computed on the fly from a
movement log — this keeps reads (browsing products, low-stock filtering)
cheap, at the cost of needing to be careful about how `quantity` is
mutated. That trade-off is the crux of the assignment, addressed below.

## Never going negative under concurrent requests

The naive approach — read the current quantity, check it in JS, then
write the new value — has a race: two admins can both read "5 in stock"
before either writes back, and both proceed to subtract, leaving -3.

Instead, every mutation to `quantity` is a single atomic
`findOneAndUpdate` where the **filter itself carries the guard**:

```js
Stock.findOneAndUpdate(
  { product, store, quantity: { $gte: need } },
  { $inc: { quantity: -need } }
)
```

MongoDB evaluates the filter and applies the `$inc` as one atomic
operation on the document. If two requests race for the last units,
they serialize at the storage engine — only the requests whose `$gte`
check still holds at the moment they run will match and succeed; the
rest get back `null` and are turned into a `409 Insufficient stock`
error. There is no window between "check" and "write" for a second
request to sneak in, because there is no separate check — the check
*is* the write's filter. This is covered by a test that fires ten
concurrent `-2` adjustments against ten units of stock and asserts
exactly five succeed and the final quantity is `0`.

## Making transfers atomic

A transfer is a decrement on the source stock row and an increment on
the destination stock row — two separate documents. To guarantee
"both or neither", the pair of writes happens inside a MongoDB
session/transaction (`session.withTransaction`):

1. Decrement the source using the same conditional `findOneAndUpdate`
   described above. If it doesn't match (insufficient stock), throw —
   the transaction is aborted and nothing has been written.
2. Increment the destination (upserting the stock row if the
   destination has never held this product before).
3. If anything throws after step 1 (e.g. a driver error), the whole
   transaction rolls back, so the source decrement is undone too —
   the source is never left short without the destination receiving
   the corresponding units.

This is why the app requires MongoDB to run as a replica set (even a
single-node one, via `docker-compose.yml` / `mongodb-memory-server` in
tests) — multi-document transactions are only available on replica
sets, not on a standalone `mongod`.

## Validation

All validation (non-existent product/store, non-positive quantity,
same-store transfer, insufficient stock) happens server-side in
`stockService.js` before touching the database, with each failure
mapped to a specific HTTP status (`400` for bad input, `404` for
missing references, `409` for conflicts like insufficient stock or a
duplicate SKU). Errors are normalized to a single
`{ error: { message, details } }` shape by a central error-handling
middleware.
