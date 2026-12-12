import { cn } from "@/lib/cn";

export function Skeleton({
  className,
  label = "Memuat",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-[var(--radius-card)] bg-surface-2",
        className,
      )}
      role="status"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
    </div>
  );
}
