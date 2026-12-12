import { describe, expect, it } from "vitest";

import { checkoutSchema, zodFieldErrors } from "@/lib/validation/checkout";

const validInput = {
  productId: "8d6f5b1e-4a2c-4f7d-9b3e-1c2d3e4f5a6b",
  targetData: { userId: "12345" },
  contactPhone: "0812-3456-7890",
  contactEmail: "Pembeli@Example.com",
  idempotencyKey: "6f1c2b3a-4d5e-4f6a-8b9c-0d1e2f3a4b5c",
};

describe("checkoutSchema", () => {
  it("menormalisasi nomor WhatsApp dan email", () => {
    const result = checkoutSchema.parse(validInput);

    expect(result.contactPhone).toBe("6281234567890");
    expect(result.contactEmail).toBe("pembeli@example.com");
  });

  it("mengizinkan email kosong", () => {
    const result = checkoutSchema.parse({ ...validInput, contactEmail: "" });

    expect(result.contactEmail).toBe("");
  });

  it("menolak produk, idempotency key, dan nomor yang tidak valid", () => {
    const result = checkoutSchema.safeParse({
      ...validInput,
      productId: "bukan-uuid",
      idempotencyKey: "bukan-uuid",
      contactPhone: "123",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(zodFieldErrors(result.error)).toMatchObject({
        productId: expect.any(String),
        idempotencyKey: expect.any(String),
        contactPhone: expect.any(String),
      });
    }
  });
});
