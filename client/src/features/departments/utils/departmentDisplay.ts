import type { Department } from "../types/departments.types";

/** "Software Engineering Lads" → "SE"; ignores symbols like "&&". */
export const departmentInitials = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase() || "?";

const TONES = [
  "bg-sky-100 text-sky-700 ring-sky-200",
  "bg-violet-100 text-violet-700 ring-violet-200",
  "bg-emerald-100 text-emerald-700 ring-emerald-200",
  "bg-amber-100 text-amber-800 ring-amber-200",
  "bg-rose-100 text-rose-700 ring-rose-200",
  "bg-indigo-100 text-indigo-700 ring-indigo-200",
  "bg-teal-100 text-teal-700 ring-teal-200",
];

/** A stable colour per department, so its tile looks the same everywhere. */
export const departmentTone = (id: string) => {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
};

const PROFILE_PARTS: Array<{ key: string; label: string; filled: (d: Department) => boolean }> = [
  { key: "description", label: "Description", filled: (d) => !!d.description?.trim() },
  { key: "purpose", label: "Purpose", filled: (d) => !!d.role_purpose?.trim() },
  { key: "responsibilities", label: "Responsibilities", filled: (d) => (d.core_responsibilities ?? []).some((i) => i.trim()) },
  { key: "outputs", label: "Key outputs", filled: (d) => (d.key_outputs ?? []).some((i) => i.trim()) },
  { key: "kpis", label: "KPIs", filled: (d) => (d.kpis ?? []).some((i) => i.trim()) },
  { key: "authority", label: "Decision authority", filled: (d) => !!d.decision_authority?.trim() },
  { key: "continuity", label: "Backup & continuity", filled: (d) => !!d.backup_continuity?.trim() },
  { key: "manager", label: "Manager", filled: (d) => !!d.manager },
];

/** How much of the department profile is filled in, and what is missing. */
export const departmentProfile = (department: Department) => {
  const missing = PROFILE_PARTS.filter((part) => !part.filled(department)).map((part) => part.label);
  const done = PROFILE_PARTS.length - missing.length;
  return { done, total: PROFILE_PARTS.length, percent: Math.round((done / PROFILE_PARTS.length) * 100), missing };
};

export const plural = (count: number, word: string, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;
