import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { login as apiLogin, register as apiRegister } from "./api/auth.js";
import { setAuthToken, setUnauthorizedHandler } from "./api/request.js";

const STORAGE_KEY = "readingList.session";

// Oturumda sadece token ve user tutulur (şifre asla)
function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (typeof session?.token === "string" && session.user) {
      return { token: session.token, user: session.user };
    }
  } catch {
    // Bozuk kayıt: yok say
  }
  return null;
}

// Sayfa yenilendiğinde token, ilk istekten ÖNCE request helper'a verilir
const initialSession = loadSession();
setAuthToken(initialSession?.token ?? null);

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(initialSession);
  const [notice, setNotice] = useState("");

  const saveSession = useCallback((next) => {
    setAuthToken(next?.token ?? null);
    if (next) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    setSession(next);
  }, []);

  const login = useCallback(
    async (email, password) => {
      const data = await apiLogin(email, password);
      saveSession({ token: data.token, user: data.user });
      setNotice("");
      return data.user;
    },
    [saveSession]
  );

  const register = useCallback(
    async (email, password) => {
      await apiRegister(email, password);
      return login(email, password);
    },
    [login]
  );

  const logout = useCallback(
    (message = "") => {
      saveSession(null);
      setNotice(message);
    },
    [saveSession]
  );

  // API, gönderilen token için 401 dönerse: çıkış yap ve mesaj göster
  useEffect(() => {
    setUnauthorizedHandler(() =>
      logout("Your session has expired. Please log in again.")
    );
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = {
    user: session?.user ?? null,
    token: session?.token ?? null,
    login,
    register,
    logout,
    notice,
    clearNotice: () => setNotice(""),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}