<div align="center">
  <a href="https://github.com/EMWCCN/insy7314-2026-g1-insy7314-2026-hustlehub-plus-part1-st10449392">
    <img src="images/logo.png" alt="Logo" width="120" height="90">
  </a>

<h3 align="center">HustleHub+</h3>
  <p align="center">
    INSY7314 Repo for HustleHub+, a secure online marketplace
    <br />
    <br />
  </p>
</div>

## Team Members
<table>
  <tr>
    <td align="center"><img src="https://github.com/ST10449392.png" width="80"/></td>
    <td>
      <b>Mihir Jagdaw</b><br/>
      Student Number: 10449392<br/>
      <a href="https://github.com/ST10449392">@ST10449392</a>
    </td>
  </tr>
  <tr>
    <td align="center"><img src="https://github.com/AndreFourie12.png" width="80"/></td>
    <td>
      <b>Andre Fourie</b><br/>
      Student Number: 10438312<br/>
      <a href="https://github.com/AndreFourie12">@AndreFourie12</a>
    </td>
  </tr>
  <tr>
    <td align="center"><img src="https://github.com/Doingle.png" width="80"/></td>
    <td>
      <b>Dylan Jurgens</b><br/>
      Student Number: 10434135<br/>
      <a href="https://github.com/Doingle">@Doingle</a>
    </td>
  </tr>
</table>



## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Built With](#built-with)
4. [Repository Layout](#repository-layout)
5. [Getting Started](#getting-started)
6. [Using the App](#using-the-app)
7. [API Reference](#api-reference)
8. [Data Model](#data-model)
9. [Security Design](#security-design)
10. [Additional Security Features](#additional-security-features)
11. [Marketplace Features](#marketplace-features)
12. [Logging and Monitoring](#logging-and-monitoring)
13. [Testing](#testing)
14. [CI/CD Pipeline](#cicd-pipeline)
15. [Static Analysis](#static-analysis)
16. [Security Review](#security-review)
17. [Troubleshooting](#troubleshooting)
18. [Video Demonstration](#video-demonstration)
19. [References](#references)


## Project Overview
HustleHub+ is a freelance marketplace for South Africa. Freelancers publish gigs with up to three pricing packages, and clients book them. Every booking creates a simulated payment (no real money moves), so freelancers get an income dashboard with an estimated South African income tax bill.

| Role | What they do |
|---|---|
| **Client** | Browses live gigs, books a package, views receipts, reports misleading gigs |
| **Freelancer** | Creates, edits and deletes gigs, sees bookings, income after the HustleHub+ cut, estimated tax and a monthly amount to set aside |
| **Admin** | Suspends or reinstates accounts, takes gigs down, reviews reports, sees every transaction and the platform cut. Cannot sign up through the app and must use two factor authentication |


The repository began as the Part 1 backend and now holds the whole system:

| Area | Contents |
|---|---|
| **Backend** | Node.js 22, Express 5, MongoDB (Mongoose) |
| **Frontend** | React 19 single page app (Vite) |
| **DevSecOps** | Docker Compose stack (MongoDB, API, nginx over HTTPS), GitHub Actions pipeline, Dependabot |
| **Tests** | 85 backend unit tests, 97 frontend tests, 5 Postman/Newman collections (337 requests) |


## Architecture
The system follows the MERN pattern. In Docker only the nginx container is reachable from outside: it ends TLS, serves the built React app and forwards `/api` to the Express API on the internal network, which talks to MongoDB (never published to the host). Two optional outbound calls exist, both made by the server only: exchange rates (freecurrencyapi.com) and log shipping (Better Stack). Without Docker, Vite serves the UI on port 5173 and proxies `/api` to the API, or Express serves the built UI itself.

Every request passes through the same layers before it reaches business logic:
 
`logging → security headers and CORS → JSON parser (10 kb) → reject $ and prototype keys → rate limiter → requireAuth → requireRole → validate (strict Zod schemas, HTML stripped) → controller → service → model`

The order of the per route steps varies slightly (a login is rate limited before it is validated, for example), and any error ends in one errorHandler. The backend is layered so each part has one job: routes wire endpoints to middleware, controllers handle request and response, services hold the business rules and ownership checks, and models talk to MongoDB.



## Built With
 
* [![JavaScript][JavaScript.js]][JavaScript-url]
* [![Node.js][Node.js]][Node-url]
* [![Express.js][Express.js]][Express-url]
* [![MongoDB][MongoDB.com]][MongoDB-url]
* [![React][React.dev]][React-url]
* [![Vite][Vite.dev]][Vite-url]
* [![Docker][Docker.com]][Docker-url]
* [![Nginx][Nginx.org]][Nginx-url]
* [![GitHub Actions][GitHubActions.com]][GitHubActions-url]
* [![Postman][Postman.com]][Postman-url]
* [![Helmet][Helmet.js]][Helmet-url]
* [![Zod][Zod.dev]][Zod-url]
* [![CORS][CORS.js]][CORS-url]

| Layer | Libraries |
|---|---|
| **Backend** | Express 5, Mongoose 9, `argon2`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `zod`, `sanitize-html`, `pino`, `dotenv` |
| **Frontend** | React 19, React Router 7, Vite, `lucide-react`, `qrcode-generator` (draws the 2FA QR code in the browser) |
| **Testing and tooling** | Node's test runner, Newman, Vitest, React Testing Library, ESLint (with `eslint-plugin-security`), Semgrep |
| **Infrastructure** | Docker Compose, MongoDB 7, nginx, GitHub Actions, Dependabot |

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Getting Started
 
**Prerequisites:** Node.js 22 and npm; MongoDB running locally or an Atlas URI (not needed for Docker); `openssl` only for local HTTPS; Docker Desktop only for Option C.
 
### Option A: local development
Two terminals: the API on port 3000 and Vite on port 5173.
 
1. **Install:** `cd backend && npm install`, then `cd ../frontend && npm install`.
2. **Configure the API.** In `backend/`, run `cp .env.example .env`, then generate two secrets with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste them into `JWT_SECRET` and `TOTP_ENCRYPTION_KEY` (exactly 64 hex characters). Check `MONGODB_URI`.
3. **HTTPS or HTTP.** `.env.example` has `USE_HTTPS=true`, which needs `key.pem` and `cert.pem` in `backend/`:
```bash
   # macOS, Linux, Git Bash (on Windows Git Bash, prefix with MSYS_NO_PATHCONV=1 if you get a subject name error)
   openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 365 -nodes -subj "/CN=localhost"
```
   The files are git ignored, so every developer generates their own. To skip HTTPS, set `USE_HTTPS=false` and create `frontend/.env.local` containing `VITE_PROXY_TARGET=http://localhost:3000`. The browser warns about the self signed certificate, which is expected locally.
4. **Start the API:** `npm run dev`, then check `curl -k https://localhost:3000/api/health` (expect `{"message":"HustleHub+ API running","status":"ok"}`).
5. **Create the admin.** Admins cannot sign up. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, then run `npm run seed:admin` (safe to repeat). The admin is taken through 2FA setup on first login.
6. **Optional demo data (development only).** Set `DEMO_PASSWORD` (12 to 72 characters) and run `npm run seed:demo`. It loads 23 users, 23 gigs, 22 bookings and 2 reports, and refuses to run when `NODE_ENV=production`. Add `-- --reset` to reload it or `-- --dry-run` to validate without a database.
7. **Start the frontend:** in `frontend/`, run `npm run dev` and open `http://localhost:5173`. Start the API first, because the frontend always talks to the real API.
 
### Option B: the built app served by Express
Runs the real interface under the real Content Security Policy from one address:
```bash
cd frontend && npm run build
cd ../backend && npm start
```
Express detects `frontend/dist` and serves the app from one origin. Set `SERVE_FRONTEND=false` to turn this off.
 
### Option C: the whole stack with Docker
```bash
cp .env.example .env        # fill in the secrets, the file explains how to generate each one
docker compose up --build -d --wait
docker compose exec api npm run seed:admin
```
Open `https://localhost:8443` (accept the self signed certificate, or mount your own at `/etc/nginx/certs`). Compose refuses to start if `MONGO_USER`, `MONGO_PASSWORD`, `JWT_SECRET` or `TOTP_ENCRYPTION_KEY` is missing.
 
| Service | Reachable from |
|---|---|
| `web` (nginx: TLS, React app, proxies `/api`) | Your machine, on 8443 (HTTPS) and 8080 (redirects to HTTPS) |
| `api` (Express, runs as the unprivileged `node` user) | The compose network only |
| `mongo` (MongoDB 7 with a root login) | The compose network only |
 
Demo data is not loaded in Docker (the API runs with `NODE_ENV=production`), so register accounts through the app. Check the stack with `bash scripts/docker-smoke.sh`. Stop it with `docker compose down` (add `-v` to delete the database).
 
### Configuration reference
Templates are `backend/.env.example` and, for Docker, the root `.env.example`. All `.env` files are git ignored.
 
| Variable | Default | Purpose |
|---|---|---|
| `PORT`, `USE_HTTPS` | `3000`, `true` | Listening port, and whether to serve HTTPS from `key.pem` and `cert.pem` |
| `MONGODB_URI` | **required** | MongoDB connection string |
| `JWT_SECRET` | **required** | Signs session tokens (32 or more random characters). Checked at startup |
| `TOTP_ENCRYPTION_KEY` | derived outside production | Encrypts 2FA secrets. 64 hex characters, **required in production** |
| `TWO_FACTOR_REQUIRED_ROLES` | `admin` | Roles that must use 2FA |
| `NODE_ENV` | unset | `production` enables HSTS and makes unsafe settings stop the server |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Origins allowed by CORS |
| `TRUST_PROXY` | unset | Number of proxies in front of the API (`1` in Docker) |
| `LOCKOUT_MAX_ATTEMPTS`, `LOCKOUT_MINUTES` | `5`, `15` | Account lockout |
| `RATE_LIMIT_*` | see [Rate limiting](#rate-limiting) | Per IP limits and window lengths |
| `FREECURRENCY_API_KEY` | unset | Enables exchange rates (without it prices stay in rand) |
| `LOG_LEVEL`, `BETTERSTACK_SOURCE_TOKEN`, `BETTERSTACK_INGESTING_HOST` | `info`, unset | Log level and optional cloud logging |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_PASSWORD` | none | Used by the seed scripts |
| `CSP_IMG_SRC`, `CSP_REPORT_ONLY` | https images, `false` | Allowed image hosts, and a debug mode that logs CSP violations instead of blocking |
| `MONGO_USER`, `MONGO_PASSWORD` | Docker only | MongoDB root login (letters and numbers only) |
| `PUBLIC_HOST`, `PUBLIC_HTTPS_PORT`, `PUBLIC_HTTP_PORT` | `localhost`, `8443`, `8080` | Docker: the public address, used for the HTTP to HTTPS redirect and CORS |
| `VITE_API_URL`, `VITE_PROXY_TARGET`, `VITE_IDLE_TIMEOUT_MINUTES` | `/api`, `https://localhost:3000`, `15` | Frontend build settings |
 
### npm scripts
| `backend/` | Purpose | `frontend/` | Purpose |
|---|---|---|---|
| `npm run dev` / `npm start` | Start the API (nodemon / node) | `npm run dev` | Vite dev server |
| `npm run seed:admin` / `seed:demo` | Create the admin / load demo data | `npm run build` | Production build |
| `npm run test:unit` | Unit tests, no database needed | `npm test` | Vitest, run once |
| `npm run test:api` | Newman: all five suites against a throwaway server and database | `npm run lint` | ESLint |
| `npm run lint` | ESLint with the security plugin | | |
| `npm run log:test` | Send one test event to Better Stack | | |
 
## Using the App
 
| Role | Pages | What you can do |
|---|---|---|
| Everyone | `/login`, `/register` | Sign up as a client or freelancer (password strength meter), sign in, enter the 2FA code |
| Client | `/explore`, `/bookings` | Browse a feed of live gigs (categories, search, detail drawer), book a package, see bookings and receipts, report a gig |
| Freelancer | `/freelancer/gigs`, `/freelancer/gigs/new`, `/freelancer/income` | Create, edit and delete gigs (live preview of the feed card), then see the income and tax dashboard and bookings received |
| Admin | `/admin/users`, `/admin/gigs`, `/admin/transactions` | Suspend or reinstate accounts, review reports, take gigs down, see every payment and the platform cut |
| Signed in | Account menu | Turn 2FA on or off, choose the display currency, log out |
 
The route guards only keep people out of pages that are not theirs: **the API enforces the same rules**. A "session ended" dialog appears on a `401` or after 15 minutes idle, rate limits show a "try again in N seconds" countdown, and a server error shows an `ERR-xxxx` reference that support can find in the logs.
 
> **API only for now:** completing or cancelling a booking (`PATCH /api/bookings/:id/status`) and unlocking an account (`POST /api/admin/users/:id/unlock`) are implemented and tested, but have no button in the UI yet.
 
## API Reference
All routes are under `/api`, use JSON, and money is in **whole cents** (ZAR). "Session" means an `Authorization: Bearer <token>` header.
 
| Endpoint | Who | Limit* | Notes |
|---|---|---|---|
| `GET /health` | Anyone | none | Liveness check |
| `POST /auth/register` | Anyone | 10 | `fullName`, `email`, `password`, optional `accountType` (`client` or `freelancer`). `409` if taken |
| `POST /auth/login` | Anyone | 10 failed | Returns a session `token`, or a pending token when 2FA applies. Same `401` for a wrong email or password |
| `GET /auth/me` | Session | | The signed in user |
| `GET /auth/2fa`, `POST /auth/2fa/setup` | Session or setup token | | 2FA status, and a new secret (shown once) |
| `POST /auth/2fa/enable`, `/verify`, `/disable` | Session or pending token | 5 | Code required. Disable also needs the password |
| `GET /gigs`, `GET /gigs/:id` | Any role | | Live gigs (`q`, `category`, `page`, `pageSize`). Hidden gigs return `404` |
| `GET /gigs/mine`, `POST /gigs`, `PATCH /gigs/:id`, `DELETE /gigs/:id` | Freelancer (owner) | 30 writes | Soft delete |
| `POST /gigs/:id/reports` | Client or freelancer | 10 | One open report per person per gig |
| `POST /bookings` | Client | 20 | `gigId`, `packageId`, `startDate`, `brief`, optional `phone` |
| `GET /bookings/mine` | Client | | Own bookings with receipts |
| `GET /bookings/received`, `GET /bookings/income/tax` | Freelancer | | Bookings on your gigs with an income summary, and the [tax estimate](#tax-estimation) |
| `GET /bookings/:id` | Client, freelancer or admin on it | | Anyone else gets `404` |
| `PATCH /bookings/:id/status` | Client or freelancer on it | 30 | `completed` or `cancelled` |
| `GET /currency/rates`, `PUT /currency/preference` | Any role | 60, 20 | [Display currency](#display-currency) |
| `/admin/users`, `/admin/users/:id`, `/admin/users/:id/unlock`, `/admin/transactions`, `/admin/gigs`, `/admin/reports` | Admin | | See [Admin API](#admin-api) |
 
\*Per IP address per 15 minutes.
 
| Status | Meaning |
|---|---|
| `400` | Invalid input. Body is `{ "error", "details": [...] }`, or "Request contains disallowed keys" |
| `401` / `403` | No or bad token / wrong role, suspended account or not the owner of a visible resource |
| `404` | Missing, or private and not yours (the same answer, so ids cannot be probed) |
| `409` | Conflict (duplicate email, duplicate report, booking already finished) |
| `413` / `429` | Body over 10 kb / rate limited or locked, with `retryAfterSeconds` and a `Retry-After` header |
| `500` | `{ "error": "Something went wrong...", "requestId" }`. The stack trace stays in the log |
 
## Data Model
MongoDB through Mongoose, with money in whole cents.
 
| Collection | Key fields and rules |
|---|---|
| **users** | `fullName`, `email` (unique), `passwordHash`, `role`, `status`, `preferredCurrency`, `twoFactor`. The hash and 2FA secret are `select: false`, so they never reach a response |
| **gigs** | `freelancer`, `title`, `category`, `description`, `tags`, `images` (https only), `packages` (1 to 3), `status` (`draft`, `live`, `removed`, `deleted`) |
| **bookings** | `reference`, `gig`, `client`, `freelancer`, `price`, `startDate`, `brief`, `status`. Stores a snapshot of the gig and package, so later edits never rewrite history |
| **transactions** | One per booking (unique index): `amount`, `platformCutPercent`, `platformCutAmount`, `freelancerEarnings`, `status`. Money fields are immutable |
| **reports** | `gig`, `reporter`, `reason`, `status`. A partial unique index allows one open report per person per gig |
| **loginattempts** | Failed attempts per email address, with a TTL index so old failures expire |
 
## Security Design
Every request is treated as hostile until it has passed several independent checks, so a mistake in one layer is caught by the next. Each control below states what it does and why it matters for HustleHub+. The [Security Review](#security-review) maps threats to these controls.
 
### Passwords and sessions
**Argon2id hashing** (`utils/password.js`). Passwords are never stored or logged in plain text. Argon2id is memory hard (each guess costs RAM as well as CPU) and salted per password, so an attacker who steals the user collection cannot cheaply crack it on GPUs, and identical passwords never share a hash. The project first used bcrypt and switched after comparing it with scrypt and PBKDF2, because bcrypt has no memory hardness and Argon2id is OWASP's first recommendation.
 
**Login** (`POST /api/auth/login`) is built not to leak anything:
* A wrong password and an unregistered email return the **same** `401`, with the same timing, because an unknown address is checked against a dummy hash.
* [Account lockout](#account-lockout) is checked first, and a suspended account is refused only **after** the password is verified, so neither response reveals whether an account exists.
**JWT sessions.** The API keeps no session store: each request proves who it is with a signed token.
 
| Token | Lifetime | Signed with | Accepted by |
|---|---|---|---|
| **Session** (`id`, `role`) | 1 hour | `JWT_SECRET`, HS256 only | `requireAuth` on every protected route |
| **Pending** (2FA step, `purpose: mfa_pending`) | 5 minutes | A separate key derived from `JWT_SECRET` | Only the 2FA routes |
 
`requireAuth` first verifies the signature and expiry (so forged tokens never reach the database), refuses any token carrying a `purpose` claim (a half finished login can never act as a full one), then **reloads the user from MongoDB**. Role and status come from the database, never the token, so editing a token to say `admin` achieves nothing, and a suspended or demoted account loses access on its next request instead of when the token expires. Only HS256 is accepted, so `alg: none` or algorithm swapping fails.
 
### Roles and access control
Every account has one role, re-checked on **every** request.
 
| Role | Can do | Cannot do |
|---|---|---|
| **client** | Browse gigs, book, view and cancel own bookings, report a gig | Create gigs, see income, reach `/api/admin` |
| **freelancer** | Manage own gigs, see bookings on them and income, report others' gigs | Book gigs, touch anyone else's gig, reach `/api/admin` |
| **admin** | Manage users, gigs, reports and transactions | Be created through sign-up, or be suspended through the API |
 
* `requireRole(...)` sits in front of every protected route (`403` for the wrong role, `401` without a valid token).
* **Ownership is checked in the service layer**, not only in the route. Someone else's live gig returns `403`; drafts and other people's bookings return `404`, so ids cannot be used to find out what exists.
* `adminRoutes.js` applies `requireAuth` and `requireRole('admin')` once for the whole router, so any route added there later is admin only by default.
* The sign-up schema accepts only `client` and `freelancer`, and the service checks again. Admins are created with `npm run seed:admin`.
### Input validation, sanitisation and error handling
Every request body, query and URL parameter is checked before it reaches a controller:
* **Strict Zod schemas** (`z.strictObject`) check shape and type and **reject unknown fields**, which prevents mass assignment (`role: "admin"`, `price`, `platformCut` are refused). Because `password` must be a string, `{"password": {"$ne": null}}` fails outright.
* **Operator and prototype keys are rejected** by a global middleware: any key containing `$` or `.`, or named `__proto__`, `constructor` or `prototype`, or nesting deeper than 10 levels, returns `400`. This blocks NoSQL operator injection and prototype pollution. It is custom because `express-mongo-sanitize` rewrites `req.query`, which crashes on Express 5.
* **HTML is stripped from free text** with `sanitize-html` before length checks, and `<script>` and `<style>` content is dropped completely. React also escapes everything it renders, so the two layers cover each other. Emails and passwords are never altered.
* **Bodies are capped at 10 kb** (`413` before any parsing).
* **Errors are controlled.** `AppError` carries a status for expected failures, `notFoundHandler` turns unknown routes into a clean `404`, and `errorHandler` sends the client only a short message (plus a `requestId` for server faults). Stack traces, file paths and database errors stay in the server log.
### Security headers and Content Security Policy
[Helmet](https://helmetjs.github.io/) is the first middleware, so **every** response carries the headers, including errors, `404`s and `429`s.
 
| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `connect-src 'self'`, `img-src 'self' data: https:`, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`. No `unsafe-inline` or `unsafe-eval` |
| `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` | `nosniff`, `DENY`, `no-referrer` |
| `Permissions-Policy`, `Cross-Origin-*-Policy` | Camera, microphone, geolocation, payment and USB disabled; `same-site` and `same-origin` |
| `Cache-Control` | `no-store` on `/api`, so personal and financial data is never cached |
| `Strict-Transport-Security` | 1 year, production only (it applies per host, so sending it from `localhost` would break other local ports) |
 
**CORS** allows only the origins in `FRONTEND_ORIGIN` and uses no cookies, so a bearer token cannot be attached by a foreign site (which also removes CSRF). The built React app is served under this same policy, and it was checked in a real browser as each role, with deliberate injection attempts (inline script, `onerror` handler, `style=""` attribute, third party script, `eval`, a `fetch` to another site) all blocked. The session token lives in `sessionStorage`, which injected script could read, so the strict CSP is the main defence against that.
 
### HTTPS
The API runs over HTTPS with a locally generated certificate (`USE_HTTPS=true`, see [Getting Started](#option-a-local-development)); in Docker, nginx ends TLS 1.2 and 1.3. This matters because login sends a plain password and returns a token that grants full access for an hour: without TLS, anyone on the network path could read the password or capture the token and impersonate the user.
 
### Rate limiting
`express-rate-limit` limits sensitive endpoints per IP in 15 minute windows. A blocked request gets `429` with `retryAfterSeconds` and a `Retry-After` header.
 
| Endpoint | Default | Variable |
|---|---|---|
| Register | 10 | `RATE_LIMIT_REGISTER_MAX` |
| Login (**failed attempts only**, so real users are never locked out by typing correctly) | 10 | `RATE_LIMIT_LOGIN_MAX` |
| 2FA enable, verify, disable | 5 | `RATE_LIMIT_2FA_MAX` |
| Create booking / change booking status | 20 / 30 | `RATE_LIMIT_BOOKING_MAX`, `RATE_LIMIT_BOOKING_UPDATE_MAX` |
| Gig create, edit, delete | 30 | `RATE_LIMIT_GIG_WRITE_MAX` |
| Report a gig | 10 | `RATE_LIMIT_REPORT_MAX` |
| Currency rates / preference | 60 / 20 | `RATE_LIMIT_CURRENCY_MAX`, `RATE_LIMIT_CURRENCY_PREF_MAX` |
 
Counters are held in memory, so they reset on restart and are not shared between instances (Redis would be the next step).
 
## Additional Security Features
Beyond the minimum requirements, these controls are implemented, tested and documented:
 
### Two factor authentication (TOTP)
Accounts can add a time based one time code from an authenticator app. **Admins must use it** (`TWO_FACTOR_REQUIRED_ROLES`) and cannot turn it off.
* **Setup:** `POST /api/auth/2fa/setup` returns a secret once with an `otpauth://` link; the browser draws the QR code itself, so the secret is never sent to an outside QR service. `/enable` switches 2FA on only after a valid code, proving the app works.
* **Login:** the right password then returns `twoFactorRequired` and a pending token, and only `POST /api/auth/2fa/verify` with a valid code returns the session token. An admin without 2FA gets a pending token that can only complete setup.
* **Code protection:** one step (30 seconds) of clock drift is accepted; each code works **once** (the last used step is stored, so a captured code cannot be replayed); five wrong codes pause code entry for that account for 15 minutes, which also covers attackers spreading guesses across many IPs; disabling needs both the password and a current code.
* **Secret storage:** encrypted with AES-256-GCM (16 byte tag enforced) using `TOTP_ENCRYPTION_KEY`, excluded from every query by default and never logged.
* **Why:** a password alone is one point of failure for accounts that hold income data, and admins can read every transaction. Reused breached passwords are the most common way in, and a second factor makes them useless.
* **Limits:** sessions are stateless, so enabling 2FA does not end sessions already open (they expire within the hour), and there are no backup codes.
### Account lockout
Five wrong passwords for one email address lock that address for 15 minutes (`LOCKOUT_MAX_ATTEMPTS`, `LOCKOUT_MINUTES`), even for the right password.
* Attempts are counted **per email in their own collection**, so an unregistered address locks exactly like a real one, with an identical `429` answer. An attacker cannot learn which addresses exist.
* While locked, the password is **not checked at all**, so a guesser cannot learn that a guess was right. A correct login clears the count, and old failures expire through a TTL index.
* An admin sees `locked` in the user list and can end a lockout with `POST /api/admin/users/:id/unlock`.
* Trade-off: someone who knows an email can lock it for 15 minutes. That is short, rate limited and admin reversible, and it is preferable to unlimited guessing.
### Password policy
On top of the 8 to 72 character rule, registration refuses (with a message naming the problem): passwords on an offline common list (`password123`), common passwords with digits or symbols added (`Password1!`), passwords containing the email name or a word of the full name (4 or more letters), and passwords with fewer than 5 different characters. Long passphrases are accepted.
 
### Startup checks and secrets
* `JWT_SECRET` is validated at startup: missing, a placeholder (`replace_with...`, `secret`, `changeme`), shorter than 32 characters or fewer than 8 different characters. In production the server **refuses to start**; elsewhere it logs a `config.weak` warning. Without this, anyone who read the repository could forge an admin token.
* Secrets live only in git ignored `.env` files; `.env.example` holds placeholders, and CI creates a random throwaway `.env`. The exchange rate API key stays on the server.
### Container hardening
* Only the nginx container publishes ports; the API and database are internal, and MongoDB needs a login.
* Multi stage images with production dependencies only, the API runs as the unprivileged `node` user, secrets are never baked into images (`.dockerignore`), and both images have health checks that compose waits for.
* nginx ends TLS, hides its version, caps bodies at 1 MB, sends the same CSP and headers, and redirects HTTP to HTTPS using the configured `PUBLIC_HOST` (never the client's `Host` header, which would be an open redirect). It overwrites `X-Forwarded-For`, and the API trusts exactly one proxy (`TRUST_PROXY=1`), so rate limits work per client instead of per proxy.
### Frontend safeguards
No `innerHTML`, `dangerouslySetInnerHTML` or `eval`; automatic logout after 15 minutes idle; the pending 2FA token is held in React state only; post login redirects accept only paths inside the app; an error boundary shows a reference code instead of a blank page. Role guards are for usability only, since the API enforces every rule.
 
## Marketplace Features
 
### Gigs
Only freelancers can create, edit and delete gigs, and only their own.
 
| Field | Rule |
|---|---|
| `title`, `category` | 5 to 80 characters; one of design, development, writing, video-animation, music-audio, marketing, photography, tutoring |
| `description` | Up to 1 000 characters, **at least 30 to publish** |
| `tags`, `images` | Up to 5 tags; up to 3 `https` image links (the first is the cover) |
| `packages` | One to three, one per tier (basic, standard, premium), each with a price in cents (R50 to R100 000), delivery days, revisions and features |
| `status` | The owner can only choose `draft` or `live` |
 
* **The server decides what the client must not.** `sizeTier` follows the cheapest package, and the strict schema means a request cannot set `freelancer`, `sizeTier` or an admin only status.
* **Visibility.** Signed in users see live gigs from active freelancers. Suspending a freelancer hides their gigs and stops bookings and reports on them. A gig an admin removed cannot be edited or republished by its owner.
* **Search** is plain text on title and tags, with the term escaped before use, so it cannot be used for regular expression injection or ReDoS.
### Bookings and transactions
A client books a package with `POST /api/bookings`; each booking creates exactly one simulated transaction at the same moment.
 
* Only clients can book. The request carries ids, a start date (a real date between tomorrow and a year ahead) and a brief, and **never a price**: the server reads it from the stored gig, so nobody can pay R50 for a R5 000 package.
* Gigs that are drafts, deleted, removed or owned by a suspended freelancer return `404`.
* Each transaction stores its own copy of the platform cut, worked out on the server in whole cents (rounded half up):

| Order amount | Platform cut |
|---|---|
| Below R1 000 | 5% |
| R1 000 to R4 999.99 | 6% |
| R5 000 and above | 7% |
 
* The transaction model refuses a cut that does not match the rule or earnings that do not add up, and money fields are immutable once saved. Because the cut is a snapshot, later fee changes never rewrite past income or the admin report.
* A single local MongoDB has no multi document transactions, so the service validates both records before writing either, and deletes the booking again if the transaction save fails. A booking never exists without its payment record.
* `GET /api/bookings/mine` and `GET /api/bookings/:id` are limited to the people on the booking (admins can view any); everyone else gets `404`.
**Completing and cancelling** (`PATCH /api/bookings/:id/status`):
 
| Rule | Answer when broken |
|---|---|
| Only the client or freelancer on the booking can change it | `404` |
| Only the freelancer can mark it `completed` | `403` |
| Only a `confirmed` booking can change, once. Completed and cancelled are final (applied as a conditional update, so racing requests cannot both succeed) | `409` |
| A client can cancel only before the start date; a freelancer can cancel at any time | `409` |
 
Cancelling refunds the simulated payment (`paid_simulated` becomes `refunded_simulated`). Refunded transactions stay listed but are excluded from every income and tax total.
 
**Freelancer income.** `GET /api/bookings/received` returns the bookings on a freelancer's gigs plus a `summary` computed by the database over paid transactions: gross, platform cut, earned, earned this month and paid count.
 
### Admin API
All routes need an admin session. Responses never include password hashes, and emails are masked (`jan••••@example.com`).
 
| Endpoint | Purpose |
|---|---|
| `GET /api/admin/users` | List accounts (`q`, `role`, `status`, `page`, `pageSize`), including whether each is `locked` |
| `PATCH /api/admin/users/:id` | Suspend or reinstate (admins cannot be suspended) |
| `POST /api/admin/users/:id/unlock` | End an account lockout early |
| `GET /api/admin/transactions` | Every transaction with its cut, plus totals (volume, cut, earnings, by tier) |
| `GET /api/admin/gigs`, `DELETE /api/admin/gigs/:id` | List every gig; take one down (reports closed, bookings untouched) |
| `GET /api/admin/reports`, `POST /api/admin/reports/:id/dismiss` | Review and dismiss reports |
 
### Tax estimation
`GET /api/bookings/income/tax` (freelancers only, optional `?taxYear=2027`) tells a freelancer roughly what their earnings will cost in tax, so they can set money aside. Amounts are whole cents.
 
**How the estimate is worked out**
1. **Income** is what the freelancer received: the total of *paid* bookings in the tax year after the HustleHub+ cut. A cancelled booking is refunded and drops out.
2. **Tax year:** 1 March to the end of February in South African time, named after the year it ends (1 March 2026 to 28 February 2027 is `2026/27`).
3. **Projection:** `projected year = earned so far × days in the year ÷ days passed`. R20 000 earned in the first 73 of 365 days projects to R100 000.
4. **Tax** on the projection comes from the SARS brackets below, minus the **primary rebate of R17 820**, never below zero (so nothing is owed on the first R99 000).
5. **Set aside:** the yearly tax divided by 12 is the suggested monthly amount, and the share belonging to the days so far is the tax to date.

| Taxable income (R) | Tax (R) |
|---|---|
| up to 245 100 | 18% of taxable income |
| 245 101 to 383 100 | 44 118 + 26% above 245 100 |
| 383 101 to 530 200 | 79 998 + 31% above 383 100 |
| 530 201 to 695 800 | 125 599 + 36% above 530 200 |
| 695 801 to 887 000 | 185 215 + 39% above 695 800 |
| 887 001 to 1 878 600 | 259 783 + 41% above 887 000 |
| 1 878 601 and above | 666 339 + 45% above 1 878 600 |
 
Source: SARS [rates of tax for individuals](https://www.sars.gov.za/tax-rates/income-tax/rates-of-tax-for-individuals/) (2027 tax year). The rates are data in `backend/src/config/taxTables.js`, so a new tax year is a new entry, not a code change.
 
**Worked example, a full year of R300 000:** 44 118 + 26% × (300 000 − 245 100) = 58 392, less the 17 820 rebate gives **R40 572** a year (13.5% effective).
 
**Response fields:** `taxYear`, `taxYearLabel`, `periodStart`, `periodEnd`, `daysElapsed`, `daysInYear`, `paidBookings`, `grossBookings`, `platformCut`, `earnedToDate`, `projectedAnnualIncome`, `estimatedAnnualTax`, `estimatedTaxToDate`, `suggestedMonthlySetAside`, `effectiveRatePercent`, `marginalRatePercent`, `rebate`, `taxThreshold`, `belowThreshold`, `monthly` (twelve months, March to February), `assumptions` and `disclaimer`.
 
**What it does not do.** It is an estimate and says so in every answer. It assumes the freelancer is under 65 and ignores other income, deductions, medical credits and provisional tax. Early in a tax year a few bookings change the projection a lot.
 
**The dashboard** sits at the top of **Bookings & income**: four summary cards (earned so far, projected for the year, estimated tax, monthly set-aside), earnings by month, and a split of where the money goes (HustleHub+ fee, tax to set aside, what the freelancer keeps). It is drawn in plain SVG with no chart library, so it works under the strict CSP, every bar has its amount written next to it, and a hidden table gives screen readers the same numbers. If the estimate fails to load, a *Try again* button appears and the bookings table below still works.
 
### Display currency
Gigs are **priced and charged in rand**; other currencies are for display only, and the server never accepts a converted amount.
* `PUT /api/currency/preference` saves one of 28 allowlisted currencies (strict schema, so nothing else can ride along).
* `GET /api/currency/rates` returns rates fetched **by the server** from freecurrencyapi.com, so the key never reaches the browser. The provider is treated as untrusted: fixed address, 5 second timeout, no redirects, JSON under 16 KB, every rate range checked.
* One shared cache refreshes at most hourly and serves the last good rates for up to 24 hours (`stale: true`) if the provider fails. Without `FREECURRENCY_API_KEY` the endpoint answers `503` and the app simply shows rand.
* Money actually charged is always shown in rand first, with the converted figure underneath; feed prices are marked approximate (`≈`).
## Logging and Monitoring
Every important event is **one JSON line** (pino), so it can be searched, counted and alerted on instead of read by eye. Lines go to the console (`docker compose logs -f api`) and, when configured, to **Better Stack Logs**, a cloud platform, so the evidence survives a deleted container.
 
```json
{"level":"warn","time":"2026-11-06T11:19:38.653Z","service":"hustlehub-api","requestId":"bf54ee90","ip":"172.20.0.1","event":"auth.account.locked","email":"gho••••@example.com","lockedUntil":"2026-11-06T11:34:38.640Z","maxAttempts":5}
```
 
| Event | Logged when | Why it matters |
|---|---|---|
| `http.request`, `http.client_error`, `http.server_error` | Every request (method, path, status, duration, user); errors with the `requestId` shown to the user | The baseline: a jump in 401s, 404s or 5xx shows scanning, an attack or a bug. Support finds a failure from the reference a user quotes |
| `auth.register`, `auth.login.success`, `auth.login.failed`, `auth.login.suspended` | Every sign-up and login outcome (a failure says why, the caller is never told) | Brute force and credential stuffing show as many failures from one address or for one account |
| `auth.account.locked`, `auth.login.blocked`, `auth.2fa.failed`, `auth.2fa.locked` | Lockouts and wrong 2FA codes | Proves the controls work and shows who is being targeted |
| `auth.2fa.enabled`, `auth.2fa.disabled` | 2FA changes | Someone turning 2FA off is a sign of account takeover |
| `auth.token.rejected`, `auth.access.suspended` | Forged, expired or half finished tokens; suspended accounts still using a token | Stolen tokens and attempts to skip the second factor |
| `security.access_denied`, `security.rate_limited` | A role or ownership check failed; a limiter refused a request | Privilege escalation, id guessing and floods are blocked by the controls, and this is where you see them |
| `booking.created`, `booking.status_changed` | A booking is made, completed or cancelled, and by whom | The business audit trail for disputes |
| `transaction.recorded`, `transaction.refunded`, `transaction.failed` | A simulated payment is recorded with its cut, refunded, or failed and rolled back | The money trail: totals reconcile against the admin report and a failure is never silent |
| `admin.action` | An admin suspends, unlocks, removes a gig or dismisses a report | Audit trail for the most powerful role |
| `server.*`, `config.weak`, `currency.provider` | Start, stop, unsafe configuration, a failing third party | Availability and configuration problems |
 
Inside a request every line also carries the `requestId` (returned as the `X-Request-Id` header) and the client `ip`, so all lines for one request can be found together.
 
**Never logged:** passwords and hashes, session and pending tokens, 2FA secrets and codes, `Authorization` headers, request and response bodies, and query strings. Emails are masked, and any field named `password`, `token`, `secret` or `authorization` is replaced with `[redacted]` as a safety net. IP addresses are logged because they make an attack traceable, so access to the platform should be limited to the team.
 
**Judging the controls from the logs:** `auth.account.locked` after five failures shows the lockout working, `security.access_denied` shows a client blocked from an admin route, and `auth.token.rejected` with `pending_token_used_as_session` shows the 2FA bypass being refused. Useful alerts: several `auth.account.locked` in ten minutes, any `level:error`, any `pending_token_used_as_session`, a spike in `security.rate_limited`, any `transaction.failed`.
 
**Setting up Better Stack:** create a free source at [betterstack.com/logs](https://betterstack.com/logs), copy its token and ingesting host into `.env` as `BETTERSTACK_SOURCE_TOKEN` and `BETTERSTACK_INGESTING_HOST`, then check with `npm run log:test` in `backend/` and watch the live tail. Without them the API logs to the console only. Shipping never slows or breaks the API: lines are batched, failed sends are retried, the oldest lines are dropped if the platform stays down, and the last lines are flushed on shutdown.
 
## Testing
 
| Layer | Command | Count | Needs |
|---|---|---|---|
| Backend unit tests | `cd backend && npm run test:unit` | 85 tests, 11 files | Nothing (no database or server) |
| API tests (Newman) | `cd backend && npm run test:api` | 5 suites, 337 requests | MongoDB running |
| Frontend tests (Vitest) | `cd frontend && npm test` | 97 tests, 16 files | Nothing |
 
All three run in the [CI pipeline](#cicd-pipeline).
 
**Backend unit tests** cover: token validation (session, pending, forged, unsigned, expired and wrong algorithm tokens), the lockout login flow (including proof that a locked account's password is never checked), every password rule, AES-GCM encryption and tampering, startup secret validation (using real server processes), log redaction and the Better Stack shipper, the tax maths against hand worked values (every bracket edge, tax year boundaries, leap years), and `TRUST_PROXY`.
 
**Frontend tests** use React Testing Library and jsdom: the API client (error mapping, `Retry-After`, `401` handling), the cents to rand conversion, the fee rule, charts and income helpers, the login, register and 2FA screens, route guards, the gig editor, and the whole Income page against a fake API (including an error where the bookings table keeps working and *Try again* recovers).
 
**API tests (Postman and Newman).** `npm run test:api` starts its **own** server on port 3300 and a throwaway database, seeds an admin with a random password, runs every collection in [`postman/`](postman/), then drops the database, so it never touches real data. Reports (CLI, JSON, JUnit, HTML) go to `backend/reports/newman/`, and the exit code is non zero if one assertion fails. The functional suites open the rate limits wide so they can make dozens of requests; the limits themselves are tested separately.
 
| Suite | Requests | What it proves |
|---|---|---|
| `part1-auth` | 119 | Registration (valid and invalid, including `accountType: "admin"`), login, `/me` with bad tokens, NoSQL and prototype injection, oversized bodies, gigs, price tampering, booking ownership, 2FA with codes generated inside Postman |
| `admin-rbac-security` | 133 | Role denials on every admin route, token tampering, half finished 2FA tokens, suspension, password policy and lockout, platform cut calculations, reports and takedowns, refunds, security headers, CSP, CORS, error handling |
| `currency` | 38 | Authentication required, rates endpoint, saving a preference, strict input rejection, nothing leaked from the provider |
| `tax` | 24 | Exact money from real bookings; tax **recalculated inside Postman from an independent copy of the SARS table** and matched to the cent; freelancers only; refunds leave income |
| `rate-limiting` | 23 | Register, login and currency limits, successful logins not counted, the `429` body and headers (against a second server with low limits) |
 
To use Postman Desktop, import `postman/HustleHub.postman_collection.json` and `HustleHub.postman_environment.json`, pick **HustleHub+ Local**, start the API, and press **Run**. Every register request uses a unique email, so it can be re-run.
 
**Test evidence**
 
![Newman summary](images/newman-summary.png)
 
This Newman run predates the `tax` suite and the lockout tests, so it shows four suites (284 requests, 465 assertions, **0 failed**); `npm run test:api` regenerates it. The Postman Runner for the part 1 collection (158 tests, 0 errors) is in [`images/postman-runner-part1.png`](images/postman-runner-part1.png), more screenshots are in [`images/`](images/), and the frontend test runs are in [`FrontendTests/`](FrontendTests/TestsPassed.png).
 
## CI/CD Pipeline
[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push to `main` and every pull request into it. Nothing uses `continue-on-error`, so **any failing step turns the run red**.
 
| Job (runs in parallel) | What it runs | Fails when |
|---|---|---|
| **Backend** | `npm ci`, `npm run lint`, `npm run test:unit`, then `npm run test:api` (all five Newman collections against a real server and a MongoDB 7 service container) | A lint error, failing unit test, or one failed Newman assertion |
| **Frontend** | `npm ci`, `npm run lint`, `npm test`, `npm run build` | A lint error, failing test or a build that does not compile |
| **Static analysis and audit** | Semgrep and `npm audit` (see [Static Analysis](#static-analysis)) | Any Semgrep finding, or a high or critical production vulnerability |
| **Docker** | Writes a throwaway `.env` with random secrets, runs `docker compose up --build -d --wait`, then `scripts/docker-smoke.sh` | A container that does not build, become healthy or pass the smoke test |
 
The smoke test goes through nginx over HTTPS like a browser: health, HTTP to HTTPS redirect, security headers, register and login (so MongoDB is really used), admin login stopped until 2FA, and logs that contain the request, register and login events but never the password or full email. So the pipeline proves that **both Dockerfiles build and the whole stack works together**.
 
* **Fails loudly:** Semgrep `--error`, `npm audit --audit-level=high`, `docker compose up --wait`, and Newman exiting non zero.
* **Least privilege:** `permissions: contents: read`, and the only secrets are random values created inside the Docker job and discarded with the runner.
* **Pinned actions:** every third party action is pinned to a full commit SHA, because a tag can be moved to malicious code after review.
* **Reports kept:** Newman and Semgrep results are uploaded as artifacts (`newman-reports`, `static-analysis-results`) even when a step fails.
* **Updates are tested:** [`dependabot.yml`](.github/dependabot.yml) opens weekly pull requests for npm, Docker base images and Actions, with a 7 day cooldown so a freshly published (possibly hijacked) version is not adopted straight away.
**The pipeline catching a real mistake.** One pull request was merged with an out of date `backend/package.json` missing the `lint` script and the `pino` dependency. The Backend job stopped with `Missing script: lint` and the Docker job with `Cannot find module 'pino'` (the API container crashed and never became healthy). `package.json` was corrected and the next run was green. A local run had not caught it because `node_modules` still had the package, which is exactly what a clean `npm ci` in CI is for.
 
**Run the same checks locally:**
```bash
cd backend && npm ci && npm run lint && npm run test:unit && npm run test:api
cd ../frontend && npm ci && npm run lint && npm test && npm run build
cd .. && docker compose up --build -d --wait && bash scripts/docker-smoke.sh
```
 
## Static Analysis
Static analysis reads the code without running it and flags dangerous patterns. It runs in the pipeline and fails the build on a finding, so a security problem cannot be merged unnoticed.
 
| Tool | Checks | Fails the build when |
|---|---|---|
| **Semgrep** (`p/javascript`, `p/nodejs`, `p/owasp-top-ten`, `p/dockerfile`) | Injection, unsafe crypto, insecure Express and Node patterns, insecure Dockerfile and nginx configuration, across the whole repository | There is **any** finding |
| **ESLint** + `eslint-plugin-security` | ReDoS, `eval`, `child_process`, object key injection, timing unsafe comparisons (React hooks rules in the frontend) | A lint error |
| **`npm audit`** | Known vulnerabilities in production dependencies of both apps | A high or critical vulnerability |
 
Semgrep was chosen because it is free for private repositories, understands JavaScript, Node and Docker, and needs no account (GitHub CodeQL on a private repository needs a paid plan).
 
**Results.** Semgrep passes on `main` with **zero findings**, and `npm audit --omit=dev` reports **0 vulnerabilities** for both apps. Both are saved on every run as the `static-analysis-results` artifact (`semgrep.sarif` and `semgrep.txt`). Four moderate advisories remain in the frontend's **development** tooling (Vite and Vitest), which is not part of the built site or the Docker image.
 
**What the first scans found, and the fix.** Each finding was fixed at its cause and verified by re-running the tests, not silenced.
 
| Finding | Why it matters | Fix |
|---|---|---|
| 8 vulnerable backend dependencies (1 critical in `proxy-addr`, 2 high) and 6 in the frontend (2 high) | `proxy-addr` decides which client IP the rate limiter and logs see; `body-parser` reads every request | `npm audit fix`, then all tests and Newman re-run. Both apps now report 0 |
| AES-GCM decryption without a fixed authentication tag length (`secretBox.js`) | A shortened tag makes a forged ciphertext far easier to pass off as genuine | Tag fixed at 16 bytes and its length checked before decrypting; unit test for a shortened tag |
| nginx used `$host` in a redirect | `$host` comes from the client's `Host` header, so a crafted request could bounce users to another site | Redirect uses the configured `PUBLIC_HOST` |
| Actions referenced by tag (`@v4`) | A tag can be moved to different code after review | Pinned to commit SHAs, with Dependabot proposing updates |
| No quarantine on new dependency versions | A package published minutes ago by a hijacked account would be proposed at once | Dependabot `cooldown` of 7 days |
 
**Run it yourself:**
```bash
pip install semgrep
semgrep scan --config p/javascript --config p/nodejs --config p/owasp-top-ten --config p/dockerfile --exclude node_modules --exclude reports --exclude dist --metrics=off --error
cd backend && npm run lint && npm audit --omit=dev --audit-level=high
cd ../frontend && npm run lint && npm audit --omit=dev --audit-level=high
```
 
## Security Review
How the review was done: every route was checked for validation, authentication and authorisation; the code was searched for dangerous patterns (`eval`, string built queries, `innerHTML`, secrets in code, `Math.random` for security) and the git history for secrets, with none found; Semgrep and `npm audit` run on every push; and the API was attacked with Newman (forged tokens, other users' ids, wrong roles, injection payloads, oversized bodies, rate limit floods). The only routes that work without a session are health, register and login.
 
| Threat | Protection | Proven by |
|---|---|---|
| **Injection:** NoSQL operators (`{"email": {"$ne": null}}`), regex injection, mass assignment, oversized bodies | Strict Zod schemas, `$`/`.`/prototype key rejection, escaped search, server side price, cut and tax, 10 kb limit | Newman sanitisation and RBAC requests; validation unit tests |
| **Cross-site scripting:** stored script in a gig title, brief or report | `sanitize-html` on input, React escaping, no `innerHTML` or `eval`, strict CSP (no `unsafe-inline`), https only image URLs, same site redirects only | Newman sanitisation requests; CSP browser checks; `safeRedirectPath` tests |
| **Stolen password database** | Argon2id | Registration and login requests; `authEvents` tests (no password in logs) |
| **Password guessing and stuffing** | Account lockout, per IP limits, password policy, identical errors and timing for unknown emails | `lockoutFlow` and `passwordPolicy` tests; rate limit suite |
| **Forged or half finished tokens** | HS256 pinned, 1 hour lifetime, user reloaded each request, separate key and `purpose` claim for pending tokens | `pendingToken` tests; Newman tamper requests |
| **Stolen password but not the phone** | TOTP 2FA with replay protection and encrypted secrets, mandatory for admins | `secretBox` tests; 2FA Newman requests |
| **Guessable signing secret** | Startup validation (production refuses to start) | `validateConfig` tests |
| **Session left open** | Automatic logout after 15 minutes idle | Frontend tests |
| **Traffic sniffing** | HTTPS and HSTS; nginx the only exposed container | `docker-smoke.sh` |
| **Broken access control:** unauthenticated, wrong role, other users' data | `requireAuth` and `requireRole` on every route, ownership in services, `404` for private records, tax built from the caller's own bookings | RBAC and booking Newman suites |
| **Tampering with money after booking** | Immutable money fields, server side price and cut | Price tampering and platform cut requests |
| **CSRF** | Bearer header not cookies, CORS limited to the frontend origin | CORS Newman requests |
| **Flooding and DoS** | Rate limits, 10 kb body cap | Rate limit suite |
| **SSRF** | The only outgoing request goes to a fixed address with no user input | Code review |
| **Information leaks:** errors and logs | Short errors with a request id, stack traces only in logs, redacted and masked logs | `logger` and `authEvents` tests |
| **Vulnerable or insecure code and containers** | `npm audit`, Semgrep, Dependabot, pinned Actions, non root containers, internal only database | CI; `docker-smoke.sh` |
 
**Found and fixed during the review** (the scan findings are in [Static Analysis](#static-analysis)): `JWT_SECRET` was never validated, so the placeholder in `.env.example` would have let anyone forge any token (now startup validation); login timing differed for unknown emails (dummy hash); behind the proxy every user shared one IP, so one person's rate limit applied to everybody (`TRUST_PROXY=1`); a 2FA pending token could have been accepted as a session (separate key and `purpose` claim).
 
**Known limitations**
* Rate limit counters are per process in memory (Redis would be needed for several instances). Account lockout is in MongoDB, so it survives restarts.
* A session token cannot be revoked before it expires (1 hour); a deleted or role changed account stops working at once because the user is reloaded each request.
* The token is in `sessionStorage`, so XSS could read it; the CSP, escaping and sanitising reduce that risk (an HttpOnly cookie would need CSRF protection added).
* Registering with a taken email returns a conflict, which reveals that the address has an account (the register rate limit slows enumeration).
* No 2FA recovery codes, email verification or password reset, because there is no email service.
* Payments are simulated, so payment provider controls (PCI, signed webhooks) do not apply.
* The CSP allows images from any https address so freelancers can link their own pictures.
* Local development uses a MongoDB without a login and a self signed certificate; admin 2FA can be switched off by an environment setting for local work.
* Logs contain IP addresses (personal information under POPIA), so a retention period should be set on the log platform before real use.
* No penetration test or dynamic scanner (DAST) was run.

 
## Video Demonstration
 
- https://youtu.be/AMx83iDjQBk
## References
Chiarelli, A. (2025). Demystifying JOSE, the JWT family: JWS, JWE, JWA, and JWK explained. [online] Auth0 - Blog. Available at: https://auth0.com/blog/demystifying-jose-jwt-family/ [Accessed 4 Sept. 2026].
 
Chipeta, C. (2023). What is HTTPS? How it works and why it’s so important | UpGuard. [online] www.upguard.com. Available at: https://www.upguard.com/blog/what-is-https [Accessed 4 Sept. 2026].
 
Das, A. (2025). 7 API best practices every backend developer should follow. [online] Medium. Available at: https://article.arunangshudas.com/7-api-best-practices-every-backend-developer-should-follow-dfc10b5a9c88 [Accessed 4 Sept. 2026].
 
Digicert (2023). What is SSL, TLS and HTTPS? | DigiCert. [online] www.digicert.com. Available at: https://www.digicert.com/what-is-ssl-tls-and-https [Accessed 4 Sept. 2026].
 
Drew, O. (2024). Othneildrew/Best-README-Template. [online] GitHub. Available at: https://github.com/othneildrew/Best-README-Template [Accessed 4 Sept. 2026].
 
Fortinet. (n.d.). What are login credentials? How to create a secure username and password. [online] Available at: https://www.fortinet.com/resources/cyberglossary/login-credentials [Accessed 4 Sept. 2026].
 
Gowda, H. (2025). Building secure backend services: A developer’s guide to getting it right. [online] Medium. Available at: https://medium.com/@harshithgowdakt/building-secure-backend-services-a-developers-guide-to-getting-it-right-502e063081be [Accessed 4 Sept. 2026].
 
KMF Infotech (2025). Securing your backend: Essential strategies for web application protection - KMF blogs. [online] My Blog. Available at: https://kmfinfotech.com/blogs/securing-your-backend-essential-strategies-for-web-application-protection/ [Accessed 4 Sept. 2026].
 
Mayur Koshti (2024). What is postman and how can it simplify API development? [online] Medium. Available at: https://medium.com/techtrends-digest/what-is-postman-and-how-can-it-simplify-api-development-dc1c2d33b43d [Accessed 4 Sept. 2026].
 
Nodejs.org. (2026). Introduction to node.Js | node.Js V24.14.1 documentation. [online] Available at: https://nodejs.org/learn/getting-started/introduction-to-nodejs [Accessed 4 Sept. 2026].
 
Nordlayer.com. (2019). Log in. [online] Available at: https://nordlayer.com/blog/ecommerce-security-best-practices/ [Accessed 4 Sept. 2026].
 
OpenID Foundation - Helping people assert their identity wherever they choose. (2023). JWT, JWS, JWE, jwk, and JWA implementations - OpenID foundation. [online] Available at: https://openid.net/developers/jwt-jws-jwe-jwk-and-jwa-implementations/ [Accessed 4 Sept. 2026].
 
Owasp (2019). Input validation OWASP cheat sheet series. [online] Owasp.org. Available at: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html [Accessed 4 Sept. 2026].
 
payloadartist (2022). Secure software best practices: Validate user input | cobalt. [online] Cobalt.io. Available at: https://www.cobalt.io/blog/secure-software-best-practices-validate-user-input [Accessed 4 Sept. 2026].
 
SecurityScorecard. (2025). What is HTTPS and why is it essential for cybersecurity? [online] Available at: https://securityscorecard.com/blog/what-is-https-and-why-is-it-essential-for-cybersecurity/ [Accessed 4 Sept. 2026].
 
Sharma, V. (2026). What is login authentication? A beginner’s guide to secure access. [online] Security Boulevard. Available at: https://securityboulevard.com/2026/03/what-is-login-authentication-a-beginners-guide-to-secure-access/ [Accessed 4 Sept. 2026].
 
W3Schools (2022). HTML tutorial. [online] W3schools.com. Available at: https://www.w3schools.com/html/default.asp [Accessed 4 Sept. 2026].
 
[JavaScript.js]: https://img.shields.io/badge/javascript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black
[JavaScript-url]: https://developer.mozilla.org/en-US/docs/Web/JavaScript
[Node.js]: https://img.shields.io/badge/node.js-339933?style=for-the-badge&logo=node.js&logoColor=white
[Node-url]: https://nodejs.org/
[Express.js]: https://img.shields.io/badge/express.js-000000?style=for-the-badge&logo=express&logoColor=white
[Express-url]: https://expressjs.com/
[MongoDB.com]: https://img.shields.io/badge/mongodb-47A248?style=for-the-badge&logo=mongodb&logoColor=white
[MongoDB-url]: https://www.mongodb.com/
[React.dev]: https://img.shields.io/badge/react-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[React-url]: https://react.dev/
[Vite.dev]: https://img.shields.io/badge/vite-646CFF?style=for-the-badge&logo=vite&logoColor=white
[Vite-url]: https://vite.dev/
[Docker.com]: https://img.shields.io/badge/docker-2496ED?style=for-the-badge&logo=docker&logoColor=white
[Docker-url]: https://www.docker.com/
[Nginx.org]: https://img.shields.io/badge/nginx-009639?style=for-the-badge&logo=nginx&logoColor=white
[Nginx-url]: https://nginx.org/
[GitHubActions.com]: https://img.shields.io/badge/github_actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white
[GitHubActions-url]: https://github.com/features/actions
[Postman.com]: https://img.shields.io/badge/postman-FF6C37?style=for-the-badge&logo=postman&logoColor=white
[Postman-url]: https://www.postman.com/
[Helmet.js]: https://img.shields.io/badge/helmet-000000?style=for-the-badge&logoColor=white
[Helmet-url]: https://helmetjs.github.io/
[Zod.dev]: https://img.shields.io/badge/zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white
[Zod-url]: https://zod.dev/
[CORS.js]: https://img.shields.io/badge/cors-4B0082?style=for-the-badge&logoColor=white
[CORS-url]: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
 
