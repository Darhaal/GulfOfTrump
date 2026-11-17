import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { INFO_PAGES } from "@/i18n/infoPages";
import { RELEASE_PAGES } from "@/i18n/updates";
import { infoRoute } from "../../infoRoute";

type Params = { params: Promise<{ lang: string; version: string }> };

/** A version's own page (i18n/updates.ts): one per version that has one, built ahead, no other. */
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(RELEASE_PAGES).map((version) => ({ version }));
}

function route(version: string) {
  const path = `/updates/${version}`;
  if (!(path in INFO_PAGES)) notFound();
  return infoRoute(path);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await params;
  return route(p.version).generateMetadata({ params: Promise.resolve(p) });
}

export default async function ReleasePage({ params }: Params) {
  const p = await params;
  return route(p.version).Page({ params: Promise.resolve(p) });
}
