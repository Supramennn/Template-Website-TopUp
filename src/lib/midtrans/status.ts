import "server-only";

import { getMidtransAuthorization, getMidtransConfig } from "./config";

export interface MidtransTransactionStatus {
  transaction_status: string;
  fraud_status?: string;
  status_code: string;
  status_message?: string;
  gross_amount: string | number;
  payment_type?: string;
  transaction_id?: string;
  transaction_time?: string;
  settlement_time?: string;
  order_id?: string;
}

export class MidtransStatusError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "MidtransStatusError";
    this.status = status;
  }
}

/**
 * Konfirmasi ulang status ke API Midtrans sebelum fulfillment.
 * Jangan pernah memproses order hanya berdasarkan isi webhook.
 */
export async function fetchMidtransStatus(
  orderCode: string,
): Promise<MidtransTransactionStatus> {
  const { serverKey, apiBaseUrl } = getMidtransConfig();

  const response = await fetch(
    `${apiBaseUrl}/v2/${encodeURIComponent(orderCode)}/status`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: getMidtransAuthorization(serverKey),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    },
  );

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    console.error("Midtrans status API gagal.", {
      orderCode,
      status: response.status,
      body: text.slice(0, 200),
    });
    throw new MidtransStatusError("MIDTRANS_STATUS_FAILED", response.status);
  }

  return (await response.json()) as MidtransTransactionStatus;
}
