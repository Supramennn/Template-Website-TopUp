import type { GameField } from "@/lib/game-fields";

export class InvalidFieldConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidFieldConfigurationError";
  }
}

export type TargetValidationResult =
  | { success: true; data: Record<string, string> }
  | { success: false; errors: Record<string, string> };

/**
 * Validasi data akun game berdasarkan konfigurasi game_fields.
 * Hanya key yang terdaftar yang disimpan.
 */
export function validateTargetData(
  fields: GameField[],
  input: Record<string, string>,
): TargetValidationResult {
  const data: Record<string, string> = {};
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const rawValue = input[field.key];
    const value = typeof rawValue === "string" ? rawValue.trim() : "";

    if (!value) {
      if (field.required) {
        errors[field.key] = `${field.label} wajib diisi.`;
      }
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

    if (field.regex) {
      let pattern: RegExp;

      try {
        pattern = new RegExp(field.regex);
      } catch {
        throw new InvalidFieldConfigurationError(
          `Regex untuk field ${field.key} tidak valid.`,
        );
      }

      if (!pattern.test(value)) {
        errors[field.key] = `Format ${field.label} tidak valid.`;
        continue;
      }
    }

    data[field.key] = value;
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return { success: true, data };
}
