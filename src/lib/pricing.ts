export type MarginType = "percent" | "flat";

export interface OrderTotals {
  subtotal: number;
  discount: number;
  fee: number;
  total: number;
}

function assertRupiah(value: number, label: string) {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${label} harus berupa integer rupiah >= 0.`);
  }
}

export function computeSellPrice(
  basePrice: number,
  marginType: MarginType,
  marginValue: number,
) {
  assertRupiah(basePrice, "Harga modal");
  assertRupiah(marginValue, "Margin");

  if (marginType !== "percent" && marginType !== "flat") {
    throw new Error("Tipe margin tidak valid.");
  }

  const rawPrice =
    marginType === "percent"
      ? basePrice * (1 + marginValue / 100)
      : basePrice + marginValue;

  return Math.max(basePrice, Math.round(rawPrice));
}

export function computeTotals(input: {
  subtotal: number;
  discount?: number;
  fee?: number;
}): OrderTotals {
  const subtotal = input.subtotal;
  const discount = input.discount ?? 0;
  const fee = input.fee ?? 0;

  assertRupiah(subtotal, "Subtotal");
  assertRupiah(discount, "Diskon");
  assertRupiah(fee, "Biaya");

  if (discount > subtotal) {
    throw new Error("Diskon tidak boleh melebihi subtotal.");
  }

  return {
    subtotal,
    discount,
    fee,
    total: subtotal - discount + fee,
  };
}
