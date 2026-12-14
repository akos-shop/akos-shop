import Link from 'next/link';

export default function HomePage() {
  return (
    <>
      <h1>Welcome to AKOS</h1>
      <p>Sweets and drinks. Simple prices.</p>
      <ul>
        <li>10-piece sweet packets — 75p</li>
        <li>Pepsi, 330ml can — 75p</li>
      </ul>
      <p><Link href="/products/">Browse products</Link></p>
      <h2>How it works</h2>
      <p>Browse our range here. Online ordering is coming later.</p>
      <p>Ask us about ingredients and allergens before buying.</p>
    </>
  );
}
