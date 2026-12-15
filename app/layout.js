import Link from 'next/link';
import './globals.css';
import AccountAvatar from './account-avatar';
import { CartLink, CartProvider } from './cart-provider';
import { OrdersIcon, ProductsIcon } from './icons';

export const metadata = {
  title: 'AKOS | Sweets & Drinks',
  description: 'Sweets and cold drinks from AKOS.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB" data-theme="dark">
      <body>
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('akos-theme')||'dark'}catch(e){}" }} />
        <CartProvider>
          <a className="skip-link" href="#main">Skip to content</a>
          <header className="site-header">
            <Link className="brand" href="/" aria-label="AKOS home">AKOS</Link>
            <nav className="main-nav" aria-label="Main navigation">
              <Link className="nav-pill" href="/products/"><ProductsIcon /> <span>Products</span></Link>
              <Link className="nav-pill" href="/orders/"><OrdersIcon /> <span>Orders</span></Link>
              <CartLink />
            </nav>
            <Link className="account-pill" href="/account/" aria-label="Account">Account <AccountAvatar /></Link>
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
