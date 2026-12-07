import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { User } from "./models/User.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (typeof ADMIN_EMAIL !== "string" || !ADMIN_EMAIL.trim()) {
  console.error("ADMIN_EMAIL is missing. Set it in server/.env.");
  process.exit(1);
}
if (typeof ADMIN_PASSWORD !== "string" || ADMIN_PASSWORD.length < 8) {
  console.error("ADMIN_PASSWORD is missing or shorter than 8 characters. Set it in server/.env.");
  process.exit(1);
}

async function seedAdmin() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await User.init();

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

  // Varsa değiştirir, yoksa oluşturur
  const admin = await User.findOneAndUpdate(
    { email: ADMIN_EMAIL.trim().toLowerCase() },
    { passwordHash, role: "admin" },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  console.log(`Administrator ready: ${admin.email}`);
}

seedAdmin()
  .catch((err) => {
    console.error("seed-admin failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());