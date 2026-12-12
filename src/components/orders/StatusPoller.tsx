"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import type { OrderStatus } from "@/lib/orders/types";

const POLLED_STATUSES: OrderStatus[] = [
  "AWAITING_PAYMENT",
  "PAID",
  "PROCESSING",
];

const POLL_INTERVAL_MS = 7000;

export function StatusPoller({
  orderCode,
  status,
}: {
  orderCode: string;
  status: OrderStatus;
}) {
  const router = useRouter();
  const active = POLLED_STATUSES.includes(status);

  useEffect(() => {
    if (!active) return;

    let cancelled = false;

    const poll = async () => {
      if (document.visibilityState === "hidden") return;

      try {
        const response = await fetch(
          `/api/orders/${encodeURIComponent(orderCode)}`,
          { cache: "no-store" },
        );

        if (!response.ok) return;

        const data = (await response.json()) as { status?: OrderStatus };

        if (!cancelled && data.status && data.status !== status) {
          router.refresh();
        }
      } catch {
        // Abaikan gangguan jaringan; polling berikutnya akan mencoba lagi.
      }
    };

    const timer = window.setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [active, orderCode, router, status]);

  if (!active) return null;

  return (
    <p className="mt-3 flex items-center gap-2 text-xs text-muted" role="status">
      <span
        aria-hidden="true"
        className="size-2 animate-pulse rounded-full bg-neon motion-reduce:animate-none"
      />
      Status diperbarui otomatis setiap beberapa detik.
    </p>
  );
}
