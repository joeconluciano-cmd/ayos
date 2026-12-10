import { ChevronLeft, ChevronRight, MessageSquare, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, PriorityTag, StatusPill } from "@/components/badges";
import { TicketFilters } from "@/components/ticket-filters";
import { requireUser } from "@/lib/auth";
import { categoryLabel, ticketRef, timeAgo } from "@/lib/labels";
import { isStaff } from "@/lib/permissions";
import { listStaff, listTickets, type TicketFilters as Filters } from "@/lib/queries";

export const metadata: Metadata = { title: "Tickets" };

export default async function TicketsPage({ searchParams }: PageProps<"/tickets">) {
  const user = await requireUser();
  const raw = await searchParams;
  // Keep only single string values from the URL.
  const filters = Object.fromEntries(
    Object.entries(raw).filter(([, v]) => typeof v === "string"),
  ) as Filters;

  const staffView = isStaff(user);
  const [{ tickets, total, page, pages }, staff] = await Promise.all([
    listTickets(user, filters),
    staffView ? listStaff() : Promise.resolve(null),
  ]);

  const pageHref = (p: number) => {
    const next = new URLSearchParams(filters as Record<string, string>);
    next.set("page", String(p));
    return `/tickets?${next}`;
  };

  return (
    <>
      <PageHeader
        title={staffView ? "Tickets" : "My tickets"}
        subtitle={`${total} ${total === 1 ? "ticket" : "tickets"}`}
      >
        <Link href="/tickets/new" className="btn-primary">
          <Plus className="size-4" /> New ticket
        </Link>
      </PageHeader>

      <TicketFilters staff={staff} />

      {tickets.length === 0 ? (
        <div className="card px-6 py-16 text-center">
          <p className="font-display text-3xl">Nothing here. Ayos!</p>
          <p className="mt-2 text-sm text-muted">No tickets match these filters.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          {/* Table on wide screens, stacked rows on phones */}
          <table className="w-full text-sm">
            <thead className="hidden border-b border-line text-left text-xs text-muted md:table-header-group">
              <tr>
                <th className="px-4 py-3 font-normal">Ticket</th>
                <th className="px-4 py-3 font-normal">Status</th>
                <th className="px-4 py-3 font-normal">Priority</th>
                {staffView && <th className="px-4 py-3 font-normal">Assignee</th>}
                <th className="px-4 py-3 text-right font-normal">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {tickets.map((t) => (
                <tr key={t.id} className="group relative grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 px-4 py-3 transition hover:bg-surface-2 md:table-row md:p-0">
                  <td className="col-span-2 md:px-4 md:py-3">
                    {/* The link covers the whole row so it is all clickable */}
                    <Link href={`/tickets/${t.id}`} className="after:absolute after:inset-0">
                      <span className="mr-2 font-mono text-xs text-muted">{ticketRef(t.id)}</span>
                      <span className="font-medium group-hover:text-signal-ink">{t.title}</span>
                    </Link>
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      {staffView && <span>{t.requester.name} ·</span>}
                      <span>{categoryLabel[t.category]}</span>
                      {t._count.comments > 0 && (
                        <span className="inline-flex items-center gap-1">
                          · <MessageSquare className="size-3" aria-hidden /> {t._count.comments}
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="md:px-4 md:py-3"><StatusPill status={t.status} /></td>
                  <td className="justify-self-end md:px-4 md:py-3"><PriorityTag priority={t.priority} /></td>
                  {staffView && (
                    <td className="hidden text-muted md:table-cell md:px-4 md:py-3">
                      {t.assignee?.name ?? <span className="italic">Unassigned</span>}
                    </td>
                  )}
                  <td className="hidden whitespace-nowrap text-right text-xs text-muted md:table-cell md:px-4 md:py-3">
                    {timeAgo(t.updatedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm text-muted">
          <span>Page {page} of {pages}</span>
          <span className="flex gap-2">
            {page > 1 && (
              <Link href={pageHref(page - 1)} className="btn-ghost py-1.5"><ChevronLeft className="size-4" /> Prev</Link>
            )}
            {page < pages && (
              <Link href={pageHref(page + 1)} className="btn-ghost py-1.5">Next <ChevronRight className="size-4" /></Link>
            )}
          </span>
        </nav>
      )}
    </>
  );
}
