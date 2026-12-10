import { AlertTriangle, ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, PriorityTag } from "@/components/badges";
import { BarList, TrendChart } from "@/components/charts";
import { requireRole } from "@/lib/auth";
import { formatHours, ticketRef, timeAgo } from "@/lib/labels";
import { getDashboardStats } from "@/lib/stats";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireRole("TECH", "ADMIN");
  const { kpis, days, statusCounts, categoryCounts, workload, attention } = await getDashboardStats();

  const DeltaIcon = kpis.resolvedDelta > 0 ? ArrowUpRight : kpis.resolvedDelta < 0 ? ArrowDownRight : Minus;

  return (
    <>
      <PageHeader title={`Hi, ${user.name.split(" ")[0]}`} subtitle="Here's how the helpdesk is doing." />

      {/* KPI tiles: single headline numbers, not charts */}
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Active tickets" value={kpis.active} href="/tickets" />
        <Kpi label="Unassigned" value={kpis.unassigned} href="/tickets?assignee=unassigned" tone={kpis.unassigned > 0 ? "warn" : undefined} />
        <Kpi label="Resolved, last 7 days" value={kpis.resolved7}>
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <DeltaIcon className="size-3.5" aria-hidden />
            {kpis.resolvedDelta === 0 ? "same as" : `${Math.abs(kpis.resolvedDelta)} ${kpis.resolvedDelta > 0 ? "more" : "fewer"} than`} prior week
          </span>
        </Kpi>
        <Kpi label="Median time to resolve" value={kpis.medianHours === null ? "–" : formatHours(kpis.medianHours)}>
          <span className="text-xs text-muted">last 30 days</span>
        </Kpi>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Tickets opened and resolved per day" note="Last 30 days, Manila time" className="lg:col-span-2">
          <TrendChart data={days} />
        </Panel>

        <Panel title="Needs attention" note="Open and unassigned, highest priority first">
          {attention.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">Everything is picked up. Ayos!</p>
          ) : (
            <ul className="divide-y divide-line">
              {attention.map((t) => (
                <li key={t.id}>
                  <Link href={`/tickets/${t.id}`} className="group block py-3">
                    <span className="block truncate text-sm group-hover:text-signal-ink">{t.title}</span>
                    <span className="mt-1 flex items-center gap-3 text-xs text-muted">
                      <span className="font-mono">{ticketRef(t.id)}</span>
                      <PriorityTag priority={t.priority} />
                      <span>{timeAgo(t.createdAt)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {kpis.urgent > 0 && (
            <p className="mt-3 flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs">
              <AlertTriangle className="size-3.5 text-danger" aria-hidden />
              {kpis.urgent} high or urgent {kpis.urgent === 1 ? "ticket is" : "tickets are"} still active
            </p>
          )}
        </Panel>

        <Panel title="Active tickets by status">
          <BarList data={statusCounts} label="Status" unit="Tickets" />
        </Panel>
        <Panel title="New tickets by category" note="Last 30 days">
          <BarList data={categoryCounts} label="Category" unit="Tickets" />
        </Panel>
        <Panel title="Active tickets per tech">
          <BarList data={workload} label="Tech" unit="Active tickets" />
        </Panel>
      </div>
    </>
  );
}

function Kpi({ label, value, href, tone, children }: {
  label: string; value: number | string; href?: string; tone?: "warn"; children?: React.ReactNode;
}) {
  const body = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-2 font-display text-5xl leading-none tabular-nums ${tone === "warn" ? "text-signal-ink" : ""}`}>{value}</p>
      {children && <div className="mt-2">{children}</div>}
    </>
  );
  return href ? (
    <Link href={href} className="card block p-5 transition hover:border-line-strong">{body}</Link>
  ) : (
    <div className="card p-5">{body}</div>
  );
}

function Panel({ title, note, className = "", children }: { title: string; note?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`card p-5 ${className}`}>
      <h2 className="font-medium">{title}</h2>
      {note && <p className="text-xs text-muted">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
