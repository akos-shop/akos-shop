// 8am UK time on 4 January 2027 (GMT in winter, so +00:00).
export const restockAt = '2027-01-04T08:00:00Z';

export function preorderWindow(now = Date.now()) {
  return now < Date.parse(restockAt);
}
