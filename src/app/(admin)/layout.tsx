import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getBrandSettings } from "@/lib/db/queries";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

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
    <div className="flex min-h-screen bg-surface">
      <AdminSidebar brandName={settings.name} logoUrl={settings.logoUrl} />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
