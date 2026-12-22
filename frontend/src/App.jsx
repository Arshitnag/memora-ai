import { useState, useEffect, useRef } from "react";
import "./App.css";
import { API, api, getToken, setToken, streamChat } from "./api";

const suggestions = [
  "What do you remember about me?",
  "Let's talk about cricket 🏏",
  "What are my interests?",
  "Tell me something interesting",
];

function getMemoryText(item) {
  if (typeof item === "string") return item;
  return (
    item?.memory ||
    item?.text ||
    item?.content ||
    item?.data?.memory ||
    JSON.stringify(item)
  );
}

function truncate(text, max = 28) {
  const value = (text || "").trim();
  if (value.length <= max) return value;
  return `${value.slice(0, max).trim()}…`;
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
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
      setError(err.message || "Could not sign in");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <form className="auth-card" onSubmit={submit}>
        <div className="brand-symbol auth-mark">
          M<span>✳</span>
        </div>
        <div className="eyebrow">
          <span /> PRIVATE LOCAL INTELLIGENCE
        </div>
        <h1>
          memora<span>AI</span>
        </h1>
        <p>Sign in to a personal space that remembers you.</p>
        <label>
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            minLength={3}
            required
            autoComplete="username"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </label>
        {error && <div className="auth-error">{error}</div>}
        <button type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Enter workspace" : "Create account"}
        </button>
        <button
          type="button"
          className="auth-switch"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
          }}
        >
          {mode === "login" ? "Need an account? Register" : "Already have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [page, setPage] = useState("chat");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [memories, setMemories] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [search, setSearch] = useState("");
  const bottomRef = useRef(null);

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

  useEffect(() => {
    fetch(`${API}/health`)
      .then((r) => setConnected(r.ok))
      .catch(() => setConnected(false));
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const loadConversations = async () => {
    const data = await api("/conversations");
    const list = data.conversations || [];
    setConversations(list);
    return list;
  };

  const loadMessages = async (id) => {
    const data = await api(`/conversations/${id}/messages`);
    setConversationId(id);
    setMessages(
      (data.messages || []).map((item) => ({
        role: item.role,
        content: item.content,
      }))
    );
  };

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const list = await loadConversations();
        if (list[0]) await loadMessages(list[0].id);
      } catch (error) {
        console.error(error);
      }
    };
    load();
  }, [user]);

  const loadMemories = async () => {
    try {
      const data = await api("/memories");
      const raw = Array.isArray(data)
        ? data
        : Array.isArray(data.memories)
          ? data.memories
          : data.results || [];
      setMemories(raw);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (user && (page === "memory" || page === "universe")) {
      loadMemories();
    }
  }, [page, user]);

  const startNewConversation = async () => {
    setPage("chat");
    setMessages([]);
    setConversationId(null);
    try {
      const created = await api("/conversations", {
        method: "POST",
        body: JSON.stringify({ title: "New conversation" }),
      });
      setConversationId(created.id);
      await loadConversations();
    } catch (error) {
      console.error(error);
    }
  };

  const sendMessage = async (text = message) => {
    if (!text.trim() || loading) return;

    const userMessage = text.trim();
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setMessage("");
    setLoading(true);

    let assistantText = "";
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    try {
      await streamChat(userMessage, conversationId, (event) => {
        if (event.conversation_id) {
          setConversationId(event.conversation_id);
        }
        if (event.token) {
          assistantText += event.token;
          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = { role: "assistant", content: assistantText };
            return next;
          });
        }
        if (event.error) {
          throw new Error(event.error);
        }
      });
      loadConversations().catch(() => {});
    } catch (error) {
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = {
          role: "assistant",
          content:
            error.message === "Not authenticated"
              ? "Please sign in again."
              : "I couldn't connect to Memora's backend. Please check that your FastAPI server and Ollama are running.",
        };
        return next;
      });
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setMessages([]);
    setConversations([]);
    setConversationId(null);
    setMemories([]);
  };

  if (!authReady) {
    return (
      <div className="auth-shell">
        <p className="boot-text">Loading Memora…</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuth={setUser} />;
  }

  const initial = (user.username || "A").slice(0, 1).toUpperCase();

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-symbol">
            M<span>✳</span>
          </div>
          <div>
            <h2>
              memora<span>AI</span>
            </h2>
            <small>PERSONAL INTELLIGENCE</small>
          </div>
        </div>

        <button className="new-chat" onClick={startNewConversation}>
          <span>＋</span> New conversation
        </button>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          <button
            className={page === "chat" ? "nav-item active" : "nav-item"}
            onClick={() => setPage("chat")}
          >
            <span>◈</span> Intelligence
          </button>

          <button
            className={page === "universe" ? "nav-item active" : "nav-item"}
            onClick={() => setPage("universe")}
          >
            <span>◎</span> Memory Universe
            <span className="nav-tag">NEW</span>
          </button>

          <button
            className={page === "memory" ? "nav-item active" : "nav-item"}
            onClick={() => setPage("memory")}
          >
            <span>▤</span> Memory Vault
          </button>
        </nav>

        {conversations.length > 0 && (
          <>
            <div className="nav-label">THREADS</div>
            <div className="thread-list">
              {conversations.slice(0, 8).map((thread) => (
                <button
                  key={thread.id}
                  className={
                    thread.id === conversationId ? "thread-item active" : "thread-item"
                  }
                  onClick={() => {
                    setPage("chat");
                    loadMessages(thread.id);
                  }}
                >
                  {thread.title}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="sidebar-bottom">
          <div className="connection-card">
            <span className={connected ? "status-dot" : "status-dot offline"} />
            <div>
              <strong>{connected ? "System online" : "System offline"}</strong>
              <small>Local intelligence engine</small>
            </div>
          </div>

          <div className="profile">
            <div className="avatar">{initial}</div>
            <div>
              <strong>{user.username}</strong>
              <small>Private workspace</small>
            </div>
            <button className="profile-menu" onClick={logout} title="Sign out">
              Out
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>MEMORA</span>
            <span className="slash">/</span>
            {page === "chat"
              ? "INTELLIGENCE"
              : page === "memory"
                ? "MEMORY VAULT"
                : "MEMORY UNIVERSE"}
          </div>

          <div className="top-right">
            <span className="live-indicator">
              <i /> LOCAL AI
            </span>
            <div className="top-avatar">{initial}</div>
          </div>
        </header>

        {page === "chat" && (
          <section className="chat-page">
            <div className="chat-content">
              {messages.length === 0 ? (
                <div className="welcome">
                  <div className="orb-container">
                    <div className="orb-ring ring-one" />
                    <div className="orb-ring ring-two" />
                    <div className="orb-core">
                      <span>✳</span>
                    </div>
                    <div className="orb-particle particle-one" />
                    <div className="orb-particle particle-two" />
                    <div className="orb-particle particle-three" />
                  </div>

                  <div className="eyebrow">
                    <span /> YOUR PERSONAL INTELLIGENCE
                  </div>

                  <h1>
                    More than AI.
                    <br />
                    <span>It remembers.</span>
                  </h1>

                  <p className="welcome-description">
                    A mind that grows with every conversation. Your memories, your world,
                    your intelligence.
                  </p>

                  <div className="suggestion-heading">
                    <span>EXPLORE YOUR MIND</span>
                    <span>✧</span>
                  </div>

                  <div className="suggestions">
                    {suggestions.map((s, i) => (
                      <button key={i} onClick={() => sendMessage(s)}>
                        <span>{["◈", "✧", "◎", "↗"][i]}</span>
                        {s}
                        <b>↗</b>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="messages">
                  {messages.map((m, i) => (
                    <div className={`message-row ${m.role}`} key={i}>
                      <div className="message-avatar">
                        {m.role === "assistant" ? "✳" : initial}
                      </div>
                      <div className="message-body">
                        <div className="message-name">
                          {m.role === "assistant"
                            ? loading && i === messages.length - 1 && !m.content
                              ? "MEMORA IS THINKING"
                              : "MEMORA"
                            : "YOU"}
                        </div>
                        {m.content ? (
                          <div className="message-text">{m.content}</div>
                        ) : (
                          <div className="typing">
                            <i />
                            <i />
                            <i />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  <div ref={bottomRef} />
                </div>
              )}
            </div>

            <div className="composer-area">
              <form
                className="composer"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
              >
                <span className="composer-icon">✳</span>
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask Memora anything... it remembers."
                />
                <span className="composer-hint">↵</span>
                <button disabled={!message.trim() || loading} type="submit">
                  ↑
                </button>
              </form>
              <div className="composer-footer">
                <span>✧ Powered by your personal memory</span>
                <span>PRIVATE BY DESIGN</span>
              </div>
            </div>
          </section>
        )}

        {page === "memory" && (
          <section className="secondary-page">
            <div className="page-heading">
              <div>
                <div className="eyebrow">
                  <span /> YOUR KNOWLEDGE BASE
                </div>
                <h1>
                  Memory <span>Vault.</span>
                </h1>
                <p>Everything Memora has learned and remembered.</p>
              </div>
              <button className="refresh-button" onClick={loadMemories}>
                ↻ Refresh
              </button>
            </div>

            <div className="memory-stats">
              <div className="stat-card">
                <span>TOTAL MEMORIES</span>
                <strong>{memories.length}</strong>
                <small>Stored in your vault</small>
              </div>
              <div className="stat-card">
                <span>MEMORY ENGINE</span>
                <strong className="stat-online">Active</strong>
                <small>Local memory system</small>
              </div>
            </div>

            <div className="memory-search">
              <span>⌕</span>
              <input
                placeholder="Search your memories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="memory-grid">
              {memories
                .filter((m) =>
                  getMemoryText(m).toLowerCase().includes(search.toLowerCase())
                )
                .map((m, i) => (
                  <article className="memory-card" key={m.id || i}>
                    <div className="memory-card-top">
                      <span className="memory-icon">✧</span>
                      <span className="memory-number">
                        MEMORY / {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <p>{getMemoryText(m)}</p>
                    <div className="memory-card-bottom">
                      <span>● STORED MEMORY</span>
                      <span>✳</span>
                    </div>
                  </article>
                ))}
            </div>

            {memories.length === 0 && (
              <div className="empty-state">
                <span>◎</span>
                <h3>Your vault is waiting.</h3>
                <p>Start a conversation and Memora will build its memory.</p>
              </div>
            )}
          </section>
        )}

        {page === "universe" && (
          <section className="secondary-page universe-page">
            <div className="page-heading">
              <div>
                <div className="eyebrow">
                  <span /> CONNECTED KNOWLEDGE
                </div>
                <h1>
                  Your Memory <span>Universe.</span>
                </h1>
                <p>A visual home for everything your AI remembers.</p>
              </div>
              <button className="refresh-button" onClick={loadMemories}>
                ↻ Refresh
              </button>
            </div>

            <div className="universe-panel">
              <div className="universe-stars" />
              <div className="universe-orbit orbit-a" />
              <div className="universe-orbit orbit-b" />
              <div className="universe-center">✳</div>
              {memories.slice(0, 18).map((m, i) => {
                const count = Math.min(memories.length, 18);
                const angle = (i / Math.max(1, count)) * Math.PI * 2;
                const radius = 120 + (i % 3) * 48;
                const text = getMemoryText(m);
                return (
                  <div
                    className="universe-node"
                    key={m.id || i}
                    style={{
                      left: `calc(50% + ${Math.cos(angle) * radius}px)`,
                      top: `calc(50% + ${Math.sin(angle) * radius}px)`,
                    }}
                    title={text}
                  >
                    <span className="universe-node-dot" />
                    <span className="universe-node-label">{truncate(text)}</span>
                  </div>
                );
              })}
              <div className="universe-caption">
                <span>✧</span> YOUR PERSONAL KNOWLEDGE NETWORK
              </div>
            </div>

            <div className="universe-info">
              <div>
                <strong>{memories.length}</strong>
                <span>Memories connected</span>
              </div>
              <div>
                <strong>LOCAL</strong>
                <span>Memory storage</span>
              </div>
            </div>
            <p className="universe-note">
              Nodes are labeled from stored memories. Hover a node to read the full
              text. Relationship-based connections can be added as the memory engine
              evolves.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
