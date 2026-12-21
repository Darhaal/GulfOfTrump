// The short line for a person who has no Wikipedia article in any language: only what Wikidata states about them – the years of birth
// and death, what they are where it says so, and the posts they held with their years – written in the player's language. Not a lead, so
// not under Wikipedia's licence: the text states facts of Wikidata's item (public domain, CC0 1.0), and the card links the item.
//
// scripts/bios/wikidata.json holds the facts (read from Wikidata on 14 December 2026) and the names of the posts in the three languages
// (Wikidata's English label; the Russian and Ukrainian written by hand for this game):
//   { posts: { Q-id: { en, ru, uk } }, people: { id: { qid, born, died, what?: { en, ru, uk }, posts: [{ post: Q-id, years: [[from, to]] }] } } }
// `years` is the spans the post was held (to: null – no end stated; no span – no dates stated). scripts/bios/build.mjs writes each language's
// line as [text, qid, "wikidata"] to public/data/people-bios.<lang>.json; src/components/game/PersonBio.tsx links the item.

const WORDS = {
  en: { born: "born", since: "since", until: "until", posts: "Posts" },
  ru: { born: "род.", since: "с", until: "до", posts: "Должности" },
  uk: { born: "нар.", since: "з", until: "до", posts: "Посади" },
};

/** One span of years: "1952", "1998–1999", "since 2020", "until 1950". */
const span = ([from, to], words) => {
  if (from === null && to === null) return "";
  if (to === null) return `${words.since} ${from}`;
  if (from === null) return `${words.until} ${to}`;
  return from === to ? `${from}` : `${from}–${to}`;
};

/** The post with its years in brackets: "Minister of Supply (1952)", "Minister of State (1949–1950; 1952)". */
const postText = (data, post, lang) => {
  const name = data.posts[post.post][lang];
  const years = post.years.map((s) => span(s, WORDS[lang])).filter(Boolean).join("; ");
  const text = lang === "en" ? name[0].toUpperCase() + name.slice(1) : name;
  return years ? `${text} (${years})` : text;
};

/**
 * A person's line in a language: "Name (born 1933) – what. Posts: post (years), post (years)." – each part only where Wikidata has it.
 * `name` is the people index's name in that language.
 */
export function wikidataLine(data, id, lang, name) {
  const p = data.people[id];
  const words = WORDS[lang];
  const life = p.born !== null && p.died !== null ? ` (${p.born}–${p.died})` : p.born !== null ? ` (${words.born} ${p.born})` : "";
  const what = p.what?.[lang];
  const head = `${name}${life}${what ? ` – ${what}` : ""}.`;
  const posts = p.posts.map((post) => postText(data, post, lang)).join(", ");
  return posts ? `${head} ${words.posts}: ${posts}.` : head;
}
