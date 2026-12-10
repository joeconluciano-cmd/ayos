"use client";

/**
 * Dashboard charts (Recharts). Rules followed here:
 * - colors come from CSS variables, so light/dark mode just works
 * - straight 2px lines (curves can dip below zero), no draw-in animation,
 *   bars with 4px rounded ends, recessive grid and axes
 * - every chart has a hover tooltip and a "Show data" table, so the numbers
 *   never depend on seeing color
 */
import {
  Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const axis = { stroke: "var(--line)", tick: { fill: "var(--muted)", fontSize: 11 }, tickLine: false };

function ChartTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 text-muted">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2">
          <span className="h-0.5 w-3 rounded" style={{ background: p.color }} aria-hidden />
          <span className="text-muted">{p.name}</span>
          <span className="ml-auto pl-4 font-medium tabular-nums">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-3 text-xs">
      <summary className="cursor-pointer text-muted hover:text-fg">Show data</summary>
      <div className="mt-2 max-h-56 overflow-auto">
        <table className="w-full">
          <thead className="text-left text-muted">
            <tr>{head.map((h) => <th key={h} className="py-1 pr-4 font-normal">{h}</th>)}</tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-line">
                {r.map((c, j) => <td key={j} className="py-1 pr-4">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

type Day = { label: string; opened: number; resolved: number };

/** Two lines: tickets opened vs resolved per day. */
export function TrendChart({ data }: { data: Day[] }) {
  const totals = data.reduce((s, d) => ({ opened: s.opened + d.opened, resolved: s.resolved + d.resolved }), { opened: 0, resolved: 0 });
  return (
    <>
      {/* Legend doubles as a direct label with the 30-day totals */}
      <ul className="mb-4 flex gap-5 text-xs">
        <li className="flex items-center gap-2">
          <span className="h-0.5 w-4 rounded" style={{ background: "var(--series-1)" }} aria-hidden />
          Opened <b className="font-medium tabular-nums">{totals.opened}</b>
        </li>
        <li className="flex items-center gap-2">
          <span className="h-0.5 w-4 rounded" style={{ background: "var(--series-2)" }} aria-hidden />
          Resolved <b className="font-medium tabular-nums">{totals.resolved}</b>
        </li>
      </ul>
      <div className="h-64" role="img" aria-label={`Tickets opened (${totals.opened}) and resolved (${totals.resolved}) per day over the last 30 days`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={24} />
            <YAxis {...axis} axisLine={false} allowDecimals={false} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--line-strong)" }} />
            <Line type="linear" isAnimationActive={false} dataKey="opened" name="Opened" stroke="var(--series-1)" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)" }} />
            <Line type="linear" isAnimationActive={false} dataKey="resolved" name="Resolved" stroke="var(--series-2)" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)" }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <DataTable head={["Day", "Opened", "Resolved"]} rows={data.map((d) => [d.label, d.opened, d.resolved])} />
    </>
  );
}

type Row = { name: string; value: number };

/** Horizontal bars for one measure; value printed at the end of each bar. */
export function BarList({ data, label, unit }: { data: Row[]; label: string; unit: string }) {
  const height = Math.max(120, data.length * 36);
  return (
    <>
      <div style={{ height }} role="img" aria-label={`${label}: ${data.map((d) => `${d.name} ${d.value}`).join(", ")}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }} barCategoryGap={8}>
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis type="category" dataKey="name" {...axis} axisLine={false} width={120} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--surface-2)" }} />
            <Bar isAnimationActive={false} dataKey="value" name={unit} fill="var(--series-1)" radius={[0, 4, 4, 0]} maxBarSize={18}>
              <LabelList dataKey="value" position="right" fill="var(--fg)" fontSize={12} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable head={[label, unit]} rows={data.map((d) => [d.name, d.value])} />
    </>
  );
}
