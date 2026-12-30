# Deck

A clothing shop you can run yourself: a Next.js storefront, an Express API, PostgreSQL, and Razorpay checkout.

![The Deck home page: a marigold chore jacket and navy trousers on striped deckchair canvas](docs/home.jpg)

## What it does

**For customers**
- Browse by department, search, and sort by price
- Pick a colour and size, with sold-out sizes marked and stock updated live while the page is open
- Keep a cart in their account, check out with Razorpay, and see past orders

**For the shop**
- Admin dashboard with paid sales, products, stock and an add-a-product form
- Admin sign-in with a password and an authenticator app

| Choosing a size | The cart | The admin dashboard |
| --- | --- | --- |
| ![Product page with sizes](docs/product.jpg) | ![Cart with one shirt](docs/cart.jpg) | ![Dashboard with stock for each size](docs/admin.jpg) |

The clothes are drawn as SVGs for this project, so there are no stock photos to license.

## Run it with Docker

```bash
cp .env.example .env    # then fill in JWT_SECRET and ADMIN_JWT_SECRET
docker compose up --build
```

Open http://localhost:3000. The shop starts with eight sample products.

## Run it without Docker

You need Node.js 20.19 or newer and PostgreSQL.

```bash
npm install
cp apps/backend/.env.example apps/backend/.env              # fill in DATABASE_URL and the two secrets
cp apps/frontend/.env.local.example apps/frontend/.env.local
npm run setup    # creates the tables and sample products
npm run dev      # shop on :3000, API on :4000
```

[QUICK_START.md](QUICK_START.md) walks through the same steps in more detail.

## Admin

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12 characters or more) before `npm run setup` or the first `docker compose up`. Then open `/deck-control`, or press `Ctrl+Alt+A` on the sign-in page. The first sign-in shows a QR code to scan with an authenticator app.

## Payments

Add a Razorpay key pair to the settings files to take payments. Test keys start with `rzp_test_`. Without keys, everything works up to the Pay button.

The server works out the total from its own prices, checks Razorpay's signature, and makes sure each payment belongs to the order it's for.

## How it's put together

```
apps/
  frontend/   Next.js 16, Tailwind CSS, Zustand
  backend/    Express 5, Prisma, Socket.IO
    prisma/   tables and migrations
    test/     API tests, run against a real PostgreSQL
```

If the shop and the API run on different sites (not just different subdomains), browsers won't send the sign-in cookie. Put them on the same domain, such as `shop.example.com` and `api.example.com`.

## Checks

```bash
npm run lint
npm test         # the API tests need DATABASE_URL and `npm run setup` first
```

GitHub Actions runs both on every pull request, then builds the Docker images and starts the whole shop.
