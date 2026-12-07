import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export default function LoginPage() {
  const { user, login, register, notice, clearNotice } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Girişten sonra kullanıcının asıl istediği sayfaya dön
  const from = location.state?.from?.pathname || "/";

  if (user) {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    clearNotice();
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password);
      }
    } catch (err) {
      // Sunucunun mesajını göster
      setError(err.message);
      setSubmitting(false);
    }
  }

  function switchMode() {
    setMode((prev) => (prev === "login" ? "register" : "login"));
    setError("");
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Reading List</h1>
      </header>
      <main className="app-main">
        <section className="form-panel" aria-labelledby="auth-heading">
          <h2 id="auth-heading">{mode === "login" ? "Log in" : "Create an account"}</h2>

          {notice && (
            <p className="status-message" role="status">
              {notice}
            </p>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <p className="error-banner" role="alert">
                {error}
              </p>
            )}

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting
                  ? "Please wait..."
                  : mode === "login"
                  ? "Log in"
                  : "Register"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={switchMode}
                disabled={submitting}
              >
                {mode === "login"
                  ? "Need an account? Register"
                  : "Have an account? Log in"}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}