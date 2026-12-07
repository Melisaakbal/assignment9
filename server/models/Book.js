import mongoose from "mongoose";
import { applyToJSON } from "./toJSON.js";

const currentYear = () => new Date().getFullYear();
const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [1, "Title must be at least 1 character"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: [true, "Author is required"],
    },
    year: {
      type: Number,
      required: [true, "Publication year is required"],
      validate: {
        validator: (v) => Number.isInteger(v) && v >= 1000 && v <= currentYear(),
        message: "Year must be an integer between 1000 and the current year",
      },
    },
    genre: {
      type: String,
      enum: {
        values: GENRES,
        message: "{VALUE} is not a valid genre",
      },
      default: "other",
    },
    read: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: null,
      validate: [
        {
          validator: (v) =>
            v === null || (Number.isInteger(v) && v >= 1 && v <= 5),
          message: "Rating must be an integer between 1 and 5, or null",
        },
        {
          validator: function (v) {
            if (v !== null && !this.read) return false;
            return true;
          },
          message: "Rating is only allowed when the book has been read",
        },
      ],
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minlength: [1, "Tag must be at least 1 character"],
          maxlength: [20, "Tag cannot exceed 20 characters"],
        },
      ],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 5,
        message: "A book can have at most 5 tags",
      },
           default: [],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
    },
  },
  { timestamps: true }
);

// Aynı başlık + yazar, aynı kullanıcı için bir kez; farklı kullanıcılar için serbest
bookSchema.index(
  { owner: 1, title: 1, author: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);

applyToJSON(bookSchema);

export const Book = mongoose.model("Book", bookSchema);
