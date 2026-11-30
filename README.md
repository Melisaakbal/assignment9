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
