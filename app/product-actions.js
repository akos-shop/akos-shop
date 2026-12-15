'use client';

import { useRouter } from 'next/navigation';
import { useCart } from './cart-provider';

export default function ProductActions({ product }) {
  const { addItem, items, ready, notify } = useCart();
  const router = useRouter();
  const soldOut = product.stock === 0;
  const cap = Number.isInteger(product.stock) ? product.stock : 99;
  const atLimit = !soldOut && (items[product.id] || 0) >= cap;
  const disabled = !ready || soldOut || atLimit;

  function add() {
    addItem(product.id);
    notify(`${product.name} added to your cart`);
  }

  return (
    <>
      <button className="product-action cart-button" type="button" disabled={disabled} onClick={add} aria-label={`Add ${product.name} to cart`}>
        {soldOut ? 'Sold Out' : atLimit ? (cap < 99 ? 'All In Cart' : 'Cart Limit Reached') : 'Add To Cart'}
      </button>
      <button className="product-action buy-button" type="button" disabled={disabled} onClick={() => { add(); router.push('/checkout/'); }} aria-label={`Add ${product.name} and go to checkout`}>
        {soldOut ? 'Sold Out' : 'Buy Now'}
      </button>
    </>
  );
}
