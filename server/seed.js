import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";
import { User } from "./models/User.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const SEED_PASSWORD = process.env.SEED_PASSWORD;

if (typeof SEED_PASSWORD !== "string" || SEED_PASSWORD.length < 8) {
  console.error("SEED_PASSWORD is missing or shorter than 8 characters. Set it in server/.env.");
  process.exit(1);
}

async function seed() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.init(), Book.syncIndexes(), User.init()]);

  // Tekrar tekrar çalıştırılabilsin diye önce her şeyi temizle
  await Book.deleteMany({});
  await Author.deleteMany({});
  await User.deleteMany({});

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12);

  const [alice, bob] = await User.insertMany([
    { email: "alice@example.com", passwordHash, role: "user" },
    { email: "bob@example.com", passwordHash, role: "user" },
    { email: "admin@example.com", passwordHash, role: "admin" },
  ]);

  const [leGuin, sagan, harari, orwell] = await Author.insertMany([
    { name: "Ursula K. Le Guin", born: 1929 },
    { name: "Carl Sagan", born: 1934 },
    { name: "Yuval Noah Harari", born: 1976 },
    { name: "George Orwell", born: 1903 },
  ]);

  await Book.insertMany([
    // Alice'in kitapları
    {
      title: "The Left Hand of Darkness",
      author: leGuin._id,
      year: 1969,
      genre: "fantasy",
      read: true,
      rating: 5,
      tags: ["sci-fi", "classic"],
      owner: alice._id,
    },
    {
      title: "Cosmos",
      author: sagan._id,
      year: 1980,
      genre: "science",
      read: true,
      rating: 4,
      tags: ["astronomy", "space"],
      owner: alice._id,
    },
    {
      title: "Sapiens",
      author: harari._id,
      year: 2011,
      genre: "history",
      read: false,
      rating: null,
      tags: [],
      owner: alice._id,
    },
    {
      title: "1984",
      author: orwell._id,
      year: 1949,
      genre: "fiction",
      read: true,
      rating: 5,
      tags: ["dystopia"],
      owner: alice._id,
    },
    // Bob'un kitapları (1984 iki kullanıcıda da var: uniqueness sahip başına)
    {
      title: "1984",
      author: orwell._id,
      year: 1949,
      genre: "fiction",
      read: false,
      rating: null,
      tags: [],
      owner: bob._id,
    },
    {
      title: "A Wizard of Earthsea",
      author: leGuin._id,
      year: 1968,
      genre: "fantasy",
      read: true,
      rating: 3,
      tags: ["magic"],
      owner: bob._id,
    },
    {
      title: "The Demon-Haunted World",
      author: sagan._id,
      year: 1995,
      genre: "science",
      read: false,
      rating: null,
      tags: ["skepticism"],
      owner: bob._id,
    },
    {
      title: "Homo Deus",
      author: harari._id,
      year: 2015,
      genre: "non-fiction",
      read: false,
      rating: null,
      tags: [],
      owner: bob._id,
    },
  ]);

  console.log(
    "Seed completed: 3 users (alice, bob, admin @example.com), 4 authors, 8 books."
  );
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());