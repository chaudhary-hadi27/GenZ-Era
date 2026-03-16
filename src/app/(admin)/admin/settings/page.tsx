import { getBrandSettings } from "@/lib/db/queries";
import { SettingsClient } from "@/components/admin/SettingsClient";

export default async function AdminSettingsPage() {
  const settings = await getBrandSettings();
  return <SettingsClient initialSettings={settings} />;
}
