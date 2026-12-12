import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { getAdminIdentity } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const identity = await getAdminIdentity();
  if (!identity) redirect("/admin/login?error=unauthorized");

  return <AdminLayout email={identity.email}>{children}</AdminLayout>;
}
