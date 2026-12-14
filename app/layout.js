import Link from 'next/link';
import './globals.css';
import { CartLink, CartProvider } from './cart-provider';

export const metadata = {
  title: 'AKOS | Sweets & Drinks',
  description: 'Sweets and cold drinks from AKOS.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB">
      <body>
        <CartProvider>
          <a className="skip-link" href="#main">Skip to content</a>
          <header className="site-header">
            <Link className="brand" href="/" aria-label="AKOS home">AKOS</Link>
            <nav className="main-nav" aria-label="Main navigation">
              <Link className="nav-pill" href="/products/">Products</Link>
              <Link className="nav-pill" href="/orders/">Orders</Link>
              <CartLink />
            </nav>
            <Link className="account-pill" href="/account/">Account <span className="account-avatar" aria-hidden="true" /></Link>
          </header>
          <main id="main">{children}</main>
          <footer className="site-footer">
            <p>AKOS · Sweets & Drinks. Collection only; availability confirmed after ordering.</p>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
