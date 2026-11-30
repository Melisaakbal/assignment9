import mongoose from "mongoose";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

async function seed() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.init(), Book.init()]);

  await Book.deleteMany({});
  await Author.deleteMany({});

  const authors = await Author.insertMany([
    { name: "Ursula K. Le Guin", born: 1929 },
    { name: "Carl Sagan", born: 1934 },
    { name: "Yuval Noah Harari", born: 1976 },
    { name: "George Orwell", born: 1903 },
  ]);

  const [leGuin, sagan, harari, orwell] = authors;

  await Book.insertMany([
    {
      title: "The Left Hand of Darkness",
      author: leGuin._id,
      year: 1969,
      genre: "fantasy",
      read: true,
      rating: 5,
      tags: ["sci-fi", "classic", "hainish"],
    },
    {
      title: "A Wizard of Earthsea",
      author: leGuin._id,
      year: 1968,
      genre: "fantasy",
      read: true,
      rating: 4,
      tags: ["magic", "classic"],
    },
    {
      title: "Cosmos",
      author: sagan._id,
      year: 1980,
      genre: "science",
      read: true,
      rating: 5,
      tags: ["astronomy", "space"],
    },
    {
      title: "The Demon-Haunted World",
      author: sagan._id,
      year: 1995,
      genre: "science",
      read: false,
      rating: null,
      tags: ["skepticism"],
    },
    {
      title: "Sapiens",
      author: harari._id,
      year: 2011,
      genre: "history",
      read: true,
      rating: 4,
      tags: [],
    },
    {
      title: "Homo Deus",
      author: harari._id,
      year: 2015,
      genre: "non-fiction",
      read: false,
      rating: null,
      tags: [],
    },
    {
      title: "1984",
      author: orwell._id,
      year: 1949,
      genre: "fiction",
      read: true,
      rating: 5,
      tags: ["dystopia"],
    },
    {
      title: "Animal Farm",
      author: orwell._id,
      year: 1945,
      genre: "fiction",
      read: false,
      rating: null,
      tags: [],
    },
  ]);

  console.log("Seed completed: 4 authors and 8 books inserted.");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
