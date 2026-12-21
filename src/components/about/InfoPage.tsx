"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Copy, CodeXml, Download, FolderOpen, Gamepad2, Globe2, Loader2, Smartphone, Store, type LucideIcon } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import FactsCard from "@/components/FactsCard";
import Flag from "@/components/Flag";
import PhoneHandoff from "@/components/PhoneHandoff";
import SiteFooter from "@/components/SiteFooter";
import { usePlayedGame } from "@/components/home/usePlayedGame";
import { ui } from "@/components/ui/classes";
import { APP_NAME, DOWNLOAD_URL, isDemo, STORE_URL, SUPPORT_URL } from "@/constants/app";
import { PLAYED_GAMES } from "@/lib/played";
import SupportLink from "@/components/ui/SupportLink";
import { keepWhole } from "@/components/ui/keepWhole";
import type { InfoBlock, InfoIcon, InfoPageContent } from "@/i18n/infoPage";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";
import { gaEvent } from "@/lib/analytics";
import { coverOf } from "@/lib/covers";
import { definition } from "@/lib/facts";
import { screenSrc } from "@/lib/screens";
import { useSeenOnce } from "@/lib/useSeenOnce";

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
 * The veils over a date's cover on the Dates tab, in the card's own colour, as Load's banner has them in the page's:
 * from md the head's words sit on the left and the cover clears towards the right, fading into the card below; on a
 * phone the cover is a band whose foot fades into the card under the date's year.
 */
const COVER_VEIL =
  "linear-gradient(90deg, var(--color-surface) 0%, var(--color-surface) 40%, color-mix(in srgb, var(--color-surface) 80%, transparent) 48%, color-mix(in srgb, var(--color-surface) 30%, transparent) 57%, transparent 66%), linear-gradient(0deg, var(--color-surface) 0%, transparent 24%)";
const COVER_VEIL_NARROW = "linear-gradient(0deg, var(--color-surface) 0%, color-mix(in srgb, var(--color-surface) 60%, transparent) 24%, transparent 55%)";

/**
 * One of the site's prose pages (i18n/infoPage.ts): the title, the game in
 * one sentence where the page opens with it, a lead, then its blocks – steps,
 * questions, lists, ways to get the game, links, the facts – and the way to
 * the real game. The design system's cards and labels, tight, nothing painted
 * but the one primary button.
 */
export default function InfoPage({ content, embedded = false, bare = false }: { content: InfoPageContent; embedded?: boolean; bare?: boolean }) {
  const { locale, t } = useI18n();
  const localized = useLocalePath();

  // `embedded`: the menu's help window (docs/app-menu-redesign-plan.md), without a header or footer, its title in the
  // window's own type; `bare`: without its title and lead too (How to play's details under its three steps).
  return (
    <div className={embedded ? "" : "min-h-screen"}>
      {!embedded && <AppHeader back={localized("/")} title={content.title} subtitle={APP_NAME} />}
      <main className={embedded ? "grid gap-4" : "mx-auto grid max-w-4xl gap-4 px-4 py-8"}>
        {!bare && (
        <section className="pb-4">
          <h1 className={`font-black leading-none text-ink ${embedded ? "text-[28px] tracking-[-0.04em] md:text-[34px]" : "text-3xl tracking-tighter md:text-5xl"}`}>
            <span className={`${ui.label} ${embedded ? "mb-2.5" : "mb-2"} block`}>{APP_NAME}</span>
            {content.title}
            {!embedded && <span className="text-accent">.</span>}
          </h1>
          {content.definition && <p className="mt-4 max-w-2xl text-base font-bold leading-relaxed text-ink">{definition(locale)}</p>}
          <p className={`${content.definition ? "mt-2" : "mt-4"} max-w-2xl text-base font-medium leading-relaxed text-muted`}>{content.lead}</p>
        </section>
        )}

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
      {!embedded && <SiteFooter className="mx-auto max-w-4xl px-4 pb-10" />}
    </div>
  );
}

/**
 * GA4's `real_view` (docs/analytics.md): the first of the Dates tab's played games on screen, once a visit. It counted
 * the front page's "Play for real" block until the site's redesign (71917dd5) took that block away; the played games,
 * a real game to open, are where a visitor now meets one.
 */
let realViewSent = false;
const realView = () => {
  if (realViewSent) return;
  realViewSent = true;
  gaEvent("real_view", { page: window.location.pathname });
};

/**
 * A date's played game (lib/played.ts) under its starts on the Dates tab
 * (docs/site-redesign-plan.md, decision 6): who it is played as, the days it
 * covers and what happened, opened as it is on the site and as a copy in the app.
 */
function DatePlayed({ id, className = "" }: { id: string; className?: string }) {
  const { t } = useI18n();
  const played = usePlayedGame({ copy: !isDemo() });
  const seen = useSeenOnce<HTMLDivElement>(realView);
  const game = PLAYED_GAMES.find((g) => g.scenarioId === id);
  if (!game) return null;
  return (
    <div ref={seen} className={`${className} flex flex-wrap items-center gap-3 rounded-2xl bg-page p-3`}>

      <Flag tag={game.player} scenario={game.scenarioId} color={game.color} size="lg" />
      {/* At least 12rem for the words: on a phone the button goes under them rather than squeezing them into a column. */}
      <div className="min-w-48 flex-1">
        <div className={ui.label}>{t("site.dates.played")}</div>
        <div className="mt-0.5 text-sm font-black leading-tight text-ink">
          {played.name(game)} <span className="font-medium text-muted tabular-nums">· {played.period(game)}</span>
        </div>
        <p className="mt-1 text-xs font-medium leading-relaxed text-muted">{t(game.line)}</p>
      </div>
      <button
        type="button"
        onClick={() => void played.open(game)}
        onPointerEnter={played.warm}
        onFocus={played.warm}
        disabled={played.opening !== null}
        aria-busy={played.opening === game.file}
        className={`${ui.secondary} px-3 py-2 text-xs`}
      >
        {played.opening === game.file ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderOpen className="h-3.5 w-3.5" />}
        {t("played.open")}
      </button>
      {played.failed && <p className="basis-full rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{t("played.failed")}</p>}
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

    case "tour":
      // A wide picture spans the card with its words below; a tall one stands beside them, sides taking turns.
      return (
        <section className="grid gap-4">
          <h2 className={`${ui.label} px-1`}>{block.title}</h2>
          {block.items.map((part, i) => {
            const [width, height] = SCREENS[part.image] ?? [1600, 1000];
            const wide = width > height;
            return (
              <article
                key={part.id}
                id={part.id}
                className={`${ui.card} grid scroll-mt-32 overflow-hidden ${wide ? "" : "md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center"}`}
              >
                <div className={`bg-page p-3 md:p-5 ${wide || i % 2 === 0 ? "" : "md:order-last"}`}>
                  <Image
                    src={screenSrc(part.image, locale)}
                    alt={part.title}
                    width={width}
                    height={height}
                    sizes={wide ? "(min-width: 896px) 830px, calc(100vw - 3rem)" : "(min-width: 768px) 360px, calc(100vw - 3rem)"}
                    loading="lazy"
                    className={`mx-auto rounded-xl border border-line shadow-lg shadow-shade/10 ${wide ? "w-full" : "h-auto max-h-[24rem] w-auto md:max-h-[30rem]"}`}
                  />
                </div>
                <div className="p-5 md:p-7">
                  <span className={ui.label}>{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-1 text-xl font-black leading-tight tracking-tight text-ink md:text-2xl">{part.title}</h3>
                  <p className="mt-2 max-w-prose text-sm font-medium leading-relaxed text-muted md:text-base">{part.body}</p>
                </div>
              </article>
            );
          })}
        </section>
      );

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
            <article key={d.id} className={`${ui.card} overflow-hidden`}>
              {/*
               * The card's head lies on the date's cover (lib/covers.ts), as Load's banner does. From md the cover is
               * the head's ground at the head's height, its subject – the middle 4:3 of the 16:9 painting – flush with
               * the card's right edge (the eighth beyond it only continues the setting), the words on the veil at the
               * left. On a phone it is a 4:3 band over the card's top: the subject whole, the year on its faded foot.
               */}
              <div className="relative isolate md:min-h-[21rem]">
                <div aria-hidden className="relative aspect-[4/3] md:absolute md:inset-y-0 md:right-0 md:-z-10 md:aspect-video md:translate-x-[12.5%]">
                  <Image src={coverOf(d.id)} alt="" fill unoptimized sizes="100vw" loading="lazy" className="object-cover md:hidden" />
                  <Image src={coverOf(d.id, "full")} alt="" fill unoptimized sizes="70vw" loading="lazy" className="hidden object-cover md:block" />
                  <div className="absolute inset-0 md:hidden" style={{ backgroundImage: COVER_VEIL_NARROW }} />
                </div>
                <div aria-hidden className="absolute inset-0 -z-10 hidden md:block" style={{ backgroundImage: COVER_VEIL }} />
                {/* The cover's last row of pixels, softened by its edge, under the card's colour, as under Load's banner. */}
                <div aria-hidden className="absolute inset-x-0 -bottom-px -z-10 hidden h-1 bg-surface md:block" />
                <div className="relative -mt-12 px-5 md:mt-0 md:max-w-[25rem] md:px-6 md:pt-6 md:pb-8">
                  <Link href={localized(d.starts[0].href)} aria-label={`${d.title} · ${d.date}`} className="block text-5xl font-black leading-none tracking-tighter tabular-nums text-ink">
                    {d.year}
                  </Link>
                  <h2 className="mt-3 text-lg font-black leading-tight text-ink">
                    <Link href={localized(d.starts[0].href)} className="hover:text-accent">
                      {d.title}
                    </Link>
                  </h2>
                  <p className="mt-0.5 text-xs font-bold text-muted">{d.date}</p>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-muted">{d.tagline}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {d.starts.map((s) => (
                      <Link key={s.href} href={localized(s.href)} className={`${ui.secondary} px-3 py-2 text-xs`}>
                        {s.label} · <span className="tabular-nums">{s.date}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
              {/* Under the head, on the card: the day's story beside its countries and the order of the day, then its played game. */}
              <div className="grid gap-x-8 gap-y-3 p-5 md:grid-cols-2 md:px-6 md:pt-1 md:pb-6">
                {d.summary && (
                  <p className="text-sm font-medium leading-relaxed text-ink">
                    {d.summary}{" "}
                    <Link href={`${localized(d.starts[0].href)}#date-summary`} className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                      {block.more}
                      <ArrowRight className="h-3.5 w-3.5 text-muted" />
                    </Link>
                  </p>
                )}
                <dl className="grid content-start gap-x-4 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]">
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
                <DatePlayed id={d.id} className="mt-1 md:col-span-2" />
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
