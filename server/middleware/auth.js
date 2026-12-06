import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

// Tüm 401'ler aynı, genel bir mesajla ve WWW-Authenticate header'ı ile döner
function unauthorized(res) {
  res.set("WWW-Authenticate", "Bearer");
  return res.status(401).json({ error: "Authentication required" });
}

// Authorization: Bearer <token> header'ını okur, token'ı doğrular,
// kullanıcıyı veritabanından yükler ve req.user'a koyar.
export async function requireAuth(req, res, next) {
  const header = req.get("Authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return unauthorized(res);
  }

  let payload;
  try {
    // Algoritma sabitlenir: sadece HS256 ile imzalanmış token kabul edilir
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    // Bozuk, kurcalanmış veya süresi dolmuş token
    return unauthorized(res);
  }

  if (typeof payload.sub !== "string" || !OBJECT_ID_PATTERN.test(payload.sub)) {
    return unauthorized(res);
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) {
      // Token geçerli ama kullanıcı artık yok
      return unauthorized(res);
    }
    req.user = user;
    next();
  } catch (err) {
    // Veritabanı hatası 401 değildir: hata yakalayıcıya gider (500)
    next(err);
  }
}

// requireRole("admin") gibi kullanılır; requireAuth'tan SONRA çalışmalı
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ error: "You do not have permission to perform this action" });
    }
    next();
  };
}