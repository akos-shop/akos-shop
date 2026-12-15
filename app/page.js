import ProductGrid from './product-grid';
import RestockCountdown from './restock-countdown';

export default function HomePage() {
  return <ProductGrid title="New Arrivals" banner={<RestockCountdown />} />;
}
