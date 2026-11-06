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



##  Table of Contents
<ol>
  <li>
    <a href="#project-overview">Project Overview</a>
    <ul>
      <li><a href="#built-with">Built With</a></li>
    </ul>
  </li>
  <li><a href="#getting-started">Getting Started</a></li>
  <li>
    <a href="#api-functionality">API Functionality</a>
    <ul>
      <li><a href="#register">Register</a></li>
      <li><a href="#Login">Login</a></li>
      <li><a href="#password-and-security">Password and Security</a></li>
      <li><a href="#jws">JWS</a></li>
    </ul>
  </li>
  <li><a href="#two-factor-authentication">Two Factor Authentication</a></li>
  <li><a href="#roles-and-access-control-rbac">Roles and Access Control</a></li>
  <li><a href="#admin-api">Admin API</a></li>
  <li><a href="#https-implementation">HTTPS Implementation</a></li>
  <li><a href="#rate-limiting-across-the-api">Rate Limiting</a></li>
  <li><a href="#account-lockout-and-password-policy">Account Lockout and Password Policy</a></li>
  <li><a href="#tax-estimation">Tax Estimation</a></li>
  <li><a href="#logging-and-monitoring">Logging and Monitoring</a></li>
  <li><a href="#security-headers-and-content-security-policy">Security Headers and CSP</a></li>
  <li>
    <a href="#input-validation--error-handling">Input Validation and Error Handling</a>
    <ul>
      <li><a href="#input-sanitisation">Input Sanitisation</a></li>
    </ul>
  </li>
  <li><a href="#bookings-and-transactions">Bookings and Transactions</a></li>
  <li><a href="#code-structure">Code Structure</a></li>
  <li><a href="#postman-testing">Postman Testing</a></li>
  <li><a href="#frontend-testing">Frontend Testing</a></li>
  <li><a href="#cicd-pipeline">CI/CD Pipeline</a></li>
  <li><a href="#static-analysis">Static Analysis</a></li>
  <li><a href="#security-review">Security Review</a></li>
  <li><a href="#video-demonstration">Video Demonstration</a></li>
  <li><a href="#references">References</a></li>
</ol>


## Project Overview
HustleHub+ is a secure freelance marketplace platform that is being built for the INSY7314 security module. 

The goal of the platform is to let freelancers advertise services and for clients to browse and book the services. The system records the transactions and gives freelancers visibility into their income and estimated tax owed.  Due to the platform handling sensitive data like credentials, transaction records, and income data, the main design focus is on security. 

This part of the project (Part 1) will cover the secure backend foundation consisting of a Node.js/Express API for user registration and login, passwords hashed at rest, JWT-based authentication for protected routes, input validation on incoming requests, and centralized error handling.

The following parts will focus on expanding this into a full marketplace with functionalities like gigs, bookings, and role-based access control, while also adding DevSecOps practices like CI/CD, containerisation, and monitoring. 

**Intended Users**
  * **Freelancers** - Register and login, in later parts will list gigs and track income/tax
  * **Clients** - Register and login, in later part will browse gigs and bookings
  * **Admins** - Platform management role that will be introduced in later parts 


<p align="right">(<a href="#readme-top">back to top</a>)</p>


### System Architecture

[View the architecture diagram](images/architecture-diagram.png)

The diagram reflects the target MERN architecture end to end, with Part 1's actual scope marked clearly: solid-bordered components are implemented now (Node.js/Express API, the layered routes → controllers → services → models structure, Zod validation, JWT auth, Argon2id hashing, centralized error handling, HTTPS locally); dashed components, the React frontend and MongoDB are planned for Part 2. The main system boundaries are the client/server trust boundary (crossed only over HTTPS) and the request/error path inside the server, where validation and auth middleware guard the routes before they reach any business logic, and errors from any layer are funnelled through a single handler rather than leaking details back to the client.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Built With

* [![JavaScript][JavaScript.js]][JavaScript-url]
* [![Node.js][Node.js]][Node-url]
* [![Express.js][Express.js]][Express-url]
* [![Postman][Postman.com]][Postman-url]
* [![Helmet][Helmet.js]][Helmet-url]
* [![Zod][Zod.dev]][Zod-url]
* [![CORS][CORS.js]][CORS-url]

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Getting Started
Everything below assumes you're inside the `backend/` folder unless stated otherwise.

### Prerequisites
* [Node.js](https://nodejs.org/) (LTS) and npm
* [MongoDB](https://www.mongodb.com/try/download/community) running locally, or an Atlas connection string (set as `MONGODB_URI`)

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Configure your environment
Copy the example environment file:
```bash
cp .env.example .env
```
Then set `JWT_SECRET` to your own long random string, for example:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
and paste the output in as `JWT_SECRET` in `.env`.

### 3. Generate a local HTTPS certificate
`.env.example` ships with `USE_HTTPS=true`, so the server expects `key.pem`/`cert.pem` to already exist in `backend/`, without them it will crash on startup. See [HTTPS Implementation](#https-implementation) for the exact command for your OS/shell, or set `USE_HTTPS=false` in `.env` if you'd rather run over plain HTTP for now.

### 4. Run the server
```bash
npm run dev
```
You should see `Active: HustleHub is running on port <PORT> with HTTPS` (or `with HTTP`) in the console.

### 5. Verify it's running
```bash
curl -k https://localhost:3000/api/health
```
(drop `-k` and use `http://` instead if you set `USE_HTTPS=false`). Expected response:
```json
{"message":"HustleHub+ API running","status":"ok"}
```

### 6. Test the endpoints
See [Postman Testing](#postman-testing) for the full collection covering register, login, and the protected `/me` route, with both valid and invalid cases.

### 7. Create an admin account
Admins cannot sign up through the app. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then:
```bash
npm run seed:admin
```
Running it again changes nothing.

### 8. Load the demo data (development only)
The demo users, gigs, bookings, payments and reports live in MongoDB, not in the browser. Set a `DEMO_PASSWORD` of at least 12 characters in `.env` (every demo account gets it, so pick your own and never reuse a real one), then:
```bash
npm run seed:demo
```
Running it again changes nothing. To delete the demo records and load them fresh:
```bash
npm run seed:demo -- --reset
```
`--reset` only removes the demo accounts (matched by email) and whatever is linked to them. The script refuses to run when `NODE_ENV=production`, creates no admin (see step 7), and stores the password as an Argon2id hash like any other account. The records are in `backend/scripts/seed/demoData.js`; log in with any email from that file, for example `n.khumalo@gmail.com` (client) or `lerato.mokoena@outlook.com` (freelancer).

### 9. Run the frontend (development)
```bash
cd ../frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Start the backend first: the frontend always talks to the real API. Requests go to `/api` and Vite proxies them to the backend.

### 10. Run the built app under the Content Security Policy
```bash
cd ../frontend
npm run build
cd ../backend
npm start
```
The backend detects `frontend/dist` and serves the whole app from one address (for example `https://localhost:3000`), with every security header applied to the UI as well as the API. Set `SERVE_FRONTEND=false` to turn this off.

> **Windows Git Bash:** do not set `VITE_API_URL=/api` on the command line. Git Bash rewrites it into a Windows path. The default is already `/api`.

### 10. Run the whole stack with Docker
Needs [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine with Compose v2). One command starts MongoDB, the API and the web app:
```bash
cp .env.example .env        # then fill in the secrets, the file explains how to generate each one
docker compose up --build -d --wait
docker compose exec api npm run seed:admin
```
Open `https://localhost:8443`. The browser warns about the certificate because nginx creates a self-signed one on first start. Accept it for local use, or mount your own `tls.crt` and `tls.key` at `/etc/nginx/certs`.

| Service | Image | Reachable from |
|---|---|---|
| `web` | nginx serving the built React app, proxying `/api` to the API | your machine, on 8443 (HTTPS) and 8080 (redirects to HTTPS) |
| `api` | the Express API (`backend/Dockerfile`) | the compose network only |
| `mongo` | MongoDB 7 with a root login | the compose network only |

What keeps the containers safe:
* Only the web container publishes ports. The API and the database cannot be reached from outside the compose network.
* No secrets are baked into an image. `JWT_SECRET`, `TOTP_ENCRYPTION_KEY` and the database login come from your git-ignored `.env`, and compose refuses to start if one is missing.
* The API runs as the unprivileged `node` user and the images contain production dependencies only.
* nginx sends the same Content Security Policy and security headers as the Express app, redirects HTTP to HTTPS, and forwards the real client address so the rate limits still work per client (`TRUST_PROXY=1`).
* The HTTP redirect uses the configured `PUBLIC_HOST`, never the `Host` header the client sent, so it cannot be turned into an open redirect.

Check the running stack with `bash scripts/docker-smoke.sh` (HTTPS, redirect, headers, register, login, protected route, admin 2FA requirement). Stop it with `docker compose down`, add `-v` to also delete the database volume.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## API Functionality 
The API  exposes an authentication slice under `/api/auth`, built with a layered structure (`routes` → `controllers` → `services` → `models`), plus a `GET /api/health` check.

### Login
* `POST /api/auth/login` accepts an `email` and `password`.
* The service looks up the user, compares the submitted password against the stored hash, and if succesful issues a signed JWT along with basic user info (`id`, `email`).
* If the email isn't registered *or* the password is incorrect, the API returns the same generic `401 "Wrong email or password"` response either way, so a failed attempt doesn't show which part was incorrect.


**Benefits for HustleHub+:** Returning the same error either way prevents user enumeration. Without this, an attacker could script through a list of common or previously-leaked email addresses and use the differing error message to work out exactly which ones have a HustleHub+ account, turning the login endpoint into a way to build a list of real, targetable users. Once freelancers and clients are handling real booking and income data, a confirmed list of active accounts is a shortlist for credential-stuffing (trying passwords leaked from other breaches) or targeted phishing, rather than a scattergun guess against random addresses.


### Register
* `POST /api/auth/register` accepts an `email` and `password`.
* Returns `409 Conflict` if the email is already registered.
* Hashes the password before it's stored, plaintext passwords are never kept as is, and responds with only the new user's `id` and `email`.


**Benefits for HustleHub+:** Rejecting duplicate emails and hashing the password before the very first database write means there's never a point in the account lifecycle where a plaintext password touches storage, not even briefly. This matters because HustleHub+ accounts will later hold booking history and income data; if a bug, crash dump, or debug log were to expose the user store, there's nothing usable in it beyond an Argon2id hash. Rejecting duplicates also stops an attacker "reserving" someone else's email before they sign up themselves, which would otherwise let the attacker intercept that person's password-reset flow later on.


### Password and Security
User passwords are never stored in plaintext, as before being saved, each password is hashed with **Argon2id** (`utils/password.js`).

* **Argon2id** – the hybrid Argon2 variant: part of the hashing process runs as Argon2i (resistant to side-channel timing attacks) and part as Argon2d (resistant to GPU/ASIC brute-forcing), combining the strengths of both. This is [OWASP's current recommended default](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) for password storage.
* **Memory-hard** – unlike CPU-only cost factors, Argon2id also requires a configurable amount of RAM per hash attempt, making it significantly more expensive to parallelize cracking attempts on GPUs or custom hardware.
* **Salting** – a random salt is generated per password and embedded directly in the output hash, so identical passwords never produce identical hashes, and precomputed "rainbow table" attacks don't work.
* **One-way** – a hash can never be reversed back into the original password. Verifying a login re-hashes the submitted password with `argon2.verify()` and compares the result, rather than decrypting anything.

**Why Argon2id and not bcrypt:**

This part of the project initially used **bcrypt** for password hashing, a solid and battle-tested choice. Though, after researching current recommendations, it was decided that the implementation should switch to Argon2id, since bcrypt's cost factor is CPU-only and has no memory-hardness. This makes it comparatively cheaper to attack at scale using GPUs or ASICs than a memory-hard algorithm like Argon2id.

| Algorithm | Notes |
|---|---|
| **Argon2id** *(currently used)* | Winner of the 2015 Password Hashing Competition; OWASP's current top recommendation; memory-hard |
| **bcrypt** *(previously used)* | Battle-tested since 1999, broad library support, but CPU-cost only |
| **scrypt** | Also memory-hard; built into Node's own `crypto` module, no extra dependency |
| **PBKDF2** | NIST-approved, iteration-based only (no memory-hardness), weaker against parallel hardware attacks |

**The benefits for HustleHub+:**

This user store will later be used for financial data (transaction history, estimated tax owed) from clients and freelancers. Once the supporting parts are built, the accounts on HustleHub+ will be worth more to an attacker than the typical login. If the user store were ever to be exposed (potentially due to a misconfigured backup, an injection flaw, an insider), Argon2id's memory-hardness serves as a layer between the breach and the user's password, as attackers can't just download the database and cheaply crack thousands of hashes on rented GPU time, due to each guess costing real memory and not just CPU cycles. Additionally, this potentially protects accounts *outside* of HustleHub+ as many users reuse passwords across services, so a weakly-hashed password cracked here can let an attacker try it against that same user's email, banking or other accounts.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### JWS
A JWT is, under the hood, a JWS which is a signed structure whose payload happens to follow the JWT claims format. Since the API is stateless (there's no server-side session store), each request needs to prove on its own that it comes from an already-authenticated user, which is done by a signed token.


* **Signing** — `signToken()` (`utils/jwt.js`) issues a JWT on successful login containing the user's `id` and `role`, signed with `jsonwebtoken` using a secret from `JWT_SECRET` and set to expire after 1 hour (`expiresIn: '1h'`), limiting how long a stolen token stays useful.
* **Verification** — `verifyToken()` checks both the token's signature and its expiry. Because the token is signed rather than encrypted, any tampering with the payload (e.g. changing `role` to `admin`) invalidates the signature and the token is rejected, claims can't be forged without the server's secret.
* **Protecting routes** — the `requireAuth` middleware (`middleware/authMiddleware.js`) reads the `Authorization: Bearer <token>` header, rejects the request with `401` before it ever reaches a controller if the header is missing/malformed or the token fails verification, and otherwise attaches the decoded payload to `req.user` for the route to use.
* **Example protected route** — `GET /api/auth/me` uses `requireAuth` and returns the authenticated user's info, demonstrating the middleware end-to-end.

Why JWT over server-side sessions: a session-based approach needs a shared session store (e.g. Redis) that every server instance can read on each request, which adds infrastructure and a stateful dependency. A JWT carries its own proof of identity, so any instance of the API can verify a request without a database lookup.

**Benefits for HustleHub+:** Because the token is signed rather than just encoded, a client can't hand-edit their own JWT to change `role` from `client` to `admin` and expect the server to trust it, the signature check catches any tampering immediately. This becomes directly important once role-based access control is built in Part 2: freelancers' income and clients' payment/booking data will sit behind routes that trust the `role` claim inside the token, so a forgeable token would mean forgeable permissions. The short 1-hour expiry also limits the damage if a token ever leaks (via a future frontend bug, a browser extension, or a logged request).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Two Factor Authentication
Accounts can add a time based one time password (TOTP) on top of their password. It works with standard authenticator apps such as Google Authenticator or Microsoft Authenticator.

### Turning it on and off
* `POST /api/auth/2fa/setup` creates a new secret and returns it once, together with an `otpauth://` link that an authenticator app can read as a QR code.
* `POST /api/auth/2fa/enable` switches 2FA on only after the user sends a valid code from the app. This proves the app was set up correctly before the account depends on it.
* `GET /api/auth/2fa` reports whether 2FA is on for the signed in user and whether their role requires it.
* `POST /api/auth/2fa/disable` needs both the password and a current code, so a stolen session token on its own cannot remove the protection.

### Logging in with a code
For an account with 2FA on, the right password no longer returns a session token straight away. The login response contains `twoFactorRequired: true` and a short lived pending token instead.
* The pending token lasts five minutes, carries the claim `purpose: "mfa_pending"` and has no role.
* It is signed with a separate key derived from `JWT_SECRET`, so `requireAuth` rejects it on every protected route.
* `POST /api/auth/2fa/verify` takes the pending token with a valid code and only then returns the normal one hour session token.
* A suspended account is refused at this step as well, with the same `403` as the password step.

### Admin accounts
Accounts with the `admin` role must use 2FA. An admin without it receives `twoFactorSetupRequired: true` and a pending token at login, and that token can only be used to complete setup. Admins cannot turn 2FA off. The roles that must use 2FA are set with `TWO_FACTOR_REQUIRED_ROLES`, which defaults to `admin`.

### Protecting the codes
* Codes are accepted with one step of clock drift either side (30 seconds), which covers phones whose clocks are slightly out.
* Each code works once. The server stores the last step that was used and refuses that step or any earlier one, which stops a captured code from being replayed.
* Five wrong codes lock code entry for that account for 15 minutes. This sits on top of the per IP rate limit, because an attacker can spread guesses across many IP addresses.
* The secret is encrypted with AES 256 GCM before it is stored, using `TOTP_ENCRYPTION_KEY`. The field is left out of every query by default, so it never reaches `req.user` or any response after setup, and it is never written to the logs.

Each route that checks a code uses `twoFactorLimiter`, which allows 5 attempts per IP address in 15 minutes (`RATE_LIMIT_2FA_MAX`).

### In the app
The login page asks for the 6 digit code as a second step for accounts with 2FA on, and takes admins through setup on their first login. The setup screen draws the QR code inside the browser from the `otpauth://` link, so the secret is never sent to an outside QR service. The pending token is held in React state only and is never written to `sessionStorage`, and a rejected pending token does not trigger the session ended dialog. Signed in users can turn 2FA on or off from the account menu.

**Known limitations:** Sessions are stateless JWTs, so turning 2FA on does not end sessions that were already open. Those expire within the hour. Backup codes are not implemented, so a user who loses their authenticator app cannot sign in until the account is reset in the database. Outside production a missing `TOTP_ENCRYPTION_KEY` falls back to a key derived from `JWT_SECRET`, which means changing `JWT_SECRET` in development makes existing secrets unreadable.

**Benefits for HustleHub+:** A password alone is a single point of failure for accounts that hold booking history and income figures, and admin accounts can also take down gigs and read every transaction. Passwords reused from other breached sites are the most common way into accounts like these, and a second factor makes such a password useless without the user's phone. Requiring it for admins protects the accounts that can do the most damage, while keeping it optional for clients and freelancers avoids extra steps for someone making a single booking.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Roles and Access Control (RBAC)
Every account has exactly one role, stored on the user record and re-checked on **every** request.

| Role | Can do | Cannot do |
|---|---|---|
| **client** | Browse live gigs, book a gig, view and cancel their own bookings, report a gig | Create or edit gigs, see income, reach any `/api/admin` route |
| **freelancer** | Create, edit and delete their own gigs, view bookings on their gigs and their income, report other people's gigs | Book gigs, edit anyone else's gig, reach any `/api/admin` route |
| **admin** | View users, platform transactions and the HustleHub+ cut, remove gigs, review reports, suspend or reinstate accounts | Be created through sign-up, or be suspended through the API |

**How it is enforced**
* `requireAuth` verifies the JWT, then loads the user from the database. Role and account status come from the database, not the token, so a suspended, deleted or demoted account loses access on its very next request instead of when its token expires.
* `requireRole(...roles)` sits in front of every protected route. A wrong role returns `403`, a missing or invalid token returns `401`.
* **Ownership:** a freelancer editing someone else's live gig gets `403`; private resources such as drafts and other people's bookings return `404`, so their existence is not confirmed.
* **Admin area:** `routes/adminRoutes.js` applies `requireAuth` and `requireRole('admin')` once for the whole router, so any route added there later is admin-only by default.
* **Admins cannot self-register.** The sign-up endpoint accepts only `client` and `freelancer` (and the service checks that again). Admin accounts are created with `npm run seed:admin`.
* **Suspension:** a suspended user is refused at login (after the password is verified, so a stranger cannot confirm the account exists) and any token they already hold stops working immediately.

**Benefits for HustleHub+:** Because the role is read from the database on every request, an admin's decision takes effect immediately rather than after a token expires. Because the role claim in a token is never trusted on its own, editing a token to say `admin` achieves nothing: the signature check fails, and even a valid token only ever carries the role currently stored for that user.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Tokens for unfinished steps (2FA)
A login that still needs a second step must never work as a signed-in session, otherwise the second factor could be skipped by simply using the first token. The 2FA flow itself is described in [Two Factor Authentication](#two-factor-authentication). The access control side is two layers deep:

| Layer | What it does |
|---|---|
| Separate signing key | A pending token (`purpose: mfa_pending`, 5 minutes) is signed with a key derived from `JWT_SECRET`, not with the session key, so verifying it as a session fails with "invalid signature" |
| Purpose claim check | `requireAuth` also refuses any token that carries a `purpose` claim, even an empty or null one and even if it was signed with the session key, before it touches the database |

* A pending token for an admin account cannot reach an admin route, and adding `role: admin` to the claims does not change that.
* Only HS256 tokens are accepted, so the signing algorithm cannot be swapped.
* Proof: `npm run test:unit` (no database needed) and the Newman folder "1b. Half finished (2FA) tokens are never sessions", which signs real tokens for real users so the only difference is the claim. Two Factor cases 11 to 13 in the Part 1 collection cover the real pending token.

## Admin API
All routes under `/api/admin` require an admin session. Responses never include password hashes, and email addresses are masked (`jan••••@example.com`) so an admin can tell accounts apart without full addresses reaching the browser.

| Endpoint | Purpose |
|---|---|
| `GET /api/admin/users` | List accounts. Query: `q` (search), `role`, `status`, `page`, `pageSize` (max 100) |
| `PATCH /api/admin/users/:id` | `{ "status": "active" \| "suspended" }`. Admin accounts cannot be suspended |
| `POST /api/admin/users/:id/unlock` | Ends an account lockout early (see [Account Lockout](#account-lockout-and-password-policy)). Safe to repeat. The user list also shows `locked` for every account |
| `GET /api/admin/transactions` | Every booking's transaction with the platform cut recorded on it, plus platform totals |
| `GET /api/admin/gigs` | Every gig with owner status, booking count and open reports |
| `DELETE /api/admin/gigs/:id` | Take a gig down. Its open reports are closed, existing bookings and transactions are left alone, and the owner cannot republish it |
| `GET /api/admin/reports` | Open reports on gigs, newest first |
| `POST /api/admin/reports/:id/dismiss` | Dismiss a report (safe to repeat) |

**Platform cut report.** The transactions endpoint returns, in whole cents of ZAR:
* per transaction: `amount`, `platformCutPercent`, `platformCutAmount`, `freelancerEarnings`, `sizeTier`, `status`
* in `summary`: `totalVolume`, `monthVolume`, `totalCut`, `monthCut`, `totalFreelancerEarnings`, counts, and a `byTier` breakdown (small 5%, medium 6%, large 7%)

Refunded transactions stay in the list but are excluded from every money total, and the cut is a snapshot taken at booking time, so changing the fee rule later never rewrites history.

**Reporting a gig.** `POST /api/gigs/:id/reports` lets a client or freelancer flag a live gig (`reason` from a fixed list, optional `details`, HTML stripped). You cannot report your own gig, and the same person can only have one open report per gig.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## HTTPS Implementation
The server can run over HTTPS locally using a self-signed SSL certificate, so traffic between client and server is encrypted even in local development.

### Generating a local certificate
Run this from inside `backend/` — it creates `key.pem` and `cert.pem` there, which `server.js` reads automatically. These files are gitignored, so **every dev and marker needs to generate their own.**

**macOS / Linux / Git Bash:**
```bash
openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 365 -nodes -subj "/CN=localhost"
```
**Windows Powershell (if `openssl` isn't on your PATH):**
```bash
& "C:\Program Files\Git\usr\bin\openssl.exe" req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 365 -nodes -subj "/CN=localhost"
```
**Git Bash on Windows, if you get a `subject name is expected to be in the format...` error, prefix the command:**
```bash
MSYS_NO_PATHCONV=1 openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 365 -nodes -subj "/CN=localhost"
```
### Running with HTTPS enabled
- Set `USE_HTTPS=true` in your `.env` file (defaults to plain HTTP if unset).
- Start sever as per usual, you should see `Active: HustleHub is running on port <PORT> with HTTPS` in your console.
- If you visit `https://localhost:3000` you will see a "not trusted" warning by your browser, which is expected for a  self-signed certificate, it is safe to proceed for local testing.

**The benefits for HustleHub+:**

Every request to the API currently carries something worth protecting. 
- 'POST /api/auth/login' sends a plaintext password. Although the server hashes it, it still has to arrive un-hashed to be checked.
- A successful login returns a JWT token which grants full access to whoever holds it for the next hour.
Without HTTPS, both of the above points would travel as plain, human-readable text. Which means anyone on the same network path could read the submitted password directly off the wire or capture the JWT and impersonate that user for the rest of that token's lifetime. TLS is what makes the entire authentication flow private.
<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Tax Estimation
Freelancers are told roughly how much income tax their HustleHub+ earnings will cost, so they can set money aside. `GET /api/bookings/income/tax` (freelancers only) returns their income for the tax year, a projection of the whole year, and the estimated tax with a suggested monthly amount. The income dashboard draws it as summaries and charts.

### How the estimate is worked out
1. **Income** is what the freelancer receives: the total of their *paid* bookings in the tax year, after the HustleHub+ cut. A cancelled booking is refunded and drops out.
2. **The tax year** runs from 1 March to the end of February, in South African time. SARS names it after the year it ends, so 1 March 2026 to 28 February 2027 is the *2027 tax year* (`2026/27`).
3. **Projection:** `projected year = earned so far x days in the year / days that have passed`. If R20 000 was earned in the first 73 of 365 days, the year is projected at R100 000.
4. **Tax** on the projected year comes from the SARS brackets below, minus the **primary rebate of R17 820**, and is never below zero. The rebate means nothing is owed on the first **R99 000**.
5. **Set aside:** `estimated tax to date` is the share of the yearly tax that belongs to the days passed, and `suggested monthly set-aside` is the yearly tax divided by 12.

| Taxable income (R) | Tax (R) |
|---|---|
| up to 245 100 | 18% of taxable income |
| 245 101 to 383 100 | 44 118 + 26% above 245 100 |
| 383 101 to 530 200 | 79 998 + 31% above 383 100 |
| 530 201 to 695 800 | 125 599 + 36% above 530 200 |
| 695 801 to 887 000 | 185 215 + 39% above 695 800 |
| 887 001 to 1 878 600 | 259 783 + 41% above 887 000 |
| 1 878 601 and above | 666 339 + 45% above 1 878 600 |

Source: the SARS [rates of tax for individuals](https://www.sars.gov.za/tax-rates/income-tax/rates-of-tax-for-individuals/) (2027 tax year). The rates are data in `backend/src/config/taxTables.js`, so a new tax year is a new entry and not a code change.

**Worked example, a full year of R300 000:** 44 118 + 26% x (300 000 - 245 100) = 44 118 + 14 274 = 58 392. Less the rebate of 17 820 gives **R40 572** a year (an effective rate of 13.5%).

**A real answer from the API:** R187 410 earned in the first 251 days projects to R272 528.49 for the year. Tax is 44 118 + 26% x (272 528.49 - 245 100) = 51 249.41, less 17 820, which is **R33 429.41**, an effective rate of 12.27%. The API returned exactly that.

### The income and tax dashboard
Freelancers see it at the top of **Bookings & income**, above their bookings table.

| Part | What it shows |
|---|---|
| Four summary cards | Earned so far, projected for the year, estimated tax for the year (with the effective rate and the rate on the next rand, or "no tax expected" under R99 000), and the amount to set aside each month |
| Earnings by month | A bar for each month of the tax year, March to February, with the amount above it and the current month in dark ink |
| Where the money goes | One bar split into the HustleHub+ fee, the tax to set aside, and what the freelancer keeps, each with its amount and share |
| How this is worked out | The assumptions behind the estimate, and the "not tax advice" disclaimer always visible under the charts |

Design decisions:
* **Charts are plain SVG, with no chart library.** Nothing is inline, so they work under the strict Content Security Policy, and there is no new dependency to keep patched.
* **Accessible.** Each chart has a title and a description for screen readers, and the monthly chart has a hidden table with the same numbers. Colour is never the only signal: every bar and every part of the split has its amount written next to it.
* **Amounts follow the viewer's currency choice** like the rest of the app: rand first, with the converted figure underneath. The API's cents are turned into rand once, at the API edge (`taxFromApi`).
* **It loads by itself.** If the estimate cannot be loaded, a short message with a *Try again* button appears and the bookings table below still works. A freelancer with no paid bookings sees zeros and a note instead of empty charts.
* **Phones:** the cards stack in one column and the monthly chart scrolls sideways instead of shrinking its labels.

### What it does not do
It is an estimate and says so in every answer (`assumptions` and `disclaimer`). It treats the freelancer as under 65 (the extra rebates for older taxpayers are not included), and ignores other income, deductions, medical credits and provisional tax payments. Early in a tax year a few bookings change the projection a lot. If a tax year has no rates yet, the closest earlier rates are used and `ratesFromTaxYear` says which year they came from.

### The endpoint
`GET /api/bookings/income/tax` with an optional `?taxYear=2027`. A client gets `403`, no token `401`, and any other query value `400`. All amounts are whole cents (ZAR). The answer has exactly these fields:

| Field | Meaning |
|---|---|
| `taxYear`, `taxYearLabel`, `ratesFromTaxYear`, `currency` | Which year, as `2027` and `2026/27`, and which year's rates were used |
| `periodStart`, `periodEnd`, `daysElapsed`, `daysInYear` | The tax year and how far through it we are |
| `paidBookings`, `grossBookings`, `platformCut`, `earnedToDate` | Paid bookings, what clients paid, the HustleHub+ cut, and what the freelancer received |
| `projectedAnnualIncome` | The whole year at the pace so far |
| `estimatedAnnualTax`, `estimatedTaxToDate`, `suggestedMonthlySetAside` | The tax, the part owed so far, and a monthly amount |
| `effectiveRatePercent`, `marginalRatePercent` | Tax as a share of income, and the rate on the next rand (0 while the rebate still covers it) |
| `rebate`, `taxThreshold`, `belowThreshold` | The rebate, the income below which nothing is owed, and whether the projection is under it |
| `monthly` | The twelve months, March to February, each `{ month, earned }`, with 0 for months with no income |
| `assumptions`, `disclaimer` | What the estimate assumes, and that it is not tax advice |

### How it is tested
* `npm run test:unit` (21 tests): tax checked against values worked out by hand from the SARS table for R0 to R2 000 000, both sides of every bracket limit to the cent, the table checked against itself (each bracket must start with exactly the tax at the previous limit, so a typo cannot hide), the tax year boundaries at midnight on 1 March, leap years, the projection, and the service on fixed dates with known totals.
* Newman, the `tax` suite (24 requests): real bookings with known prices (R1 500 and two of R100 000), exact money figures, then the tax is **recalculated inside Postman from a separate copy of the SARS table** and must match the server to the cent on whatever date it runs. It also checks a freelancer with no bookings sees zero, a client is refused, bad query values are rejected, the field list is the agreed contract, and that cancelling a booking removes it from income and recalculates the tax.
* Frontend, `npm test` in `frontend/` (28 tests): the cents-to-rand conversion of every field, the chart helpers, the bar sizes and labels, the legend and what a screen reader hears, and the whole Income page run against a fake API: the real amounts in rand, the current month marked, the below-the-threshold message, the empty state, and an error where the bookings table keeps working and *Try again* recovers.

## Rate Limiting Across the API
Sensitive endpoints are limited per IP address with `express-rate-limit`. All defaults are for a 15 minute window and can be changed with environment variables (see `.env.example`).

| Endpoint | Default limit | Variable | Counts |
|---|---|---|---|
| `POST /api/auth/register` | 10 | `RATE_LIMIT_REGISTER_MAX` | every attempt |
| `POST /api/auth/login` | 10 | `RATE_LIMIT_LOGIN_MAX` | **failed** attempts only |
| `POST /api/auth/2fa/enable`, `/verify`, `/disable` | 5 | `RATE_LIMIT_2FA_MAX` | every attempt with a valid token |
| `POST /api/bookings` | 20 | `RATE_LIMIT_BOOKING_MAX` | every attempt |
| `PATCH /api/bookings/:id/status` | 30 | `RATE_LIMIT_BOOKING_UPDATE_MAX` | every attempt |
| `POST` / `PATCH` / `DELETE` gigs | 30 | `RATE_LIMIT_GIG_WRITE_MAX` | every attempt |
| `POST /api/gigs/:id/reports` | 10 | `RATE_LIMIT_REPORT_MAX` | every attempt |

A blocked request gets `429` with `{ "error": "...", "retryAfterSeconds": n }` plus standard `Retry-After` and `RateLimit` headers, so a client can show a clear "try again in n seconds" message.

**Benefits for HustleHub+:** Login only counts *failed* attempts, so brute-forcing a password is throttled while a real user who types the right password is never locked out. Registration limits slow mass account creation, and the booking and report limits stop a script flooding freelancers with fake orders or the admin queue with noise.

**Known limitation:** counters are held in memory, so they reset when the server restarts and are not shared between multiple server instances. A shared store such as Redis would be the next step for a multi-instance deployment.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Account Lockout and Password Policy
Two protections against guessed and stolen passwords, on top of the per-IP [rate limits](#rate-limiting-across-the-api).

### Account lockout
After **5 wrong passwords** for one email address, every login for that address is refused for **15 minutes**, even with the correct password. Both numbers can be changed with `LOCKOUT_MAX_ATTEMPTS` and `LOCKOUT_MINUTES`.

| Behaviour | Why |
|---|---|
| Counted **per email address**, in its own `loginattempts` collection, not on the user | An address with no account is counted and locked exactly like a real one, so an attacker cannot find out which addresses are registered by seeing which ones lock |
| The 429 answer is identical for real and invented addresses (`error` + `retryAfterSeconds`, plus a `Retry-After` header) | Same reason. The frontend already turns it into a countdown |
| While locked, the password is not checked at all | A guesser cannot learn that a guess was right |
| An address with no account is checked against a dummy hash, so it takes as long as a real login | Response time no longer reveals which addresses are registered |
| A correct password clears the count. Old failures expire by themselves (MongoDB TTL index) | A normal user who mistypes twice is never penalised later |
| An admin can see `locked` in the user list and unlock with `POST /api/admin/users/:id/unlock` | A real user is not stuck waiting if support can verify them |

Known trade-off: someone who knows an email address can lock that account for 15 minutes by guessing wrongly. The lock is short, the IP rate limit stops a flood from one address, and an admin can unlock. The alternative, never locking, leaves the account open to unlimited guessing.

### Password policy
Applied when registering, on top of the 8 to 72 character length rule. The error names the problem so the user knows what to change.

| Rule | Example that is refused |
|---|---|
| Not a commonly used password (checked offline against a built-in list, nothing leaves the server) | `password123`, `qwerty`, `iloveyou` |
| Not a common password with digits or symbols added to the end | `Password1!`, `Welcome2024`, `Summer2025!!` |
| Does not contain the email name before the @ (or a piece of it, so `thandi` and `mokoena` for `thandi.mokoena@example.com`) or a word of the full name, 4 or more letters | `thandi-Rocks-99` for `thandi@example.com` |
| Not one or two characters repeated (fewer than 5 different characters) | `aaaaaaaa`, `abababab` |

Long passphrases such as `Cobalt-Harbour-42x` are accepted.

### How it is tested
* `npm run test:unit`: the policy rules and the login flow (locked, unknown address, correct password) run without a database, including proof that a locked account's password is never checked.
* Newman, folder **8. Password policy and account lockout** in the admin collection (29 requests): refused and accepted passwords, five wrong attempts then `429` even with the right password, an unregistered address locking identically, the admin seeing and clearing the lock, role denials on the unlock endpoint, and the counter resetting after a successful login.

## Security Headers and Content Security Policy
Headers are set with [Helmet](https://helmetjs.github.io/) as the first middleware, so **every** response carries them, including errors, `404`s and `429`s.

| Header | Value | Protects against |
|---|---|---|
| `Content-Security-Policy` | see below | XSS, data exfiltration, clickjacking |
| `X-Content-Type-Options` | `nosniff` | MIME sniffing |
| `X-Frame-Options` | `DENY` | Clickjacking (older browsers) |
| `Referrer-Policy` | `no-referrer` | Leaking URLs to other sites |
| `Permissions-Policy` | camera, microphone, geolocation, payment, usb disabled | Unneeded browser features |
| `Cross-Origin-Resource-Policy` / `Cross-Origin-Opener-Policy` | `same-site` / `same-origin` | Cross-origin data leaks |
| `Cache-Control` | `no-store` on `/api` | Personal and financial data being cached |
| `Strict-Transport-Security` | 1 year, `includeSubDomains` (production only) | Downgrade to HTTP |
| `X-Powered-By` | removed | Fingerprinting |

**Content Security Policy.** `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `font-src 'self'`, `connect-src 'self'`, `img-src 'self' data: https:` (gig images are https links), `object-src 'none'`, `frame-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, plus `upgrade-insecure-requests` in production. There is no `'unsafe-inline'` and no `'unsafe-eval'` anywhere, so injected scripts or styles will not run even if input sanitisation were ever bypassed.

**CORS** only allows the origins listed in `FRONTEND_ORIGIN` (default `http://localhost:5173`), uses no cookies, and exposes only the rate-limit headers and `X-Request-Id` to the browser.

**The UI runs under this policy.** The built React app is served by Express from the same origin (see *Run the built app under the Content Security Policy* in Getting Started), so the policy covers the real interface, not just API responses. It was checked in a real browser as a client, a freelancer and an admin with no violations, and with deliberate injection attempts (an inline script, an inline `onerror` handler, a `style=""` attribute, a third-party script, `eval`, and a `fetch` to an outside site), each of which was blocked.

**Why HSTS is production only:** HSTS applies per host, not per port, so sending it from `localhost` would make a browser force HTTPS on every local port, including the Vite dev server.

**Benefits for HustleHub+:** The session token lives in `sessionStorage`, which any injected script could read. A strict CSP is what stops that script from running or from sending the token anywhere, so it is the second line of defence behind input sanitisation.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Logging and Monitoring
Every important event is written as **one JSON line** (structured logging with [pino](https://getpino.io)), so it can be searched, counted and alerted on instead of read by eye. Lines go to the console (`docker compose logs -f api`) and, when configured, to **Better Stack Logs**, a cloud log platform, so the evidence survives a restarted or deleted container.

Example lines (real output from the Docker stack):
```json
{"level":"info","time":"2026-11-06T11:19:20.574Z","service":"hustlehub-api","requestId":"e033fe86","ip":"172.20.0.1","event":"auth.register","userId":"6aedb7b8043c27bde7294e04","role":"client"}
{"level":"warn","time":"2026-11-06T11:19:38.653Z","service":"hustlehub-api","requestId":"bf54ee90","ip":"172.20.0.1","event":"auth.account.locked","email":"gho••••@example.com","lockedUntil":"2026-11-06T11:34:38.640Z","maxAttempts":5}
{"level":"warn","time":"2026-11-06T11:19:37.477Z","service":"hustlehub-api","requestId":"fa4b5df5","ip":"172.20.0.1","event":"security.access_denied","reason":"role","userId":"6aedb7b8043c27bde7294e04","role":"client","allowed":["admin"],"path":"/api/admin/users"}
```

### What is logged, and why it matters
| Event (`event` field) | Level | Logged when | Why it matters for monitoring and security |
|---|---|---|---|
| `http.request` | info, warn for 4xx, error for 5xx | Every request: method, path, status, duration, user and role | The baseline. A jump in 401s, 404s or 5xx shows scanning, an attack or a bug. Slow endpoints show up in the durations |
| `http.client_error`, `http.server_error` | warn, error | An error response. A 5xx includes the stack trace and the `requestId` the user was shown | Support can find the exact failure from the reference a user quotes. The stack stays in the log and never reaches the response |
| `auth.register`, `auth.register.rejected` | info, warn | An account is created, or an address was already taken | Mass sign-ups and probing for registered addresses |
| `auth.login.success`, `auth.login.failed`, `auth.login.suspended`, `auth.login.second_factor_required` | info, warn | Every login attempt and its outcome. A failure says why (`wrong_password` or `unknown_email`), the caller is never told | Brute force and credential stuffing show as many failures from one address or for one account |
| `auth.account.locked`, `auth.login.blocked` | warn | An account was locked after repeated failures, or a login was refused because it is locked | Proves the lockout works, and shows who is being targeted |
| `auth.2fa.enabled`, `auth.2fa.disabled`, `auth.2fa.failed`, `auth.2fa.locked` | info, warn | Two factor changes and wrong codes | Someone turning off 2FA, or guessing codes, is a sign of account takeover |
| `auth.token.rejected`, `auth.access.suspended` | warn | A forged, expired or malformed token, a half-finished (2FA) token used as a session, or a suspended account still using a token | Forged or stolen tokens, and attempts to skip the second factor |
| `security.access_denied` | warn | A user hit a route their role does not allow, or someone else's resource | Privilege escalation and ID-guessing attempts are blocked by access control, and this is where you see them |
| `security.rate_limited` | warn | A rate limit refused a request | Automated abuse and floods |
| `booking.created`, `booking.status_changed` | info | A booking is made, completed or cancelled, with who did it | The business audit trail, useful in a dispute |
| `transaction.recorded`, `transaction.refunded`, `transaction.failed` | info, error | A simulated payment is recorded with the HustleHub+ cut, refunded, or failed and rolled back | The money trail: totals can be reconciled against the admin report, and a failure is never silent |
| `admin.action` | info | An admin suspends or unlocks an account, removes a gig or dismisses a report | The audit trail for the most powerful role |
| `server.started`, `server.stopping`, `server.database.connected`, `server.start_failed` | info, error | Start, stop and startup failures | Availability, and proof the server shuts down cleanly |
| `currency.provider`, `config.totp_key_derived` | warn | The rate provider failed, or a recommended setting is missing | Problems with a third party or the configuration |

Every line also carries `level`, `time`, `service` and `host`. Inside a request it carries the `requestId` (the same id is sent back in the `X-Request-Id` response header) and the client address `ip`, so all lines for one request can be found together.

### What is never logged
Passwords and hashes, session and pending tokens, two factor secrets and codes, `Authorization` headers, request and response bodies, and query strings (they can hold search terms). Email addresses are masked (`tha••••@example.com`). A redaction list is the safety net: any field named `password`, `token`, `secret` or `authorization` is replaced with `[redacted]` even if someone logs it by mistake. Client addresses are logged because they are what makes an attack traceable, so access to the log platform should be limited to the team.

### Using the logs to judge whether the controls work
The logs are also how the security controls are checked in practice: `auth.account.locked` after five failures shows the lockout working, `security.access_denied` shows access control blocking a client who calls an admin route, `security.rate_limited` shows the limiters, and `auth.token.rejected` with `pending_token_used_as_session` shows the 2FA bypass being refused. Alert rules worth setting in the platform: more than a handful of `auth.account.locked` in ten minutes, any `level:error`, any `pending_token_used_as_session`, a spike in `security.rate_limited`, and any `transaction.failed`.

### Setting up Better Stack
1. Create a free account at [betterstack.com/logs](https://betterstack.com/logs) and add a **source** of type Node.js (or HTTP).
2. Copy the source's **token** and **ingesting host** from its page.
3. Put them in `backend/.env` (or the root `.env` for Docker Compose), never in the code or the chat:
```
BETTERSTACK_SOURCE_TOKEN=...
BETTERSTACK_INGESTING_HOST=...
```
4. Check them with `npm run log:test` in `backend/`. It sends one test event and says whether the platform accepted it. Start the API and the events appear in the platform's live tail.

Without these two values the API simply logs to the console. `LOG_LEVEL` (`debug`, `info`, `warn`, `error`, `silent`) controls how much is written. Sending to the cloud never slows or breaks the API: lines are batched, a failed send is retried, the oldest lines are dropped if the platform stays unreachable, and the last lines are flushed when the server stops.

### How it is tested
* `npm run test:unit`: the redaction of secrets, the request id on every line (even after an `await`), the access log (no query string, no headers, no health-check noise), what the login and registration code logs and never logs (password, token, full email), and the cloud shipper against a local stand-in server (batching, order, retry, a dead platform never throws, the token never appears in an error report).
* `bash scripts/docker-smoke.sh` also checks that the running containers log requests, registrations and logins, and that the password and full email address appear in none of the log lines.

## Input Validation & Error Handling

Validating input before it reaches business logic stops malformed or malicious data from ever reaching the password hasher or the user store, and lets the API return a safe error instead of behaving unpredictably or leaking details.


### Input validation

Request bodies are validated with [Zod](https://zod.dev/) schemas (`validation/authValidation.js`), applied through a small `validate(schema)` middleware (`middleware/validationMiddleware.js`) that runs before the request ever reaches a controller:

* **Register** — requires a `fullName` (2–30 characters), a valid `email` (max 80 characters), a `password` (8–72 characters), and an optional `accountType` that defaults to `client` and is restricted to a whitelist (`client`/`freelancer`), so a request can't self-elevate by sending `accountType: "admin"`.
* **Login** — requires an `email` and `password`, with deliberately vague error messages ("Email and password are required" / "Invalid email or password") so a failed request doesn't confirm which field was the problem.
* Because Zod validates both the shape and the type of every field, object-injection style payloads (e.g. `{"password": {"$ne": null}}`, a common trick against document databases) are rejected outright,`z.string()` wont accept an object.
* On failure, `validate()` responds with `400` and the list of Zod issues. On success, it replaces `req.body` with the parsed data (trimmed and lower-cased email, etc.) before the controller sees it.


**Benefits for HustleHub+:** Validating the shape of every field before it reaches business logic closes off a specific, common attack: because the schema requires `password` to be a string, a payload like `{"password": {"$ne": null}}` (a classic NoSQL-injection attempt) is rejected outright rather than accidentally matching every row once the project moves to MongoDB in Part 2. Restricting `accountType` to a whitelist has a similar effect, an attacker can't register with `accountType: "admin"` and grant themselves a privileged role before role-based access control even exists to check it. In both cases, the protection sits at the earliest possible point in the request, so a mistake anywhere downstream (a missing check in a controller, a bug in a future gig or booking route) can't be exploited through a field that was already invalid to begin with.


### Input sanitisation

Validation checks that input has the right shape. Sanitisation makes sure that input can't carry an attack into the database or the browser. Every request passes through three layers before it reaches a controller.

* **Operator and prototype keys are rejected** (`middleware/sanitizeMiddleware.js`). A global middleware walks the JSON body and the query string and returns `400 "Request contains disallowed keys"` if any key contains `$` or `.`, is `__proto__`, `constructor` or `prototype`, or is nested more than 10 levels deep. This blocks NoSQL operator injection such as `{"password": {"$ne": null}}` and `?price[$gt]=0`, and prototype pollution such as `{"__proto__": {"role": "admin"}}`.
* **HTML is stripped from free text** (`validation/commonValidation.js`). Fields like `fullName` go through a shared `safeText()` Zod helper that removes every HTML tag with `sanitize-html`, drops `<script>` and `<style>` content completely, removes control characters, and only then checks the length. `<b>Jo</b>` is stored as `Jo`, and a name made only of a script tag ends up empty and is rejected. Emails and passwords are never altered.
* **Unknown fields are rejected.** Schemas use `z.strictObject`, so a request that adds `"role": "admin"` or any field the endpoint doesn't expect fails with `400` instead of being passed along. This prevents mass assignment.
* **Body, params and query are all validated.** `validate()` accepts a schema for each part of the request, so later routes like `/api/gigs/:id` validate their URL parameters the same way they validate bodies.
* **Request bodies are capped at 10kb** (`express.json({ limit: '10kb' })`). Oversized payloads get a `413` before any parsing work is done.

**Why we chose this:**
* *Reject over strip for operator keys.* Silently removing a `$ne` key lets a malicious request continue with half its data, which can hide bugs and makes attacks harder to spot. A clear `400` is easier to test, log and explain.
* *A custom middleware over `express-mongo-sanitize`.* That package rewrites `req.query`, which is read-only in Express 5 and crashes the request. Our version only reads, so it works on Express 5 and stays small enough to audit.
* *Strip HTML on input instead of escaping it.* Escaping on the way in stores `&lt;b&gt;` in the database and shows up double-escaped in React. Stripping keeps stored data clean, and React escapes text on output anyway, so the two layers protect each other.
* *Reject unknown fields over dropping them.* Zod drops unknown keys by default, which is safe but silent. Rejecting them tells the caller what went wrong and makes privilege-escalation attempts visible in testing.

**Benefits for HustleHub+:** Gig titles, descriptions and names will be shown to other users. Without stripping, one freelancer could plant a script in a gig description that runs in every client's browser and steals their token. Once MongoDB is added, an operator payload in a login or booking request could match records it was never meant to touch. These checks sit in front of every route, so every gig and booking endpoint added later gets the same protection automatically.


### Error handling
Centralized error handling lives in `middleware/errorMiddleware.js`:
* `AppError` — a custom error class for expected, "operational" errors (a duplicate email, a wrong password, an unmatched route) that carries its own HTTP status code.
* `asyncHandler` — a wrapper available for async route handlers so a rejected promise is forwarded to Express's error handling instead of crashing the process. The current controllers use explicit `try`/`catch` + `next(err)` instead, so this is in place ready to simplify that as more routes are added.
* `notFoundHandler` — catches any request to a route that doesn't exist and turns it into a clean `404` `AppError`, registered in `app.js` after all other routes.
* `errorHandler` — the final error-handling middleware. It logs the full error server-side (timestamp, method, URL, and error) for debugging, but only ever sends the client a status code and a short message, but stack traces, file paths, and other internal details never leave the server. Any error without a recognised status code collapses to a generic `500` message rather than exposing whatever the underlying error says.

**Benefits for HustleHub+:** An unhandled error in a typical Express app tends to leak a stack trace, a file path, or the raw database error straight back to the client, exactly the kind of detail an attacker uses for reconnaissance (framework version, folder structure, query syntax) before building a targeted exploit. Funnelling every error through one handler means that information never leaves the server, regardless of which route or layer it came from, while the real detail is still logged for debugging. That matters more as the platform grows: a bug in a gig-creation or booking endpoint built later inherits this same protection automatically, rather than every new feature needing its own careful error handling to avoid accidentally disclosing something.


Combining these means that the route handler doesn't need its own error-response boilerplate as it will either throws/passes an `AppError` with the right status code, or lets the error handler catch anything unexpected and respond safely by default.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Bookings and Transactions
Clients book a package on a live gig through `POST /api/bookings`. Each booking creates one simulated transaction record at the same moment, and that record keeps its own copy of the platform cut for the order.

### Creating a booking
* Only accounts with the `client` role can create bookings. Freelancers and admins receive `403`.
* The request carries the gig id, the package id, a start date, a project brief and an optional phone number. The schema is strict, so a request that adds a `price` or any other unknown field is rejected with `400`.
* The server reads the price from the stored gig package. The client never sends an amount, so the amount charged cannot be changed from the browser or from Postman.
* Gigs that are drafts, deleted, removed by an admin or owned by a suspended freelancer return `404`. This avoids confirming that a hidden gig exists.
* The brief goes through the same HTML stripping as every other free text field. The start date has to be a real calendar date between tomorrow and one year ahead.

### Transaction records
Every booking has exactly one transaction. A unique index on the `booking` field stops a second record from being attached to the same booking.

The platform cut depends on the size of the order:

| Order amount | Size tier | Platform cut |
|---|---|---|
| Below R1,000 | small | 5% |
| R1,000 up to R4,999.99 | medium | 6% |
| R5,000 and above | large | 7% |

* The tier is worked out on the server from the price of the booked package. Freelancers cannot choose a tier for their gig.
* `utils/platformCut.js` calculates the cut in whole cents, rounded half up. The transaction stores the percentage and the cut amount next to the freelancer's earnings and the full amount.
* The transaction model refuses a new record whose cut does not match the current rule, and refuses any record whose cut and earnings do not add up to the amount.
* Money fields are immutable once saved. Only the status can change later, from `paid_simulated` to `refunded_simulated`.

### Keeping bookings and transactions together
The local MongoDB setup runs as a single server, which does not support multi document transactions. The booking service creates both ids up front and validates both records before writing either one. A failed transaction save makes the service delete the booking again, so a confirmed booking never exists without a payment record.

### Viewing bookings
* `GET /api/bookings/mine` lists the signed in client's own bookings together with their receipts.
* `GET /api/bookings/:id` is limited to the client and freelancer on that booking, while admins can view any booking. Other users receive `404`, which is the same answer as a booking that does not exist.

### Rate limiting
`POST /api/bookings` uses `bookingLimiter` from `middleware/rateLimitMiddleware.js`. It allows 20 booking requests per IP address in 15 minutes by default, set through `RATE_LIMIT_BOOKING_MAX`. A blocked request receives `429` with a `retryAfterSeconds` value.

**Benefits for HustleHub+:** Bookings are where money changes hands on the platform, which makes them the most likely target for tampering. Reading the price from the stored gig means a client cannot edit a request to pay R50 for a R5,000 package. Storing the cut on each transaction means a later change to the fee rules does not rewrite past income figures, and both the admin cut report and each freelancer's income page rely on those figures staying fixed. The rate limit stops a script from flooding a freelancer with fake orders or filling the transactions collection with junk records.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Code Structure
The backend follows a layered structure so each part of a request has a single responsibility:

| Folder | What it does |
|---|---|
| `routes/` | Defines HTTP endpoints and wires them to middleware and controllers (`authRoutes.js`) |
| `controllers/` | Handles the request/response cycle and delegates the actual work to services (`authController.js`) |
| `services/` | Business logic for registration and login (`authService.js`); `bookingService.js` creates bookings with their transactions and controls who can view them; `incomeService.js` calculates freelancer earnings and income summaries |
| `models/` | Current in-memory user store (`userModel.js`), standing in for the database until it's introduced |
| `middleware/` | Cross-cutting concerns: authentication (`authMiddleware.js`), input sanitisation (`sanitizeMiddleware.js`) and centralized error handling (`errorMiddleware.js`) |
| `validation/` | Request validation schemas (`authValidation.js`) and shared safe text helpers (`commonValidation.js`) |
| `utils/` | Supporting helpers for password hashing (`password.js`), JWT (`jwt.js`), and `platformCut.js` works out the size tier and the platform cut in whole cents |
| `config/` | Reserved for environment/app configuration as it's introduced |
  
This separation keeps a route from talking to the database directly, and means validation and error handling are applied consistently rather than duplicated per endpoint.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Postman Testing

[View the Postman Testing Screenshots (First Test Batch)](images/HustleHub_Postman_Test_1.png)


[View the Postman Testing Screenshots (Second Test Batch)](images/HustleHub_Postman_Test_2.png)

Every endpoint is covered by the Postman collection under [`postman/`](postman/) and is runnable either through the Postman desktop app or from the command line via [Newman](https://www.npmjs.com/package/newman).

### What the collection covers
119 requests across `Health`, `Register`, `Login`, `Me`, `Sanitisation`, `Gigs`, `Bookings`, `Income`, and `Two Factor`, testing both valid and invalid cases per endpoint:
* Valid registration (client, freelancer, and default account type)
* Missing/malformed fields, passwords and names outside allowed length, malformed email
* **Duplicate email** → `409 Conflict`
* **Privilege escalation attempt** (`accountType: "admin"`) → correctly rejected with `400`
* Valid login, wrong password, and non-existent email → the last two return the *same* generic `401` message, so a failed login never reveals whether the email exists
* `GET /api/auth/me` with a valid token, no token, a malformed header, and a garbage token
* An unmatched route (`GET /`) → clean `404` JSON, no stack trace leaked
* **Sanitisation**: operator injection in body and query, prototype pollution, dotted keys, unknown fields, script-only names, HTML stripping and oversized bodies
* **Bookings** (19 requests): booking a basic and a standard package with the cut checked to the cent, a client trying to send their own `price`, a freelancer trying to book, a deleted gig, a start date in the past and a date that does not exist, a phone number from outside South Africa, an operator injection in `gigId`, and another freelancer trying to read a booking that is not theirs.
* **Income** (13 requests): freelancer viewing received bookings with net earnings and tax summary, client forbidden from viewing received bookings, client forbidden from completing bookings, other freelancer forbidden from status changes, status validation, mass assignment prevention, freelancer completing booking, completed booking finality, client cancelling before start date with simulated refund, net income retention after refund, status filtering, and query operator injection protection.
* **Two Factor** (21 requests): setting up 2FA with a code generated inside Postman, a wrong code and a badly formatted code, a pending token used on a protected route, a tampered pending token, a session token sent where a pending token belongs, verifying with a real code, replaying a code that was already used, and turning 2FA off with and without the right password.

Each request has its own assertions (status code plus relevant response content) in its **Tests** tab, so a run produces a pass/fail result per case rather than something that has to be eyeballed.

### Running via Postman Desktop
1. **Import** both `postman/HustleHub.postman_collection.json` and `postman/HustleHub.postman_environment.json` into Postman.
2. Select the **HustleHub+ Local** environment from the dropdown (top right of your screen).
3. Start the server via your terminal (`npm run dev` from `backend/`).
4. Open the collection → **Run** → confirm all requests pass.

### Running via Newman (CLI)
With the server running, from `backend/`:
```bash
npm run test:postman
```
This runs the full collection headlessly and prints a pass/fail summary, this is useful for quickly re-verifying nothing broke after a change, without opening Postman.

**Note:** the register-valid requests generate a unique email per run (via a pre-request script), so the collection can be re-run against the same server repeatedly without hitting false `409 Conflict` failures.

### Running the whole suite with one command
```bash
cd backend
npm run test:api
```
This starts its own server and throwaway database, seeds an admin with a random password, runs every collection, and drops the database afterwards, so it is safe to run at any time and never touches your real data. It runs five suites:

| Suite | Collection | What it proves |
|---|---|---|
| `part1-auth` | `HustleHub.postman_collection.json` | Registration, login, validation, sanitisation, gigs, bookings, transactions, income |
| `admin-rbac-security` | `HustleHub.admin-rbac.postman_collection.json` | Role denials on every admin endpoint, token tampering, half-finished (2FA) tokens refused, suspension and lock-out, password policy and account lockout, cut calculations, reports and takedowns, refunds, security headers, CSP and CORS |
| `currency` | `HustleHub.currency.postman_collection.json` | Display currency: authentication required, the rates endpoint, saving a preference, strict rejection of invalid input, nothing leaked from the rate provider |
| `tax` | `HustleHub.tax.postman_collection.json` | The income and tax estimate: exact money from real bookings, tax recomputed from an independent copy of the SARS table, freelancers only, validation, and refunds leaving income |
| `rate-limiting` | `HustleHub.rate-limit.postman_collection.json` | Register, login and currency limits, successful logins not counted, `429` body and headers (run against a server started with low limits) |

By default the test server has no exchange rate key, so the rates endpoint is expected to answer `503` and a run never calls the rate provider. To check the real `200` response, put `FREECURRENCY_API_KEY` and `NEWMAN_CURRENCY_LIVE=true` in `backend/.env`, then run `npm run test:api` (one provider call, the rates are cached). The process exits non-zero if any assertion fails. HTML, JSON and JUnit reports are written to `backend/reports/newman/`.

### Test evidence
**Newman, the whole suite (`npm run test:api`)**

![Newman summary: all four suites pass with 0 failed assertions](images/newman-summary.png)

All four suites pass: 119 + 104 + 38 + 23 = **284 requests** and 158 + 195 + 76 + 36 = **465 assertions**, with **0 failed**. The reports for each suite are written to `backend/reports/newman/`.

**Postman Desktop, the Part 1 collection**

![Postman Runner results for the HustleHub+ API collection: 158 tests, 0 errors](images/postman-runner-part1.png)

The same collection run in the Postman Runner against the **HustleHub+ Local** environment: 1 iteration, **158 tests**, **0 errors**, finished in about 12 seconds. The count matches the 158 assertions Newman reports for `part1-auth`, so the two tools agree.

### Backend unit tests
```bash
cd backend
npm run test:unit
```
Uses Node's built-in test runner, so there is nothing to install and no database or server is needed. Covers the token rules above: session tokens accepted, pending, forged, unsigned, expired and wrong-algorithm tokens refused.

### Frontend tests
```bash
cd frontend
npm test
```
[View the Frontend Testing Screenshots](FrontendTests/TestsPassed.png)


Runs the Vitest suite (component rendering, form input and submission, and API client behaviour).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## CI/CD Pipeline

[![CI](https://github.com/EMWCCN/insy7314-2026-g1-insy7314-2026-hustlehub-plus-part1-st10449392/actions/workflows/ci.yml/badge.svg)](https://github.com/EMWCCN/insy7314-2026-g1-insy7314-2026-hustlehub-plus-part1-st10449392/actions/workflows/ci.yml)

Every push to `main` and every pull request into `main` runs the pipeline in [`.github/workflows/ci.yml`](.github/workflows/ci.yml). A pull request cannot be merged with confidence until it is green, and nothing in the file uses `continue-on-error`, so **any failing step turns the whole run red**.

### The four jobs
The jobs run in parallel on `ubuntu-latest`.

| Job | What it runs | What makes it fail |
|---|---|---|
| **Backend** (lint, unit tests, API tests) | `npm ci`, then `npm run lint` (ESLint with the security plugin), `npm run test:unit` (Node's test runner), and `npm run test:api`: Newman runs all five Postman collections (auth, admin/RBAC/security, currency, tax and rate limiting) against a real server and a MongoDB 7 service container | A lint error, a failing unit test, or a single failed Newman assertion |
| **Frontend** (lint, tests, build) | `npm ci`, `npm run lint`, `npm test` (Vitest, 97 tests), `npm run build` | A lint error, a failing test, or a build that does not compile |
| **Static analysis and dependency audit** | Semgrep with four rule sets, and `npm audit` on the production dependencies of both apps. See *Static Analysis* below | Any Semgrep finding, or any high or critical vulnerability in a production dependency |
| **Docker** (build the images and run the whole stack) | Writes a throwaway `.env` with random secrets, runs `docker compose up --build -d --wait` (MongoDB, the API and the nginx web container), then `scripts/docker-smoke.sh` | A container that does not build, does not become healthy, or fails the smoke test |

The smoke test goes through nginx over HTTPS, the same way a browser does. It checks the health endpoint, that an HTTP request is redirected to HTTPS, that the security headers are sent, that a user can register and log in (so MongoDB is really being used), that an admin login is stopped until 2FA is done, and that the logs contain the request, register and login events but never the password or the full email address. So the pipeline proves that **both Dockerfiles build and the whole stack works together**, not just that each part passes its own tests.

### Design decisions
* **Fails loudly.** Semgrep runs with `--error`, `npm audit` with `--audit-level=high`, `docker compose up` with `--wait`, and Newman exits non-zero on one failed assertion. A green tick therefore means something.
* **Real databases and real servers.** The API tests run against MongoDB 7 and a real Express process, not mocks. The rate-limit suite starts a second server with low limits so the limiter can be tested properly.
* **Least privilege.** The workflow has `permissions: contents: read`, so a compromised step cannot push code or edit the repository. The only secrets are random values created inside the Docker job and thrown away with the runner, so the repository has no pipeline secrets to leak.
* **Pinned actions.** Every third-party action is pinned to a full commit SHA instead of a tag like `@v4`, because a tag can be moved to malicious code after it was reviewed. The version is kept in a comment beside the SHA.
* **Reports are kept.** The Newman reports and the Semgrep results are uploaded as artifacts (`newman-reports`, `static-analysis-results`) even when a step fails, so a failure can be investigated from the run page.
* **Fast feedback.** npm downloads are cached, and a newer push to the same branch cancels the older run.
* **Updates are tested before they are merged.** [`.github/dependabot.yml`](.github/dependabot.yml) opens weekly pull requests for npm packages, the Docker base images and the GitHub Actions themselves, and this pipeline tests each one. Dependabot waits 7 days after a release before suggesting it, so a freshly published (and possibly compromised) version is not adopted straight away.

### The pipeline catching a real mistake
The pipeline has failed for a real reason, which shows it does what it says. One pull request was merged with an out-of-date `backend/package.json` that was missing the `lint` script and the `pino` logging dependency. The run went red in two jobs: the Backend job stopped with `Missing script: lint`, and the Docker job stopped with `Cannot find module 'pino'` because the API container crashed on start and never became healthy. The cause was found from the job logs, `package.json` was corrected, and the next run was green. A local test run had not caught it because the local `node_modules` still had the package installed, which is exactly the kind of mistake a clean `npm ci` in CI exists to find.

### Running the same checks locally
```bash
cd backend
npm ci
npm run lint
npm run test:unit
npm run test:api       # starts its own throwaway server and database, needs MongoDB running

cd ../frontend
npm ci
npm run lint
npm test
npm run build

cd ..
docker compose up --build -d --wait     # needs a .env, see Getting Started
bash scripts/docker-smoke.sh
```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Static Analysis

Static analysis reads the source code without running it and flags patterns that are known to be dangerous. It runs in the **Static analysis and dependency audit** job of the pipeline, and the job is red if it finds anything, so a security problem cannot be merged unnoticed.

### What runs
| Tool | What it checks | Where it runs | Fails the build when |
|---|---|---|---|
| **Semgrep** (open source), rule sets `p/javascript`, `p/nodejs`, `p/owasp-top-ten`, `p/dockerfile` | Injection, unsafe use of cryptography, insecure patterns in Express and Node code, OWASP Top 10 patterns, insecure Dockerfile instructions. Scans the whole repository: backend, frontend, Dockerfiles and the nginx configuration | CI, every push and pull request | There is **any** finding (`--error`) |
| **ESLint** with `eslint-plugin-security` | Unsafe regular expressions (ReDoS), `eval`, `child_process`, object-key injection, timing-unsafe comparisons, plus ESLint's bug rules. The frontend uses ESLint with the React hooks rules | CI, Backend and Frontend jobs | A lint error |
| **`npm audit`** | Known vulnerabilities (CVEs) in the production dependencies of the backend and the frontend | CI, same job as Semgrep | A **high** or **critical** vulnerability |
| **Dependabot** | New versions of dependencies, Docker base images and GitHub Actions | GitHub, weekly | It opens a pull request, which the pipeline then tests |

Semgrep was chosen because it is free for private repositories, understands JavaScript, Node.js and Docker, and works from a single command with no account. GitHub's own CodeQL scanning on a private repository needs a paid GitHub plan.

### Results
* The Semgrep step passes on `main` with **zero findings**.
* `npm audit --omit=dev` reports **0 vulnerabilities** for the production dependencies of both the backend and the frontend.
* Both results are saved as artifacts on every run: `static-analysis-results` contains `semgrep.sarif` (machine readable, can be opened in a SARIF viewer) and `semgrep.txt` (plain text).
* Four moderate advisories remain in the frontend's **development** tooling (the Vite/Vitest toolchain). They are not part of the built website or the Docker image, so they do not affect users; they are listed under *Known limitations* in the Security Review.

### What the first scans found, and what was done
The first scans (Semgrep, `npm audit` and a review of the pipeline itself) did not start clean. Each finding was understood, fixed at its cause, and verified by re-running the tests rather than silenced:

| Finding | Why it matters | Fix |
|---|---|---|
| **8 vulnerable production dependencies in the backend** (1 critical in `proxy-addr`, 2 high in `body-parser` and `zod`, 4 moderate, 1 low) and **6 in the frontend** (2 high) | Known, published weaknesses in code the app ships. `proxy-addr` decides which client IP the rate limiter and the logs see, and `body-parser` reads every request | Updated with `npm audit fix`, then the whole test suite and Newman were re-run to confirm nothing broke. Both apps now report 0 |
| **AES-GCM decryption without a fixed authentication tag length** (`secretBox.js`, which encrypts the 2FA secrets) | With a shorter tag accepted, a forged ciphertext is far easier to pass off as genuine | The tag length is fixed at 16 bytes when creating the cipher, and the stored length is checked before decrypting. A unit test covers a shortened tag |
| **nginx used the `$host` variable in a redirect** | `$host` comes from the request's `Host` header, which the client controls, so a crafted request could bounce a user to another site | The redirect uses a configured `PUBLIC_HOST` value and `$proxy_host` instead of the client's header |
| **Actions referenced by tag** (for example `@v4`) | A tag can be moved to different code after it was reviewed, which is how pipelines get taken over | Every action is pinned to a full commit SHA, and Dependabot proposes updates |
| **No quarantine on new dependency versions** | A package version published minutes ago, possibly by a hijacked account, would be proposed at once | Dependabot `cooldown` of 7 days |

### How to run it yourself
```bash
pip install semgrep
semgrep scan --config p/javascript --config p/nodejs --config p/owasp-top-ten --config p/dockerfile --exclude node_modules --exclude reports --exclude dist --metrics=off --error

cd backend && npm run lint && npm audit --omit=dev --audit-level=high
cd ../frontend && npm run lint && npm audit --omit=dev --audit-level=high
```
The same results appear on the **Actions** tab: open a run, then the *Static analysis and dependency audit* job, and download the `static-analysis-results` artifact.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Security Review

This is the review of the finished system: what could go wrong, what stops it, how that is proven, and what is still not covered. Every control below is in the code and has a test, a Postman/Newman request, or a CI check behind it, so the claim can be re-checked and does not rest on this page.

**How the review was done**
1. Every route was listed and checked for the three things an attacker needs: is input validated, is the caller authenticated, is the caller allowed. Every route that takes a body, a query or an `:id` goes through `validate(...)`, and the only public routes are register, login, the 2FA login step, health, currency rates and the public gig listing.
2. The code was searched for the usual dangerous patterns (`eval`, string-built queries, `innerHTML` / `dangerouslySetInnerHTML`, secrets in code, `Math.random` for security). None were found in the shipped code.
3. Git history was scanned for secrets. None were committed; the compose file only reads `${MONGO_PASSWORD}` from the environment.
4. Semgrep (OWASP Top 10, Node.js, JavaScript and Dockerfile rules) and `npm audit` run on every push in CI and fail the build on a finding. The first runs found real issues, listed in *What the review found and fixed*.
5. The whole API was attacked with Newman: forged and tampered tokens, other users' ids, wrong roles, injection payloads, oversized bodies and rate-limit floods (five suites, 337 requests and 578 assertions at the time of writing).

### Threats and the protections against them

**1. Injection (OWASP A03)**

| Threat | Protection | Where it is proven |
|---|---|---|
| NoSQL operator injection, for example `{"email": {"$ne": null}}` | Request bodies, queries and params are checked by strict zod schemas that reject unknown fields. Keys starting with `$` or containing `.` are rejected before they reach a query. Values used in queries are cast with `String()`. | Newman sanitisation requests; validation unit tests |
| Regex injection / ReDoS through search text | Search text is escaped before it is used in a pattern | Code review (`gigService`) |
| Mass assignment (sending `role: "admin"`, `price` or `platformCut`) | Unknown fields are refused. Price, platform cut and tax are always calculated on the server and never read from the client. | RBAC and booking Newman suites |
| Oversized payloads | `express.json({ limit: '10kb' })` | Code review (`app.js`) |

**2. Cross-site scripting (OWASP A03)**

| Threat | Protection | Where it is proven |
|---|---|---|
| Stored script in a gig title, brief or report | Free text is cleaned with sanitize-html on the way in. React escapes everything it renders, and the frontend has no `innerHTML`, `dangerouslySetInnerHTML` or `eval`. | Newman sanitisation requests; frontend tests |
| Injected script running anyway | A strict Content Security Policy with no `unsafe-inline` and no `unsafe-eval`, `frame-ancestors 'none'`, `nosniff` | CSP tests; see *Security Headers and CSP* |
| Malicious image or redirect URLs | Image URLs must be https. The post-login redirect only accepts paths on the same site. | `safeRedirectPath` tests |

**3. Broken authentication (OWASP A07)**

| Threat | Protection | Where it is proven |
|---|---|---|
| Stolen password database | Passwords hashed with argon2id, never stored or logged in plain text | Auth tests |
| Password guessing and credential stuffing | Account lockout (5 wrong passwords locks the email for 15 minutes, unknown emails included, so it does not reveal which accounts exist), plus per-IP rate limits on login, register and 2FA | `lockoutFlow` tests; rate-limit Newman suite |
| Knowing which emails exist from the response time | Login runs a dummy hash when the email is unknown, so both cases take about the same time. Error messages are the same for a wrong email and a wrong password. | Auth tests |
| Weak or reused passwords | Password policy: length, an offline list of common passwords, common substitutions (`P@ssw0rd`), the name or email inside the password, and repeated characters | `passwordPolicy` tests |
| Forged or tampered login token | JWT with the algorithm pinned to HS256 (`alg: none` and other algorithms are refused), 1 hour lifetime, and the user is reloaded from the database on every request so a deleted or changed account stops working | `pendingToken` tests; Newman tamper requests |
| A half-finished login used as a full one | The short token issued between the password and the 2FA code carries a `purpose` claim and is signed with a separate derived key, so it is refused on every normal route | `pendingToken` tests |
| Stolen password but not the phone | TOTP two-factor authentication. Secrets are stored encrypted (AES-256-GCM with the tag length enforced). A used code cannot be replayed. Admin accounts must have 2FA by default. | `secretBox` tests; see *Two Factor Authentication* |
| Guessable signing secret | The server refuses to start in production if `JWT_SECRET` is missing, a placeholder, shorter than 32 characters or made of too few different characters. Outside production it logs a warning. | `validateConfig` tests (they start a real server process) |
| Session left open on a shared computer | Automatic logout after 15 minutes of inactivity | Frontend tests |
| Traffic read on the network | HTTPS with HSTS; in Docker, nginx terminates TLS and only nginx is exposed | See *HTTPS Implementation*; `docker-smoke.sh` |

**4. Broken access control (OWASP A01)**

| Threat | Protection | Where it is proven |
|---|---|---|
| Using a route without logging in | `requireAuth` on every route except the short public list above | Newman: every protected route without a token returns 401 |
| A client calling freelancer or admin routes | `requireRole(...)` on each route; all admin routes sit behind one router-level check | RBAC Newman suite |
| Reading or changing another user's booking, gig or earnings | Ownership is checked in the service, not only in the route, and a stranger gets 404, so an id cannot be used to learn that a record exists. The tax estimate is built from the logged-in freelancer's own bookings only. | RBAC and booking Newman suites |
| Changing a price or tax figure after booking | The price, platform cut and tax-relevant fields are immutable once saved | Booking model tests |

**5. Other threats**

| Threat | Protection | Where it is proven |
|---|---|---|
| Cross-site request forgery | The API uses a bearer token in the `Authorization` header, not cookies, so a foreign site cannot make the browser attach it. CORS only allows the configured frontend origin. | CORS Newman requests |
| Denial of service by flooding | Rate limits on login, register, 2FA, bookings, reports, gig writes and currency, a 10 kb body limit | Rate-limit Newman suite |
| Server-side request forgery | The only outgoing request is the currency lookup, to a fixed address; no user input is placed in the address | Code review |
| Leaking details in errors | Errors return a short message (plus a request id for server faults); stack traces and database errors stay in the server log | Code review (`errorMiddleware`) |
| Personal data in logs | Logs are JSON lines with passwords, tokens, headers and bodies never recorded, emails masked, and values redacted by field name. The same lines go to Better Stack. | `logger` and `authEvents` tests; see *Logging and Monitoring* |
| Vulnerable dependencies | `npm audit` (production, high and above) fails CI, Dependabot opens update PRs with a 7-day cooldown, GitHub Actions are pinned to commit SHAs | CI; 0 production vulnerabilities at the time of writing |
| Insecure code patterns | Semgrep with `--error` on every push | CI static-analysis job |
| Insecure containers | The API runs as a non-root user; the database is not published to the host and needs a login; secrets come from `.env` (git-ignored) | `docker compose ps`; `docker-smoke.sh` |
| Secrets in the repository | Secrets only in git-ignored `.env` files; `.env.example` holds placeholders | History scan, no secrets found |
| Attacks nobody noticed | Failed logins, lockouts, forbidden requests and rejected tokens are logged as named events that can be searched and alerted on | Better Stack live tail |

### What the review found and fixed
The review found real problems, and they were fixed rather than left in a list:

| Finding | Fix |
|---|---|
| `JWT_SECRET` was never checked. The placeholder in `.env.example` is long enough to look fine, and anyone who has read the repository could forge a token for any account, admin included. | Startup validation (`config/validateConfig.js`): production refuses to start, other environments warn. Tested with real server processes. |
| 2FA encryption accepted a shortened GCM authentication tag, which weakens tamper detection (found by Semgrep) | Tag length fixed at 16 bytes, and the length is checked when decrypting |
| CI actions referenced by mutable tags (`@v4`), so a changed upstream tag could run attacker code in the pipeline | Pinned to full commit SHAs |
| nginx used the request's `Host` header for its redirect, which a client controls (found by Semgrep) | Redirects use a configured `PUBLIC_HOST` |
| Login timing differed between existing and unknown emails | Dummy hash for unknown emails |
| Behind the proxy every user shared one IP, so one person's rate limit applied to everybody | `TRUST_PROXY=1` in Docker, tested |
| A 2FA pending token could have been accepted as a session token | `purpose` claim, separate key, refused by `requireAuth` |
| Eight vulnerable dependencies | Updated; `npm audit` now reports 0 for production |

### Known limitations
These are not fixed, and a reader should know about them:

* **Rate-limit counters live in each server process's memory.** One server instance is protected; several instances would each count separately, and a restart resets the counts. Production would use Redis. The account lockout is stored in MongoDB, so it does survive restarts and works across instances.
* **A login token cannot be revoked before it expires (at most 1 hour).** Logging out removes it from the browser only. A deleted or role-changed account stops working at once, because the user is reloaded on each request.
* **The token is kept in `sessionStorage`,** so a successful XSS attack could read it. The strict CSP, output escaping and sanitising are what reduce that risk; an HttpOnly cookie would remove it but needs CSRF protection added.
* **Registering with an email that is taken returns a conflict,** which tells an attacker that the email has an account. Login does not leak this, registration does; the register rate limit slows enumeration.
* **Lockout can be used to lock someone out on purpose** (five wrong guesses at their email). It was chosen over no lockout because it stops password guessing; it lasts 15 minutes and clears itself.
* **No 2FA recovery codes, no email verification and no password reset.** There is no email service in this project.
* **Payments are simulated,** so none of the payment-provider controls (PCI, webhooks, signed callbacks) apply.
* **The CSP allows images from any https address** so freelancers can link their own pictures; scripts, styles and frames are locked down.
* **Local development uses a MongoDB without a login** and a self-signed certificate in Docker (browsers show a warning). Neither would be used in production.
* **Admin 2FA is on by default but can be switched off by an environment setting,** for local work.
* **Logs contain IP addresses,** which are personal information under POPIA. They are only visible to the project's Better Stack account, and a retention period should be set there before real use.
* **No penetration test or dynamic scanner (DAST) was run.** The review combined code reading, Semgrep, dependency audits and Newman attacks, which find a lot but not everything.
* **Four moderate advisories remain in frontend development tools** (the Vite/Vitest toolchain). They are not part of the built site or the Docker image.

### Re-checking this review yourself
```bash
cd backend
npm run test:unit      # token, lockout, password policy, config and logging rules
npm run lint
npm audit --omit=dev   # production dependencies

cd ../frontend
npm test
npm audit --omit=dev
```
The Newman attack suites are described in *Postman Testing*, and CI runs everything above plus Semgrep on every push.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Video Demonstration

- https://youtu.be/AMx83iDjQBk

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## References
List of all references used during this project

Reference list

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
[Postman.com]: https://img.shields.io/badge/postman-FF6C37?style=for-the-badge&logo=postman&logoColor=white
[Postman-url]: https://www.postman.com/
[Helmet.js]: https://img.shields.io/badge/helmet-000000?style=for-the-badge&logoColor=white
[Helmet-url]: https://helmetjs.github.io/
[Zod.dev]: https://img.shields.io/badge/zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white
[Zod-url]: https://zod.dev/
[CORS.js]: https://img.shields.io/badge/cors-4B0082?style=for-the-badge&logoColor=white
[CORS-url]: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
