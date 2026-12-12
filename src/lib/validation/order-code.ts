import { z } from "zod";

export const ORDER_CODE_REGEX = /^TRX-[A-Z0-9]{6,40}$/;

export const orderCodeSchema = z
  .string({ error: "Kode pesanan wajib diisi." })
  .trim()
  .toUpperCase()
  .regex(ORDER_CODE_REGEX, "Format kode pesanan tidak valid.");
