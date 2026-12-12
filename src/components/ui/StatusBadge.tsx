import { cn } from "@/lib/cn";
import {
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders/types";

const tones: Record<OrderStatus, string> = {
  AWAITING_PAYMENT: "border-warning/40 bg-warning/10 text-warning",
  PAID: "border-primary/40 bg-primary/10 text-primary",
  PROCESSING: "border-primary/40 bg-primary/10 text-primary",
  SUCCESS: "border-success/40 bg-success/10 text-success",
  FAILED: "border-danger/40 bg-danger/10 text-danger",
  EXPIRED: "border-line bg-surface-2 text-muted",
  REFUND_PENDING: "border-warning/40 bg-warning/10 text-warning",
  REFUNDED: "border-success/40 bg-success/10 text-success",
  REFUND_MANUAL: "border-danger/40 bg-danger/10 text-danger",
};

export function StatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-1 text-xs font-semibold",
        tones[status],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-current"
      />
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
