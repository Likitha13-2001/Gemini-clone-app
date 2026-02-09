import React, { useState, useEffect } from "react";
import "./LoginModal.css"; 
import { assets } from "../assets/assets";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginModal({ open, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState("signin"); // 'signin' or 'signup'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState(""); // only for signup
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // clear fields when modal opens/closes or mode changes
  useEffect(() => {
    if (!open) {
      setEmail("");
      setPassword("");
      setName("");
      setError("");
    }
  }, [open, mode]);

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!EMAIL_RE.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);

    try {
      // fake delay to emulate network
      await new Promise((r) => setTimeout(r, 450));

      if (mode === "signin") {
        // check stored user
        const stored = JSON.parse(localStorage.getItem("noki_user") || "null");
        if (!stored || stored.email !== email || stored.password !== password) {
          setError("Invalid email or password.");
          setLoading(false);
          return;
        }
        // success
        localStorage.setItem("noki_isAuthenticated", "true");
        onAuthSuccess && onAuthSuccess({ email: stored.email, name: stored.name });
        onClose();
      } else {
        // signup
        const user = { email, password, name: name || "" };
        localStorage.setItem("noki_user", JSON.stringify(user));
        localStorage.setItem("noki_isAuthenticated", "true");
        onAuthSuccess && onAuthSuccess({ email: user.email, name: user.name });
        onClose();
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="noki-modal-backdrop" role="dialog" aria-modal="true">
      <div className="noki-modal">
        <button className="noki-close" onClick={onClose} aria-label="Close">✕</button>

        <div className="noki-modal-content">
          <div className="noki-brand">
            <img src={assets.noki_logo_small} alt="Noki" style={{ height: 28 }} />
            <h2>{mode === "signin" ? "Sign in to Noki" : "Create your Noki account"}</h2>
          </div>

          <form onSubmit={submit} className="noki-form">
            {mode === "signup" && (
              <label className="noki-label">
                Name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name (optional)"
                  className="noki-input"
                />
              </label>
            )}

            <label className="noki-label">
              Email
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="noki-input"
                type="email"
                required
              />
            </label>

            <label className="noki-label">
              Password
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="noki-input"
                type="password"
                required
              />
            </label>

            {error && <div className="noki-error">{error}</div>}

            <button type="submit" className="noki-submit" disabled={loading}>
              {loading ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>

            <div className="noki-switch">
              {mode === "signin" ? (
                <>
                  <span>Don't have an account?</span>
                  <button
                    type="button"
                    className="noki-link"
                    onClick={() => {
                      setMode("signup");
                      setError("");
                    }}
                  >
                    Create account
                  </button>
                </>
              ) : (
                <>
                  <span>Already have an account?</span>
                  <button
                    type="button"
                    className="noki-link"
                    onClick={() => {
                      setMode("signin");
                      setError("");
                    }}
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </form>

          <div className="noki-footnote">
            This demo stores credentials locally in your browser only. Replace with your backend auth for production.
          </div>
        </div>
      </div>
    </div>
  );
}
