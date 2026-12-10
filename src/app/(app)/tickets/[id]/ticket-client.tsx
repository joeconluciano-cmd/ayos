"use client";

import { Check, Loader2, Lock, RotateCcw, UserPlus } from "lucide-react";
import { useActionState, useEffect, useRef, useTransition } from "react";
import type { Priority, Status } from "@/generated/prisma/enums";
import { addComment, respondToResolution, updateTicket } from "@/lib/actions";
import { PRIORITIES, STATUSES, priorityLabel, statusLabel } from "@/lib/labels";

/** Staff-only panel: every change saves as soon as a dropdown changes. */
export function TicketControls(props: {
  ticketId: number;
  status: Status;
  priority: Priority;
  assigneeId: string | null;
  staff: { id: string; name: string }[];
  meId: string;
}) {
  const [pending, start] = useTransition();

  function save(field: "status" | "priority" | "assignee", value: string) {
    const form = new FormData();
    form.set("ticketId", String(props.ticketId));
    form.set("field", field);
    form.set("value", value);
    start(() => updateTicket(form));
  }

  return (
    <section className="card space-y-4 p-4" aria-label="Manage ticket">
      <p className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.18em] text-muted">
        Manage
        {pending && <Loader2 className="size-3.5 animate-spin" aria-label="Saving" />}
      </p>
      <label className="block text-sm">
        <span className="mb-1 block text-muted">Status</span>
        <select className="input" value={props.status} disabled={pending} onChange={(e) => save("status", e.target.value)}>
          {STATUSES.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-muted">Priority</span>
        <select className="input" value={props.priority} disabled={pending} onChange={(e) => save("priority", e.target.value)}>
          {PRIORITIES.map((p) => <option key={p} value={p}>{priorityLabel[p]}</option>)}
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-muted">Assignee</span>
        <select className="input" value={props.assigneeId ?? ""} disabled={pending} onChange={(e) => save("assignee", e.target.value)}>
          <option value="">Unassigned</option>
          {props.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      {props.assigneeId !== props.meId && (
        <button type="button" disabled={pending} onClick={() => save("assignee", props.meId)} className="btn-ghost w-full">
          <UserPlus className="size-4" /> Assign to me
        </button>
      )}
    </section>
  );
}

export function CommentForm({ ticketId, canWriteInternal }: { ticketId: number; canWriteInternal: boolean }) {
  const [state, action, pending] = useActionState(addComment, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the box after a successful post.
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="card space-y-3 p-4">
      <input type="hidden" name="ticketId" value={ticketId} />
      <label htmlFor="body" className="sr-only">Add a comment</label>
      <textarea id="body" name="body" required rows={3} placeholder="Write a reply…" className="input resize-y" />
      {state?.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {canWriteInternal ? (
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted">
            <input type="checkbox" name="internal" className="accent-[var(--signal)]" />
            <Lock className="size-3.5" /> Internal note (hidden from requester)
          </label>
        ) : <span />}
        <button type="submit" disabled={pending} className="btn-primary">
          {pending && <Loader2 className="size-4 animate-spin" />} Send
        </button>
      </div>
    </form>
  );
}

/** Shown to the requester when IT marks their ticket resolved. */
export function ResolutionPrompt({ ticketId }: { ticketId: number }) {
  const [pending, start] = useTransition();
  const respond = (decision: "close" | "reopen") => {
    const form = new FormData();
    form.set("ticketId", String(ticketId));
    form.set("decision", decision);
    start(() => respondToResolution(form));
  };
  return (
    <div className="card flex flex-wrap items-center justify-between gap-4 border-ok/40 bg-ok/5 p-4">
      <p className="text-sm">IT marked this as fixed. Is it working for you now?</p>
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => respond("close")} className="btn-primary">
          <Check className="size-4" /> Yes, close it
        </button>
        <button type="button" disabled={pending} onClick={() => respond("reopen")} className="btn-ghost">
          <RotateCcw className="size-4" /> Still broken
        </button>
      </div>
    </div>
  );
}
