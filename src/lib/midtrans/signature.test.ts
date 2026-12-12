import { describe, expect, it } from "vitest";

import {
  createMidtransSignature,
  isMidtransSignatureValid,
} from "@/lib/midtrans/signature";

const payload = {
  orderId: "TRX-TEST123",
  statusCode: "200",
  grossAmount: "22000.00",
  serverKey: "SB-Mid-server-test",
};

const expectedSignature =
  "347d1757b47537144f7515eb7de0b3e0a2f6705274396de85cde4c135d0bd48524c02856bc7d8f0245a57b403e1601b4590c9b9bb74e02604bfaf01c65d5b1f2";

describe("signature notifikasi Midtrans", () => {
  it("menghitung SHA512 dari order_id + status_code + gross_amount + ServerKey", () => {
    expect(createMidtransSignature(payload)).toBe(expectedSignature);
  });

  it("menerima signature yang benar tanpa membedakan huruf besar/kecil", () => {
    expect(
      isMidtransSignatureValid({
        ...payload,
        signatureKey: expectedSignature.toUpperCase(),
      }),
    ).toBe(true);
  });

  it("menolak signature yang salah, pendek, atau bukan hex", () => {
    expect(
      isMidtransSignatureValid({
        ...payload,
        signatureKey: expectedSignature.replace(/.$/, "0"),
      }),
    ).toBe(false);
    expect(
      isMidtransSignatureValid({ ...payload, signatureKey: "abc" }),
    ).toBe(false);
    expect(
      isMidtransSignatureValid({
        ...payload,
        signatureKey: expectedSignature.replace(/^./, "z"),
      }),
    ).toBe(false);
  });

  it("menolak signature jika nominal atau ServerKey berbeda", () => {
    expect(
      isMidtransSignatureValid({
        ...payload,
        grossAmount: "22001.00",
        signatureKey: expectedSignature,
      }),
    ).toBe(false);
    expect(
      isMidtransSignatureValid({
        ...payload,
        serverKey: "SB-Mid-server-lain",
        signatureKey: expectedSignature,
      }),
    ).toBe(false);
  });
});
