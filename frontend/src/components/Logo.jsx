import { useId } from "react";

export function LogoMark({ size = 34, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const gradId = `memora-logo-grad-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`memora-logo-mark ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="6"
          y1="4"
          x2="58"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradId})`} />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14.5"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      {/* Cortex-inspired geometric M */}
      <path
        d="M17 42V27.5C17 22.8 20.6 19 25 19C28.4 19 31.1 21.1 32 24.3C32.9 21.1 35.6 19 39 19C43.4 19 47 22.8 47 27.5V42"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Neural memory pathways */}
      <path
        d="M23.5 32.5L32 39.5L40.5 32.5M32 24.5V39.5"
        stroke="#FFFFFF"
        strokeOpacity="0.82"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Synaptic nodes */}
      <circle cx="17" cy="42" r="3.2" fill="#FFFFFF" />
      <circle cx="47" cy="42" r="3.2" fill="#FFFFFF" />
      <circle cx="23.5" cy="32.5" r="2.6" fill="#E0E7FF" />
      <circle cx="40.5" cy="32.5" r="2.6" fill="#E0E7FF" />
      <circle cx="32" cy="40" r="3.4" fill="#FFFFFF" />
      <circle cx="32" cy="24" r="2.6" fill="#FFFFFF" />
    </svg>
  );
}

export function Logo({ collapsed = false, size = 32 }) {
  return (
    <div className={`memora-brand ${collapsed ? "is-collapsed" : ""}`}>
      <LogoMark size={size} />
      {!collapsed && (
        <div className="memora-brand-text">
          <span className="memora-wordmark">
            Memora<span>AI</span>
          </span>
          <span className="memora-tagline">Long-term memory</span>
        </div>
      )}
    </div>
  );
}
