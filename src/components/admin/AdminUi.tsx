import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

const fieldClass =
  "min-h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface-2 px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-[var(--neon)]";

export function AdminHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function AdminPanel({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-[var(--radius-panel)] border border-line bg-surface p-4 sm:p-6",
        className,
      )}
    >
      <h2 className="mb-5 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function AdminNotice({
  result,
  error,
}: {
  result?: string;
  error?: string;
}) {
  const messages: Record<string, string> = {
    saved: "Perubahan berhasil disimpan.",
    deleted: "Data berhasil dihapus.",
    toggled: "Status aktif berhasil diperbarui.",
    synced: "Sinkronisasi supplier selesai.",
    checked: "Status supplier sudah diperiksa.",
    sent: "Order diteruskan ke supplier.",
    refunded: "Refund manual dicatat selesai.",
    invalid: "Data belum valid. Periksa kembali isian.",
    conflict: "Data tidak dapat dihapus karena sudah dipakai transaksi.",
    unavailable: "Fitur ini belum tersedia pada adapter supplier saat ini.",
    supplier_unavailable:
      "SKU ini belum tersedia dari supplier. Aktifkan lagi setelah supplier mengonfirmasi ketersediaannya.",
    failed: "Tindakan tidak dapat dilakukan pada status pesanan ini.",
    rate_limited:
      "Akses login sedang dibatasi. Tunggu sebentar atau periksa konfigurasi Upstash.",
    credentials: "Email atau kata sandi tidak valid.",
    unauthorized: "Akun ini tidak memiliki akses admin.",
    invalid_range: "Rentang tanggal tidak valid. Pilih rentang maksimal 92 hari.",
  };
  const text = error ? messages[error] : result ? messages[result] : undefined;

  if (!text) return null;

  return (
    <p
      role={error ? "alert" : "status"}
      aria-live="polite"
      className={cn(
        "mb-5 rounded-[var(--radius-control)] border px-4 py-3 text-sm",
        error
          ? "border-danger/50 bg-danger/10 text-ink"
          : "border-success/50 bg-success/10 text-ink",
      )}
    >
      {text}
    </p>
  );
}

export function AdminField({
  label,
  name,
  id: explicitId,
  defaultValue,
  type = "text",
  required = false,
  placeholder,
  min,
  max,
  minLength,
  maxLength,
  step,
  hint,
  autoComplete,
  className,
}: {
  label: string;
  name: string;
  id?: string;
  defaultValue?: string | number;
  type?: string;
  required?: boolean;
  placeholder?: string;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  step?: number;
  hint?: string;
  autoComplete?: string;
  className?: string;
}) {
  const id = explicitId ?? `admin-${name}`;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        placeholder={placeholder}
        min={min}
        max={max}
        minLength={minLength}
        maxLength={maxLength}
        step={step}
        autoComplete={autoComplete}
        className={fieldClass}
      />
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function AdminSelect({
  label,
  name,
  id: explicitId,
  options,
  defaultValue,
  required = false,
}: {
  label: string;
  name: string;
  id?: string;
  options: Array<{ value: string; label: string }>;
  defaultValue?: string;
  required?: boolean;
}) {
  const id = explicitId ?? `admin-${name}`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue}
        required={required}
        className={fieldClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function AdminTextarea({
  label,
  name,
  id: explicitId,
  defaultValue,
  rows = 3,
  required = false,
  hint,
}: {
  label: string;
  name: string;
  id?: string;
  defaultValue?: string;
  rows?: number;
  required?: boolean;
  hint?: string;
}) {
  const id = explicitId ?? `admin-${name}`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        required={required}
        className={fieldClass}
      />
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
