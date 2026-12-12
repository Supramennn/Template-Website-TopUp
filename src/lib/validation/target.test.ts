import { describe, expect, it } from "vitest";

import type { GameField } from "@/lib/game-fields";
import {
  InvalidFieldConfigurationError,
  validateTargetData,
} from "@/lib/validation/target";

function field(overrides: Partial<GameField>): GameField {
  return {
    id: "field-1",
    game_id: "game-1",
    key: "userId",
    label: "User ID",
    type: "text",
    required: true,
    regex: null,
    options: null,
    sort_order: 0,
    ...overrides,
  };
}

describe("validateTargetData", () => {
  it("mengambil nilai yang valid dan hanya menyimpan key terdaftar", () => {
    const result = validateTargetData(
      [field({}), field({ key: "zoneId", label: "Zone ID", required: false })],
      { userId: " 12345 ", zoneId: "678", lain: "diabaikan" },
    );

    expect(result).toEqual({
      success: true,
      data: { userId: "12345", zoneId: "678" },
    });
  });

  it("menolak field wajib yang kosong", () => {
    const result = validateTargetData([field({})], {});

    expect(result).toEqual({
      success: false,
      errors: { userId: "User ID wajib diisi." },
    });
  });

  it("memvalidasi tipe angka, batas panjang, dan regex", () => {
    const result = validateTargetData(
      [
        field({ key: "nominal", label: "Nominal", type: "number" }),
        field({ key: "panjang", label: "Panjang" }),
        field({ key: "server", label: "Server", regex: "^[0-9]{3}$" }),
      ],
      {
        nominal: "12a",
        panjang: "x".repeat(101),
        server: "12",
      },
    );

    expect(result).toEqual({
      success: false,
      errors: {
        nominal: "Nominal hanya boleh berisi angka.",
        panjang: "Panjang maksimal 100 karakter.",
        server: "Format Server tidak valid.",
      },
    });
  });

  it("hanya menerima opsi select yang terdaftar", () => {
    const fields = [
      field({
        key: "metode",
        label: "Metode",
        type: "select",
        options: [{ label: "Otomatis", value: "auto" }],
      }),
    ];

    expect(validateTargetData(fields, { metode: "manual" })).toEqual({
      success: false,
      errors: { metode: "Metode tidak valid." },
    });
    expect(validateTargetData(fields, { metode: "auto" })).toEqual({
      success: true,
      data: { metode: "auto" },
    });
  });

  it("melempar error konfigurasi jika regex field tidak valid", () => {
    expect(() =>
      validateTargetData([field({ regex: "(" })], { userId: "123" }),
    ).toThrow(InvalidFieldConfigurationError);
  });
});
