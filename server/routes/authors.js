import { Author } from "../models/Author.js";
import { Book } from "../models/Book.js";
import { handleDbError } from "../utils/errorHandler.js";

// GET /api/authors
export async function listAuthors(_req, res, next) {
  try {
    const authors = await Author.find().sort({ name: 1 });
    res.json(authors);
  } catch (err) {
    handleDbError(err, res, next);
  }
}

// GET /api/authors/:id
export async function getAuthor(req, res, next) {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }
    res.json(author);
  } catch (err) {
    handleDbError(err, res, next);
  }
}

// POST /api/authors
export async function createAuthor(req, res, next) {
  try {
    const { id, _id, ...payload } = req.body ?? {};
    const author = await Author.create(payload);
    res.status(201).location(`/api/authors/${author.id}`).json(author);
  } catch (err) {
    handleDbError(err, res, next);
  }
}

// PATCH /api/authors/:id
export async function updateAuthor(req, res, next) {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    const { id, _id, ...updates } = req.body ?? {};
    Object.assign(author, updates);
    await author.save();

    res.json(author);
  } catch (err) {
    handleDbError(err, res, next);
  }
}

// DELETE /api/authors/:id
export async function deleteAuthor(req, res, next) {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    // Herhangi bir kullanıcının kitabı varsa silinemez
    const hasBooks = await Book.exists({ author: author._id });
    if (hasBooks) {
      return res
        .status(409)
        .json({ error: "Cannot delete author who still has books" });
    }

    await author.deleteOne();
    res.status(204).end();
  } catch (err) {
    handleDbError(err, res, next);
  }
}