/** Ayos mark: a checkmark in a ticket-shaped badge. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect x="2" y="2" width="28" height="28" rx="8" fill="var(--signal)" />
        <path d="M9.5 16.5l4.2 4.2 8.8-9.4" fill="none" stroke="#0b0c0e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-lg">ayos</span>
    </span>
  );
}
