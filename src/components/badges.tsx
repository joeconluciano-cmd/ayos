import type { Priority, Status } from "@/generated/prisma/enums";
import { priorityLabel, priorityStyle, statusLabel, statusStyle } from "@/lib/labels";

export function StatusPill({ status }: { status: Status }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusStyle[status]}`}
    >
      {statusLabel[status]}
    </span>
  );
}

/** Priority as 1–4 bars plus a label, so it reads without relying on color alone. */
export function PriorityTag({ priority }: { priority: Priority }) {
  const level = { LOW: 1, MEDIUM: 2, HIGH: 3, URGENT: 4 }[priority];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs ${priorityStyle[priority]}`}>
      <span className="flex items-end gap-0.5" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`w-[3px] rounded-sm ${i <= level ? "bg-current" : "bg-line-strong"}`}
            style={{ height: 4 + i * 2 }}
          />
        ))}
      </span>
      {priorityLabel[priority]}
    </span>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl leading-none sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}
