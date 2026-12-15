export const products = [
  { id: 'strawberry-pencils', name: 'Strawberry Pencils', unit: 'bag', price: 75, category: 'Sweets', stock: null, order: 1, image: '/products/strawberry-pencils.webp', description: 'Soft strawberry-flavoured pencil sweets.', active: true },
  { id: 'blue-mix', name: 'Blue Mix', unit: 'bag', price: 75, category: 'Sweets', stock: null, order: 2, image: '/products/blue-mix.webp', description: 'A mixed bag of blue pick and mix favourites.', active: true },
  { id: 'fizzy-mix', name: 'Fizzy Mix', unit: 'bag', price: 75, category: 'Sweets', stock: null, order: 3, image: '/products/fizzy-mix.webp', description: 'A mixed bag of fizzy and sour sweets.', active: true },
  { id: 'gummy-mix', name: 'Gummy Mix', unit: 'bag', price: 75, category: 'Sweets', stock: null, order: 4, image: '/products/gummy-mix.webp', description: 'A mixed bag of chewy gummy sweets.', active: true },
  { id: 'diet-pepsi', name: 'Diet Pepsi', unit: 'can', price: 75, category: 'Drinks', stock: null, order: 5, image: '/products/diet-pepsi.webp', description: 'A cold 330ml can of Diet Pepsi.', active: true },
];

export function normaliseCart(value, list = products) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(list.flatMap(({ id, stock }) => {
    const quantity = value[id];
    if (!Number.isInteger(quantity) || quantity <= 0) return [];
    const cap = Number.isInteger(stock) ? stock : 99;
    return cap > 0 ? [[id, Math.min(quantity, cap)]] : [];
  }));
}

export function cartTotals(items, list = products) {
  return list.reduce((total, product) => {
    const quantity = items[product.id] || 0;
    return { count: total.count + quantity, pence: total.pence + quantity * product.price };
  }, { count: 0, pence: 0 });
}

export function money(pence) {
  return `£${(pence / 100).toFixed(2)}`;
}
