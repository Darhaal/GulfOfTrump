import type { Metadata } from "next";
import { pageLocale } from "@/app/[lang]/locale";
import PrivacyClient from "@/components/about/PrivacyClient";
import { PRIVACY_BOT } from "@/i18n/privacyBot";
import { translate } from "@/i18n/translate";
import { ogImage, pageMetadata } from "@/lib/seo";

/**
 * How the Telegram bot treats a message (i18n/privacyBot.ts). A page for the people who write to the bot, not for
 * search: it is kept out of the index and the sitemap.
 */
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = pageLocale((await params).lang);
  const page = PRIVACY_BOT[locale];
  return {
    ...pageMetadata({
      locale,
      path: "/privacy/telegram-bot",
      title: page.title,
      description: page.intro,
      image: { url: ogImage("home"), alt: translate(locale, "seo.image.home") },
    }),
    robots: { index: false, follow: true },
  };
}

export default function TelegramBotPrivacyPage() {
  return <PrivacyClient content={PRIVACY_BOT} />;
}
