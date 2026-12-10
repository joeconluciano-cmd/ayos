/** Human-readable labels and colors for enum values, used across the UI. */
import type { Category, Priority, Role, Status } from "@/generated/prisma/enums";

export const STATUSES = ["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"] as const satisfies Status[];
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const satisfies Priority[];
export const CATEGORIES = ["ACCOUNT", "EMAIL", "NETWORK", "SOFTWARE", "HARDWARE", "PRINTER", "OTHER"] as const satisfies Category[];
export const ROLES = ["EMPLOYEE", "TECH", "ADMIN"] as const satisfies Role[];

export const statusLabel: Record<Status, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  WAITING: "Waiting",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

/** Tailwind classes for status pills. Uses theme tokens so both themes work. */
export const statusStyle: Record<Status, string> = {
  OPEN: "border-info/40 text-info bg-info/10",
  IN_PROGRESS: "border-signal/50 text-signal-ink bg-signal/10",
  WAITING: "border-line-strong text-muted bg-surface-2",
  RESOLVED: "border-ok/40 text-ok bg-ok/10",
  CLOSED: "border-line text-muted bg-transparent",
};

export const priorityLabel: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const priorityStyle: Record<Priority, string> = {
  LOW: "text-muted",
  MEDIUM: "text-fg",
  HIGH: "text-signal-ink",
  URGENT: "text-danger",
};

export const categoryLabel: Record<Category, string> = {
  ACCOUNT: "Account & access",
  EMAIL: "Email",
  NETWORK: "Network & VPN",
  SOFTWARE: "Software",
  HARDWARE: "Hardware",
  PRINTER: "Printer",
  OTHER: "Other",
};

export const roleLabel: Record<Role, string> = {
  EMPLOYEE: "Employee",
  TECH: "IT Tech",
  ADMIN: "Admin",
};

/** Ticket numbers look like AY-1042 in the UI. */
export const ticketRef = (id: number) => `AY-${1000 + id}`;

const TZ = "Asia/Manila";
export const formatDateTime = (d: Date) =>
  new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: TZ }).format(d);
export const formatDate = (d: Date) =>
  new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: TZ }).format(d);

/** "3h ago", "2d ago" */
export function timeAgo(d: Date, now = Date.now()) {
  const mins = Math.max(0, Math.round((now - d.getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

/** 0.5 → "30m", 5 → "5h", 50 → "2.1d" */
export function formatHours(h: number) {
  if (h < 1) return `${Math.round(h * 60)}m`;
  if (h < 24) return `${h.toFixed(h < 10 ? 1 : 0)}h`;
  return `${(h / 24).toFixed(1)}d`;
}
