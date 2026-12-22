import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BrainCircuit,
  Database,
  LogOut,
  MessageSquare,
  MessageSquarePlus,
  Orbit,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { groupConversationsByDate } from "../utils/helpers";

const NAV_ITEMS = [
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "memory", label: "Memory Vault", icon: Database, showCount: true },
  { id: "universe", label: "Universe", icon: Orbit },
  { id: "settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  user,
  page,
  onNavigate,
  conversations,
  conversationId,
  onSelectConversation,
  onNewConversation,
  memoryCount,
  connected,
  health,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onRequestLogout,
}) {
  const [threadSearch, setThreadSearch] = useState("");
  const initial = (user?.username || "U").slice(0, 1).toUpperCase();

  const filteredConversations = useMemo(() => {
    const query = threadSearch.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((c) => (c.title || "").toLowerCase().includes(query));
  }, [conversations, threadSearch]);

  const grouped = useMemo(
    () => groupConversationsByDate(filteredConversations),
    [filteredConversations]
  );

  const handleSelectNav = (id) => {
    onNavigate(id);
    onCloseMobile();
  };

  const handleNewChat = () => {
    onNewConversation();
    onCloseMobile();
  };

  const handleThreadClick = (id) => {
    onSelectConversation(id);
    onCloseMobile();
  };

  const sidebarContent = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div className={`sidebar-inner ${isCollapsed ? "is-collapsed" : ""}`}>
        <div className="sidebar-header">
          <button
            type="button"
            className="sidebar-brand-btn"
            onClick={() => handleSelectNav("chat")}
            title="Memora AI"
          >
            <Logo collapsed={isCollapsed} size={32} />
          </button>

          {isMobile ? (
            <button
              type="button"
              className="icon-btn"
              onClick={onCloseMobile}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          ) : (
            <button
              type="button"
              className="icon-btn sidebar-collapse-btn"
              onClick={onToggleCollapse}
              title={isCollapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
          )}
        </div>

        <button
          type="button"
          className={`new-chat-btn ${isCollapsed ? "icon-only" : ""}`}
          onClick={handleNewChat}
          title={isCollapsed ? "New chat (Ctrl+Shift+O)" : "Start a new conversation"}
        >
          <MessageSquarePlus size={16} />
          {!isCollapsed && <span>New chat</span>}
          {!isCollapsed && <kbd className="kbd-hint">⌃⇧O</kbd>}
        </button>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {!isCollapsed && <span className="sidebar-section-label">Workspace</span>}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-nav-item ${active ? "active" : ""}`}
                onClick={() => handleSelectNav(item.id)}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon size={17} className="nav-item-icon" />
                {!isCollapsed && <span className="nav-item-label">{item.label}</span>}
                {!isCollapsed && item.showCount && memoryCount > 0 && (
                  <span className="nav-count-badge">{memoryCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        {!isCollapsed && (
          <div className="sidebar-threads-section">
            <div className="sidebar-threads-header">
              <span className="sidebar-section-label">Conversations</span>
              <span className="threads-total">{conversations.length}</span>
            </div>

            {conversations.length > 0 && (
              <div className="sidebar-search">
                <Search size={13} className="sidebar-search-icon" />
                <input
                  type="text"
                  value={threadSearch}
                  onChange={(e) => setThreadSearch(e.target.value)}
                  placeholder="Search chats…"
                  aria-label="Search conversations"
                />
                {threadSearch && (
                  <button
                    type="button"
                    className="sidebar-search-clear"
                    onClick={() => setThreadSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            <div className="sidebar-thread-list">
              {grouped.length === 0 ? (
                <div className="sidebar-empty-threads">
                  {threadSearch ? "No matching conversations" : "No conversations yet"}
                </div>
              ) : (
                grouped.map((group) => (
                  <div className="thread-group" key={group.label}>
                    <div className="thread-group-label">{group.label}</div>
                    {group.items.map((thread) => {
                      const active = thread.id === conversationId && page === "chat";
                      return (
                        <button
                          key={thread.id}
                          type="button"
                          className={`thread-item ${active ? "active" : ""}`}
                          onClick={() => handleThreadClick(thread.id)}
                          title={thread.title}
                        >
                          <MessageSquare size={13} className="thread-icon" />
                          <span className="thread-title">{thread.title}</span>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="sidebar-footer">
          {!isCollapsed ? (
            <div className={`system-status-card ${connected ? "online" : "offline"}`}>
              <span className={`status-indicator ${connected ? "online" : "offline"}`} />
              <div className="system-status-text">
                <strong>{connected ? "Connected" : "Offline"}</strong>
                <span>
                  {connected && health?.ai_provider
                    ? `${health.ai_provider} · memory active`
                    : connected
                      ? "Backend online"
                      : "Server unreachable"}
                </span>
              </div>
              <BrainCircuit size={14} className="status-icon" />
            </div>
          ) : (
            <div
              className="system-status-dot-only"
              title={connected ? "Backend connected" : "Backend offline"}
            >
              <span className={`status-indicator ${connected ? "online" : "offline"}`} />
            </div>
          )}

          <div className={`sidebar-profile ${isCollapsed ? "is-collapsed" : ""}`}>
            <div className="user-avatar" title={user?.username}>
              {initial}
            </div>
            {!isCollapsed && (
              <div className="user-meta">
                <strong>{user?.username}</strong>
                <span>Personal workspace</span>
              </div>
            )}
            <button
              type="button"
              className="icon-btn logout-btn"
              onClick={onRequestLogout}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside className={`sidebar ${collapsed ? "is-collapsed" : ""}`}>
        {sidebarContent(false)}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="sidebar-mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onCloseMobile}
            />
            <motion.aside
              className="sidebar-mobile-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {sidebarContent(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
