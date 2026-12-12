import { cn } from "@/lib/cn";
import type { OrderRecord } from "@/lib/orders/types";

import { AlertTriangleIcon, CheckIcon } from "@/components/ui/icons";

type StepState = "done" | "active" | "pending" | "failed";

interface Step {
  label: string;
  description?: string;
  state: StepState;
}

function buildSteps(order: OrderRecord): Step[] {
  const { status } = order;

  const payment: Step =
    status === "AWAITING_PAYMENT"
      ? { label: "Menunggu pembayaran", state: "active" }
      : status === "EXPIRED"
        ? { label: "Pembayaran kedaluwarsa", state: "failed" }
        : { label: "Pembayaran diterima", state: "done" };

  const fulfillment: Step =
    status === "SUCCESS"
      ? { label: "Item berhasil dikirim", state: "done" }
      : status === "PAID" || status === "PROCESSING"
        ? { label: "Item sedang diproses otomatis", state: "active" }
        : status === "FAILED" ||
            status.startsWith("REFUND") ||
            status === "REFUNDED" ||
            status === "REFUND_MANUAL"
          ? { label: "Pengiriman item gagal", state: "failed" }
          : { label: "Menunggu pembayaran", state: "pending" };

  const steps: Step[] = [
    { label: "Pesanan dibuat", state: "done" },
    payment,
    fulfillment,
  ];

  if (status === "REFUND_PENDING") {
    steps.push({ label: "Refund sedang diproses", state: "active" });
  } else if (status === "REFUNDED") {
    steps.push({ label: "Dana sudah dikembalikan", state: "done" });
  } else if (status === "REFUND_MANUAL") {
    steps.push({
      label: "Refund manual oleh admin",
      state: "active",
      description: "Admin akan menghubungi kamu melalui WhatsApp.",
    });
  } else if (status === "SUCCESS") {
    steps.push({ label: "Selesai", state: "done" });
  }

  return steps;
}

export function OrderTimeline({ order }: { order: OrderRecord }) {
  const steps = buildSteps(order);

  return (
    <ol className="space-y-4" aria-label="Riwayat status pesanan">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;

        return (
          <li key={`${step.label}-${index}`} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border text-xs font-bold",
                  step.state === "done" &&
                    "border-success/40 bg-success/15 text-success",
                  step.state === "active" &&
                    "border-[var(--neon)] bg-primary/15 text-neon",
                  step.state === "pending" &&
                    "border-line bg-surface-2 text-muted",
                  step.state === "failed" &&
                    "border-danger/40 bg-danger/10 text-danger",
                )}
              >
                {step.state === "done" ? (
                  <CheckIcon width={14} height={14} />
                ) : step.state === "failed" ? (
                  <AlertTriangleIcon width={14} height={14} />
                ) : (
                  index + 1
                )}
              </span>
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-1 w-px flex-1",
                    step.state === "done" ? "bg-success/30" : "bg-line",
                  )}
                />
              ) : null}
            </div>

            <div className={cn("pb-1", isLast && "pb-0")}>
              <p
                className={cn(
                  "text-sm font-medium",
                  step.state === "pending" ? "text-muted" : "text-ink",
                )}
              >
                {step.label}
              </p>
              {step.description ? (
                <p className="mt-0.5 text-xs text-muted">{step.description}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
