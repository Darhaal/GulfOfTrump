import type { Metadata } from "next";
import PrivacyClient from "@/components/about/PrivacyClient";
import { pageLocale } from "@/app/[lang]/locale";
import AppMenu from "@/components/menu/AppMenu";
import { isDemo } from "@/constants/app";
import { PRIVACY } from "@/i18n/privacy";
import { translate } from "@/i18n/translate";
import { ogImage, pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = pageLocale((await params).lang);
  return pageMetadata({
    locale,
    path: "/privacy",
    title: PRIVACY[locale].title,
    description: translate(locale, "seo.privacy.description"),
    image: { url: ogImage("home"), alt: translate(locale, "seo.image.home") },
  });
}

export default async function PrivacyPage({ params }: { params: Promise<{ lang: string }> }) {
  // In the app, a tab of the help panel over the main menu.
  if (!isDemo()) return <AppMenu locale={pageLocale((await params).lang)} open={{ kind: "help", tab: "/privacy" }} />;
  return <PrivacyClient />;
}
