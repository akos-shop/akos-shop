'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '../cart-provider';
import { money } from '../products-data.mjs';

export default function CartPage() {
  const { items, ready, notice, count, pence, products, setQuantity } = useCart();

  return (
    <>
      <h1>Your Cart</h1>
      {notice && <p role="status">{notice}</p>}
      {!ready ? <p role="status">Loading your cart…</p> : count === 0 ? (
        <p>Your cart is empty. <Link href="/products/">Browse products</Link></p>
      ) : (
        <>
          <ul className="cart-items">
            {products.filter((product) => items[product.id]).map((product) => (
              <li className="cart-item" key={product.id}>
                {product.image ? <Image src={product.image} alt={product.name} width={70} height={85} /> : <span className="cart-thumb" aria-hidden="true">{product.name.slice(0, 1)}</span>}
                <div className="cart-item-details">
                  <h2>{product.name}</h2>
                  <p>{money(product.price)} /{product.unit}</p>
                  <div className="quantity-controls">
                    <button type="button" aria-label={`Decrease ${product.name} quantity`} onClick={() => setQuantity(product.id, items[product.id] - 1)}>−</button>
                    <span aria-label={`${product.name} quantity`}>{items[product.id]}</span>
                    <button type="button" disabled={items[product.id] >= 99} aria-label={`Increase ${product.name} quantity`} onClick={() => setQuantity(product.id, items[product.id] + 1)}>+</button>
                    <button className="remove-item" type="button" aria-label={`Remove ${product.name} from cart`} onClick={() => setQuantity(product.id, 0)}>Remove</button>
                  </div>
                </div>
                <strong className="line-total">{money(product.price * items[product.id])}</strong>
              </li>
            ))}
          </ul>
          <p className="cart-total" role="status">{count} {count === 1 ? 'item' : 'items'} · Total: <strong>{money(pence)}</strong></p>
          <p>Saved on this browser only. Items are not reserved and no order has been placed.</p>
          <Link className="checkout-link" href="/checkout/">Continue to checkout</Link>
          <p><Link href="/products/">Continue shopping</Link></p>
        </>
      )}
    </>
  );
}
