import type { Metadata } from "next";
import RoadmapClient from "@/components/roadmap/RoadmapClient";
import { pageLocale } from "@/app/[lang]/locale";
import AppMenu from "@/components/menu/AppMenu";
import { isDemo } from "@/constants/app";
import { ROADMAP_PAGE } from "@/i18n/roadmap";
import { translate } from "@/i18n/translate";
import { ogImage, pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = pageLocale((await params).lang);
  return pageMetadata({
    locale,
    path: "/roadmap",
    title: ROADMAP_PAGE[locale].title,
    description: ROADMAP_PAGE[locale].lead,
    image: { url: ogImage("home"), alt: translate(locale, "seo.image.home") },
  });
}

export default async function RoadmapPage({ params }: { params: Promise<{ lang: string }> }) {
  // In the app, a tab of the help panel over the main menu.
  if (!isDemo()) return <AppMenu locale={pageLocale((await params).lang)} open={{ kind: "help", tab: "/roadmap" }} />;
  return <RoadmapClient />;
}
