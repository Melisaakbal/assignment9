import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { handleDbError } from "../utils/errorHandler.js";

const BCRYPT_COST = 12;
const INVALID_CREDENTIALS = { error: "Invalid email or password" };

// Bilinmeyen email için de bcrypt.compare çalışsın diye sahte bir hash.
// Böylece "email yok" ve "şifre yanlış" cevapları yaklaşık aynı sürede döner.
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_COST);

function signToken(user) {
  // Payload'da sadece kullanıcının id'si (sub) ve rolü var
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  });
}

function readCredentials(body) {
  const { email, password } = body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    return null;
  }
  return { email: email.trim().toLowerCase(), password };
}

// POST /api/auth/register
export async function register(req, res, next) {
  try {
    const creds = readCredentials(req.body);
    if (!creds) {
      return res.status(400).json({ error: "Email and password must be strings" });
    }
    if (creds.password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }
    if (Buffer.byteLength(creds.password, "utf8") > 72) {
      return res.status(400).json({ error: "Password must be at most 72 bytes" });
    }

    const passwordHash = await bcrypt.hash(creds.password, BCRYPT_COST);

    // role (veya başka bir alan) body'den alınmaz: her kayıt "user" olur
    const user = await User.create({ email: creds.email, passwordHash });

    res.status(201).location("/api/me").json(user);
  } catch (err) {
    // Aynı email: veritabanının unique index'i 11000 hatası verir
    if (err.code === 11000) {
      return res.status(409).json({ error: "Email is already registered" });
    }
    handleDbError(err, res, next);
  }
}

// POST /api/auth/login
export async function login(req, res, next) {
  try {
    const creds = readCredentials(req.body);
    if (!creds) {
      return res.status(400).json({ error: "Email and password must be strings" });
    }

    const user = await User.findOne({ email: creds.email }).select("+passwordHash");
    const passwordOk = await bcrypt.compare(
      creds.password,
      user ? user.passwordHash : DUMMY_HASH
    );

    if (!user || !passwordOk) {
      res.set("WWW-Authenticate", "Bearer");
      return res.status(401).json(INVALID_CREDENTIALS);
    }

    res.json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
}

// GET /api/me
export function me(req, res) {
  res.json(req.user);
}