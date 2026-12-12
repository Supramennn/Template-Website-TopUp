import "server-only";

interface MidtransConfig {
  serverKey: string;
  isProduction: boolean;
  snapBaseUrl: string;
  apiBaseUrl: string;
}

let cached: MidtransConfig | null = null;

export function isMidtransConfigured() {
  return Boolean(process.env.MIDTRANS_SERVER_KEY);
}

export function getMidtransConfig(): MidtransConfig {
  if (cached) return cached;

  const serverKey = process.env.MIDTRANS_SERVER_KEY;

  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY wajib diisi di server.");
  }

  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";

  cached = {
    serverKey,
    isProduction,
    snapBaseUrl: isProduction
      ? "https://app.midtrans.com"
      : "https://app.sandbox.midtrans.com",
    apiBaseUrl: isProduction
      ? "https://api.midtrans.com"
      : "https://api.sandbox.midtrans.com",
  };

  return cached;
}

export function getMidtransAuthorization(serverKey: string) {
  return `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;
}
