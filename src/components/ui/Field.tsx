"use client";

import { forwardRef, useId } from "react";
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
} from "react";

import { cn } from "@/lib/cn";

const fieldBase =
  "min-h-11 w-full rounded-[var(--radius-control)] border bg-surface-2 px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-[var(--neon)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--neon)_25%,transparent)] disabled:cursor-not-allowed disabled:opacity-60";

type FieldShellProps = {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
};

function FieldShell({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: FieldShellProps) {
  const errorId = `${htmlFor}-error`;
  const hintId = `${htmlFor}-hint`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
        {label}
        {required ? (
          <span className="ml-1 text-danger" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="ml-1 text-xs font-normal text-muted">(opsional)</span>
        )}
      </label>
      {children}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input(
    { label, error, hint, required, className, wrapperClassName, id, ...props },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id ?? props.name ?? generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;

    return (
      <div className={wrapperClassName}>
        <FieldShell
          label={label}
          htmlFor={inputId}
          error={error}
          hint={hint}
          required={required}
        >
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={
              error ? errorId : hint ? hintId : undefined
            }
            className={cn(
              fieldBase,
              error ? "border-danger" : "border-line",
              className,
            )}
            {...props}
          />
        </FieldShell>
      </div>
    );
  },
);

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string;
  hint?: string;
  options: Array<{ label: string; value: string }>;
  placeholder?: string;
  wrapperClassName?: string;
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    {
      label,
      error,
      hint,
      options,
      placeholder,
      required,
      className,
      wrapperClassName,
      id,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const selectId = id ?? props.name ?? generatedId;

    return (
      <div className={wrapperClassName}>
        <FieldShell
          label={label}
          htmlFor={selectId}
          error={error}
          hint={hint}
          required={required}
        >
          <select
            ref={ref}
            id={selectId}
            required={required}
            aria-invalid={error ? true : undefined}
            className={cn(
              fieldBase,
              "appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-10",
              error ? "border-danger" : "border-line",
              className,
            )}
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238FA3C7' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
            }}
            {...props}
          >
            {placeholder ? <option value="">{placeholder}</option> : null}
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FieldShell>
      </div>
    );
  },
);
