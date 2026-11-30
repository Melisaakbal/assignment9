# Reading List Manager — Full-Stack MongoDB & React Application (Assignment 10)

> **Database Setup Note:** This deployment uses a free **MongoDB Atlas** cloud cluster instead of a local Docker daemon. The repository still includes `compose.yaml` (`mongo:8`) at the root so the project can be run identically against a local MongoDB container simply by switching `MONGODB_URI` in `server/.env`.

A full-stack Reading List application built with **Node.js**, **Express 5**, **MongoDB (Mongoose)**, and **React (Vite)**. The backend persists `Author` and `Book` documents in MongoDB with schema-level validation, compound case-insensitive unique indexing, relational `populate`, query filtering, sorting, and pagination, while the React client provides full CRUD management.

---

## Tech Stack

- **Backend:** Node.js (ES Modules), Express 5, Mongoose, `dotenv`, `cors`
- **Database:** MongoDB Atlas (compatible with local Docker Compose `mongo:8`)
- **Frontend:** React (Function Components & Hooks), Vite, Fetch API

---

## File Organization

```text
├── compose.yaml                # Local MongoDB 8 service with named volume (127.0.0.1:27017)
├── client/                     # React (Vite) frontend
│   ├── .env.example            # Client environment template (VITE_API_URL)
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── api/                # Dedicated API modules sharing a central request helper
│       │   ├── client.js       # Shared fetch wrapper & error parser
│       │   ├── authors.js      # Author API calls
│       │   └── books.js        # Book & stats API calls
│       ├── components/         # BookForm, BookList, FilterBar, StatsPanel
│       ├── App.jsx
│       └── main.jsx
├── server/                     # Express 5 REST API
│   ├── models/
│   │   ├── Author.js           # Author schema & unique name index
│   │   ├── Book.js             # Book schema, custom validators & compound unique index
│   │   └── toJSON.js           # Shared toJSON transform (maps _id -> id, strips __v)
│   ├── routes/
│   │   ├── authors.js          # /api/authors CRUD + referential integrity delete check
│   │   └── books.js            # /api/books CRUD, query filtering/paging & /api/stats
│   ├── utils/
│   │   └── errorHandler.js     # Translates ValidationError, CastError & code 11000
│   ├── .env.example            # Server environment template (PORT, CLIENT_ORIGIN, MONGODB_URI)
│   ├── package.json
│   ├── seed.js                 # Idempotent database seed script
│   └── server.js               # Server entry point (connects & initializes indexes before listen)
├── .gitignore
└── README.md
```

---

## Installation, Setup & Running

### 1. Environment Configuration
Copy the example environment files and configure your variables (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env`:
```env
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/readinglist?retryWrites=true&w=majority
```

*(To use local Docker instead of Atlas, run `docker compose up -d` at the repository root and set `MONGODB_URI=mongodb://127.0.0.1:27017/readinglist`.)*

`client/.env`:
```env
VITE_API_URL=http://localhost:3000
```

### 2. Seed Database & Start Backend
```bash
cd server
npm install
npm run seed      # Clears collections and inserts 4 authors & 8 books
npm run dev       # Starts Express 5 API on http://localhost:3000
```

### 3. Start React Client
```bash
cd client
npm install
npm run dev       # Starts Vite dev server on http://localhost:5173
```

---

## Sorting Behavior for `sort=rating`

When `GET /api/books?sort=rating` is requested, books without a rating (`rating: null`) appear **first** under `order=asc` and **last** under `order=desc`. In MongoDB's BSON type comparison order, `Null` is evaluated as strictly smaller than `Number` values (`1`–`5`), so ascending sort places `null` entries ahead of `1`, while descending sort places `5` down to `1` at the top and leaves unrated (`null`) books at the bottom.

---

## Testing Evidence (`curl --include`)

### 1. Filtered, Sorted & Paginated List (`200 OK` with `X-Total-Count`)
```bash
curl --include "http://localhost:3000/api/books?genre=fiction&sort=year&order=asc&page=1&limit=2"
```
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
X-Total-Count: 2
Content-Type: application/json; charset=utf-8
Content-Length: 534

[{"title":"Animal Farm","author":{"name":"George Orwell","id":"6b0d6ae1ef63a651056a1b94"},"year":1945,"genre":"fiction","read":false,"rating":null,"tags":[],"createdAt":"2026-11-30T12:24:01.557Z","updatedAt":"2026-11-30T12:24:01.557Z","id":"6b0d6ae1ef63a651056a1b9c"},{"title":"1984","author":{"name":"George Orwell","id":"6b0d6ae1ef63a651056a1b94"},"year":1949,"genre":"fiction","read":true,"rating":5,"tags":["dystopia"],"createdAt":"2026-11-30T12:24:01.557Z","updatedAt":"2026-11-30T12:24:01.557Z","id":"6b0d6ae1ef63a651056a1b9b"}]
```

### 2. Single Book with Populated Author (`200 OK`)
```bash
curl --include "http://localhost:3000/api/books/6b0d6ae1ef63a651056a1b9b"
```
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 265

{"title":"1984","author":{"name":"George Orwell","id":"6b0d6ae1ef63a651056a1b94"},"year":1949,"genre":"fiction","read":true,"rating":5,"tags":["dystopia"],"createdAt":"2026-11-30T12:24:01.557Z","updatedAt":"2026-11-30T12:24:01.557Z","id":"6b0d6ae1ef63a651056a1b9b"}
```

### 3. Create Book (`201 Created` with `Location` Header)
```bash
curl --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Dune","author":"6b0d6ae1ef63a651056a1b91","year":1965,"genre":"science","read":true,"rating":5,"tags":["sci-fi","classic"]}'
```
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b0db77e6e486a24f91809ac
Content-Type: application/json; charset=utf-8
Content-Length: 277

{"title":"Dune","author":{"name":"Ursula K. Le Guin","id":"6b0d6ae1ef63a651056a1b91"},"year":1965,"genre":"science","read":true,"rating":5,"tags":["sci-fi","classic"],"createdAt":"2026-11-30T17:50:54.230Z","updatedAt":"2026-11-30T17:50:54.230Z","id":"6b0db77e6e486a24f91809ac"}
```

### 4. Invalid Request Body (`400 Bad Request` with `details`)
```bash
curl --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"","author":"6b0d6ae1ef63a651056a1b91","year":900}'
```
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 121

{"error":"Validation failed","details":["Title is required","Year must be an integer between 1000 and the current year"]}
```

### 5. Rating Provided for Unread Book (`400 Bad Request`)
```bash
curl --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Book","author":"6b0d6ae1ef63a651056a1b91","year":2020,"read":false,"rating":4}'
```
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 94

{"error":"Validation failed","details":["Rating is only allowed when the book has been read"]}
```

### 6. Malformed ObjectId (`400 Bad Request`)
```bash
curl --include http://localhost:3000/api/books/invalid-id
```
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 27

{"error":"Invalid book id"}
```

### 7. Well-Formed ObjectId That Does Not Exist (`404 Not Found`)
```bash
curl --include http://localhost:3000/api/books/600000000000000000000000
```
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26

{"error":"Book not found"}
```

### 8. Non-Existent Author Reference (`400 Bad Request`)
```bash
curl --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Orphan Book","author":"600000000000000000000000","year":2020}'
```
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 44

{"error":"Referenced author does not exist"}
```

### 9. Duplicate Title + Author Case-Insensitive (`409 Conflict`)
```bash
curl --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"dune","author":"6b0d6ae1ef63a651056a1b91","year":1965}'
```
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 62

{"error":"A record with the same unique value already exists"}
```

### 10. Delete Author Who Still Has Books (`409 Conflict`)
```bash
curl --include -X DELETE http://localhost:3000/api/authors/6b0d6ae1ef63a651056a1b94
```
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 52

{"error":"Cannot delete author who still has books"}
```

### 11. Delete Book (`204 No Content`) Followed by Repeated Delete (`404 Not Found`)
```bash
curl --include -X DELETE http://localhost:3000/api/books/6b0db77e6e486a24f91809ac
```
```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
```

```bash
curl --include -X DELETE http://localhost:3000/api/books/6b0db77e6e486a24f91809ac
```
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26

{"error":"Book not found"}
```

### 12. Statistics Before and After Adding a Book (`GET /api/stats`)
**Before creating "Dune":**
```bash
curl --include http://localhost:3000/api/stats
```
```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"total":8,"read":5,"unread":3,"averageRating":4.6,"byGenre":{"history":1,"non-fiction":1,"fantasy":2,"science":2,"fiction":2}}
```

**After creating "Dune" (`read: true`, `rating: 5`, `genre: "science"`):**
```bash
curl --include http://localhost:3000/api/stats
```
```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"total":9,"read":6,"unread":3,"averageRating":4.67,"byGenre":{"non-fiction":1,"history":1,"fiction":2,"fantasy":2,"science":3}}
```

---

## Database Inspection (`mongosh`)

### `db.books.findOne()`
```javascript
{
  _id: ObjectId('6b0d6ae1ef63a651056a1b9b'),
  title: '1984',
  author: ObjectId('6b0d6ae1ef63a651056a1b94'),
  year: 1949,
  genre: 'fiction',
  read: true,
  rating: 5,
  tags: [ 'dystopia' ],
  createdAt: ISODate('2026-11-30T12:24:01.557Z'),
  updatedAt: ISODate('2026-11-30T12:24:01.557Z'),
  __v: 0
}
```
**Explanation:** In the raw `books` collection, `author` is stored as a standalone `ObjectId` reference rather than an embedded subdocument, while `tags` is embedded directly as a string array. Mongoose's `toJSON` transform later renames `_id` to `id` and removes `__v` when sending JSON responses.

### `db.authors.findOne()`
```javascript
{
  _id: ObjectId('6b0d6ae1ef63a651056a1b94'),
  name: 'George Orwell',
  born: 1903,
  createdAt: ISODate('2026-11-30T12:24:01.508Z'),
  updatedAt: ISODate('2026-11-30T12:24:01.508Z'),
  __v: 0
}
```
**Explanation:** Each author lives in its own `authors` collection with Mongoose-managed `createdAt` and `updatedAt` timestamps and no duplicated array of books.

### `db.books.getIndexes()`
```javascript
[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  {
    v: 2,
    key: { title: 1, author: 1 },
    name: 'title_1_author_1',
    unique: true,
    collation: { locale: 'en', strength: 2, ... }
  }
]
```
**Explanation:** Alongside the default `_id_` index, the compound unique index `title_1_author_1` with `collation: { locale: 'en', strength: 2 }` enforces case-insensitive uniqueness on `(title, author)` pairs directly inside MongoDB.

---

## Reasoning Questions

1. **Persistence.**
   Restarting the Node.js server leaves all books and authors intact because the data lives in MongoDB rather than in server RAM. Running `docker compose down` followed by `docker compose up -d` also preserves all records because the named volume (`mongo_data`) declared under `volumes:` in `compose.yaml` persists outside the container lifecycle. Running `docker compose down -v` deletes that named volume along with the container, wiping the collections empty until `npm run seed` is executed again.

2. **`unique` Index vs. Validators.**
   Creating the same book twice causes MongoDB to throw a `MongoServerError` with error code `11000` (`E11000 duplicate key error collection`). `unique: true` in Mongoose is not a JavaScript schema validator; instead, it instructs MongoDB to build a unique index in the database engine because race conditions prevent application-level queries from guaranteeing uniqueness. Our centralized `errorHandler.js` inspects `err.code === 11000` and translates it into a `409 Conflict` JSON response.

3. **Update Validators (`findByIdAndUpdate` vs. `find -> save()`).**
   By default, `findByIdAndUpdate` does not run schema validators, allowing an invalid future `year` to be saved without error; passing `{ runValidators: true }` enables basic field validators, yet `this` inside custom validators points to the Query object rather than the full document. Because our `rating` rule depends on both `read` and `rating` together (such as sending `{ "read": false }` on a book that already has `rating: 5`), using `findById()` followed by property assignment and `await book.save()` validates the complete document state consistently on both `PUT` and `PATCH`.

4. **Not Found vs. Invalid ID.**
   A malformed ID (such as `"invalid-id"`) fails BSON 24-character hex formatting, causing Mongoose to throw a `CastError` (or fail `mongoose.isValidObjectId()`), which our API maps to `400 Bad Request`. A well-formed 24-hex ObjectId that matches no document passes casting cleanly, Mongoose returns `null`, and our route responds with `404 Not Found`.

5. **Embedding vs. Referencing.**
   Tags are embedded as an array of strings inside `Book` because each book has at most five short labels that are always read and updated together with that single book. Authors are referenced via `ObjectId` so an author's name or birth year is stored in one place and shared across many books without duplication. If tags later required rich metadata (such as descriptions, colors, or global rename across all books), moving tags into a separate referenced `Tag` collection would become the better design.

6. **Referential Integrity and `populate`.**
   If the author-deletion guard is removed and an author with books is deleted, requesting one of those books succeeds with `200 OK`, but Mongoose sets `author: null` because the referenced `ObjectId` no longer resolves to any document in `authors`. When fetching a list of ten books with `.populate("author", "name")`, Mongoose does not perform ten separate queries; it collects the distinct author IDs from the ten books and executes **two** queries in total (one `find` on `books` and one `find({ _id: { $in: [...] } })` on `authors`).

7. **Secrets and Configuration.**
   Only `server/.env` (and `client/.env`) hold active runtime values such as the password-bearing `MONGODB_URI`, and both are excluded via `.gitignore` so they are never committed to Git. Committed `.env.example` files document the required variable names with safe placeholders, allowing any classmate or cloud host to supply their own local or Atlas connection string through environment variables without modifying source code.

---

## Self-Study Notes & Challenges

- **Case-Insensitive Compound Uniqueness:** Researched MongoDB index `collation` (`{ locale: 'en', strength: 2 }`) on `{ title: 1, author: 1 }` so `"Dune"` and `"dune"` by the same author trigger error code `11000` at the database level without needing a duplicate shadow field.
- **Aggregation Pipeline for Statistics:** Implemented `/api/stats` using MongoDB's `$facet` / `$group` aggregation pipeline rather than loading all documents into Node.js memory, computing `total`, `read`, `unread`, `averageRating`, and `byGenre` directly in the database.
- **ObjectId Validation & `toJSON` Transform:** Verified that `mongoose.isValidObjectId(id)` returns `true` for 12-byte Buffers or 24-char hex strings while `mongoose.isObjectIdOrHexString(id)` specifically validates string representations from URL params, and avoided `.lean()` on populated responses so the shared `toJSON` transform consistently maps `_id` to `id`.
- **Challenges Faced:** Aligning query parameter names (`sort`, `order`, `author`) between the React `books.js` API module and Express route handlers, and ensuring `PUT` resets omitted optional fields (`genre`, `read`, `rating`, `tags`) back to schema defaults while preserving full-document validation via `save()`.
