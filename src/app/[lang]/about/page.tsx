import type { Metadata } from "next";
import AboutClient from "@/components/about/AboutClient";
import { pageLocale } from "@/app/[lang]/locale";
import AppMenu from "@/components/menu/AppMenu";
import { isDemo } from "@/constants/app";
import { ABOUT } from "@/i18n/about";
import { translate } from "@/i18n/translate";
import { ogImage, pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = pageLocale((await params).lang);
  return pageMetadata({
    locale,
    path: "/about",
    title: ABOUT[locale].title,
    description: translate(locale, "seo.about.description"),
    image: { url: ogImage("home"), alt: translate(locale, "seo.image.home") },
  });
}

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  // In the app, a tab of the help panel over the main menu.
  if (!isDemo()) return <AppMenu locale={pageLocale((await params).lang)} open={{ kind: "help", tab: "/about" }} />;
  return <AboutClient />;
}
