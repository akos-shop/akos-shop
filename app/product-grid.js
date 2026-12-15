'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from './cart-provider';
import ProductActions from './product-actions';
import { money } from './products-data.mjs';
import { preorderWindow } from './restock.mjs';

export function StockBadge({ stock }) {
  if (stock === 0) return <span className="stock-badge sold-out">Sold out</span>;
  if (stock === null || stock === undefined) return <span className="stock-badge untracked" title="Stock not tracked">⚠</span>;
  if (preorderWindow()) {
    return stock <= 5
      ? <span className="stock-badge low">Only {stock} left — preorder</span>
      : <span className="stock-badge in-stock">{stock} available for preorder</span>;
  }
  if (stock <= 5) return <span className="stock-badge low">Only {stock} left</span>;
  return <span className="stock-badge in-stock">{stock} in stock</span>;
}

export function ProductPhoto({ product, large = false }) {
  const drink = product.unit === 'can';
  if (!product.image) {
    return (
      <div className={`product-photo photo-placeholder${drink ? ' drink-photo' : ''}${large ? ' detail-photo' : ''}`} aria-hidden="true">
        <span>{product.name.slice(0, 1)}</span>
      </div>
    );
  }
  return (
    <div className={`product-photo${drink ? ' drink-photo' : ''}${large ? ' detail-photo' : ''}`}>
      <Image src={product.image} alt={product.name} width={334} height={445} />
    </div>
  );
}

export default function ProductGrid({ title, banner }) {
  const { products, productsReady } = useCart();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('featured');

  const categories = useMemo(() => ['All', ...new Set(products.map((product) => product.category))], [products]);

  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = products.filter((product) =>
      (category === 'All' || product.category === category) &&
      (!term || product.name.toLowerCase().includes(term)));
    if (sort === 'name') return filtered.slice().sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'price-asc') return filtered.slice().sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') return filtered.slice().sort((a, b) => b.price - a.price);
    return filtered;
  }, [products, query, category, sort]);

  return (
    <section className="catalogue" aria-labelledby="catalogue-heading">
      <h1 id="catalogue-heading">{title}</h1>
      {banner}
      <div className="catalogue-toolbar">
        <input className="search-input" type="search" placeholder="Search sweets & drinks…" aria-label="Search products" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="chip-row" role="group" aria-label="Filter by category">
          {categories.map((name) => (
            <button key={name} type="button" className={`chip${category === name ? ' active' : ''}`} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>
          ))}
        </div>
        <select className="sort-select" aria-label="Sort products" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="featured">Featured</option>
          <option value="name">Name A–Z</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        <p className="result-count" role="status" aria-live="polite">
          {shown.length === products.length ? `${products.length} products` : `${shown.length} of ${products.length}`}
        </p>
      </div>
      {!productsReady && !shown.length ? <p className="catalogue-empty" role="status">Loading products…</p> : !shown.length ? (
        <p className="catalogue-empty">No products match {query.trim() ? `“${query.trim()}”` : 'these filters'}. <button type="button" className="link" onClick={() => { setQuery(''); setCategory('All'); }}>Clear filters</button></p>
      ) : (
        <div className="product-grid">
          {shown.map((product) => (
            <article className="product-card" key={product.id}>
              <ProductPhoto product={product} />
              <StockBadge stock={product.stock} />
              <h2 className="product-name"><Link href={`/products/${product.id}/`}>{product.name}</Link></h2>
              <p className="product-price"><strong>{money(product.price)}</strong> <em>/{product.unit}</em></p>
              <ProductActions product={product} />
            </article>
          ))}
        </div>
      )}
      <p className="catalogue-notice">Use your cart to request a collection ticket. Ask us about ingredients and allergens before buying.</p>
    </section>
  );
}
