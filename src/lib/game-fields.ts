export interface GameFieldOption {
  label: string;
  value: string;
}

export type GameFieldType = "text" | "number" | "select";

export interface GameField {
  id: string;
  game_id: string;
  key: string;
  label: string;
  type: GameFieldType;
  required: boolean;
  regex: string | null;
  options: GameFieldOption[] | null;
  sort_order: number;
}

/**
 * Opsi field disimpan sebagai jsonb. Format yang didukung:
 * [{ "label": "...", "value": "..." }] atau ["nilai1", "nilai2"].
 */
export function parseGameFieldOptions(value: unknown): GameFieldOption[] | null {
  if (!Array.isArray(value)) return null;

  const options: GameFieldOption[] = [];

  for (const item of value) {
    if (typeof item === "string" && item.trim()) {
      options.push({ label: item, value: item });
      continue;
    }

    if (
      item &&
      typeof item === "object" &&
      "label" in item &&
      "value" in item
    ) {
      const label = String(item.label).trim();
      const optionValue = String(item.value).trim();
      if (label && optionValue) {
        options.push({ label, value: optionValue });
      }
    }
  }

  return options.length > 0 ? options : null;
}
