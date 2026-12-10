import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      {/* Left: brand panel (hidden on small screens) */}
      <section className="bg-grid relative hidden flex-col justify-between overflow-hidden border-r border-line p-12 lg:flex">
        <div
          className="pointer-events-none absolute -left-40 -top-40 size-[520px] rounded-full opacity-20 blur-3xl"
          style={{ background: "var(--signal)" }}
          aria-hidden
        />
        <Logo className="relative" />
        <div className="relative">
          <h1 className="font-display text-6xl leading-[0.95]">
            Every ticket,
            <br />
            <em className="text-signal-ink">ayos na.</em>
          </h1>
          <p className="mt-6 max-w-sm text-muted">
            File IT issues, track them to done, and see how your helpdesk is doing at a glance.
          </p>
        </div>
        <p className="relative font-mono text-xs text-muted">A portfolio project by Joe Luciano</p>
      </section>

      {/* Right: the form */}
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />
          <h2 className="text-2xl font-medium tracking-tight">Log in</h2>
          <p className="mt-1 text-sm text-muted">Use your work email, or try a demo account below. Demo data resets every night.</p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
