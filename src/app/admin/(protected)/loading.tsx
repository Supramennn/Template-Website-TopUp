export default function AdminLoading() {
  return (
    <div className="container-page space-y-4 py-10" aria-live="polite">
      <p className="text-sm text-muted">Memuat data panel admin...</p>
      <div className="h-24 animate-pulse rounded-[var(--radius-panel)] border border-line bg-surface" />
      <div className="h-64 animate-pulse rounded-[var(--radius-panel)] border border-line bg-surface" />
    </div>
  );
}
