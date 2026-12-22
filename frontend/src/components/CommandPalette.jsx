import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Database,
  LogOut,
  MessageSquare,
  MessageSquarePlus,
  Moon,
  Orbit,
  Search,
  Settings,
  Sun,
} from "lucide-react";

export function CommandPalette({
  open,
  onClose,
  conversations,
  onSelectConversation,
  onNewChat,
  onNavigate,
  theme,
  onToggleTheme,
  onRequestLogout,
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setQuery("");
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const actions = useMemo(
    () => [
      {
        id: "new-chat",
        group: "Actions",
        label: "Start new chat",
        icon: MessageSquarePlus,
        run: () => onNewChat(),
      },
      {
        id: "nav-chat",
        group: "Navigation",
        label: "Go to Chat",
        icon: MessageSquare,
        run: () => onNavigate("chat"),
      },
      {
        id: "nav-memory",
        group: "Navigation",
        label: "Open Memory Vault",
        icon: Database,
        run: () => onNavigate("memory"),
      },
      {
        id: "nav-universe",
        group: "Navigation",
        label: "Open Memory Universe",
        icon: Orbit,
        run: () => onNavigate("universe"),
      },
      {
        id: "nav-settings",
        group: "Navigation",
        label: "Open Settings",
        icon: Settings,
        run: () => onNavigate("settings"),
      },
      {
        id: "toggle-theme",
        group: "Appearance",
        label: `Switch to ${theme === "dark" ? "light" : "dark"} theme`,
        icon: theme === "dark" ? Sun : Moon,
        run: () => onToggleTheme(),
      },
      {
        id: "logout",
        group: "Account",
        label: "Sign out",
        icon: LogOut,
        run: () => onRequestLogout(),
      },
    ],
    [theme, onNewChat, onNavigate, onToggleTheme, onRequestLogout]
  );

  const filteredActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  const filteredThreads = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? conversations.filter((c) => (c.title || "").toLowerCase().includes(q))
      : conversations;
    return list.slice(0, 6);
  }, [conversations, query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop command-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={handleClose}
        >
          <motion.div
            className="command-palette"
            role="dialog"
            aria-modal="true"
            aria-label="Quick actions"
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="command-search">
              <Search size={16} className="command-search-icon" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a conversation or run a command…"
              />
              <kbd className="kbd-hint">Esc</kbd>
            </div>

            <div className="command-results">
              {filteredActions.length > 0 && (
                <div className="command-group">
                  <span className="command-group-label">Commands</span>
                  {filteredActions.map((action) => {
                    const Icon = action.icon;
                    return (
                      <button
                        key={action.id}
                        type="button"
                        className="command-item"
                        onClick={() => {
                          action.run();
                          handleClose();
                        }}
                      >
                        <Icon size={15} />
                        <span>{action.label}</span>
                        <small>{action.group}</small>
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredThreads.length > 0 && (
                <div className="command-group">
                  <span className="command-group-label">Recent conversations</span>
                  {filteredThreads.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      className="command-item"
                      onClick={() => {
                        onSelectConversation(conv.id);
                        handleClose();
                      }}
                    >
                      <MessageSquare size={15} />
                      <span className="command-truncate">{conv.title}</span>
                      <small>Chat</small>
                    </button>
                  ))}
                </div>
              )}

              {filteredActions.length === 0 && filteredThreads.length === 0 && (
                <div className="command-empty">No commands or conversations match “{query}”.</div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
