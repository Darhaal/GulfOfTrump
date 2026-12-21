import { Suspense } from "react";
import { pageLocale } from "@/app/[lang]/locale";
import AppMenu from "@/components/menu/AppMenu";
import SettingsClient from "@/components/settings/SettingsClient";
import { isDemo } from "@/constants/app";
import { privateMetadata } from "@/lib/seo";

export const metadata = privateMetadata;

export default async function SettingsPage({ params }: { params: Promise<{ lang: string }> }) {
  // In the app, the settings panel over the main menu.
  if (!isDemo()) return <AppMenu locale={pageLocale((await params).lang)} open={{ kind: "settings", tab: "gm" }} />;
  // useSearchParams needs a Suspense boundary for static rendering.
  return (
    <Suspense>
      <SettingsClient />
    </Suspense>
  );
}
