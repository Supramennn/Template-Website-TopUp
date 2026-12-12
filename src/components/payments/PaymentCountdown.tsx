"use client";

import { useEffect, useRef, useState } from "react";

function formatRemaining(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}j ${String(minutes).padStart(2, "0")}m`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function PaymentCountdown({
  expiresAt,
  onExpire,
}: {
  expiresAt: string;
  onExpire?: () => void;
}) {
  const deadline = new Date(expiresAt).getTime();
  const [remaining, setRemaining] = useState(() => deadline - Date.now());
  const onExpireRef = useRef(onExpire);
  const expiredNotifiedRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    const update = () => {
      const next = deadline - Date.now();
      setRemaining(next);

      if (next <= 0 && !expiredNotifiedRef.current) {
        expiredNotifiedRef.current = true;
        onExpireRef.current?.();
      }
    };

    update();
    const timer = window.setInterval(update, 1000);

    return () => window.clearInterval(timer);
  }, [deadline]);

  const expired = remaining <= 0;

  return (
    <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-line bg-surface-2/60 px-4 py-3">
      <span className="text-xs text-muted">Sisa waktu pembayaran</span>
      <span
        className={
          expired
            ? "font-display text-lg font-bold text-danger"
            : "font-display text-lg font-bold text-neon"
        }
        aria-live="off"
        suppressHydrationWarning
      >
        {expired ? "Kedaluwarsa" : formatRemaining(remaining)}
      </span>
    </div>
  );
}
