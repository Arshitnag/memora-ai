import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Brain,
  Check,
  Compass,
  Copy,
  Eraser,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Square,
} from "lucide-react";
import { LogoMark } from "./Logo";
import { MarkdownMessage } from "./MarkdownMessage";
import { copyToClipboard, formatTime, getGreeting } from "../utils/helpers";

const SUGGESTED_PROMPTS = [
  {
    icon: Brain,
    title: "Recall my context",
    prompt: "What do you remember about me?",
  },
  {
    icon: Compass,
    title: "Explore my interests",
    prompt: "Summarize my interests and preferences based on what you know.",
  },
  {
    icon: Lightbulb,
    title: "Brainstorm ideas",
    prompt: "Suggest three thoughtful ideas tailored to my goals.",
  },
  {
    icon: Sparkles,
    title: "Teach me something new",
    prompt: "Explain an interesting concept connected to things I care about.",
  },
];

export function ChatView({
  user,
  messages,
  loading,
  message,
  onMessageChange,
  onSend,
  onStop,
  onRegenerate,
  onClearChat,
  preferences,
  memoryCount,
  health,
  onNotify,
}) {
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const scrollContainerRef = useRef(null);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [message]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    if (distanceFromBottom < 220 || loading) {
      bottomRef.current?.scrollIntoView({ behavior: loading ? "auto" : "smooth" });
    }
  }, [messages, loading]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollDown(distance > 180);
  };

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      if (preferences.enterToSend && !e.shiftKey) {
        e.preventDefault();
        if (message.trim() && !loading) onSend();
      } else if (!preferences.enterToSend && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (message.trim() && !loading) onSend();
      }
    }
  };

  const handleCopy = async (content, idx) => {
    try {
      await copyToClipboard(content);
      setCopiedIndex(idx);
      onNotify("Response copied to clipboard", "success");
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      onNotify("Unable to copy text", "error");
    }
  };

  const initial = (user?.username || "U").slice(0, 1).toUpperCase();
  const displayName = user?.username
    ? user.username.charAt(0).toUpperCase() + user.username.slice(1)
    : "there";

  const hasUserMessage = messages.some((m) => m.role === "user");
  const lastAssistantIdx = (() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === "assistant") return i;
    }
    return -1;
  })();

  return (
    <div className={`chat-view ${preferences.compactMode ? "is-compact" : ""}`}>
      <div
        className="chat-scroll-area"
        ref={scrollContainerRef}
        onScroll={handleScroll}
      >
        <div className="chat-container">
          {messages.length === 0 ? (
            <motion.div
              className="welcome-screen"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="welcome-emblem">
                <div className="emblem-halo" aria-hidden="true" />
                <LogoMark size={56} />
              </div>

              <div className="welcome-pill">
                <Sparkles size={12} />
                <span>
                  {memoryCount > 0
                    ? `${memoryCount} ${memoryCount === 1 ? "memory" : "memories"} ready for recall`
                    : "Long-term memory active"}
                </span>
              </div>

              <h1 className="welcome-title">
                {getGreeting()}, <span>{displayName}</span>
              </h1>
              <p className="welcome-subtitle">
                Ask anything. Memora retrieves relevant memories from your past
                conversations to tailor every response to you.
              </p>

              {preferences.showSuggestions && (
                <div className="prompt-grid">
                  {SUGGESTED_PROMPTS.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <motion.button
                        key={item.title}
                        type="button"
                        className="prompt-card"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.08 + idx * 0.05, duration: 0.28 }}
                        onClick={() => onSend(item.prompt)}
                      >
                        <div className="prompt-card-icon">
                          <Icon size={16} />
                        </div>
                        <div className="prompt-card-body">
                          <strong>{item.title}</strong>
                          <span>{item.prompt}</span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : (
            <div className="messages-list" role="log" aria-live="polite">
              {messages.map((m, idx) => {
                const isAssistant = m.role === "assistant";
                const isStreamingThis = loading && isAssistant && idx === messages.length - 1;
                const isLastAssistant = isAssistant && idx === lastAssistantIdx;
                const timeStr = preferences.showTimestamps && m.created_at
                  ? formatTime(m.created_at)
                  : "";

                return (
                  <motion.article
                    key={m.id || `${m.role}-${idx}`}
                    className={`message-item ${isAssistant ? "is-assistant" : "is-user"}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className={`message-avatar ${isAssistant ? "ai" : "user"}`}>
                      {isAssistant ? <LogoMark size={28} /> : <span>{initial}</span>}
                    </div>

                    <div className="message-content-col">
                      <div className="message-meta">
                        <span className="message-sender">
                          {isAssistant ? "Memora AI" : displayName}
                        </span>
                        {isStreamingThis && !m.content && (
                          <span className="thinking-label">Thinking…</span>
                        )}
                        {timeStr && <span className="message-time">{timeStr}</span>}
                      </div>

                      <div className={`message-bubble ${isAssistant ? "ai" : "user"} ${m.isError ? "is-error" : ""}`}>
                        {m.content ? (
                          isAssistant ? (
                            <div className="streaming-wrap">
                              <MarkdownMessage content={m.content} />
                              {isStreamingThis && <span className="stream-cursor" aria-hidden="true" />}
                            </div>
                          ) : (
                            <p className="user-message-text">{m.content}</p>
                          )
                        ) : (
                          <div className="typing-indicator" aria-label="Generating response">
                            <span />
                            <span />
                            <span />
                          </div>
                        )}
                      </div>

                      {isAssistant && m.content && !isStreamingThis && (
                        <div className="message-actions">
                          <button
                            type="button"
                            className="msg-action-btn"
                            onClick={() => handleCopy(m.content, idx)}
                            title="Copy response"
                          >
                            {copiedIndex === idx ? <Check size={13} /> : <Copy size={13} />}
                            <span>{copiedIndex === idx ? "Copied" : "Copy"}</span>
                          </button>

                          {isLastAssistant && hasUserMessage && (
                            <button
                              type="button"
                              className="msg-action-btn"
                              onClick={onRegenerate}
                              disabled={loading}
                              title="Regenerate response"
                            >
                              <RotateCcw size={13} />
                              <span>Regenerate</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.article>
                );
              })}
              <div ref={bottomRef} className="messages-bottom-anchor" />
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showScrollDown && (
          <motion.button
            type="button"
            className="scroll-bottom-btn"
            onClick={scrollToBottom}
            aria-label="Scroll to latest message"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
          >
            <ArrowDown size={15} />
          </motion.button>
        )}
      </AnimatePresence>

      <div className="composer-dock">
        <div className="composer-wrapper">
          <form
            className={`composer-box ${loading ? "is-streaming" : ""}`}
            onSubmit={(e) => {
              e.preventDefault();
              if (!loading && message.trim()) onSend();
            }}
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={message}
              onChange={(e) => onMessageChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Memora AI…"
              aria-label="Message input"
              disabled={false}
            />

            <div className="composer-actions">
              {messages.length > 0 && !loading && (
                <button
                  type="button"
                  className="icon-btn composer-clear-btn"
                  onClick={onClearChat}
                  title="Clear current view & start fresh"
                  aria-label="Clear conversation"
                >
                  <Eraser size={16} />
                </button>
              )}

              {loading ? (
                <button
                  type="button"
                  className="composer-send-btn is-stop"
                  onClick={onStop}
                  title="Stop generating"
                  aria-label="Stop generating"
                >
                  <Square size={13} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="submit"
                  className="composer-send-btn"
                  disabled={!message.trim()}
                  title="Send message"
                  aria-label="Send message"
                >
                  <ArrowUp size={17} strokeWidth={2.4} />
                </button>
              )}
            </div>
          </form>

          <div className="composer-footer-bar">
            <span>
              {preferences.enterToSend ? (
                <>
                  <kbd>Enter</kbd> to send · <kbd>Shift</kbd> + <kbd>Enter</kbd> new line
                </>
              ) : (
                <>
                  <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to send · <kbd>Enter</kbd> new line
                </>
              )}
            </span>
            <span className="composer-model-hint">
              {health?.model ? health.model.split("/").pop() : "Personalized memory"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

