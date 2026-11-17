"use client";

import Dictation from "@/components/voice/Dictation";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Flag, Loader2, Search } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import CountryFlag from "@/components/Flag";
import AppHeader from "@/components/AppHeader";
import SiteFooter from "@/components/SiteFooter";
import DownloadButton from "@/components/DownloadButton";
import CountryDetails from "@/components/game/CountryDetails";
import DateFacts from "@/components/pick/DateFacts";
import Portrait from "@/components/game/Portrait";
import WorldMap from "@/components/map/WorldMap";
import { ui } from "@/components/ui/classes";
// The leaf modules (cabinet, dateFigures, about), not advisors, figures and role, which pull in the schemas.
import { ADVISOR_POST, ADVISOR_TITLES, STANDARD_MINISTRIES } from "@/engine/cabinet";
import { formatDate, yearOf } from "@/engine/calendar";
import { figuresOn } from "@/engine/dateFigures";
import { personName } from "@/engine/people";
import { getScenario, newGamePath, SCENARIO_ORDER, startsOf } from "@/engine/scenarios";
import { nationalAccounts, seedEconomies } from "@/engine/economy";
import { peopleByOwner } from "@/engine/provinces";
import { ABOUT_CHARS } from "@/engine/about";
import { regionsByOwner, startingWorld } from "@/engine/world";
import { sidesOf } from "@/engine/sides";
import { tr } from "@/engine/text";
import { COMMAND_SCOPES, GAME_MODES, ROLE_KINDS, type CommandScope, type CountryState, type GameMode, type OfficialPost, type RoleKind, type ScenarioId, type StartVariant } from "@/engine/types";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";
import { plainDate } from "@/lib/faq";
import { useMap } from "@/lib/maps";
import { whenIdle } from "@/lib/idle";
import { loadPeople, usePeopleReady } from "@/lib/people";

/** The roles to pick: the four, and two ways to start in opposition alone – a dissident at home, an émigré abroad. */
type PickedRole = RoleKind | "dissident" | "emigre";
const PICKED_ROLES: readonly PickedRole[] = [...ROLE_KINDS.slice(0, 2), "dissident", "emigre", ...ROLE_KINDS.slice(2)];

/** Starts the people download (lib/people.ts) if it is not in yet: the card's portraits, the figures and the new game wait for it. */
const warmPeople = () => void loadPeople().catch(() => undefined);
// What starting a game takes, none of it on the date page's first load: createGame and the turn's rules behind it, the
// saves' code that holds the game for /play (with the save schema), the start's telemetry (it asks engine/tutorial.ts,
// which makes games too). Fetched when the browser is idle or the player reaches for "Play as".
const loadStart = () => Promise.all([import("@/engine/setup"), import("@/lib/saves"), import("@/lib/telemetry/game")]);
const warmStart = () => {
  warmPeople();
  void loadStart().catch(() => undefined);
};

/** Pick a country for a scenario: the start-date map, a searchable list, the briefing, and the start (the date's day or the week before). */
export default function PickClient({ scenarioId, variant = null }: { scenarioId: ScenarioId; variant?: StartVariant | null }) {
  const router = useRouter();
  const { t, text, locale } = useI18n();
  // Addresses stay in the page's language: /ru/new/1939/eve.
  const localized = useLocalePath();
  // The start the card chose, switched here without leaving the page: the address follows, so a reload or a shared link opens the same start.
  const [chosen, setChosen] = useState<StartVariant | null>(variant);
  const starts = startsOf(scenarioId);
  const scenario = getScenario(scenarioId, chosen);
  const chooseStart = (next: StartVariant | null) => {
    // A start played as one country (the tutorial) has nothing to pick here: it begins at once.
    if (next && getScenario(scenarioId, next).player) return router.push(localized(newGamePath(scenarioId, next)));
    setChosen(next);
    window.history.replaceState(null, "", localized(newGamePath(scenarioId, next)));
  };
  const { map, error } = useMap(scenario.map);
  // The rulers and ministers of the start are named from the people data. It is not on the map's path: it loads once
  // the map has drawn (below), or at once when the player reaches for 'Play as' or a role.
  const peopleReady = usePeopleReady();
  const [selected, setSelected] = useState<string | null>(scenario.featured[0] ?? null);
  const [query, setQuery] = useState("");
  const [starting, setStarting] = useState(false);
  const [mode, setMode] = useState<GameMode>(GAME_MODES[0]);
  // Who the player is: the country's leader, or its opposition as they describe it in a paragraph (engine/role.ts).
  // The role picked, and how an opposition starts (engine/role.ts OppositionStart): a dissident or an émigré is an opposition of one.
  const [picked, setPicked] = useState<PickedRole>("leader");
  const role: RoleKind = picked === "dissident" || picked === "emigre" ? "opposition" : picked;
  const [about, setAbout] = useState("");
  // A minister's ministry or a general's command, and who they are: a person of the date or one of the player's own (engine/figures.ts).
  const [post, setPost] = useState<OfficialPost>("foreign");
  const [scope, setScope] = useState<CommandScope>("front");
  const [front, setFront] = useState("");
  const [figureName, setFigureName] = useState("");
  const [picks, setPicks] = useState<Record<string, string>>({});
  const figureRole = role === "minister" || role === "general";
  const figurePost: OfficialPost = role === "general" ? "military" : post;
  // figuresOn reads the people data: `peopleReady` is read here so the list fills in when it arrives, not left empty.
  const candidates = useMemo(
    () => (figureRole && selected && peopleReady ? figuresOn(scenario.id, selected, figurePost) : []),
    [figureRole, selected, peopleReady, scenario.id, figurePost],
  );
  const pickKey = `${scenario.id}|${selected}|${figurePost}`;
  // The first person of the date unless the player picked another, or someone of their own ("").
  const personId = picks[pickKey] ?? candidates[0]?.id ?? "";

  // The starting world with every country's economy, as a new game will have it. None of it reads the people data,
  // so the map, the list and the card do not wait for it.
  const world = useMemo(
    () => (map ? seedEconomies({ ...startingWorld(scenario, map.regions), scenarioId: scenario.id }, map.index.regions) : null),
    [map, scenario],
  );
  const accounts = useMemo(
    () => (world && map ? nationalAccounts({ ...world, date: scenario.startDate }, map.index.regions) : null),
    [world, map, scenario],
  );
  const counts = useMemo(() => (world ? regionsByOwner(world) : new Map<string, string[]>()), [world]);
  const population = useMemo(() => (world ? peopleByOwner(world.regions, map?.index) : new Map<string, number>()), [world, map]);
  // The map in a commit of its own, after the list and the card: its first picture is the page's heaviest render, and the
  // country's figures need not wait behind it. The pair is memoised, so the deferred value changes only when they do.
  const drawable = useMemo(() => (map && world ? { map, world } : null), [map, world]);
  const shown = useDeferredValue(drawable);
  // The map's diplomatic view of the picked country, from the start date's wars and treaties; no player yet, so no fog.
  const diplomacy = useMemo(() => ({ subject: selected, sides: selected ? sidesOf(scenario, selected) : {} }), [scenario, selected]);

  const groups = useMemo(() => {
    if (!world) return null;
    const q = query.trim().toLowerCase();
    const matches = (tag: string) => {
      const c = world.countries[tag];
      return !q || [tr(c.name, "en"), tr(c.name, locale), tag].some((s) => s.toLowerCase().includes(q));
    };
    const all = Object.keys(world.countries).filter(matches);
    const byName = (a: string, b: string) => text(world.countries[a].name).localeCompare(text(world.countries[b].name), locale);
    const featured = scenario.featured.filter((tag) => all.includes(tag));
    const dormant = all.filter((tag) => world.countries[tag].dormant && !featured.includes(tag)).sort(byName);
    const rest = all.filter((tag) => !featured.includes(tag) && !dormant.includes(tag)).sort(byName);
    return { featured, dormant, rest };
  }, [world, query, locale, scenario.featured, text]);

  // Once the map has drawn, in idle time: the people data (for the card's portraits and the new game) and the game's
  // own code, so 'Play as' neither waits for the download nor compiles ~800 KB of modules after the click. The import
  // only warms Turbopack's module cache; /play then takes the same instances from it.
  const drawn = Boolean(shown);
  useEffect(() => {
    if (!drawn) return;
    return whenIdle(() => {
      warmStart();
      void import("@/components/game/GameClient").catch(() => undefined);
    });
  }, [drawn]);

  const start = async () => {
    if (!map || !selected) return;
    setStarting(true);
    try {
      // Let the spinner paint before the engine's work: createGame holds the main thread for over a second on a phone.
      await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
      // createGame names every country's rulers from the people data, and the click may have come before it, or
      // before createGame's own code.
      const [[{ createGame }, { holdNewGame }, { trackGameStart }]] = await Promise.all([loadStart(), loadPeople()]);
      // The first person of the date, as the picker shows them once the people are in, unless the player picked another.
      const person = picks[pickKey] ?? (figureRole ? figuresOn(scenario.id, selected, figurePost)[0]?.id : undefined) ?? "";
      const chosen = figureRole ? { kind: role, post, scope, front, ...(person ? { personId: person } : { person: figureName }) } : { kind: role, about, ...(picked === "dissident" || picked === "emigre" ? { as: picked } : {}) };
      const state = createGame(scenario, map.regions, selected, new Date(), locale, { mode, role: chosen });
      // Handed to /play in memory: lib/saves.ts writes it from there, so the click does not wait for a full save.
      holdNewGame(state);
      trackGameStart(state);
      router.push(`/play/${state.id}`);
    } catch {
      setStarting(false);
    }
  };

  const country = world && selected ? world.countries[selected] : null;
  // Before the world is counted, the picked country as startingWorld seeds it (engine/world.ts): its card – the page's largest
  // picture – is drawn by the server at once, and its figures fill in when the map has come and been counted.
  const seed = selected ? scenario.countries[selected] : undefined;
  const seeded = useMemo<CountryState | null>(
    () => (seed && selected ? { tag: selected, name: seed.name, color: seed.color, leader: seed.leader, government: seed.government, ...(seed.dormant ? { dormant: true } : {}) } : null),
    [seed, selected],
  );
  const card = world ? country : error ? null : seeded;

  const listButton = (tag: string) => {
    const c = world!.countries[tag];
    const active = tag === selected;
    return (
      <button
        key={tag}
        type="button"
        onClick={() => setSelected(tag)}
        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-bold transition-all ${
          active ? "bg-ink text-on-ink" : "text-ink hover:bg-warm"
        }`}
      >
        <CountryFlag tag={c.tag} scenario={scenario.id} color={c.color} size="sm" />
        <span className="min-w-0 flex-1 truncate">{text(c.name)}</span>
      </button>
    );
  };

  const list = (
    <div className={`${ui.card} flex min-h-[320px] flex-col overflow-hidden lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] xl:static xl:h-full xl:max-h-none`}>
      <div className="border-b border-divider p-3">
        <label className="flex items-center gap-2 rounded-xl border border-line bg-page/70 px-3 focus-within:border-ink focus-within:bg-surface">
          <Search className="h-4 w-4 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("pick.search")}
            className="w-full bg-transparent py-2.5 text-sm font-medium text-ink outline-none placeholder:text-faded"
          />
        </label>
      </div>
      <div className="max-h-[60vh] min-h-0 flex-1 overflow-y-auto p-2 lg:max-h-none">
        {groups && (
          <>
            {groups.featured.length > 0 && (
              <>
                <div className={`${ui.label} px-3 pt-2 pb-1`}>{t("pick.featured")}</div>
                {groups.featured.map(listButton)}
              </>
            )}
            {groups.dormant.length > 0 && (
              <>
                <div className={`${ui.label} px-3 pt-4 pb-1`}>{t("pick.dormant")}</div>
                {groups.dormant.map(listButton)}
              </>
            )}
            {groups.rest.length > 0 && (
              <>
                <div className={`${ui.label} px-3 pt-4 pb-1`}>{t("pick.all")}</div>
                {groups.rest.map(listButton)}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );

  // The list on the left, the map and the briefing (the start button in its
  // footer) in the middle, the chosen country on the right. On wide screens the page
  // itself stays put and each column scrolls on its own. Narrower screens
  // move the country under the map, phones stack everything.
  return (
    <div className="flex min-h-screen flex-col xl:h-dvh xl:min-h-0 xl:overflow-hidden">
      <AppHeader back={localized("/")} title={<h1 className="truncate">{text(scenario.title)}</h1>} subtitle={`${formatDate(scenario.startDate, locale)} · ${t("pick.title")}`} />

      <main className="mx-auto grid w-full max-w-[1600px] flex-1 items-start gap-4 p-4 lg:grid-cols-[240px_minmax(0,1fr)] xl:min-h-0 xl:grid-cols-[260px_minmax(0,1fr)_360px] xl:grid-rows-[minmax(0,1fr)] xl:items-stretch">
        <aside className="order-2 lg:order-none lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-stretch xl:row-span-1 xl:min-h-0">{list}</aside>

        <div className="order-1 flex min-w-0 flex-col gap-4 lg:order-none lg:col-start-2 lg:row-start-1 xl:min-h-0 xl:overflow-y-auto">
          {/* The map gives way so the start button stays in view, but no further than 240px: a taller briefing scrolls the column instead. */}
          <div className={`${ui.card} relative aspect-[1000/540] min-h-[240px] w-full overflow-hidden`}>
            {shown ? (
              <WorldMap
                topology={shown.map.topology}
                regions={shown.world.regions}
                countries={shown.world.countries}
                selected={selected}
                era={scenario.id}
                year={yearOf(scenario.startDate)}
                onSelect={(tag) => tag && setSelected(tag)}
                diplomacy={diplomacy}
                className="h-full w-full"
              />
            ) : (
              <div className="grid h-full place-items-center text-sm font-medium text-muted">
                {error ? t("error.network_error") : (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("pick.loading")}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className={`${ui.card} p-5`}>
            {starts.length > 1 && (
              <div className="mb-4 border-b border-divider pb-4">
                <div className={`${ui.label} mb-2`}>{t("start.label")}</div>
                <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={t("start.label")}>
                  {/* Each start is a link to its own address, so search engines reach the week before from the day and back;
                      a plain click switches here without leaving the page, a click with a modifier opens the address. */}
                  {starts.map((v) => (
                    <Link
                      key={v ?? "day"}
                      href={localized(newGamePath(scenarioId, v))}
                      role="radio"
                      aria-checked={chosen === v}
                      onClick={(e) => {
                        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        e.preventDefault();
                        chooseStart(v);
                      }}
                      className={`${ui.segment} ${chosen === v ? ui.segmentOn : ui.segmentOff} flex flex-col items-start gap-0.5 text-left`}
                    >
                      <span className="tabular-nums">{formatDate(getScenario(scenarioId, v).startDate, locale)}</span>
                      <span className={`text-2xs font-black uppercase tracking-widest ${chosen === v ? "text-ink" : "text-muted"}`}>{t(v && getScenario(scenarioId, v).player ? "start.tutorial" : v ? "start.eve" : "start.day")}</span>
                    </Link>
                  ))}
                </div>
                <p className="mt-2 text-xs font-medium text-muted">{t(chosen ? "pick.start.eve.hint" : "pick.start.day.hint")}</p>
              </div>
            )}
            <h2 className={`${ui.label} mb-2`}>{t("pick.briefing")}</h2>
            <p key={chosen ?? "day"} className="text-sm font-medium leading-relaxed text-ink animate-in fade-in duration-300">
              {text(scenario.briefing)}
            </p>
            <div className="mt-4 border-t border-divider pt-4">
              <div className={`${ui.label} mb-2`}>{t("pick.mode")}</div>
              <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={t("pick.mode")}>
                {GAME_MODES.map((m) => (
                  <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={`${ui.segment} ${mode === m ? ui.segmentOn : ui.segmentOff}`}>
                    {t(`pick.mode.${m}`)}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs font-medium text-muted">{t(`pick.mode.${mode}.hint`)}</p>
            </div>
            <div className="mt-4 border-t border-divider pt-4">
              <div className={`${ui.label} mb-2`}>{t("pick.role")}</div>
              <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={t("pick.role")}>
                {/* Reaching for a role starts the people download: a minister's or a general's picker lists people of the date. */}
                {PICKED_ROLES.map((r) => (
                  <button key={r} type="button" role="radio" aria-checked={picked === r} onClick={() => setPicked(r)} onPointerDown={warmPeople} onFocus={warmPeople} className={`${ui.segment} ${picked === r ? ui.segmentOn : ui.segmentOff}`}>
                    {t(`pick.role.${r}`)}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs font-medium text-muted">{t(`pick.role.${picked}.hint`)}</p>
              {role === "opposition" && (
                <label className="mt-3 block">
                  <span className={`${ui.label} mb-1 flex items-baseline justify-between gap-2`}>
                    {t("pick.role.about")}
                    <span className="font-medium normal-case tracking-normal tabular-nums">
                      {about.length}/{ABOUT_CHARS}
                    </span>
                  </span>
                  <Dictation id="pick-about" set={setAbout} max={ABOUT_CHARS}>
                    <textarea
                      value={about}
                      onChange={(e) => setAbout(e.target.value)}
                      maxLength={ABOUT_CHARS}
                      rows={4}
                      placeholder={t("pick.role.aboutPlaceholder")}
                      className={`${ui.input} resize-y py-2 text-sm leading-relaxed`}
                    />
                  </Dictation>
                </label>
              )}
              {figureRole && (
                <div className="mt-3 flex flex-col gap-3">
                  {role === "minister" ? (
                    <div>
                      <div className={`${ui.label} mb-2`}>{t("pick.figure.post")}</div>
                      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={t("pick.figure.post")}>
                        {STANDARD_MINISTRIES.map((a) => (
                          <button key={a} type="button" role="radio" aria-checked={post === ADVISOR_POST[a]} onClick={() => setPost(ADVISOR_POST[a])} className={`${ui.segment} ${post === ADVISOR_POST[a] ? ui.segmentOn : ui.segmentOff}`}>
                            {text(ADVISOR_TITLES[a])}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className={`${ui.label} mb-2`}>{t("pick.figure.scope")}</div>
                      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={t("pick.figure.scope")}>
                        {COMMAND_SCOPES.map((s) => (
                          <button key={s} type="button" role="radio" aria-checked={scope === s} onClick={() => setScope(s)} className={`${ui.segment} ${scope === s ? ui.segmentOn : ui.segmentOff}`}>
                            {t(`pick.figure.scope.${s}`)}
                          </button>
                        ))}
                      </div>
                      {scope === "front" && (
                        <label className="mt-2 block">
                          <span className={`${ui.label} mb-1 block`}>{t("pick.figure.front")}</span>
                          <input value={front} onChange={(e) => setFront(e.target.value)} maxLength={80} placeholder={t("pick.figure.frontPlaceholder")} className={`${ui.input} py-2`} />
                        </label>
                      )}
                    </div>
                  )}
                  <div>
                    <div className={`${ui.label} mb-2`}>{t("pick.figure.person")}</div>
                    {candidates.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t("pick.figure.person")}>
                        {[...candidates.map((p) => ({ id: p.id, person: p })), { id: "", person: null }].map(({ id, person }) => {
                          const on = personId === id;
                          const label = person ? personName(person, locale) : t("pick.figure.someone");
                          return (
                            <button
                              key={id || "someone"}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              onClick={() => setPicks((all) => ({ ...all, [pickKey]: id }))}
                              className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 text-xs font-bold transition-all ${on ? "border-ink bg-divider text-ink" : "border-line text-muted hover:text-ink"}`}
                            >
                              {/* A portrait only of the person themselves; someone without one has none. */}
                              {person?.portrait && <Portrait portrait={person.portrait} gender={person.gender} name={label} size="xs" />}
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : !peopleReady ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted" aria-hidden />
                    ) : (
                      <p className="text-xs font-medium text-muted">{t("pick.figure.none")}</p>
                    )}
                    {/* Not while the people are loading: the first of them would take the place of a name typed meanwhile. */}
                    {!personId && peopleReady && (
                      <input value={figureName} onChange={(e) => setFigureName(e.target.value)} maxLength={80} placeholder={t("pick.figure.namePlaceholder")} className={`${ui.input} mt-2 py-2`} />
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
              <p className="min-w-0 flex-1 text-xs font-medium text-muted">{t("pick.hint")}</p>
              {country && (
                <button type="button" onClick={start} onPointerDown={warmStart} onFocus={warmStart} disabled={starting || !map} className={`${ui.primary} max-w-full px-5 py-3 text-sm`}>
                  {starting ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Flag className="h-4 w-4 shrink-0" />}
                  <span className="truncate">{t("pick.start", { country: text(country.name) })}</span>
                </button>
              )}
            </div>
            <DownloadButton variant="link" why className="mt-3 text-xs" />
          </div>

          <DateFacts key={chosen ?? "day"} scenarioId={scenarioId} variant={chosen} />

          {/* The world of the start in a few paragraphs, folded away under the briefing, and the way to the other dates. */}
          <div className={`${ui.card} p-5`}>
            <details key={chosen ?? "day"} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <h2 className={ui.label}>{t("pick.story.title", { date: plainDate(scenario.startDate, locale) })}</h2>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="mt-3 grid gap-3 text-sm font-medium leading-relaxed text-ink">
                {text(scenario.story)
                  .split(/\n\s*\n/)
                  .map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
              </div>
            </details>
            <nav aria-labelledby="other-dates" className="mt-4 border-t border-divider pt-4">
              <h2 id="other-dates" className={`${ui.label} mb-2`}>
                {t("pick.otherDates")}
              </h2>
              <ul className="flex flex-wrap gap-1.5">
                {SCENARIO_ORDER.filter((id) => id !== scenarioId).map((id) => (
                  <li key={id}>
                    <Link href={localized(newGamePath(id))} title={text(getScenario(id).title)} className={`${ui.secondary} px-3 py-1.5 text-xs tabular-nums`}>
                      {id} · {text(getScenario(id).title)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <aside className="order-3 min-w-0 lg:order-none lg:col-start-2 lg:row-start-2 xl:col-start-3 xl:row-start-1 xl:min-h-0 xl:overflow-y-auto">
          {/* One frame from the first picture to the counted figures: the same element, so it is painted once. */}
          {card && (
            <div className={`${ui.card} p-5`} aria-busy={!world}>
              <CountryDetails
                country={card}
                scenario={scenario.id}
                regionCount={world ? (counts.get(card.tag)?.length ?? 0) : 0}
                population={world ? (population.get(card.tag) ?? 0) : undefined}
                accounts={world ? accounts?.get(card.tag) : undefined}
                detailed
                wars={scenario.wars.map((w) => ({ ...w }))}
                alliances={scenario.alliances.map((a) => ({ ...a }))}
                countries={world?.countries ?? {}}
                brief
                pending={!world}
              />
            </div>
          )}
        </aside>
      </main>
      {/* Wide screens keep the page still, each column scrolling on its own: the footer is for the scrolling page of narrower ones (and for search engines, which read phones'). */}
      <SiteFooter dates={false} className="mx-auto mb-8 w-full max-w-[1600px] px-4 xl:hidden" />
    </div>
  );
}
