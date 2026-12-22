import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Brain,
  Calendar,
  Check,
  Copy,
  Database,
  Info,
  Layers,
  LayoutGrid,
  List,
  MessageSquare,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import {
  classifyMemory,
  copyToClipboard,
  formatDate,
  getMemoryDate,
  getMemoryText,
} from "../utils/helpers";

export function MemoryDashboard({
  memories,
  conversations,
  loading,
  error,
  health,
  connected,
  onRefresh,
  onStartChat,
  onNotify,
}) {
  const [search, setSearch] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("all");
  const [viewMode, setViewMode] = useState("grid");
  const [activeMemory, setActiveMemory] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (!activeMemory) return;
    const onKey = (e) => {
      if (e.key === "Escape") setActiveMemory(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeMemory]);

  const enriched = useMemo(() => {
    return memories
      .map((item, idx) => {
        const text = getMemoryText(item);
        const date = getMemoryDate(item);
        const topic = classifyMemory(text);
        return {
          key: item?.id || `mem-${idx}`,
          id: item?.id || null,
          index: idx + 1,
          text,
          date,
          topic,
          raw: item,
        };
      })
      .filter((m) => Boolean(m.text));
  }, [memories]);

  const hasDates = useMemo(() => enriched.some((m) => m.date !== null), [enriched]);

  const topics = useMemo(() => {
    const counts = new Map();
    for (const m of enriched) {
      const prev = counts.get(m.topic.id) || { ...m.topic, count: 0 };
      prev.count += 1;
      counts.set(m.topic.id, prev);
    }
    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((m) => {
      const matchesTopic = selectedTopic === "all" || m.topic.id === selectedTopic;
      const matchesQuery =
        !q ||
        m.text.toLowerCase().includes(q) ||
        m.topic.label.toLowerCase().includes(q);
      return matchesTopic && matchesQuery;
    });
  }, [enriched, search, selectedTopic]);

  const handleCopyMemory = async (text) => {
    try {
      await copyToClipboard(text);
      setCopiedId(true);
      onNotify("Memory copied to clipboard", "success");
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      onNotify("Unable to copy memory", "error");
    }
  };

  return (
    <motion.div
      className="page-container"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Database size={13} />
            <span>Memory Vault</span>
          </div>
          <h1>Your stored memories</h1>
          <p>
            Long-term facts and preferences Memora retrieves to personalize your
            conversations.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? "spin" : ""} />
          <span>{loading ? "Syncing…" : "Refresh"}</span>
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-tile">
          <div className="stat-tile-head">
            <span>Total memories</span>
            <Brain size={15} className="stat-icon accent" />
          </div>
          <strong>{loading && memories.length === 0 ? "—" : enriched.length}</strong>
          <small>Loaded from your vector store</small>
        </div>

        <div className="stat-tile">
          <div className="stat-tile-head">
            <span>Detected topics</span>
            <Layers size={15} className="stat-icon indigo" />
          </div>
          <strong>{loading && memories.length === 0 ? "—" : topics.length}</strong>
          <small>Grouped from memory content</small>
        </div>

        <div className="stat-tile">
          <div className="stat-tile-head">
            <span>Conversations</span>
            <MessageSquare size={15} className="stat-icon" />
          </div>
          <strong>{conversations.length}</strong>
          <small>Saved chat threads</small>
        </div>

        <div className="stat-tile">
          <div className="stat-tile-head">
            <span>Memory engine</span>
            <Sparkles size={15} className="stat-icon success" />
          </div>
          <strong className={`stat-status ${connected ? "online" : "offline"}`}>
            {connected ? "Active" : "Offline"}
          </strong>
          <small>
            {health?.memory ? `Status: ${health.memory}` : "Checking backend status"}
          </small>
        </div>
      </div>

      {error && (
        <div className="inline-alert error" role="alert">
          <Info size={16} />
          <span>{error}</span>
          <button type="button" className="text-link-btn" onClick={onRefresh}>
            Retry
          </button>
        </div>
      )}

      <div className="memory-toolbar">
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search memories by keyword or topic…"
            aria-label="Search memories"
          />
          {search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear memory search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="view-toggle" role="group" aria-label="Layout toggle">
          <button
            type="button"
            className={viewMode === "grid" ? "active" : ""}
            onClick={() => setViewMode("grid")}
            title="Grid view"
            aria-label="Grid view"
          >
            <LayoutGrid size={15} />
          </button>
          <button
            type="button"
            className={viewMode === "list" ? "active" : ""}
            onClick={() => setViewMode("list")}
            title="List view"
            aria-label="List view"
          >
            <List size={15} />
          </button>
        </div>
      </div>

      {topics.length > 0 && (
        <div className="topic-pills" role="tablist" aria-label="Filter by topic">
          <button
            type="button"
            className={`topic-pill ${selectedTopic === "all" ? "active" : ""}`}
            onClick={() => setSelectedTopic("all")}
          >
            <span>All</span>
            <span className="pill-count">{enriched.length}</span>
          </button>
          {topics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              className={`topic-pill ${selectedTopic === topic.id ? "active" : ""}`}
              onClick={() => setSelectedTopic(topic.id)}
            >
              <span>{topic.label}</span>
              <span className="pill-count">{topic.count}</span>
            </button>
          ))}
        </div>
      )}

      {!hasDates && enriched.length > 0 && (
        <div className="subtle-meta-note">
          <Info size={13} />
          <span>
            Topic tags are inferred on the client from memory text. Creation timestamps
            and edit/delete actions aren&apos;t exposed by the current backend API.
          </span>
        </div>
      )}

      {loading && enriched.length === 0 ? (
        <div className={`memory-collection ${viewMode}`}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div className="memory-card skeleton-card" key={i}>
              <div className="skeleton skeleton-line short" />
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line medium" />
              <div className="skeleton skeleton-line tiny" />
            </div>
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className={`memory-collection ${viewMode}`}>
          {filtered.map((item) => (
            <motion.article
              key={item.key}
              className="memory-card"
              whileHover={{ y: -2 }}
              transition={{ duration: 0.16 }}
              onClick={() => {
                setActiveMemory(item);
                setCopiedId(false);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveMemory(item);
                  setCopiedId(false);
                }
              }}
            >
              <div className="memory-card-header">
                <span className={`topic-badge topic-${item.topic.id}`}>
                  <Tag size={11} />
                  {item.topic.label}
                </span>
                <span className="memory-index">
                  #{String(item.index).padStart(2, "0")}
                </span>
              </div>

              <p className="memory-card-body">{item.text}</p>

              <div className="memory-card-footer">
                <span className="memory-date">
                  <Calendar size={12} />
                  {item.date ? formatDate(item.date) : "Stored memory"}
                </span>
                <span className="memory-inspect-hint">Inspect →</span>
              </div>
            </motion.article>
          ))}
        </div>
      ) : (
        <div className="empty-panel">
          <div className="empty-icon-wrap">
            <Brain size={28} />
          </div>
          <h3>
            {enriched.length === 0
              ? "No memories stored yet"
              : "No memories match your filter"}
          </h3>
          <p>
            {enriched.length === 0
              ? "Start chatting with Memora AI and it will automatically extract and remember key details about you."
              : "Try a different keyword or clear the active topic filter."}
          </p>
          {enriched.length === 0 ? (
            <button type="button" className="btn btn-primary" onClick={onStartChat}>
              <MessageSquare size={15} />
              <span>Start a conversation</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSearch("");
                setSelectedTopic("all");
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      )}

      <AnimatePresence>
        {activeMemory && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setActiveMemory(null)}
          >
            <motion.div
              className="modal-card memory-detail-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="memory-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="memory-modal-head">
                <div className="memory-modal-title-group">
                  <span className={`topic-badge topic-${activeMemory.topic.id}`}>
                    <Tag size={11} />
                    {activeMemory.topic.label}
                  </span>
                  <h3 id="memory-modal-title">
                    Memory #{String(activeMemory.index).padStart(2, "0")}
                  </h3>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setActiveMemory(null)}
                  aria-label="Close memory details"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="memory-modal-content">{activeMemory.text}</div>

              <div className="memory-modal-meta">
                <div>
                  <span>Memory ID</span>
                  <code className="meta-code">
                    {activeMemory.id || "Not supplied by API"}
                  </code>
                </div>
                <div>
                  <span>Created</span>
                  <strong>
                    {activeMemory.date
                      ? formatDate(activeMemory.date)
                      : "Not provided by API"}
                  </strong>
                </div>
                <div>
                  <span>Edit / Delete</span>
                  <strong>Read-only (not yet supported by backend)</strong>
                </div>
              </div>

              <div className="memory-modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleCopyMemory(activeMemory.text)}
                >
                  {copiedId ? <Check size={15} /> : <Copy size={15} />}
                  <span>{copiedId ? "Copied" : "Copy text"}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setActiveMemory(null)}
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
