import Link from 'next/link';

export default function OrdersPage() {
  return (
    <>
      <h1>Orders</h1>
      <p>Online ordering is not available yet. This website cannot submit, save or track orders.</p>
      <p>No order history is connected to this page.</p>
      <p><Link href="/products/">View products and prices</Link></p>
    </>
  );
}
