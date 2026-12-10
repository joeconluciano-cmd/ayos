"use client";

import { Loader2, UserPlus } from "lucide-react";
import { useActionState, useEffect, useRef, useTransition } from "react";
import type { Role } from "@/generated/prisma/enums";
import { createUser, updateUser } from "@/lib/actions";
import { ROLES, roleLabel } from "@/lib/labels";

export function UserRowControls({ userId, role, active, part }: { userId: string; role: Role; active: boolean; part: "role" | "active" }) {
  const [pending, start] = useTransition();
  const send = (key: "role" | "active", value: string) => {
    const form = new FormData();
    form.set("userId", userId);
    form.set(key, value);
    start(() => updateUser(form));
  };

  if (part === "role") {
    return (
      <select aria-label="Role" className="input w-auto py-1.5" value={role} disabled={pending} onChange={(e) => send("role", e.target.value)}>
        {ROLES.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
      </select>
    );
  }
  return (
    <button type="button" disabled={pending} onClick={() => send("active", String(!active))} className="btn-ghost px-3 py-1.5 text-xs">
      {pending && <Loader2 className="size-3 animate-spin" />}
      {active ? "Deactivate" : "Reactivate"}
    </button>
  );
}

export function NewUserForm() {
  const [state, action, pending] = useActionState(createUser, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="card h-fit space-y-4 p-5">
      <h2 className="flex items-center gap-2 font-medium"><UserPlus className="size-4 text-signal-ink" /> Add a user</h2>
      <Field label="Full name" name="name" />
      <Field label="Email" name="email" type="email" />
      <Field label="Department" name="department" required={false} />
      <label className="block text-sm">
        <span className="mb-1 block text-muted">Role</span>
        <select name="role" defaultValue="EMPLOYEE" className="input">
          {ROLES.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
        </select>
      </label>
      <Field label="Temporary password" name="password" type="password" minLength={8} />
      {state?.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-ok">{state.ok}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending && <Loader2 className="size-4 animate-spin" />} Add user
      </button>
    </form>
  );
}

function Field({ label, name, type = "text", required = true, minLength }: { label: string; name: string; type?: string; required?: boolean; minLength?: number }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{label}</span>
      <input name={name} type={type} required={required} minLength={minLength} className="input" autoComplete="off" />
    </label>
  );
}
