import "server-only";

import * as Sentry from "@sentry/nextjs";

export function reportServerError(
  message: string,
  error: unknown,
  extra?: Record<string, unknown>,
) {
  console.error(message, error, extra ?? "");
  Sentry.captureException(error, {
    extra: { ...extra, message },
  });
}
