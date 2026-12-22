import { useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Copy,
  Database,
  Keyboard,
  LogOut,
  MessageSquare,
  Moon,
  Palette,
  RefreshCw,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { copyToClipboard } from "../utils/helpers";

export function SettingsView({
  user,
  theme,
  onSetTheme,
  preferences,
  onUpdatePreference,
  health,
  connected,
  memoryCount,
  onRefreshHealth,
  onRequestLogout,
  onNotify,
}) {
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = async () => {
    if (!user?.id) return;
    try {
      await copyToClipboard(user.id);
      setCopiedId(true);
      onNotify("User ID copied", "success");
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      onNotify("Failed to copy user ID", "error");
    }
  };

  return (
    <motion.div
      className="page-container settings-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Settings size={13} />
            <span>Settings</span>
          </div>
          <h1>Preferences &amp; account</h1>
          <p>
            Customize your Memora AI workspace. All preferences are stored locally in
            your browser.
          </p>
        </div>
      </div>

      <div className="settings-sections">
        {/* Appearance */}
        <section className="settings-card">
          <div className="settings-card-head">
            <Palette size={17} />
            <div>
              <h2>Appearance</h2>
              <p>Choose how Memora AI looks on this device.</p>
            </div>
          </div>

          <div className="theme-options">
            <button
              type="button"
              className={`theme-choice ${theme === "dark" ? "active" : ""}`}
              onClick={() => onSetTheme("dark")}
            >
              <div className="theme-preview dark">
                <div className="preview-sidebar" />
                <div className="preview-main">
                  <span />
                  <span className="short" />
                </div>
              </div>
              <div className="theme-choice-label">
                <Moon size={14} />
                <span>Dark</span>
                {theme === "dark" && <Check size={14} className="choice-check" />}
              </div>
            </button>

            <button
              type="button"
              className={`theme-choice ${theme === "light" ? "active" : ""}`}
              onClick={() => onSetTheme("light")}
            >
              <div className="theme-preview light">
                <div className="preview-sidebar" />
                <div className="preview-main">
                  <span />
                  <span className="short" />
                </div>
              </div>
              <div className="theme-choice-label">
                <Sun size={14} />
                <span>Light</span>
                {theme === "light" && <Check size={14} className="choice-check" />}
              </div>
            </button>
          </div>
        </section>

        {/* Chat Preferences */}
        <section className="settings-card">
          <div className="settings-card-head">
            <MessageSquare size={17} />
            <div>
              <h2>Chat preferences</h2>
              <p>Control message composer behavior and display density.</p>
            </div>
          </div>

          <div className="settings-rows">
            <div className="settings-row">
              <div>
                <strong>Enter to send</strong>
                <span>Send messages on Enter (use Shift + Enter for new line).</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.enterToSend}
                className={`toggle-switch ${preferences.enterToSend ? "on" : ""}`}
                onClick={() => onUpdatePreference("enterToSend", !preferences.enterToSend)}
              >
                <span />
              </button>
            </div>

            <div className="settings-row">
              <div>
                <strong>Show suggested prompts</strong>
                <span>Display quick-start prompt cards on empty chats.</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.showSuggestions}
                className={`toggle-switch ${preferences.showSuggestions ? "on" : ""}`}
                onClick={() =>
                  onUpdatePreference("showSuggestions", !preferences.showSuggestions)
                }
              >
                <span />
              </button>
            </div>

            <div className="settings-row">
              <div>
                <strong>Show timestamps</strong>
                <span>Display message times when provided by the backend.</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.showTimestamps}
                className={`toggle-switch ${preferences.showTimestamps ? "on" : ""}`}
                onClick={() =>
                  onUpdatePreference("showTimestamps", !preferences.showTimestamps)
                }
              >
                <span />
              </button>
            </div>

            <div className="settings-row">
              <div>
                <strong>Compact message spacing</strong>
                <span>Reduce vertical spacing between messages to fit more on screen.</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.compactMode}
                className={`toggle-switch ${preferences.compactMode ? "on" : ""}`}
                onClick={() => onUpdatePreference("compactMode", !preferences.compactMode)}
              >
                <span />
              </button>
            </div>
          </div>
        </section>

        {/* Memory Preferences / Status */}
        <section className="settings-card">
          <div className="settings-card-head">
            <Database size={17} />
            <div>
              <h2>Memory engine</h2>
              <p>Live status reported by your connected FastAPI backend.</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm head-action"
              onClick={onRefreshHealth}
            >
              <RefreshCw size={13} />
              <span>Check</span>
            </button>
          </div>

          <div className="settings-info-grid">
            <div className="info-item">
              <span>Connection</span>
              <strong className={connected ? "text-success" : "text-danger"}>
                {connected ? "Online" : "Offline"}
              </strong>
            </div>
            <div className="info-item">
              <span>AI provider</span>
              <strong>{health?.ai_provider || "Unknown"}</strong>
            </div>
            <div className="info-item">
              <span>Model</span>
              <strong className="mono">{health?.model || "Unknown"}</strong>
            </div>
            <div className="info-item">
              <span>Stored memories</span>
              <strong>{memoryCount}</strong>
            </div>
          </div>
          <p className="settings-footnote">
            Memory extraction runs automatically on the backend after each completed
            response. Pause, edit, and delete controls are not exposed by the current API.
          </p>
        </section>

        {/* Keyboard shortcuts */}
        <section className="settings-card">
          <div className="settings-card-head">
            <Keyboard size={17} />
            <div>
              <h2>Keyboard shortcuts</h2>
              <p>Navigate faster without leaving the keyboard.</p>
            </div>
          </div>

          <div className="shortcut-list">
            <div className="shortcut-item">
              <span>Quick search &amp; command palette</span>
              <div className="kbd-group">
                <kbd>Ctrl</kbd> + <kbd>K</kbd>
              </div>
            </div>
            <div className="shortcut-item">
              <span>Toggle sidebar</span>
              <div className="kbd-group">
                <kbd>Ctrl</kbd> + <kbd>B</kbd>
              </div>
            </div>
            <div className="shortcut-item">
              <span>New conversation</span>
              <div className="kbd-group">
                <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>O</kbd>
              </div>
            </div>
          </div>
        </section>

        {/* Account */}
        <section className="settings-card">
          <div className="settings-card-head">
            <User size={17} />
            <div>
              <h2>Account</h2>
              <p>Your active authenticated session.</p>
            </div>
          </div>

          <div className="settings-rows">
            <div className="settings-row">
              <div>
                <strong>Username</strong>
                <span>{user?.username}</span>
              </div>
            </div>
            <div className="settings-row">
              <div>
                <strong>User ID</strong>
                <span className="mono">{user?.id || "—"}</span>
              </div>
              {user?.id && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyId}>
                  {copiedId ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedId ? "Copied" : "Copy"}</span>
                </button>
              )}
            </div>
            <div className="settings-row danger-row">
              <div>
                <strong>Sign out</strong>
                <span>Clear your JWT session token on this browser.</span>
              </div>
              <button type="button" className="btn btn-danger btn-sm" onClick={onRequestLogout}>
                <LogOut size={14} />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
