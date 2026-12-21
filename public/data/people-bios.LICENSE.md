# Biographies of the portraits' people (`people-bios.ru.json`, `people-bios.uk.json`, `people-bios.en.json`)

Each file holds, for a person of `people.json` (by the same id), the opening of that person's Wikipedia article in
that language – Russian, Ukrainian or English Wikipedia – cut to whole sentences, one or two paragraphs at most, and the
article's title: `[text, title]`. The article is at `https://<language>.wikipedia.org/wiki/<title>`.

Some entries are translations (see "Translated entries" below) and carry a third element, the language of the article they were
translated from: `[text, title, "ru" | "en"]` for a Ukrainian one made from the Russian or English article, `[text, title, "fr"]` (or
another Wikipedia language code) for a person with no lead in any of the three languages; the article is then at that language's
Wikipedia.

## Source and licence

- The texts are taken from Wikipedia ([ru](https://ru.wikipedia.org/), [uk](https://uk.wikipedia.org/),
  [en](https://en.wikipedia.org/)), found through each person's Wikidata item, and are available under the
  [Creative Commons Attribution-ShareAlike 4.0 International licence](https://creativecommons.org/licenses/by-sa/4.0/)
  (CC BY-SA 4.0). The authors of each article are listed in the article's history, at the address above.
- Changes made to the text: it is cut at the end of a sentence to one or two paragraphs; the long dash (—) is written as the
  short one (–), as the game writes it everywhere; what a game card should not show is removed – stress marks on Cyrillic letters,
  pronunciations in brackets (IPA) and the words that introduce them ("French:", "pronounced"), "listen" links, empty brackets and the
  punctuation they leave, the machine-readable dates and reference marks of Wikipedia's infoboxes ("1959(19590205)", "[…]"); the double
  square brackets that would read as a game's hint mark are written single. Nothing is reworded.
- These files are licensed under CC BY-SA 4.0 too (the rest of the repository keeps its own licence). The game shows
  «Wikipedia» and «CC BY-SA 4.0», each a link, under every text taken from them.
- Built by `scripts/bios/build.mjs`, which asks Wikidata's and Wikipedia's public APIs one request at a time with a generic
  User-Agent and keeps every answer in `scripts/.cache/bios/` (not in the repository).

A person with no article in a language has no entry in its file, unless it is one of the translated entries below; the game
master writes that card in play.

## Translated entries (`people-bios.uk.json`)

For the people most often met in the game (those named in the leader lines and in the prepared starts) who have no Ukrainian
Wikipedia article, the Ukrainian entry is a translation, made by hand for this game, of the lead of their Russian Wikipedia
article, or of their English one when the Russian lead is missing or cut off. The source of each is kept in
`scripts/bios/translated.uk.json` (`[text, title, language of the article]`), which `build.mjs` merges for every person
without a Ukrainian article.

These entries are adaptations of the Wikipedia leads (CC BY-SA 4.0), shared under the same licence. Changes made on top of
the cuts listed above: the text is translated into Ukrainian; names are written the way the game's people index spells them in
Ukrainian; native spellings in other scripts (Chinese, Arabic, Hebrew, Persian, Lao and the like) are left out, the Latin and
Cyrillic originals are kept; nothing is added to what the source says. The translations are not reviewed by a native speaker.

For the people who have no lead in any of the three languages (about six per cent of the index: mostly ministers, officers and officials of
France, Belgium, Turkey, Romania, Korea, Spain and other countries), every file carries a translation of the lead of the Wikipedia
article in the language of the person's own country (or, failing that, of another language that has one: French, Spanish, Korean,
Turkish, Romanian, Lithuanian, Japanese and the like). Such an entry in any of the three files is `[text, title, language of the
article]`, and the article is at `https://<that language>.wikipedia.org/wiki/<title>`; the three translations of one person are kept in
`scripts/bios/translated.other.json` (`{ id: { from, title, ru, uk, en } }`), which `build.mjs` merges for every person without a lead in
that language. The same changes apply as above (translated by hand for this game, names as the people index spells them, other
scripts left out, nothing added), and the translations are not reviewed by a native speaker of the source language.

## Lines built from Wikidata (the 49 people with no article in any language)

For the 49 people of the index who have no Wikipedia article in any language, the entry is not a lead and holds no Wikipedia text: it is a
short line of what Wikidata states about them – the years of birth and death, what they are where the item says so, and the posts they
held with their years, for example "Zain Noorani. Posts: Federal Minister for Foreign Affairs (1987–1988)". The facts are read from the
people's Wikidata items on 14 December 2026 and kept in `scripts/bios/wikidata.json`; Wikidata's data is available under the
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) public domain dedication. The line is written from them by
`scripts/bios/wikidata.mjs`: the English names of the posts are Wikidata's labels, the Russian and Ukrainian ones are written by hand for
this game, and the words of the line (born, posts, since, until) are the game's. A fact that cannot be right (a birth year after the person's first
post) is left out. Such an entry is `[text, the Wikidata item's id, "wikidata"]`, and the game shows «Wikidata» (a link to
`https://www.wikidata.org/wiki/<id>`) and «CC0 1.0» under it, not Wikipedia and its licence.
