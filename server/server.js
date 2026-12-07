import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { requestLogger } from "./middleware/logger.js";
import { requireAuth, requireRole } from "./middleware/auth.js";
import { validateId } from "./middleware/validateId.js";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";
import { User } from "./models/User.js";
import * as auth from "./routes/auth.js";
import * as authors from "./routes/authors.js";
import * as books from "./routes/books.js";

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

// JWT_SECRET kontrolü: sunucu dinlemeye başlamadan önce yapılır
const JWT_SECRET = process.env.JWT_SECRET;
if (typeof JWT_SECRET !== "string" || JWT_SECRET.length < 32) {
  console.error(
    "FATAL: JWT_SECRET is missing or shorter than 32 characters. " +
      "Set it in server/.env (see server/.env.example)."
  );
  process.exit(1);
}

const app = express();

// 1. Logger: her isteği (hata ile bitenler dahil) ölçebilmek için en başta
app.use(requestLogger);

// 2. CORS: preflight (OPTIONS) isteklerine token gerekmeden cevap verebilmek için
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    exposedHeaders: ["X-Total-Count"],
  })
);

// 3. JSON body parser ve bozuk JSON yakalayıcı
app.use(express.json());
app.use((err, _req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }
  return next(err);
});

// Public: kayıt ve giriş (token gerekmez)
app.post("/api/auth/register", auth.register);
app.post("/api/auth/login", auth.login);

// Bu satırlardan sonraki her şey token ister. requireAuth path prefix'ine
// uygulandığı için bu prefix'lere sonradan eklenen route'lar da korunur.
app.use("/api/me", requireAuth);
app.use("/api/books", requireAuth);
app.use("/api/stats", requireAuth);
app.use("/api/authors", requireAuth);

// Me
app.get("/api/me", auth.me);

// Books
app.get("/api/books", books.listBooks);
app.post("/api/books", books.createBook);
app.get("/api/books/:id", validateId, books.getBook);
app.put("/api/books/:id", validateId, books.replaceBook);
app.patch("/api/books/:id", validateId, books.patchBook);
app.delete("/api/books/:id", validateId, books.deleteBook);

// Stats
app.get("/api/stats", books.getStats);

// Authors
app.get("/api/authors", authors.listAuthors);
app.post("/api/authors", authors.createAuthor);
app.get("/api/authors/:id", validateId, authors.getAuthor);

// Yazarları sadece admin değiştirebilir veya silebilir (403)
app.patch("/api/authors/:id", requireRole("admin"), validateId, authors.updateAuthor);
app.delete("/api/authors/:id", requireRole("admin"), validateId, authors.deleteAuthor);

// Eşleşmeyen /api yolları için JSON 404
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// 4 parametreli genel hata yakalayıcı
app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err.message);
  res.status(500).json({ error: "Something went wrong" });
});

async function startServer() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
        // syncIndexes eski (title, author) index'ini siler, yeni (owner, title, author) index'ini kurar
    await Promise.all([Author.init(), Book.syncIndexes(), User.init()]);
    console.log("Connected to MongoDB and initialized indexes.");

    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  }
}

startServer();