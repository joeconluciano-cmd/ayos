"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { createTicket } from "@/lib/actions";
import { CATEGORIES, PRIORITIES, categoryLabel, priorityLabel } from "@/lib/labels";

const priorityHelp = {
  LOW: "Minor annoyance, has a workaround",
  MEDIUM: "Slows my work down",
  HIGH: "I can't do part of my job",
  URGENT: "I can't work at all / affects many people",
};

export function NewTicketForm() {
  const [state, action, pending] = useActionState(createTicket, undefined);

  return (
    <form action={action} className="card max-w-2xl space-y-6 p-6 sm:p-8">
      <div>
        <label htmlFor="title" className="mb-1.5 block text-sm font-medium">Short summary</label>
        <input id="title" name="title" required minLength={5} maxLength={120} placeholder="e.g. VPN disconnects every few minutes" className="input" />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="mb-1.5 block text-sm font-medium">Category</label>
          <select id="category" name="category" defaultValue="OTHER" className="input">
            {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel[c]}</option>)}
          </select>
        </div>
        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium">How bad is it?</legend>
          <select name="priority" defaultValue="MEDIUM" className="input" aria-label="Priority">
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{priorityLabel[p]}: {priorityHelp[p]}</option>
            ))}
          </select>
        </fieldset>
      </div>

      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium">What happened?</label>
        <textarea
          id="description"
          name="description"
          required
          minLength={10}
          rows={6}
          placeholder="What were you doing, what did you expect, and what happened instead? Include any error messages."
          className="input resize-y"
        />
      </div>

      {state?.error && (
        <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>
      )}

      <div className="flex gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending && <Loader2 className="size-4 animate-spin" />} Submit ticket
        </button>
        <Link href="/tickets" className="btn-ghost">Cancel</Link>
      </div>
    </form>
  );
}
