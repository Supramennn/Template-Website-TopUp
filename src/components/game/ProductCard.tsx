"use client";

import { cn } from "@/lib/cn";
import type { Product } from "@/lib/catalog/types";
import { formatIDR } from "@/lib/format";

export function ProductCard({
  product,
  selected,
  onSelect,
}: {
  product: Product;
  selected: boolean;
  onSelect: (product: Product) => void;
}) {
  const disabled = !product.is_active || !product.supplier_active;

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "relative min-h-24 overflow-hidden rounded-[var(--radius-card)] border p-4 text-left transition duration-150",
        selected
          ? "border-[var(--neon)] bg-primary/10 glow"
          : "border-line bg-surface-2/70 hover:border-[var(--border-strong)] hover:bg-surface-2",
        disabled && "cursor-not-allowed opacity-45 hover:border-line",
      )}
    >
      <span className="block pr-5 text-sm font-semibold text-ink">
        {product.name}
      </span>
      <span className="mt-1 block text-sm font-bold text-neon">
        {formatIDR(product.sell_price)}
      </span>
      {disabled ? (
        <span className="mt-1 block text-[11px] font-medium text-muted">
          {product.supplier_active ? "Tidak aktif" : "Supplier belum tersedia"}
        </span>
      ) : null}
      {selected ? (
        <span
          aria-hidden="true"
          className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-[var(--primary-contrast)]"
        >
          ✓
        </span>
      ) : null}
    </button>
  );
}
