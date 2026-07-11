import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { auth, logout } = useAuth();
  const isAdmin = auth.user.role === 'admin';

  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [stock, setStock] = useState([]);
  const [threshold, setThreshold] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [newProduct, setNewProduct] = useState({ name: '', sku: '' });
  const [newStore, setNewStore] = useState({ name: '', location: '' });
  const [adjustForm, setAdjustForm] = useState({ productId: '', storeId: '', delta: '' });
  const [transferForm, setTransferForm] = useState({
    productId: '',
    fromStoreId: '',
    toStoreId: '',
    quantity: '',
  });

  async function refreshAll() {
    const [p, s, st] = await Promise.all([
      api.listProducts(auth.token),
      api.listStores(auth.token),
      api.listStock(auth.token, threshold !== "" ? { threshold } : {}),
    ]);

    setProducts(p.data); 
    setStores(s);      
    setStock(st);
  }

  useEffect(() => {
    refreshAll().catch((err) => setError(err.message));
  }, [threshold]);

  async function runAction(fn) {
    setError('');
    setMessage('');
    try {
      await fn();
      await refreshAll();
      setMessage('Done.');
    } catch (err) {
      setError(err.message);
    }

    console.log("products:", products);
    console.log("stores:", stores);
    console.log("stock:", stock);
  }

  return (
    <div className="dashboard">
      <header>
        <h1>Multi-Store Stock</h1>
        <div>
          <span>
            {auth.user.email} ({auth.user.role})
          </span>
          <button
            onClick={() => {
              api.logout(auth.token).catch(() => { });
              logout();
            }}
          >
            Log out
          </button>
        </div>
      </header>

      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      {isAdmin && (
        <section className="grid">
          <div className="card">
            <h2>New product</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() => api.createProduct(auth.token, newProduct.name, newProduct.sku));
                setNewProduct({ name: '', sku: '' });
              }}
            >
              <input
                placeholder="Name"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                required
              />
              <input
                placeholder="SKU"
                value={newProduct.sku}
                onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                required
              />
              <button type="submit">Create product</button>
            </form>
          </div>

          <div className="card">
            <h2>New store</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() => api.createStore(auth.token, newStore.name, newStore.location));
                setNewStore({ name: '', location: '' });
              }}
            >
              <input
                placeholder="Name"
                value={newStore.name}
                onChange={(e) => setNewStore({ ...newStore, name: e.target.value })}
                required
              />
              <input
                placeholder="Location"
                value={newStore.location}
                onChange={(e) => setNewStore({ ...newStore, location: e.target.value })}
              />
              <button type="submit">Create store</button>
            </form>
          </div>

          <div className="card">
            <h2>Adjust stock</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() =>
                  api.adjustStock(
                    auth.token,
                    adjustForm.productId,
                    adjustForm.storeId,
                    Number(adjustForm.delta)
                  )
                );
              }}
            >
              <select
                value={adjustForm.productId}
                onChange={(e) => setAdjustForm({ ...adjustForm, productId: e.target.value })}
                required
              >
                <option value="">Product</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
              <select
                value={adjustForm.storeId}
                onChange={(e) => setAdjustForm({ ...adjustForm, storeId: e.target.value })}
                required
              >
                <option value="">Store</option>
                {stores.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Delta (+/-)"
                value={adjustForm.delta}
                onChange={(e) => setAdjustForm({ ...adjustForm, delta: e.target.value })}
                required
              />
              <button type="submit">Adjust</button>
            </form>
          </div>

          <div className="card">
            <h2>Transfer stock</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() =>
                  api.transferStock(
                    auth.token,
                    transferForm.productId,
                    transferForm.fromStoreId,
                    transferForm.toStoreId,
                    Number(transferForm.quantity)
                  )
                );
              }}
            >
              <select
                value={transferForm.productId}
                onChange={(e) => setTransferForm({ ...transferForm, productId: e.target.value })}
                required
              >
                <option value="">Product</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
              <select
                value={transferForm.fromStoreId}
                onChange={(e) => setTransferForm({ ...transferForm, fromStoreId: e.target.value })}
                required
              >
                <option value="">From store</option>
                {stores.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={transferForm.toStoreId}
                onChange={(e) => setTransferForm({ ...transferForm, toStoreId: e.target.value })}
                required
              >
                <option value="">To store</option>
                {stores.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Quantity"
                min="1"
                value={transferForm.quantity}
                onChange={(e) => setTransferForm({ ...transferForm, quantity: e.target.value })}
                required
              />
              <button type="submit">Transfer</button>
            </form>
          </div>
        </section>
      )}

      <section>
        <div className="stock-header">
          <h2>Stock levels</h2>
          <label>
            Low-stock threshold
            <input
              type="number"
              placeholder="e.g. 5"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
          </label>
        </div>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Store</th>
              <th>Quantity</th>
            </tr>
          </thead>
          <tbody>
            {stock.map((row) => (
              <tr key={row._id}>
                <td>{row.product?.name}</td>
                <td>{row.product?.sku}</td>
                <td>{row.store?.name}</td>
                <td>{row.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
