# Paylink

**Send a payment link. Get paid by M-Pesa. The receipt writes itself.**

Paylink lets freelancers and small businesses in Kenya collect M-Pesa payments without writing any integration code. Create a link, share it on WhatsApp, and your client pays from their phone with an M-Pesa prompt. Once the payment is confirmed, a branded PDF receipt is generated and emailed automatically.

**Live demo:** https://paylink-five-vert.vercel.app (runs on the Safaricom Daraja **sandbox**, so no real money moves)

![Paylink dashboard and pay page](docs/screenshots/overview.jpeg)

## How it works

1. The business creates a payment link: what it is for, the amount, the client's details, an optional expiry.
2. They share it with one tap to WhatsApp.
3. The client opens the link, enters their M-Pesa number and approves the prompt on their phone.
4. Safaricom confirms the payment to the server. The link is marked paid and a PDF receipt is emailed to the client.
5. The business sees everything on a dashboard: totals, payment history, and a receipt for every payment.

## Features

- Payment links with short, unguessable addresses, optional expiry, and cancel
- M-Pesa STK push (Safaricom Daraja) with live status on the pay page
- Automatic PDF receipts, numbered `RCP-000001` onwards, emailed and downloadable
- Owner dashboard with totals, and a link detail page with payment history
- Accounts: sign up, log in, edit profile, change password
- Installable web app (PWA) with a phone-first layout and a bottom tab bar
- Rate limiting, input validation and security headers

|                                               |                                                        |
| --------------------------------------------- | ------------------------------------------------------ |
| ![Pay page](docs/screenshots/pay-page.jpeg)   | ![Payment received](docs/screenshots/pay-success.jpeg) |
| ![Dashboard](docs/screenshots/dashboard.jpeg) | ![Receipt](docs/screenshots/receipt.jpeg)              |

## Tech stack

| Layer         | Choice                                                   |
| ------------- | -------------------------------------------------------- |
| Frontend      | React + Vite, React Router, plain CSS with design tokens |
| Backend       | Node.js, Express 5                                       |
| Database      | PostgreSQL (Neon), UUID primary keys                     |
| Payments      | Safaricom Daraja: STK Push and STK Query                 |
| Auth          | JWT, bcrypt                                              |
| Validation    | Zod                                                      |
| PDF and email | PDFKit, Nodemailer                                       |
| Security      | helmet, express-rate-limit                               |
| Hosting       | Vercel (frontend), Render (backend), Neon (database)     |

## Engineering notes

The parts that were more interesting than the happy path:

- **The browser is never trusted to say "paid".** Only Safaricom's callback, or a status query to Safaricom, can mark a payment successful.
- **The callback is a public URL.** It carries a secret in its path, compared in constant time. It looks the payment up by Safaricom's request id, checks the amount, and only updates a payment that is still `pending`, so duplicate callbacks change nothing.
- **Lost callbacks are recovered.** If no callback arrives, a background STK Query settles the payment. Daraja's sandbox allows about 30 requests a minute with a burst of three, so queries are spaced out and back off after a rejection. The status endpoint never waits on Safaricom.
- **"Still processing" is not "failed".** Safaricom sometimes sends result `4999` while a payment is in progress. Treating it as a failure would have closed payments that later succeed, so it is ignored.
- **Receipts are fixed records.** The business name, email and phone are copied onto the receipt when it is issued, so editing a profile never changes an old receipt. PDFs are generated on demand rather than stored, because free hosts wipe their disk on deploy.
- **Abuse protection.** Limits per IP and per phone number (at most three prompts to one number in ten minutes, so the app cannot be used to spam someone's phone), login throttling, and a per-account limit on password guesses. Behind Render's proxy chain, the correct client address was measured rather than assumed.
- **Money is stored as whole shillings,** with database constraints such as one successful payment per link.
- **Layered backend:** routes, validators, controllers, services, models. Routes only declare endpoints.
- **Small things that matter:** phone numbers normalised to Daraja's format and masked on receipts, user text escaped in emails, and every M-Pesa setting trimmed on load (a stray character in a pasted secret once broke callbacks).

## Project structure

```
backend/
  src/
    routes/        endpoints only
    validators/    Zod schemas
    controllers/   request in, response out
    services/      payment, receipt, email and M-Pesa logic
    models/        SQL, one file per table
    middleware/    auth, validation, rate limits, errors
    db/            schema and migrations
frontend/
  src/
    pages/         Login, Dashboard, NewLink, LinkDetail, Pay, Account ...
    components/    layout, tab bar, status chips, inputs
    styles/        design tokens, base and component styles
```

## Run it locally

You need Node.js 20 or newer, PostgreSQL, and a free [Daraja](https://developer.safaricom.co.ke) account with an app that has M-Pesa Express (STK Push) enabled.

```bash
git clone https://github.com/YOUR_USERNAME/mpesa-paylink.git
cd mpesa-paylink

# Database
createdb paylink
psql -d paylink -f backend/src/db/schema.sql

# Backend
cd backend
cp .env.example .env        # then fill in the values below
npm install
npm run dev

# Frontend (new terminal)
cd frontend
npm install
echo "VITE_API_URL=http://localhost:5000" > .env
npm run dev
```

Safaricom has to reach your callback from the internet, so while developing, expose the backend with a tunnel (for example `cloudflared tunnel --url http://localhost:5000`), set `MPESA_CALLBACK_URL` to `https://<tunnel-address>/api/payments/callback`, and restart the backend. The sandbox shortcode is `174379`, and the sandbox passkey is shown in the Daraja portal.

### Environment variables (backend)

| Variable                                                        | Purpose                                                |
| --------------------------------------------------------------- | ------------------------------------------------------ |
| `DATABASE_URL`                                                  | PostgreSQL connection string                           |
| `JWT_SECRET`, `JWT_EXPIRES_IN`                                  | Signing key and lifetime for login tokens              |
| `MPESA_ENV`                                                     | `sandbox` or `production`                              |
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`                   | Daraja app credentials                                 |
| `MPESA_SHORTCODE`, `MPESA_PASSKEY`                              | Daraja shortcode and passkey                           |
| `MPESA_CALLBACK_URL`                                            | Public address of `/api/payments/callback`             |
| `MPESA_CALLBACK_SECRET`                                         | Random secret appended to the callback path            |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Email for receipts (optional; skipped if unset)        |
| `FRONTEND_URL`                                                  | Allowed browser origin (CORS)                          |
| `TRUST_PROXY`                                                   | Number of proxies in front of the server in production |

## Deployment

The frontend is a static build on Vercel (with a rewrite so `/pay/:slug` works on refresh), the backend runs on Render, and the database is on Neon. On free plans the backend sleeps when idle, so the first request after a quiet period is slow. The status-query fallback exists partly for that case.

## Status and roadmap

Paylink works end to end on the Daraja **sandbox**. It was tested by hand against the sandbox and with scripted checks. It is not yet live with real money.

Next:

- Daraja Go-Live, with each business connecting its own paybill or till
- An automated test suite (phone handling, callback handling, rate limits)
- Receipts by WhatsApp, and a logo and brand colour on receipts
- Change email with verification, and sign out other devices on password change
- Shared rate limit counters (Redis) if it ever runs as more than one server
