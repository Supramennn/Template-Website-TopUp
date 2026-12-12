"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useRef,
  useState,
} from "react";

import type { Game, Product } from "@/lib/catalog/types";
import type { GameField } from "@/lib/game-fields";
import { cn } from "@/lib/cn";
import { formatIDR } from "@/lib/format";
import { createIdempotencyKey } from "@/lib/orders/idempotency";
import { isValidPhone, normalizePhone } from "@/lib/validation/phone";

import { Turnstile } from "@/components/checkout/Turnstile";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { StepHeader } from "@/components/ui/StepHeader";
import {
  CheckIcon,
  ChevronLeftIcon,
  GamepadIcon,
  ShieldIcon,
  ZapIcon,
} from "@/components/ui/icons";
import { GameArtwork } from "@/components/game/GameCard";
import { ProductCard } from "@/components/game/ProductCard";

const TURNSTILE_ENABLED = Boolean(
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Step = 1 | 2 | 3 | 4;

interface CheckoutProps {
  game: Game;
  fields: GameField[];
  products: Product[];
  paymentExpiryMinutes: number;
}

interface OrderApiResponse {
  orderCode?: string;
  error?: string;
  code?: string;
  fieldErrors?: Record<string, string>;
}

function getRegexError(field: GameField, value: string) {
  if (!field.regex) return null;

  try {
    return new RegExp(field.regex).test(value)
      ? null
      : `Format ${field.label} tidak valid.`;
  } catch {
    return `Konfigurasi validasi ${field.label} sedang bermasalah.`;
  }
}

export function GameCheckout({
  game,
  fields,
  products,
  paymentExpiryMinutes,
}: CheckoutProps) {
  const router = useRouter();
  const topRef = useRef<HTMLDivElement>(null);
  const submittingRef = useRef(false);
  const idempotencyRef = useRef("");
  const idempotencySignatureRef = useRef("");

  const [step, setStep] = useState<Step>(1);
  const [targetData, setTargetData] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((field) => [field.key, ""])),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [productId, setProductId] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [contactErrors, setContactErrors] = useState<Record<string, string>>(
    {},
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const selectedProduct =
    products.find((product) => product.id === productId) ?? null;
  const total = selectedProduct?.sell_price ?? 0;

  const scrollToTop = useCallback(() => {
    if (!topRef.current) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    topRef.current.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  const handleTurnstileToken = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  function validateAccountStep() {
    const errors: Record<string, string> = {};

    for (const field of fields) {
      const value = (targetData[field.key] ?? "").trim();

      if (!value) {
        if (field.required) errors[field.key] = `${field.label} wajib diisi.`;
        continue;
      }

      if (value.length > 100) {
        errors[field.key] = `${field.label} maksimal 100 karakter.`;
        continue;
      }

      if (field.type === "select") {
        const allowed = field.options?.some(
          (option) => option.value === value,
        );
        if (!allowed) {
          errors[field.key] = `${field.label} tidak valid.`;
          continue;
        }
      }

      if (field.type === "number" && !/^[0-9]+$/.test(value)) {
        errors[field.key] = `${field.label} hanya boleh berisi angka.`;
        continue;
      }

      const regexError = getRegexError(field, value);
      if (regexError) errors[field.key] = regexError;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function validateContactStep() {
    const errors: Record<string, string> = {};
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();

    if (!trimmedPhone) {
      errors.phone = "Nomor WhatsApp wajib diisi.";
    } else if (!isValidPhone(trimmedPhone)) {
      errors.phone = "Contoh format: 081234567890 atau +6281234567890.";
    }

    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = "Format email tidak valid.";
    }

    setContactErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function goNext() {
    setSubmitError(null);

    if (step === 1 && !validateAccountStep()) return;
    if (step === 2 && !selectedProduct) {
      setSubmitError("Pilih nominal top up terlebih dahulu.");
      return;
    }
    if (step === 3 && !validateContactStep()) return;

    setStep((current) => (current < 4 ? ((current + 1) as Step) : current));
    scrollToTop();
  }

  function goBack() {
    setSubmitError(null);
    setStep((current) => (current > 1 ? ((current - 1) as Step) : current));
    scrollToTop();
  }

  async function handleSubmit() {
    if (submittingRef.current) return;

    setSubmitError(null);

    if (!selectedProduct) {
      setStep(2);
      setSubmitError("Pilih nominal top up terlebih dahulu.");
      return;
    }

    if (!validateAccountStep()) {
      setStep(1);
      return;
    }

    if (!validateContactStep()) {
      setStep(3);
      return;
    }

    if (TURNSTILE_ENABLED && !turnstileToken) {
      setSubmitError(
        "Selesaikan verifikasi keamanan terlebih dahulu, lalu coba lagi.",
      );
      return;
    }

    const normalizedPhone = normalizePhone(phone);
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedTarget = Object.fromEntries(
      fields.map((field) => [field.key, (targetData[field.key] ?? "").trim()]),
    );

    const signature = JSON.stringify({
      productId: selectedProduct.id,
      target: normalizedTarget,
      phone: normalizedPhone,
      email: normalizedEmail,
    });

    if (signature !== idempotencySignatureRef.current) {
      idempotencySignatureRef.current = signature;
      idempotencyRef.current = createIdempotencyKey();
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProduct.id,
          targetData: normalizedTarget,
          contactPhone: normalizedPhone,
          contactEmail: normalizedEmail,
          idempotencyKey: idempotencyRef.current,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as OrderApiResponse;

      if (!response.ok || !data.orderCode) {
        const serverFields = data.fieldErrors ?? {};
        const targetFieldKeys = new Set(fields.map((field) => field.key));
        const nextFieldErrors: Record<string, string> = {};
        const nextContactErrors: Record<string, string> = {};

        for (const [key, message] of Object.entries(serverFields)) {
          const cleanKey = key.startsWith("targetData.")
            ? key.slice("targetData.".length)
            : key;

          if (targetFieldKeys.has(cleanKey)) {
            nextFieldErrors[cleanKey] = message;
          } else if (cleanKey === "contactPhone") {
            nextContactErrors.phone = message;
          } else if (cleanKey === "contactEmail") {
            nextContactErrors.email = message;
          }
        }

        if (Object.keys(nextFieldErrors).length > 0) {
          setFieldErrors(nextFieldErrors);
          setStep(1);
        }
        if (Object.keys(nextContactErrors).length > 0) {
          setContactErrors(nextContactErrors);
          setStep(3);
        }

        setSubmitError(
          data.error ??
            "Pesanan belum berhasil dibuat. Periksa data lalu coba lagi.",
        );
        setTurnstileToken("");
        setTurnstileReset((value) => value + 1);
        return;
      }

      router.push(`/bayar/${encodeURIComponent(data.orderCode)}`);
    } catch {
      setSubmitError(
        "Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.",
      );
      setTurnstileToken("");
      setTurnstileReset((value) => value + 1);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const stepDone = (target: Step) => step > target;
  const primaryLabel = step === 4 ? "Beli Sekarang" : "Lanjut";

  return (
    <div ref={topRef} className="scroll-mt-24">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (step < 4) {
            goNext();
          } else {
            void handleSubmit();
          }
        }}
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
          <div className="card-surface p-4 sm:p-6">
            <StepHeader current={step} />

            <div className="mt-6">
              {step === 1 ? (
                <section aria-labelledby="step-akun">
                  <h2 id="step-akun" className="text-xl">
                    Masukkan data akun
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Data akun dipakai untuk mengirim item. Pastikan penulisannya
                    benar.
                  </p>

                  {fields.length === 0 ? (
                    <Alert tone="info" className="mt-5">
                      Game ini tidak memerlukan data akun tambahan.
                    </Alert>
                  ) : (
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      {fields.map((field) =>
                        field.type === "select" ? (
                          <Select
                            key={field.id}
                            label={field.label}
                            required={field.required}
                            value={targetData[field.key] ?? ""}
                            error={fieldErrors[field.key]}
                            options={field.options ?? []}
                            placeholder={`Pilih ${field.label.toLowerCase()}`}
                            onChange={(event) => {
                              setTargetData((current) => ({
                                ...current,
                                [field.key]: event.target.value,
                              }));
                              setFieldErrors((current) => {
                                if (!current[field.key]) return current;
                                const next = { ...current };
                                delete next[field.key];
                                return next;
                              });
                            }}
                          />
                        ) : (
                          <Input
                            key={field.id}
                            label={field.label}
                            required={field.required}
                            value={targetData[field.key] ?? ""}
                            error={fieldErrors[field.key]}
                            inputMode={
                              field.type === "number" ? "numeric" : "text"
                            }
                            autoComplete="off"
                            maxLength={100}
                            placeholder={`Masukkan ${field.label}`}
                            onChange={(event) => {
                              setTargetData((current) => ({
                                ...current,
                                [field.key]: event.target.value,
                              }));
                              setFieldErrors((current) => {
                                if (!current[field.key]) return current;
                                const next = { ...current };
                                delete next[field.key];
                                return next;
                              });
                            }}
                          />
                        ),
                      )}
                    </div>
                  )}

                  <Alert tone="warning" className="mt-5">
                    Item dikirim ke akun sesuai data di atas. Kesalahan User ID
                    atau Zone ID bukan tanggung jawab toko.
                  </Alert>
                </section>
              ) : null}

              {step === 2 ? (
                <section aria-labelledby="step-nominal">
                  <h2 id="step-nominal" className="text-xl">
                    Pilih nominal
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Harga sudah final dan dihitung otomatis oleh server.
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {products.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        selected={product.id === productId}
                        onSelect={(selected) => {
                          setProductId(selected.id);
                          setSubmitError(null);
                        }}
                      />
                    ))}
                  </div>

                  {products.length === 0 ? (
                    <Alert tone="warning" className="mt-5">
                      Belum ada nominal tersedia untuk game ini.
                    </Alert>
                  ) : null}
                </section>
              ) : null}

              {step === 3 ? (
                <section aria-labelledby="step-kontak">
                  <h2 id="step-kontak" className="text-xl">
                    Kontak untuk notifikasi
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Kode pesanan dan status top up dikirim ke WhatsApp ini.
                  </p>

                  <div className="mt-5 max-w-lg space-y-4">
                    <Input
                      label="Nomor WhatsApp"
                      required
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      error={contactErrors.phone}
                      hint="Contoh: 081234567890"
                      placeholder="081234567890"
                      maxLength={20}
                      onChange={(event) => {
                        setPhone(event.target.value);
                        setContactErrors((current) => {
                          if (!current.phone) return current;
                          const next = { ...current };
                          delete next.phone;
                          return next;
                        });
                      }}
                    />

                    <Input
                      label="Email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={email}
                      error={contactErrors.email}
                      hint="Untuk salinan bukti pesanan. Boleh dikosongkan."
                      placeholder="nama@email.com"
                      maxLength={254}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setContactErrors((current) => {
                          if (!current.email) return current;
                          const next = { ...current };
                          delete next.email;
                          return next;
                        });
                      }}
                    />
                  </div>

                  <p className="mt-5 text-xs text-muted">
                    Dengan melanjutkan, kamu menyetujui{" "}
                    <Link href="/syarat" className="text-neon hover:underline">
                      Syarat & Ketentuan
                    </Link>{" "}
                    dan{" "}
                    <Link href="/privasi" className="text-neon hover:underline">
                      Kebijakan Privasi
                    </Link>
                    .
                  </p>
                </section>
              ) : null}

              {step === 4 ? (
                <section aria-labelledby="step-ringkasan">
                  <h2 id="step-ringkasan" className="text-xl">
                    Periksa pesanan
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Pastikan semua data sudah benar sebelum membayar.
                  </p>

                  <dl className="mt-5 divide-y divide-line rounded-[var(--radius-control)] border border-line bg-surface-2/50 text-sm">
                    <div className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-muted">Game</dt>
                      <dd className="text-right font-medium text-ink">
                        {game.name}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-muted">Nominal</dt>
                      <dd className="text-right font-medium text-ink">
                        {selectedProduct?.name ?? "-"}
                      </dd>
                    </div>
                    {fields.map((field) => (
                      <div
                        key={field.id}
                        className="flex justify-between gap-4 px-4 py-3"
                      >
                        <dt className="text-muted">{field.label}</dt>
                        <dd className="max-w-[60%] break-words text-right font-medium text-ink">
                          {targetData[field.key] || "-"}
                        </dd>
                      </div>
                    ))}
                    <div className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-muted">WhatsApp</dt>
                      <dd className="text-right font-medium text-ink">
                        {phone}
                      </dd>
                    </div>
                    {email ? (
                      <div className="flex justify-between gap-4 px-4 py-3">
                        <dt className="text-muted">Email</dt>
                        <dd className="max-w-[60%] break-all text-right font-medium text-ink">
                          {email}
                        </dd>
                      </div>
                    ) : null}
                    <div className="flex justify-between gap-4 px-4 py-3 text-base">
                      <dt className="font-semibold text-ink">Total</dt>
                      <dd className="text-right font-bold text-neon">
                        {formatIDR(total)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 rounded-[var(--radius-control)] border border-warning/30 bg-warning/10 px-4 py-3 text-xs text-muted">
                    <p className="flex items-center gap-2 font-semibold text-warning">
                      <ZapIcon width={15} height={15} />
                      Pesanan kedaluwarsa dalam {paymentExpiryMinutes} menit
                    </p>
                    <p className="mt-1">
                      Pilih metode pembayaran di halaman berikutnya. Item
                      diproses otomatis setelah pembayaran terverifikasi.
                    </p>
                  </div>

                  <div className="mt-5">
                    <Turnstile
                      onToken={handleTurnstileToken}
                      resetSignal={turnstileReset}
                    />
                  </div>

                  {submitError ? (
                    <Alert tone="danger" className="mt-4">
                      {submitError}
                    </Alert>
                  ) : null}
                </section>
              ) : null}
            </div>

            {submitError && step !== 4 ? (
              <Alert tone="danger" className="mt-4">
                {submitError}
              </Alert>
            ) : null}

            <div className="mt-6 hidden items-center justify-between gap-3 border-t border-line pt-5 sm:flex">
              <Button
                variant="ghost"
                onClick={goBack}
                className={cn(step === 1 && "invisible")}
                disabled={submitting}
              >
                <ChevronLeftIcon width={16} height={16} />
                Kembali
              </Button>

              {step < 4 ? (
                <Button onClick={goNext} disabled={submitting}>
                  {primaryLabel}
                </Button>
              ) : (
                <Button
                  type="submit"
                  loading={submitting}
                >
                  Beli Sekarang
                </Button>
              )}
            </div>
          </div>

          <aside className="hidden lg:block">
            <div className="card-surface sticky top-24 overflow-hidden">
              <div className="flex items-center gap-3 border-b border-line p-4">
                <div className="size-14 shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-line">
                  <GameArtwork
                    src={game.image_url}
                    alt={game.name}
                    className="size-full"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {game.name}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {game.publisher ?? "Game digital"}
                  </p>
                </div>
              </div>

              <div className="space-y-4 p-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted">
                    Nominal
                  </p>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {selectedProduct?.name ?? "Belum dipilih"}
                  </p>
                </div>

                <div className="space-y-2">
                  <SummaryRow done={stepDone(1)} label="Data akun" />
                  <SummaryRow
                    done={stepDone(2)}
                    label={
                      selectedProduct
                        ? selectedProduct.name
                        : "Pilih nominal"
                    }
                  />
                  <SummaryRow done={stepDone(3)} label="Kontak WhatsApp" />
                  <SummaryRow done={stepDone(4)} label="Pembayaran" />
                </div>

                <div className="flex items-end justify-between gap-3 border-t border-line pt-4">
                  <span className="text-sm text-muted">Total</span>
                  <span className="font-display text-xl font-bold text-neon">
                    {formatIDR(total)}
                  </span>
                </div>

                <div className="flex items-start gap-2 rounded-[var(--radius-control)] bg-surface-2/60 p-3 text-[11px] text-muted">
                  <ShieldIcon
                    width={16}
                    height={16}
                    className="mt-0.5 shrink-0 text-success"
                  />
                  Harga dihitung di server. Pembayaran diverifikasi sebelum
                  pesanan diproses.
                </div>
              </div>
            </div>
          </aside>
        </div>
      </form>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted">
              {step === 4 ? "Total pembayaran" : `Langkah ${step} dari 4`}
            </p>
            <p className="truncate font-display text-lg font-bold text-neon">
              {step === 4 ? formatIDR(total) : selectedProduct?.name ?? "—"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {step > 1 ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={goBack}
                disabled={submitting}
                aria-label="Kembali ke langkah sebelumnya"
              >
                <ChevronLeftIcon width={18} height={18} />
              </Button>
            ) : null}

            {step < 4 ? (
              <Button onClick={goNext} disabled={submitting}>
                Lanjut
              </Button>
            ) : (
              <Button onClick={() => void handleSubmit()} loading={submitting}>
                Beli
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-full border",
          done
            ? "border-success/40 bg-success/15 text-success"
            : "border-line bg-surface-2 text-muted",
        )}
      >
        {done ? <CheckIcon width={12} height={12} /> : <GamepadIcon width={11} height={11} />}
      </span>
      <span className={done ? "text-ink" : "text-muted"}>{label}</span>
    </div>
  );
}
