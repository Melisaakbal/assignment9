import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { requestLogger } from "./middleware/logger.js";
import { Author } from "./models/Author.js";
import { User } from "./models/User.js";
import { Book } from "./models/Book.js";
import authorsRouter from "./routes/authors.js";
import booksRouter from "./routes/books.js";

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
app.use(requestLogger);

// CORS sadece tek client origin için açık ve X-Total-Count header'ı tarayıcıya açılıyor
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    exposedHeaders: ["X-Total-Count"],
  })
);

app.use(express.json());

// Bozuk JSON gövdesi (malformed JSON) yakalayıcı
app.use((err, _req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }
  return next(err);
});

app.use("/api/authors", authorsRouter);
app.use("/api/books", booksRouter);

// GET /api/stats - Veritabanından anlık aggregation ile hesaplanır
app.get("/api/stats", async (_req, res, next) => {
  try {
    const [summaryResult, genreResult] = await Promise.all([
      Book.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            read: { $sum: { $cond: ["$read", 1, 0] } },
            averageRating: { $avg: "$rating" },
          },
        },
      ]),
      Book.aggregate([
        {
          $group: {
            _id: "$genre",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = summaryResult[0] ?? {
      total: 0,
      read: 0,
      averageRating: null,
    };

    const byGenre = {};
    for (const item of genreResult) {
      byGenre[item._id] = item.count;
    }

    res.json({
      total: summary.total,
      read: summary.read,
      unread: summary.total - summary.read,
      averageRating:
        summary.averageRating !== null
          ? Number(summary.averageRating.toFixed(2))
          : null,
      byGenre,
    });
  } catch (err) {
    next(err);
  }
});

// Eşleşmeyen /api yolları için JSON 404
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// 4 parametreli genel hata yakalayıcı
app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "Something went wrong" });
});

async function startServer() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    await Promise.all([Author.init(), Book.init(), User.init()]);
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
