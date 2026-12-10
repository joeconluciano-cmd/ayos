/** Numbers for the dashboard. Staff only (the page checks the role). */
import "server-only";
import type { Category, Status } from "@/generated/prisma/enums";
import { db } from "./db";
import { CATEGORIES, categoryLabel, statusLabel } from "./labels";
import { ACTIVE_STATUSES } from "./queries";

const DAY = 86_400_000;
const TZ = "Asia/Manila";
/** Calendar day in Manila time, e.g. "2026-12-10", so days match the user's clock. */
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);

function median(values: number[]) {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export async function getDashboardStats() {
  const now = new Date();
  const since30 = new Date(now.getTime() - 30 * DAY);
  const since7 = new Date(now.getTime() - 7 * DAY);
  const since14 = new Date(now.getTime() - 14 * DAY);

  const [active, recent, resolvedRecent, staff, attention] = await Promise.all([
    db.ticket.findMany({
      where: { status: { in: ACTIVE_STATUSES } },
      select: { status: true, priority: true, assigneeId: true },
    }),
    db.ticket.findMany({ where: { createdAt: { gte: since30 } }, select: { createdAt: true, category: true } }),
    db.ticket.findMany({
      where: { resolvedAt: { gte: since30 } },
      select: { createdAt: true, resolvedAt: true },
    }),
    db.user.findMany({
      where: { active: true, role: { in: ["TECH", "ADMIN"] } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    // Needs attention: urgent/high tickets nobody has picked up.
    db.ticket.findMany({
      where: { status: "OPEN", assigneeId: null },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
      take: 5,
      select: { id: true, title: true, priority: true, createdAt: true },
    }),
  ]);

  // --- KPI tiles ---
  const resolved7 = resolvedRecent.filter((t) => t.resolvedAt! >= since7).length;
  const resolvedPrev7 = resolvedRecent.filter((t) => t.resolvedAt! >= since14 && t.resolvedAt! < since7).length;
  const medianHours = median(
    resolvedRecent.map((t) => (t.resolvedAt!.getTime() - t.createdAt.getTime()) / 3_600_000),
  );
  const kpis = {
    active: active.length,
    unassigned: active.filter((t) => !t.assigneeId).length,
    urgent: active.filter((t) => t.priority === "URGENT" || t.priority === "HIGH").length,
    resolved7,
    resolvedDelta: resolved7 - resolvedPrev7,
    medianHours,
  };

  // --- Opened vs resolved per day, last 30 days ---
  const days: { day: string; label: string; opened: number; resolved: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * DAY);
    days.push({
      day: dayKey(d),
      label: new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: TZ }).format(d),
      opened: 0,
      resolved: 0,
    });
  }
  const byDay = new Map(days.map((d) => [d.day, d]));
  for (const t of recent) {
    const d = byDay.get(dayKey(t.createdAt));
    if (d) d.opened++;
  }
  for (const t of resolvedRecent) {
    const d = byDay.get(dayKey(t.resolvedAt!));
    if (d) d.resolved++;
  }

  // --- Active tickets by status ---
  const statusCounts = (ACTIVE_STATUSES as Status[]).map((s) => ({
    name: statusLabel[s],
    value: active.filter((t) => t.status === s).length,
  }));

  // --- New tickets by category, last 30 days (largest first) ---
  const categoryCounts = (CATEGORIES as readonly Category[])
    .map((c) => ({ name: categoryLabel[c], value: recent.filter((t) => t.category === c).length }))
    .sort((a, b) => b.value - a.value);

  // --- Workload: active tickets per tech ---
  const workload = staff
    .map((s) => ({ name: s.name, value: active.filter((t) => t.assigneeId === s.id).length }))
    .sort((a, b) => b.value - a.value);

  return { kpis, days, statusCounts, categoryCounts, workload, attention };
}
