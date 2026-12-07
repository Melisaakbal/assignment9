import mongoose from "mongoose";
import { Book } from "../models/Book.js";
import { Author } from "../models/Author.js";
import { handleDbError } from "../utils/errorHandler.js";

const VALID_GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];
const VALID_SORTS = ["title", "year", "rating", "createdAt"];
const VALID_ORDERS = ["asc", "desc"];
const ALLOWED_PARAMS = new Set([
  "genre",
  "read",
  "author",
  "tag",
  "q",
  "sort",
  "order",
  "limit",
  "page",
]);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function ensureAuthorExists(authorId) {
  if (!authorId || !mongoose.isValidObjectId(authorId)) {
    return false;
  }
  const exists = await Author.exists({ _id: authorId });
  return Boolean(exists);
}

// GET /api/books
export async function listBooks(req, res, next) {
  try {
    for (const [key, val] of Object.entries(req.query)) {
      if (!ALLOWED_PARAMS.has(key) || Array.isArray(val)) {
        return res.status(400).json({ error: `Invalid or repeated query parameter: ${key}` });
      }
    }

    // Her sorgu sahibi içerir: kullanıcı sadece kendi kitaplarını görür
    const filter = { owner: req.user._id };

    if (req.query.genre !== undefined) {
      if (!VALID_GENRES.includes(req.query.genre)) {
        return res.status(400).json({ error: "Invalid genre parameter" });
      }
      filter.genre = req.query.genre;
    }

    if (req.query.read !== undefined) {
      if (req.query.read !== "true" && req.query.read !== "false") {
        return res.status(400).json({ error: "Invalid read parameter" });
      }
      filter.read = req.query.read === "true";
    }

    if (req.query.author !== undefined) {
      if (!mongoose.isValidObjectId(req.query.author)) {
        return res.status(400).json({ error: "Invalid author id parameter" });
      }
      filter.author = req.query.author;
    }

    if (req.query.tag !== undefined) {
      const tag = req.query.tag.trim().toLowerCase();
      if (!tag) {
        return res.status(400).json({ error: "Invalid tag parameter" });
      }
      filter.tags = tag;
    }

    if (req.query.q !== undefined) {
      const escaped = escapeRegex(req.query.q.trim());
      if (escaped) {
        filter.title = { $regex: escaped, $options: "i" };
      }
    }

    const sortField = req.query.sort ?? "createdAt";
    if (!VALID_SORTS.includes(sortField)) {
      return res.status(400).json({ error: "Invalid sort parameter" });
    }

    const orderStr = req.query.order ?? "asc";
    if (!VALID_ORDERS.includes(orderStr)) {
      return res.status(400).json({ error: "Invalid order parameter" });
    }
    const sortOrder = orderStr === "asc" ? 1 : -1;

    let limit = 10;
    if (req.query.limit !== undefined) {
      if (!/^\d+$/.test(req.query.limit)) {
        return res.status(400).json({ error: "Invalid limit parameter" });
      }
      limit = Number(req.query.limit);
      if (limit < 1 || limit > 50) {
        return res.status(400).json({ error: "Limit must be between 1 and 50" });
      }
    }

    let page = 1;
    if (req.query.page !== undefined) {
      if (!/^\d+$/.test(req.query.page)) {
        return res.status(400).json({ error: "Invalid page parameter" });
      }
      page = Number(req.query.page);
      if (page < 1) {
        return res.status(400).json({ error: "Page must be at least 1" });
      }
    }

    const skip = (page - 1) * limit;

    const [books, totalCount] = await Promise.all([
      Book.find(filter)
        .sort({ [sortField]: sortOrder, _id: 1 })
        .skip(skip)
        .limit(limit)
        .populate("author", "name"),
      Book.countDocuments(filter),
    ]);

    res.set("X-Total-Count", String(totalCount));
    res.json(books);
  } catch (err) {
    handleDbError(err, res, next);
  }
}

// GET /api/books/:id
export async function getBook(req, res, next) {
  try {
    const book = await Book.findOne({
      _id: req.params.id,
      owner: req.user._id,
    }).populate("author", "name");
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }
    res.json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
}

// POST /api/books
export async function createBook(req, res, next) {
  try {
    // Body'deki owner yok sayılır
    const { id, _id, owner, ...payload } = req.body ?? {};

    if (payload.author !== undefined) {
      const validAuthor = await ensureAuthorExists(payload.author);
      if (!validAuthor) {
        return res.status(400).json({ error: "Referenced author does not exist" });
      }
    }

    // Sahibi her zaman token'daki kullanıcıdır
    const book = new Book({ ...payload, owner: req.user._id });
    await book.save();
    await book.populate("author", "name");

    res.status(201).location(`/api/books/${book.id}`).json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
}

// PUT /api/books/:id (tam değiştirme)
export async function replaceBook(req, res, next) {
  try {
    // Başkasının kitabı da "bulunamadı" (404) olarak görünür
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id });
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    // owner PUT ile değiştirilemez
    const { id, _id, owner, ...payload } = req.body ?? {};

    if (payload.author !== undefined) {
      const validAuthor = await ensureAuthorExists(payload.author);
      if (!validAuthor) {
        return res.status(400).json({ error: "Referenced author does not exist" });
      }
    }

    book.title = payload.title;
    book.author = payload.author;
    book.year = payload.year;
    book.genre = payload.genre !== undefined ? payload.genre : "other";
    book.read = payload.read !== undefined ? payload.read : false;
    book.rating = payload.rating !== undefined ? payload.rating : null;
    book.tags = payload.tags !== undefined ? payload.tags : [];

    await book.save();
    await book.populate("author", "name");

    res.json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
}

// PATCH /api/books/:id (kısmi güncelleme)
export async function patchBook(req, res, next) {
  try {
    // Başkasının kitabı da "bulunamadı" (404) olarak görünür
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id });
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    // owner PATCH ile değiştirilemez
    const { id, _id, owner, ...updates } = req.body ?? {};

    if (updates.author !== undefined) {
      const validAuthor = await ensureAuthorExists(updates.author);
      if (!validAuthor) {
        return res.status(400).json({ error: "Referenced author does not exist" });
      }
    }

    Object.assign(book, updates);
    await book.save();
    await book.populate("author", "name");

    res.json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
}

// DELETE /api/books/:id
export async function deleteBook(req, res, next) {
  try {
    const book = await Book.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }
    res.status(204).end();
  } catch (err) {
    handleDbError(err, res, next);
  }
}

// GET /api/stats
export async function getStats(req, res, next) {
  try {
    // İstatistikler sadece çağıranın kendi kitaplarından hesaplanır
    const mine = { $match: { owner: req.user._id } };
    const [summaryResult, genreResult] = await Promise.all([
      Book.aggregate([
        mine,
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            read: { $sum: { $cond: ["$read", 1, 0] } },
            averageRating: { $avg: "$rating" },
          },
        },
      ]),
      Book.aggregate([mine, { $group: { _id: "$genre", count: { $sum: 1 } } }]),
    ]);

    const summary = summaryResult[0] ?? { total: 0, read: 0, averageRating: null };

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
}