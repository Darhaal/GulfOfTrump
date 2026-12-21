import type { Metadata } from "next";
import InfoPage from "@/components/about/InfoPage";
import AppMenu from "@/components/menu/AppMenu";
import { isHelpTab } from "@/components/menu/helpTabs";
import { isDemo } from "@/constants/app";
import { INFO_PAGES, type InfoPath } from "@/i18n/infoPages";
import { translate } from "@/i18n/translate";
import { infoJsonLd, jsonLdScript, ogImage, pageMetadata } from "@/lib/seo";
import { pageLocale } from "./locale";

type Params = { params: Promise<{ lang: string }> };

/**
 * A prose page's route (i18n/infoPages.ts): its metadata and its body with
 * the structured data, the text resolved here for the address's language so
 * the client gets plain strings. Each page.tsx only names its address.
 */
export function infoRoute(path: InfoPath) {
  return {
    async generateMetadata({ params }: Params): Promise<Metadata> {
      const locale = pageLocale((await params).lang);
      const content = INFO_PAGES[path](locale);
      return pageMetadata({
        locale,
        path,
        title: content.title,
        description: content.description,
        image: { url: ogImage("home"), alt: translate(locale, "seo.image.home") },
      });
    },
    async Page({ params }: Params) {
      const locale = pageLocale((await params).lang);
      // In the app the help's pages open as its panel over the main menu; the site's own pages stay pages.
      if (!isDemo() && isHelpTab(path)) return <AppMenu locale={locale} open={{ kind: "help", tab: path }} />;
      const content = INFO_PAGES[path](locale);
      return (
        <>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(infoJsonLd(content, locale)) }} />
          <InfoPage content={content} />
        </>
      );
    },
  };
}
