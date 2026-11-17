import { APP_NAME, DOWNLOAD_URL, ITCH_URL, LICENSE_URL, REPO_URL, SOCIAL_URLS, STORE_URL, SUPPORT_URL } from "@/constants/app";
import { newGamePath, SCENARIO_ORDER } from "@/engine/scenarios";
import { LOCALES, type Locale } from "@/engine/types";
import { ABOUT } from "@/i18n/about";
import type { InfoPageContent } from "@/i18n/infoPage";
import { INFO_PAGES, INFO_PATHS } from "@/i18n/infoPages";
import { PRIVACY } from "@/i18n/privacy";
import { ROADMAP_PAGE } from "@/i18n/roadmap";
import { translate } from "@/i18n/translate";
import { definition, siteFacts } from "./facts";
import { localePath } from "./localePath";
import { absoluteUrl, dateDescription, dateTitle } from "./seo";

/**
 * llms.txt (https://llmstxt.org) for the demo site: what the game is, its
 * facts and its pages, for AI search engines and assistants that read it
 * instead of crawling. /llms.txt is the short index in English with the
 * other two languages' definitions; /llms-full.txt carries the site's text
 * in every language – the definition, the facts, the questions, how to play
 * and what is in the game. Both are made from the strings the pages show
 * (lib/facts.ts, lib/faq.ts, i18n/about.ts), so they cannot drift apart.
 */

const LANGUAGE_NAMES: Record<Locale, string> = { en: "English", ru: "Русский", uk: "Українська" };

const url = (locale: Locale, path: string) => absoluteUrl(localePath(locale, path));

/** The site's pages in a language, as Markdown links. */
function pages(locale: Locale): string[] {
  const a = ABOUT[locale];
  return [
    `- [${APP_NAME}](${url(locale, "/")}): ${translate(locale, "seo.home.description")}`,
    ...INFO_PATHS.map((path) => {
      const page = INFO_PAGES[path](locale);
      return `- [${page.title}](${url(locale, path)}): ${page.description}`;
    }),
    `- [${a.title}](${url(locale, "/about")}): ${a.rulesTitle.toLowerCase()}, ${a.featuresTitle.toLowerCase()}`,
    `- [${ROADMAP_PAGE[locale].title}](${url(locale, "/roadmap")}): ${ROADMAP_PAGE[locale].lead}`,
    `- [${PRIVACY[locale].title}](${url(locale, "/privacy")})`,
  ];
}

/**
 * A prose page as Markdown: its title, lead and blocks; links and the facts
 * are left out, the file has them once.
 */
function pageText(page: InfoPageContent, locale: Locale): string[] {
  const out = [`### ${page.title}`, "", page.lead];
  for (const block of page.blocks) {
    if (block.kind === "steps") out.push("", `**${block.title}**`, ...block.items.map((s, i) => `${i + 1}. **${s.title}.** ${s.body}`));
    if (block.kind === "list") out.push("", `**${block.title}**`, ...block.items.map((item) => `- ${item}`));
    if (block.kind === "options") out.push("", `**${block.title}**`, ...block.items.map((o) => `- [${o.title}](${o.href.startsWith("/") ? url(locale, o.href) : o.href}): ${o.body}`));
    if (block.kind === "support" && SUPPORT_URL) out.push("", `[${block.link}](${SUPPORT_URL}): ${block.text}`);
    if (block.kind === "texts") out.push("", `**${block.title}**`, ...block.items.flatMap((t) => ["", `*${t.label}.* ${t.text}`]));
    if (block.kind === "releases") out.push("", `**${block.title}**`, ...block.items.map((r) => `- **${r.title}** (${r.date}): ${r.features.join(", ")}.`));
    if (block.kind === "features") out.push("", `**${block.title}**`, ...block.items.map((f) => `- **${f.title}.** ${f.body}`));
    if (block.kind === "dates") out.push("", ...block.items.map((d) => `- **${d.year} – ${d.title}** (${d.date}): ${d.tagline} ${block.countriesLabel}: ${d.countries.join(", ")}.`));
    if (block.kind === "questions") {
      if (block.title) out.push("", `**${block.title}**`);
      out.push(...block.items.flatMap((q) => ["", `**${q.q}**`, ...q.a]));
    }
  }
  return out;
}

/** The twelve dates in a language, each with its page. */
function dates(locale: Locale): string[] {
  return SCENARIO_ORDER.map((id) => `- [${dateTitle(id, null, locale)}](${url(locale, newGamePath(id))}): ${dateDescription(id, null, locale)}`);
}

const facts = (locale: Locale) => siteFacts(locale).map((f) => `- ${f.label}: ${f.value}`);

const links = [
  `- [Microsoft Store](${STORE_URL})`,
  `- [Windows installer on GitHub](${DOWNLOAD_URL})`,
  `- [itch.io](${ITCH_URL})`,
  `- [Source code](${REPO_URL}), licence [GNU AGPL-3.0](${LICENSE_URL})`,
  ...SOCIAL_URLS.map((href) => `- ${href}`),
];

/** /llms.txt: the index. */
export function llmsIndex(): string {
  return [
    `# ${APP_NAME}`,
    "",
    `> ${definition("en")}`,
    "",
    translate("en", "llms.demo"),
    "",
    "## Facts",
    ...facts("en"),
    "",
    "## Pages",
    ...pages("en"),
    "",
    "## Dates",
    ...dates("en"),
    "",
    "## Get the game",
    ...links,
    "",
    "## Other languages",
    ...LOCALES.filter((l) => l !== "en").map((l) => `- [${LANGUAGE_NAMES[l]}](${url(l, "/")}): ${definition(l)}`),
    "",
    "## Optional",
    `- [The whole site's text in every language](${absoluteUrl("/llms-full.txt")})`,
    "",
  ].join("\n");
}

/** /llms-full.txt: the site's text in every language. */
export function llmsFull(): string {
  const parts = [`# ${APP_NAME}`, "", `> ${definition("en")}`, ""];
  for (const locale of LOCALES) {
    const a = ABOUT[locale];
    parts.push(
      `## ${LANGUAGE_NAMES[locale]}`,
      "",
      definition(locale),
      "",
      translate(locale, "llms.demo"),
      "",
      `### ${translate(locale, "facts.title")}`,
      ...facts(locale),
      "",
      ...INFO_PATHS.flatMap((path) => [...pageText(INFO_PAGES[path](locale), locale), ""]),
      `### ${a.rulesTitle}`,
      ...a.rules.map((r) => `- **${r.title}.** ${r.body}`),
      "",
      `### ${a.featuresTitle}`,
      ...a.features.map((f) => `- **${f.title}.** ${f.body}`),
      "",
      `### ${translate(locale, "home.chooseDate")}`,
      ...dates(locale),
      "",
      `### ${translate(locale, "llms.pages")}`,
      ...pages(locale),
      "",
    );
  }
  parts.push("## Links", ...links, "");
  return parts.join("\n");
}
