'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function NavLink({ href, className = '', children }) {
  const pathname = usePathname();
  const active = href === '/products/'
    ? pathname === '/' || pathname.startsWith('/products/')
    : pathname.startsWith(href);
  return (
    <Link className={`${className}${active ? ' active' : ''}`} href={href} aria-current={active ? 'page' : undefined}>
      {children}
    </Link>
  );
}
