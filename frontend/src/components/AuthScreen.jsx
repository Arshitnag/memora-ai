import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Brain,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { api, setToken } from "../api";
import { LogoMark } from "./Logo";

const FEATURES = [
  {
    icon: Brain,
    title: "Long-term memory",
    text: "Remembers preferences, facts, and context across every session.",
  },
  {
    icon: Sparkles,
    title: "Personalized answers",
    text: "Retrieves relevant memories in real time before responding.",
  },
  {
    icon: ShieldCheck,
    title: "Private workspace",
    text: "JWT-authenticated conversations scoped exclusively to your account.",
  },
];

export function AuthScreen({ onAuth, theme, onToggleTheme }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const path = mode === "login" ? "/auth/login" : "/auth/register";
      const data = await api(path, {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      setToken(data.token);
      onAuth(data.user);
    } catch (err) {
      setError(err.message || "Could not sign in. Please check your credentials.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-grid-bg" aria-hidden="true" />
      <div className="auth-glow auth-glow-one" aria-hidden="true" />
      <div className="auth-glow auth-glow-two" aria-hidden="true" />

      <button
        type="button"
        className="auth-theme-toggle icon-btn"
        onClick={onToggleTheme}
        title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      >
        {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
      </button>

      <div className="auth-layout">
        <motion.aside
          className="auth-showcase"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="auth-showcase-brand">
            <LogoMark size={40} />
            <div>
              <span className="memora-wordmark lg">
                Memora<span>AI</span>
              </span>
              <span className="memora-tagline">Personal Memory Intelligence</span>
            </div>
          </div>

          <h2>
            An AI assistant that
            <br />
            <span>actually remembers you.</span>
          </h2>
          <p className="auth-showcase-lead">
            Move beyond stateless chats. Memora continuously builds a structured memory
            of your world to deliver thoughtful, context-aware conversations.
          </p>

          <div className="auth-features">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div className="auth-feature-item" key={item.title}>
                  <div className="auth-feature-icon">
                    <Icon size={17} />
                  </div>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.text}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.aside>

        <motion.form
          className="auth-card"
          onSubmit={submit}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="auth-card-head">
            <div className="auth-mobile-logo">
              <LogoMark size={38} />
            </div>
            <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
            <p>
              {mode === "login"
                ? "Sign in to continue to your personal workspace."
                : "Set up a private workspace with persistent AI memory."}
            </p>
          </div>

          <div className="auth-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "active" : ""}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={mode === "register" ? "active" : ""}
              onClick={() => {
                setMode("register");
                setError("");
              }}
            >
              Create account
            </button>
          </div>

          <div className="form-field">
            <label htmlFor="auth-username">Username</label>
            <div className="input-with-icon">
              <User size={16} className="field-icon" />
              <input
                id="auth-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                minLength={3}
                maxLength={40}
                required
                placeholder="Enter your username"
                autoComplete="username"
                autoFocus
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="auth-password">Password</label>
            <div className="input-with-icon">
              <Lock size={16} className="field-icon" />
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                maxLength={128}
                required
                placeholder={mode === "login" ? "Enter your password" : "At least 6 characters"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
              <button
                type="button"
                className="input-action-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {error && (
              <motion.div
                className="auth-error"
                role="alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
            {busy ? (
              <>
                <Loader2 size={16} className="spin" />
                <span>{mode === "login" ? "Signing in…" : "Creating account…"}</span>
              </>
            ) : (
              <>
                <span>{mode === "login" ? "Continue to workspace" : "Create workspace"}</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>

          <p className="auth-footer-note">
            {mode === "login" ? "New to Memora AI?" : "Already have an account?"}{" "}
            <button
              type="button"
              className="text-link-btn"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login" ? "Register" : "Sign in"}
            </button>
          </p>
        </motion.form>
      </div>
    </div>
  );
}
