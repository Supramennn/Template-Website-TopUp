"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { writeAdminAudit } from "@/lib/admin/audit";
import { getClientIp } from "@/lib/request";
import { limitAdminLogin } from "@/lib/ratelimit";
import { getAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(256),
});

export async function adminLogin(formData: FormData) {
  const requestHeaders = await headers();
  const ip = getClientIp(requestHeaders);
  const ipLimit = await limitAdminLogin(`ip:${ip}`);
  if (!ipLimit.success) redirect("/admin/login?error=rate_limited");

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) redirect("/admin/login?error=credentials");

  const email = parsed.data.email.toLowerCase();
  const emailLimit = await limitAdminLogin(`email:${email}`);
  if (!emailLimit.success) {
    redirect("/admin/login?error=rate_limited");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (error || !data.user) redirect("/admin/login?error=credentials");

  const { data: profile, error: profileError } = await getAdminClient()
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) throw profileError;

  if (profile?.role !== "admin") {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) throw signOutError;
    redirect("/admin/login?error=unauthorized");
  }

  await writeAdminAudit({
    actorId: data.user.id,
    action: "auth.admin_login",
    entity: "profiles",
    entityId: data.user.id,
  });

  redirect("/admin");
}
