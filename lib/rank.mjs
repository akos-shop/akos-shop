const tiers = [
  [80, 'AKOS ULTIMATE'],
  [60, 'Diamond'],
  [40, 'Platinum'],
  [20, 'Gold'],
  [10, 'Silver'],
  [5, 'Bronze'],
];

export function rankFor(orderCount, admin = false) {
  if (admin) return 'ADMIN';
  const count = Number.isInteger(orderCount) && orderCount > 0 ? orderCount : 0;
  const tier = tiers.find(([minimum]) => count >= minimum);
  return tier ? tier[1] : 'Member';
}

export function nextRank(orderCount) {
  const count = Number.isInteger(orderCount) && orderCount > 0 ? orderCount : 0;
  const tier = tiers.slice().reverse().find(([minimum]) => count < minimum);
  return tier ? { name: tier[1], ordersNeeded: tier[0] - count } : null;
}
