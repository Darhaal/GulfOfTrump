# Roadmap

What comes next for Gulf of Trump, in order. There are no dates: a step is
done when it works, and testers' reports can reorder what follows.

The game stays a sandbox – no goals, no score, no end. The guiding idea from
here on: **the player is one participant in history, not its hero.** The
world should move on its own, and every result should hold up to scrutiny.

## Released

Each version's full list is in [CHANGELOG.md](CHANGELOG.md).

- **1.0.0-beta** (19 October 2026): the code public, a demo site, five start
  dates, laws and symbols, the pillars of power, crises, special operations.
- **1.0.1–1.0.5** (19–22 October): the Windows app and the Microsoft Store,
  eight dates, a timelapse, politics, elections and coups in every country,
  world news, a living world and the fog of war, fronts that move, the game
  in oil, a turn in stages, parliament.
- **1.0.6** (26 October): a tutorial, playing a minister or a general,
  cabinet intrigues, crises in stages, a start a week before the date.
- **1.0.7** (7 November): twelve dates, twenty orders a turn, energy and the
  atom, civil wars, the space race, joint actions, a finer map.
- **1.0.8** (17 November): strategies for decades, technology without a tree,
  intelligence in the fog, elections by each country's system, repressions
  by name, the USSR coming apart, turns of hours and days, a nuclear strike,
  general mobilisation.
- **1.0.9** (21 December): your own API key or a model on your computer, a
  newspaper for every turn, a map with relief, wars fought as they were,
  money and prices, national movements and unrecognised states, history on
  its day, leaders who die.
- **1.0.10** (25 December): a question before your war ends or land is given away, long
  games in the cloud and a choice between two copies of one game, arms deals
  paid in full, a first turn of a week, faster turns in the world wars, a
  painted start screen, prepared starts on every date.

## Being made: 1.0.11 – oil, roles, regions and any year

- **The price of oil, first.** A country sets how much of its oil it pumps and
  what an ally or a customer pays for it, and can call other sellers to join a
  cut. The world's price follows from what is missing on the market.
- **Wars closer to the record.** The fall of France in 1940, reserves moved by
  rail, heights on the map, Britain's army in the West in 1914, Italy in
  Africa in 1940, supply far from home, and the losses of a fight.
- **Roles beyond the leader.** The opposition, a minister or a general, each
  a game of its own – the first part of "Play a person" below.
- **Regions and their heads.** A governor or the head of a region plays its
  land inside the state, and the unrecognised states stand on the map where
  they ruled.
- **Any year from 1900**, besides the twelve dates, built by the game master.
- Then the cheaper and proven turns below, and the simulation-quality bar.

## Simulation quality (the 1.0.11 bar)

Not new mechanics: proof that the world left alone produces plausible
alternate histories over 10–30 years, and the fixes the proof asks for. The
statistics bound the implausible – explosions, freezes, causeless flips,
impossible conquests – and never ask for a minimum of wars: long quiet
stretches are history too.

The bar for 1.0.11: a hundred independent histories of twenty years from any
of the twelve dates, each different and each internally logical. The
statistics move to all the dates, the economies stop drifting to one era
trend, elections and wartime follow real patterns, and the people of a
country evolve with the game after the start instead of following the real
history of their region.

| Criterion | How it is measured | Assertion |
|---|---|---|
| Impossible wars | provinces taken (a front crossing the middle, or the whole) by a side whose best reach there is below 0.15, beyond its limited aims, or annexed unheld; wars begun far short of the means | none, in every seed; wars begun far short (attack means below 0.3) – none but history's dates |
| Territory | a state-invariant checker every turn (owners and holders that exist, fronts in range and inside a war, behind-the-front marks, no land held without a war beyond the start's standing occupations, wars, blocs, sanctions and plans that point at real countries) and the save schema every 12 turns | none, in every seed and in the ordinary suite's long runs |
| Peaceful life | policies adopted a year, programmes run to their end, growth a year per country (median, lowest, highest), states that ever act (and by half of the alphabet) | someone acts every year (no stretch of 12 months with nobody acting) |
| Political stability | regime changes and course resets with their recorded cause; flips within a year (a regime back and forth, a course set twice, policies that undo each other, sanctions on and off) | no regime change or flip without a cause (an election, a coup, a new government, trouble at home) |
| Blocs | trust, tension and threat inside every bloc and pact formed, and what explains it (a shared threat, an accord after talks, a trusted leader) | no bloc between open enemies (trust ≤ −50 or tension ≥ 60) |
| Diversity | distinct histories, distinct sets of wars, and provinces whose owner differs between two seeds | at least half the seeds tell different histories |
| Long runs | time a turn, economies out of bounds (debt, inflation, growth, joblessness), wars begun a decade | slowest turn under 20 s, median under 3 s; growth beyond ±15% in at most a handful of country-years a decade; at most 16 wars a decade in 1914 and 1939, 10 in 1950 and 1964, 12 after 1991's breakups, 8 from 1999 |
| Causality | counterfactuals: the same seeds with one change (lower tension, more trust, a great power's word withdrawn, a government's support crashed before its election, no fleet for a distant war), paired, with a 95% interval and McNemar's test | no change moves the odds the wrong way beyond noise; the clearest (tension, guarantee, trouble at home, fleet, the fall of a crashed government) must move them the right way |

**Done:** fair caps on the world's peaceful plans and incidents (every
government casts its dice, a seeded priority by need and weight decides when
the cap binds, and the caps are backstops, not quotas); the game master and
the news limited by relevance instead; the multi-seed harness
(`WORLD_STATS=1`, reports in docs/playtests/world-stats-2022.md and
world-stats-1939.md, chronicles beside them) and the counterfactuals
(docs/playtests/world-counterfactuals.md); and the contained fixes they
found (docs/world.md, "What the statistics changed"): an ally's land
returned to it, fronts that end with their war, treaties that defend only
the attacked, neighbours by land that need no fleet, patrons that back
only their own quarrels, blocs in their own part of the world, goodwill
that holds a quarrel back, coups that follow trouble, sanctions that stand
a year. With them every seed of both dates and both modes passes every
assertion (eight seeds each; two 2022 seeds played thirty years pass
too), and every counterfactual moves the odds the expected way.

**Done, second pass** (docs/world.md, "Simulation quality, second pass"):
the statistics on all eight dates for twenty years (up to a hundred seeds a
date, in pieces, cached; date-aware bounds; one overview page,
docs/playtests/world-stats.md); elections calibrated to reality (incumbents
lose 35–50% of free elections, most after a slump, fewest in a boom) and put
off in wartime – war on the country's soil or a strong enemy at its door,
and the player's under martial law – in the news and for the game master;
a trend of each country's own (the frontier, catching up by literacy,
government, stability, openness and peace, and its people's growth), so
Japan, West Germany and South Korea can grow fast and a closed or war-torn
country lags; demography that follows the game (cohorts kept per country
from the start's history, births and deaths by the game's own conditions,
natural growth that moves the population; save step 38); a tutorial whose
verdicts answer the orders its script does not expect; and an "other"
budget line that matters (the state runs down below its usual share, so it
is no longer every order's purse).

**Remains** (docs/world.md, "Still open"): more seeds per date (four so
far on a shared machine; the harness takes a hundred) and the historical
mode on the dates after 1939; the Western front of 1914, which did not
open while armies stayed at their peacetime size (Germany 0.8 million in
August 1914, history's 3.8 – a general mobilisation now raises them, to be
measured), and a frontage by era; a draft that grows an army abroad
(America's of 1917); human capital richer than literacy (schooling, institutions), so
the modern eras' catching up is not ranked by literacy alone; and the
statistics and counterfactuals run on a schedule rather than by hand.

## Next: turns that are cheaper and proven

1. **Lighter turns.** Detail only where it matters – the front, the
   neighbours, the allies, the great powers – and a summary of the rest. A
   short context for ministers and diplomats. Target: 6–10 thousand tokens a
   turn and 2–4 thousand a message, down from 12–23 and 6–16.
2. **Campaigns as tests.** Reproducible games that check the simulation, not
   just the shape of the data:
   - a war, an economic crisis, a state falling apart;
   - long games of 50–100 turns.

   They catch results no state could achieve, numbers that drift, and stories
   that contradict the map.
3. **The first ten minutes.**
   - A 1939 campaign that makes you want to go on after ten turns.
   - A first screen that shows a real game.
   - Readable small labels on the map, and a legend for the front lines.
   - A short video of orders and their consequences.
4. **Actors beyond states**: parties, armed movements, companies and elites.
5. **Chain reactions.** A shock in one country spreads through prices, trade
   and politics, and reaches yours turns later.

## Then: a living world

The test: if the player does nothing for ten turns, the world still changes,
and in ways that make sense. That can mean elections, reforms, alliances,
crises or breakthroughs, not only wars.

1. **Countries with intentions.** Each has goals, a leader with an agenda,
   and plans that last several turns. It remembers who helped it and who
   betrayed it. A country preparing an operation does not forget it because
   the player turned to reforms.
2. **Relations and tension** between the countries that matter: trust,
   interests, dependence, fear and commitments. What a government promises in
   public can differ from what it intends.
3. **Crises that grow in stages**: an incident, then escalation, preparation,
   a decision and an outcome. The odds come from the state of the world.
   Seeded dice mean reloading a save does not reroll them. In one game a
   crisis ends in war, in another it fades.
4. **Politics that steer policy.** The engine now keeps every country's
   support, stability, elections and coups; next, they should change what a
   government does abroad. A crisis in Spain can change Spain's support for
   Ukraine.
5. **Wars need means.** Distance, supply, readiness and the will to fight
   decide what an attack can do. Taking a capital is not winning a war:
   holding ground, keeping it safe, being accepted there and settling the war
   are separate things.

   **First pass is in:** readiness by mobilisation, reach from home across
   land and sea, the will to fight and war-weariness weigh every side's
   strength at the fronts; a planner short of them backs down or fights for
   a border; occupied peoples resist and accept new rulers only years after
   a peace; a side whose will breaks seeks terms. Next: a front pace by era
   and mechanisation (a 1939 Blitzkrieg is still too slow in a world left
   alone), mobilisation that raises soldiers (a general mobilisation is in), and
   the people of a province as more than the country it was taken from.
6. **World news that explains.** The feed is in; next, each item should say
   why it happened – the slump before a coup, the war before a lost vote.

**Items 3, 4 and 6 are in (second pass):** crises climb their five steps in
the open, end in war in one game and fade in another – talked down,
mediated by a great power or a bloc's leader, deterred by the target's
friends, dropped by a new government or for the economy's sake; politics at
home steer wars, aid to friends at war and sanctions; crises, coups, lost
elections and sanctions say why in the news. Next: aid to a country at war
as a deed of its own (money and arms the engine sends, not only sanctions
and the word given), mediation as a visible step (an envoy, a conference),
and the reasons of policies and alliances.

This is built into the engine, with no model call per country. The engine
moves every country and its plans; the game master settles the few decisions
that matter and tells the story.

## Then: play a person, not only a country

The player is one participant in history – so the game can follow one person
as well as one state. It builds on the leaders and ministers as people, with
portraits, and on deputies who can plot against their chiefs.

1. **Choose who you are at the start.** The country's leader, or any figure
   of the date: a minister, a general, a party leader in opposition, a
   dissident, an émigré. Each has their own goals, means and people around
   them, and sees only what their post lets them see.
2. **Losing power is not the end.** When the player's leader falls – a coup,
   a lost election, a resignation, death – the player chooses:
   - stay with the country and play its next government;
   - stay with the person: into opposition, exile or the underground.
3. **Opposition, with an interface of its own.** A party or a movement
   instead of a state: support and members, money, the press, allies inside
   the government and abroad, the street. Its actions are campaigns, rallies,
   coalitions, leaks, plots and a way back – by election, by revolution or by
   a foreign hand – while the country goes on under someone else.
4. **Any person can rise.** A deputy, a general or an opposition leader the
   player plays can become the country's leader, and the game turns back
   into governing.

**Phase 1 is in:** the leader or the opposition at the start; after a coup,
a revolution or a lost election, the choice to stay with the country or go
into opposition or underground; the movement's strength, the state's hand
by the dice, and its rise to power by election, revolution, coup or a call
into government; a panel of its own.

**Phase 2 is in:** ministers of the eight ministries and generals of the
forces or a front as roles, real people of the date where the data has
them, each with its standing, its orders accepted or refused by the dice,
its own panel and what its post lets it see; their rise – named head of
government, a coup, a resignation that topples a coalition cabinet; exile
with the government that would shelter the person, lobbying and
broadcasting from abroad and coming home; the movement's contacts abroad
as letters; resignation, dismissal and death as falls, each with the
choice to go on with the country, with the person or with a successor.
Next: a dissident and an émigré as starting roles, deputies who rise, and
the people around each role – an aide, a rival, a patron – as people.

## Later

- **Fog of war, deeper.** Intelligence reports with their reliability,
  rumours and mistakes, on both sides; the map and the news under it too.
- **International bodies that act**, next: alliances that consult before a
  member goes to war, lenders that step in before a default, a world body's
  session the player attends in person and votes in by its orders, and
  peacekeepers once a war ends.
- **The human cost of war, further**: prisoners as a term of a peace
  negotiated in talks, a country's own campaign to win its people back, and
  anger at men lost for nothing turning into lost elections.
- **People who react, further**: a diaspora abroad that sends money home and
  lobbies its hosts, the skilled leaving first, and a generation's memory
  turning elections.
- **Technology over decades**, without a fixed tree: what a country invests
  in arrives sooner.
- **Space, deeper.** Programmes for every country with the means, not only
  those history gave one; launch sites leased abroad (Baikonur after 1991);
  probes to the Moon and the planets; satellites for weather and
  communications that the economy feels; a crew lost and what it costs.
- **Cosmetics, paid.** The game stays free, and playing on your ChatGPT plan
  never costs anything: the terms forbid charging for it. Map skins and era
  themes (a 1914 atlas, a 1939 staff map) need:
  - accounts and payments;
  - a licence for paid assets, which stay out of the AGPL code.
- **Armies as formations.** Fronts now weigh each side's whole strength
  in a region. Next, armies of their own – an area of operations, a
  commander, strength, supply and a task – so that massing tanks on one
  sector changes the odds there, and a general's command (see "Play a
  person") is a real formation.
- **National strategies over decades.** Governments keep courses, aims and
  plans now; next, a strategy for the next ten years – technological lead,
  energy independence, regional influence, a bloc of its own – that steers
  budgets, research, treaties and wars consistently, so a country acts as
  one actor with a purpose.
- **Multiplayer.** Several players, each governing a different country in
  one world on a server we host, each still playing on their own ChatGPT
  plan: the engine settles the shared world, and each player's plan writes
  only that player's part of the turn, so the parts run side by side. It
  starts as a local prototype – two players, two countries, one server that
  takes both sets of orders and works out one turn – before anything else.
- **More dates and countries,** chosen from what testers ask for.

## Upkeep, alongside

- Split the largest files.
- A turn answer that streams its story first.

## Not planned

- **Hosted play on players' ChatGPT plans.** OpenAI's terms keep tokens and
  requests on the player's own machine.
- **Claude subscription sign-in.** Anthropic's terms forbid it in third-party
  apps.
