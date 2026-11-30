import mongoose from "mongoose";
import { applyToJSON } from "./toJSON.js";

const currentYear = () => new Date().getFullYear();

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      minlength: [1, "Name must be at least 1 character"],
      maxlength: [100, "Name cannot exceed 100 characters"],
      unique: true,
    },
    born: {
      type: Number,
      validate: {
        validator: (v) =>
          v === undefined ||
          v === null ||
          (Number.isInteger(v) && v >= 1000 && v <= currentYear()),
        message: "Birth year must be an integer between 1000 and the current year",
      },
    },
  },
  { timestamps: true }
);

applyToJSON(authorSchema);

export const Author = mongoose.model("Author", authorSchema);
