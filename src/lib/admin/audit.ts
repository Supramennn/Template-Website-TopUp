import "server-only";

import { headers } from "next/headers";

import { getAdminClient } from "@/lib/supabase/admin";

export async function writeAdminAudit({
  actorId,
  action,
  entity,
  entityId,
  meta,
}: {
  actorId: string;
  action: string;
  entity: string;
  entityId?: string | null;
  meta?: Record<string, unknown>;
}) {
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const ip =
    forwardedFor?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    null;

  const { error } = await getAdminClient().from("audit_logs").insert({
    actor_id: actorId,
    action,
    entity,
    entity_id: entityId ?? null,
    meta: meta ?? null,
    ip: ip?.slice(0, 64) ?? null,
  });

  if (error) throw error;
}
