"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Copy, CodeXml, Download, Gamepad2, Globe2, Smartphone, Store, type LucideIcon } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import FactsCard from "@/components/FactsCard";
import PhoneHandoff from "@/components/PhoneHandoff";
import SiteFooter from "@/components/SiteFooter";
import { ui } from "@/components/ui/classes";
import { APP_NAME, DOWNLOAD_URL, STORE_URL, SUPPORT_URL } from "@/constants/app";
import SupportLink from "@/components/ui/SupportLink";
import { keepWhole } from "@/components/ui/keepWhole";
import type { InfoBlock, InfoIcon, InfoPageContent } from "@/i18n/infoPage";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";
import { gaEvent } from "@/lib/analytics";
import { definition } from "@/lib/facts";
import { screenSrc } from "@/lib/screens";

const ICONS: Record<InfoIcon, LucideIcon> = { store: Store, download: Download, itch: Gamepad2, code: CodeXml, globe: Globe2, phone: Smartphone };

/** The screenshots in public/screens, by size, so a step's picture keeps its shape before it loads. */
const SCREENS: Record<string, [number, number]> = {
  army: [760, 950],
  cabinet: [760, 950],
  diplomacy: [1600, 1000],
  economy: [760, 950],
  foreign: [760, 950],
  modes: [900, 1124],
  orders: [1600, 1000],
  parliament: [760, 950],
  picture: [1600, 900],
  science: [760, 950],
  timelapse: [996, 727],
  turn: [1600, 1000],
};

/**
 * One of the site's prose pages (i18n/infoPage.ts): the title, the game in
 * one sentence where the page opens with it, a lead, then its blocks – steps,
 * questions, lists, ways to get the game, links, the facts – and the way to
 * the real game. The design system's cards and labels, tight, nothing painted
 * but the one primary button.
 */
export default function InfoPage({ content }: { content: InfoPageContent }) {
  const { locale, t } = useI18n();
  const localized = useLocalePath();

  return (
    <div className="min-h-screen">
      <AppHeader back={localized("/")} title={content.title} subtitle={APP_NAME} />
      <main className="mx-auto grid max-w-4xl gap-4 px-4 py-8">
        <section className="pb-4">
          <h1 className="text-3xl font-black leading-none tracking-tighter text-ink md:text-5xl">
            <span className={`${ui.label} mb-2 block`}>{APP_NAME}</span>
            {content.title}
            <span className="text-accent">.</span>
          </h1>
          {content.definition && <p className="mt-4 max-w-2xl text-base font-bold leading-relaxed text-ink">{definition(locale)}</p>}
          <p className={`${content.definition ? "mt-2" : "mt-4"} max-w-2xl text-base font-medium leading-relaxed text-muted`}>{content.lead}</p>
        </section>

        {content.blocks.map((block, i) => (
          <Block key={i} block={block} lead={i === content.blocks.findIndex((b) => b.kind === "options")} />
        ))}

        {content.cta && (
          <section className={`${ui.card} flex flex-wrap items-center gap-4 p-5 md:p-6`}>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-black tracking-tight text-ink">{content.cta.title}</h2>
              <p className="mt-1 text-sm font-medium leading-relaxed text-muted">{content.cta.body}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={STORE_URL} target="_blank" rel="noreferrer" className={`${ui.primary} px-4 py-2.5 text-xs`}>
                <Store className="h-4 w-4" />
                {t("download.store")}
              </a>
              <a href={DOWNLOAD_URL} target="_blank" rel="noreferrer" className={`${ui.secondary} px-4 py-2.5 text-xs`}>
                <Download className="h-4 w-4" />
                {t("download.installer")}
              </a>
            </div>
          </section>
        )}
        {/* The Store and the installer are for a computer: a phone gets the way to send itself there. */}
        {content.cta && <PhoneHandoff />}
      </main>
      <SiteFooter className="mx-auto max-w-4xl px-4 pb-10" />
    </div>
  );
}

/** A text to copy whole, with its button; the button says so for a moment once it has. */
function CopyText({ label, text, copy, copied }: { label: string; text: string; copy: string; copied: string }) {
  const [done, setDone] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-black text-ink">{label}</h3>
        <button
          type="button"
          onClick={() =>
            navigator.clipboard?.writeText(text).then(
              () => {
                setDone(true);
                setTimeout(() => setDone(false), 1500);
              },
              () => {},
            )
          }
          className={`${ui.secondary} px-3 py-1.5 text-xs`}
        >
          {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {done ? copied : copy}
        </button>
      </div>
      <p className="mt-1.5 rounded-xl bg-page px-3 py-2 text-sm font-medium leading-relaxed text-ink">{text}</p>
    </div>
  );
}

/** `lead`: the page's first ways to get the game, whose first card has the one painted button. */
function Block({ block, lead }: { block: InfoBlock; lead: boolean }) {
  const localized = useLocalePath();
  const { locale } = useI18n();
  const quote = (s: string) => (locale === "en" ? `“${s}”` : `«${s}»`);
  switch (block.kind) {
    case "facts":
      return <FactsCard />;

    case "handoff":
      return <PhoneHandoff />;

    case "support":
      // A plain line, never a button: the Store keeps the page's one filled button.
      return SUPPORT_URL ? (
        <p className="px-1 text-xs font-medium leading-relaxed text-muted">
          {block.text} <SupportLink place="download" />
        </p>
      ) : null;

    case "steps": {
      const pictured = block.items.some((s) => s.image);
      return (
        <section className={`${ui.card} p-5 md:p-6`}>
          <h2 className={`${ui.label} mb-4`}>{block.title}</h2>
          <ol className={pictured ? "grid gap-3 md:grid-cols-2" : "grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4"}>
            {block.items.map((step, i) => (
              <li key={step.title} className="overflow-hidden rounded-2xl bg-page">
                {step.image && SCREENS[step.image] && (
                  <Image
                    src={screenSrc(step.image, locale)}
                    alt={step.alt ?? step.title}
                    width={SCREENS[step.image][0]}
                    height={SCREENS[step.image][1]}
                    sizes="(min-width: 896px) 420px, (min-width: 768px) 45vw, calc(100vw - 4rem)"
                    loading="lazy"
                    className="aspect-[16/10] w-full border-b border-line object-cover object-top"
                  />
                )}
                <div className="p-3 sm:p-4">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-ink text-[11px] font-black tabular-nums text-on-ink">{i + 1}</span>
                    <span className="text-sm font-black text-ink">{step.title}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      );
    }

    case "questions": {
      // With a group title the questions are h3 under its h2; alone, each is an h2 of the page.
      const Q = block.title ? "h3" : "h2";
      if (block.folded) {
        return (
          <section className={`${ui.card} p-5 md:p-6`}>
            {block.title && <h2 className={`${ui.label} mb-2`}>{block.title}</h2>}
            <div className="divide-y divide-divider">
              {block.items.map((item) => (
                <details
                  key={item.q}
                  className="group py-3"
                  onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && gaEvent("faq_open", { id: item.id ?? item.q.slice(0, 40) })}
                >
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden">
                    <Q className="text-base font-black leading-snug text-ink">{item.q}</Q>
                    <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  {item.a.map((p) => (
                    <p key={p} className="mt-1.5 text-sm font-medium leading-relaxed text-muted">
                      {keepWhole(p)}
                    </p>
                  ))}
                  {item.support && <SupportLink place="faq" className="mt-2" />}
                </details>
              ))}
            </div>
          </section>
        );
      }
      return (
        <section className="grid gap-4">
          {block.title && <h2 className={ui.label}>{block.title}</h2>}
          <div className="grid gap-4 md:grid-cols-2">
            {block.items.map((item) => (
              <div key={item.q} className={`${ui.card} p-5`}>
                <Q className="text-base font-black leading-tight text-ink">{item.q}</Q>
                {item.a.map((p) => (
                  <p key={p} className="mt-1.5 text-sm font-medium leading-relaxed text-muted">
                    {keepWhole(p)}
                  </p>
                ))}
                {item.support && <SupportLink place="faq" className="mt-2" />}
              </div>
            ))}
          </div>
        </section>
      );
    }

    case "list":
      return (
        <section className={`${ui.card} p-5 md:p-6`}>
          <h2 className={`${ui.label} mb-3`}>{block.title}</h2>
          <ul className="grid gap-2">
            {block.items.map((item) =>
              block.quotes ? (
                <li key={item} className="rounded-xl border-l-2 border-line bg-page px-3 py-2 text-sm font-medium leading-relaxed text-ink">
                  {item}
                </li>
              ) : (
                <li key={item} className="flex gap-2 text-sm font-medium leading-relaxed text-ink">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted" />
                  <span>{item}</span>
                </li>
              ),
            )}
          </ul>
        </section>
      );

    case "options":
      return (
        <section className="grid gap-4">
          <h2 className={ui.label}>{block.title}</h2>
          <div className={`grid gap-4 ${block.items.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
            {block.items.map((option, i) => {
              const Icon = ICONS[option.icon];
              // One painted button on the page: the first way is the one to take.
              const look = lead && i === 0 ? ui.primary : ui.secondary;
              return (
                <div key={option.href} className={`${ui.card} flex flex-col p-5`}>
                  <Icon className="h-5 w-5 text-muted" />
                  <h3 className="mt-2 text-base font-black leading-tight text-ink">{option.title}</h3>
                  <p className="mt-1.5 flex-1 text-sm font-medium leading-relaxed text-muted">{option.body}</p>
                  {option.href.startsWith("/") ? (
                    <Link href={localized(option.href)} className={`${look} mt-4 self-start px-4 py-2.5 text-xs`}>
                      {option.cta}
                    </Link>
                  ) : (
                    <a href={option.href} target="_blank" rel="noreferrer" className={`${look} mt-4 self-start px-4 py-2.5 text-xs`}>
                      {option.cta}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      );

    case "dates":
      return (
        <section className="grid gap-4">
          {block.items.map((d) => (
            <article key={d.id} className={`${ui.card} grid overflow-hidden md:grid-cols-[13rem_1fr]`}>
              {/* The date over its scene, as on the front page; the scene is the way to the day itself. */}
              <Link href={localized(d.starts[0].href)} aria-label={`${d.title} · ${d.date}`} className="relative block min-h-28 overflow-hidden bg-night">
                <Image src={`/scenes/${d.id}.webp`} alt="" fill unoptimized sizes="(min-width: 768px) 13rem, 100vw" loading="lazy" className="object-cover" />
                <span className="absolute inset-0 bg-linear-to-br from-night/85 via-night/50 to-night/15" />
                <span className="relative block p-5 text-5xl font-black leading-none tracking-tighter tabular-nums text-white">{d.year}</span>
              </Link>
              <div className="p-5">
                <h2 className="text-lg font-black leading-tight text-ink">
                  <Link href={localized(d.starts[0].href)} className="hover:text-accent">
                    {d.title}
                  </Link>
                </h2>
                <p className="mt-0.5 text-xs font-bold text-muted">{d.date}</p>
                <p className="mt-2 text-sm font-medium leading-relaxed text-muted">{d.tagline}</p>
                <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]">
                  <dt className={`${ui.label} pt-0.5`}>{block.countriesLabel}</dt>
                  <dd className="font-medium text-ink">{d.countries.join(", ")}</dd>
                  {d.order && (
                    <>
                      <dt className={`${ui.label} pt-0.5`}>{block.orderLabel}</dt>
                      <dd className="font-medium text-ink">
                        <span className="text-muted">{d.order.by}:</span> {quote(d.order.text)}
                      </dd>
                    </>
                  )}
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  {d.starts.map((s) => (
                    <Link key={s.href} href={localized(s.href)} className={`${ui.secondary} px-3 py-2 text-xs`}>
                      {s.label} · <span className="tabular-nums">{s.date}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted" />
                    </Link>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </section>
      );

    case "texts":
      return (
        <section className={`${ui.card} p-5 md:p-6`}>
          <h2 className={`${ui.label} mb-3`}>{block.title}</h2>
          <div className="grid gap-4">
            {block.items.map((item) => (
              <CopyText key={item.label} label={item.label} text={item.text} copy={block.copy} copied={block.copied} />
            ))}
          </div>
        </section>
      );

    case "gallery":
      return (
        <section className={`${ui.card} p-5 md:p-6`}>
          <h2 className={`${ui.label} mb-1`}>{block.title}</h2>
          <p className="mb-3 text-xs font-medium text-muted">{block.note}</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {block.items.map((g) => (
              <a key={g.src} href={g.src} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-xl border border-line bg-page">
                <Image
                  src={g.src}
                  alt={g.alt}
                  width={g.width}
                  height={g.height}
                  sizes="(min-width: 768px) 200px, 45vw"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                />
                <span className="block px-2 py-1.5 text-[11px] font-bold leading-tight text-muted">{g.alt}</span>
              </a>
            ))}
          </div>
        </section>
      );

    case "links":
      return (
        <nav aria-label={block.title} className="flex flex-wrap items-center gap-2">
          {block.title && <h2 className={`${ui.label} w-full`}>{block.title}</h2>}
          {block.items.map((link) =>
            link.href.startsWith("/") ? (
              <Link key={link.href} href={localized(link.href)} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
                {link.label}
                <ArrowRight className="h-3.5 w-3.5 text-muted" />
              </Link>
            ) : (
              <a key={link.href} href={link.href} target="_blank" rel="noreferrer" className={`${ui.secondary} px-4 py-2.5 text-xs`}>
                {link.label}
                <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
              </a>
            ),
          )}
        </nav>
      );

    case "releases":
      return (
        <section className={`${ui.card} p-5 md:p-6`}>
          <h2 className={`${ui.label} mb-2`}>{block.title}</h2>
          <ol className="divide-y divide-divider">
            {block.items.map((r) => (
              <li key={r.version} className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
                <div>
                  <h3 className="text-base font-black leading-tight text-ink">{r.title}</h3>
                  <p className="text-xs font-bold tabular-nums text-muted">{r.date}</p>
                </div>
                <div>
                  <p className="text-sm font-medium leading-relaxed text-ink">{r.features.join(" · ")}</p>
                  {r.href && (
                    <Link href={localized(r.href)} className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-ink hover:text-accent">
                      {block.more}
                      <ArrowRight className="h-3.5 w-3.5 text-muted" />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      );

    case "features":
      return (
        <section className="grid gap-4">
          <h2 className={ui.label}>{block.title}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {block.items.map((f) => (
              <div key={f.title} className={`${ui.card} p-5`}>
                <h3 className="text-base font-black leading-tight text-ink">{f.title}</h3>
                <p className="mt-1.5 text-sm font-medium leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </section>
      );
  }
}
