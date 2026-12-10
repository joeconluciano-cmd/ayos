import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PriorityTag, StatusPill } from "@/components/badges";
import { requireUser } from "@/lib/auth";
import {
  categoryLabel, formatDateTime, formatHours, priorityLabel, roleLabel, statusLabel, ticketRef, timeAgo,
} from "@/lib/labels";
import { canManageTicket } from "@/lib/permissions";
import { getTicket, listStaff } from "@/lib/queries";
import { CommentForm, ResolutionPrompt, TicketControls } from "./ticket-client";

export async function generateMetadata({ params }: PageProps<"/tickets/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: ticketRef(Number(id)) };
}

export default async function TicketPage({ params }: PageProps<"/tickets/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const ticket = await getTicket(user, Number(id));
  // Not found, or not theirs: show the same 404 so IDs can't be probed.
  if (!ticket) notFound();

  const manage = canManageTicket(user);
  const staff = manage ? await listStaff() : [];
  const isRequester = ticket.requesterId === user.id;

  // Merge comments and activity into one timeline, oldest first.
  const timeline = [
    ...ticket.comments.map((c) => ({ kind: "comment" as const, at: c.createdAt, c })),
    ...ticket.activities.filter((a) => a.action !== "created").map((a) => ({ kind: "activity" as const, at: a.createdAt, a })),
  ].sort((x, y) => x.at.getTime() - y.at.getTime());

  const describe = (a: (typeof ticket.activities)[number]) => {
    const label = (v: string | null) =>
      a.action === "status" ? statusLabel[v as keyof typeof statusLabel] ?? v
      : a.action === "priority" ? priorityLabel[v as keyof typeof priorityLabel] ?? v
      : v;
    if (a.action === "assignee" && a.toValue === a.actor.name) return <>took this ticket</>;
    if (a.action === "assignee") return <>assigned this to <b className="font-medium text-fg">{a.toValue}</b></>;
    return <>changed {a.action} from <b className="font-medium text-fg">{label(a.fromValue)}</b> to <b className="font-medium text-fg">{label(a.toValue)}</b></>;
  };

  return (
    <>
      <Link href="/tickets" className="mb-6 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> All tickets
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-6">
          <article className="card p-6 sm:p-8">
            <p className="mb-3 flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs text-muted">{ticketRef(ticket.id)}</span>
              <StatusPill status={ticket.status} />
              <PriorityTag priority={ticket.priority} />
            </p>
            <h1 className="font-display text-3xl leading-tight sm:text-4xl">{ticket.title}</h1>
            <p className="mt-2 text-xs text-muted">
              Opened by {ticket.requester.name} · {formatDateTime(ticket.createdAt)}
            </p>
            <p className="mt-6 whitespace-pre-wrap leading-relaxed">{ticket.description}</p>
          </article>

          {isRequester && ticket.status === "RESOLVED" && <ResolutionPrompt ticketId={ticket.id} />}

          <section aria-labelledby="activity">
            <h2 id="activity" className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-muted">Activity</h2>
            <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-line">
              {timeline.map((item) =>
                item.kind === "comment" ? (
                  <li key={item.c.id} className="relative flex gap-3">
                    <span className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full border border-line bg-surface-2 font-mono text-[10px]" aria-hidden>
                      {item.c.author.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
                    </span>
                    <div className={`card min-w-0 flex-1 p-4 ${item.c.internal ? "border-signal/40 bg-signal/5" : ""}`}>
                      <p className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <b className="font-medium text-fg">{item.c.author.name}</b>
                        <span>{roleLabel[item.c.author.role]}</span>
                        <span>· {timeAgo(item.c.createdAt)}</span>
                        {item.c.internal && (
                          <span className="inline-flex items-center gap-1 text-signal-ink"><Lock className="size-3" /> Internal note</span>
                        )}
                      </p>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{item.c.body}</p>
                    </div>
                  </li>
                ) : (
                  <li key={item.a.id} className="relative flex items-center gap-3 text-xs text-muted">
                    <span className="relative z-10 grid size-8 shrink-0 place-items-center" aria-hidden>
                      <span className="size-2 rounded-full bg-line-strong ring-4 ring-bg" />
                    </span>
                    <span>
                      <b className="font-medium text-fg">{item.a.actor.name}</b> {describe(item.a)} · {timeAgo(item.a.createdAt)}
                    </span>
                  </li>
                ),
              )}
            </ol>
          </section>

          {ticket.status !== "CLOSED" && <CommentForm ticketId={ticket.id} canWriteInternal={manage} />}
        </div>

        <aside className="space-y-4">
          {manage && (
            <TicketControls
              ticketId={ticket.id}
              status={ticket.status}
              priority={ticket.priority}
              assigneeId={ticket.assigneeId}
              staff={staff}
              meId={user.id}
            />
          )}
          <dl className="card divide-y divide-line text-sm">
            {[
              ["Requester", <>{ticket.requester.name}<span className="block text-xs text-muted">{ticket.requester.department ?? ticket.requester.email}</span></>],
              ["Assignee", ticket.assignee?.name ?? <span className="italic text-muted">Unassigned</span>],
              ["Category", categoryLabel[ticket.category]],
              ["Opened", formatDateTime(ticket.createdAt)],
              ["Last update", timeAgo(ticket.updatedAt)],
              ...(ticket.resolvedAt
                ? [["Time to resolve", formatHours((ticket.resolvedAt.getTime() - ticket.createdAt.getTime()) / 3600_000)]]
                : []),
            ].map(([k, v]) => (
              <div key={k as string} className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </>
  );
}
