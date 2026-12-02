import { useState } from "react";
import { X } from "lucide-react";
import { apiLogin, apiRegister } from "../api";

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const u = username.trim();
    const p = password.trim();
    const em = email.trim();

    if (!u) {
      setError("Please enter your username.");
      return;
    }
    if (!p) {
      setError("Please enter your password.");
      return;
    }
    if (isSignUp && p.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      let data;
      if (isSignUp) {
        data = await apiRegister(u, em, p);
      } else {
        data = await apiLogin(u, p);
      }
      onSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (signUp) => {
    setIsSignUp(signUp);
    setError("");
  };

  return (
    <div className="auth-modal-overlay" onClick={onClose}>
      <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          className="auth-close-btn"
          onClick={onClose}
          aria-label="Close modal"
        >
          <X size={15} />
        </button>

        <div className="auth-header">
          <div className="bracket-badge small">DEBATE AI · ACCOUNT</div>
          <h2>{isSignUp ? "Create an account" : "Sign in to workspace"}</h2>
          <p>
            {isSignUp
              ? "Persist your model benchmarks and comparison threads across sessions."
              : "Access your saved benchmarks and pinned evaluations."}
          </p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${!isSignUp ? "active" : ""}`}
            onClick={() => switchMode(false)}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${isSignUp ? "active" : ""}`}
            onClick={() => switchMode(true)}
          >
            Sign Up
          </button>
        </div>

        {error && <div className="auth-error-banner">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="auth-username">
              Username {isSignUp ? "" : "or Email"}
            </label>
            <input
              id="auth-username"
              type="text"
              autoFocus
              placeholder={isSignUp ? "alex_dev" : "Username or email"}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              autoComplete="username"
            />
          </div>

          {isSignUp && (
            <div className="auth-field">
              <label htmlFor="auth-email">Email (optional)</label>
              <input
                id="auth-email"
                type="email"
                placeholder="alex@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoComplete="email"
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              placeholder={isSignUp ? "Minimum 6 characters" : "••••••••"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              autoComplete={isSignUp ? "new-password" : "current-password"}
            />
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading}
          >
            {loading
              ? "AUTHENTICATING…"
              : isSignUp
                ? "CREATE ACCOUNT"
                : "SIGN IN"}
          </button>
        </form>

        <div className="auth-footer-note">
          {isSignUp ? (
            <span>
              Already have an account?{" "}
              <button
                type="button"
                className="auth-link-btn"
                onClick={() => switchMode(false)}
              >
                Sign In
              </button>
            </span>
          ) : (
            <span>
              Need an account?{" "}
              <button
                type="button"
                className="auth-link-btn"
                onClick={() => switchMode(true)}
              >
                Create one
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
