import Link from 'next/link';
import { notFound } from 'next/navigation';
import { catalogue } from '../../../lib/product-server.mjs';
import ProductActions from '../../product-actions';
import { ProductPhoto, StockBadge } from '../../product-grid';
import { money } from '../../products-data.mjs';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = (await catalogue()).find((entry) => entry.id === id);
  return { title: product ? `${product.name} | AKOS` : 'Product | AKOS' };
}

export default async function ProductPage({ params }) {
  const { id } = await params;
  const product = (await catalogue()).find((entry) => entry.id === id);
  if (!product) notFound();

  return (
    <>
      <h1>{product.name}</h1>
      <div className="product-detail">
        <div className="detail-media">
          <ProductPhoto product={product} large />
          <StockBadge stock={product.stock} />
        </div>
        <div className="detail-info">
          <p className="product-price"><strong>{money(product.price)}</strong> <em>/{product.unit}</em></p>
          <p className="detail-category">{product.category}</p>
          {product.description && <p className="detail-description">{product.description}</p>}
          <ProductActions product={product} />
          <p><Link href="/products/">Back to all products</Link></p>
        </div>
      </div>
      <p className="catalogue-notice">Collection only. Ask us about ingredients and allergens before buying.</p>
    </>
  );
}
