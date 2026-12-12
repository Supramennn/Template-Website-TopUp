import type {
  SupplierAdapter,
  SupplierCallback,
  SupplierOrderRequest,
  SupplierOrderResult,
} from "../types";

type MockOutcome = "success" | "pending" | "failed";

function getOutcome(): MockOutcome {
  const value = (process.env.SUPPLIER_MOCK_OUTCOME ?? "success")
    .trim()
    .toLowerCase();

  return value === "pending" || value === "failed" ? value : "success";
}

/**
 * Adapter mock untuk development dan uji alur end-to-end tanpa supplier
 * sungguhan. JANGAN dipakai di production (lihat lib/supplier/index.ts).
 */
export class MockSupplierAdapter implements SupplierAdapter {
  name = "mock";

  async createOrder(
    request: SupplierOrderRequest,
  ): Promise<SupplierOrderResult> {
    const outcome = getOutcome();
    const supplierSn = `MOCK-${request.refId.replace(/^TRX-/, "")}`;

    if (outcome === "failed") {
      return {
        status: "failed",
        message: "Mock supplier: order gagal diproses.",
      };
    }

    if (outcome === "pending") {
      return {
        status: "pending",
        message: "Mock supplier: order masih diproses.",
      };
    }

    return {
      status: "success",
      supplierSn,
      message: "Mock supplier: item terkirim.",
    };
  }

  async checkStatus(refId: string): Promise<SupplierOrderResult> {
    // Callback dan cron dianggap menyelesaikan order yang pending.
    return {
      status: "success",
      supplierSn: `MOCK-${refId.replace(/^TRX-/, "")}`,
      message: "Mock supplier: status sukses.",
    };
  }

  async parseCallback(): Promise<SupplierCallback | null> {
    // Mock tidak mengirim callback; alur cron yang menyelesaikan order.
    return null;
  }
}
