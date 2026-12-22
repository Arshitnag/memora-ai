export function getMemoryText(item) {
  if (typeof item === "string") return item;
  return (
    item?.memory ||
    item?.text ||
    item?.content ||
    item?.data?.memory ||
    ""
  ).trim();
}

export function getMemoryDate(item) {
  if (!item || typeof item === "string") return null;
  const candidate =
    item.created_at ||
    item.updated_at ||
    item.timestamp ||
    item?.metadata?.created_at ||
    null;
  if (!candidate) return null;
  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? null : date;
}

const TOPIC_RULES = [
  {
    id: "preferences",
    label: "Preferences",
    keywords: [
      "prefer", "favorite", "favourite", "like", "likes", "love", "loves",
      "hate", "dislike", "enjoy", "enjoys", "want", "theme", "style", "dark", "light",
    ],
  },
  {
    id: "work",
    label: "Work & Tech",
    keywords: [
      "work", "job", "company", "intern", "internship", "project", "build", "built",
      "building", "code", "coding", "python", "react", "javascript", "typescript",
      "fastapi", "api", "backend", "frontend", "ai", "ml", "model", "database",
      "engineer", "developer", "startup", "software", "career", "portfolio", "git",
      "memora", "college", "university", "student", "degree", "study", "studying",
    ],
  },
  {
    id: "interests",
    label: "Interests",
    keywords: [
      "cricket", "football", "sport", "sports", "game", "gaming", "music",
      "movie", "movies", "film", "book", "books", "read", "reading", "travel",
      "food", "cook", "cooking", "fitness", "gym", "run", "running", "hobby",
      "hobbies", "chess", "anime", "art", "photo", "photography",
    ],
  },
  {
    id: "personal",
    label: "Personal",
    keywords: [
      "name is", "named", "lives in", "live in", "from ", "born", "birthday",
      "age", "years old", "family", "friend", "friends", "brother", "sister",
      "mother", "father", "city", "country", "home", "language", "speaks",
    ],
  },
  {
    id: "goals",
    label: "Goals",
    keywords: [
      "goal", "goals", "plan", "planning", "learn", "learning", "improve",
      "prepare", "preparing", "interview", "target", "dream", "future", "aspire",
    ],
  },
];

export function classifyMemory(text) {
  const lower = ` ${(text || "").toLowerCase()} `;
  for (const rule of TOPIC_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return { id: rule.id, label: rule.label };
    }
  }
  return { id: "general", label: "General" };
}

export function groupConversationsByDate(conversations) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  const groups = {
    Today: [],
    Yesterday: [],
    Previous: [],
  };

  for (const conv of conversations) {
    const raw = conv.created_at;
    const date = raw ? new Date(raw) : null;
    if (!date || Number.isNaN(date.getTime())) {
      groups.Previous.push(conv);
      continue;
    }
    if (date >= startOfToday) {
      groups.Today.push(conv);
    } else if (date >= startOfYesterday) {
      groups.Yesterday.push(conv);
    } else {
      groups.Previous.push(conv);
    }
  }

  return Object.entries(groups)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, items }));
}

export function formatTime(dateValue) {
  if (!dateValue) return "";
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function formatDate(dateValue) {
  if (!dateValue) return "";
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function truncate(text, max = 32) {
  const value = (text || "").trim();
  if (value.length <= max) return value;
  return `${value.slice(0, max).trim()}…`;
}

export function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  return ok;
}
