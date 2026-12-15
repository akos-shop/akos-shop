const props = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export function ProductsIcon() {
  return (
    <svg {...props}>
      <path d="M2.8 8.2 8 11v2L2.8 15.8c-.9-2.4-.9-5.2 0-7.6Z" />
      <path d="M21.2 8.2 16 11v2l5.2 2.2c.9-2.4.9-5.2 0-7.6Z" />
      <circle cx="12" cy="12" r="4.6" />
      <path d="M10 10.2c1.3.8 2.7.8 4 0M10 13.8c1.3.8 2.7.8 4 0" />
    </svg>
  );
}

export function OrdersIcon() {
  return (
    <svg {...props}>
      <path d="M4 7.5h16v3.2a1.8 1.8 0 0 0 0 3.6v3.2H4v-3.2a1.8 1.8 0 0 0 0-3.6V7.5Z" />
      <path d="M13.5 7.5v2.4m0 3.4v2.4" />
    </svg>
  );
}

export function CartIcon() {
  return (
    <svg {...props}>
      <path d="M3.2 4.5h2.2l2 10.6h9.4l2.5-7.4H7" />
      <circle cx="10.2" cy="19.3" r="1.5" />
      <circle cx="17" cy="19.3" r="1.5" />
    </svg>
  );
}

export function AdminIcon() {
  return (
    <svg {...props}>
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6.3 6.3 0 0 1-8 8l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6.3 6.3 0 0 1 8-8l-3.8 3.8Z" />
    </svg>
  );
}

export function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="8.2" r="3.6" />
      <path d="M4.4 20.4c1.7-4 4.5-5.7 7.6-5.7s5.9 1.7 7.6 5.7" />
    </svg>
  );
}
