import { describe, expect, it } from "vitest";

import { computeSellPrice, computeTotals, type MarginType } from "@/lib/pricing";

describe("computeSellPrice", () => {
  it("menghitung margin persen dan membulatkan ke rupiah", () => {
    expect(computeSellPrice(10_000, "percent", 12)).toBe(11_200);
    expect(computeSellPrice(9_999, "percent", 10)).toBe(10_999);
  });

  it("menghitung margin nominal", () => {
    expect(computeSellPrice(10_000, "flat", 2_500)).toBe(12_500);
  });

  it("mempertahankan harga modal saat margin nol", () => {
    expect(computeSellPrice(10_000, "percent", 0)).toBe(10_000);
  });

  it("menolak harga atau margin yang bukan integer rupiah", () => {
    expect(() => computeSellPrice(10_000.5, "flat", 1_000)).toThrow();
    expect(() => computeSellPrice(10_000, "flat", -1)).toThrow();
    expect(() => computeSellPrice(10_000, "percent", 12.5)).toThrow();
    expect(() =>
      computeSellPrice(10_000, "lain" as MarginType, 1_000),
    ).toThrow();
  });
});

describe("computeTotals", () => {
  it("menjumlahkan subtotal, diskon, dan biaya", () => {
    expect(
      computeTotals({ subtotal: 50_000, discount: 5_000, fee: 2_500 }),
    ).toEqual({
      subtotal: 50_000,
      discount: 5_000,
      fee: 2_500,
      total: 47_500,
    });
  });

  it("memakai nol untuk diskon dan biaya yang tidak diisi", () => {
    expect(computeTotals({ subtotal: 20_000 })).toEqual({
      subtotal: 20_000,
      discount: 0,
      fee: 0,
      total: 20_000,
    });
  });

  it("menolak diskon melebihi subtotal dan nilai negatif", () => {
    expect(() =>
      computeTotals({ subtotal: 10_000, discount: 10_001 }),
    ).toThrow();
    expect(() => computeTotals({ subtotal: -1 })).toThrow();
    expect(() => computeTotals({ subtotal: 10_000, fee: 1.5 })).toThrow();
  });
});
