import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[60dvh] place-items-center p-6 text-center">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">404</p>
        <h1 className="mt-3 font-display text-5xl">Hindi ito ayos.</h1>
        <p className="mt-3 text-muted">This page doesn&apos;t exist, or you don&apos;t have access to it.</p>
        <Link href="/" className="btn-primary mt-8">Go home</Link>
      </div>
    </main>
  );
}
