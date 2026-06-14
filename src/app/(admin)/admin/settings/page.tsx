import { getBrandSettings } from "@/lib/db/queries";
import { SettingsClient } from "@/components/admin/SettingsClient";
import { ThemeColorSettings } from "@/components/admin/ThemeColorSettings";
import { HomepageSettings } from "@/components/admin/HomepageSettings";

export default async function AdminSettingsPage() {
  const settings = await getBrandSettings();
  return <SettingsClient initialSettings={settings} />;
}
