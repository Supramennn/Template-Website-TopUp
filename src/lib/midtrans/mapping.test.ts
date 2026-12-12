import { describe, expect, it } from "vitest";

import {
  getMidtransOrderEffect,
  isPaidMidtransStatus,
  parseMidtransAmount,
} from "@/lib/midtrans/mapping";

describe("getMidtransOrderEffect", () => {
  it("menandai settlement dan capture yang diterima sebagai paid", () => {
    expect(getMidtransOrderEffect({ transactionStatus: "settlement" })).toBe(
      "paid",
    );
    expect(
      getMidtransOrderEffect({
        transactionStatus: "capture",
        fraudStatus: "accept",
      }),
    ).toBe("paid");
    expect(
      isPaidMidtransStatus({
        transactionStatus: "capture",
        fraudStatus: "accept",
      }),
    ).toBe(true);
  });

  it("menahan capture yang masih challenge untuk tinjauan admin", () => {
    expect(
      getMidtransOrderEffect({
        transactionStatus: "capture",
        fraudStatus: "challenge",
      }),
    ).toBe("review");
  });

  it("membiarkan order tetap pending untuk status yang belum final", () => {
    expect(getMidtransOrderEffect({ transactionStatus: "pending" })).toBe(
      "pending",
    );
    expect(getMidtransOrderEffect({ transactionStatus: "failure" })).toBe(
      "pending",
    );
  });

  it("menandai expire, cancel, dan deny sebagai expired", () => {
    for (const status of ["expire", "cancel", "deny"]) {
      expect(getMidtransOrderEffect({ transactionStatus: status })).toBe(
        "expired",
      );
    }
  });

  it("mengabaikan status yang tidak dikenal dan refund", () => {
    expect(getMidtransOrderEffect({ transactionStatus: "refund" })).toBe(
      "ignore",
    );
    expect(getMidtransOrderEffect({ transactionStatus: "aneh" })).toBe(
      "ignore",
    );
  });
});

describe("parseMidtransAmount", () => {
  it("menerima nominal rupiah dengan dua desimal nol", () => {
    expect(parseMidtransAmount("22000.00")).toBe(22_000);
    expect(parseMidtransAmount("22000")).toBe(22_000);
    expect(parseMidtransAmount(22_000)).toBe(22_000);
  });

  it("menolak desimal pecahan, negatif, dan format lain", () => {
    expect(parseMidtransAmount("22000.50")).toBeNull();
    expect(parseMidtransAmount("-1")).toBeNull();
    expect(parseMidtransAmount("2.2e4")).toBeNull();
    expect(parseMidtransAmount(-1)).toBeNull();
    expect(parseMidtransAmount(1.5)).toBeNull();
  });
});
