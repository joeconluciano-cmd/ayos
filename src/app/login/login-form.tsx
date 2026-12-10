"use client";

import { Loader2 } from "lucide-react";
import { useActionState, useRef } from "react";
import { login } from "@/lib/actions";

// Demo accounts created by prisma/seed.ts. Password for all: demo1234
const demos = [
  { role: "Employee", email: "employee@ayos.demo", hint: "Files and follows own tickets" },
  { role: "IT Tech", email: "tech@ayos.demo", hint: "Works the ticket queue" },
  { role: "Admin", email: "admin@ayos.demo", hint: "Everything + user management" },
];

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  /** Fill in a demo account and submit straight away. */
  function signInAsDemo(email: string) {
    const form = formRef.current!;
    (form.elements.namedItem("email") as HTMLInputElement).value = email;
    (form.elements.namedItem("password") as HTMLInputElement).value = "demo1234";
    form.requestSubmit();
  }

  return (
    <>
      <form ref={formRef} action={action} className="mt-8 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
        </div>
        {state?.error && (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending && <Loader2 className="size-4 animate-spin" />}
          Log in
        </button>
      </form>

      <div className="mt-10">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-muted">Try a demo account</p>
        <ul className="grid gap-2">
          {demos.map((d) => (
            <li key={d.email}>
              <button
                type="button"
                disabled={pending}
                onClick={() => signInAsDemo(d.email)}
                className="flex w-full items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 text-left transition hover:border-signal/60 disabled:opacity-60"
              >
                <span>
                  <span className="block text-sm font-medium">{d.role}</span>
                  <span className="block text-xs text-muted">{d.hint}</span>
                </span>
                <span className="font-mono text-[11px] text-muted">{d.email}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
