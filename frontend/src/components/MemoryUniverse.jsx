import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Brain, Orbit, RefreshCw, Tag, X } from "lucide-react";
import { LogoMark } from "./Logo";
import { classifyMemory, getMemoryText, truncate } from "../utils/helpers";

export function MemoryUniverse({ memories, loading, onRefresh }) {
  const [selectedKey, setSelectedKey] = useState(null);

  const nodes = useMemo(() => {
    const items = memories
      .map((m, i) => ({
        key: m?.id || `node-${i}`,
        index: i + 1,
        text: getMemoryText(m),
        topic: classifyMemory(getMemoryText(m)),
      }))
      .filter((n) => Boolean(n.text))
      .slice(0, 20);

    const count = items.length;
    return items.map((item, i) => {
      const ring = i % 2;
      const angle = (i / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
      const radiusPct = ring === 0 ? 29 : 41;
      const x = 50 + Math.cos(angle) * radiusPct;
      const y = 50 + Math.sin(angle) * (radiusPct * 0.92);
      return { ...item, x, y, ring };
    });
  }, [memories]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.key === selectedKey) || null,
    [nodes, selectedKey]
  );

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
            <Orbit size={13} />
            <span>Memory Universe</span>
          </div>
          <h1>Connected knowledge map</h1>
          <p>
            A spatial overview of your stored memories. Click any node to inspect its
            contents.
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

      <div className="universe-stage">
        <div className="universe-grid-overlay" aria-hidden="true" />
        <div className="universe-ring ring-inner" aria-hidden="true" />
        <div className="universe-ring ring-outer" aria-hidden="true" />

        {/* Connection lines SVG */}
        <svg className="universe-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
          {nodes.map((node) => {
            const isActive = selectedKey === node.key;
            return (
              <line
                key={`line-${node.key}`}
                x1="50"
                y1="50"
                x2={node.x}
                y2={node.y}
                vectorEffect="non-scaling-stroke"
                className={isActive ? "universe-line active" : "universe-line"}
              />
            );
          })}
        </svg>

        <div className="universe-core" title="Memora Core">
          <LogoMark size={44} />
        </div>

        {nodes.map((node, i) => {
          const isActive = selectedKey === node.key;
          return (
            <motion.button
              key={node.key}
              type="button"
              className={`universe-node-btn topic-${node.topic.id} ${isActive ? "active" : ""}`}
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              onClick={() => setSelectedKey(isActive ? null : node.key)}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.025, duration: 0.25 }}
              title={node.text}
            >
              <span className="node-dot" />
              <span className="node-label">{truncate(node.text, 22)}</span>
            </motion.button>
          );
        })}

        {nodes.length === 0 && !loading && (
          <div className="universe-empty-hint">
            <Brain size={20} />
            <span>No memories mapped yet. Start a conversation to grow your universe.</span>
          </div>
        )}

        {selectedNode && (
          <motion.div
            className="universe-inspector"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="inspector-head">
              <span className={`topic-badge topic-${selectedNode.topic.id}`}>
                <Tag size={11} />
                {selectedNode.topic.label}
              </span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedKey(null)}
                aria-label="Close node preview"
              >
                <X size={14} />
              </button>
            </div>
            <p>{selectedNode.text}</p>
            <small>Memory #{String(selectedNode.index).padStart(2, "0")}</small>
          </motion.div>
        )}
      </div>

      <div className="universe-meta-strip">
        <div>
          <strong>{memories.length}</strong>
          <span>Total memories stored</span>
        </div>
        <div>
          <strong>{nodes.length}</strong>
          <span>Nodes displayed (up to 20)</span>
        </div>
        <div>
          <strong>Semantic</strong>
          <span>Vector memory retrieval</span>
        </div>
      </div>
    </motion.div>
  );
}
