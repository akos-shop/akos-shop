# Project instructions

- Match the supplied AKOS mockup with plain responsive CSS: grey rounded panels, yellow price/name strips, blue cart buttons and green buy buttons. No CSS framework.
- Label sweet prices per bag, not by a fixed piece count. The stocked drink is Diet Pepsi.
- Product assets live in `public/products/`; home and products reuse `app/product-grid.js`.
- Products live in the MongoDB `products` collection, seeded from `app/products-data.mjs` on first load (which is also the offline fallback). The owner manages them at `/admin/` via `/api/products/` (admin-only POST/PATCH; public GET). Validation is in `lib/product-model.mjs`, storage in `lib/product-server.mjs`.
- Product prices are integer pence. `stock` is `null` (untracked), `0` (sold out — orders are rejected) or a count shown as a low-stock badge. Run `node --test app/cart.test.mjs` for cart calculation and saved-data validation tests.
- Cart contents persist locally in this browser, not against Firebase accounts. A cart is not an order or stock reservation.
- Run `npm ci`, `node --test app/cart.test.mjs lib/*.test.mjs`, and `npm run build`. Vercel runs Next.js server routes; this is no longer a static export. The legacy GitHub Pages build is disabled.
- Checkout availability verifies a MongoDB ping, cached for 30 seconds. Local connectivity does not establish Vercel connectivity. Diagnostics must use only allowlisted error categories, never raw errors, server addresses or connection strings.
- Vercel serves this project at the domain root; use Next.js Link for internal navigation.
- Firebase Authentication handles Google and email/password accounts. The Firebase web config is public; never add admin credentials or MongoDB connection strings to client code.
- Orders use verified Firebase ID tokens and MongoDB. Only ADMIN_FIREBASE_UID can list all tickets or change payment/collection status. Never trust client prices or payment claims.
- Required server settings: MONGODB_URI, ADMIN_FIREBASE_UID, RESEND_API_KEY, ORDER_NOTIFICATION_EMAIL. The existing misspelling ORDER_NOTIFCATION_EMAIL is supported as a fallback. Optional bank settings: BANK_ACCOUNT_NAME, BANK_SORT_CODE, BANK_ACCOUNT_NUMBER. Never print values or commit them.
- With Resend's test sender, ORDER_NOTIFICATION_EMAIL must be the registered Resend recipient. Emails go only to the owner, not customers. Failed email notifications do not undo saved orders; admin can retry.
- Store only name, account email and order information. Bank-transfer instructions are visible only in authenticated ticket responses. Confirm transfers manually before marking Paid.
- Customers can cancel only their own uncollected tickets. Paid orders or transfers reported sent become Cancellation requested; never automatically change payment status or claim a refund. Atomic ticket updates match owner and prior statuses.
- Bank-transfer guidance in app/bank-transfer-guide.js is non-exhaustive and account-specific; keep provider source links and do not label all youth/prepaid accounts as compatible.
- app/checkout-rules.mjs shares refund wording/version and bank self-check rules between checkout and server validation. The separate refund checkbox and collection checkbox are mandatory; save the policy version and acceptance time.
- Transfer availability is customer-declared, not bank-verified. Rooster child cards and accounts without outgoing transfers fall back to cash only with explicit acknowledgement. Monzo Under 16s requires confirmed 13+ age, enabled transfers and ID checks. Never request bank credentials.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
