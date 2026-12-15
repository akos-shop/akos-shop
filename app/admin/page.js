'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { productRequest, useAccount } from '../use-account';
import { money } from '../products-data.mjs';
import { categories, productImages, units } from '../../lib/product-model.mjs';

const empty = { id: '', name: '', unit: 'bag', price: '0.75', category: 'Sweets', stock: '', order: 99, image: '', description: '' };

function productPayload(form, id) {
  return {
    id,
    name: form.get('name'),
    unit: form.get('unit'),
    price: Math.round(Number(form.get('price')) * 100),
    category: form.get('category'),
    stock: form.get('stock') === '' ? null : Number(form.get('stock')),
    order: Number(form.get('order')) || 99,
    image: form.get('image'),
    description: form.get('description'),
  };
}

function ProductFields({ product = empty, showId = false }) {
  return (
    <>
      {showId && <p><label className="admin-label">ID (optional) <input name="id" defaultValue={product.id} pattern="[a-z0-9-]+" placeholder="auto-from-name" /></label></p>}
      <p><label className="admin-label">Name <input name="name" defaultValue={product.name} required maxLength={60} /></label></p>
      <p><label className="admin-label">Price (£) <input name="price" type="number" step="0.01" min="0.01" max="100" defaultValue={(product.price / 100).toFixed(2)} required /></label></p>
      <p><label className="admin-label">Sold per <select name="unit" defaultValue={product.unit}>{units.map((unit) => <option key={unit}>{unit}</option>)}</select></label></p>
      <p><label className="admin-label">Category <select name="category" defaultValue={product.category}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label></p>
      <p><label className="admin-label">Stock <input name="stock" type="number" min="0" max="9999" defaultValue={product.stock ?? ''} placeholder="blank = untracked" /></label></p>
      <p><label className="admin-label">Sort order <input name="order" type="number" min="0" max="999" defaultValue={product.order ?? 99} /></label></p>
      <p><label className="admin-label">Image <select name="image" defaultValue={product.image}>
        <option value="">None (letter tile)</option>
        {productImages.map((image) => <option key={image} value={image}>{image.replace('/products/', '')}</option>)}
      </select></label></p>
      <p><label className="admin-label">Description <textarea name="description" maxLength={300} defaultValue={product.description} /></label></p>
    </>
  );
}

export default function AdminPage() {
  const { user, loading } = useAccount();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try { setData(await productRequest(user)); setError(''); }
    catch (failure) { setError(failure.message); }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  async function submit(event, method, wrap) {
    event.preventDefault();
    const target = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      await productRequest(user, method, wrap(new FormData(target)));
      target.reset();
      await load();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function act(id, action, extra = {}) {
    setBusy(true);
    setError('');
    try { await productRequest(user, 'PATCH', { id, action, ...extra }); await load(); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  if (loading) return <><h1>Manage Products</h1><p>Checking sign-in…</p></>;
  if (!user) return <><h1>Manage Products</h1><p><Link href="/account/">Sign in</Link> with the shop owner account to manage products.</p></>;
  if (error && !data) return <><h1>Manage Products</h1><p role="alert">{error}</p></>;
  if (data && !data.admin) return <><h1>Manage Products</h1><p>This account is not the shop owner. Product management needs the admin account.</p></>;
  if (!data) return <><h1>Manage Products</h1><p>Loading products…</p></>;

  return (
    <>
      <h1>Manage Products</h1>
      {error && <p role="alert">{error}</p>}
      <p>{data.products.length} products · changes apply to the shop immediately. Retired products stay on existing tickets.</p>

      <details className="bank-guide admin-add">
        <summary>Add a new product</summary>
        <form onSubmit={(event) => submit(event, 'POST', (form) => productPayload(form, form.get('id') || undefined))}>
          <fieldset disabled={busy}>
            <ProductFields product={empty} showId />
            <button type="submit">{busy ? 'Saving…' : 'Add product'}</button>
          </fieldset>
        </form>
      </details>

      {data.products.map((product) => (
        <section className={`order-ticket admin-product${product.active === false ? ' retired' : ''}`} key={product.id}>
          <h2>{product.name} <span className="ticket-small">{product.id} · {money(product.price)} /{product.unit} · {product.category}{product.active === false ? ' · retired' : ''}</span></h2>
          <div className="stock-controls">
            {product.stock === null ? (
              <span className="ticket-small">Stock not tracked — set a number via Edit to enforce limits.</span>
            ) : (
              <>
                <span className="ticket-small">Stock: <strong className={product.stock === 0 ? 'stock-zero' : ''}>{product.stock}</strong></span>
                <button type="button" disabled={busy || product.stock === 0} onClick={() => act(product.id, 'stock', { delta: -1 })} aria-label={`Remove one ${product.name} from stock`}>−1</button>
                <button type="button" disabled={busy} onClick={() => act(product.id, 'stock', { delta: 1 })} aria-label={`Add one ${product.name} to stock`}>+1</button>
                <button type="button" disabled={busy} onClick={() => act(product.id, 'stock', { delta: 10 })} aria-label={`Add ten ${product.name} to stock`}>+10</button>
                {product.stock === 0 && <span className="stock-badge sold-out">Sold out</span>}
              </>
              )}
          </div>
          <details className="bank-guide">
            <summary>Edit product</summary>
            <form onSubmit={(event) => submit(event, 'PATCH', (form) => productPayload(form, product.id))}>
              <fieldset disabled={busy}>
                <ProductFields product={product} />
                <button type="submit">{busy ? 'Saving…' : 'Save changes'}</button>
              </fieldset>
            </form>
          </details>
          <div className="cancel-controls">
            <button type="button" disabled={busy} onClick={() => act(product.id, product.active === false ? 'restore' : 'retire')}>
              {product.active === false ? 'Restore product' : 'Retire product'}
            </button>
          </div>
        </section>
      ))}
    </>
  );
}
