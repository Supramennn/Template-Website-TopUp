import { describe, expect, it } from "vitest";

import { formatIDR, maskEmail, maskPhone, toWhatsAppNumber } from "@/lib/format";
import { createOrderCode } from "@/lib/orders/code";
import { parseGameFieldOptions } from "@/lib/game-fields";

describe("format", () => {
  it("memformat rupiah tanpa desimal", () => {
    expect(formatIDR(22_000)).toMatch(/22\.000/);
  });

  it("menyamarkan nomor telepon dan email", () => {
    expect(maskPhone("081234567890")).toBe("081••••890");
    expect(maskEmail("pembeli@example.com")).toBe("pe••••@example.com");
    expect(maskEmail("bukan-email")).toBe("••••");
  });

  it("mengubah nomor lokal menjadi format WhatsApp", () => {
    expect(toWhatsAppNumber("0812-3456-7890")).toBe("6281234567890");
    expect(toWhatsAppNumber("+62 812 3456 7890")).toBe("6281234567890");
  });
});

describe("createOrderCode", () => {
  it("membuat kode acak dengan format TRX-", () => {
    const code = createOrderCode();

    expect(code).toMatch(/^TRX-[A-HJ-NP-Z2-9]{14}$/);
    expect(createOrderCode()).not.toBe(code);
  });
});

describe("parseGameFieldOptions", () => {
  it("menerima opsi string maupun objek label/value", () => {
    expect(parseGameFieldOptions(["Otomatis", { label: "Manual", value: "manual" }])).toEqual([
      { label: "Otomatis", value: "Otomatis" },
      { label: "Manual", value: "manual" },
    ]);
  });

  it("mengembalikan null untuk data kosong atau bukan array", () => {
    expect(parseGameFieldOptions(null)).toBeNull();
    expect(parseGameFieldOptions([])).toBeNull();
  });
});
