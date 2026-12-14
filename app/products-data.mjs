export const products = [
  { id: 'strawberry-pencils', name: 'Strawberry Pencils', unit: 'bag', price: 75 },
  { id: 'blue-mix', name: 'Blue Mix', unit: 'bag', price: 75 },
  { id: 'fizzy-mix', name: 'Fizzy Mix', unit: 'bag', price: 75 },
  { id: 'gummy-mix', name: 'Gummy Mix', unit: 'bag', price: 75 },
  { id: 'diet-pepsi', name: 'Diet Pepsi', unit: 'can', price: 75 },
];

export function normaliseCart(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(products.flatMap(({ id }) => {
    const quantity = value[id];
    return Number.isInteger(quantity) && quantity > 0 ? [[id, Math.min(quantity, 99)]] : [];
  }));
}

export function cartTotals(items) {
  return products.reduce((total, product) => {
    const quantity = items[product.id] || 0;
    return { count: total.count + quantity, pence: total.pence + quantity * product.price };
  }, { count: 0, pence: 0 });
}

export function money(pence) {
  return `£${(pence / 100).toFixed(2)}`;
}
