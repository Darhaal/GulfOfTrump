import type { Metadata } from "next";
import AppMenu from "@/components/menu/AppMenu";
import SiteHome from "@/components/site/SiteHome";
import { isDemo } from "@/constants/app";
import { pageLocale } from "@/app/[lang]/locale";
import { homeJsonLd, homeMetadata, jsonLdScript } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return homeMetadata(pageLocale((await params).lang));
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const locale = pageLocale((await params).lang);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(homeJsonLd(locale)) }} />
      {/* The public site's main page, or the app's main menu (docs/site-redesign-plan.md, decision 1; docs/app-menu-redesign-plan.md). */}
      {isDemo() ? <SiteHome /> : <AppMenu locale={locale} />}
    </>
  );
}
