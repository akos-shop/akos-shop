import Link from 'next/link';

export const metadata = {
  title: 'AKOS | Sweets & Drinks',
  description: 'Sweets and cold drinks from AKOS.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB">
      <body>
        <header>
          <p><strong>AKOS</strong> — Sweets & Drinks</p>
          <nav aria-label="Main navigation">
            <Link href="/">Home</Link> |{' '}
            <Link href="/products/">Products</Link> |{' '}
            <Link href="/orders/">Orders</Link> |{' '}
            <Link href="/account/">Account</Link>
          </nav>
          <hr />
        </header>
        <main>{children}</main>
        <footer>
          <hr />
          <p>AKOS · Sweets & Drinks. Online ordering is not available yet.</p>
        </footer>
      </body>
    </html>
  );
}
