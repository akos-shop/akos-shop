export const refundPolicyVersion = '2026-12-14';
export const refundPolicy = [
  'Please check your order when you collect it.',
  'Refunds are only given in certain situations. If anything is missing or there are fewer sweets than promised, tell us. We will add what is missing or refund the missing part.',
  'We do not usually refund orders just because you change your mind, unless the law requires it. You can still get a refund when the law says you should — for example, if your order is faulty, not what was promised, or never supplied.',
  'Cancelling on the website does not automatically return your money.',
];

export const bankOptions = [
  ['lloyds', 'Lloyds'], ['monzo', 'Monzo current account (16+)'], ['monzo-under16', 'Monzo Under 16s'],
  ['barclays', 'Barclays'], ['hsbc', 'HSBC UK'], ['natwest', 'NatWest'], ['nationwide', 'Nationwide'],
  ['santander', 'Santander'], ['starling', 'Starling'], ['tsb', 'TSB'], ['metro', 'Metro Bank'],
  ['cooperative', 'The Co-operative Bank'], ['virgin', 'Virgin Money'], ['rooster', 'Rooster Money child card'],
  ['no-transfers', 'Card/account with no outgoing bank transfers'], ['other', 'Another bank/account'],
];

export function bankTransferStatus(declaration) {
  if (!declaration || !bankOptions.some(([id]) => id === declaration.provider)) return 'unanswered';
  if (['rooster', 'no-transfers'].includes(declaration.provider) || declaration.canSend === false || (declaration.provider === 'monzo-under16' && declaration.monzoEnabled === false)) return 'cash-only';
  if (declaration.canSend !== true || (declaration.provider === 'monzo-under16' && declaration.monzoEnabled !== true)) return 'needs-confirmation';
  return 'eligible';
}
