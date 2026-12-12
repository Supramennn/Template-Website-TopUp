import type {
  SupplierAdapter,
  SupplierCallback,
  SupplierOrderRequest,
  SupplierOrderResult,
  SupplierProduct,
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

  async listProducts(): Promise<SupplierProduct[]> {
    return [
      {
        sku: "MOCK-MLBB-86",
        name: "86 Diamond",
        price: 20000,
        isActive: true,
      },
      {
        sku: "MOCK-FF-70",
        name: "70 Diamond",
        price: 10000,
        isActive: true,
      },
    ];
  }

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
