# Reading List — Assignment 11 (Users, JWT, Roles)

A full-stack Reading List built with **Express 5 + Mongoose** and **React (Vite) + React Router**. Assignment 11 adds user accounts (bcrypt-hashed passwords), stateless JWT authentication (`Authorization: Bearer <token>`), per-user books and statistics, and an `admin` role that is the only role allowed to edit or delete authors.

---

## Installation and Running

### Requirements

- Node.js 20.6+ (the npm scripts use `node --env-file=.env`)
- Docker (MongoDB runs from `compose.yaml`: `mongo:7.0`, bound to `127.0.0.1:27017`, data in the named volume `mongo_data`)

> **Why `mongo:7.0` and not `mongo:8`?** On this computer the `mongo:8` container exits immediately with *"MongoDB cannot start: Linux kernel versions 6.19.0 through 7.0.13 have a known incompatibility with this version of MongoDB"* (MongoDB issue SERVER-121912). Docker Desktop's Linux VM runs a kernel in that range, and the problem affects MongoDB 8.0 and newer only, so `compose.yaml` pins `mongo:7.0`. Mongoose and the application code need no changes.

### 1. Database

From the repository root:

```bash
docker compose up -d          # starts MongoDB 7.0 on 127.0.0.1:27017
docker compose ps             # check that the mongo service is running
```

With this setup `MONGODB_URI=mongodb://127.0.0.1:27017/readinglist`. A MongoDB Atlas connection string (`mongodb+srv://…`) also works in `MONGODB_URI` without any code change.

### 2. Environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Neither `.env` file is committed (`.gitignore` excludes `.env`); only the `.env.example` templates with placeholder values are.

**`server/.env`**

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `3000` | Port the Express API listens on. |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The only origin allowed by CORS (`Access-Control-Allow-Origin`). |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/readinglist` | Connection string (local Docker or Atlas `mongodb+srv://…`). |
| `JWT_SECRET` | random, **≥ 32 characters** | HMAC key used to sign and verify tokens (HS256). The server refuses to start (`process.exit(1)`) if it is missing or shorter than 32 characters. |
| `JWT_EXPIRES_IN` | `1h` | Token lifetime written into the `exp` claim. |
| `SEED_PASSWORD` | ≥ 8 characters | Password given to the three users created by `npm run seed`. |
| `ADMIN_EMAIL` | `admin@example.com` | Email of the administrator created or updated by `npm run seed-admin`. |
| `ADMIN_PASSWORD` | ≥ 8 characters | Password for that administrator. |

A secret can be generated with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

**`client/.env`**

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Base URL the React request helper prepends to every API path. |

### 3. Server (port 3000)

```bash
cd server
npm install
npm run seed         # wipes books/authors/users, then inserts 3 users, 4 authors, 8 books
npm run seed-admin   # optional: creates or updates ADMIN_EMAIL with ADMIN_PASSWORD and role "admin"
npm run dev          # http://localhost:3000 (node --watch)
```

`npm run seed` creates `alice@example.com` and `bob@example.com` (role `user`, four books each) and `admin@example.com` (role `admin`), all with `SEED_PASSWORD`. `npm run seed-admin` is an upsert, so it can also be used to reset the admin's password or promote an existing account.

### 4. Client (port 5173)

```bash
cd client
npm install
npm run dev          # http://localhost:5173
```

Open `http://localhost:5173`, log in as one of the seeded users, or register a new account.

### 5. Regenerating the evidence

With the server running and freshly seeded:

```bash
bash scripts/curl-evidence.sh > evidence.md
```

---

## File Organization

```text
├── compose.yaml                  # Local mongo:7.0 with named volume mongo_data (127.0.0.1:27017)
├── scripts/
│   └── curl-evidence.sh          # Produces the 19 curl requests + timing/bcrypt/jwt experiments
├── evidence.md                   # Output of curl-evidence.sh (copied into this README)
├── mongosh-users.txt             # db.users.findOne()
├── mongosh-books.txt             # db.books.findOne()
├── preflight.txt                 # OPTIONS preflight response
├── server/
│   ├── server.js                 # App setup, middleware order, route table, startup
│   ├── seed.js                   # npm run seed  (users, authors, per-user books)
│   ├── seed-admin.js             # npm run seed-admin (upsert administrator)
│   ├── .env.example
│   ├── middleware/
│   │   ├── logger.js             # requestLogger: method, URL, status, duration
│   │   ├── auth.js               # requireAuth (JWT → req.user) and requireRole(...roles)
│   │   └── validateId.js         # 400 for a malformed :id
│   ├── models/
│   │   ├── User.js               # email (unique, lowercase), passwordHash (select: false), role
│   │   ├── Book.js               # + owner ref; unique index (owner, title, author), case-insensitive
│   │   ├── Author.js
│   │   └── toJSON.js             # _id → id, removes __v and passwordHash
│   ├── routes/
│   │   ├── auth.js               # register, login, me
│   │   ├── books.js              # CRUD + stats, every query scoped to req.user
│   │   └── authors.js            # CRUD; update/delete are admin-only in server.js
│   └── utils/
│       └── errorHandler.js       # ValidationError → 400, CastError → 400, 11000 → 409
└── client/
    ├── .env.example
    └── src/
        ├── main.jsx              # BrowserRouter + AuthProvider
        ├── App.jsx               # /login, protected /, fallback redirect
        ├── AuthContext.jsx       # session state, localStorage persistence, login/register/logout
        ├── ProtectedRoute.jsx    # redirects to /login and remembers the requested page
        ├── api/
        │   ├── request.js        # shared fetch helper: adds Bearer token, handles 401
        │   ├── auth.js           # login, register, fetchMe
        │   ├── books.js
        │   └── authors.js
        ├── pages/
        │   ├── LoginPage.jsx     # login / register form, shows server error messages
        │   └── BooksPage.jsx     # signed-in user, logout button, books, stats, authors
        └── components/
            ├── AuthorsPanel.jsx  # Edit/Delete buttons only rendered for admins
            ├── BookForm.jsx
            ├── BookList.jsx
            ├── FilterBar.jsx
            └── StatsPanel.jsx
```

---

## Middleware Order

In the order they are registered in `server/server.js`:

1. **`requestLogger`** — first, so every request is timed and logged, including ones rejected later with 400/401/403/404. It logs only method, URL, status and duration, never the body or the `Authorization` header.
2. **`cors({ origin: CLIENT_ORIGIN, exposedHeaders: ["X-Total-Count"] })`** — before any authentication, because the browser's `OPTIONS` preflight carries no token; if `requireAuth` ran first the preflight would get a 401 without CORS headers and the browser would block the real request.
3. **`express.json()`** — parses JSON bodies so `req.body` is available to the auth and book handlers.
4. **Malformed-JSON handler** — a 4-argument middleware placed right after the parser that turns its `SyntaxError` into `400 {"error":"Malformed JSON in request body"}` instead of a 500.
5. **Public auth routes** (`POST /api/auth/register`, `POST /api/auth/login`) — registered before `requireAuth` because a user cannot have a token before logging in.
6. **`requireAuth` on path prefixes** (`/api/me`, `/api/books`, `/api/stats`, `/api/authors`) — applied with `app.use(prefix, …)`, so any route added under those prefixes later is protected automatically. It verifies the token (HS256 only), loads the user from MongoDB and sets `req.user`.
7. **`requireRole("admin")`** — only on `PATCH`/`DELETE /api/authors/:id`; it must run after `requireAuth` because it reads `req.user.role` (the role from the database, not from the token).
8. **`validateId`** — on every `/:id` route, returning `400 Invalid id` for a non-24-hex id before any database query. On the admin routes it runs after `requireRole`, so a normal user gets 403 no matter what id is sent.
9. **JSON 404** for unmatched `/api` paths — after all routes, so only requests nothing else handled reach it.
10. **Error handler** (4 arguments) — last, so any error passed with `next(err)` (for example a database outage inside `requireAuth`) becomes `500 {"error":"Something went wrong"}` without leaking details.

---

## Why 72 bytes?

bcrypt only uses the **first 72 bytes** of its input; anything after that is silently ignored, so two long passwords that share the same first 72 bytes would hash to a match. Instead of accepting a password that is only partly protected, `POST /api/auth/register` rejects it with `400 "Password must be at most 72 bytes"`. The check uses `Buffer.byteLength(password, "utf8")` rather than `password.length`, because the limit is in bytes, not characters: Turkish letters such as `ğ` or `ş` take 2 bytes in UTF-8 and an emoji takes 4, so a 40-character password can already be over the limit. The minimum length (8) is checked in characters, since that rule is about what the user types.

---

## Testing Evidence (curl --include)

All 19 requests were produced by `scripts/curl-evidence.sh` against the seeded database. Tokens come from logging in as `alice`, `bob` and `admin`; long tokens are shown as variables (`$ALICE_TOKEN`, `$BOB_TOKEN`, `$ADMIN_TOKEN`).

**How the special tokens were made:**

- **Tampered token** — Alice's real token was split into `header.payload.signature`, the payload was base64url-decoded, `role` was changed from `"user"` to `"admin"`, the payload was re-encoded, and the **original signature was kept**:

  ```js
  const [h, p, s] = ALICE_TOKEN.split(".");
  const payload = JSON.parse(Buffer.from(p, "base64url").toString());
  payload.role = "admin";
  const tampered = [h, Buffer.from(JSON.stringify(payload)).toString("base64url"), s].join(".");
  ```

- **Expired token** — signed with the **real** `JWT_SECRET` and HS256, for Alice's id, with `iat` two hours ago and `exp` one hour ago, so the signature is valid and only the expiry fails:

  ```js
  const now = Math.floor(Date.now() / 1000);
  jwt.sign({ sub: ALICE_ID, role: "user", iat: now - 7200, exp: now - 3600 },
           process.env.JWT_SECRET, { algorithm: "HS256" });
  ```

### 1. Register (201, no hash in the response)

```text
$ curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"$NEW_EMAIL\",\"password\":\"Password123\"}"
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/me
Content-Type: application/json; charset=utf-8
Content-Length: 165
ETag: W/"a5-TlYTE218K0zIssWbY7PvjqNfQpk"
Date: Mon, 07 Dec 2026 17:44:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"newuser1796665445@example.com","role":"user","createdAt":"2026-12-07T17:44:06.410Z","updatedAt":"2026-12-07T17:44:06.410Z","id":"6b16f066a71d84a37817d78b"}
```

### 2. Register with an extra "role": "admin" field (201, still a normal user)

```text
$ curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"$ROLE_EMAIL\",\"password\":\"Password123\",\"role\":\"admin\"}"
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/me
Content-Type: application/json; charset=utf-8
Content-Length: 164
ETag: W/"a4-XhO8plA9Y7hW819VRph0m285GUE"
Date: Mon, 07 Dec 2026 17:44:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"sneaky1796665445@example.com","role":"user","createdAt":"2026-12-07T17:44:06.814Z","updatedAt":"2026-12-07T17:44:06.814Z","id":"6b16f066a71d84a37817d78c"}
```

### 3. Duplicate email (409)

```text
$ curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"alice@example.com\",\"password\":\"Password123\"}"
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 39
ETag: W/"27-Nu42EHCma67NuR3q8UmQ1ieWUJ4"
Date: Mon, 07 Dec 2026 17:44:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Email is already registered"}
```

### 4. Invalid email (400)

```text
$ curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"not-an-email\",\"password\":\"Password123\"}"
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 79
ETag: W/"4f-EU9JrNz6B68K6IJU7+m7TtYIBuI"
Date: Mon, 07 Dec 2026 17:44:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Email must be a valid email address"]}
```

### 5. Too-short password (400)

```text
$ curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"short@example.com\",\"password\":\"abc\"}"
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 50
ETag: W/"32-yKPTcGY2No8Bdpwo3cggLrytjXk"
Date: Mon, 07 Dec 2026 17:44:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Password must be at least 8 characters"}
```

### 6. Login (200)

```text
$ curl --include -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"alice@example.com\",\"password\":\"$SEED_PASSWORD\"}"
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 364
ETag: W/"16c-pTtH+wQUqFDQSWgXzhGUKxOrcQ8"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE2ZjA0MmQ3YmViNGU1N2RmMDJiYzciLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY2NTQ0OCwiZXhwIjoxNzk2NjY5MDQ4fQ.Lq0ZJh-jmAye1u2KBGbKdkYIYeD3ssZXbbAJ3ou1C-g","user":{"email":"alice@example.com","role":"user","createdAt":"2026-12-07T17:43:30.183Z","updatedAt":"2026-12-07T17:43:30.183Z","id":"6b16f042d7beb4e57df02bc7"}}
```

### 7. Login with a wrong password (401)

```text
$ curl --include -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"alice@example.com\",\"password\":\"WrongPassword1\"}"
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### 8. Login with an unknown email (401, identical to the wrong-password response)

```text
$ curl --include -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"nobody@example.com\",\"password\":\"WrongPassword1\"}"
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### 9. GET /api/me with a token (200)

```text
$ curl --include "$API/api/me" -H "Authorization: Bearer $ALICE_TOKEN"
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 153
ETag: W/"99-bN5ZwZsEYPuOvsFtOWyYAD7bEzo"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"alice@example.com","role":"user","createdAt":"2026-12-07T17:43:30.183Z","updatedAt":"2026-12-07T17:43:30.183Z","id":"6b16f042d7beb4e57df02bc7"}
```

### 10. GET /api/me without a token (401)

```text
$ curl --include "$API/api/me"
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 11. Tampered token: role changed to admin in the payload, signature unchanged (401)

```text
$ curl --include "$API/api/me" -H "Authorization: Bearer $TAMPERED_TOKEN"
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 12. Expired token: signed with the real secret but exp one hour in the past (401)

```text
$ curl --include "$API/api/me" -H "Authorization: Bearer $EXPIRED_TOKEN"
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 13. Alice requests a book owned by Bob (404)

```text
$ curl --include "$API/api/books/$BOB_BOOK_ID" -H "Authorization: Bearer $ALICE_TOKEN"
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 14. Alice creates a book with "owner": Bob's id in the body (201, owner is Alice)

```text
$ curl --include -X POST "$API/api/books" -H "Authorization: Bearer $ALICE_TOKEN" -H "Content-Type: application/json" -d "{\"title\":\"Owner Test Book\",\"author\":\"$AUTHOR_ID\",\"year\":2020,\"owner\":\"$BOB_ID\"}"
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b16f068a71d84a37817d78f
Content-Type: application/json; charset=utf-8
Content-Length: 300
ETag: W/"12c-p1d0zucZ2YzDMtu9HL1CFJxiWX0"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Owner Test Book","author":{"name":"Carl Sagan","id":"6b16f042d7beb4e57df02bcb"},"year":2020,"genre":"other","read":false,"rating":null,"tags":[],"owner":"6b16f042d7beb4e57df02bc7","createdAt":"2026-12-07T17:44:08.969Z","updatedAt":"2026-12-07T17:44:08.969Z","id":"6b16f068a71d84a37817d78f"}
```
Alice's id: `6b16f042d7beb4e57df02bc7`, Bob's id: `6b16f042d7beb4e57df02bc8`.

### 15. A normal user deletes an author (403)

```text
$ curl --include -X DELETE "$API/api/authors/$AUTHOR_ID" -H "Authorization: Bearer $ALICE_TOKEN"
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 61
ETag: W/"3d-dDbf/B1Eo7LPZXyXNfiJvG4gFOA"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"You do not have permission to perform this action"}
```

### 16. The administrator deletes the same author (409, the author still has books)

```text
$ curl --include -X DELETE "$API/api/authors/$AUTHOR_ID" -H "Authorization: Bearer $ADMIN_TOKEN"
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 52
ETag: W/"34-wFkiFMxrDyZaGPNz+JYMpMzqPLQ"
Date: Mon, 07 Dec 2026 17:44:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete author who still has books"}
```

### 17. The administrator deletes an author without books (204)

```text
$ curl --include -X DELETE "$API/api/authors/$TEMP_AUTHOR_ID" -H "Authorization: Bearer $ADMIN_TOKEN"
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Date: Mon, 07 Dec 2026 17:44:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5


```

### 18. GET /api/stats as Alice

```text
$ curl --include "$API/api/stats" -H "Authorization: Bearer $ALICE_TOKEN"
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 122
ETag: W/"7a-ZPlQvbwSHzyZ2l5gXg1QwkvkxGg"
Date: Mon, 07 Dec 2026 17:44:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":5,"read":3,"unread":2,"averageRating":4.67,"byGenre":{"other":1,"science":1,"fantasy":1,"fiction":1,"history":1}}
```

### 19. GET /api/stats as Bob (different result)

```text
$ curl --include "$API/api/stats" -H "Authorization: Bearer $BOB_TOKEN"
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 113
ETag: W/"71-sSSCApFK4y0u1MsQcXH4Y2ty/ls"
Date: Mon, 07 Dec 2026 17:44:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":4,"read":1,"unread":3,"averageRating":3,"byGenre":{"fantasy":1,"non-fiction":1,"fiction":1,"science":1}}
```

### Experiment data used in the reasoning answers

#### Login timing (seconds, 5 runs each)

```text
run 1  wrong password: 0.390419s   unknown email: 0.391403s
run 2  wrong password: 0.392329s   unknown email: 0.389649s
run 3  wrong password: 0.390281s   unknown email: 0.393343s
run 4  wrong password: 0.391821s   unknown email: 0.392525s
run 5  wrong password: 0.391551s   unknown email: 0.391327s
```

#### bcrypt cost 10 vs 14 (this computer)

```text
cost 10: 99 ms
cost 12: 389 ms
cost 14: 1553 ms
```

#### jwt.decode on the tampered token (no signature check)

```text
{
  sub: '6b16f042d7beb4e57df02bc7',
  role: 'admin',
  iat: 1796665444,
  exp: 1796669044
}
```

---

## mongosh

Commands (run inside the container):

```bash
docker compose exec mongo mongosh readinglist --quiet --eval "db.users.findOne()"
docker compose exec mongo mongosh readinglist --quiet --eval "db.books.findOne()"
```

### `db.users.findOne()`

```javascript
{
  _id: ObjectId('6b16f042d7beb4e57df02bc7'),
  email: 'alice@example.com',
  passwordHash: '$2b$12$69n7ZgVHo02EENO9YO5Odekhm8HrLEqEcSwbaWx/5u49h7dsnpJ2y',
  role: 'user',
  __v: 0,
  createdAt: ISODate('2026-12-07T17:43:30.183Z'),
  updatedAt: ISODate('2026-12-07T17:43:30.183Z')
}
```

The user document stores the normalized (trimmed, lowercase) `email`, the `role` and the bcrypt `passwordHash`; there is **no plain-text password** anywhere. The hash string `$2b$12$…` contains the algorithm version (`2b`), the cost factor (`12`) and a random 22-character salt followed by the hash itself, so no separate salt field is needed. `passwordHash` is declared with `select: false` and removed again in the shared `toJSON` transform, which is why it never appears in any API response (see requests 1, 6 and 9).

### `db.books.findOne()`

```javascript
{
  _id: ObjectId('6b16f042d7beb4e57df02bce'),
  title: 'The Left Hand of Darkness',
  author: ObjectId('6b16f042d7beb4e57df02bca'),
  year: 1969,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [ 'sci-fi', 'classic' ],
  owner: ObjectId('6b16f042d7beb4e57df02bc7'),
  __v: 0,
  createdAt: ISODate('2026-12-07T17:43:30.192Z'),
  updatedAt: ISODate('2026-12-07T17:43:30.192Z')
}
```

`author` and `owner` are both stored as plain `ObjectId` references, not embedded documents: `author` points to the `authors` collection and `owner` to the `users` collection (here Alice, `…2bc7`). The API populates `author` with its name for responses, but `owner` stays a bare id and is always taken from the token, never from the request body (request 14). The unique index is now `(owner, title, author)` with case-insensitive collation, which is why `1984` by Orwell can exist once for Alice and once for Bob.

---

## CORS Preflight

**Network tab (written description).** With the client on `http://localhost:5173` and DevTools → Network open, loading the books page after login shows two entries for `http://localhost:3000/api/books?...`: first an `OPTIONS` request (type *preflight*) with status `204`, then the real `GET` with status `200`. The preflight's request headers are `Origin: http://localhost:5173`, `Access-Control-Request-Method: GET` and `Access-Control-Request-Headers: authorization`; it carries **no** `Authorization` header itself, and only the following `GET` does. Its response headers are the ones below.

The same preflight reproduced with curl:

```bash
curl --include -X OPTIONS http://localhost:3000/api/books \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: authorization"
```

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin, Access-Control-Request-Headers
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: authorization
Access-Control-Expose-Headers: X-Total-Count
Content-Length: 0
Date: Mon, 07 Dec 2026 17:19:19 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

- **`204 No Content`** — the preflight is answered by `cors` before `requireAuth` runs, so no token is needed.
- **`Access-Control-Allow-Origin: http://localhost:5173`** — only the Vite client origin (`CLIENT_ORIGIN`) is allowed, not `*`.
- **`Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE`** — every method the API uses, including `PATCH` and `DELETE`.
- **`Access-Control-Allow-Headers: authorization`** — the requested header is echoed back, so the browser is allowed to send `Authorization: Bearer …` (`Content-Type: application/json` is approved the same way on `POST`/`PUT`/`PATCH`).
- **`Access-Control-Expose-Headers: X-Total-Count`** — lets the React client read the pagination total.
- **`Vary: Origin, Access-Control-Request-Headers`** — tells caches the answer depends on those request headers.

---

## Reasoning Questions

1. **Order.**
   Experiment: with `app.use(cors(...))` moved below the `requireAuth` prefix lines, the books page no longer loads after login. The browser console reports a CORS error (the preflight response has no `Access-Control-Allow-Origin` header), and the first request that fails is the `OPTIONS` preflight for `/api/books`, which `requireAuth` answers with `401`. The preflight never carries the `Authorization` header, so `requireAuth` rejected it before `cors` could add its headers, and the browser then never sent the real `GET`. Login still worked, because `/api/auth/*` is not under a protected prefix. With the correct order the preflight returns `204` (see above).

2. **Hashing.**
   SHA-256 is designed to be fast (a GPU can compute billions per second) and has no built-in salt, so a stolen database could be brute-forced or looked up in precomputed tables. bcrypt is deliberately slow, salts every hash automatically (the `$2b$12$` + 22-character salt in `mongosh-users.txt`), and has a cost factor that can be raised as hardware gets faster. On this computer one hash took 99 ms at cost 10, 389 ms at cost 12 and 1553 ms at cost 14: each +1 doubles the work, so cost 14 makes every guess 16× more expensive for an attacker than cost 10, but it would also make every login take about 1.5 s and make the login route easy to overload. Cost 12 keeps a login at about 0.4 s. (The seed script hashes `SEED_PASSWORD` once and reuses that hash for its demo users, so they share one hash; every real registration gets its own salt.)

3. **Tampering.**
   Experiment: changing `"role":"user"` to `"role":"admin"` in Alice's token payload, keeping the original signature, and calling `/api/me` gave `401 Authentication required` (request 11). The HS256 signature is an HMAC over `header.payload` with `JWT_SECRET`, so any change to the payload makes the old signature invalid and `jwt.verify` throws a `JsonWebTokenError` ("invalid signature"). `jwt.decode` on the same token simply returned `{ sub, role: 'admin', iat, exp }` (see the experiment data), because it only base64url-decodes and never checks the signature or the expiry. Using it for decisions would let anyone become admin by editing a string, so the server only uses `jwt.verify`, and `requireRole` even reads the role from the database rather than from the token.

4. **Status codes.**
   `401` means "we don't know who you are": no token, a bad or expired token, or a token for a user who no longer exists (requests 10–12), always with `WWW-Authenticate: Bearer`. `403` means "we know who you are, but you may not do this", as when Alice tries to delete an author (request 15); the admin gets past the role check and then receives `409` because the author still has books (request 16), or `204` for an author without books (request 17). Alice asking for Bob's book gets `404`, not `403` (request 13), because every book query includes `owner: req.user._id`; answering 403 would confirm that the id exists.

5. **Login messages.**
   A wrong password and an unknown email both return the same `401 {"error":"Invalid email or password"}`, with identical length and even the same `ETag` (requests 7 and 8), so the response does not reveal which emails are registered. The time is also kept equal: for an unknown email the server still runs `bcrypt.compare` against a dummy hash, and in 5 runs each both cases took 0.390–0.393 s, with no measurable difference. One remaining leak is registration, which returns `409 Email is already registered` (request 3); fixing that fully would need an email-confirmation flow.

6. **Logout.**
   The old token still works after logout: sending it with `curl --include http://localhost:3000/api/me -H "Authorization: Bearer <old token>"` returns `200` with the user until the token expires. Logout happens only in the client: `logout()` removes the session from `localStorage` and from the request helper, and the app redirects to `/login`. Because the API is stateless, the server keeps no list of tokens, so a copied token stays valid until its `exp` (`JWT_EXPIRES_IN=1h`). Real server-side revocation would need a deny-list of token ids, a per-user "token version" checked in `requireAuth`, or short-lived access tokens plus revocable refresh tokens (see below). If the API answers 401 to a request that sent a token, the request helper logs the user out automatically with "Your session has expired. Please log in again."

7. **Token storage.**
   The client keeps `{ token, user }` in `localStorage` under `readingList.session`, so the session survives a page refresh, and the token is handed to the request helper before the first request. The risk is XSS: any script running on the page can read `localStorage` and steal the token. The password is never stored, and the short 1-hour lifetime limits the damage. The safer alternative is an `HttpOnly; Secure; SameSite` cookie that JavaScript cannot read, at the cost of handling CSRF and changing CORS to allow credentials.

---

## Self-Study Notes

### bcrypt's 72-byte limit
See [Why 72 bytes?](#why-72-bytes) above: bcrypt ignores everything after byte 72, so registration rejects longer passwords, measured with `Buffer.byteLength(password, "utf8")`. I used the native `bcrypt` package (no need for `bcryptjs`), and every `bcrypt.hash` / `bcrypt.compare` call is awaited.

### Removing the timing difference at login
If the email is unknown, a naive login returns immediately, while a wrong password costs a full bcrypt comparison (~0.39 s), so response time reveals which emails exist. `routes/auth.js` creates `DUMMY_HASH` once at start-up with the same cost (12) and calls `bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH)` in both cases. The 5-run measurement above shows both cases at 0.390–0.393 s.

### Generating a strong secret with `crypto`
`crypto.randomBytes(48)` returns 48 bytes from the operating system's secure random generator; encoded as `base64url` that is a 64-character string, well above the 32-character minimum the server enforces at start-up:
`node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` (run as a one-off command, not part of the ES-module code). `Math.random()` is not suitable because it is not cryptographically secure.

### `jwt.verify` options and error classes
`jwt.verify(token, secret, { algorithms: ["HS256"] })` checks the signature, `exp` and `nbf`. Pinning `algorithms` prevents algorithm-confusion attacks, such as a token whose header says `alg: "none"`. On failure it throws:
- `TokenExpiredError` — valid signature but `exp` has passed (has `expiredAt`); my expired token (request 12).
- `JsonWebTokenError` — malformed token, invalid signature (my tampered token, request 11), wrong algorithm, etc.
- `NotBeforeError` — `nbf` is in the future.

`requireAuth` catches all of them and answers the same generic `401`, so the client cannot learn which check failed. Other options I read about are `audience`, `issuer`, `maxAge` and `clockTolerance`. `jwt.sign` gets `expiresIn` from `JWT_EXPIRES_IN`, and it sets `iat` automatically.

### `WWW-Authenticate`
RFC 9110 says a `401 Unauthorized` response must include a `WWW-Authenticate` header naming the authentication scheme the client should use. Here it is `WWW-Authenticate: Bearer`, on every 401: missing, malformed, tampered or expired token, deleted user, and failed login (requests 7, 8, 10–12). A `403` does not get it, because sending different credentials would not help.

### Producing an expired token for tests
Two options: sign with a very short lifetime (`expiresIn: "1s"`) and wait, or sign directly with `iat`/`exp` in the past. `scripts/curl-evidence.sh` uses the second, signing with the real secret and `exp = now - 3600`. That way the test only fails on expiry, not on the signature.

### Refresh tokens (explained, not implemented)

A single 1-hour JWT is a compromise: shorter means users log in again more often, longer means a stolen token is useful for longer. Refresh tokens remove that trade-off by using two tokens:

- **Access token** — the JWT that is sent today as `Bearer`, but with a short lifetime (for example 10–15 minutes). It is checked statelessly, exactly like `requireAuth` does now.
- **Refresh token** — a long random value (for example 7–30 days) that can only be used at one endpoint, `POST /api/auth/refresh`, to get a new access token. It is sent as an `HttpOnly; Secure; SameSite=Strict` cookie restricted to that path, so page scripts cannot read it.

Unlike the access token, refresh tokens are **stateful**: the server stores a hash of each one (never the raw value, like a password) with the user id, expiry and a "family" id. That is what makes real logout possible: `POST /api/auth/logout` deletes the stored refresh token, and once the current access token expires the session is over.

**Rotation:** every call to `/refresh` invalidates the used refresh token and issues a new one. If an old refresh token is ever presented again, someone has copied it, so the server revokes the whole family and forces a new login (**reuse detection**).

**Client flow:** when a request returns 401, the request helper calls `/refresh` once, retries the original request with the new access token, and only logs out if the refresh also fails, which replaces the current "Your session has expired" behaviour for normal expiries. The access token can then live in memory only instead of `localStorage`.

---

## Challenges

- **Changing the unique index.** In the previous assignment books were unique on `(title, author)`. Adding `owner` meant the old index would still block Bob from adding `1984` once Alice had it. `Model.init()` only creates missing indexes, so the server and seed now call `Book.syncIndexes()`, which drops the old `title_1_author_1` index and builds `(owner, title, author)` with case-insensitive collation.
- **Protecting routes reliably.** I replaced the `express.Router` files with plain exported handlers registered in `server.js`, so the whole route table and the middleware order are visible in one place, and applied `requireAuth` to path prefixes so a newly added route cannot be left public by accident.
- **Not trusting the body.** Both `register` (`role`) and the book routes (`owner`, `id`, `_id`) strip fields the client must not control; requests 2 and 14 prove that sending `"role":"admin"` or someone else's `owner` has no effect.
- **Equal login responses.** Making "unknown email" and "wrong password" identical required more than the same message: without the dummy-hash `bcrypt.compare`, unknown emails returned noticeably faster.
- **Producing tampered and expired tokens** in a repeatable way, which is why the evidence is generated by `scripts/curl-evidence.sh` instead of copied by hand.
- **Client session on refresh.** On a page reload the first request could go out before React state was restored, so the token is read from `localStorage` and given to the request helper at module load. The 401 handler only logs out when a token was actually sent, so a failed login shows "Invalid email or password" instead of a "session expired" message.
- **MongoDB 8 would not start in Docker.** The `mongo:8` container exited at start-up because of a known incompatibility between MongoDB 8.x and Linux kernels 6.19–7.0.13 (SERVER-121912), which includes the kernel in Docker Desktop's VM. I pinned `compose.yaml` to `mongo:7.0`, recreated the volume with `docker compose down -v`, re-seeded, and regenerated all evidence against the container.
- **mongosh** is not installed on the host, so `db.users.findOne()` and `db.books.findOne()` were run inside the container with `docker compose exec mongo mongosh ...` and saved to `mongosh-users.txt` and `mongosh-books.txt`.
