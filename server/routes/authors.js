import { Router } from "express";
import mongoose from "mongoose";
import { Author } from "../models/Author.js";
import { Book } from "../models/Book.js";
import { handleDbError } from "../utils/errorHandler.js";

const router = Router();

// GET /api/authors
router.get("/", async (_req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    res.json(authors);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

// GET /api/authors/:id
router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }
    res.json(author);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

// POST /api/authors
router.post("/", async (req, res, next) => {
  try {
    const { id, _id, ...payload } = req.body ?? {};
    const author = await Author.create(payload);
    res.status(201).location(`/api/authors/${author.id}`).json(author);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

// PATCH /api/authors/:id
router.patch("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }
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
});

// DELETE /api/authors/:id
router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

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
});

export default router;
