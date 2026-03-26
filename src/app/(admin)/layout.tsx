import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getBrandSettings } from "@/lib/db/queries";
import { AdminLayoutClient } from "./AdminLayoutClient";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  // Double-check auth (middleware also protects, this is defense-in-depth)
  // @ts-expect-error – custom role field
  if (!session || session.user?.role !== "admin") {
    redirect("/auth/login?callbackUrl=/admin/analytics");
  }

  const settings = await getBrandSettings();

  return (
    <AdminLayoutClient 
      brandName={settings.name} 
      logoUrl={settings.logoUrl}
      userName={session.user?.name}
    >
      {children}
    </AdminLayoutClient>
  );
}
