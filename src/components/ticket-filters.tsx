"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { CATEGORIES, PRIORITIES, STATUSES, categoryLabel, priorityLabel, statusLabel } from "@/lib/labels";

type Props = { staff: { id: string; name: string }[] | null };

/**
 * Filters live in the URL (?status=OPEN&q=vpn), so a filtered view can be
 * bookmarked or shared, and the server page reads them to query the DB.
 */
export function TicketFilters({ staff }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page"); // new filter → back to page 1
    startTransition(() => router.replace(`${pathname}?${next}`, { scroll: false }));
  }

  // Wait until typing pauses before searching.
  useEffect(() => {
    if (q === (params.get("q") ?? "")) return;
    const t = setTimeout(() => set("q", q), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const hasFilters = [...params.keys()].some((k) => k !== "page");

  return (
    <div className={`mb-4 flex flex-wrap items-center gap-2 transition-opacity ${pending ? "opacity-60" : ""}`}>
      <label className="relative min-w-[220px] flex-1">
        <span className="sr-only">Search tickets</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search title, requester, or AY-1042"
          className="input pl-9"
        />
      </label>

      <Select label="Status" value={params.get("status") ?? "active"} onChange={(v) => set("status", v === "active" ? "" : v)}>
        <option value="active">Active</option>
        <option value="all">All statuses</option>
        {STATUSES.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
      </Select>
      <Select label="Priority" value={params.get("priority") ?? ""} onChange={(v) => set("priority", v)}>
        <option value="">Any priority</option>
        {PRIORITIES.map((p) => <option key={p} value={p}>{priorityLabel[p]}</option>)}
      </Select>
      <Select label="Category" value={params.get("category") ?? ""} onChange={(v) => set("category", v)}>
        <option value="">Any category</option>
        {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel[c]}</option>)}
      </Select>
      {staff && (
        <Select label="Assignee" value={params.get("assignee") ?? ""} onChange={(v) => set("assignee", v)}>
          <option value="">Anyone</option>
          <option value="me">Assigned to me</option>
          <option value="unassigned">Unassigned</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      )}
      <Select label="Sort" value={params.get("sort") ?? ""} onChange={(v) => set("sort", v)}>
        <option value="">Recently updated</option>
        <option value="newest">Newest first</option>
        <option value="priority">Highest priority</option>
      </Select>

      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setQ("");
            startTransition(() => router.replace(pathname, { scroll: false }));
          }}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-sm text-muted hover:text-fg"
        >
          <X className="size-4" /> Clear
        </button>
      )}
    </div>
  );
}

function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input w-auto">
        {children}
      </select>
    </label>
  );
}
