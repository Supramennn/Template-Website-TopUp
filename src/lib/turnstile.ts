import "server-only";

interface TurnstileResponse {
  success: boolean;
  "error-codes"?: string[];
}

let warnedMissingSecret = false;

export async function verifyTurnstile(
  token: string | undefined,
  remoteIp: string,
) {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    if (process.env.NODE_ENV !== "production") {
      if (!warnedMissingSecret) {
        console.warn(
          "TURNSTILE_SECRET_KEY belum diisi. Verifikasi captcha dilewati di development.",
        );
        warnedMissingSecret = true;
      }
      return true;
    }

    console.error("TURNSTILE_SECRET_KEY wajib diisi di production.");
    return false;
  }

  if (!token) return false;

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      remoteip: remoteIp,
    });

    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      },
    );

    if (!response.ok) {
      console.error("Turnstile siteverify HTTP", response.status);
      return false;
    }

    const result = (await response.json()) as TurnstileResponse;

    if (!result.success) {
      console.warn("Turnstile menolak token.", result["error-codes"] ?? []);
    }

    return result.success === true;
  } catch (error) {
    console.error("Verifikasi Turnstile gagal.", error);
    return false;
  }
}
