# whats-commerce

A minimal catalog for rep sellers. Buyers browse listings and tap **Buy on WhatsApp**, which opens a chat with the seller's number, pre-filled with the piece's details and a link back to the listing. Shared links unfurl in WhatsApp with the cover photo, title and price.

- **Storefront:** search, brand filters, photo galleries, saved pieces for signed-in buyers.
- **Listings:** photos, brand, model, factory, version, price, notes, and a status (available, reserved, sold, hidden).
- **Holds:** the owner picks who can put a piece on hold from Settings: nobody (Off), any signed-in buyer (Everyone), or only buyers granted the `canReserve` scope in People (Approved Buyers). Holds last a set time (10 minutes by default), cap at 3 per buyer, can't be renewed back-to-back by the same buyer, and end when the piece is marked reserved, sold or hidden. The WhatsApp message tells you the buyer has it on hold.
- **Members only and invites:** Settings → Access can lock listings and photos behind sign-in to keep out bots and scrapers. Sign-ups can be open or invite only; staff create invite links in People (one use or unlimited, optionally joining as Trusted), and every member shows which invite they came from.
- **Purchases:** each Buy tap or hold by a signed-in buyer is logged, and the WhatsApp message carries a permanent `/p/<id>` link that only staff can open. From there the TD marks it Went Through (optionally marking the piece Sold), Backed Out or Dismissed. Buyer profiles (`/u/<id>`) show their record and a Trusted toggle.
- **Accounts:** username and password only. The owner can promote buyers to admins; admins manage listings and approve buyers for holds, only the owner changes settings and roles.
- **Installer:** a fresh database starts uninstalled (`settings.installed = false`), and every page sends you to `/setup` to name the store, set the WhatsApp number and create the owner account. Once installed, `/setup` is closed.

Built with Bun, NestJS + api-kit, Postgres, SolidJS and design-kit.

## Develop

```sh
bun install
cp apps/api/.env.example apps/api/.env   # set POSTGRES_PASS and JWT_SECRET
bun run db:up                            # Postgres on 127.0.0.1:5436
bun run dev:start                        # API on :3100, web on :5180 (pm2)
```

Open http://localhost:5180 and follow the setup. Migrations run when the API starts.

## Deploy

```sh
docker build -t whats-commerce .
docker run -p 3100:3100 --env-file apps/api/.env -e POSTGRES_HOST=... whats-commerce
```

In production the API serves the web app from the same origin. Set `JWT_SECRET` to a random string of 32+ characters. Behind a reverse proxy, set `PUBLIC_URL` (used for link previews) and `TRUST_PROXY=1` (so sign-in throttling sees real client IPs).

Photos are resized in the browser (max 1600px, WebP) and stored in Postgres, so a database backup is a full backup.

## Re-running the installer

```sql
UPDATE settings SET installed = false;
```

The next visit opens `/setup` again. Existing accounts and listings are kept; the new owner's username must not already exist.
