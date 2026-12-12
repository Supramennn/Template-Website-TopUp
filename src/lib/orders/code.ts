import { randomInt } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Kode pesanan acak (bukan berurutan) untuk mencegah enumerasi.
 */
export function createOrderCode() {
  let code = "";

  for (let index = 0; index < 14; index += 1) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }

  return `TRX-${code}`;
}
