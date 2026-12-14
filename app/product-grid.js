'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCart } from './cart-provider';
import { products } from './products-data.mjs';

export default function ProductGrid({ title }) {
  const { addItem, items, ready } = useCart();
  const [message, setMessage] = useState('');
  const router = useRouter();

  function add(product) {
    addItem(product.id);
    setMessage(`${product.name} added to your cart.`);
  }

  return (
    <section className="catalogue" aria-labelledby="catalogue-heading">
      <h1 id="catalogue-heading">{title}</h1>
      <div className="product-grid">
        {products.map((product) => (
          <article className="product-card" key={product.id}>
            <div className={`product-photo${product.unit === 'can' ? ' drink-photo' : ''}`}>
              <Image src={`/products/${product.id}.webp`} alt={product.name} width={334} height={445} />
            </div>
            <h2 className="product-name">{product.name}</h2>
            <p className="product-price"><strong>75p</strong> <em>/{product.unit}</em></p>
            <button className="product-action cart-button" type="button" disabled={!ready || items[product.id] >= 99} onClick={() => add(product)} aria-label={`Add ${product.name} to cart`}>
              {items[product.id] >= 99 ? 'Cart Limit Reached' : 'Add To Cart'}
            </button>
            <button className="product-action buy-button" type="button" disabled={!ready || items[product.id] >= 99} onClick={() => { add(product); router.push('/checkout/'); }} aria-label={`Add ${product.name} and go to checkout`}>Buy Now</button>
          </article>
        ))}
      </div>
      <p className="cart-feedback" role="status">{message}</p>
      <p className="catalogue-notice">Use your cart to request a collection ticket. Ask us about ingredients and allergens before buying.</p>
    </section>
  );
}
