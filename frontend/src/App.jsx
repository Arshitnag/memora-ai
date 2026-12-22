import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, Moon, Search, Sun } from "lucide-react";
import { api, fetchHealth, getToken, setToken, streamChat } from "./api";
import { AuthScreen } from "./components/AuthScreen";
import { ChatView } from "./components/ChatView";
import { CommandPalette } from "./components/CommandPalette";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { LogoMark } from "./components/Logo";
import { MemoryDashboard } from "./components/MemoryDashboard";
import { MemoryUniverse } from "./components/MemoryUniverse";
import { SettingsView } from "./components/SettingsView";
import { Sidebar } from "./components/Sidebar";
import { ToastContainer } from "./components/Toast";

const THEME_KEY = "memora_theme";
const PREFS_KEY = "memora_preferences";
const SIDEBAR_KEY = "memora_sidebar_collapsed";

const DEFAULT_PREFS = {
  enterToSend: true,
  showSuggestions: true,
  showTimestamps: false,
  compactMode: false,
};

function readInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "dark";
  } catch {
    return "dark";
  }
}

function readInitialPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function readInitialSidebar() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "true";
  } catch {
    return false;
  }
}

const PAGE_LABELS = {
  chat: "Chat",
  memory: "Memory Vault",
  universe: "Memory Universe",
  settings: "Settings",
};

function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [page, setPage] = useState("chat");
  const [theme, setTheme] = useState(readInitialTheme);
  const [preferences, setPreferences] = useState(readInitialPrefs);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readInitialSidebar);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [memories, setMemories] = useState([]);
  const [memoriesLoading, setMemoriesLoading] = useState(false);
  const [memoriesError, setMemoriesError] = useState("");
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [health, setHealth] = useState(null);

  const [toasts, setToasts] = useState([]);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const abortRef = useRef(null);
  const toastIdRef = useRef(0);

  const notify = useCallback((text, type = "info") => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev, { id, message: text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Theme application
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "light" ? "#F8FAFC" : "#0B0D12");
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const updatePreference = useCallback((key, value) => {
    setPreferences((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const toggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_KEY, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  // Auth bootstrap
  useEffect(() => {
    const bootstrap = async () => {
      if (!getToken()) {
        setAuthReady(true);
        return;
      }
      try {
        const me = await api("/auth/me");
        setUser(me);
      } catch {
        setToken(null);
      } finally {
        setAuthReady(true);
      }
    };
    bootstrap();
  }, []);

  // Health check
  const checkHealth = useCallback(async () => {
    try {
      const data = await fetchHealth();
      setHealth(data);
      setConnected(true);
    } catch {
      setConnected(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [user, checkHealth]);

  // Load conversations
  const loadConversations = useCallback(async () => {
    const data = await api("/conversations");
    const list = data.conversations || [];
    setConversations(list);
    return list;
  }, []);

  // Load messages for a conversation
  const loadMessages = useCallback(
    async (id) => {
      try {
        const data = await api(`/conversations/${id}/messages`);
        setConversationId(id);
        setMessages(
          (data.messages || []).map((item) => ({
            id: item.id,
            role: item.role,
            content: item.content,
            created_at: item.created_at,
          }))
        );
      } catch (err) {
        notify(err.message || "Could not load conversation", "error");
      }
    },
    [notify]
  );

  // Load memories
  const loadMemories = useCallback(async () => {
    setMemoriesLoading(true);
    setMemoriesError("");
    try {
      const data = await api("/memories");
      const raw = Array.isArray(data)
        ? data
        : Array.isArray(data.memories)
          ? data.memories
          : data.results || [];
      setMemories(raw);
    } catch (err) {
      setMemoriesError(err.message || "Unable to retrieve memories from backend.");
    } finally {
      setMemoriesLoading(false);
    }
  }, []);

  // Initial user workspace load
  useEffect(() => {
    if (!user) return;
    const init = async () => {
      try {
        const list = await loadConversations();
        if (list[0]) await loadMessages(list[0].id);
      } catch (err) {
        console.error(err);
      }
      loadMemories();
    };
    init();
  }, [user, loadConversations, loadMessages, loadMemories]);

  // Refresh memories when opening memory views
  useEffect(() => {
    if (user && (page === "memory" || page === "universe")) {
      loadMemories();
    }
  }, [page, user, loadMemories]);

  // Create new conversation
  const startNewConversation = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setLoading(false);
    setPage("chat");
    setMessages([]);
    setConversationId(null);
    setMessage("");
    try {
      const created = await api("/conversations", {
        method: "POST",
        body: JSON.stringify({ title: "New conversation" }),
      });
      setConversationId(created.id);
      await loadConversations();
    } catch (err) {
      console.error(err);
    }
  }, [loadConversations]);

  // Global keyboard shortcuts
  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e) => {
      const isMod = e.ctrlKey || e.metaKey;
      if (isMod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (isMod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleSidebarCollapse();
      } else if (isMod && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        startNewConversation();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [user, toggleSidebarCollapse, startNewConversation]);

  // Stop generation
  const stopGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
      notify("Response generation stopped", "info");
    }
  }, [notify]);

  // Send message (SSE streaming)
  const sendMessage = useCallback(
    async (overrideText, options = {}) => {
      const rawText = typeof overrideText === "string" ? overrideText : message;
      const userText = rawText.trim();
      if (!userText || loading) return;

      const controller = new AbortController();
      abortRef.current = controller;

      if (!options.skipUserBubble) {
        setMessages((prev) => [
          ...prev,
          {
            id: `u-${Date.now()}`,
            role: "user",
            content: userText,
            created_at: new Date().toISOString(),
          },
        ]);
      }
      if (typeof overrideText !== "string") {
        setMessage("");
      }

      setLoading(true);
      let assistantText = "";
      const assistantId = `a-${Date.now()}`;

      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: "assistant",
          content: "",
          created_at: new Date().toISOString(),
        },
      ]);

      try {
        await streamChat(
          userText,
          conversationId,
          (event) => {
            if (event.conversation_id) {
              setConversationId(event.conversation_id);
            }
            if (event.token) {
              assistantText += event.token;
              setMessages((prev) => {
                const next = [...prev];
                next[next.length - 1] = {
                  ...next[next.length - 1],
                  content: assistantText,
                };
                return next;
              });
            }
            if (event.error) {
              throw new Error(event.error);
            }
          },
          controller.signal
        );

        loadConversations().catch(() => {});
        // Refresh memory count quietly after completed chat turn
        setTimeout(() => {
          api("/memories")
            .then((data) => {
              const raw = Array.isArray(data)
                ? data
                : Array.isArray(data.memories)
                  ? data.memories
                  : data.results || [];
              setMemories(raw);
            })
            .catch(() => {});
        }, 1200);
      } catch (err) {
        if (err.name === "AbortError") {
          setMessages((prev) => {
            const next = [...prev];
            if (!assistantText) {
              return next.slice(0, -1);
            }
            return next;
          });
        } else {
          const isAuthError = err.message === "Not authenticated";
          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = {
              ...next[next.length - 1],
              isError: true,
              content: isAuthError
                ? "Your session expired. Please sign in again."
                : err.message ||
                  "Unable to reach Memora's backend. Please check that the FastAPI server is running.",
            };
            return next;
          });
          notify(
            isAuthError ? "Session expired" : "Failed to generate response",
            "error"
          );
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setLoading(false);
      }
    },
    [message, loading, conversationId, loadConversations, notify]
  );

  // Regenerate last assistant response by re-sending last user prompt
  const regenerateLast = useCallback(() => {
    if (loading) return;
    let lastUserText = "";
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === "user") {
        lastUserText = messages[i].content;
        break;
      }
    }
    if (!lastUserText) return;
    setMessages((prev) => {
      const next = [...prev];
      if (next[next.length - 1]?.role === "assistant") {
        next.pop();
      }
      return next;
    });
    sendMessage(lastUserText, { skipUserBubble: true });
  }, [loading, messages, sendMessage]);

  const handleClearConfirm = async () => {
    setClearConfirmOpen(false);
    await startNewConversation();
    notify("Started a fresh conversation", "success");
  };

  const handleLogoutConfirm = () => {
    setLogoutConfirmOpen(false);
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setToken(null);
    setUser(null);
    setMessages([]);
    setConversations([]);
    setConversationId(null);
    setMemories([]);
    setPage("chat");
    notify("Signed out successfully", "info");
  };

  if (!authReady) {
    return (
      <div className="boot-screen">
        <div className="boot-pulse">
          <LogoMark size={44} />
        </div>
        <span>Loading Memora AI…</span>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthScreen onAuth={setUser} theme={theme} onToggleTheme={toggleTheme} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const activeConversation = conversations.find((c) => c.id === conversationId);

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        page={page}
        onNavigate={setPage}
        conversations={conversations}
        conversationId={conversationId}
        onSelectConversation={(id) => {
          setPage("chat");
          loadMessages(id);
        }}
        onNewConversation={startNewConversation}
        memoryCount={memories.length}
        connected={connected}
        health={health}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onRequestLogout={() => setLogoutConfirmOpen(true)}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>

            <div className="topbar-title-group">
              <span className="topbar-title">{PAGE_LABELS[page] || "Memora AI"}</span>
              {page === "chat" && activeConversation && messages.length > 0 && (
                <>
                  <span className="topbar-divider">/</span>
                  <span className="topbar-subtitle">{activeConversation.title}</span>
                </>
              )}
            </div>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="topbar-search-trigger"
              onClick={() => setCommandOpen(true)}
              title="Quick search (Ctrl+K)"
            >
              <Search size={13} />
              <span>Quick jump…</span>
              <kbd>Ctrl K</kbd>
            </button>

            <div
              className={`topbar-status-pill ${connected ? "online" : "offline"}`}
              title={
                connected
                  ? `Connected${health?.ai_provider ? ` (${health.ai_provider})` : ""}`
                  : "Backend unreachable"
              }
            >
              <i />
              <span>{connected ? "Online" : "Offline"}</span>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>

        <main className="workspace-content">
          {page === "chat" && (
            <ChatView
              user={user}
              messages={messages}
              loading={loading}
              message={message}
              onMessageChange={setMessage}
              onSend={sendMessage}
              onStop={stopGeneration}
              onRegenerate={regenerateLast}
              onClearChat={() => setClearConfirmOpen(true)}
              preferences={preferences}
              memoryCount={memories.length}
              health={health}
              onNotify={notify}
            />
          )}

          {page === "memory" && (
            <div className="page-scroll-container">
              <MemoryDashboard
                memories={memories}
                conversations={conversations}
                loading={memoriesLoading}
                error={memoriesError}
                health={health}
                connected={connected}
                onRefresh={() => {
                  loadMemories();
                  checkHealth();
                }}
                onStartChat={startNewConversation}
                onNotify={notify}
              />
            </div>
          )}

          {page === "universe" && (
            <div className="page-scroll-container">
              <MemoryUniverse
                memories={memories}
                loading={memoriesLoading}
                onRefresh={loadMemories}
              />
            </div>
          )}

          {page === "settings" && (
            <div className="page-scroll-container">
              <SettingsView
                user={user}
                theme={theme}
                onSetTheme={setTheme}
                preferences={preferences}
                onUpdatePreference={updatePreference}
                health={health}
                connected={connected}
                memoryCount={memories.length}
                onRefreshHealth={async () => {
                  await checkHealth();
                  notify("Backend status updated", "info");
                }}
                onRequestLogout={() => setLogoutConfirmOpen(true)}
                onNotify={notify}
              />
            </div>
          )}
        </main>
      </div>

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        conversations={conversations}
        onSelectConversation={(id) => {
          setPage("chat");
          loadMessages(id);
        }}
        onNewChat={startNewConversation}
        onNavigate={setPage}
        theme={theme}
        onToggleTheme={toggleTheme}
        onRequestLogout={() => setLogoutConfirmOpen(true)}
      />

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Start a fresh conversation?"
        description="Your previous conversation remains saved in your history. This will open a clean new thread."
        confirmLabel="Start fresh"
        variant="warning"
        onConfirm={handleClearConfirm}
        onCancel={() => setClearConfirmOpen(false)}
      />

      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Sign out of Memora AI?"
        description="Your conversations and memories stay safely stored on the server. You can sign back in anytime."
        confirmLabel="Sign out"
        variant="danger"
        onConfirm={handleLogoutConfirm}
        onCancel={() => setLogoutConfirmOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
