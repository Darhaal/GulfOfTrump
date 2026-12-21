# The public demo on Vercel

The site testers open is the game itself built in **demo mode**:

- the offline game master answers every request, so a turn costs nobody's
  plan and changes almost nothing;
- ChatGPT sign-in is switched off;
- a strip under the header says it is a demo and links to the front page's
  "Play for real" section: how to run the game locally, the source and the
  bug forms;
- the front page begins with four played games to open (below).

Real play stays local, on each player's own ChatGPT plan. OpenAI's terms keep
a player's tokens and requests on their own machine
([ai-providers.md](ai-providers.md)), so the hosted copy is a demo and stays
one.

**On Vercel the demo needs no flag**: a build there is always the demo, since
the game recognises Vercel's own variables. On another host set the flag
before the build — `NEXT_PUBLIC_` variables are baked into it.

The front page's "Play for real" section offers the Windows app from the
public repository's latest release.

## Setting it up

1. Import the public repository `Darhaal/GulfOfTrump` into Vercel (framework:
   Next.js; build and install commands as detected).
2. Node.js 22.x in the project settings.
3. Environment variable, for Production and Preview:

   | Name | Value |
   |------|-------|
   | `NEXT_PUBLIC_GOT_DEMO` | `1` |
   | `NEXT_PUBLIC_YANDEX_VERIFICATION` | Yandex Webmaster's code, once there is one ([seo.md](seo.md)) |
   | `NEXT_PUBLIC_BING_VERIFICATION` | Bing Webmaster Tools' code, once there is one |
   | `NEXT_PUBLIC_GA_ID` | Google Analytics 4 measurement id (`G-…`), Production only ([analytics.md](analytics.md)) |

   Leave the Supabase variables unset: the demo has no accounts, and saves
   stay in the visitor's browser.
4. Deploy. Every push to `main` deploys again.

## What demo mode changes

| Where | Locally | Demo |
|-------|---------|------|
| Game master | ChatGPT (or the mock with `GOT_MOCK_AI=1`) | The mock, always |
| Request guard | Loopback hosts only | Any host; same-origin and JSON checks stay, a write must carry the page's Origin, and a game request is read only up to 4.4 MB (`DEMO_MAX_BODY`), just under the 4.5 MB a Vercel function takes; the pages send it gzipped (`lib/api.ts`) and the server reads it up to 16 MB unpacked (`DEMO_MAX_TEXT`), a plain body as before |
| Content-Security-Policy | None | Its own origin, Google Analytics, the voice's hosts (`demoCsp` in `next.config.ts`) |
| `GET /api/ai/status`, `/api/ai/usage` | Asked once per page, shared by its screens | Not asked: the page knows the answer |
| `POST /api/ai/connect`, `/disconnect` | Sign-in | 403 `demo` |
| Interface | — | Demo strip; "Play for real" on the front page |
| Played games | Quiet examples below "Your games"; one opens as a copy among them | "Open a played game" first on the front page; one opens in memory |

The map files travel with the functions through `outputFileTracingIncludes`
in `next.config.ts`, since the game routes read them from disk: only
`public/maps/*.json`, not the detail layer's 765 tiles in `public/maps/detail`,
which only the browser reads.

The detail tiles are served with `Cache-Control: public, max-age=31536000,
immutable` (`next.config.ts`) and asked for with their set's version
(`?v=`, a hash of the set's tiles in `index.json`), so a returning player
fetches only areas not seen before, and a rebuild that changes a set changes
its URLs. `index.json` and every other file in `public` keep the host's
default (on Vercel `public, max-age=0, must-revalidate`: checked on each
visit, a 304 when unchanged). A rebuild with unchanged sources writes the
same bytes, so `npm run maps` adds nothing to history.

## Played games

A turn of the offline game master shows little of the game, so the demo's
front page offers four games already played, to open at their last turn:
Austria-Hungary from 28 June 1914, Poland from 1 September 1939, the United
States from 2 August 1964 and Ukraine from 24 February 2022. Their turns,
the ministers' views and answers, letters and the army's organisation were
written for them and run through the engine's own path, in English, Russian
and Ukrainian; the Store's screenshots are taken from the same games
(`scripts/screens.mjs`).

- **Files**: `public/played/<game>.<locale>.gotsave`, sealed like an
  exported save, served as static files. A visitor fetches one, in the
  interface language, only when the game is opened: 72–222 KB (15 files,
  1.8 MB in all). They are served as `text/plain` (`next.config.ts`), so
  the host compresses them: 55–168 KB on the wire. Most of a file
  is the world's state (about 2,700 provinces and every country), not
  the chronicle, so trimming the chronicle would save little.
- **Opening**: the front page reads the file as "Import a save" reads one
  (`openSave`, then the schema) and goes to the game, which runs the save's
  migrations and `refreshSave` as for any save; a game from before a new
  migration keeps opening. The demo keeps it in memory, under its own id,
  and `/play/<id>` opens it again from its file after a reload; the app
  adds a copy to the player's games, which keeps the game's seed.
- **Playing on**: from the last turn the demo's offline game master plays.
  The front page says so before a game opens, and while one plays, the
  strip under the header says which turns were written for it.
- **The list**: `src/lib/played.ts` – each game's file, id, country, dates,
  turn and its line on the front page (`played.line.*` in
  `src/i18n/messages.ts`).
- **Writing them again** after the game's state changes shape, or after a
  game's script in `scripts/screens/games/` changes (the public copy of the
  repository ships the files but not the games' scripts or the test runner):

  ```bash
  npm run played                                  # all four, every language
  SCREENS_GAMES=1939-poland npm run played        # only these
  ```

  The files change only when a game does: the seal's nonce is fixed.
  `tests/played.test.ts` opens each file in every language through the
  schema, the migrations and `refreshSave`, and checks what the front page
  says of it, its size and its dashes.

## Checking a build before it goes up

```bash
NEXT_PUBLIC_GOT_DEMO=1 npm run build
NEXT_PUBLIC_GOT_DEMO=1 npm start
```

Open http://127.0.0.1:3000: the demo strip shows, a turn ends instantly with
`[mock]` text, and Settings says sign-in is not available. Open a played
game: it opens at its last turn in the interface language, the strip says
its turns were written for it, and End turn plays on with the offline game
master.

## Checking it once it is up

After each deploy of the demo:

- **The detail tiles' cache.** A tile answers with
  `Cache-Control: public, max-age=31536000, immutable`, and `index.json` with
  the host's default (`public, max-age=0, must-revalidate`). Take a set's
  version (`v`) from the live `index.json`:

  ```bash
  curl -s https://thegulfoftrump.com/maps/detail/index.json | node -e "process.stdin.on('data', (d) => console.log(JSON.parse(d).sets['1914'].v))"
  curl -sI "https://thegulfoftrump.com/maps/detail/1914/d0_-4.json?v=<v>" | grep -i cache-control
  curl -sI https://thegulfoftrump.com/maps/detail/index.json | grep -i cache-control
  ```

  If the tile shows `max-age=0`, the header rule in `next.config.ts` did not
  reach the host: players then check every tile on every visit (no wrong
  map, only round trips).
- **The detail on screen.** Open a played game, zoom in past level 3 over a
  coast: the coast gains its detail within a second or two, and the
  console shows no error for `/maps/detail/`.
