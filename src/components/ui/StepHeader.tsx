import { cn } from "@/lib/cn";

import { CheckIcon } from "./icons";

export function StepHeader({
  current,
  steps = ["Data Akun", "Nominal", "Kontak", "Ringkasan"],
  className,
}: {
  current: number;
  steps?: string[];
  className?: string;
}) {
  return (
    <ol
      className={cn("flex items-center gap-1 overflow-x-auto", className)}
      aria-label="Langkah checkout"
    >
      {steps.map((step, index) => {
        const number = index + 1;
        const isDone = number < current;
        const isCurrent = number === current;

        return (
          <li
            key={step}
            className="flex min-w-0 flex-1 items-center gap-1"
            aria-current={isCurrent ? "step" : undefined}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border text-xs font-bold",
                  isCurrent
                    ? "border-transparent bg-primary text-[var(--primary-contrast)]"
                    : isDone
                      ? "border-success/40 bg-success/15 text-success"
                      : "border-line bg-surface-2 text-muted",
                )}
              >
                {isDone ? <CheckIcon width={14} height={14} /> : number}
              </span>
              <span
                className={cn(
                  "hidden truncate text-xs font-medium sm:block",
                  isCurrent ? "text-ink" : "text-muted",
                )}
              >
                {step}
              </span>
            </div>
            {number < steps.length ? (
              <span
                aria-hidden="true"
                className={cn(
                  "mx-1 h-px min-w-3 flex-1",
                  isDone ? "bg-success/40" : "bg-line",
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
