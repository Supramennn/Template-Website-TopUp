import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Signature notifikasi Midtrans:
 * SHA512(order_id + status_code + gross_amount + ServerKey)
 */
export function createMidtransSignature({
  orderId,
  statusCode,
  grossAmount,
  serverKey,
}: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
}) {
  return createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");
}

export function isMidtransSignatureValid({
  orderId,
  statusCode,
  grossAmount,
  signatureKey,
  serverKey,
}: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
  serverKey: string;
}) {
  const received = signatureKey.trim().toLowerCase();

  if (!/^[0-9a-f]{128}$/.test(received)) return false;

  const expected = createMidtransSignature({
    orderId,
    statusCode,
    grossAmount,
    serverKey,
  });

  return timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(received, "hex"),
  );
}
