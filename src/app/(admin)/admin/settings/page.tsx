import { getBrandSettings } from "@/lib/db/queries";
import { SettingsClient } from "@/components/admin/SettingsClient";

export const revalidate = 0;

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [settings, sp] = await Promise.all([getBrandSettings(), searchParams]);
  return <SettingsClient initialSettings={settings} initialTab={sp?.tab} />;
}
