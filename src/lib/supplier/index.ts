import "server-only";

import { MockSupplierAdapter } from "./adapters/mock";
import type { SupplierAdapter } from "./types";

export class SupplierConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupplierConfigError";
  }
}

const mockAdapter = new MockSupplierAdapter();

const adapters: Record<string, SupplierAdapter> = {
  mock: mockAdapter,
};

// TODO(konfirmasi): daftarkan adapter supplier sebenarnya setelah vendor
// dipilih (mis. `adapters/betron.ts`), termasuk verifikasi callback resminya.

/**
 * Adapter dipilih lewat SUPPLIER_ADAPTER. Di production, adapter mock ditolak
 * agar order tidak pernah ditandai sukses tanpa benar-benar dikirim.
 */
export function getSupplierAdapter(): SupplierAdapter {
  const name = (process.env.SUPPLIER_ADAPTER ?? "mock").trim().toLowerCase();

  if (name === "mock" && process.env.NODE_ENV === "production") {
    throw new SupplierConfigError(
      "SUPPLIER_ADAPTER mock tidak boleh dipakai di production.",
    );
  }

  const adapter = adapters[name];

  if (!adapter) {
    throw new SupplierConfigError(
      `Adapter supplier "${name}" belum tersedia di lib/supplier/adapters.`,
    );
  }

  return adapter;
}

export type {
  SupplierAdapter,
  SupplierCallback,
  SupplierOrderRequest,
  SupplierOrderResult,
} from "./types";
