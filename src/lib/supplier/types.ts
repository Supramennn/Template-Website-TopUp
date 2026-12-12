export interface SupplierOrderRequest {
  /** Selalu sama dengan order_code, mencegah item ganda di supplier. */
  refId: string;
  sku: string;
  target: Record<string, string>;
}

export type SupplierOrderResult =
  | {
      status: "success";
      supplierSn?: string;
      message?: string;
      raw?: unknown;
    }
  | {
      status: "pending";
      message?: string;
      raw?: unknown;
    }
  | {
      status: "failed";
      message: string;
      raw?: unknown;
    };

export interface SupplierProduct {
  sku: string;
  name: string;
  price: number;
  isActive: boolean;
}

export interface SupplierBalance {
  ok: boolean;
  balance?: number;
  message?: string;
}

export interface SupplierCallback {
  refId: string;
  result: SupplierOrderResult;
}

/**
 * Semua supplier wajib mengikuti interface ini agar inti aplikasi tidak
 * bergantung pada satu vendor. Implementasi baru cukup ditambahkan di
 * `lib/supplier/adapters` lalu didaftarkan di `index.ts`.
 */
export interface SupplierAdapter {
  name: string;
  checkBalance?(): Promise<SupplierBalance>;
  listProducts?(): Promise<SupplierProduct[]>;
  validateAccount?(
    target: Record<string, string>,
  ): Promise<{ valid: boolean; message?: string }>;
  createOrder(request: SupplierOrderRequest): Promise<SupplierOrderResult>;
  checkStatus(refId: string): Promise<SupplierOrderResult>;
  parseCallback(request: Request): Promise<SupplierCallback | null>;
}
