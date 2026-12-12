import "server-only";

import { getAdminClient } from "@/lib/supabase/admin";

export async function recordWebhookEvent({
  source,
  eventKey,
  payload,
  signatureValid,
}: {
  source: string;
  eventKey: string;
  payload: unknown;
  signatureValid: boolean;
}) {
  const { error } = await getAdminClient()
    .from("webhook_events")
    .insert({
      source,
      event_key: eventKey,
      payload,
      signature_valid: signatureValid,
    });

  if (!error) return "inserted" as const;

  if (error.code === "23505") {
    if (signatureValid) {
      // Event mungkin pertama masuk dengan signature salah (percobaan replay).
      await getAdminClient()
        .from("webhook_events")
        .update({ signature_valid: true })
        .eq("event_key", eventKey);
    }

    return "duplicate" as const;
  }

  throw error;
}

export async function markWebhookProcessed(eventKey: string) {
  const { error } = await getAdminClient()
    .from("webhook_events")
    .update({ processed_at: new Date().toISOString() })
    .eq("event_key", eventKey);

  if (error) throw error;
}
