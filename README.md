# Reading List Manager — Full-Stack MongoDB & React Application (Assignment 10)

A full-stack Reading List application built with **Node.js**, **Express 5**, **MongoDB Atlas (Mongoose)**, and **React (Vite)**. The backend persists `Author` and `Book` documents in MongoDB with schema validation, relational population, filtering, sorting, and pagination, while the React client provides full CRUD management.

---

## Tech Stack

- **Backend:** Node.js (ES Modules), Express 5, Mongoose, `dotenv`, `cors`
- **Database:** MongoDB Atlas (Cloud cluster; compatible with local MongoDB / Docker Compose via `MONGODB_URI`)
- **Frontend:** React, Vite, Fetch API

---

## Project Structure

```text
├── client/                 # React (Vite) frontend
│   └── src/
│       ├── api/            # Fetch helpers (books.js, authors.js)
│       └── components/     # BookForm, BookList, FilterBar, StatsPanel
├── server/                 # Express 5 REST API
│   ├── models/             # Mongoose schemas (Author.js, Book.js, toJSON.js)
│   ├── routes/             # REST endpoints (authors.js, books.js)
│   ├── utils/              # Centralized error handler
│   ├── seed.js             # Idempotent database seed script
│   └── server.js           # Server entry point & MongoDB connection
└── README.md
