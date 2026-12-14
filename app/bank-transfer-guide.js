export default function BankTransferGuide() {
  return (
    <details className="bank-guide">
      <summary>Can I pay from my bank or card?</summary>
      <p>You need an account that can send a UK bank transfer to a new payee using a name, sort code and account number. Having a debit card or being able to receive transfers does not guarantee this.</p>
      <dl>
        <dt>Usually supported: standard UK current accounts</dt>
        <dd>Examples include Lloyds, Barclays, HSBC UK, NatWest, Nationwide, Santander, Starling, TSB, Metro Bank, The Co-operative Bank and Virgin Money. Your account type, limits and security checks still apply.</dd>
        <dt>Monzo</dt>
        <dd>Standard current accounts support UK transfers. Under 16s accounts need the child to be 13+, parent permission and identity checks before payment transfers are enabled. A parent can set a sending limit of £0.</dd>
        <dt>Rooster Money child card</dt>
        <dd>Not a standard outgoing bank-transfer account for the child. Rooster documents withdrawals from the parent account by the primary parent/guardian. Choose cash, or ask a parent/guardian to pay from their own eligible bank account.</dd>
        <dt>Other youth accounts, prepaid cards and savings accounts</dt>
        <dd>Check with the provider. Some only allow card spending, transfers within the family, or withdrawals to a nominated account. Being able to receive money is not the same as being able to send it to us.</dd>
      </dl>
      <p>This is a guide, not a complete list of every bank or a guarantee for any account. In your banking app, look for “Pay someone new” or “Bank transfer”. If it is unavailable, choose cash on collection. Never share banking logins, PINs or security codes with AKOS.</p>
      <p className="ticket-small">Sources: <a href="https://www.wearepay.uk/what-we-do/payment-systems/faster-payment-system/payment-system-participant-list/">UK Faster Payments participants</a> · <a href="https://www.lloydsbank.com/help-guidance/everyday-banking/payments-and-transfers/pay-someone-new.html">Lloyds</a> · <a href="https://monzo.com/help/payments-getting-started/payments-make-transfer-web">Monzo</a> · <a href="https://monzo.com/help/monzo-for-under-16s/under-16s-limits-restrictions">Monzo Under 16s</a> · <a href="https://support.roostermoney.com/en/articles/6292613-can-i-withdraw-money-from-the-natwest-rooster-money-account-once-i-ve-topped-up-the-parent-account">Rooster Money</a>. Checked 14 December 2026; provider rules can change.</p>
    </details>
  );
}
