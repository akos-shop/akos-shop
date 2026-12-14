# Project instructions

- Keep the storefront bare-bones: semantic markup, no CSS framework or additional client-side logic unless requested.
- Run `npm ci` to install dependencies and `npm run build` to verify the static export in `out/`.
- Vercel serves this project at the domain root; use Next.js Link for internal navigation.
- Firebase Authentication handles Google and email/password accounts. The Firebase web config is public; never add admin credentials or MongoDB connection strings to client code.
- Orders are placeholders until a server API verifies Firebase tokens and stores orders in MongoDB. Do not claim that orders are submitted before that is implemented.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
