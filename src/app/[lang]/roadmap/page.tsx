import type { Metadata } from "next";
import RoadmapClient from "@/components/roadmap/RoadmapClient";
import { pageLocale } from "@/app/[lang]/locale";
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

export default function RoadmapPage() {
  return <RoadmapClient />;
}
