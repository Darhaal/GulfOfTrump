# Changelog

All notable changes to Gulf of Trump. The app shows its version from
[`src/constants/app.ts`](src/constants/app.ts) — keep both in sync when
releasing.

Format: [Semantic Versioning](https://semver.org/). Types: **major** = game
milestone, **minor** = new scenario / feature, **patch** = fixes & improvements.
Alphas and betas (up to and including 1.0.0-beta): anything may change, saves
included.

## [Unreleased]

## [1.0.10-beta] — 2026-12-25

### Added

- **The game says what a model on your computer needs, before a turn.** Checking the connection to Ollama tells how much
  memory a turn takes on the chosen model and, for a model on this computer's processor, how much is free and whether it
  will do. A turn that stops for lack of memory now says so, instead of blaming a silent server or a slow model.
- **A text in another language is pointed out everywhere, not in the turn alone.** The cabinet as first set up, the
  candidates for a post, biographies and the answers of ministers and deputies are now checked too: one line says that
  some came out in another language, and a button has only those written again.
- **Every date has prepared starts.** The ten featured countries of 1914, 1933, 1939 and 1950 open without waiting for the
  game master, as on the other eight dates.

### Changed

- **A new game's first turn is a week.** Ten of the twelve dates began with a turn of a month, long enough for the world
  to run away from your first orders. August 1991 still begins with a day; any other length is one click away on the
  map, and saved games keep theirs.
- **The Windows app's start screen stands on a painting**, a different one each start, with its caption, a quote or the
  author's tip, and the progress along the foot.
- **Installing and updating the Windows app copies a handful of files instead of twelve thousand**, and the installer
  says that it is working.
- **The budget's fields say their amounts in words** as you type: "$3 trillion a year", "$40 million a year".
- **A release has to pass a gate** (development). It is started by hand on `main` and goes out only if CI and Smoke passed
  on that very commit, the version typed in is its own and the variables for sign-in and cloud saves are set
  (`scripts/release-gate.mjs`). The tag, the release and its files appear together, so no installed copy meets a release
  without files.

### Fixed

#### Peace, surrender and withdrawal

- **Your war no longer ends by a misread order: the game asks first.** "Surrender, Germany, or we will burn Berlin" was
  read as your own surrender. When the orders of a turn read as a surrender, the enemy's terms accepted or a peace that
  gives back land you hold, a window asks before the turn is sent: with whom, by which order and what land it costs. Each
  act has a yes or a no of its own, and where things have changed for the worse by the time the turn is applied, nothing
  is signed.
- **An order gives no land away without your yes.** "Do not withdraw our troops from Crimea" gave Crimea to Ukraine. The
  game now reads who leaves, how many and whether the order forbids it, and asks before any province goes back.
- **Nobody but you ends your war while you govern.** The game master's line or an ally's peace could end, pause or dictate
  it. A ceasefire you never agreed to no longer becomes your peace, in a civil war as in any other, and one somewhere else
  no longer stops your war. As a minister, a general or the opposition you sign nothing for the country.
- **A peace is made with the enemy you name.** "Make peace with France" could end the war with everyone. More plain orders
  on peace, surrender and withdrawal are read in the three languages, with a country's name in any case or by another
  name, and one the game could not read is named in the turn's report.
- **An order that names a people is heard.** "Grant the Kurds autonomy" now settles the rising you fight, and a shorter
  name of a colony's land is understood.
- **The peace an enemy offers says which land changes hands**, an ultimatum can be accepted in the turn it is made, and an
  enemy that is not beaten no longer takes any terms.
- **A side that leaves a war gives back the land it holds.** In games saved before this, land an enemy kept after a peace
  you dictated goes back to its owners when the game is opened. Nothing is taken from you.
- **The winners of a war keep land they hold across an armistice where they have a title to it, and a beaten country gives
  up its colonies** and the nations it ruled, not its own nation's land. The war panel lists what stays and what goes back
  before the terms become an order.

#### Saves and the cloud

- **A game could stop opening after years of play.** The prices of a country conquered whole could run past any number a
  save can hold: the next turn was refused, and the save no longer opened. No country's prices can now do that, and a save
  already spoiled this way opens again. So does one whose own country's inflation had run past 100 billion percent.
- **An older copy of a game no longer writes over the newer one.** A tab left open at turn 10 and played in again
  replaced turn 15 sent from another device, without a word. Where two copies have gone apart, the game now shows both,
  with their turn, date and time saved: you say which one goes on, and the other stays as a separate game. Two tabs of
  one browser no longer take each other's turns either. A cloud that did not answer, or that holds a copy this version
  cannot read, is told of, and that copy stays as it is.
- **A long game goes on being saved.** The cloud takes 5 MB a game, and a long one passed that – the Soviet Union of 1950
  before its turn 145. Such a game is now sent packed, about a fifth of its size, with a short copy beside it that
  version 1.0.9 and earlier can open: every turn's headline, orders and changes, and the longer texts of the last 12
  turns. In an earlier version's list the packed game reads "Update the game"; deleting that line deletes it from the
  cloud. A game that still does not fit says so and offers its file.
- **Every finished turn goes to the cloud by itself.** A game was sent only as you left it, and closing the window could
  take the send with it. A turn that did not get there goes with the next one, or when the game is opened there again; a
  game played before you signed in goes too.
- **An account keeps 20 games in the cloud.** A new one past that stays on its device, and the game says so. Nothing is
  deleted, and games already in the cloud go on being saved however many there are.
- **Update the game on every device you play on.** One still on 1.0.9 or earlier knows nothing of all this and can write
  an older copy over a newer one.

#### Turns, answers and the paper

- **Nothing you do is lost to an answer or a turn on its way.** A task given to a ministry, an appointment or a new name
  made while a minister, a foreign government or a meeting was still answering was written over by the answer. It now
  stays. While a turn is worked out, the controls that change the game are off, so nothing is changed only to be lost.
  What you type meanwhile stays too: a draft goes under your words, and a rewritten order replaces only the words it was
  made from.
- **The report of a turn being written can be closed again.** It opened anew with every piece of the text. "Read the
  report" on the waiting window brings it back, and the finished turn opens it by itself.
- **A turn that failed no longer starts over because of a biography or a minister's report** that came meanwhile. The
  finished parts are kept and not asked of your plan again, unless the report turns the minister against the government
  or changes their party.
- **The paper's pages turn from any place on the page.** The bar with the arrows stays at the foot of the window, and the
  arrows are larger.
- **The paper being written no longer prints the last turn's figures under the new date.** The economy's page and the
  secret report are shown as being set until the turn's own figures are there.
- **A ministry's deputies are people who are free.** Somebody who served already could be named again and hold two posts.
- **Hints are reached with the keyboard.** Tab goes from a word or a portrait into its open hint and on from there,
  Shift+Tab goes back, Escape closes it.
- **The offline game master's front headline** counts the orders in words.

#### Speed

- **The heaviest turns of the world wars are worked out faster.** With the offline game master on GitHub's runner the
  engine's part of a historical turn went from 25.4 to 9.3 s in January 1942, from 23.4 to 10.3 s in June 1941 and from
  10.6 to 7.7 s in October 1914 (one run each, 22 December 2026).
- **The page works a turn out once, not twice**, so it stops responding once where it did so two times.

#### Wars and fronts

- **A neighbour by land is no longer attacked as if it lay across the sea.** In a game's first turn, and later for a
  neighbour a government paid little heed to, the attacker read as short of ships and took border provinces only.
- **Turns of a day no longer outrun a week's turn on a front.** In September 1939 seven day turns took 11 to 20 Polish
  provinces where one week's turn took 7 or 8; now they take 4 to 9 (six seeds).
- **An army's reach no longer depends on what was worked out before it.** The share of Britain's army that could reach
  Paris in February 1915 came out whole or half by chance. An army also comes whole to an ally's city the enemy has
  surrounded, and a country in two wars prepares its expedition in each from that war's own day.
- **The war card of a rising** says how many provinces the rebels hold, not "0 of 0", and the will a side still has to
  lose shows in whole points, not as "34.082".

#### Arms deals

- **Arms bought by contract cost their whole price.** The buyer paid a fifth of it, and the arms came in full through a
  blockade or sanctions. It now pays for, and receives, what got through. Contracts running in a saved game cost their
  full price from its next turn.
- **A buyer pays with money it has or can borrow.** A government in default was sold arms on debt no lender would give
  it. It now buys for its reserves above three months of imports, spread over the contract, and for what lenders still
  give. You are told before signing when the money will not reach.
- **Arms on credit are a risk for the seller.** It pays the makers at once and is repaid when the deal ends. To a country
  in default other governments lend only against its spare reserves and the raw materials they lack, as Germany lent the
  Soviet Union in August 1939. A debt that is not paid stays as arrears, is paid before anything new, and every other
  seller knows of it; one to an enemy waits for the peace, and the heirs of a union take over its debts and claims.
- **Arms paid for in goods cost those goods.** They stop where the goods run out, and the grain feeds the seller's people.
  Grain or oil promised for one contract no longer counts as free for a second one.
- **Contracts no longer give goods away or blame you for what you could not help.** Weapons can no longer be named as
  payment in kind, since none were ever sent: a contract signed that way is paid in money from the next turn. A debt to a
  seller that was conquered, or that attacked you, is no longer told as a failure to pay.
- **Contracts for arms count in the deficit** and no longer push prices up as if money had been printed for them.
- **Small contracts work.** They were counted in steps of $10 million, so 47 of the 71 countries of September 1939
  ordered nothing in peace, and small payments were rounded away. Steps now follow the buyer's economy, sums from
  $1 million to $10 million are shown to a tenth, and a weapon paid for in part waits for the next delivery.
- **A deal's last turn counts.** It was closed before that turn's payment and delivery.
- **A country limited by a peace treaty** buys abroad only the kinds of arms the treaty has room for, and the talks say so
  before signing.
- **Blockades cut grain as well.** Grain sold to a blockaded country feeds it as far as it gets through, and a buyer who
  could not take its deliveries reads that, not that it failed to deliver.

#### Countries that fall and come back

- **A country that comes back starts new books.** One conquered whole went on taxing and printing money on no land, and
  when it was freed it came back with prices thousands of times over and next to no output. Its books now close with it.
  Freed, it goes on in the money of the country that held it, with the output of its own land and an army it can pay.
- **Land carries its own money.** A state that lost its rich land and won it back got it at twice its worth or more: in
  one long 1939 game Germany of 1947 had thirteen times the output of the United States. Own land won back now brings what
  it took away, less the war's destruction.
- **Governments in exile no longer pay** aid or a share of a joint project from money they do not have.
- **A rising for part of a country stays on that part.** Provinces outside the land it fights for no longer go over to it,
  where the state's army could not win them back.
- **A government given land of its own back stays a country.** Poland, abroad since 1939, gave up as a country without land
  in the very turn Pomerania was handed back to it.
- **A government gone abroad holds no land of a country at peace with it.** Austria-Hungary, overrun by Russia, kept five of
  Serbia's provinces for months after Serbia had left the war.

#### Army and budget panels

- **Aircraft follow the country, not the year alone.** On the starts of 1964 and 2022 only those who flew the newest
  generation have it: France in 2022 had 54 fifth-generation aircraft, though it flew none. Only those who make it build
  it; the others buy it, or reach it by their own military research. A poor country's factories are named by what they
  really build, a generation behind.
- **Each generation of weapons names only what was in service that year.** The army of 1914 flew "SPAD, Fokker D.VII,
  I-15"; now it flies its own early aeroplanes, France's Blériot XI and Farman among them. No number changes.
- **The army panel's lines add up to the figure over them.** 359 aircraft stood over generations adding to 360.
- **A budget line you did not change keeps its full figure.** A small country's army became 0 when another line was
  approved, and a line such as 1055.99 billion lost its last digit.

#### Names on the map and the app

- **Updating from 1.0.9 no longer stops at removing the old files.** Files the old version had written into its own folder
  could make paths too long for Windows where the profile folder's name is more than five characters. The installer now
  clears them first.
- **Districts of the finer maps are named in Russian and Ukrainian.** On the maps of 1914, 1938, 1994 and 2010 some
  showed an English name: 166 in Russian, 164 in Ukrainian. 31 more Ukrainian names and 2 Russian ones are put right,
  and the speck in Baydaratskaya Bay is Levdiyev Island. Borders are unchanged, so saves open as before.
- **The Windows app gives a slow computer two minutes to start** instead of 45 seconds, and no longer waits for ever when a
  request hangs.

## [1.0.9-beta] — 2026-12-21

### Known issues

- **A turn takes longer than in 1.0.8.** On GitHub's runner with the offline game master, a step of the smoke test with
  one turn in it took 2.9 to 5.1 s for a date in 1.0.8 (one run) and 13 to 39 s in 1.0.9 (four runs). While the paper is
  being written the page can stop responding for some seconds. To be improved in 1.0.10.
- **Slow engine turns on two dates.** The slowest engine turn takes 40 s in the historical 1914 start and 79 s in
  the historical 1939 start, against a 30 s target. To be fixed in 1.0.10.

### Added

- **Every place on the map has a Russian and a Ukrainian name.** 9,069 towns of `towns.json` were shown in Latin
  (Langen, Avedøre, Ypenburg, Spijkenisse, Saint-Quentin, Flémalle-Haute), Lyman as «Liman» (a Latin spelling GeoNames
  tags as Russian), and the ports and four sea names in English: towns take GeoNames' tagged names, Wikidata's labels, or
  are spelled in Cyrillic by the language of their country (`scripts/translit.mjs`); the 1,081 ports are named after
  the place of their name or spelled the same way; the province panel's «Крупнейший город» looks the town up in
  `towns.json` when `cities.json` lacks it (Kramatorsk), then in the new `province-cities.json` (Natural Earth's own
  Russian and Ukrainian names, else spelled; `npm run maps -- --names`) for the cities neither file holds (Moengo, Douma,
  Ar Rutbah), its names checked against a spelling of the Latin name and Wikidata (Насон is now Расон, Кука is Куча, Мунго is Мунґо in Ukrainian); a Ukrainian name written with Russian letters (Нуэво-Ларедо) is now spelled with Ukrainian ones.
  `tests/placeNames.test.ts` fails on a place left in Latin.

- **The text stage alone, for language checks (development).** A development server started with `GOT_TEXT_STAGE=1`
  keeps each turn's text request, and `scripts/text-stage.mjs` asks only the text again from it, in the kept language
  or another, and reads the entry's language as the game does: 20–25 minutes on a 4B model instead of a four-hour
  turn ([docs/ai-providers.md](docs/ai-providers.md)).
- **Armed neutrality.** A country at no war calls up its trained reserves against a belligerent it fears at its door
  once that belligerent's war is fought within some 700 km of its capital, as many as a staff that holds would stand
  against it, and sends them home when the danger passes. A country with a military ally counts on its allies instead.
  In a 1939 game Belgium stands at some 600,000 by the winter, as it did; Switzerland calls up its militia of 430,000;
  Sweden, Portugal and Denmark call up nobody, and in 2022 neither Finland nor Russia's other neighbours do. Attacked
  later, such an army stands mobilised from the day its call-up began.
- **An arrest has a cause, and the cause stays secret until someone voices it.** Every arrest – of a minister, an official, a
  general – carries the reason it was made for, never an empty one: a plot, a crime, a rival's denunciation, or only the doer's own
  judgement. The cause is not announced: it comes out in an inquiry the ruler orders, or from someone who knows it. A minister
  under threat says who is after them and why, as far as they know; the security minister tells the ruler at once of a plot
  against them and its cause; a doer who is threatened himself discloses the cause to defend himself. They speak in their own
  voice in the ministers' reports, in Russian, Ukrainian and English, with the people named as each language names them.
- **A case opens before it strikes.** When the game master arrests a minister at the security service's hand, the service first
  opens a file, and the arrest lands on a later turn: after 11 days at the soonest (Tukhachevsky, from his demotion in May 1937
  to his arrest) and 180 at the latest (Bukharin, under watch from late August 1936 [est.] to February 1937), as the service's
  reach and its chief's sight allow. The minister may notice the file and warn the government, once; an inquiry finds it; the
  ruler can stop it or replace the chief, which closes it; a case that grows ripe strikes through the courts and the ruler's
  refusal like any other. Arrests that are part of a coup or a plot's strike, or made by the ruler or the player, stay at once.

- **A landing needs the sea, and assault ships.** An army lands on a hostile shore only where its side commands the sea
  there – its fleets as far from home as they sail, by day under the air that covers them and by night alone – or in a
  war's first days, before the enemy's ships and aircraft have come: Norway in April 1940, Luzon and Malaya in December
  1941 and the Falklands in 1982 can be invaded, Crete by sea and Sea Lion cannot. What lands is what landing ships carry;
  improvised boats cross only straits as narrow as Messina, Kerch or Hainan's, so the Channel is crossed by lift alone.
  An army sails in full to a shore its side holds across a sea it commands – the BEF to France in 1939 – and an
  expedition lands against what the enemy keeps on that coast, not against a beach its army left bare.
- **Fleets sail only through straits their enemy does not hold.** A navy reaches a sea only by a course through straits
  its enemy neither holds a shore of nor covers with more aircraft by day – air counted where it is based: its own land,
  land it holds, its side's land its ships reach and countries hosting its garrisons. The Royal Navy cannot sail into the
  Baltic in 1939, as it did not, while Norway, Normandy and the Dardanelles' own shore stay within reach.
- **A blow is fought in two parts around the reserves.** The days before the defender's reserves arrive are fought
  without them and the rest with them, so a breakthrough made first is not undone by their coming: Amiens on 8 August
  1918 takes its prisoners. An expedition stands beside its ally's army and follows its plan – the BEF goes up to the Dyle
  with Plan D.
- **A plan's main effort attacks because it is ordered to, as hard as its odds allow.** The formations on a plan's
  axis go in below the doctrine's threshold for an attack, pressing in full at it and not at all three doublings below,
  by the country's will, while a careful commander still waits for his guns: North Korea pressed the Pusan perimeter at
  about 1:1.4 in September 1950, and at 1:11 no one presses.
- **Serbia and Montenegro are allies in 1914**, by their treaty of the First Balkan War.
- **Freed land is held by the army that freed it.** Land an ally freed this war and handed back to an owner whose army
  cannot march there – Belgian land handed back to Belgium while its army stood cut off on the Yser – is held by the
  liberator out of its own post next door, the one army spread over both. Before, such land stood empty, and the enemy walked through it into the
  liberator's rear.
- **A line passed between allies keeps its trenches.** A province handed from one ally to another – France to Belgium,
  the French to the British at Vimy in February 1916 – keeps the age of its line; only land the enemy takes starts a new
  one. Before, any change of country reset the trenches, so the 1914–15 front in Belgium never dug in.
- **One army holds a province, whichever war strikes it.** A member's men at a province count once for its coalition,
  across all its wars against the same enemies there. Before, a war where it was the attacker against a weaker foe
  counted only the small share it would send that foe: in 1914 Austria-Hungary's war on France broke into Normandy at
  four to one where France's whole line stood against Germany at under one and a half. The West of 1915–16 now holds
  17–28 thousand km² of France and Belgium beyond Alsace-Moselle, against about 20 thousand in history.
- **Serbia calls up its army in 1914.** Serbia mobilises its 420,000 men – it fielded some 200,000 all war – and holds
  most of its land through the year instead of falling to Austria-Hungary by September.
- **Austria-Hungary keeps its Balkan army against Serbia in 1914.** Its plan holds 19 of its 52 divisions on the Serbian
  front, as Potiorek did, instead of stripping it to what Serbia's army asks and sending the rest to Galicia.
- **A campaign waits for the spring before its first blow.** In a free game an army whose campaign has not yet struck
  waits out the closed winter of its front, as Fall Gelb was put off until May 1940; one already fighting goes on, as
  the push on Moscow did to December 1941. A plan's whole army presses its blow when it has no other front, and a
  plan's stated share of the army now holds even where it is less than an even spread – Austria-Hungary's 33 of 52
  divisions against Russia in 1914.
- **Germany holds the West over the winter of 1939–40 in a historical game.** Its offensive was put off from November
  to May, and the army that began the war in Poland no longer storms the Maginot Line at the first odds it finds: a
  staff whose plan against an enemy is a defensive land war holds its line, the side that began the war too.
- **North Korea throws its army at the Pusan perimeter in September 1950.** In a historical game its 13 divisions,
  some 97,850 men, press on Pusan through the Great Naktong Offensive, with only a few thousand left at Incheon and Seoul.
- **The plan's mass goes where it attacks, and every front holds what faces it.** A main effort puts its strength on the
  sectors that lead to its objective, by the enemy each faces, and leaves only what holds the enemy elsewhere, as the
  Germans watched Antwerp in 1914 while their right wing went at Charleroi and Mons. Every front keeps at least what holds
  the enemy massed before it, drawing from the quiet ones – Joffre's armies moving to the Marne – and an attack strikes
  with the mass of the sector it comes from. A coast holds against what an enemy commanding the sea could land there,
  the nearest crossings most: the Fifteenth Army at the Pas-de-Calais in 1944.
- **Reserves that meet a blow hold the line.** When an army's reserves gather to a sector to meet the enemy's attack,
  that sector seals its line in the turn and does not also strike out of it: a counter-offensive is planned the next
  turn, as the immediate counter-thrust and the prepared counter-attack were told apart in the defence of 1917. Fronts
  stop swinging back and forth every month – India and Pakistan's war in a free game of 1950 took half as much.
- **A foothold left behind is contained.** An army that attacks out of its own province while the enemy still holds
  part of it leaves men to watch that foothold, as many as the share the enemy holds, and strikes the weaker for it,
  as the Germans left corps before Antwerp and Maubeuge in 1914. A front no longer swings back and forth at full
  strength: India and Pakistan's war of the late 1950s in a free game of 1950 changes hands about half as often.
- **Fortified lines.** The Maginot and Alpine Lines, the West Wall, the Mannerheim Line, Czechoslovakia's border forts,
  the Metaxas, Stalin and Molotov Lines, the Atlantic Wall and the Bar Lev Line stand where they were built, each as far
  built as the sources say on the day the game begins: the Maginot Line whole in 1939, the West Wall "little better than a building
  site", the Mannerheim Line far from complete, the Molotov Line a tenth built in June 1941. A line counts only for the
  state that built it while it holds the province: it multiplies a garrison's defence – a line built whole holds at half
  the soldiers and asks of an attack what a trench system of 1916 did – holds nothing without one (the Bar Lev Line's
  441 soldiers were overrun in two hours), does not move, and once its builder loses the province, in battle or by a
  peace, it is gone. In play a line keeps what it had when the game began: nothing builds or razes one on history's
  dates, so a game begun in 1933 keeps the Maginot Line as far built as it was that January, a game begun in 1939 has no
  Atlantic Wall, and Liège and Verdun stand while a war of 1914 goes on past November 1918.
- **Ring fortresses of 1914.** Liège, Namur, Antwerp, Maubeuge, Verdun, Toul, Épinal and Belfort ring their towns 7–15 km
  out rather than hold their whole province: an attack takes the open ground around them and meets the forts only at the
  ring. Where the besieger's guns outweigh the works, the ring falls to a siege in days that follow its forts and the
  weight of the guns' shells against what the works were built to stand – about five for Liège's twelve forts under the
  German 42 cm howitzers, four for Namur's nine – and in weekly turns Liège falls by 16 August 1914 as it did, Namur by
  the 23rd. A ring the guns cannot break is not
  carried by the dice or a turn's least step: its garrison holds it to the last of it while the rest of the province
  changes hands, and Toul, built to stand the 42 cm, holds through 1915.
- **France's Saar Offensive of September 1939, and offensives with a limited aim.** A staff's offensive can now aim at
  given provinces and a share of each: its formations attack nothing else while it runs and stop where they hold that
  share. France's eleven divisions went some 8 km into the Saarland on a 32 km front in September 1939 and stopped short
  of the Siegfried Line by order; the game's France takes 9% of the Saarland and no German province, in a historical game
  and a free one alike, and Germany takes it back once its army is home from Poland. Without the aim, the offensive took
  the whole West Wall in a month: Germany stood there with a seventh of the strength France brought.
- **Tidy up any text you write.** The spark that tidies an order now sits in every field of free text: questions to
  ministers, the adviser, deputies and candidates, ministries' tasks, diplomatic terms, summit agendas and letters,
  lines in a summit, a debate or talks, a bill's text, orders to a front or a unit, an operation's goal and means,
  a proposal, an appointment's wishes and note. The game master writes two versions with the same meaning and of the
  same kind – a question stays a question, a line stays spoken – within the field's limit; picking one puts it in
  the field. Names, numbers, dates and searches have none. A version comes without a list's dash or number before it,
  and one that slips into another language – a Russian word in a Ukrainian line, as a small local model wrote – is
  not offered. A send or add button beside a field stays the field's height while the versions show under both.
  The numbers are the player's: a version that writes in digits a number the text has not – changed or added – is not
  offered, and when that leaves none the field says the versions changed the numbers; the game master is asked to keep
  them in the same digits. Under versions that a model on the player's own computer wrote, a line asks to check names
  and numbers, since a small model changes one now and then – a number in words among them.
- **Every save says which version of the game wrote it.** Each write records the version (`appVersion` in the save);
  the list of games shows it under each game, the banner of the chosen game has a Version column, and an exported
  file names it (`…-turn-9-v1.0.9.gotsave`) and carries it through an import. A save from before, or a cloud copy
  newer than this device's (the cloud's list reads no state), says "version unknown" – nothing is guessed.
- **A minister knows his own field.** Until now a minister knew only what the player saw. Now his service's own
  sources reach him: the security chief hears of plots the government has not uncovered and of secret decisions
  abroad where his networks work, and how strong the underground is; the finance and industry ministers know the true
  figures beside the published ones; the general staff the army's mood; the foreign minister how the powers'
  governments feel towards the country, and the talks on the table. Realism, not omniscience: what lies past his
  service's reach is not told, and an estimate comes with its range, wider the less able he is.
- **The game master is told what each order touches.** Orders on a purge in the party and on the war in Afghanistan
  came back answering something else, for want of what the game holds. Now the stage that answers the orders, home and
  the story are given, beside the orders, the record of what each one names: a country's forces there, its wars and
  where the player stands in them; the parties and the factions inside the government with their members; a named
  minister's post and faction, and what was done to someone and by whom. Every stage now knows where the player's army
  stands abroad, at war or not (the 40th Army in Afghanistan), and whose stands on its land.
- **The game master hears how far the world has left history.** In a game on history's course, the world's first
  request and every request that decides other governments' choices get a score and a few lines: history's wars,
  peaces and entries into a war whose day has passed without them, and the wars between states this game fought that
  none of the date's seeds has. The score is the share of the world's power those departures touch, of 100. Before,
  the line had its place in the prompt but was never filled, so the master leaned on history's choice even where the
  world had left it – Britain kept out of Poland's war, a Soviet invasion that never came. A free game hears none,
  and a rising's war (a civil war, a colony's, a breakaway's) is no departure.
- **A Telegram bot to write to the author.** A player leaves a bug, a question or an idea in the bot, in Russian,
  Ukrainian or English by their Telegram's language, and the author answers it there: his reply to the forwarded
  message goes back to the player. No AI answers and no database; a limit on how fast one chat may write; "what do I
  need to play" comes from the download page's own list. The route `/api/telegram` is guarded by Telegram's secret
  token; the bot has a privacy page (`/privacy/telegram-bot`, out of the index) and links in About, the Store copy's
  review prompt, the footer and the questions page, all hidden while `TELEGRAM_BOT_USERNAME` is empty. It goes live
  with the next public export, once the owner has made the bot (docs/telegram-bot.md).
- **Play on your own API key.** Settings → the game master takes a key from Google Gemini (free tier), Anthropic
  (Claude), the OpenAI API, OpenRouter, xAI, DeepSeek, Mistral or Groq (free tier), or a model on your own computer
  through Ollama or LM Studio (no key, free) – alongside Sign in with ChatGPT. Pick the service, paste the key, choose
  the model (the newest is suggested; "Check the connection" lists what the key can use) and play. Every service streams
  and answers in its own JSON mode, and its answer goes through the same checks as ChatGPT's. Claude goes through an
  API key only, with server-side refusal fallbacks on Opus and Sonnet 5.5. The key is stored encrypted on your computer
  and never comes back to the browser, saves, logs or errors. The FAQ, the AI game master page and the help say so.
  With Ollama the game sizes the model's context to every request (Ollama's own 4096 tokens would cut a turn's prompt
  without a word), and a turn longer than the model can read is refused with a clear message, never cut. A model on
  your computer answers one request at a time, so its turn's stages go one after another and its time counts from its
  first word; when it is too slow for a turn the message says so and points to a smaller model, a graphics card or an
  online service. The connection check gives it time to load.
- **Governments arm in peace against the rivals at their door.** A government the engine plays grows its standing army
  toward what its rivals at its door ask for: those it fears at a tie threat of 35 or more, as many as their armies, and
  the target of its own war plan once it is prepared, twice that. A rival counts for the part of its army that would
  stand against this country: shared out by strength among its war enemies and all its rivalries, from either side,
  and the military allies bound to each of them, this country's own among them – the Bundeswehr faced the whole Warsaw
  Pact, not the GDR alone, and China faced Taiwan and the United States as well as India. A rival's door is reckoned
  from all the land a country holds, not only its own. The army grows no faster than the draft, the cadres (at most
  sevenfold in six years, the Heer of 1933–39), the budget's surplus (no borrowing for it: the armament policy alone
  may run a deficit within 5% of GDP) and the room for men, arms and a treaty's limit allow. The new soldiers are standing ones: a mobilisation calls up fewer past
  them, and the peace sends none home. The armament policy no longer adds 8% more soldiers for these governments.
- **The European Union gives of its own.** Budget support to a country attacked, lent from its members' budget by the GNI
  key when their stances carry a qualified majority (55% of states, 65% of people). In 2022 it lends Ukraine near 2023's
  USD 19.5 billion. A war a game starts in now opens its aggression case at setup, and the world starts with the facts
  before the date: the sanctions of 2014 on Russia (sectoral: they cut no trade) and the EU–Ukraine Association Agreement.
  Saves are not migrated: a game already begun keeps the start it had, and only new games get these seeds.
- **A new regime makes its own peace, and ASEAN of its dates.** A coup, a revolution or a rising no longer inherits the
  old government's distrust, nor do its rivals hold it to it (Rooney 2018; Mattes, Leeds and Carroll 2015): Suharto's
  Indonesia ended the Confrontation of Malaysia in 1966. In a historical game of 1964 ASEAN is founded on the day of the
  Bangkok Declaration, 8 August 1967, by the founders at peace with each other, and each later member joins on its day
  (Brunei 1984 – Cambodia 1999, East Timor 2025; the ASEAN Secretariat). A bloc's strongest member other than the two
  sides now brokers between two of its members, as Thailand did in 1966. A founder kept out by a war with another joins
  once both are at peace, together. A planner's patrons count only where they can reach the target – across the sea
  with the ships, and beyond its neighbourhood only a great power: West Germany's sanctions on Indonesia no longer made
  Malaysia, half its strength, the stronger side for an attack.
  Sanctions that answer a cause – an aggression, a war on a friend, crimes, an incident – remember it, and allies who join them
  share it. A new regime in the target lifts them at once; otherwise the senders' will decays once the war is over:
  slowly while the land stays held (as over Crimea since 2014), as an ebbed quarrel's once nothing is left of the
  cause, and faster in both as they cost at home (the League gave up its sanctions on Italy in July 1936 with Ethiopia
  still held). A claim to win land back lasts only while the other side holds your land, never over land it had ceded
  to you, and a claim on land a peace ceded fades by half every eight years; a strategy to take land back weighs what
  its ground does and ends once that ground is gone.
- **A bloc's choice comes with its price.** The game master's choice whether a government founds a bloc now reads what
  it binds: the members' armies against the power it answers, the treaty's term of 10 to 20 years, and the wars its
  partners already fight on the side attacked, into which its call to arms brings the founder.
- **1991's "What history did next" card.** The date's page showed no such card because its plans held one step (Kargil, 1999) and the
  card needs two. Five real steps joined it, each with its source beside it in `src/engine/scenarios/intentions.ts`: the Paris Peace
  Agreements on Cambodia (23 October 1991), the Sarajevo ceasefire in Croatia (2 January 1992), the Karabakh ceasefire (12 May 1994),
  the war in Afghanistan (7 October 2001) and the invasion of Iraq (20 March 2003). In the historical mode they are the governments'
  plans on their days: a game of 1991 played month by month ends the Cambodian war in October and the Croatian one in January.
- **A rising's patron fights beside it.** A power the date names joins a breakaway land's insurgency when it rises,
  where its ties and interests bring it in: its troops standing on the land, or its claim to it or a quarrel with the
  state, with an army that reaches it – never as the state's ally or friend, and the player's government only by its own
  orders. Every side then fights for that land alone: the patron takes no more of the state, and at the peace what it
  holds is the rising's. Where its troops stand as a garrison, the rising holds the land from the start and the state
  contests it; the garrison stays when the war freezes on its line; and the state calls up against that garrison, not
  against the patron's whole army beyond its borders. Russia's 14th Army for Transnistria and its units at Gudauta for
  Abkhazia, Armenia's forces for Karabakh with Lachin and Kalbajar, on the 1991 date. A claim alone is not a patron:
  Pakistan sent no army into Kashmir's insurgency.
- **History's ceasefires for the frozen conflicts, and South Ossetia in 1991.** In the historical mode the ceasefires of
  the 1990s fall on their day on whatever war the rising is then fighting its state, the outcome up to then left to the
  engine: Transnistria's of 21 July 1992, South Ossetia's Sochi agreement of 24 June 1992, Karabakh's of 12 May 1994 (on
  the rising's war and Armenia's with Azerbaijan), Abkhazia's Moscow agreement of 14 May 1994. A ceasefire never falls
  on the player's war or on one already under a truce; held unbroken, it freezes the war on its line. South Ossetia joins
  the 1991 date: it demands its republic inside the Union, takes up its war with Georgia on 12 May 1992 (its first
  death, by UCDP), once Georgia holds its land, and Russia, whose units stood in Tskhinvali, stands by it. A nation's
  secession may now run beside its state's other secessions, as Abkhazia's war of August 1992 beside South Ossetia's
  ceasefire; no coup or revolution begins while the state fights a civil war.
- **The JNA's barracks in Croatia, 1991.** Four of the federal army's garrisons stand where they stood on 19 August –
  Varaždin's 1,000, Bjelovar's 550, Gospić's 270 and Križevci's 78, the strengths of the September blockade, each with
  its source – part of the Yugoslav army and beside the Croatian Serbs in the war: Gospić's and Bjelovar's fight on the
  front by their barracks, the others only stand, tied down. The other garrisons have no sourced strength for the date
  and stay inside the army (docs/scenarios.md, Known limits). A garrison named for its provinces keeps them on the finer
  map, and the game master's line gives a barracks of a few hundred its figure.

- **A biography on every portrait.** Every person of the portraits (8,558) now has, in Russian, Ukrainian and English where that
  language's Wikipedia has an article on them (Russian 5,907, Ukrainian 4,455, English 7,866 people; 3.2, 2.4 and 2.8 MB, or 0.85, 0.65
  and 0.93 MB gzipped), the opening of the article – cut to whole sentences, one or two paragraphs – on the portrait's card, with
  «Wikipedia» and «CC BY-SA 4.0» as links under the text. The texts are built once from Wikidata and Wikipedia by
  `scripts/bios/build.mjs` into `public/data/people-bios.<language>.json` (licence note beside them) and cleaned of what a card should not show:
  stress marks, bracketed pronunciations with their labels, "listen" links, infobox leftovers (`scripts/bios/text.mjs`). They are loaded a moment
  after a game opens (at once for a card opened before); the save's own biography comes first, then the Wikipedia lead, then the quotes' and the
  paintings', then the cabinet's line, and a person with none of these – no article in the player's language – gets the card the game master
  writes in play, asked only once the leads have come, so it is never written for someone Wikipedia knows.
- **A person's card on their portrait.** Resting the pointer on a portrait – the leader in the header, the
  ministers, the country's rulers, a quote's speaker in the turn's window and on the loading screen – opens a card
  with their name and their life in a paragraph or two, its marked words opening hints of their own; a pointer passing
  over a row of portraits opens nothing (half a second's rest, owner, 2 December). The keyboard's focus resting on
  the portrait or on the button it sits in opens it too; a tap opens it, and on a portrait inside a button, where a
  tap is the button's, a long press does. The biography is the save's own, written for the game's start date,
  else the Wikipedia lead, else the quotes' and paintings' one for that person, else the cabinet's line on a minister.
- **A portrait nobody has written up asks the game master.** When no source knows a person – a foreign leader, say –
  their card opens all the same and the game master writes their biography there and then, through the cabinet's
  own request: "The game master is writing their biography…" until it comes, then the life in the same card. It is
  asked once per person and language, only when the card opens (a rest, the focus, a tap or a long press, never a
  pointer passing over) and the Wikipedia leads have come, and kept in the save as the cabinet's biographies are; the offline game master gives its
  stand-in. Without a game master such a portrait stays a picture (owner, 3 December).
- **More Ukrainian biographies.** The 2,337 people the game meets most – those named in the Ukrainian leader lines and in the
  prepared starts, then the heads of state and government, party leaders, foreign ministers, the ministers of finance, the interior
  and defence, the military commanders, the central bank governors, the media and church figures, the ministers of the
  twelve start dates' cabinets, and then the rest in batches by how many Wikipedia languages carry them (Wikidata sitelinks;
  420 so far) – who have no
  Ukrainian Wikipedia article now have a Ukrainian lead too, translated by hand from their Russian article (1,277) or, where that
  is missing or cut off, their English one (1,060), so their Ukrainian cards no longer wait for the game
  master: coverage 52.1 % to 79.6 % (6,813 of 8,560). Names follow the people index's Ukrainian forms. Such an entry carries the
  language of its source as a third element, so the card's «Wikipedia» link goes to the article it was translated from; the
  translations are kept in `scripts/bios/translated.uk.json`, which `build.mjs` merges, and the licence note says so.
- **A Ukrainian biography on every portrait.** The last 1,164 people with a Russian or English lead but no Ukrainian one (the
  tail of the same order, by Wikidata sitelinks: heads of service, diplomats, civil servants, generals, ministers of the
  Taiwanese, Korean, Pakistani, Turkish, Moldovan and British cabinets) are translated by hand too, from their Russian
  or, where that is missing, English lead: Ukrainian coverage 85.8 % to 100 % (8,560 of 8,560). Three index names that were
  another person's or in Russian spelling are put right (Цзянь Юсінь, Александру Пінзарь, Люй Цзечен).
- **Leads for people with no Wikipedia lead in Russian, Ukrainian or English.** 583 people of the index had none; 534 of them have an
  article in another language (French 129, German 87, Turkish 79, Polish 66, Korean 57, Romanian 54 and more, by Wikidata's sitelinks),
  49 have none anywhere. The lead of the article in the person's own country's language (else of another that has one) is translated by
  hand into English, Russian and Ukrainian, so their cards no longer wait for the game master: all 534 (en 91.9 % to 98.1 %, ru 69.2 %
  to 75.4 %, uk 79.6 % to 85.8 %). Such an entry carries the language of its source as a third element, and the card's «Wikipedia» link
  goes to that article; the translations are kept in `scripts/bios/translated.other.json`, which `build.mjs` merges, and the licence
  note says so. `from` in `WikiBios` is now any Wikipedia language code, not only ru, uk and en.
- **A line from Wikidata for the 49 people with no article in any language.** Their cards no longer wait for the game master either: the line states only what Wikidata has – the years of birth and death, what they are where it says so, and the posts with their years (for example «Zain Noorani. Posts: Federal Minister for Foreign Affairs (1987–1988)»), in English, Russian and Ukrainian from the facts in `scripts/bios/wikidata.json` (the names of the 51 posts in Russian and Ukrainian are written by hand). It is no lead: the entry is `[text, the item's id, "wikidata"]`, the card links the Wikidata item with «CC0 1.0» instead of Wikipedia and its licence, and the licence note says so. One birth year Wikidata gives for a minister of 2000 (1985) is left out as impossible. Coverage: en 98.1 % to 98.7 %, ru 75.4 % to 76.0 %, uk 85.8 % to 86.4 %.
- **A changed name keeps its old spelling as an alias.** When the index changes a person's form of the name, the old one stays as an alias, so search and older texts still find the person: «Клім Жуков» (fixes `people-coverage` for Klim Zhukov) and 55 more old forms of the earlier Ukrainian and Russian corrections are back; forms that named another person or were garbled (mixed scripts, stress marks) are not. And 33 Ukrainian names that still had Russian first names or patronymics (Александр, Алексей, Сергей …) now read the Ukrainian way (Олександр, Олексій, Сергій; Олександрович, Миколайович), with the old form as an alias; ukwiki's own spelling is kept where the person has an article there.
- **Played games by the game master itself: 1933 as Germany, 1950 as North Korea, 1957 and 1979 as the Soviet Union,
  1973 as Egypt, 1991 as the Soviet Union, 1999 as Yugoslavia and 2014 as Ukraine.** The four earlier played games
  were written by hand; these were played in English on the real game master – three turns of a player's orders from
  the date's first day: the Reichstag fire, the Enabling Act and the concordat talks; Chuncheon taken while Seoul
  holds and the push on Pusan stalls; Sputnik and Laika; the canal crossed, the ceasefire and Kilometre 101; Karmal in
  Kabul, Argentine grain and an offer to leave Afghanistan; no assault on the White House and Gorbachev back from
  Foros; Kosovo's towns held through the bombing, then the G8 plan; the January laws repealed, Azarov gone and an early
  election agreed – and then translated, so the three files tell the same game with the same moves and map. A plot inside the cabinet keeps its people in every language: their names are translated as the
  ministers' are. A played game's file may be 320 kB (was 256): 1973's carries more countries and the oil crisis.
  The translation (scripts/translate-save.mjs, engine/translateSave.ts) asks only for what the game master and the
  player wrote; ids, dates and the engine's own data stay as they are, and names come first from the game's own data
  in three languages (the date's countries, the country's prerendered start, the record of known people). It runs
  through a dev-only route, /api/dev/translate-save, open on this computer only in a development server started with
  `GOT_PRERENDER=1`.
- **More faces in the cabinets and the paper.** Every holder of a main post – head of state and of government, the
  party leader, the foreign, finance, interior and defence ministers, the chiefs of the general staff – of each date's
  forty largest and featured countries over the date's twenty years is now in the people data: 1,413 people added
  with their names in English, Russian and Ukrainian, so a name the game master writes finds them. 3,689 of these
  4,327 office-holders have an oil portrait from a free Commons picture (2,511 before); the rest have no free photo
  and keep a shadow.

- **The turn report is a newspaper.** Each turn's report is now the country's paper, The News, one look for
  every date, opened over the map one page at a time, each a portrait sheet of newspaper scrolled when it is taller
  than the window, and set in Literata, with no capitals anywhere: the name and
  the headlines bold, the text in columns with rules between them and a drop cap. The front page carries the name
  alone across its width, the issue, the country and the date under it with the kind of press, then "Today in this
  issue" across the page – every later headline whole with its page, each line turning to it – then the main story
  and the government's decrees. The paper runs four to ten pages by how much happened, the articles in the game
  master's order cut into pages so each runs about as long as its sheet, with fewer pages when little happened; the
  secret report is a sheet of its own after the last page. Each page is laid out on its own: a lead and a few small
  articles, few photos, set differently from the page before. A photo is as wide as a paper prints it – the front's
  main photo about two fifths of the sheet, an inner page's about a third – the text running round it by columns. The
  engine's own notes are headed by what happened, never by a section's name, the ministers' own work under "From the
  ministries", and the world's short notes run untitled. Every line is
  typeset: no line opens on a dash, a figure keeps to its unit, words break by the language's hyphenation; a column
  wider than 320px is justified, a narrower one – the one under the front's photo among them – stays ragged and ends no line on a short word; figures in the text – losses, prices, shares – stand out in semi-bold.
  A sheet turns over its edge like a book's page, by dragging it with the mouse or a finger, a click on its edge,
  a swipe sideways anywhere over the open paper – two fingers, a tilted wheel, Shift with the wheel – one page a
  gesture however long a trackpad runs on, the arrows or the keys, while the wheel up and down scrolls a tall sheet; a
  headline is itself the button that opens its figures. A phone turns the same sheets, the photos the column's whole
  width; reduced motion turns at once. "What the foreign press says" quotes the foreign press, "Market prices" gives the period's rise
  of prices as printed, bread and fuel as the share of need the market covers with what holds it back most, and
  the queues while money has nothing to buy – under censorship bread and fuel read "as planned" and the secret sheet
  keeps the shortfall, world notes show the weightiest few and fold the rest. After "On
  the map", a button over the map leads back to the paper at the same page. Under censorship the paper prints the
  official figures and the government's line and keeps quiet about the country's own losses; the last sheet, typed
  "For the leadership only", for the roles that hear their ministers, holds the true story: the decisions as numbered
  points with their result in bold, the figures as "in the paper – in fact" lines with the gap between them, red
  where the truth is worse, and the ministers' opinions as signed
  paragraphs – dressed up when ministers fear the leader. A click on a headline opens its figures and facts, and "On
  the map" shows its place. The game master writes the articles and the secret report, and the engine adds the
  figures and the facts; while a turn is played, each page appears as soon as it is written. A turn written before
  the paper, or by the offline game master, gets its paper from the engine. The photos are 27 press photographs
  from Wikimedia Commons, one for each kind of outcome, toned grey; the page prints them under a 45° halftone screen
  drawn at the size they are shown, in the theme's ink – light dots on a dark page – loading each as it nears the
  screen. The About page names their authors and licences.
- **Saves carry the game's log.** "Export a save" seals the turns' logs with the game, compressed, so a player can
  send a game with its log in one file; importing it brings the log back, and deleting a game forgets it. Old saves
  without a log still load.
- **Token use, quietly, in Settings.** The game master section tells, for this device's latest games, the tokens of
  the last turn, of a turn on average and of the whole game.
- **An intelligence file on a foreign leader.** A foreign country's card shows, under its leader's portrait, how much
  they risk, what their power stands on and whom they lean on abroad, what they fear and how firm their seat is – as
  sure as the player's intelligence: weak intelligence gives rumours and now and then gets a thing wrong.
- **The game master decides first, then tells.** A turn is now asked in stages by meaning: the decisions side by
  side – the player's war (when it is at war), its orders abroad, the world, home (or politics and the economy on a
  busy turn) – then one text that tells what they decided. A quiet turn takes four requests, a turn at war six; each
  carries only its own part of the state and its own rules. A stage that fails is asked once more; failing again, the
  engine's own assessment decides that part and the turn goes on.
- **Other governments' choices go to the game master, and its choices count.** Each turn the engine names the places
  where another government has a choice to make – a war at its brink, going into a war, a bloc, a peace asked for or
  answered, an election or a coup abroad, a union's republic ready to declare or to leave – with two or three options
  and its own pick from the turn's dice. The game master may choose otherwise, and the engine casts the turn with that
  choice in place of its dice, within its bounds: a war still needs its preparation, and in a game that follows history
  its days hold. What the engine cannot take comes back to the game master the next turn, with the reason. In a world war the world is split into regional requests.
  A vote or a coup abroad comes with its figures and the dice's own odds – the government's support and stability, the
  plotters' chances – and only the outcomes those odds allow: a government far ahead does not lose by the story, and
  an army splits into civil war only where the dice split it, and only a shaky state's can.
  A war, a going into a war and a peace come priced as well, in the engine's own figures: the armies on each side and
  the balance the dice weigh; on going ahead, the call-up up to the whole mobilisation and how far the people's food
  falls once all are in; on backing down from a treaty's war, the trust lost with whom; on a peace, the provinces and
  people that change hands as the engine would hand them over, the chance the other side agrees, and on fighting on,
  the will and the food left.
- **The newspaper fills in as you watch.** Once the decisions are in, the engine applies them at once, and again with the
  master's verdicts on the orders, which it now writes first. So the turn's changes, the economy's figures and the new
  borders are on the report before the story is written, and they are the turn's own: the paper's figures never differ
  from the game's. The master then writes the player's country's paper, four to ten pages by how much happened: the
  front page carries the period's main news from any field, the rest go down by weight with related subjects side by
  side, and each page appears as soon as it is written. A headline says who, where and what, with a figure where the
  engine has one, never a topic. The voice is the one its press is allowed: a democracy's paper writes about failures
  and argues with the government, a dictatorship's praises it and keeps silent. Two or three foreign papers, named by
  their city and never by a real title, say what they make of the country. A government also gets the secret report
  last, plain or dressed up as far as its ministers fear the leader.
- **The turn's log.** Every request and answer of each stage, its tries, time and tokens, the briefing, the choices
  and causes and the engine's corrections are kept per game; `scripts/read-log.mjs` opens an exported save and boils
  its turns down for the team, with how the model's JSON fared (unreadable, off its schema, used in part, given up)
  and how much of the last period each stage was given. Never tokens, keys or account data.
- **The app opens on a game's main menu over the paintings.** The lobby is now a menu over the owner's paintings, one
  at a time for about fifteen seconds with a slow camera move, in a new order each launch (one still painting with
  reduced motion): Continue (the last game's flag, country, date and turn), New game (the date choice as it was, on its
  own screen with Back), Load, Tutorial, How to play, Settings and, in the desktop app, Quit – arrows and Enter move
  through it. Load, Settings and How to play open over it as one window in a game launcher's look, with the windows as
  tabs in its top bar. Load shows the chosen game as a wide banner on its date's cover: its country and date, its name
  in large type, when it was last played, how many days have passed in the game, its turn, the first paragraph of its
  last turn's news, Play and the rename, copy, export and delete menu. Under it, the player's games as poster cards,
  ending in New game and Load a save (by button or by dropping the file), then the played games; search and This
  device / Cloud sit at the banner's top right, and the cloud without a sign-in says how to sign in. Settings (game
  master with the plan's limit as a large figure, interface, voice, updates, data) and Help (how to play as three steps
  on paintings, updates, roadmap, questions, about, privacy) have a large title, a rail of tabs with icons and rows
  between hairlines. Escape, ✕ or the window's Back closes it. /settings and the help pages keep their addresses and
  open their window. A primary button now darkens on a hover instead of turning orange, everywhere; About's icons in
  the window and the settings' links are ink. On the site, each card of the Dates tab lies on its date's cover under a veil from the left, as Load's banner
  does, and on a phone the cover is a 4:3 band over the card's top, fading into it (docs/app-menu-redesign-plan.md).
- **Command and doctrine.** Every army has a level of command and doctrine – its fighting worth man for man against a
  competent conscript army of its day, Dupuy's combat effectiveness value. It multiplies the army's combat power and,
  set against the enemy's, adds to the edge in manoeuvre beside armour and air, so the Wehrmacht of 1940 breaks through
  where the same tanks would not. It starts where sources put it (Dupuy, Frieser, Glantz, Knox, RUSI; ranges in
  engine/scenarios/command.ts), else where the money behind each soldier puts it, and moves by itself: war teaches, the
  beaten fastest; peace wears an edge away over a decade; a purge of the officers cuts it by a fifth; a military reform
  the player orders raises it over years, never at a jump. Holding the land of a government in exile teaches nothing.
- **A small claimant facing a much stronger one gives way.** A neighbour three times stronger that claims land opens
  with an ultimatum, and the weaker side cedes it more often the more it is outmatched – Romania's Bessarabia in June
  1940.
- **A landing meets the troops near it.** A country with no front stands across its land, and a landing meets the part
  of its army at the province and next to it, as Norway's six divisions met Weserübung's landings one by one. Before,
  the whole army stood at every beach.
- **Governments the engine plays reform their armies too.** After a war that cost them land or many soldiers – Egypt
  after the Sinai, the Soviet Union after Finland – or while a better-led army readies to strike them, their command
  rises over years, as the player's does on an order.
- **Land taken from a state comes back to it.** A state carved out of another – Manchukuo out of China – gives its land
  back when it is gone, and land ceded under a treaty returns when the taker is beaten in a war the claimant fought in:
  Taiwan, Kwantung and the south of Sakhalin in 1945, Alsace-Lorraine in 1918 (claims and sources in
  engine/scenarios/claims.ts). An army standing on such land stays for months after the war, then goes home – sooner
  the friendlier the two governments, as the Red Army left Finnmark, Manchuria, northern Iran and Bornholm.
- **No army grows past the men it can arm.** A call-up stops at one and a half men for each rifle a country has, so
  China's millions grow only as fast as rifles reach them and Russia's levies of 1915 wait for theirs; what its
  factories make and its friends send raises the bound.
- **An army eats.** Every man called up past the peace's army eats more than he did at home – a field ration of some
  3,300 calories against the 2,900 a young man doing moderate work needs (FAO/WHO/UNU) – and his bread comes out of his
  people's food. Hunger stops no call-up: armies were fed first, as Germany called up its youngest classes through the
  Turnip Winter of 1916–17; the shortage deepens, and the provision crisis and the street do the rest.
- **A movement recruits wherever its fighters stand.** A rising or a movement with no land of its own calls up its share
  of the provinces the front runs through, not only the land behind it: the Taliban, who held no province whole in 2014,
  now have men to call. One fighting beside the government whose land it holds wages that country's war at home: the
  Chinese Communists, with no Japanese front at Yan'an, grew from some 40,000 in 1937 to about half a million in 1940 from
  the villages behind the Japanese lines.

- **A demilitarisation holds.** The army and each heavy weapon a beaten country keeps are what the dictated peace left –
  the game master proposes the years, the soldiers and the weapons inside bounds the defeat sets (from Italy's four years
  to Sinai's 45, from Versailles' army to none) – and the call-up, the factories and arms deliveries stop at those caps
  while the treaty stands. Before, the army and arms were cut once and rebuilt the next turn. A country breaks the
  treaty as it leaves any pact.
- **A trade agreement's term follows its era and renews itself.** Up to twelve years before 1919, three between the wars,
  sixteen after; the game master proposes it, the partners' trust gives it otherwise, and at its term it renews unless
  the partners went to war or imposed sanctions. It was eight years in every era.

- **A minister may say why things stand as they do.** When a question touches something with a history – a border, an
  alliance, a debt, an old quarrel – the minister's reply may carry one sentence on how it came to this, from the
  scenario's background and the game's own history so far (one line in the ministers' prompt, `src/engine/prompts.ts`).
- **Palestine on the dates where it stands apart.** In 1991 the West Bank and Gaza are the State of Palestine's,
  declared in 1988, held by Israel, with the PLO in Tunis a country without land; from 1999 the Palestinian Authority
  holds them (Arafat), and in 2014 and 2022 the West Bank (Abbas) while Hamas holds Gaza. Each date's people of the two
  provinces come from the PCBS's series where the map gave Gaza a third of its real people (a new `provincePeople`
  field), and the Authority's and Hamas's forces from read counts, each with its source in the scenario.
- **A state's army in peacetime can come from the data.** A country at war on the start date demobilised to the era's
  usual share in a truce or after the war (Saudi Arabia from 7% to 2% of its output in the truce of 2022); a scenario
  can now give its own peacetime share with a source (`EconomySeed.norm`).
- **A movement's arms, a province's ground and a truce history agreed later have their places in the data.** A movement
  that owns no land – the Houthis, a rising whose provinces are lost – is armed with what its date's `ARMS_SEEDS` give it
  while it fights or rebels (engine/arsenal.ts), and with nothing of a state army's by its numbers: the old formula
  would have given some seventy movements aircraft and ships (the Viet Cong 34 aircraft in 1964). A province whose
  ground the map has wrong takes it from `PROVINCE_TERRAIN` (engine/provinceTerrain.ts) as every map loads. A war's
  seeded truce dated after the start (`truce.from`) is laid on its day in the historical mode, as history's peace plans
  are; in the free mode the war runs its own course, and a truce in force on the start date stays in both.
- **The map has relief, depths and sea names.** Mountains and valleys are shaded over the countries' colours on every
  zoom, the farthest too (light from the north-west and shade from Natural Earth's shaded relief, ridges and valleys
  sharpened rather than blurred, with a tint of the land – mountains a little browner, deserts sandier – one picture,
  6,000 pixels round the world on a computer, 3,000 on a phone); the sea darkens over
  the shelf's edge, 2,000 and 4,000 metres; oceans are named far off, seas and large gulfs from the middle zoom, the rest
  close in, in Russian, Ukrainian or English, none over another. Shared turn pictures and the timelapse draw the same.
  Built by `npm run relief` (scripts/build-relief.mjs); about 5.9 MB of files, of which a computer loads about 4.7 MB
  (4.5 of them the relief, 0.76 before it was sharpened) and a phone about 1.4 MB (1.2 the relief, 0.26 before).
- **Hints in the leader's and the ministers' biographies.** The game master marks what a player may not know in a
  biography – a term of the glossary, a topic of the game's history, or a person, party, place or event with a short
  note of its own (a title and a sentence or two, up to the start date) – and a note may mark the next ones, so the
  hints open from each other. The engine keeps only marks that open something (any other is read as its words), at
  most three notes with ids no term or topic has, and only those a mark reaches; the length is counted as the text
  reads. The notes are kept in the save with the biography, by person and language; older saves read as before.

- **History in the game** (docs/history-teaching-plan.md). The screen where a country is picked opens with the day
  in brief and who is who – the date's people and forces, each with a portrait, a role and what they want. In the
  chronicle, the news and the ministers' words, names and terms are marked: a tap or hover opens a short card – a
  person of the date's who-is-who, one of a country's rulers or the player's ministers with their post, an
  organisation or a phenomenon of the history (NATO, the UN, the Cold War), or a game term (sanctions, inflation).
  Only what the game's data knows is marked; the model's text never makes a card. And the first time an invention,
  an organisation or a phenomenon comes up in a game, the chronicle explains it in a short "New" card – once per
  game, two a turn at most; Settings turn them off (on by default).
- **Paintings and hints while a turn is written.** The waiting screen's quotes and the author's tips stand on the author's
  paintings of the game's era and before it, each captioned; the caption opens what the place is and what happens there.
  The tips mark the game's terms – turn, order, cabinet, chronicle and the rest, new in the glossary – and each opens
  its hint, hint within hint, as elsewhere in the game; the line waits while one is open. The quote's speaker opens a
  short biography, and the paintings' summaries mark their people, places and events, each with a note of its own.
- **Hints as in Crusader Kings 3.** A hint locks once the pointer has rested on its word or in the hint a moment – a
  grey circle in its corner fills with orange meanwhile and turns into an orange disc with a padlock when it locks – and
  a highlighted word inside a locked hint, rested on, opens the next. A hint the pointer has moved into stays open
  before it locks; a locked chain the pointer has left waits about two seconds for it to come back, and closes at once
  when another hint opens. No pin and no capitals in the heading any more; a tap or a key still locks a hint until a
  press outside it.
- **A new face for the site** (docs/site-redesign-plan.md). The public site's main page is its own now, apart from
  the app's lobby: a first screen of frames of the game and all fifty-three of the author's paintings (1914 to 2016,
  repainted from photographs and credited), in an order of each visit's own, changing under a slow camera, each with its line in the page's language, whose hint tells what the
  place is and what happens there (still on reduced motion, paused off screen and while a hint is read), the hook, what the game is, the version and two ways in – Download and the demo, all of it within a
  phone's first screen; then how it plays in three steps, what is inside (three tiles
  into How to play) and the ways to get the game. A two-floor header: the name, the menu and Download above, the tabs
  – Home, Demo, Dates, How to play, Updates, FAQ – below; the demo strip goes. In the menu the language is one row
  with a globe and the current language, which opens the three in a column. On a phone Download becomes "Send the
  link to your computer". Dates shows each date's played game where there is one; How to play gains a tour of the
  game – parliament, cabinet, army, diplomacy, economy, science, the timelapse – each with a large screenshot. While a
  turn is written, its quotes stand on a scene of the game's era. The questions' structured data stays on the FAQ page
  only.
- **Wars on 19 August 1991.** Afghanistan (Najibullah's republic against the mujahideen, who hold Khost and most provinces by a share of their people), Somalia (Ali Mahdi Muhammad's interim government against Siad Barre's Somali National Front, which holds Gedo), Cambodia (the State of Cambodia against the Khmer Rouge, who hold Pailin), Angola (the MPLA and UNITA under the Bicesse ceasefire of 31 May 1991 until the elections of 1992, UNITA at Jamba in Cuando Cubango) and Liberia (the interim government under ECOMOG in Monrovia against the National Patriotic Front, which holds the interior), each with troops from a source or marked as an estimate. Rwanda, Mozambique, Iraqi Kurdistan and Karabakh are told in the context only: no source gives the land held on the date, so no front is drawn. Sources and what is left out in docs/research/start-wars/drafts-1991.md.
- **A little history for each date.** A summary of five to eight sentences (what is happening on the day and what is at stake) and a who-is-who of four to six people and forces for each of the 12 dates, and 76 short explainers of what is new – 45 breakthroughs of the research tree, 14 institutions and groups and 17 phenomena, from the Triple Entente and the New Deal to SWIFT and bitcoin – in Russian, Ukrainian and English, in `src/i18n/history/` (`dateHistory`, `topicText`, `topicOfBreakthrough`). Every sentence rests on a source listed in `docs/research/history-texts/`; `tests/history.test.ts` checks that every date and topic is complete in all three languages. The Dates tab's cards show each summary's first two sentences, with a link to the whole of it on the date's page.
- **Allied garrisons.** A foreign power's forces on a government's land with its consent – the Soviet 40th Army in
  Afghanistan from 25 December 1979, ISAF's 38,000 Americans and 5,200 Britons in 2014 – fight in its wars where they
  stand, as their own share of their army, counted once, and go home on their day, when the host breaks with their
  power or when their war ends. The game master sees them under the war and may only withdraw one. The 2014 date gains
  the war in Afghanistan: the Taliban contest the countryside of the south and the east.
- **States without recognition.** The states that ruled land their claimant had not let go stand on the dates they
  ruled, with their sources: Rhodesia in 1973; Northern Cyprus and Somaliland from 1991; Abkhazia, Ichkeria,
  Transnistria and Artsakh in 1999; Abkhazia, Transnistria and Artsakh again in 2014, Abkhazia and Transnistria in 2022
  (in 2014 and 2022 Georgia, Moldova and Azerbaijan no longer hold their land). South Ossetia, the DPR and LPR,
  Artsakh after 2020, the Sahrawi Republic and the Bantustans (Transkei, Bophuthatswana, Venda, Ciskei) wait for a cut
  in the map. Who recognises each is history's on the date – Abkhazia's five, the TRNC's Turkey, the Sahrawi Republic's
  34 to 71, no one for Somaliland – and changes after: a recogniser that falls out with the patron withdraws, its
  friends may recognise, a patron recognises the state it keeps once it fights the claimant; the player recognises or
  withdraws by order. Each has the era's army and budget from the land it holds, and its patron pays its share –
  two thirds of Abkhazia's in 2014, three fourths of Artsakh's in 1999 – out of its own books; a patron that is broke
  or falls out stops, as does the player's government by order when it is the patron, and the state's budget and army
  shrink.
- **A patron guards the state it keeps.** While Russia stands behind Abkhazia, Transnistria and South Ossetia, Turkey
  behind Northern Cyprus, or Armenia behind Artsakh (with Russia's peacekeepers from November 2020), their claimant's will
  to send its army against them falls by as much as what the state's side can bring there outweighs what the claimant
  can: the patron's strength free of its wars elsewhere, as far as it reaches (Russia borders Georgia, and comes to
  Moldova only by sea and air), and only while it is bound to fight – by a treaty, or with its troops on the land;
  peacekeepers by the troops they keep there, not the army behind them; the state's own army; and the claimant's
  strength free of its other wars. A guard deters, it does not forbid: Russia holds Abkhazia against Georgia almost
  wholly, while Armenia's and Artsakh's armies, about as large as Azerbaijan's, leave force rare (6–8 answers in 400 on
  the 1999 and 2014 data at Armenia's reach in play), nearer once its army is busy elsewhere (97), and on the 2022 date – Armenia's troops
  gone from Karabakh under the statement of 2020, no treaty, Russia at war in Ukraine – Artsakh's 12,000 and 1,960
  peacekeepers leave it in reach (216 in 400), as in September 2023. A claimant whose attack strikes the patron's troops
  on the land – peacekeepers, a base or an army, in Abkhazia, South Ossetia, Transnistria, Northern Cyprus and Artsakh
  before 2020 – makes the patron a party to the war by that attack, treaty or none, as in August 2008, and the chronicle
  says so; a treaty in force calls it to a war that strikes no troops, once either way. Otherwise it pays its share of
  the budget through the war; the peace leaves the state the land it holds, its claimant's by law. No patron, no rule:
  Somaliland stands alone. South Ossetia's treaties wait with its land for a cut in the map. Armenia, Azerbaijan and
  Artsakh now start with the armies the IISS counted – 45,000, 67,000 and 18,000 in 2014, not the 11,000 to 15,000,
  40,000 and 1,000 their people gave.
- **A ten-week demo on the site.** The tutorial's first four weeks offer two or three written orders each (a free order
  counts as the nearest one), turns 5–10 take free orders, and after the tenth week the demo ends with a card: the map
  at the start and now, the chronicle's headlines, the game to download or the demo again (`demo_end` in analytics).
  The branches play from a real game master's answers, recorded once in each language (`RECORD_DEMO=1`, on a server
  started with `GOT_RECORD_DEMO=1`).
- **The offline game master tells what happened.** Its turn story no longer repeats "the war goes on, the front holds":
  it is told from what the engine worked out – the land taken and lost, where the front moved, the best and the
  hardest sector, losses, wars, truces and alliances, output, and each order and how it went. A quiet turn says
  where the front runs and since when it has stood; no headline takes the form of the turn before.

- **A holder with no land of its own fights from its base.** A rising's fighters on their ground, a republic holding its
  land before it leaves (Croatia in 1991) or a state's rebels raised no soldiers at war: they owned no land, so no enemy
  stood on their soil. Now all the land they hold, at the front or behind it, is their base: they call up its people at
  the share captured land gives, at half a state's pace, and rally as an invaded people where the enemy fights in it – Croatia's 4.8 million give some 120,000, against the 155,772
  of its army in January 1992 – and at a peace they keep what they hold, its owner kept, as the Houthis kept Saada in
  September 2014; a province it only contests it takes where it holds the most of it, and gives back the rest. A civil
  war's own end still decides its land. It also fights from that ground: before, only a
  nation rising to secede reached the provinces it held, so Croatia brought nothing to its own front until it left the
  union, nor did rebels rising for the whole state (the Houthis, UNITA, the LNA, Tigray).
  And the towns of a province it contests change hands from where its partners' land lies – Vukovar to the SAO Eastern
  Slavonia, beside the JNA – where before such a side never took a town, whatever its share.
- **A war for part of the enemy's land stops at its goal.** A side whose war names what it fights for (Belgrade's war in
  Croatia in 1991: the Serb autonomous regions' land) opens no fight and lands nowhere else, takes no more of a
  province than its goal, and keeps what it took.
- A republic leaving its union in the middle of a war with it takes none of the union's army: that army fights it, as
  the JNA did in Croatia.

- A state seldom lets go, or puts to a vote, land its constitution holds inseparable or a hostile neighbour claims:
  India refuses Kashmir a referendum, while a state without such a law may still part by agreement, as
  Czechoslovakia did.
- A peace can leave a nation its land: after Resolution 1244 Kosovo stays Yugoslavia's by law, but Belgrade's army
  leaves, KFOR guards it, and the KLA does not rise again.
- **National movements.** Nations inside states that are not their own push for an autonomy, a referendum or
  independence, by how ready their people are, their state's weakness and the force used against them; the state grants
  an autonomy, a vote, refuses, uses force or lets them go – the player answers for its own. A movement refused or
  repressed rises, and its insurgency is a civil war on its land, which replaces the old secession roll. A rising takes
  no land it does not hold: its fighters contest their land and the front decides the rest; it rises only with the means
  to fight – fighters enough against the tenth of its state's army sent at them, so China's army puts Tibet's down – and
  once it has regrouped: its fighters are what its last war left, growing back over years from its people and their push,
  faster with a fresh cause, slower under an autonomy. Its state's army clears the ground it disputes at a
  counterinsurgency's pace, not a front's, and it is beaten when its footholds or four fifths of its fighters are gone, so
  a rising is a war of months or years, not one turn (Iraq's Kurds in 1961–70); worn to a standstill it is settled with
  an autonomy. A state seldom lets a declared nation go – after a war it lost, as its centre falls apart or under pressure
  from abroad, or by a vote a democracy agrees to; hard times alone let nothing go – and one that stood on its land
  keeps its regime, and its state can go to war to take it back (Russia and Ichkeria in 1999). A rising on a union's own
  land does not hurry its republics' days. One under way on a date starts with the fighters of its sources
  (the Bangsa Moro Army's 30,000 in 1973, the Peshmerga's 20,000 and the BRA's 2,000 in 1991, the LTTE's 10,000). A
  nation its state lets go takes its land with the state's word. 21 movements
  over the twelve dates, each with its sources (Finland in 1914, Croatia and Slovakia between the wars, Tibet, the Kurds,
  the Tamils, Kosovo, Chechnya, Quebec, Scotland, Catalonia and others); in the historical mode history's own steps are
  held to their day abroad – Scotland's 44.7% of 2014, Catalonia's referendum of 2017 – and only push in the player's
  state. A declared movement that holds its land is a state without recognition, the place the roles and regions build
  on (`movements.ts`, `scenarios/movements.ts`).
- **A featured country's game opens ready: its parties, cabinet, army, deputies and people come from a file, not the
  model.** Everything a game needs before its first turn – the parties and the cabinet, the army's organisation, every
  ministry's deputies, the leader's and the ministers' lives and ways of speaking – was asked panel by panel as the
  player opened them, in up to thirty requests to the player's ChatGPT plan, each with its "Surveying the country…".
  The featured countries of a date's main start now have it written ahead by the game's master model in English,
  Russian and Ukrainian at once and checked against the record (the corrections and their sources are in
  docs/prerender-review.md). The file is fetched when the country is picked – 37 KB compressed for the USSR of 1979 –
  is part of no script, and is applied by the same functions of the engine as the model's answers; the offline demo
  uses it too in place of its stand-ins. A game of the USSR of 1979 opens its cabinet, its home politics and its army
  without asking the model anything.
- **Any other country is prepared on one loading screen.** The same start is asked in three requests instead of up to
  thirty – the government, then the forces and the people side by side – on a screen with the eras' quotes and the
  stages as they come; the game opens with its panels filled. A part that fails is asked for later as before, the
  player can start without waiting, and without ChatGPT or at the plan's limit the game opens as it always did.
- **A loading screen on the author's paintings** (docs/game-loading-screen.md). Wherever a game is prepared – the
  tutorial, a new game from the moment Start is pressed, a game that is still being read, a start asked of the game
  master – the window shows one of the author's paintings of the game's date or before it under a night veil, the
  wordmark at the top, a quote of the era or the author's tip at the bottom left, the painting's event, place and day at
  the bottom right, and one plain line: the step and about how long is left, over a thin bar of the time taken. The
  time left comes from the requests still running and how long each took on this computer before (a fixed figure
  before the first game); past it the line says it is almost done. The painting carries from the pick page into the
  game's, changes every ten minutes with a slow fade, and stays still under reduced motion.

### Changed

- **A war's losses read its fronts' means once a turn.** The turn's exchange of losses read the fronts three times over
  the same state (the blended reading, and the two parts around the reserves' arrival), each building the means from
  nothing. It now builds them once and shares them. The sea's settling (a fleet lent or commanded) keeps its own readings
  apart, so no reading changes: on the 1939 campaign's first four quarterly turns the saved state is the same to the
  byte, and the turn's apply takes about a tenth less processor time.
- **A blockade shuts the waters a country's ports open on, and rations the neutrals that depend on them.** A war's
  cut to imports no longer follows the balance of the fleets alone. A country's ports reach the world through the waters
  its enemy does not command. A navy is split among the seas of its home coast by its ports there, and it keeps out of a
  strait whose shores neither it nor its allies hold. Germany's North Sea ports shut in August 1914 while the Baltic stays
  open to Sweden, and Russia's Baltic shuts too (Russia's cut is 0.29 in August 1914, against 0.03 before). Britain's and
  France's ports open on the world. A country's own land beyond the sea is part of that world, each stretch of it by its
  share of the country's output (Korea and Taiwan for Japan, India for Britain). What the blockade stops, the neutrals pass on, by land and over the waters still
  open. They pass on as much as they can spare against the blockaded country's people, not its shrinking output, and as
  much as the fleet that commands their own waters still allows. A neutral's own fleet does not keep those waters, since a
  neutral did not fight for its cargoes. Nor does a blockader ration a neutral whose military allies' fleets together
  outweigh its side's, since an alliance binds them to fight for it (Poland under NATO in 2022).
  That rationing grows while the fleet holds those waters, at a pace set by the blockading side's share of the neutral's suppliers, and lapses when it no longer does. It
  is saved with the game; older saves start with none. On the 1914 start, Germany's imports fall 37% in August 1914, 55%
  on average over 1915 and 76% by 1 January 1917, when the Dutch, Danish and Swiss route is rationed to a tenth
  (en.wikipedia, "Blockade of Germany (1914–1919)": −55% by 1915, very few supplies by 1 January 1917). The rationing
  reaches only what a neutral passes on, not its own exports: in a built 1943, Sweden's, Spain's, Switzerland's and
  Turkey's own trade with Germany still comes in full.

- **The world statistics' coup trap is bounded by history.** The share of successful coups that repeat one in the same
  country within five years may now be, in the median seed, at most the upper end of history's 95% interval for the twenty
  years from the same start date (1914: 30%, 1933: 39%, 1939: 32%, 1950: 31%, 1957: 30%, 1964: 34%, 1973: 37%, 1979: 38%,
  1991 on: 21%), counted from Wikipedia's list of coups with the test's own rule (docs/audits/2026-12-17-coup-repeats.md).
  It was one 20% for every date, with no source.
- **Real coasts and borders close in.** From the third zoom level the map draws its coasts, borders, lakes and rivers
  with the points the map files' simplification took out, from the same Natural Earth sources: the Danish islands,
  the Scheldt's mouths or the Donbas border keep their true shape instead of straight cuts; farther out nothing
  changes. It is drawing only: provinces, neighbours and saves are the same, both sides of a border take the same
  line, and fronts, split provinces, the selection and clicks follow it. The detail comes a tile at a time for the
  view, only once the zoom passes the third level and the page has loaded, so the game's first load does not grow; a
  typical session (the country at zoom 10, a few deep zooms) fetches 0.4–0.8 MB of it, beside up to 1.9 MB of
  map data, and the browser keeps the tiles for a year. From the second zoom level the borders and the water are
  drawn in tiles, so the browser strokes only what is on screen.
- **A call-up takes the harvests grown under it, not the one already in.** A long mobilisation no longer takes its
  full share of the harvest from the month it starts: a harvest bears it by the part of its growing year spent under
  arms, and each year more as the hands, the horses and the fertiliser stay gone. Germany, which called up in August
  1914 with that year's grain all but gathered, eats its 1914 harvest almost whole; its 1915 harvest comes in 17% short (almost 20% in
  history) and its fourth 37.5% (grain 36% and potatoes 44% below the pre-war harvests in 1918). In a 1914 game its
  people's food stays above 80% through 1915 instead of falling to a third, and the war of the Central Powers no
  longer breaks in its first spring. The south's harvest comes six months after the north's. Against France's wheat on
  its unoccupied land it comes within 3–10 points in 1915, 1916 and 1918 – a provisional check, the invaded north's share
  being a 1915 estimate not yet read in its source; 1917 was a wet year, and the game has no weather.
- **A long turn's fronts fight with the armies of its days.** The fronts read each warring government's army as its mean
  over the days the turn fights, its call-up coming in on its timetable, not as it stood on the turn's first day: a
  monthly game no longer fights August 1914 with Germany's peace army of 800,000. A blow that reaches a ring fortress
  inside a long turn crosses its province as weekly turns do – past half of it at a holder's pace – and has their time
  left for the siege: a monthly game takes Liège, forts and all, in August 1914, as weekly turns do by the 16th.
- **Each front breaks through on its own.** How many breakthroughs a side makes in a turn is counted along each front
  of a war – its front provinces joined over land – not along the whole war: in August 1914 the bush of Togo and
  Cameroon no longer shares the Meuse's count. Day turns had cut every sector's chance by the whole war's odds, Liège's
  to a seventh of a week's; now each front's sectors share only that front's, and a week of day turns at Liège breaks
  as a week's turn does.
- **Overrun governments go abroad to those fighting the same aggressor.** A government whose land is all but taken finds
  allies and a refuge in the states its enemy attacked too, not only in its own war's members: the Dutch government
  goes to London, as it did on 13 May 1940, instead of asking Germany for peace on its terms. It comes home when it
  holds its capital again, not a seat it moved to abroad: the Dutch no longer came back from London by way of Batavia.
- **Aircraft fly as far as their airfields reach.** A country's fighters and attack planes fight at full weight over a
  province within the era's fighter radius of its own land outside its colonies, its bombers within their range – the
  RAF over the Channel coast from England in 1940. Farther, they fly from the airfields of the land their side holds
  within that radius, as much of them as has come there, and never past what the ground holds. The radius is the era's
  main fighter-bomber's, from its specifications: the Bf 109E's 300 km in 1940, the A6M2 Zero's some 680 km in 1941,
  the F-80C's 362 km in Korea.
- **An army climbs to full weight only as far as its reserves and cadres reach.** The months after a war's first day
  bring the reserves in; an army with few trained classes behind it – a conscription only a year old, as South Korea's in
  1950 – stays near its first day's strength, while career soldiers and a mature conscription's reserves bring it to full
  weight. North and South Korea's conscriptions now begin in 1948 and 1949.
- **An attacker sizes its effort to what the enemy can bring to the war.** Of an enemy's share sent from afar, it counts
  what that enemy's reach can carry there, the reading the split of the enemy's own army uses, not the whole share
  whether it can arrive or not.
- **A people's will to fight follows the war's course and the enemy it faces.** The will has two shares by how hard its
  state holds its people down: its people's, and what the state makes them bear. On the people's share its losses weigh as its hope
  lets them: not at all on a war it is sure to win, twice on one it is sure to lose. The state's share wears with its
  losses alone, as Germany fought on to May 1945 long after hope had gone, until its apparatus breaks – the capital in
  enemy hands, or the regime overthrown by a coup or a revolution, as Italy's in July 1943. Hope is read from the front – the ground won
  from the enemy and lost to it over the last year, the latest weighing most – and from the means: the combat power of
  all who fight its enemies against theirs, decided at three to one. A people at war with a conqueror
  of nations – an enemy that has made other countries capitulate or cede it land in its present wars – rallies to the
  war as to the defence of its own soil. Civilians killed by bombing, siege and hunger now count among its losses.
  Iran in July 1988, its army worn and Faw, Majnoon and Dehloran lost in three months, now takes the line.
  A will of 24.75 is broken: decisions read the will unrounded, and only the panel and the game master's text round it.
  A low will no longer stops an army attacking – Germany struck at Kursk, in the Ardennes and in the spring of 1918 with
  its people's will low; only a broken one holds. A government at war rules by its emergency, and by martial law where
  the enemy stands on its soil, as the player's laws can: its people bear more of the war whatever they think of it.

- **Own soil is where a state's own people live.** A colony of foreign people is no longer its metropole's own soil:
  Togo taken in August 1914 no longer counts as Germany invaded, and a government gives up such land at the peace as
  Spain gave up Cuba and the Philippines in 1898. A settler colony counts by its settlers' share – Algeria a tenth,
  Southern Rhodesia and Angola a twentieth – in the will to fight, the interior a beaten state still holds and the land it
  refuses to sign away while it can fight on.
  Land over the sea from a state's heart in another modern country is its foreign people's too: Japan's Taiwan, Korea and
  South Seas, so a landing on Taiwan no longer rallies Japan as an enemy on its own soil.
- **The air in three roles.** Fighters, against the enemy's fighters and anti-aircraft guns, win command of the air –
  each type of aircraft counts by its part in it, a fighter whole, an attack plane a third, a bomber a tenth. Attack
  planes and bombers strike the ground fight as far as their side commands the air, as the Luftwaffe broke the defence
  at Sedan in May 1940. Scouts only see. There is no command of the air before the first fighters of 1915: the scouts of
  1914 no longer give Germany the edge over France.
- **The plan's mass goes where it attacks.** A formation with no enemy province in its reach holds, as Moltke's left held
  Lorraine while five armies went through Belgium, and gives its reserves to the blows; an attack massed in one war
  masses men in the land of the war's sides and of every country at war with the same enemy – France at Charleroi and
  the BEF at Mons in 1914, the Allies on the Dyle in 1940 – and no longer in a neutral's land or that of an enemy of its
  other wars only; and a formation attacks from its own province though the enemy keeps a lodgement in it.
- **Plan XVII.** In a historical game France's offensive of August 1914 goes into Lorraine, Upper Alsace and the Belgian
  Ardennes, as Joffre's armies did; how it ends is the engine's.
- **Armies that will not fight give themselves up.** Once a side's will to fight is broken, its men in ground it loses
  surrender as far as the will is gone, as Italy lost 265,000 taken at Caporetto; and the men who will no longer fight
  count with the dead and the taken when the engine asks whether an army is broken, as Russia's had dissolved when it
  signed at Brest-Litovsk.
- **A stronger state sends men as well as machines.** A state that holds most of its army back against a weaker enemy
  still sends at least two thirds of the enemy's soldiers, the fewest any of history's cases sent (Russia in 2022): an
  army rich in tanks and guns no longer goes to war with a third of the enemy's men, as the Soviet Union against Turkey
  in 1950 did, and stalls in its first month.
- **Prisoners where the front collapses.** Men are taken where a pocket falls or starves, as far as an attack breaks
  the defence – a breakthrough takes the men it breaks, on foot as well as by lorry, as Gorlice–Tarnów cost Russia
  499,495 missing against 118,112 killed in 1915 – where the front runs past them faster than they can fall back, and
  where an army that will no longer fight gives up. They are taken from the ground the side held, all of them where a
  province it held part of falls whole, and a starving pocket's men count in full, though it fights at what the air
  brings. A province overrun in a
  pursuit counts the pace the front ran through it, up to what a pursuit covers in a month, not just its own depth: the
  Soviet Union's drive into Turkey in 1950 now takes Turkish prisoners (none before), and the Low Countries and France
  lose men taken in May 1940 as well as dead. Each member of a coalition gives up by its own will: France's soldiers
  are no longer taken for an ally's broken army.
- **An ally's army needs its mobilisation to attack.** A country that goes to war for an ally only probes the enemy's
  land until its mobilisation has brought up the offensive formations – France's full assault was due on the 15th day,
  16 September 1939, and its Saar Offensive before it stopped short of the West Wall. An army already at war elsewhere
  stands mobilised. France also fights the Phoney War as the Allies did, holding its line from its declaration with the
  Saar as its only offensive, so it no longer takes Karlsruhe on 4 September. That wait ends when Germany strikes – the
  Low Countries invaded or French land taken – whenever it comes.
- **Siege guns of their day.** A state brings the heaviest siege guns it had when the game began: Germany its 42 cm
  howitzers in 1914, field howitzers after Versailles, the Škoda 30.5 cm taken with Czechoslovakia's arsenal in 1939; the
  Soviet Union its 20.3 cm B-4. The Mannerheim Line, built to stand field howitzers, breaks under the B-4 as in February 1940.
- **People flee a front that runs on.** A share of the people of ground a front crosses flee ahead of it – a fifth with
  the roads and rail of 1914 (Belgium), a quarter with the trains and cars of 1940 (France) and still in 2022 (Ukraine),
  up to nine tenths where they fear the side against them as the Kosovar Albanians did in 1999 – into the land beside it
  that the enemy does not hold, none where the front has cut them off. The faster the front runs, the more flee in a
  turn; a line that stands drives out its era's share over the life of the Western Front. Before, only a province still contested at the turn's end lost people, and
  Poland overrun week by week in 1939 had no one fled.
- **A co-belligerent joins no landing.** A country at war with the same enemy in a war of its own sends soldiers to
  another war's front only by land through its own or the side's land, or by sea into a port the side holds, never
  onto a hostile shore: the Red Army no longer comes ashore in Normandy beside the British and Americans, while
  America's divisions of 1917–18 and Russia's brigades of 1916 still land in French ports.
- **The Korean War is fought for Korea.** Both sides now fight for the peninsula and no more, as the Security Council
  and China's volunteers did. Before, every member fought for all of the other side's land, and Britain's Hong Kong
  garrison broke into Guangdong in 1951 and ran through a hundred Chinese provinces; now Hong Kong's border stays
  quiet, as it did, and Britain no longer keeps an army sized to China's in a colony no one fights across.
- **Eight more wars fought for what they were fought for.** Japan fights in 1933 for Jehol and China to hold it, as
  before the Tanggu Truce; Peru and Colombia for Leticia; Egypt for the Sinai and Syria and Iraq for the Golan in 1973,
  while Israel may still cross the canal; the KLA and Belgrade for Kosovo in 1999; both sides in Vietnam for the South,
  which the United States and its allies hold and the North takes, while no one marches on Hanoi; Indonesia in 1964 for
  Sabah and Sarawak, while Malaysia and Britain only defend, so the Confrontation no longer sweeps across Indonesia;
  Pakistan in 1965 for Kashmir and India for the Lahore and Sialkot fronts it struck back on, as before Tashkent; Italy
  in 1915 for the lands the Treaty of London promised it – the Trentino and South Tyrol, Gorizia, Trieste, Istria and
  northern Dalmatia – and no longer for Salzburg or Carinthia, with Austria-Hungary's new Trentino works in its way.
  The Chaco War stays open-ended, so Bolivia still calls up its whole army.
- **A pledge of no separate peace holds the peace too.** A government sworn to make no separate peace neither asks for
  one nor grants one while its enemy's will holds, not only refuses a ceasefire. Italy is bound from the Treaty of
  London of April 1915, so its war with Austria-Hungary no longer ends in a white peace after a quiet month on the
  Isonzo, and Italy fights to the end.
- **Command of the sea is weighed against every enemy.** Whether a side can reach land over the sea, hold an island or
  use a port is weighed against all who fight it in all its wars, not only the war at hand: Germany no longer reaches the
  Atlantic coast of France in 1941 past the Royal Navy through a war Britain is not a party to.
- **Fortresses of 1914.** Liège, Namur, Antwerp and Maubeuge, and France's eastern fortresses of Verdun, Toul, Épinal and
  Belfort hold a front as a fortified line does. Their worth falls against siege guns heavier than they were built to
  stand, by the weight of the shell: Liège and Namur, built against 21 cm, broke under Germany's 42 cm howitzers in days,
  while Verdun's forts stood them.
- **Tanks and aircraft count where they stand.** The edge in armour and in the air at a province now weighs the tanks,
  aircraft and anti-aircraft guns each side has there – its line and the depth behind it, massed where its formations
  attack – instead of each side's tanks per soldier across the whole war. France had 3,254 tanks on its north-eastern
  front in May 1940 to Germany's 2,439: the panzers' edge on the Meuse was where they stood. Fall Gelb puts seven of
  Germany's ten panzer divisions with Army Group A. In a historical game the break now reaches the Nord and the Somme by
  September 1940, not October; France still does not fall.
- **Reserves follow a break.** A blow that breaks the line it strikes draws its side's reserves after it, from the break
  to the turn's end, as far as a road into the breach carries them and its quiet formations can spare – the attacker's
  as well as the defender's.
- **France fights a defensive land war in 1940.** Its staff counter-attacks on its own and its allies' soil, not over the
  German border, as the Allies' long-war strategy had it until they could invade Germany in 1941 or 1942. Before, a France
  massing its tanks broke into the Palatinate in June 1940 once Germany's weight had gone to the Ardennes.
- **One fight a province, whatever the wars.** A province on the fronts of several wars against the same enemy – Germany's
  of 1914 against France alone, against France, Russia and Britain, and against Britain and France – holds one army of
  each side: a member's massing there is its most massed formation in any of those wars, not a share for each. The
  split let a side strike in the war where the other stood thinnest – Germany in Lorraine in January 1915 at three to
  one where France stood at three times that in the other two wars.
- **Only the ground that changed hands digs again.** Between the same two sides a province keeps the age of its line on
  the part that did not change hands, and the whole line ages by the turn: an attack that took a few kilometres on a
  stretch of a province's front moved the line there, not along the whole province. Before, any shift of more than
  four kilometres started a province's trenches over – the Aisne, held since September 1914, had a line six weeks old
  in July 1916.
- **A line digs its field trench in a day and its trench system over months.** The German armies that turned on the
  Aisne on 13 September 1914 had dug in north of the river by the 14th; most of what digging in adds (0.78, from Dupuy's
  and the US Army's ratios against hasty and prepared defences) comes within a day, the depth, wire and dugouts over a
  season – the Westheer's were complete by the autumn of 1915. Before, a line's first month added nothing.
- **A front holds the soldiers of its era.** The most soldiers that fight in a province follow the era's density –
  Lawrence's 2,992 men a kilometre in the Second World War, half as many again in the First, 0.55 of it by 1990 and
  181 in Ukraine in 2022 – not one figure for every era; the rest fight as depth, which a trench system keeps out of
  the fight as far as the era's dig weighs: in 1916 the waves behind piled up before the wire, in 1940 they poured
  through the Meuse crossings.
- **Half an army stands at the front.** Of a country's soldiers only its field armies fight at the fronts – France's
  two million of 3.78 million mobilised in 1914, its 2.24 million combatants of some four million under arms in May
  1940; the rest serve in the depots, schools, services and colonies. Its guns, tanks and aircraft all go to the front.
  An expedition's ships carry as many men as before: all of an expedition's soldiers are in the field.
- **Germany's weight goes east in 1915 and west again for Verdun and in 1918.** Falkenhayn's turn east from Gorlice
  (2 May to October 1915), Verdun (21 February to 18 December 1916, 112 of 164 divisions in the west) and the spring
  offensive (21 March to 18 July 1918) are Germany's plans in their years.
- **A plan's axis can be spent before its plan.** Schlieffen's wheel through Belgium ends on the Marne (12 September 1914)
  while the west stays Germany's main effort until First Ypres ends on 22 November; Plan XVII's weight on Lorraine
  ends with the Battle of Lorraine on 25 August, when Joffre took twenty divisions west by rail (/Great_Retreat). From the Aisne to the sea the German
  armies stand side by side, and the French Sixth Army stands before Paris. Over the winter Germany holds the west
  with fewer of its divisions, as Falkenhayn's memoranda of January 1915 ordered – 87 of 112 at the end of December
  1914. Manstein's axis runs on from Sedan along the Somme to the sea and is spent once the coast at the Somme's mouth
  is taken, whenever the run takes it; after it Germany weighs its fronts as they come.
- **An army over the sea is supplied through its side's ports.** A mainland port its side holds, with the side's land
  behind it, takes in merchant ships as an island its side holds does: the BEF of 1914 came through Le Havre, Rouen
  and Boulogne, and through Saint-Nazaire in the Great Retreat. Before, Britain's reach in France fell from full to a
  ninth when Germany took the Pas-de-Calais – the landing formula, as if every man came ashore on a hostile beach. A
  member whose own fleet cannot hold its sea lanes – Russia in 1914–17 – ships no army that way.
- **A breach on a plan's axis runs on along it.** The run on from a breakthrough on a plan's axis goes into the axis's
  own provinces, or the land of the countries it goes through and next to it, and leaves the flanks to the next turn's
  attacks: the German right wing of August 1914 no longer runs to the Channel coast, which became the front only in the
  Race to the Sea. A breach elsewhere runs on where the odds take it.
- **One fight a province a turn.** A province on the fronts of several wars at once – Germany's against France in the
  war on Poland, the war on Denmark and the war on the Low Countries in 1940 – is struck once a turn, by the first war
  whose formations try it. Before, an attack that failed there was rolled again in the next war with the same men, so
  three wars sharing a front gave three chances to break it.
- **An attack is paid for by those who make it.** At a province where only some of a coalition's armies attack, they
  pay the attack's toll and its scale is theirs; their allies holding beside them lose what a quiet line loses, and the
  enemy's losses are credited to whoever inflicted them. Before, the British holding before Lille paid most of a French
  assault out of the Somme. A failed assault on a dug line with little preparation costs the attacker ten times the
  defender's loss or more again, as at Aubers Ridge on 9 May 1915 (11,161 British against 902 Germans).
- **Every enemy at a province fights there once.** A province on the fronts of several wars counts each army of the other
  side there once, whatever war it came in: Belgium's army on its own front when the war on Poland's allies strikes there
  in May 1940, Britain's beside France when the war on Denmark does.
- **An attack keeps its pace as long as its line lasts.** An attack runs at its pace only for as long as its line, with
  the reserves that rotate in within the turn, makes good what the fight costs it: a line is spent at half its strength,
  as Pétain's noria at Verdun relieved a division once half its infantry had fallen. A week's turn and a month's take
  Normandy's beachhead alike, in three weeks and in the second month.
- **Fall Gelb's axis takes its share of the army.** Germany's 1940 plan puts 45½ of its 93 divisions on Army Group A's
  axis through Luxembourg and the Belgian Ardennes. Every province next to the corridor counted as the axis, Liège and
  the Palatinate with it, so two thirds of Germany's posts were "axis" and it took no more than an even spread – 35% of
  the army. Now a province beside the corridor counts only while the corridor there is still ahead.
- **A staff weighs its odds with the men it masses.** The turn's formations are cast on the line as it stands, their
  soldiers, tanks and guns massed where that cast attacks and the enemy's reserves drawn to meet them, and cast again on
  that reading, each with the soldiers it had in the first. Before, a formation chose whether and how to attack by the
  odds before any massing while the fight read the massed ones: in June 1940 Fall Gelb's axis went in at the Aisne as a
  probe, whose lower edge left its massed 0.65 doublings short of the half a break needs; now it assaults the Marne. The
  break still comes months late in a historical game – the Nord falls in October 1940.
- **Army Group C holds the Maginot Line with 18 divisions in a historical game.** Germany's 1940 plan puts 18 of its 93
  divisions in the west on the Line from the Saar to Switzerland, the axis 45½ and Army Group B the rest; before, the
  staff spread its army evenly and half of it faced the Line. A free game spreads it by the plan's other rules.
- **An army is measured from its own land.** How far a country's soldiers are from a front is measured from where the
  people of its core land live, its colonies aside: Britain's from Britain, not from a centre India's people put in the
  Arabian Sea, which cost every British army a part of its reach in every era.
- **History's deployment of a plan's quiet sectors.** In a historical game France's posts in May 1940 hold Plan D's
  shares: the Second Army's six divisions at Sedan with two of the Ninth's at Monthermé, 8 of 104, and 39 on the
  Maginot Line, while the mobile mass goes into Belgium. A free game deploys by the threat.
- **A break the odds make sure.** A blow whose pace breaks the line within the turn takes it: the chance of a break grows
  with the time against the days the pace needs, up to certainty – 946,000 against Luxembourg's 14,000 no longer fail
  on the dice.
- **A breakthrough runs on into the next enemy's land.** A run-on crosses into the land of another enemy its side fights
  in another war in the same turn – Luxembourg, Belgium and the Netherlands were one campaign in May 1940 – meeting that
  enemy's line there.
- **The line behind a breach.** A run-on meets the men posted in the province it runs into and the reserves that came
  too late for the line struck, and does no better against a fresh line than a direct blow by the breach's men would:
  the French First Army in the Gembloux gap from 14 May 1940, the divisions that stopped Michael by 5 April 1918.
- **A defender stands at home behind a friend at war.** A defending member posts its own provinces next to a friend's on
  the front – France's Second and Ninth Armies on the Meuse behind Belgium in May 1940, the Fifth Army on the Sambre in
  1914. An attacker goes into the friend's land instead, by its plan's axis.
- **A thinly held line holds its trenches less.** A dug line weighs as far as it is manned: a side's soldiers at a
  province against half the era's density, at which a defence stands fully manned (the Soviet Guards armies held
  1,301 and 1,568 soldiers a kilometre at Kursk in July 1943 against an attack of 2,712). The lines that broke were thinly held – the Fifth
  Army on the BEF's longest front with twelve divisions in March 1918, the Second Army's five divisions on 70 km of the
  Meuse in May 1940, the 9th Army's 143 soldiers a kilometre in June 1944.
- **An army masses its soldiers where it attacks, not only its tanks and guns.** A formation that attacks draws three
  times as many men as one holding the same length of front, four in an all-out assault; the holding sectors give them
  up. Four to one is the density of May 1940: Army Group A's 45½ divisions on Germany's borders with Luxembourg and
  Belgium (261 km), Army Group C's 18 on the French border (418 km). The frontage still bounds a sector: men past it
  stand in depth, which a dug-in line does not feed, so the trench fronts of 1915–17 stay shut. The defender's reserves
  come in days: two under a command of 1, four under the Red Army's of 1941, longer where no railway runs – the French
  counter-attacks on the Sedan bridgehead went in two to four days after the crossing. On a month's turn most of them
  fight within it; on a week's, much of it falls in the next, when the lodgement draws them whole. They come only from
  what the side can spare – its quiet sectors' men past what holds the enemy facing them, as Army Group C held the
  Maginot garrisons – and what a road carries in the days left, at the Voie Sacrée's 263,000 men a month to Verdun in
  1916, faster with the lorries of a later date. Before, the soldiers
  stood evenly along a front and only the heavy weapons moved, so a front at near parity could not be broken anywhere,
  as France's was at Sedan.
- **Fall Gelb goes through the Ardennes in a historical game.** Germany's 1940 plan carries Manstein's axis – Luxembourg,
  the Belgian provinces of Luxembourg and Namur and the French Ardennes – with Army Group A's share of the army at the
  front, 45½ of 93 divisions. A free game fights the plan without it: the axis answered the Allies' Dyle plan of 1940,
  and a staff's plan may now name provinces rather than whole countries. France answers with the Dyle plan's own: once
  the Low Countries are invaded its Seventh and First Armies go forward to Breda and the Gembloux gap, 16 of its 104
  divisions for the north. An ally whose plan's axis runs through a friend's land now stands there on the front, out of
  its own share and no more than its plan gives it, where before it reached only the friend's provinces next to its own.
- **Men are taken where the front outruns them or rings them.** A side's soldiers in ground it loses are taken as far
  as the attacker came on faster than they can fall back on their own lorries, tanks and command – panzers driving past
  marching infantry catch much of it, two marching armies almost none – and all of them in a pocket that falls whole or
  has eaten its stores: land its enemies ring, its coast closed to its fleet. In one that holds and is fed the men fall
  back into what is left of it, as on any front. A pocket holds on its stores – some two weeks of
  the army's own, the towns' food inside shared with their people – and on what its side's transports fly in by their
  share of the sky, or what its own land feeds: Demyansk was kept at 270 t a day for some 100,000 men in 1942, the Sixth
  Army at Stalingrad got 105 of the 750 t it needed and was starving within three weeks, while Italian East Africa,
  cut off for seventeen months, lived off its land. Once the stores are gone a pocket fights at what reaches it. Before,
  prisoners were a share of the defender's losses that grew with the tempo on any front – China's long retreats gave
  some 1.8 million taken against some 0.13 million missing in the official count – and nothing was ever cut off.
- **A beaten aggressor can leave.** A government that attacked another and holds its land, its will to fight broken,
  now offers a peace that gives the land back – every province of its victim, which keeps what it took – and the victim,
  holding out for its land rather than for war, weighs it as any other. One whose will stands is still turned down. In a
  1939 run the Sino-Japanese war ended in June 1946 at Japan's broken will instead of running past 1950 (the Soviet
  withdrawal from Afghanistan in 1988 and Japan's from China in 1945 are the pattern).
- **Holding out weighs both coalitions.** Whether a government attacked holds out now counts every war on both sides: China
  retaking Manchukuo's land counts against Japan's hold as Japan's holding China counts for those fighting it. A government
  in exile no longer keeps another victim from standing alone: Finland, alone against the Red Army, takes the peace by the
  odds, as at Moscow in March 1940, though Poland's government in London was at war with the Soviet Union too.
- **A lone country much the weaker weighs any peace on the line by the odds,** not only a peace on a claim; and a peace that
  leaves the claimant what it claims and already holds is taken as its aim reached, not against its will to fight – the
  Soviet Union took the Moscow Peace with its own will still high. A claimant that wants the whole country (a government of
  its own set up for it, as at Terijoki in December 1939, or an aim to take it) still weighs it against those aims.
- **More of 1940–41 in the historical mode, each a plan that can fail.** Italy, Slovakia and Hungary are Germany's partners
  against the Soviet Union, and a partner's word to history's war weighs the war beside the planner, not itself alone;
  Britain and the Soviet Union invade Iran for the supply route and the Germans there (25 August 1941); Thailand goes to war
  with France for the land Siam ceded in 1904 and 1907 (January 1941); Japan enters Thailand on its way to Malaya
  (8 December 1941); Britain strikes Iraq (2 May 1941) only once Iraq has left their treaty.
- **The Soviet-Japanese Neutrality Pact (13 April 1941),** for five years as signed: rivals may sign a pact between themselves
  – the partner weighs its fear elsewhere, distrust only half – and a pact binds neither to the other's wars. A government
  pledged to its allies to strike its pact partner gives notice first: the Soviet Union denounces the pact once Yalta's war
  on Japan is in play. With Japan's northern flank quiet, Japan enters Thailand on 8 December 1941.
- **Wars for passage.** A war fought for passage, not land, opens with the aggressor's terms: its army on the defender's
  soil in an alliance between them, no territory. A defender alone and outmatched yields – Thailand to Japan on 8 December
  1941, Denmark to Germany on 9 April 1940 – answered as the war opens, before any pledge of that turn; one with a backer
  and hope fights on – Belgium in August 1914.
- **A victim holds out beside those it stands with,** not beside every enemy of its aggressor: its allies, those in its
  war, those sworn to it or arming it. Thailand, tied to none of Japan's enemies, no longer holds out for Japan's defeat in
  China.
- **A land border on the map counts in a war's means** where a country's view of its neighbour has lost it: the Red Army
  strikes Iran beside Britain on 25 August 1941.
- **A regime overturned keeps only the alliances it shares a threat in.** After a coup, a revolution or a rising, the new
  government leaves a bilateral alliance whose partner fears nothing it fears too – Rashid Ali's Iraq in 1941, Qaddafi's
  Libya in 1970 – and keeps one against a common enemy, as Park Chung-hee's junta kept the American alliance in 1961.
- **An ally is called by its treaty only when its war is worth the front it opens.** A partner under a bilateral treaty now
  calls its ally into a war only when the ally brings more to it – with a border on the enemy or the means to strike it – than
  the war it draws on itself: Portugal, Britain's oldest ally, stayed out until it lent the Azores in 1943, and Egypt, bound
  to Britain since 1936, declared war only in February 1945. In a 1939 run neither now enters in 1940–41. A word given to
  defend it and a bloc's collective defence still call as before, only for a member attacked within the treaty's area.
- **A government in exile founds no bloc and is taken into none.** A Finnish-Romanian-Polish alliance sealed in a 1939 run
  with Poland's government in London is no longer possible; it may still fight beside its allies.
- **History's wars go ahead by rule, not by the dice.** A war history holds to its day fades only by a balance that has
  turned against the planner since it entered play, measured in the balance itself: Japan, as outmatched in December 1941
  as in August, strikes Malaya on 8 December. The weariness of a war a government fights no longer holds it back from one on
  those who sustain its enemy – who arm it, carry its supplies over their land, or embargo the planner while it fights:
  Pearl Harbor goes through by rule (Japan went south against the Burma Road and the embargo's authors; Germany declared war
  on Lend-Lease's source). A war between partners waits while the enemy they fight together holds their land: China's civil
  war resumes only once Japan is gone.
- **The sanctions in force at a start carry their causes.** Each measure laid at a start answers its cause, with the source:
  the nuclear tests of 1998, Iraq's invasion of Kuwait, Kosovo (Račak, January 1999), Crimea and Ukraine, Libya's terror,
  North Korea's attack of 1950 – or the regime itself (Cuba, Iran, Burma, Sudan, North Korea from 2011), which stands while
  it does and lifts with its fall: a revolution in Belgrade or Havana now lifts the measures at once.

- **The leader's word is harder to get against a target he must reckon with, and the organs' power counts.** A security
  minister's order against his favourite, the man of a faction that holds the levers of force or a general the army follows
  is accepted up to half as often (the same word is read by the story and by the case, and the card shows it:
  "The leader's word for it: about N%"). Once he has given it, the case counts as backed – the favour that withheld the word
  does not guard the target a second time, and where the service that would take him is his own, the army is the force
  against him. A general is guarded by his command – the share of the army he leads, as far as it no
  longer follows the state – on top of his troops' guard. The power the security organs have taken (the same that cows the
  courts) makes a loyal service stronger by up to half again in reaching a guarded target; a disloyal service gains nothing
  by it, and the army, where it must take a man, is not the organs.
- **A game of 1999 starts with the sanctions then in force.** America's embargoes on Cuba, Iran, Libya, Iraq,
  Sudan and North Korea, its investment bans on Burma and Serbia, and Europe's embargo on Iraq and measures against
  Yugoslavia, and the answers to India's and Pakistan's nuclear tests of 1998 by America, Japan and Canada, each from
  the act that laid it to the act that lifted it – so the later dates keep the ones still in
  force (Cuba, Iran, North Korea from 2011, Sudan until 2017).
- **A powerful target is harder to take, and the force behind the case counts.** A minister or a deputy with a following
  of his own (his faction's hold on the levers of force) or the leader's favour is guarded by it, as much as a republic's
  leader by their people, the favour only where the leader does not order the case himself. The whole of a target's guard
  is cut by half by a wholly loyal force told to take them and grown by half by a disloyal one (the security services' or
  the police's loyalty; before, the police state's grip moved the chance by seven points at most, whoever the target was);
  where the service is the target's own, as the MVD was Beria's in June 1953, the army's loyalty is what counts, and with
  no word of the leader's behind the case there is no force at all. The card on the panel shows it.
- **Technologies of the digital age spread faster.** A technology invented after 1990 reaches a country that waits
  for it years sooner: its lag falls 5.7% a year of vintage, not 1.1% (WIPO Economic Research Working Paper 91,
  table 5) – some four years for a technology of 2009 instead of nine and a half.
- **Aid to a country at war is sized by who gives it.** The arms a government sends the victim of an aggression follow its
  stake in the case and its will, not one share of every giver's output: America's line to Ukraine in 2022 starts near
  USD 31 billion a year in arms, Italy's near 1. A government's own line stops growing at a stake of one. A receiver no
  longer counts its givers: a new one comes in while all its aid stays within what it can take in, so Britain gives
  beside America and the EU.
- **The great powers are the weightiest, not the most numerous.** A great power is one whose share of the world's
  output and military spending reaches 2.5%, with the reach of one: before the bomb a fleet (at least 1.5% of the
  world's major warships), after it the bomb or a permanent seat in the Security Council – both make one great at any
  weight. So 1914 has Levy's eight and 1939 his seven, China in neither; 1950 to 1991 the permanent members, not West
  Germany, Japan, Italy, Canada or East Germany; 1999 has Russia back; 2014 and 2022 America, China, India, Britain,
  France and Russia, not North Korea, Indonesia or Brazil. Smaller governments now
  give from their ties too – a treaty with the victim, a border with the attacker, a condemnation of the attack – and
  by their means rather than past a floor of strength: in 2022 Germany is Ukraine's largest giver after America, and
  France, Japan, Canada, Spain, the Netherlands and the Nordics give lines of their own. Sweden and Finland arm Ukraine
  from their decisions of 27 and 28 February 2022 in the historical mode; Hungary, which refused, gives none. The EU's
  line is sized by the stake of the member whose vote completes the qualified majority.
- **Aid follows the giver's danger and means, as the Kiel tracker shows it.** A government the attacker outnumbers gives
  more the nearer the attacker stands, from the distance an army goes over land, and every government's line follows
  its income per head: in 2022 Sweden gives Ukraine 0.54% of its output a year, Estonia and Lithuania 0.36%, Denmark
  0.38%, Norway 0.33%, against America's 0.19% and France's 0.10%. A smaller ally of a great power stands with it
  against that power's rival, so the Netherlands, Belgium and Canada give more. Every giver now opens its line, however
  small its economy, and what passes what the receiver can take in is scaled down for all alike. In the free mode a
  neutral the attacker threatens arms its victim, as Sweden and Finland did in 2022. The EU's line counts its members'
  own stakes, not their alliances.
- **A war of choice gets what its enemy asks.** A country that attacks a weaker one, with no enemy holding its own
  land, sends to that war's fronts at home twice the enemy's strength there rather than its whole army; the rest stays
  where its other threats are, as the Red Army's Far East did in 1939. What it sends doubles every 4.3 months the war
  goes on. The Winter War sets both figures (450,000 men against some 300,000 Finns, 760,000 after about two and a half
  months), and Russia's war of 2022 (some 190,000, then 300,000 reservists called up after seven months) and Iraq 2003
  (1,090 against 589 by strength) check them. A near-equal war, a defender, a country invaded at home and the player's
  own country still fight with all they have, and nothing changes over the sea or on an ally's front. The enemy is read
  by what it would put there, its allies on their way included: North Korea went in whole in 1950 with the Americans
  coming, and Germany in 1941 against a Soviet Union still at war with Britain beside it. Against the enemies its staff's
  plan names, the plan sizes the effort instead, until it has run its course: Germany's armies through Belgium in August
  1914, and against Poland in September 1939.
- **An army is shared by the enemy it faces.** Each country's soldiers at its colonies and across the sea, and what it
  sends to the fronts of its allies, go by the enemy's strength beside them and what of its army can reach them, each
  province counted once; its formations are shared between the theatres of a war the same way. Britain no longer
  spreads its army over East Africa against some 15,000 Germans, and Germany fights France in 1914 with most of its
  armies, not one. A landing is met by what the enemy's ships can carry ashore, not by its whole army; a country with
  no front at home sends its beachheads what beating the enemy there takes; allies send help to a beachhead; and a
  corps ashore fights on into the provinces beside it, as X Corps went from Inchon to Seoul.
- **A staff's plan has an axis.** Germany's plan of 1914 puts the weight of its main effort through Belgium and
  Luxembourg – the First to Fifth Armies, 53 of the 75 divisions in the West – and holds Lorraine and Alsace with the
  rest; where it breaks through, the game decides.
- **Reserves behind the line feed an attack on open ground.** Soldiers beyond what a province's frontage holds now
  count where the line is not yet dug in, and always for the side holding it; against a trench line they wait their
  turn.
- **Help from afar comes in its own time.** An ally's soldiers sent to a front where it holds none arrive once its
  army has concentrated and covered the road: Britain's corps stood at Mons on 22 August 1914, not on the 4th.
- **No living politicians in the paper's photos.** The talks are now the Portsmouth peace conference of 1905 (Bain
  News Service, Library of Congress) and the oath a senator taking it in the US Senate in 1939 (United States
  Senate), both in the public domain, in place of the Tehran talks of 2026 and the Greek Parliament's oath of 2009.
- **Yugoslavia's and Bessarabia's incomes of 1933 and 1939 follow the record.** Yugoslavia had been read from the
  incomes its lands have today – as rich a head as Hungary in 1939 and its economy larger. It now takes the Maddison
  Project's figure, under half of Hungary's, so its GDP of 1939 is $1.1bn, not $2.9bn. Bessarabia, Romania's on both dates, takes
  Romania's figure rather than twice it.
- **Central Europe's borderlands take the income of the state they lay in.** Every Czech and Slovak land takes
  Czechoslovakia's Maddison figure for 1933 and 1939, the Protectorate, Slovakia and Hungary's south of 1938 among them,
  instead of today's income. Poland's Galicia, Volhynia, Belarusian lands and Vilnius take Poland's, Northern Bukovina
  Romania's, and Albania its own of 1933 and, carried forward by its neighbours' growth, of 1939. Czechoslovakia's GDP
  of 1933 is $2.6bn, not $3.1bn; Germany's of 1939 $35.1bn, not $36.4bn; Poland's $4.9bn, Romania's $1.2bn; Italy's of
  1939, with Albania, $12.22bn, not $12.30bn.
- **A war is printed only by what the central bank takes.** The share of a war's deficit lent at home now counts as
  printed only the central bank's notes, advances and the bills it discounts – Germany's war of 1914–18 lent 0.87 of it,
  Britain's 0.92 and its second war's 0.94, Japan's of 1937–41 some 0.86, China's of 1937–45 almost none. Savers at
  home keep lending at war when the treasury is empty. The reserves a country held when its war began stay the
  currency's cushion and pay no part of the war's deficit; only what comes in above them – aid from abroad, loans – pays
  what would otherwise be printed: Ukraine's central bank bought UAH 400 billion of war bonds in 2022 with its reserves
  near their pre-war level, and stopped in 2023 when some $43 billion of aid came in.

- **A war that cannot be won back ends in a ceasefire.** A government that will not sign its land away while it can
  still fight now takes a ceasefire on the line once the front has not moved for a month and it cannot hope to win its
  land back – its side, with everyone fighting its enemy in any war, no stronger than the side holding it – or when both sides are spent: the holder keeps the land,
  the owner keeps its claim, and the ceasefire may break. Held unbroken, the war freezes on
  the line, as Korea's did in 1953 and Cyprus's in 1974. A front still moving gives none, as Iran and Iraq fought on to
  1988. China, with the Allies at war with Japan from 1941, fought on to 1945. A side much the stronger that has not yet what it fights for pushes on instead, as Armenia
  stopped in 1994 only with Karabakh held; in the historical game the Allies, from Casablanca in January 1943, take no
  ceasefire from Germany, Italy or Japan, and the signatories of the Declaration by United Nations (1942) seek none from them.
  A front quiet for a month opens talks, as Kaesong did in July 1951, and terms of land refused there end in a
  ceasefire on the line where the side asked cannot hope to win its land back, as Korea's line of November 1951.
  The ceasefire is between whole coalitions: it holds only if every pair at war across them would take it, and then
  stops all their wars – a member cannot freeze its own front while its partners fight on, and leaves only by a separate
  peace, as Italy, Finland, Romania and Bulgaria did. A side holds its wish for more land firmly when its war starts, and
  it fades as its people's will to fight falls from there, so a war-weary holder takes the line. In the historical game of 1914 the Pact of London binds Britain,
  France and Russia from September 1914, Japan and Italy from late 1915; a pledge binds the government that gave it, so a
  revolution or coup frees its successor, as the Bolsheviks repudiated the Pact.
- **An ultimatum is weighed on the armies in the field.** A lone country signs away the land a limited war is for once
  the enemy's forces in being are twice its own (the same ratio a much stronger side pushes on by), no longer three times
  its whole power: Romania gave up Bessarabia in two days in June 1940.

- **A pact has its own years, not a flat year and a half.** The years a non-aggression or friendship pact keeps its two signatories from
  planning a war on each other are the game master's figure for the pact it founds (`years` in `alliancesFormed`), clamped by the era
  (before 1945 from half a year to 8, until 1990 from 1 to 15, after it from 2 to 20) and, without one, the era's usual – longer between
  two who trust each other, shorter between two who distrust each other. The engine writes the figure on the pact (`ban`); a pact from a
  scenario or an older save reads the era's usual, and the Soviet-German pact of 1939 holds 0.9 years, as Barbarossa was planned in 1940.
  The bounds and the real pacts behind them are in the comment of `src/engine/relations.ts`.
- **A pledge after an aggression holds as long as the attack was grave, not a flat decade.** A great power's word to defend the victim or
  the next in line now runs from 10 years for an attack just grave enough to draw a pledge to 30 for the gravest (20 where a pledge reaches the
  victim itself), and a word already given is renewed by the same figure. The band is read from what treaties of the Cold War on bound their
  members for (the North Atlantic Treaty 20 years, the Sino-Soviet treaty 30, the Russian-Ukrainian ten-year terms); the mapping from the
  weight to the years is a judgement, said so in the comment of `src/engine/aggression.ts`.
- **Bombed output is repaired in a time that follows the damage, the era and the industry, not always about a year.** Once strategic
  bombing stops, the time to repair nine tenths of its toll runs from a quarter of a year for light damage to five for the heaviest, quicker
  in later eras (mobile repair, spare parts) and in an economy heavy in industry. The bounds are read from Ploesti 1943 (three months),
  Serbia 1999 (about two years), West Germany to 1950 (five years) and Ukraine's power stations; there is no systematic series, and the
  comment in `src/engine/economy.ts` says which figures are judgement.
- **A war the start date finds under way begins dug in.** Its lines count the months since it began (up to three years),
  so China's front of 1937 holds in September 1939 and the Donbas and Yemen lines of 2022 are not fresh earth; a war
  begun on the day starts from nothing, as before. How fast a line digs in now names its sources.
- **A browser driven by a script can no longer spend the ChatGPT plan by mistake.** A browser that Playwright,
  Puppeteer or WebDriver drives says so with every request (navigator.webdriver, sent as the x-got-driven header; a
  headless Chrome also names itself in its User-Agent), and a server that does not run the offline game master
  refuses it (403, `driven`) unless it was started with `GOT_REAL_AI=1` for a run meant to play on the plan – the
  played games, a filmed real game. The project's browser scripts (smoke, screens, the marketing captures, play-on,
  record-play) ask the server first and refuse to start (`scripts/ai-guard.mjs`); only record-play accepts the plan,
  and only with `GOT_REAL_AI=1`. `tests/ai-guard.test.ts` checks all three and that every browser script asks.
- **The game master builds on the last turn instead of retelling it.** Every request of a turn now opens with what
  changed as the last period closed – wars begun or joined, peace and ceasefires, land taken (grouped by who took it
  from whom), blocs, new leaders, votes and coups, republics leaving a union, sanctions – and says that the rest is the
  standing situation, news only where this period changes it. A war or a blockade that goes on is no longer told
  again as news every turn. The last turn's headlines come with it, so talks or a mediation that goes on (Beijing
  between Kyiv and Moscow, in a played 2014 game) is news again only when it moves.
- **The game master hears what the engine refused last turn, and why.** Each line of its answer that the engine
  dropped (a province out of reach, a war no plan allows, a leader who is dead or abroad, a country that does not
  exist) comes back next turn with the reason, so the same line is not proposed again. It goes to the stage that wrote
  it: the player's wars, the player's acts abroad, or the rest of the world. A busy world turn no longer crowds out the
  home stages' corrections.

- **A date page waits for its own strings alone.** Every page fetched its language's whole interface, the game's
  thousands of lines among them, before it was drawn. The strings a date's page shows – a fifth of them – are now a
  file of their own per language (`src/i18n/messages/date`), fetched with the language's content as one script; the
  rest come once the page's map has drawn, as the game's code does, and every other page asks for both. The startup
  scripts on /new/1914 fell from 1119 to 916 KiB, 364 to 302 KiB gzip (20 files to 18), and on /ru/new/1991 from 1347
  to 1052 KiB, 412 to 334 KiB gzip, with what a visit fetches in all unchanged (1642 KiB gzip on /new/1914). A test
  walks the date page's code and fails on a string it names that the rest holds (`tests/strings-split.test.ts`).
- **Every page but the game waits for the site's strings alone.** The front page, its menu and the info pages
  (/dates, /faq, /about, /how-to-play and the others) fetched the language's whole interface before they were drawn;
  the 133 strings of theirs that were not yet in the date pages' file – the menu, the front page, the played games –
  moved there, and only the game waits for the rest. The menu fetches the rest in idle time when the player has a
  game to go on with, a played game when it is pointed at, and a save's download before it runs. The startup scripts on
  / fell from 3610 to 3415 KiB, 1153 to 1094 KiB gzip, on /dates from 1148 to 1088 KiB gzip, on /ru/about and
  /uk/how-to-play from 1197 to 1121; /new/1914, which now carries the menu's strings too, went from 302 to 305 KiB
  gzip. The strings test walks every page but the game's now.
- **The site's pages no longer carry the game's engine.** The routes that are the app's main menu are the site's own
  pages on the demo, and they imported the menu even where they drew the site's page – and with it Settings, the
  tour and, behind them, the whole engine, about 1 MB gzip on every page Google reads. The menu now comes as a script
  of its own (next/dynamic), only where it is drawn; Settings reads the tour's flag and the voices' setting from two
  small modules instead of the tour and the reports, so the app's menu itself carries the dates' list but none of the
  simulation. On the demo the startup scripts on / fell from 3415 to 748 KiB, 1094 to 243 KiB gzip (31 files to
  14), on /dates and /faq from 1088 to 257, on /ru/about from 1121 to 317 and on /uk/how-to-play from 1121 to 290;
  /new/1914 is unchanged (305 to 306). The pages look as they did. `tests/site-engine.test.ts` fails if a site page
  or the menu reaches an engine module beyond the few helpers it names.
- **A date page starts without the game's engine.** The map's province index learns whom a province counts for from
  a small module of its own instead of the occupation rules, which pulled in the whole engine and the shared data of
  every date; the date's "what history did next" comes worked out from the server for each of its starts; the
  leaders' seats come with the people file; and the loading screen, its biographies and their validation load when a
  start is warmed or clicked. The treaties' shared parts and the Cold War's blocs come with the page once rather than
  in the date's script and again in the game's. The startup scripts on /new/1914 fell from 1717 to 1119 KiB, 557 to
  364 KiB gzip (23 files to 20), and on /ru/new/1991 from 1945 to 1347 KiB, 606 to 412 KiB gzip; on a local
  production server the country search answered after 479 ms instead of 778 on /new/1914 (one run each). A visit
  fetches about 17 KiB gzip more script in all (1625 to 1642 KiB on /new/1914): the game's scripts, warmed once the
  map is drawn, are now cut differently from the date page's (Next 16.4.6).
- **A played game opens a quarter lighter.** Its file is served as text, so the host compresses it on the way: 1957 in
  Russian travels as about 168 KB instead of 222 KB. It is still fetched only when the game is opened, one language at
  a time.

- **A first visit is asked about the tutorial, not taken into it.** The menu used to open and then, with no word,
  give way to the tutorial. Now a window asks "New here?" – the tutorial is 13 steps as Ukraine on 24 February 2022 –
  with "Take the tutorial" and "Play right away". The answer is kept, and "Tutorial" stays in the menu.

- **The map's markers step up as the view comes closer, and towns' names are larger.** Protests, headquarters, ports
  and spaceports are not drawn far off (the world and the continents); from there they keep one size on screen within
  a step and grow a step at a time – smaller with all Europe in view than before, larger with one country in view. The
  towns' names are 1.5 px larger on every level. Each marker now stands just over its point and is drawn over the
  towns' names and under the countries' names, so a town's name no longer covers the protest, headquarters, port or
  spaceport on it, and a nearby
  town's name keeps out from under a marker. In the middle zooms a town's name could run up to 18 px under a country's
  name; it keeps clear of it now too.
- **A war is paid for with printed money again, as far as savers at home will not lend.** In a war, lenders at home
  take long bonds for only part of what the war adds to the army – about three quarters in Britain's Great War, about half in
  Germany's – and the rest is short paper the central bank prints; a poorer country lends itself less. Prices of the
  world wars rise for it again (Russia 1917–18). A country's own income decides it, not its empire's: Britain's
  savers are counted without India's people.
- **Governments at war hold prices down, and the money they print waits.** From Germany's price stop of 1936, a state
  at war sets ceilings, rations and subsidises – as far as it reaches its markets and still rules its land, hardest
  where it answers to no voters. Britain's prices rise by about a third over the Second World War instead of doubling,
  Germany's barely, while Italy's, Japan's, Greece's and occupied France's run on. The money printed into held prices
  joins the overhang, and once the controls are lifted after the peace it comes out in higher prices (Britain
  1945–51), lifted as fast as that money allows and not while goods are short – America at once in 1946, Britain
  over years. How hard each holds is set against the official indices of the time. The First World War had no such
  general ceilings.
- **Governments move their seat when the capital falls.** China in 1939 is ruled from Chungking, not from the Peking
  Japan holds, so it no longer gives up its coast in 1940. A government whose capital falls moves to its wartime seat
  where history named one (Chungking, Kuibyshev, Bordeaux), else to its largest city still held, and goes home once it
  holds its capital again. Germany's price stop of 1936 holds its prices from the first day, as it did.
- **A government's standing goes with its money.** What prices take of people's money in a year weighs on a
  government's support – little under a sound currency, nearly all of it in a hyperinflation – and the same
  reading of how it runs the country (growth, prices, jobs, a blockade) moves its legitimacy in a civil war. The
  Nationalists' standing falls with their inflation after 1946.
- **A total war is paid for by the men it calls up.** A country with a large share of its people in uniform spends
  what those soldiers cost – about six times the output per head at the day's prices in both world wars, from
  Britain's defence spending (41% of GDP in 1915–16, over half in 1943) – instead of stopping at a tenth of GDP, and
  comes back to it as the dead are replaced rather than paying twice. Britain's prices now stand near a quarter up by
  early 1917 and more than double by 1919, Germany's double by 1917, Korea costs America some 13–14% of its
  output, and the war taxes follow the soldiers called up as well.
- **War debts are owed to the central bank and to partners.** What a government at war prints is booked as its short
  bills at its own central bank – owed in its own money, burnt by prices, costing no interest and read by no default –
  and a partner richer at home lends a poorer one in money, up to a fifth of its war spending, as Britain lent Russia,
  France and Italy some £1.5bn by 1919. A lender a partner defaulted on gives in kind from then on; from 1933 America,
  Britain and France start burnt (the Soviet repudiation, the defaults of 1931–34, the Johnson Act).
- **Europe's incomes of 1914, 1933 and 1939 follow the record.** Italy, France, Austria, Spain, Ireland, Scandinavia
  and the Balkans were read richer than they were from their incomes of today, Argentina poorer: their incomes now
  come from the Maddison Project, in dollars of the day – a poorer land's prices lower – and Britain's from its own
  accounts. Italy's economy of 1914 is half what it was, Germany's above France's and Italy's, and who can hold prices
  down in a war is read on the same scale: Germany a third in the Great War, Britain all, Italy and Russia none.
- **Price controls are learned at war.** A government that has never run them starts the Great War with ceilings on a
  few goods and learns to hold its food over the years, half of a market in three years of war, as Germany's War Food
  Office and Britain's Ministry of Food came in 1916; later starts begin with what that war taught.
- **A hyperinflation has to be earned.** Where prices have run past doubling a year for a year or more, people learn to
  spend money the day they get it, and a government that still asks for more than printing can buy prints it all the
  same: it buys nothing more, but prices run away, as in Greece in 1944, Hungary in 1946 and China in 1948. A sound
  currency's deficit past that point still goes unpaid. The memory fades only once prices have calmed below 30% a
  year, and then by half in some twenty years, as long as lived inflation still weighs on what people expect.
- **China's civil war comes back after Japan.** In the historical mode the Nationalists plan their offensive of
  26 June 1946 against the Communists, its outcome left to the war; in the free mode two armed parties in one country,
  their common enemy gone, go to a crisis that talks may still settle.
- **The Free City of Danzig stands on the week before 1 September 1939.** On the 25 August start it is a state of its
  own under its Nazi Senate, which fights beside Germany from the invasion's first morning; from the 1 September start it
  is part of the Reich, as Forster proclaimed it that day. Its Gauleiter Albert Forster and the Senate's president Arthur
  Greiser have their portraits (public-domain photographs on Wikimedia Commons, credited in the portraits' credits).
- **Men who flee the call-up cross where they live, and no emigrant goes where the law bars them.** Draft evaders go to
  the neighbour at peace that most of them live along – China's to French Indochina, not over the Wakhan corridor to
  Afghanistan – and emigrants never go where the law shut the door to them: the Chinese Exclusion Act (1882–1943), the
  United States' bar on Asians (1924–52), Canada's Chinese Immigration Act (1923–47) and the White Australia policy.
- **America arms no side before Lend-Lease.** Neutral under its Neutrality Acts, the United States sends no aid in 1939
  and 1940 and answers no aggression with arms; in the historical mode its aid may begin from Lend-Lease, 11 March 1941,
  while it stays out of the war. Sweden may still arm Finland, as it did in the Winter War.
- **The West Bank and Gaza hold their own people from 1950 to 1973.** Gaza had about a quarter to a third of their
  people, not the fifth the map's split gave it (UNCTAD's study of 1994; the Census Bureau's estimates).
- **History's entry into a war comes on its day in the historical mode.** Britain and France join Poland's war on
  3 September 1939, two days after the invasion, as history's wars and peaces already keep their days; before, they
  went in three or four weeks late.
- **A guarantor keeps its word within days, in a free game too.** When the country it guards is invaded by the power its
  word names, it declares war without waiting for its mobilisation – a declaration is a political act; the offensive
  waits for the army. Britain and France go in on 3 September 1939 from their own honour, not the scenario's day; before,
  a free game had them join on 29 September and 6 October. A government in trouble at home may still break its word.
- **France and Britain start 1939 mobilising, as they did on 1 September.** A general mobilisation ordered before the
  war calls up the reserves and counts the army's readiness from its own day, at war or not, and stands down if no war
  follows. France decreed hers on 1 September; Britain had called its reservists on 24 August and ordered the complete
  mobilisation of the Navy, Army and Air Force on the 1st. Britain's army had no conscription's classes behind it, so
  its reserves bring it from 892,697 to 1,065,000 – the figure for 3 September – not to millions as a conscript
  country's would.
- **Allies across the sea raise armies for the line their allies hold, and send them as they train.** A country at war
  with no enemy at its door – Britain in both world wars, America from 1917 – now raises its share of what its allies
  at the enemy's door lack: each enemy's army at the door it threatens most, past the armies of the allies holding that
  line together (of an ally at several doors, only what it holds against that enemy), shared by output and bounded by
  what the allies' ships could carry in a year. It calls its trained reserves on the mobilisation's timetable and, past
  them, recruits at a draft's pace from the first month – a fifth of its own soil's men who could serve a year in 1914,
  a tenth by 1939, from America's 1917–18 draft and Britain's 1939–41 army – up to seven in ten of those men in 1914
  and four in ten by 1939, as Britain's armies were at their largest; it keeps them while the war lasts and sends them
  home after the peace. With no front at home it sends those it called up to its allies' fronts, by how far it can
  reach each – Britain's to France more than to Russia's front – and a country at war with the same enemy in a war of
  its own fights on them too where that enemy stands and its own front does not run, as America did in France, and
  counts its losses there as its own war's. Abroad and over the sea goes an army's trained, armed men: recruits train at
  home first, men without rifles wait in the depots, and the reservists it recalls go at once, as six in ten of the BEF
  of August 1914 did. Britain's army, 430,000 all war before, now reaches 2 million by the end of 1915 and 2.3 million
  by mid-1916; in 1939 1.24 million by December, 1.69 million by June 1940 and 2.25 million by June 1941 (1.65 and 2.2
  million then). America's, which stayed at 100,000 after it declared war, reaches 0.95 million by September 1917.
  Britain's trained reserves of 1914 are its regulars and reserves, some 700,000, and America's its army and Guard of
  April 1917, some 200,000 – of 1939 its regulars, Guard and reserve officers, some 480,000, and the Dominions' their
  militias – not a conscript country's classes. A government whose home the enemy holds no longer lands as if by land.
- **Each date has a cover of its own.** The twelve dates show the owner's paintings of their own moment – the arrest
  in Sarajevo, the Reichstag on fire, refugees in besieged Warsaw, Task Force Smith at Taejon, Dutch boys looking for
  Sputnik, a Skyraider in the Gulf of Tonkin, Israeli infantry in Sinai, the Tajbeg Palace, the burnt trolleybus of
  August 1991, a bomb loaded at Aviano, a protester before the riot shields in Kyiv and the blown bridge at Irpin – in
  the date choice, Load's banner and posters, the played games, the tutorial's story, the site's Dates tab and its link
  cards. Each has a caption and a summary in RU/UK/EN (Load's banner shows the caption on a wide window, its hint the
  summary) and its photograph's author and licence in About; a painting from a CC BY-SA photograph is CC BY-SA too.
  Cards load a 720-wide copy. The old oil scenes and `npm run scenes` are gone (the pages' paper is painted by `npm run paper`), and
  the paintings' credits moved to `public/paintings/credits.json`.
- **A blockade, hunger and an ally's peace wear a will to fight down.** The war at sea has no common cap any longer:
  what a country loses follows how much of its trade must come over the sea – what its neutral neighbours cannot carry
  by land – the balance of the fleets, and the raiders against the escorts. Germany's imports fell by some 55% in 1915,
  its Dutch, Danish and Swiss borders kept open – as far as the blockading fleet lets those neutrals import, as Britain
  rationed them from 1914 until very little got through by 1917; Britain's Gibraltar is no road home. A blockade lifts
  when the sea opens, rather than staying while the country fights anyone at all. A long mobilisation takes the
  harvest, the more where more people farm: Germany's grain fell by a third and its potatoes by two fifths by 1918, the
  blockade at most a quarter of what Germans lost to eat. A people short of bread bears the war no longer, whatever its
  government, and an ally's peace takes its share of the side with it for a year: Bulgaria signed at Salonica on
  29 September 1918, the day Germany's high command told the Kaiser the war was lost.
- **An order that moves people is read faster, to the same result.** An order that deports or resettles people is read
  against every province of the world, several times over (from where, to where, at home or abroad), and each time
  every province's and city's names were cut to their stems again. The stems are now kept for each province and city,
  with the names they were read from, and the provinces of each modern country are grouped once for a map. A
  deportation order of 1950 is read in about 40 ms instead of 105, on a loaded machine.
- **A free game's campaigns follow its own wars.** The staffs' plans – Fall Gelb, Barbarossa – open once the army is at
  full strength and the season on that front allows, and run as long as they ran in history, from the day of their own
  war; a historical game keeps history's days. The season is the front's own climate: a hard winter at high latitudes
  holds back an army on foreign soil (Fall Gelb waited for the spring), not one fighting at home or raised in hard winters
  (Moscow 1941, Stalingrad 1942); the monsoon closes the wet tropics (Burma, East Pakistan 1971); the desert and the
  middle latitudes have no closed season (El Alamein, Korea, Desert Storm).
- **A border war fought for a limited goal ends with it.** A side that only defends has what it fought for once the
  enemy is off its land and it stands on the enemy's or has held it for a fortnight, and the peace keeps only the goal:
  at Khalkhin Gol the line is the river, and land taken beyond it goes back.
- **A movement's army raises what its base gives.** A holder that owns no land – the Chinese Communists in 1939 – calls
  up from the land it holds whatever its allies field, and replaces its losses, so the Communists grow toward the half
  million of 1940.
- **An army is led as well as its country is schooled.** A command's starting level weighs how many of its people can
  read as well as what the country earns, so China's armies of 1939 start well below Japan's and the Ottoman levies
  below the Germans; 1939 starts Japan, China and Poland from the histories of their armies (engine/scenarios/command.ts).
- **A small army is led no better than the median army, however rich.** Its staff, schools and rear are fixed costs a
  few thousand men cannot carry, so Cyprus's National Guard, Kuwait's and the Gulf's small armies no longer start at
  the top of the scale; the ceiling rises smoothly with size, and Israel's, Singapore's and every middling army are past
  it. Turkey's literacy now follows its censuses of 1960–65 and the World Bank, not the region's row.
- **The Western Front of 1916 presses as it did.** The line at which a commander of 1915–17 sends men against wire and
  guns is set for armies led as unevenly as the Somme's, so the offensives of 1916 still come.

- **1939: the first two years' wars are fought for what history fought them for.** The Winter War is for the Karelian
  Isthmus and Ladoga Karelia and the Soviet Union's war on Romania for Bessarabia and Northern Bukovina: a side that
  holds all its war's goal offers peace on the line (Moscow, 12 March 1940; the ultimatum of 26 June 1940), and
  Khalkhin Gol stays a border war. Weserübung, Fall Gelb in Luxembourg, Marita and Directive 25 open on their days.
  A coalition's tanks at a front are those of its members there, not the whole coalition's average; a war with no
  land front may land on a mainland coast (Norway, April 1940); a token enemy strip of a country's land no longer
  freezes every war it planned; a government stays out of a hopeless war it is called to (Romania in September 1939)
  unless it is history's own entry or it is at war with that enemy already; the will to fight weighs the home land
  lost, not an empire's; the United States stays neutral to Pearl Harbor; Britain and France guard Belgium (1937)
  and Greece (1939).
- **A breakthrough made abroad takes the time its era's technologies took to spread.** The fixed three years are gone:
  the lag follows the technology's year – some 40 years for one of 1880, 19 for one of 1945, 9 for one of 2015, by WIPO's
  study of 31 technologies in 139 countries (Working Paper 91, table 4) – shortened for an ally of the first and
  lengthened in a war with it, and by the research money; the Soviet
  bomb comes about four years after the American. The years between two inventions of the player's own follow the
  research money and the field's share, one to four.
- **Factories take the time a new plant takes in the country's kind of economy.** The fixed nine months are gone: a market
  economy builds in about 1.2 years, a planned one in about 1.8 (63% of the way), from a plant's lead time of about two
  years (the IMF's time-to-build study) and the Soviet two and a half with its long tail (the CIA, 1969); sources in
  `src/engine/development.ts`.
- **Spaceports are built by an order, in any city or province, and take the time and money the country needs.** The
  space panel no longer picks a province from a list: it says a spaceport is built by an order, shows an example in
  the player's language that one tap adds to the orders, and names the range of years and cost the game master
  chooses inside. The engine now reads a city's name (English, Russian or Ukrainian) as its province, in land the
  player holds. The fixed two years and 0.2% of GDP are gone: each ordered site carries the game master's own years
  and cost, clamped to bounds the engine derives from the country – what it has done in space (newcomer, country that
  has launched, established power), its research share and technology, the era's prices, its income per head and a
  planned economy's cheaper money – and the middle of the bounds where the game master names none. The site opens on
  its own date, which the panel and the turn report show. The bounds and the real sites behind them (Baikonur, Plesetsk,
  Kourou, LC-39, Naro, Wenchang, Vostochny) are in the comments of `src/engine/space.ts`.
- **The trade-offer cards in the economy panel fit the sidebar.** The price and the buttons are no longer cut off at
  the right edge; the buttons wrap on a narrow panel (desktop sidebar and a 375 px phone, in all three languages).
- **An arms order has its own delivery time, not a flat two years.** Each order the game master places carries a time
  in years that it proposes; the engine clamps it to what the kind of weapon takes in the era (rifles in months, a tank
  or a plane in years, a carrier most of a decade – each row with its published anchors in the comments of
  `src/engine/forces.ts`), raised to the time the order's own share of the arms money needs to pay for it, and takes the
  usual of the kind where the game master names none. The order is delivered evenly over that time, never before it is
  due, and lapses only when the time and half as long again are up (a filled order is gone at once); the order card shows
  its due month. An order from an older save keeps working on the usual of its kind. The most an order can be is what
  its share of the arms money pays for by the kind's longest delivery.
- **A default writes the debt down by the game master's haircut, and lenders stay away as long as it warrants.** The
  fixed write-down to 1.2 years of GDP and the fixed three years are gone: the game master proposes the haircut, 10–75%,
  inside 20 points of a middle that deepens with the debt (Cruces and Trebesch's restructurings average 37%; Uruguay's
  of 2003 10%, Argentina's of 2005 77%); the deeper the cut, the longer lenders stay away – half a year for a mild one,
  ten for a 60% haircut, fifteen at most – and money from the IMF, the World Bank or a government brings them back
  within two years of the default, as Greece's in 2012. Older saves keep three years.
- **The maps are rebuilt with the lines they lacked.** From the same cached Natural Earth and historical sources, no
  download: the Golan Heights are a province of their own (Syria's, held by Israel from 1967; the map's Quneitra no
  longer stands for them and is Syria's again after the disengagement of 1974), as are South Ossetia (with Akhalgori
  from 2008) and what the war of 2020 left Artsakh, now these states' land; the Free City of Danzig on the maps of 1933
  and 1939 (a state of its own in 1933, the Reich's on 1 September 1939), the Free Territory of Trieste's Zone A and
  Zone B's two districts on the map of 1950–91, and the US-held port of Veracruz in 1914. People: Somalia and Cyprus no
  longer count Somaliland's and the north's twice, Saudi Arabia, Yemen and Eritrea of 1991 follow the UN, Gibraltar has
  its people, Afghanistan's provinces follow its statistics office (Khost had 20 thousand of its 575), and a province
  counted on its date (Danzig, the Golan, Veracruz) keeps its count – Trieste's Zone A 262 thousand by ISTAT's census of
  1991 (the towns gave 595), Zone B's Koper district 76 thousand and the Karst 24 by Slovenia's (4 and 16), its Buje district 23 by Croatia's (17). Iraqi
  Kurdistan, Hakkari and its neighbours, West
  Azerbaijan and Afghanistan's central highlands are mountains. No province id goes; a finer province's number of
  parts is frozen with its ids. The Donbas line of 2014–22 is not cut yet: the date of 2022 plays whole oblasts.

- **A state defaults at the debt its record allows, not at three years of GDP for all.** Two lines: one for what it owes
  in money it cannot print (a year of GDP for a clean record, half of one for a serial defaulter, by Reinhart, Rogoff and
  Savastano's debt-intolerance tables), one for all its debt (three
  years of GDP for a clean record that prints its own money, two for a serial defaulter, 1.5 in a currency zone; before
  1945, a debt in gold, nearer the first). The record is each country's spells of default and rescheduling before the
  date's start – Reinhart and Rogoff's data ("This Time Is Different", table 6.5) to 2007, the Bank of Canada–Bank of
  England database where the table is silent from 1960 and alone from 2008 (Egypt 1982–91, Greece 2012, Ukraine 2014,
  Venezuela 2016, Lebanon 2020; debt in default from 1% of GDP, the IMF and World Bank's de minimis, without suppliers'
  arrears or the old claims of official creditors outside the Paris Club), 188 countries – no date looks
  ahead – and the game's own defaults after it, fading over the years since the last; a country the tables lack starts
  in the middle. What a state owes abroad is the World Bank's public external debt from 1973 where no seed gives it; in a default it began in, it pays no interest on that part and still borrows at home.
  A state in a spell on the date's start (Germany in 1933, Poland in 1991, Venezuela in 2022) begins in
  default with its debt uncut, and leaves it by the engine's rule. Sources in `src/engine/debtLine.ts` and
  `src/engine/scenarios/defaultSpells.ts`.
- **The heaviest sums of a turn are counted once, to the same result.** The engine's heaviest sums were counted over and over: how freely
  each pair of countries trades read every war, sanction and bloc for each of some forty thousand pairs; each
  government's share of its people under occupation scanned every province once per country; the capitals of the
  countries at war were looked up one by one; and the trade a sanction cuts built every country's books to read a few.
  Each is now counted once for all – a country's trade friction once per row, the occupied shares in one pass (again
  only after a peace or a capitulation changes the land), the capitals in one pass, the books of the sanctioned only –
  with the same numbers summed in the same order, so the state that comes out is the same, bit for bit (a hash of the
  whole state after a turn of the tutorial, of 2022 a year in and of 1939 nine months in matches the code before; tests
  check each sum against the plain way). In the production build in the browser, the tutorial's first ten turns took
  854–1,888 ms each (mean 1,448 and 1,120 in two runs) and now 725–1,139 ms (mean 832); in Node, a turn of 2022 a year
  in went from about 1.9 s to 1.4 s. These compare two builds made during the work on 1.0.9, not 1.0.8 with 1.0.9.
- **The map has a strategy look** (owner, 28 Nov; docs/map-redesign-plan.md, second pass). Clear country colours –
  each keeps its tone, a little less saturated, its lightness drawn 40% of the way to the middle – with dark borders
  between countries, a soft shade inside them and a very light paper grain. A country's name is written in a deep tone
  of its own colour, in lower case, in a narrow "staff" face (Fira Sans Condensed, OFL, Latin and Cyrillic), sized
  and spaced along its land's long axis, a large land's on one even arc, a big land's larger (up to 40 px: China,
  Russia, the USA, Canada), and always inside its own land – a name that would run over a neighbour or the sea takes
  less spacing, then a smaller size, then lies straight at the smallest size where it fits; each line of a sea's or ocean's name follows
  an even arc too (names of up to four letters stay straight), city and port names are straight. Markers are hard
  strategy badges with an ink edge and a hard shadow (owner's set D): a capital is a star, a large city a square in a
  square, a middle town a square, a small one a small filled square; a port a diamond with an anchor, a spaceport a
  hexagon, a headquarters a staff's frame (the player's own dark, several in one place with a count on its corner), a
  protest a warning triangle (red once violent); a resource stays a circle of its colour, now ringed in black, drawn
  over the ports. Resources show on the resources map only; the map's "Ports" layer brings ports alone. Ports are
  three quarters of the badge on every map; the transport map draws them larger (1.35 of the badge), with no country
  names or borders and the countries' colours faint. A place's name is sized by its people, a
  capital's too, smaller than before: 10 px from five million, 9 from a million, 8.25 from 250,000, 7.5 below (the old
  names were 11.5 for a capital, 10.5 for a city) on the middle zooms, which also keep places further apart, about half
  as many; on the two farthest zooms every name is 10 to 11 px, so fewer fit; closest in 9.5 to 10.5 px with badges 1.4
  times larger, small towns included; seas 9.25 to 7.5, ports 8. A country's name is at least 1.35 times
  any of its places' names, which stop there (never under 7.5 px). A capital's star and a large city's square are no
  larger than the old ring and dot. Capitals are placed before any city: one boxed in tries its corners and a tighter spacing, and only a more
  important capital takes its room. A country's name stays where it lies on its land; a place it covers, its capital
  too, is not shown; a large land
  whose name runs short takes it at the smallest size rather than lose it. Every marker keeps its size on screen; a
  place with no room for its name is left out, never drawn nameless. Turn
  pictures and the timelapse draw the same; the dark theme is as it was.
- **The map reads by zoom and moves without stalls.** Five zoom levels decide what shows: far off the oceans' names
  and the areas' borders (regions the size of a US state – Bavaria, Andalusia – on every zoom); then the countries'
  names, capitals, seas and the relief; then large cities, fronts, headquarters, spaceports and ports; then
  middle-sized cities and the turn's movement
  arrows – thin, with small heads and at most a gentle bend, long enough on screen to see where each starts and ends;
  closest the villages and small towns and the fine provinces' hairlines. Headquarters that overlap share one marker with a count (owner, 27–28 Nov). A zoom no longer renders the whole map in mid-gesture or forces a layout on every wheel notch: its
  slowest frames (p95, dev build) fell from 1409 to 425 ms on a slowed phone and from 184 to 117 ms on a computer.
- **The turn's window covers the map.** While a turn is written, its window – the turn's dates, the time taken,
  Read and Cancel – now fills the whole map over the era's painting, with its quote or the author's tip set large at
  its foot; the side panels stay open to read.
- **The tutorial's cards show what to do in colour.** On each card that waits for the player – write the first order,
  end the turn, close the report, open the cabinet, the army or the economy, ask a minister, write a letter, play the
  free turn, choose who plays the world – the action itself is set apart from the explanation round it, in the accent
  colour of the text (never a button or a background). Each string marks it with `**…**` in the same place in all three
  languages (`src/i18n/action.ts`); the cards that are only read (welcome, map, front) have none.
- **The roadmap shows 1.0.9 as the version being made**, and 1.1 as roles, regions and any year (the /roadmap page
  and ROADMAP.md, whose list of what shipped is now one line a version).
- **The site and the installer no longer carry the quotes' source file** (501 KB): it moved to `scripts/quotes/`, and
  the game still reads each language's quotes from `public/quotes/`. The public repository leaves out the
  social-video tooling (`scripts/marketing/`).
- **Docs cleaned up** (`docs/audits/2026-11-26-cleanup.md`): `docs/todo.md` lists open work only, the audits sit in one
  folder, research and the start-war drafts in `docs/research/`, and `docs/README.md` says which file owns which topic.
- **Cleanup, wave A.** The engine's shared number helpers (clamp, round1–round3) live in `src/engine/num.ts` instead of
  a copy in each module; eleven exports and three parameters nothing used are gone. Nothing plays differently.
- **Cleanup, wave B.** Three more local copies of the number helpers (`clamp` in `provisional.ts` and `deals.ts`, `round3` in
  `captivity.ts`) go to `src/engine/num.ts`, and three exports nothing used are gone (`BRANCH_TURNS`, `hasPrerender`, `ISSUES_URL`). The
  rest of the wave – dead exports, the unused message keys and the other copies of the helpers in files the open branches touch – waits for
  them. Nothing plays differently.
- **Cleanup, wave C.** In the interface and site code no other file reads, 62 names lose their `export` (35 files
  under `src/components` and `src/lib`) and the unused `RouteLocale` type goes; files an open branch touches wait.
  Nothing plays differently.
- **Countries in the colours people know them by.** The major powers wear a colour of their own on every date – the
  United States and France blue, Britain raspberry red, the Soviet Union crimson, Russia – the Empire and the
  Federation – bottle green, Germany field grey, Italy, Brazil, Mexico and Australia green, Japan pale peach, the
  Ottoman Empire and Turkey sage, Spain yellow, the Netherlands ochre orange, China the Republic's gold until 1950 and
  a soft red after it, the gold kept on Taiwan – each light enough to carry a label in both themes, and apart from the
  others where two of them meet. About seventy other countries start from a colour chosen for them, the rest from
  their flag's, averaged in OKLab with the white and near-black fields weighing less, in an atlas's band of lightness
  and chroma; either steps lighter or darker beside a neighbour of nearly its colour. The table is generated
  (`npm run flags -- --colours`, src/engine/flagColors.ts); a country without a known colour keeps its old one, and an
  old save takes the new colours on load, keeping a colour the player chose.
- **A blockade starves an empire of the food it ships over the sea.** Japan's home islands ate as if Korea, Taiwan,
  Manchuria and the part of China it holds were their own fields, so a blockade cut its fuel and goods but never its
  rice. Now the land a metropole reaches only over the sea – through no land its own side holds – feeds its own people
  first and the metropole only across the open sea, as a far colony does: Japan under a tight blockade has some
  three-fifths of the food it needs. Its colonies eat from their own fields first; of the land it only holds there the
  occupier takes three-fifths of the harvest first, as from land behind the front overland, and the people there eat
  what is left – under a blockade they go short, as occupied China and Vietnam did.

- **A front inside a province keeps out of the parts the data sets apart.** On the finer map a start date's front through a
  province was laid over all its parts from the one nearest the contesting side's land, so ISIL in Anbar in January 2014
  could only be written as the valley's nominal holder: its front started in the desert by Syria. Now a part the data
  names under its own id keeps its own holder and front, and the province's front lies over its other parts: the valley
  can be Iraq's with ISIL's share and Fallujah, the desert the army's. Manbij keeps its own front out of Aleppo's
  (2014, 2022), and Manchukuo's parts of Jehol keep out of the Communists' front in Hebei (1939).

- **Slovenia, Croatia and Eritrea hold their land on 19 August 1991.** Still formally Yugoslavia's and Ethiopia's, the
  three republics hold it, Croatia against the Serb-held parts of Krajina and the east (a twentieth of its people). A
  republic leaves on its day only holding most of its land and not beaten, and its leaving moves the owner, not the
  front: Krajina stays the federal army's. Yugoslavia does not set out to reclaim Slovenia after Brioni, nor Ethiopia
  Eritrea after the transitional charter. A war can now say what each side fights for, and Belgrade's war in Croatia
  is for the Serb areas, not for Croatia: the land its three autonomous regions had declared by 19 August 1991 (9% of
  Croatia's people), and apart from them the JNA's push on Dubrovnik.
- **The Serb autonomous regions hold their part of Croatia in 1991.** SAO Krajina (President Milan Babić, his police
  under Milan Martić) and SAO Eastern Slavonia, Baranja and Western Syrmia (Goran Hadžić), the two with governments of
  their own on 19 August, are dormant sides of the war beside the JNA, each fighting for its own land, with its police
  and Territorial Defence (27,000 and 4,500, sourced) and the Serb tricolour. Plaški, the SAO's since March, is held
  with Vojnić. Western Slavonia's Serbs have no side of their own: their government is not dated by the day.
- **Mengjiang is Japan's on 1 September 1939.** The day the Mongol United Autonomous Government merges with South Chahar and North Shanxi into the Mengjiang United Autonomous Government, Japan holds Hohhot, Baotou, Bayan Obo, Jining and Xilingol (the land stays China's); the west of Suiyuan, Alxa and the Gobi west stay Chinese (Wuyuan holds in 1940). Jehol's parts north of the Great Wall are Manchukuo's too. The Spratly comments of 1933, 1950, 1973, 1979 and 1999 now carry their dated sources: France alone holds Spratly Island in January 1933, the Republic of China's garrison leaves after the fall of Hainan in 1950, and the 1999 counts are the list's (Vietnam 24, the Philippines 10, China 6, Malaysia 4, Taiwan 2).
- **The movements of the Syrian, Yemeni, Libyan and Tigray wars have flags, regimes and treaties.** The dates of 2014 and 2022 show Syria's government under its two-star flag (not today's), the opposition and the SNA under the independence flag, ISIL's black standard, the Kurds' tricolour, the STC's South Yemen flag, the SDF's and Tigray's own, and the LNA under Libya's; the Houthis and HTS keep their map colour (no design settled in a source). The SDF and Tigray are dominant-party rule (limited), the LNA, the SNA and the 2014 opposition are military, the rest autocracies. 2022 gains five treaties that bind no one: the Moscow protocol on Idlib, the Sochi memorandum, the Riyadh Agreement, the Stockholm Agreement on Hodeidah and the Turkey–Libya maritime memorandum.
- **The Houthis are in the 2014 date, with Sa'dah and troops.** The movement holds the whole of Sa'dah after the Dammaj
  ceasefire and the capture of Kitaf, and pushes into Amran (a quarter), al-Jawf and Hajjah against the government in
  Sana'a; it takes the capital in September in real history.
- **Syria and Anbar are in the 2014 date.** On 16 January the government holds the south and the west, the opposition
  the north and parts of the Euphrates valley, ISIL Raqqa (taken on 13–14 January) and the east of Aleppo, the Kurds the
  north-east corner; the rebels have fought ISIL since 3 January. In Iraq ISIL and the tribesmen hold Fallujah and part of
  Ramadi against Maliki's army. The fronts are by people where a census gives them (Deir ez-Zor, Anbar) and estimates
  elsewhere (no map of the day gives areas); in Anbar the valley is Iraq's and ISIL's front lies over it, 13% of its people (Fallujah),
  the desert apart.
- **Tigray's war is in the 2022 date, in its lull.** The Tigray Defence Forces hold the region but for Western Tigray, which
  Amhara forces hold for Ethiopia, while the Tigrayans keep a share of the north-west; Eritrea fights beside Ethiopia. The federal truce of 24 March is for play.
- **Libya starts the 2022 date under its ceasefire.** The Government of National Unity holds Tripoli, Misrata and the
  north-west; Haftar's Libyan National Army, with the House of Representatives that named Fathi Bashagha prime minister on
  10 February, holds Sirte, Jufra, the east and the south. The front stands on the Sirte–Jufra line under the
  ceasefire of 23 October 2020 until a side breaks it.
- **Syria's war stands in the 2022 date, under its ceasefire.** The government holds about two thirds of the land, the Syrian
  Democratic Forces the north-east (Raqqa, Hasakah and the east bank of the Euphrates, a sixth of Deir ez-Zor's people), Hayat Tahrir al-Sham Idlib
  against the government's share of it, and Turkey the strip from Jarabulus to al-Bab, a part of Afrin and the Tell Abyad–Suluk
  strip of Raqqa (a ninth of its people). The shares are by people where the 2004 census's subdistricts say who lives under whom
  (Deir ez-Zor, Raqqa, Hasakah), by land elsewhere. The line in Idlib stands
  under the Moscow protocol of 5 March 2020 and the SDF's under the Sochi memorandum, until a side breaks them; Turkey's
  Operation Claw-Sword is a plan for November.
- **Yemen's civil war is in the 2022 date.** The Houthis hold Sana'a, Sa'dah, Amran and the north-west, the government Marib,
  Shabwah, Hadhramaut and Al Mahrah, and the Southern Transitional Council Aden and the south; the fronts run through Hajjah,
  Al Hudaydah (the government's southern districts, 7% of the people, like Hajjah's Harad and Midi), Al Bayda, Al Jawf, Marib,
  Ta'izz, Ad Dali' and Lahij. Saudi Arabia fights for the government and holds no
  land. The truce of 2 April and the council that takes Hadi's place are for play.
- **Colonies earn what Maddison says, and an empire's own figures are its own soil's.** Before 1946 India, Malaya,
  Egypt, Algeria, Morocco, Ceylon, the Philippines and the African colonies started up to three times richer than they
  were, from today's income: now their GDP a head is the Maddison Project's at one rate a date, the rate Korea, Taiwan,
  Indonesia and Vietnam's figures already gave (British India $29 a head in 1939, not $74). And a metropole's taxes,
  army in peacetime and debt – the date's figures, Britain's, not the Empire's – were laid on its colonies' output too:
  Britain began 1939 with $92 billion of debt and $7.3 billion for its army, against some $37 billion and $3.6 billion
  in history. Now a colony pays a poor country's taxes and welfare and the era's army share, never more than the
  metropole's own, owes none of its debt, and takes its own taxes with it when it leaves; whether a metropole counts as
  rich is its own soil's. One rule at the start and every turn after. Britain's revenue for 1914 is its own budget's,
  £198 million (Hansard), and France's, Belgium's, the Netherlands' and Portugal's are their own budgets' on every date
  they held colonies, from the IMF's Public Finances in Modern History: Salazar's Portugal takes a tenth of its output
  in the 1950s, not a fifth. Macau, with a budget of its own and Lisbon taking nothing of it, stays out of the rule and
  earns the World Bank's income a head ($10,700 in 1991), so Portugal of 1979–1999 keeps its own revenue. Britain's
  debt of 1950 is over twice its output again, some $80 billion, and 1933's nearly twice. An empire's classes feel its
  own soil's taxes and welfare: Britain's voters pay Britain's taxes, not a blend with India's. A metropole whose own
  soil is overrun – Belgium or the Netherlands in 1940 – gets it back at its own rates, and a tax raised in exile is not
  multiplied on its home soil when it is freed.

- **A rich country's people weigh its welfare against a rich country's norm.** The classes compared every player's
  social spending with a poor country's norm, so a rich country's welfare read at the top of the scale from the first
  turn – America's and Germany's of 1933 among them – and its people were the happier for it. Now its own soil's norm
  is the measure: Britain's mood of 1933 is where it was before the colonies were taken out of its taxes. A disloyal
  economy minister of the doves had the same poor ceiling for the people's line, so in a rich country he never found
  room to move money into it; now his ceiling is his own country's norm as well.

- **The leader a minister or a general serves may die in office.** By age and illness, with the same dice as the
  player's own: a quarter of the age's risk before history's date of death, three times it after – about 0.4% a year
  for Brezhnev in 1980.
  - The game master names the successor. If it names nobody, or names the dead man or the player, the data decides
    by the regime:
    - an open regime takes the constitutional deputy of the post the data knows for the date (Harris after Biden in
      2022, not Trump, who came by an election);
    - a closed one takes the man who ruled right after him in history, if he took the post within five years of the
      date (Andropov after Brezhnev dead in 1980, but nobody after Brezhnev dead in 1974).
    - A crown passes to its heir apparent once he is 18 (Charles after Franz Joseph in 1914), never to a man the data
      has dying that year (Franz Ferdinand, shot on the morning of the 1914 start). An emir and a grand duchess wear a
      crown too (not ISIL's emir), and so do Russian and Ukrainian titles.
    - Otherwise the post stays unnamed until an answer names a leader.
  - The player keeps the post. The new leader weighs them afresh: their influence with the old one counts for half,
    the rest is what a new appointee would have.
  - The dead man goes on the record of the dead and comes back to no post or leader line. A long record now drops the
    living first, so the dead stay dead.
  - The successors and deputies come from `npm run portraits -- --figures` (src/engine/heirs.data.ts).

- **A government goes into exile only with a war and a refuge, and its exile ends.** It needs allies at war with those
  who hold its land and a state to take it in that stands free – an ally not itself overrun, or a friendly state at war
  with no one; a land annexed without a war sends no one abroad. Its exile ends when no ally fights the occupier any
  more, or after two years without a refuge, and it comes home once its capital is free. Its debt stays frozen, and the
  country's card says its payments are suspended instead of a share of a strip's GDP. A neutral is seldom the one
  marched on: a quarrel or an aim turns into a war on it a fifth as often – a 1939 run had Germany overrun Switzerland
  in 1958 over an incident.
- **A market course frees prices as deep as who starts it.** A government new after the old regime fell frees 85% of
  what its plan held at once – shock therapy, Russia in 1992 and Poland in 1990 – while a party that stays in power
  frees them by degrees on two tracks, toward the two fifths it keeps: China's plan, nine tenths in 1979, holds half by
  1991. It follows the party's administrative rise of prices: a planned economy's party takes the market road only
  under a new leader or once its rise failed.

- **A map's cities are placed on their provinces for half the work.** Each province's centre and
  breadth sit in flat rows, each country's apart, and a city's distance to them is worked out in the loop rather than
  by a function call per province; a namesake is found by one pass instead of a sort, and only the names some city
  bears are kept to look namesakes up. Every city goes to the same province with the same names on all eight map files
  of the twelve dates, as a test checks against the code before. In Node, placing the cities of a map once warm became 2–2.6 times
  faster (two benches: 18–27 ms before and 10–15 ms after; 65–100 ms and 26–41 ms on a loaded machine).
- **A one-party leader holds its bloc at a limited regime while it can (the Brezhnev doctrine).** A member of a
  military bloc led by a one-party state no longer liberalises past a limited regime while the leader's weakness – its
  home occupied, a war, disorder, a failing economy – is under one half: the AI does not start the programme, and one
  under way ends as deterred. When the leader weakens the ceiling lifts, so 1989 can happen; a bloc led by a democracy
  has none. In a 1957 game East Germany had become a democracy by 1965–71 on the liberalise programme alone
  (`policies.ts` `blocCeiling`, `weakness.ts`).
- **Wars are fought as far as they can be paid for, and a government left with a tenth of its people gives up.** A
  government the engine plays calls up its reserves by its posture at the front: twice the enemy's army where it attacks,
  as many as the enemy could field within reach where it holds (its whole army up to 2,000 km between the capitals,
  none from 6,000) – a line that stands no longer drives both sides to call up all they have (two sides of a 1979
  coup had grown their armies to 30–50% of GDP on a front where nobody attacked). It calls up nobody more while it prints
  at the peak or its prices rise past 100% a year, unless the war is for its existence: the enemy holds a third of its
  people or its capital. A coup tried splits the army into civil war 1–4% of the time, not 4–16% (Powell & Thyne: a
  handful of some 470 attempts in 1950–2010). A government holding a tenth of its people or less for three months in a
  war between states asks for peace on the winners' terms when it is alone, keeping what it holds; with allies or a host
  it goes into exile on its strip, its army fighting on at its patron's expense (Belgium on the Yser) – or on its own gold
  and the player's aid, deserting as far as it goes unpaid – until it holds a fifth of its people again. From its strip
  it may still take its enemies' land, as the Free French took the Fezzan in 1943. Alone, a
  government that has lost its capital and half its people asks for peace too.
- **The date page's map no longer holds the page for most of a second before it shows.** Its drawing, the borders
  between countries and their names are worked out ahead in small slices once the list and the card are painted,
  so a tap is answered in between; the map then appears whole, as before. A country's name is placed from sums kept
  for every border of the map instead of joining the country's outline anew, which also makes it quicker to move
  names on a turn that changes borders, and who borders whom is read from the map's index instead of worked out twice.
  On a phone (CPU slowed 4x, against the branch point, medians of 12 loads a side): blocking time 2.92 → 2.24 s, the
  map 4.18 → 3.92 s; on Fast 4G the map 4.79 → 4.66 s and the card 3.52 → 3.45 s; layout shift 0 before and after;
  the drawing of all 12 dates in both themes the same, the names within 1e-11 px. Names on a turn (Node, the map of
  1938): the first 24.9 → 9.7 ms, a turn that moves borders 3.9 → 2.9 ms.
- **Money a plan pays enterprises builds no overhang, taxes lag prices, planned economies raise prices before they free them, and reserves come before a default.** A
  planned economy's deficit printed into its held prices used to become people's money with nothing to buy, all of it,
  so a long war or a low take of taxes left an overhang that one freeing of prices turned into a jump of many times.
  A plan keeps two circuits of money: what the budget pays people – pensions, allowances, the pay of soldiers and
  officials – builds the overhang; what it pays enterprises stays in their bank accounts. The soft credit to
  loss-making enterprises becomes money to spend only in the share of the plan dropped, and dies down in about a year
  whatever output does. Taxes are paid some two months after they are assessed, so prices that rose over those months
  eat their value – a one-off jump costs two months, not a year – and a run-down administration collects less, as
  Russia's did in 1992–94, and so does a state falling apart. A plan collected its taxes by itself, through its
  enterprises and its bank: the share of it dropped falls out of the taxes until a tax service is built, half of it in
  some three years, as revenue in the former Soviet states fell by a tenth of GDP and more. The taxes lost open a
  deficit and do not shrink the offices a government keeps, and a date's revenue is taken as what was collected that
  year, so no deficit opens on the first turn. A jump people remember fades within weeks once the budget prints nothing and its deficit is closed, as Poland's did in
  1990. A planned economy with acute queues under its old leader, whatever its regime, raises the prices it sets by a fifth to three fifths
  instead of freeing them – strikes follow, and strong unrest can make it withdraw the rise – and takes the market road
  only under a new leader or when the queues are still acute a year after a rise. A government whose debt passes three
  years of its output pays it from its reserves down to some three months of imports before it defaults.
- **The site names its author and its publisher.** The footer of every page credits Artem Okhten, linked to
  his site, and Okhten Group LLC, linked to the company's, as the Store listing does; the front page's
  structured data names the same Person and Organization as those two sites.
- **A date page loads only its own language.** The leaders' names, the glossary and the three opening
  orders of each date now come in one file per language, fetched with that language's interface strings,
  and the footer no longer carries the About page's prose: about 47 KiB less script on /ru/new/1939.
- **A date page draws first and builds its world after.** The country's briefing is its own card, and the
  world, the economy panel and the map's drawing load once the page's first picture is up, so the page's
  startup scripts on /ru/new/1939 fell from 965 to 506 KiB gzip. The page names its language's strings and
  content (115 KiB gzip in Russian) as preloads in its head, so they come with the startup scripts, not once
  React asks for them. On a phone (CPU 4x, Fast 4G) the card and the map appear about 0.7 s sooner (medians
  of six runs: card 5.3 → 4.6 s, map 7.4 → 6.7 s), and Lighthouse's simulated LCP fell by about 2 s
  (8.8 → 6.9 s and 12.9 → 10.7 s in two rounds of three runs), without layout shift.
- **A date page's later scripts carry no second copy of what it has.** The start's and the game's code, warmed
  once the map has drawn, reuse the engine the world builder brings, and a date's starts share the date page's
  scripts, so /ru/new/1939 fetches 1472 KiB of script in all instead of 1540 (1519 before the world went lazy),
  with its startup scripts unchanged at 506 KiB gzip.
- **A page fetches only the dates it shows.** Each of the twelve dates is now a script of its own, its treaties
  with it, fetched when its page opens, its game loads or its story is read; every page carried all twelve
  before. The front page's cards, the start pills, a save's day and the questions read a small card of each
  date instead (its day, its line, its first six countries), and the played games keep their countries' names
  and colours themselves. On a production build the scripts a page's HTML asks for
  (gzip) fell from 559 to 333 KiB on the front page, from 587 to 360 KiB on a date's page and from 1390 to
  1210 KiB in a game; the dates list and the questions stay at 310 KiB. The front page with saves and played
  games in view shifts as much as before (0.011). The front page no longer fetches the save checks and the
  exports once the browser is idle, only when a game's menu, "Load from file" or a played game is pointed at or
  focused: in its first ten seconds the app's front page fetches 25 scripts, 1314 KiB unpacked, instead of 39
  and 2614 KiB, and the demo's 19 and 1117 KiB instead of 25 and 1414 KiB (Next 16.4.6).

- **Money with nothing to buy, the jump when prices are freed, and the flight from money.** A planned economy that
  printed its deficit into held prices used to lose that money: only the share of its prices left open rose, and a
  freeing of prices added a fixed 600 points to the year's inflation, which then ran for months – the Soviet reform drove
  prices from 90% to some 450% a year and broke the Union by itself. Now the money the held prices leave with nothing to
  buy builds an overhang, a share of GDP, that growing output and rising prices take up. While it stands, it costs
  something real: a new crisis, money with nothing to buy (queues, empty shelves, a black market asking over the state's
  prices), which raises unrest and lowers support, and a small loss of output to queues and barter. A freeing of prices –
  the player's law, a union's reform, a government's market course, now for every government – lets out the overhang under
  the part of the plan it frees in one jump of the level of prices, and burns savings: a bounded push of unrest. An
  economy out of a plan has no market to borrow in at home at once: it prints the share of its deficit the plan held, the
  share halving in about two and a half years as a market deep enough grows – Russia's central bank printed most of its
  deficit until 1995. Past 30% a year people flee money they expect to lose, so prices follow
  their causes faster – up while the presses run, and down as fast once they stop and prices are free – while calmer
  prices move as before. So a reform with the presses stopped can still save a failing state, and one that keeps printing
  pays for it. The Soviet Union of 1991 starts with the overhang the IMF, World Bank, OECD and EBRD study measured (some
  20–25% of GDP); no other date has an estimate, so none other starts with one. The economy panel shows the queues' loss,
  the game master hears of the jump, and every economy now keeps a level of prices.

- **A soft budget after a plan.** An economy that leaves a plan keeps its loss-making enterprises: while output falls
  its central bank lends them outside the budget and prints it – Russia's directed credits of 1992 – as far as the plan
  left the budget soft. A government that holds credit tight stops it, and the soft budget fades while it holds. The game
  master hears of the credit and of the order that stops it.
- **A union's money outlives it.** When a union breaks up, its heirs keep its money in common – the rouble zone of
  1992–93 – with the successor's central bank issuing it: every member's printing raises every member's prices. The new
  states have no market to borrow in, so they print their deficits from the first day. When the core frees its prices,
  goods flow out of a member that still holds its own; most follow within weeks, some defend their market with coupons
  and leave. A member leaves with money of its own by a roll on its nation's will or by an order, and the core's leaving
  ends the zone. Only a union's break-up founds one. Each member feels only its share of the inflation its own printing
  makes, so the smaller ones print more than they would alone – the free rider of 1992 – unless they hold credit tight.
- **The transformational recession.** Leaving a plan, or a union's common market, breaks supply links before new ones
  form: output falls for two or three years – most in the year after the break, deepest for a small republic that leaned
  on its union's market – and mends with time, faster with every trade deal, a former partner's most. A union's end
  breaks only a part of its market: the rest breaks when its money divides the heirs – a member leaving the currency
  zone, or the zone's end –, so the heirs fall later than the core, and the core falls again. A plan dropped by parts,
  as China and Vietnam did, has a shallower bottom than a shock. The economy panel names the loss.
- **Printing has a ceiling, and a debt has a currency.** A state that prints buys no more than the peak of the
  inflation tax, some 22% of GDP: the deficit past it goes unpaid, cut from the army and the offices, and an army without
  pay melts. A rate is no longer held above what drives it – Serbia no longer stays at hundreds of thousands per cent for
  years after its war. What a state owes abroad is kept apart from what it owes at home: rising prices erode only the
  part at home, loans and a seller's credit are owed abroad, and the dates of 1979 and 1991 start with each country's
  foreign debt.
- **Armies come home.** Every country has its army in peacetime: its share of GDP on the date, the era's usual share for
  one at war on the date, and for a union's heirs the union's, no more than the era's. After a war or a union's end a
  government abroad brings its army back to it in a year or two, the called-up going home first; an army raised in
  peacetime stays, and the player's army is the player's. The Netherlands no longer keeps 335,000 men on a seventh of
  its output after 1950, and Russia's army falls from a fifth of its output in 1992 to some 4% by the end of 1993.
- **A market course frees more, and a freeing's jump is remembered.** A government's market course frees 85% of what
  its plan held, as Gaidar's freeing left a tenth to a sixth of prices held. People who saw prices let go – by a market
  course, the player's law, or a zone's member following its core – expect them to keep rising for a while: Russia's
  prices rise some 2,300–3,700% in 1992, against 2,509% in history. A union's reform revises prices the state still sets
  and starts no such spiral.
- **The market's road out of a plan.** Empty shelves call for the market as well as slow growth and inflation. A
  republic that wakes into acute queues at its union's end starts on the market road at once, and while queues are acute
  a government's unpopularity does not wear its course down.
- **Japan's and West Germany's debt in 1950 follow the IMF's figures:** 14% and 18% of their GDP (Public Finances in
  Modern History), not a guessed 20%.
- **An expedition over the sea builds up from nothing; bases abroad and airfields within reach fight at once.** An army
  sent over the sea landed 15% of what it could bring there at once. It now builds up from nothing at what its ships and
  transports carry that far a month: a country that began the war sails from its first day, one that joined for an ally
  once its army stands concentrated, as over land. A country's fighters and attack planes
  fight at once where the front lies within the era's fighter-bomber radius of its own land (362 km in 1950, the F-80's
  in Korea), its bombers within their range; farther, they come as its soldiers do. A garrison kept as a base goes to its
  country's own wars close by with no call-up to wait for, its soldiers as its share of the fleet carries them, its
  aircraft flying from where they stand to the front within their reach. In 1950 Eighth Army's four divisions and the
  Far East Air Forces in Japan are such a base: the first Americans reach Korea in days, the divisions from America in
  some five weeks, and the F-80s from Kyushu cover only the south until the front comes to them.
- **An overseas front gets the share of the army its ships can carry; only what has arrived fights.** What has not come
  yet waits for its ships instead of flowing to the side's other fronts.
- **A base's aircraft fly from where they stand.** Aircraft based abroad fly over a front within their reach of their
  airfields, and move up to their side's fields nearer it as they come there: FEAF's F-51s from Taegu from July 1950 and
  from Kimpo once it was retaken in September. A base's soldiers bring no aircraft of their own: the F-80s stayed on
  Kyushu's fields in July 1950.
- **A garrison keeps the weapons a source counts.** Eighth Army's divisions in Japan in 1950 had a company of M24 light
  tanks each and two firing batteries in each artillery battalion: some 56 light tanks and 198 howitzers (Appleman), not
  their soldiers' share of the US Army's tanks and guns.

### Fixed

- **Only your own surrender ends your war.** Any order with the word in it did, and the enemy kept all it held: "Demand
  Germany's surrender", "We will never surrender", "Accept the terms of the IMF loan". An order now gives in only where
  your own government surrenders or accepts the enemy's terms, in all three languages.
- **A budget past a trillion no longer falls to a thousandth.** The game master was told a revenue of $3,000 bn as
  "$3 tn" and is read in billions: an answer of 3 left a player with taxes of $3 bn (GitHub issue 3). Every sum it reads
  is now in billions, small ones too ("$0.04 bn", not "$40 M"), and a line that comes back a thousand times too small or
  too large is put right (`budgetInBillions`).
- **The site's header scrolls away with the page** instead of staying over it; a game keeps its own.
- **The desktop app runs on Electron 44.12.2** (was 44.5.1), which closes a high-severity advisory on compromised
  intermediate certificates (GHSA-jr5w-w6x2-84p9, fixed in 44.9.1) and the other 44.x advisories published since.
- **A loaded game keeps its newspapers.** The save's shape had no place for a turn's paper, so loading a game deleted the
  articles, the foreign press, the market's line and the secret report of every turn. The same gap took the regime a start
  sanction answers (the American embargoes on Cuba, North Korea, Iran, Myanmar and Sudan then faded with no cause), the
  stores and flown-in supply of a cut-off army, the enemies a plan of history's was made amid (Germany's of May 1940), the
  author of a ministry's report and the silence of a minister with nothing to say. The type check now names any field of a
  game that its save would lose (`EveryKeySaved`, `src/engine/schema.ts`). Saves the beta already stripped get back the
  sanctions' regimes and the plans' enemies (migration 62); their lost papers cannot be restored.
- **Land handed over at a war's end is no longer left behind a front.** The Red Army holding Manchuria for the Republic
  of China after Manchukuo's capitulation kept each province marked as taken in a war still fought; the mark now goes
  with the war, as it did for land passing to the claimant itself.
- **A capitulation returns a claimant's land before a government is set up.** When Manchukuo capitulated to the Soviet
  Union, whose dice set up a government there, the Republic of China's claim emptied that government in the same turn and
  Manchuria passed to the Republic at once, without the Red Army's hand-over. The claim now takes the land first: the
  power holding it hands it over in its time, and a government is set up only in what is left.
- **A national movement fights one war of secession at a time.** When an earlier war froze and left a statelet under the
  movement's own name, its next rising fought under another (Sri Lanka's rebels) and was not tied to the movement, which
  rose again beside it: Tamil Eelam fought two wars at once three times in twenty years from 1991. The civil war now
  records its movement, which is tied to it and cannot rise again until it ends.

- **The 2014 date no longer asks for a portrait that does not exist.** Bashar al-Assad in its who-is-who has no picture:
  the page asked for one, got a 404 and drew a shadow; it now draws the shadow at once.
- **A second game in the same app no longer inherits the first one's population fits.** The age pyramid's fit was
  kept by its shares to a tenth but fitted to whichever game asked for that tenth first, so a game played after
  another in one process – the desktop app's or the server's second game, the world-stats run – played out otherwise
  than the same game alone. Each tenth is now fitted to its own shares, the same in every process.
- **An armistice's occupation ends with its war.** A member that leaves a coalition's war by a separate peace – Greece in
  1941, the Ottomans in 1916, a Korea in 1951 – kept the land held across that armistice for ever once the war it left was
  over. The war now keeps the armistice on its record: who made it, with whom, when, and the provinces held across it then.
  That land is held lawfully while the war goes on, and the war's end settles it as it settles the land between its sides:
  what the terms gave the holder stays, the rest goes back to its owner. A new war between the two ends the armistice, and
  the land is fought over again. The game master reads each armistice in the war's line.
- **A three- or six-month turn in a large war no longer breaks off.** Working out such a turn kept the local
  server busy for a minute and more at a time, so it could not tell the page it was still at work, and the page
  gave up with «the connection to the game master broke off mid-answer». The turn's engine work now runs beside the
  server on up to two worker threads, every stream says it is alive as it opens and every 15 seconds after, and the
  page no longer counts as silence the time it was busy itself.

- **A long turn in a large war is worked out two to five times faster than earlier in this version's work.** How far each country's forces, ships and
  aircraft reach the fronts is now read once where it was read again and again, to the same figures: the game after a
  turn is the same to the byte. A three-month turn of a 1914 game in 1915, in processor time: the army stage 95 → 27
  seconds, the other decision stages 38 → 8, the decisions 68 → 17, the story 70 → 16, the next turn's preparation
  56 → 29; eight month turns from 28 June 1914 in 2–3 minutes instead of 6.

- **The player's country calls up its reserves at war.** At war with an enemy at its door or on its soil, the player's government calls up its trained reserves as every other government does, unless the game master's answer sets its army itself (orders to hold the call-up back write no change). Played on the offline game master, France in 1914 had stayed at 888,000 a month into the war and fell by the spring of 1915. A total war's draft and an ally's share stay the player's orders, and the offline game master no longer writes a fixed 2.5% growth and 5,000 men a turn.

- **The turn's paper no longer jumps while it is written.** As the game master wrote the turn, the front page's
  story could be swapped for another, the list of what is in the issue pushed the story down with each new page, and
  at the end the list was rebuilt shorter and the story jumped back up. Now the list keeps room for all the pages
  from the start, so the story stays where it is and the paper's name stays whole at the top. Until the game
  master's front page is ready, a proof of the story stands in its place, marked as a proof, and the finished page
  is printed over it.
- **Short texts in another language no longer reach you.** A small model on your computer wrote a Russian game's
  government as "Presidential republic" and the cause of the dead as "war casualties". A short text you read beside
  the story – a government's form, a cause, a truce's terms, a summit's agenda, a party's ideology, a note – that comes
  in another language is now left out: what stood before stands, or nothing is said, and no request is spent on it.
  A government whose kind the game reads from its words – a new country's, yours after a coup – is named by that
  kind in your language instead («Военная хунта»), so the coup still brings a junta.
  A turn with a word that mixes Latin and Cyrillic letters («Купяansk») now offers the same rewrite as one in another
  language.
- **The note on a model on your computer asks for enough.** It told LM Studio users to load a model with 32K tokens of
  context, though a turn's longest request runs to about 27K tokens before its answer; it now asks for 40K, and says
  that a context that long takes memory – about 6 GB free for a 4B model such as qwen3.5:4b, as measured.
- **A war's losses survive a misspelt name.** A long war or bloc key one or two letters off (a local model wrote "ruusso-ukrainian-war") now finds its war when only one is that near; when none or two are, the lines are dropped and the next turn's game master hears why.
- **Britain and France declare war on 3 September 1939 on turns of a day too.** A guarantor called to its word takes
  about a day for each stage of its plan; on a turn shorter than that, a stage the dice passed was dated to the turn's
  end, so on turns of a day both declared on 2 September, a day after the invasion. A stage whose pace falls past the
  turn now waits for its own day (`Plan.paced`), the same on turns of a day, a week or six hours. In the historical mode
  a stage held to history's day that falls past the turn waits for that day too: Britain no longer enters on the 2nd.
- **The Red Army invades eastern Poland in strength.** The Soviet staff's plan of 17 September to 6 October 1939 puts
  its weight on Poland, some 600,000–800,000 men; before, it sent only what Poland's few troops on that front asked, and
  a Polish army that had lost its country could run to Smolensk and Bryansk.
- **A war's last losses keep the turn's length through a save.** The weeks of the turn they were lost in, which the
  next call-up reads a rout's pace by, were dropped when the game was saved and loaded.

- **Names and biographies cleaned of what a player should not see.** The people index had names in the wrong script or
  spelling: Latin letters among Cyrillic ones (a lookalike a, c, o, x, or a stress mark) in 7 names and 13 aliases, three
  Ukrainian names left in Latin letters, three with a Russian ending, and eleven wrong Ukrainian forms (Ана Ревенко, Борис
  Григорович Федоров, Білл Мойєрс, Жан Жільбер-Жюль, Магдалена Жечковська, Мітхат Санджар, Маріуш Камінський, Тадеуш
  Косцінський, Мухаммад бін Наїф Аль Сауд, Карін Ельхарар, Алі Акбар Мехрабіан); they are corrected in
  `scripts/portraits/people.json`, from which the index is built; eight more forms found while translating (Олів'є Фор,
  Хон Сун Йон, Маркус Меккель, Максим Берньє, Тадеуш Олеховський, Танасак Патімапракорн, Масадзюро Сіокава, Томмазо
  Падоа-Скіоппа) are fixed the same way. The cleaning of the Wikipedia leads (`scripts/bios/text.mjs`)
  now also takes out a stray `</noinclude>` or `</link>`, the `}}` of a template and the infobox parameters (`|Наступник=`)
  that stood in 4 Russian and 29 Ukrainian leads; the three Ukrainian ones that were only such parameters are gone (the game
  master writes those biographies). `build.mjs --retidy` applies the cleaning again to the built files without any request.
  `tests/portrait-bios.test.ts` now guards both: one script in a name, no markup in a lead.
- **A figure Wikipedia had wrong, put right at its source; one form of a name.** Conrado Ríos Gallardo's English lead gave
  14 May 1986 and 21 August 1983; the Spanish article has 14 May 1896 and 21 July 1983. `scripts/bios/corrections.json` now
  holds such corrections with the page they were read on, `build.mjs` (also `--retidy`) applies them, and the Ukrainian
  translation follows. A hand translation edited after it was first merged never reached the served Ukrainian file (Мітхат
  Санджар and Тадеуш Косцінський still read the old forms); the file now equals `scripts/bios/translated.uk.json`. The
  index and the lead say the same: Тьєрі Буркхард, Джордж Борг Олів'є, Семіх Санджар (none has a Ukrainian article).
  Found while translating the fourth batch: Антуан Дюкен (the index had the English sound), Жозе Десмаре (not «Joseph»), Йонгют
  Вічайдіт (no apostrophe), and eight names written with a typographic apostrophe instead of the plain one.
  Found in the fifth batch: every name in the index now has the plain apostrophe (27 people were left with
  ’), Жень Чженфей (the index had «Рен Дженгфей»), Венсан Боллоре (not «Вінсент»), Хуан Марч (a Latin «March» stood inside the
  name), Клим Жуков and Роберто Марінью; `tests/portrait-bios.test.ts` guards the apostrophe and the Latin word.
  `tests/portrait-bios.test.ts` guards the corrections, the served file and the name form of every translated lead.

- **A lead is the person's, and whole.** Wikidata flags the English page of four people (Safi al-Din Abu Shnaaf, Abd Rab el-Nabi,
  Jalal Abdoh, Selçuk Bayraktaroğlu) as an intentional redirect to the page of a post (a chief of staff, a permanent
  representative), so their English leads told what the post is, not who the man is: `scripts/bios/exclusions.json` leaves them out,
  each with the page it was read on, and the game master fills those cards; `build.mjs` lists every such redirect it meets (the
  Russian and Ukrainian files have none). A lead no longer stops at "J.P." (J. P. Morgan Jr.), "U.S." (19 English leads, among them
  Nixon, Rumsfeld, Haig, Bush), "[O.S.", or after a year's "р." or "гг." with a lowercase word following, nor inside a bracket
  that closes later; a line Wikipedia broke inside a sentence is joined, a template's stray "=" is not text, a first sentence too
  long is cut at a clause with an ellipsis, and a lead the extract itself leaves hanging on a comma or a colon goes back to its last
  whole sentence (`scripts/bios/text.mjs`). `build.mjs --recut` cuts the leads again from the cached answers with no request
  (`--dry` lists what would change): 180 leads (ru 67, uk 58, en 55), among them 14 Russian, 4 Ukrainian and 1 English lead that had
  none; 19 people now have the Ukrainian article's own lead, which wins over the hand translation. A Ukrainian lead that was only a
  name and dates (William Howard Taft) is left out. The Ukrainian Фрідріх Еберт-молодший follows the whole Russian lead.
  25 leads still have no full stop: they end where the Wikipedia lead itself does (a list of offices). `tests/portrait-bios.test.ts`
  guards the cut, a lead that ends on a comma or an initialism, and the exclusions.

- **Ukrainian names in the people index read in one order.** 112 people carried a Ukrainian name in the wrong shape: Wikipedia's
  title form with the surname first and a comma («Дунаєв, Андрей Федорович», «Де Стефані, Альберто») and Russian spelling
  (Алексей, Ніколаевич), the surname before the first name against the Russian, English and Ukrainian-article forms («Раск Дін»,
  «Залкіліяні Давіт»), or the wrong letters (Ерік фон Фалькенгайн, Фолькер Руге, Гастон Дефер; a Syrian general named after
  another man). They now read «Андрій Федорович Дунаєв», «Дін Раск», «Давіт Залкаліані», «Еріх фон Фалькенгайн», «Фолькер Рюе»,
  «Гастон Деффер»; the Russian names of Rühe and Defferre are mended too, and the two translated leads follow. Reading the leads of the second tail batch turned up 22
  more: single letters («Кадзуо Уеда», «Рьосей Акадзава», «Ішик Кошанер»), Russian forms of Bulgarian and Russian names
  («Іван Христов Башев», «Михайло Олексійович Беляєв») and a Roy Mason whose Russian name was mended too; the Ukrainian
  names of 112 people and the Russian names of 3 are put right in all.
- **A lead's brackets and quotation marks are paired.** 137 leads (ru 53, uk 71, en 13) had a bracket or a quotation mark left
  unpaired where Wikipedia's text dropped a foreign name or a template (124 with a bracket, 6 with a straight quote, 5 with a
  guillemet, 2 with a stray brace, 1 with a link): "(араб. X); 1892 – 1970) –" closed too early, "Паркинсон англ. Cecil; 1931 –"
  never opened, "(рум. X; 1854 – 1925, Бузэу – румынский" never closed (Alex Salmond, Hitler, Sukarno, Pius XII, Bruning and
  others). `scripts/bios/text.mjs` mends each where the text itself shows the place, a sentence no longer stops inside a «quotation»
  or a [link] (Krenz, Prunskienė), a link Wikipedia broke over two lines reads as its label, and three leads whose
  quotation marks no rule could place (Błaszczak, Shaw, Ibárruri) are put right in `scripts/bios/corrections.json` with the page. The four answers
  the cache lacked (the last people added to the index) were fetched: 3 Russian, 2 Ukrainian and 2 English leads more. The test
  `tests/portrait-bios.test.ts` guards that every served lead has its brackets, guillemets and straight quotes paired.

- **No alliance against a power a country fights beside.** Hungary, at war on Yugoslavia beside Germany, sealed an
  alliance with Britain against Germany in May 1941, and Britain, allied to Yugoslavia's enemy, could no longer host
  Yugoslavia's government, which went to Canada. A country now opens no bloc against a government it fights beside,
  and a bloc it planned before such a war is given up.
- **Ships carry an army as far as they did in 1974 and 1982, and an expedition sails before it lands.** What a
  landing ship carries a month fell off with distance by a guessed rule that read Britain's lift to the Falklands 3.35
  times too high and the United States' to Korea in 1950 seven times. It is now fitted on Turkey's landing on Cyprus
  and Britain's on the Falklands, and an army sent overseas lands only after it has embarked and sailed at a troop
  convoy's 690 km a day. Korea 1950, not fitted on: none from home by 30 July, as none had come; some 4,000 by 4 August
  where 13,100 had come, and some 63,000 by 15 September where some 21,600 had.
- **An ally's ships carry a member's army.** Germany reached the Libyan front of 1940 only in its own ships, a
  floor of 3% of its army, as no German fleet sailed there; the Afrika Korps went by rail to Naples and in Italian ships
  to Tripoli from February 1941. Now a member's army marches to an ally's ports and sails in the ships that ally does
  not need for its own army still crossing, as many as that lift keeps supplied, and arrives at the share the enemy's
  fleet leaves open. Germany can bring 5% of its army to the Libyan coast, 3.5–4% inland and to Egypt; what sails arrives
  at 92–96% at the Libyan ports, where at least 91% of the Axis supplies arrived from February to May 1941.
- **A garrison abroad is a land border.** A power whose troops stand in a partner's land next to an enemy can strike that
  enemy over land, as Britain struck Italy's Libya from Egypt in June 1940. The 1939 game starts with Britain's troops in
  Egypt: the Armoured Division and the Cairo Brigade at Matruh, the 18th Brigade at Cairo and the troops at Alexandria and
  the Canal, some 14,700 men by the establishments of the official history. Italy's attack on Egypt calls Britain in under
  the treaty of 1936 again, which the lower sea lift of December had stopped.
- **Russia and Austria-Hungary mobilise what their books held in 1914.** The game read Russia's reserves at 6.3 million, more than the 5.96 million active and reserve troops of 1913, and Austria-Hungary's at 2.0 million, where it gathered 3.35 million with its Ersatz reserve and Landsturm: the 1914 game now starts both from those counts.
- **A base lands at a port and marches to the front.** Eighth Army in Japan stood at once on every post of the Korean
  front, the 38th parallel too, and held the North at half the South. Now it lands at the port its side holds nearest
  to it, Pusan, and goes on by rail at the pace an army sent from afar already moves. It fills the posts nearest the
  port first, each from the day its soldiers get there. The North holds nine tenths of the South by late July, as it
  did by early August 1950.
- **A government that joins a war counts from its day, in the turn it joins too.** Until the chronicle recorded an
  entry at the turn's end, the turn's fronts read the joiner as in the war from its start. So the United States and
  Britain, joining Korea on 27 June and 1 July 1950, sent their home armies over the sea from 25 June, with no time
  to concentrate. A war now keeps the day each member entered it, by its plan's day.
- **Eighth Army crosses to Korea at the pace of the ships in Japan.** A base abroad crossed with all its country's
  ships wherever they sailed, and the four divisions in Japan stood in Korea within days of America's entry. It now
  crosses in the ships at hand in its theatre where a source counts them: the Shipping Control Administration's 39
  Japanese-manned LSTs and the Amphibious Group's four ships. A third of it is over by 6 July 1950 and three
  quarters by 18 July, as the 24th Division crossed by the 6th and the 25th and the 1st Cavalry by the 18th.
- **France calls up the army of 1914.** A country's trained reserves followed only its people, at the share of each
  class Germany's selective intake trained (285,000 of 540,000 in 1910), so France, which enrolled 290,000 of its
  316,000, mobilised 2.2 million men in August 1914 instead of its 3.78 million. Each class now counts at the share its
  conscription system trained where a source measures it – France's universal service from 1872 until its suspension
  in 1997 – and Germany's elsewhere; a historical 1914 game brings France and Germany to some 3.7 million each in
  August. France of 1939 mobilises its 3.55 million soldiers: of the five million it put in uniform, 950,000 went back
  to work in industry and on the land, which the game does not do, so the scenario counts the soldiers.
- **A few prisoners no longer stop an army's replacements.** A call-up waits while its army is in rout, and any turn
  with more taken than killed counted as one: France in 1914 lost a few thousand prisoners of two million men and
  received no replacements for most of the autumn. A rout is now a pace of prisoners, 2.5% of the army a week or
  more, between France's 1914 (at most 1.3%) and the routs of Poland in 1939 and France in 1940 (15% and 5.5%), and a
  day's, a week's and a month's turn read it alike.
- **A new game's first turn tells colonies from home.** Before the save kept its colonies, the first turn counted them
  as home soil: France's trained reserves of 1914 included Algeria's people on that turn alone.
- **An empire lives in its metropole, not in its most populous colony.** A country's home for distances – how near
  others stand, whom it fears, how much it trades – was set around its most populous province, and for the Netherlands
  of 1939 that lay in Java, for France in Indochina: Germany stood far from both, and the Netherlands met May 1940
  neither fearing it nor mobilised against it. A colony's land no longer counts as home while the metropole has any.
  The Netherlands now keep the army they mobilised on 28 August 1939 ready through the winter, as Belgium and
  Switzerland keep theirs.
- **The Netherlands of 1939 field the army they mobilised.** All their forces were mobilised on 28 August 1939: about
  280,000 men at home and some 35,000 regulars of the KNIL in the Indies, not the era's share of the Indies' people
  (616,000). A historical 1939 game now brings the
  armies of May 1940 to their size in history, checked month by month: Germany past the 3.3 million it had in the
  West, France near its 3.55 million soldiers, Britain near its 1.65 million, Belgium some 600,000, the Netherlands
  some 315,000 with the Indies and Switzerland 430,000.
- **A default a state began the game in no longer shields a debt left on an economy that lost its land.** Romania,
  in default from 1933 in the 1939 game, had all its land taken in 1941 in a world run and owed some twelve years of
  what was left for a year until its lenders' three years ran out. Such a default stays uncut only while the state keeps
  most of its land; with most of it taken, a debt past its line is written down as for anyone.
- **A plan's axis is spent the moment its objective falls.** Once the spearhead takes the province its axis aims at
  in a turn, the breakthroughs that turn runs on from it go where the odds take them, not along the axis until the next
  turn: once the panzer corridor of 1940 reaches the Somme's mouth (history's 20 May), the month's breaches spread into
  the open ground beside it, the Oise and the Marne, instead of waiting a month.
- **A planned landing carries the army a country has free.** A country landing in a war it opened sends what it has
  beyond holding its other fronts – each front keeps what holds the enemy facing it – instead of one front's share, so
  Japan's southern operation of December 1941 lands while its front in China holds. In the historical mode Japan puts
  ten of its 51 divisions into it, as its Southern Army had (Demobilization Bureau, 7 December 1941).
- **A cut-off pocket fights as its stores last.** Its fuel and ammunition go with its stores, down to what the air
  brings; its land feeds its men food only, a share of the need that falls as the era's armies use more fuel and shells.
- **A garrison cut off runs out of what its land cannot give.** A pocket's own land feeds its soldiers food only, about a
  sixth of what an army in the field uses (the German Army's 3.74 lb ration of 20–25 lb a man a day, TM-E 30-451), so
  its fuel and shells run down, in its attacks out of the pocket as in its defence: Italian East Africa, cut off since
  June 1940, no longer takes Kenya and the Sudan back and forth into 1945. Talks between history's governments no longer end a war history holds to its day (the Hull–Nomura talks of
  1941 failed); the player's mediation still can. A game from 1933 gets the Netherlands' entry into Japan's war and
  Japan's passage through Indochina, as one from 1939 does.
- **The Pacific of December 1941.** Japan's ships carry an army over the sea (its transports from Morton's count of the
  Philippine landings), and a landing may come on a mainland coast the land front does not reach – Malaya, Normandy,
  Inchon – not on islands only; limited aims no longer stop the landings of the war its planner chose. Germany and Italy
  declare war on the United States on their word to Japan, once Pearl Harbor has happened and while they can still keep
  it, not on a date; the Netherlands join Japan's war; Japan's army enters French Indochina by agreement under pressure
  (1940–41).
- **The 1939 run of 11 December.** No government joins a war against one it fights beside elsewhere: Romania no longer
  goes to war with Germany on its British alliance while fighting the Soviet Union beside it, and loses no land to Germany
  for it. A victim drops a peace it asked for once it holds out again, not only at the asking; and the aggressor's
  coalition counts no one at war with the aggressor itself (the Soviet Union in the war on Poland after 22 June 1941).
  France only defends in the Franco-Thai war and no longer conquers Thailand.
- **No aggrandizement.** A member of a coalition without a goal or claim of its own fights for its side's aims: at the peace
  it annexes nothing for itself, the land it holds passing to the ally whose goal or claim names it or back to its owner
  (the Atlantic Charter, 1941; the Paris treaties, 1947). A joiner no longer turns a war for a piece into one for all.
- **Two governments come to war leave any side they shared:** the Soviet Union, struck by Germany, leaves Germany's side of
  the war on Poland.
- **No separate peace under the Declaration by United Nations,** even from a broken enemy, while a fellow signatory fights
  it in a war of its own: Germany's peace comes with the Allies together or not at all.
- **Iran yields the passage** in August 1941 and stays Iran's, Allied garrisons on it by alliance.
- **A bloc is made with those who can help:** a partner must be able to strike the threat, over a border or with the means
  to reach it; a government in exile or off its land seals no bloc; and a claim a peace has settled is no reason to enter
  another war on the same country (the Soviet Union no longer joins Germany's war on Poland in 1941).
- **August Storm** comes three months after Germany's defeat, counted from Stalin's pledge at Tehran (December 1943).

- **The 1914–1964 dates start each state with its own debt, not a guess.** A state's debt on a date's start was its
  era's default or a seed figure with no source (France 0.9 of its GDP in 1914, Italy 0.8, the United States 0.03; every
  Latin American and Nordic state the era's 0.4–0.6). It is now Reinhart and Rogoff's central government debt to GDP at
  the year-end before (`scenarios/publicDebt.ts`, 7/18/19/20_data.xls, each figure with its workbook, sheet and year) for
  the 31–43 states the workbooks cover on each date: France 0.66 in 1914, Germany's Reich 0.09, Greece 1.12, Chile 2.08
  in 1933, Britain 1.46 in 1939, Japan 0.05 in 1964. Britain's IMF figures of 1933 and 1950 stand; the states the
  workbooks miss (China, the Soviet Union, Poland, Serbia, France in 1939, Japan and West Germany in 1950) keep their
  seeds. The workbooks give no domestic and external split for these years, so the foreign share stays original sin's.
- **A model on your computer plays a whole turn.** A thinking model on Ollama answers without thinking first – the game
  reads only the answer, and on a CPU the thinking was most of half an hour a stage. While the model writes it takes as
  long as it needs: a request stops only after two minutes without a word (or 18 minutes without the first), and a stage
  has no fixed cap, so an answer that comes late is no longer dropped. The game talks to the local server directly, so a
  long prompt no longer fails at five minutes as an unreachable server, and stopping a request really stops it. The new
  game's start asks its three parts one after another there, and its loading line estimates from the local model's own
  pace. A stage that runs out of time there tells you at once instead of being asked again. The context Ollama is asked
  for is closer to what a request needs (3.3 characters a token, from measured 3.5–4.0).
- **A model on your computer writes in the game's language.** A small model on Ollama wrote a Russian game's newspaper
  in English; it now reads the language rule at the start and at the very end of every request. If a turn still comes
  out in another language, its report says so in one line, with a button that writes those texts again in the game's
  language – the orders' results stay as they were, and nothing is asked again without your word.
- **Names the game master gave are translated when you ask.** Its parties, people, posts, wars and blocs, and the
  titles of protests, plots and laws, show in your language after one click on a line at the head of the chronicle;
  the save keeps every name as it was given, and a known person or a party of a ready start takes the data's spelling.
  While it works the line counts the names done (Translating: 3 of 12). Then a switch on the same line shows them
  translated or as the game master gave them, and a hover over a translated name shows the original; on a touch screen,
  where no hover comes, the line points to the switch. When no answer could be kept, the line says the names could not
  be translated and they stay as given. The cabinet's row of ministers, its list of posts, the adviser's field and the
  deputies spell their names that way too: a Ukrainian start read in English asks "Ask Andriy Yermak…", not «Андрій
  Єрмак».
- **A known person is found by their own name, and only by it.** A name of two words or more in the people data means
  that person wherever the game master writes it; a single word (Lenin, Stalin) means them only when every other word
  of the name is theirs too, so a namesake with another given name is not taken for them. Forms of address are read
  past: Comrade Stalin and Mrs Indira Gandhi are found in all three languages, Madame Chiang Kai-shek is Soong
  May-ling, and a form for one sex never names someone of the other – Madame Stalin is no one.
- **A beaten Germany's peace is no longer turned down as a separate one.** An ally whose ally still fights the asker
  turns a separate peace down (Japan in 1915–16), and in a 1914 run France and Britain did so with every offer Germany
  made in 1918, its will to fight already broken. An asker whose will is broken is no longer turned down on that ground:
  each enemy weighs its offer as it weighs any other. The allies do not yet sign together, as France and Britain did at
  Compiègne on 11 November 1918.
- **Britain's army stays in France when Germany lands on Jersey.** A landing on the island made it a front at home for
  Britain, reached across the straits through France, and three quarters of the British army stood behind it; a front
  at home is now one a country's heartland reaches through its own land.
- **A turn measures the sea between two lands as its plan did.** A turn given the provinces alone now finds the whole
  map – shores and all – so a strait counts where two shores lie within 35 km of each other, as when the plan was made,
  not wherever two provinces' centres lie within 400 km. Before, a turn and its plan could disagree on what a country
  reaches across water: in one 1939 game France's strength in Tigray came out a thousand times its plan's, and Ethiopia's
  war took some 260,000 French prisoners in June 1941; some 400 now.
- **History's wars strike on their day.** In the historical mode a war held to its date goes over the brink for certain
  on that day; only a change since it entered play – the player's mediation, a reconciliation – can still stop it.
  Before, a die at the brink could hold it back a week or two: Fall Gelb's war on Belgium struck on 24 May 1940 in one
  game, a fortnight after the Netherlands and Luxembourg.
- **An ally already at war with the attacker stands by the victim from the first day.** A guardian its treaty calls to
  a new victim's side, while it is already fighting the same enemy, has nothing left to decide and enters at once:
  Britain and France went into Belgium's war on 10 May 1940, the morning Germany struck it. Before, a month's turn sent
  them a turn late, and Belgium fought its campaign alone.
- **A peace or a new regime stops a war of expansion the same turn.** A peace or a coup cleared the government's appetite
  for a neighbour's land at once, but the expansion strategy it had stood behind still wrote its aim back and weighed on
  war plans until it lapsed at the turn's end, so a war plan could open against a state just signed with. An expansion
  now writes no aim and adds no weight once no government of the country wants the land of its own accord (history's
  own table excepted).
- **Sectoral measures no longer stop a government from imposing trade sanctions.** A government keeping the measures of
  2014 on Russia (which cut no trade) could never move to trade sanctions or an embargo outside an aggression, and the
  measures took a place under the cap on how many governments sanction one target. They now stand below partial
  sanctions, as the aggression path already read them.
- **Sectoral measures no longer take sanctions off the answers to an incident.** A government keeping sectoral measures on
  a neighbour could not answer that neighbour's provocation with trade sanctions, so its answers leaned towards a march:
  Italy, under the EU's measures on Yugoslavia of 1998, marched over shots in the Adriatic in NATO a third as often as
  alone, though the United States holds it back. The measures now stand below trade sanctions here too, as the EU's oil embargo of April 1999 followed them.
- **A front no longer runs faster in day turns than in week turns.** Turns shorter than a week share a week's breakthroughs
  among them, but a blow so strong that it breaks the line within hours was left out of that share, so each day's turn
  could open a week's worth: Germany took 17 Polish provinces in the first seven day turns of September 1939, against 7 in
  one week's turn. Such blows now count towards the week's share (11 against 7). An attack's run is also read across the
  turns shorter than a month: a run that spent its strength yesterday does not start fresh today.
- **The classes' mood moves in day turns as it does in week turns.** A class's mood moved a share of the way to where
  the times push it each turn and was rounded to a whole point, so a day's move of a tenth of a point was lost every
  day and the classes never moved in day turns. The part of a point is now carried to the next turn, as unrest's is,
  and the classes' floor under unrest reads it. The months a country has been mobilised are counted to a thousandth,
  not a hundredth, so seven days count as one week.
- **A shock moves unrest as far in a day's turn as in a week's.** The band the engine holds the game master's unrest in
  around its causes was measured in the turn's own step: a day's turn let unrest stand less than a point below its causes,
  where a week's let it stand six, and a coup, a massacre or prices freed let it jump past its causes by a seventh of what
  they did in a week's turn. The band is now a week's step whatever the turn's length, and a shock is an event: on its turn
  it lets unrest jump by twice a week's step, in a day's turn, a week's or a year's. Unrest still moves toward its causes
  by the turn's step and eases by the time the turn covers, so seven days move it as one week does.
- **A government that enters a war fights from the day it enters, whatever the turn's length.** It used to wait for the
  next turn, so France, entering the war on Poland in September 1939, stood still for the rest of a week's turn but
  fought from the next day in day turns. Its own fronts now open on its day in both, for the part of the turn after it; a war joined in the game
  master's answer fights from the turn's start, as a war begun there does.
- **Sanctions in force at the start leave their mark on the target.** A government under sanctions on the start date now
  starts with a course, remembers who sanctions it and since when, and trusts each sender less the longer the measure
  has stood: what a sanction costs when imposed in play (−15, −25 for an embargo), deepened half way towards the trust
  of enemies at war (−60) every eight years, never below it. Cuba starts 1999 at about −59 towards the United States.
- **A side fighting beside the owner is not handed land by a leaving army.** Such a side hands back what it holds of its
  government's land, so land handed to it went straight back to the owner. The army now hands that land to the owner.
- **An army leaving a puppet's land passes on its share of what it took from the puppet's patron.** The arms it passes
  were only those taken from the government whose land it was; the Kwantung Army's were Japan's. Of what it took this
  turn from the beaten government and from the powers whose armies stood on its land, it now passes the share of the
  land it held of theirs that goes to the claimant – and two claimants of one beaten government no longer each get all
  of it.
- **A surrender counts once in the ministers' report.** A surrender's captured arms touched the general staff once for
  every kind of weapon; it now counts once for each army that gave them up.
- **An army leaving land a country fights over hands it to the side it favours.** An army that stayed on land handed to
  a friendly government always gave it back to that government, though the country was split between its government
  and armed rivals. Now it hands the land to a side of that quarrel if it favours that side over the government, by
  ideology, ties, alliances and guarantees: the Red Army leaving Manchuria to the Communists, the north of Korea to the
  Korean communists. Britain guarded the royal government of Greece, and an army with no preference returns the land to
  its owner. The arms the army took from the beaten army there go with the land to a side it favours, the government
  too, and the turn's report shows them. A surrender's report now also counts the rifles taken. The Chinese Communists'
  base areas count as a one-party regime in 1939.

- **No government takes the side of a civil war it is at war with.** A foreign government leaned to the rebels by its
  quarrel with the old government alone. In a 1939 run Japan, at war with Chongqing and with the Communists alike,
  recognised the Communists in 1946. A government at war with both sides now takes neither, and one at war with one
  side never takes that side.

- **A country wants a neighbour's land only while its government does.** A strategy of expansion wrote its aim into the
  course every turn, and that aim then counted as the reason to choose the strategy again. Neither a peace nor a coup
  could break the loop. In a 1964 run Indonesia kept Sukarno's aim on Malaysia for fifty years and went back to war in
  1975 and 1994. An aim a strategy writes now stands only while the strategy does and never counts as a reason to choose
  it. A peace settles an ambition on the other side's land, and a coup or a revolution clears the old regime's ambition.
  A claim on land of the country's own still stays.

- **Malaysia and Britain fight the Konfrontasi on their own side of the border.** A 1964 run had the Commonwealth take
  most of Indonesian Borneo, the Riau Islands and the Moluccas in its first year. The war dragged on to a peace in 1974
  that let them keep that land, and Indonesia went back to war for it in 1994 and again in 2007. In 1964–66 the British
  raids into Kalimantan went a few miles over the border and came back, and the Bangkok accord moved no land. The war now
  carries that goal: Malaysia and Britain only defend, and the same run makes peace in 1967.

- **A frozen war leaves a movement the land it holds.** When a war froze on its line, whatever one side held of an ally's
  land went back to the owner, even when the holder had no land of its own. A 1939 run froze the Sino-Japanese war in
  1943 and handed all fifteen Communist base areas to the Kuomintang. The Communist army, left with nothing to feed it,
  went home to nothing, and the Kuomintang crushed the remnant in 1946. A holder with no land of its own now keeps what it
  holds, as it does at a peace.
- **Whoever arrests someone says so, and an inquiry finds it.** In a game of 1985 the paper had the KGB arrest
  Gromyko with no order; its chairman, asked many times why, did not know, and an order to find out came back empty
  six hours later. Every arrest, sentence and execution now keeps who did it and why: a plot the security service
  foiled names its chief and the plot; a purge, the government's order; the game master's own arrests stand only
  with who made them. The one who did it, and the security ministers, are told the record and explain it in
  character. An order to find out why someone was arrested or who ordered it is an inquiry, not an arrest of a man
  already held: it finds the record and never comes back empty. Surnames that do not decline (Gromyko, Shevchenko)
  are now recognised in orders.
- **The chance on a repression's card is the chance the engine rolls.** The card for an arrest, a trial, an exile, an
  execution or a killing (the player ordering it, or a minister of the security services) now reads the same numbers the
  case is cast against: the courts' chance to stop it where they are free (an arrest in a democracy was shown as likely
  to be carried out though the courts stop seven in ten), the executor's refusal (the same faction as the target, an
  execution, a death penalty set aside), and the target's own guard (an underground's strength, a rising's organisation,
  an ambitious minister, a closed border). The odds are made in one place, and a test casts the dice over many seeds and
  holds the rates seen to them.
- **A peace gives back what the war added, not the army raised before it.** After a war a government cut its army to
  its peacetime share and sent home soldiers past those it had called up, so a state that had armed in peace – the
  Soviet Union of 1939–40 – ended a war with fewer men than it began it with. Now it gives back the war's money and sends
  home those it called up, and the army it had before the war stays. The called-up soldiers' pay is given back once, not
  twice.
- **A movement keeps its army at peace.** After its war a holder with no land of its own – the Chinese Communists –
  sent its men home to a peacetime share of its villages' tiny output, 92,000 down to 20,000 by 1946. It now keeps as
  many as the land and people it holds can raise, as the Communists kept some 1.2 million into the civil war.
- **A weaker army calls up more men.** A state counted the enemy at its door man for man, so China's call-up
  against Japan asked for fewer soldiers than it already had, though each Japanese soldier was worth some three of its
  own. The need is now counted in soldiers of the state's own worth, never fewer than the enemy's men (Israel still
  matched its enemies' numbers in 1967). A draft now goes as fast as its state reaches – the taxes it collects against a
  rich state's – so Russia in 1914 drafts slower than Germany and China slowest. The reserves count only the classes a
  conscription has trained: China, conscripting since 1936, had some 2 million, not 19. An army keeps 1.4 men to each
  rifle it holds, as Russia's and Austria-Hungary's did when their rifles ran short in 1914–15. China's army in 1939
  costs some 6% of its GDP, what its budget and its printing paid, not 25% – more than Japan's: it buys a fraction of
  Japan's arms.
- **A war is paid for as what losing it would cost.** A government at war raised its army budget only for the soldiers
  it had, and the soldiers it could have were held by the rifles that budget bought: America and Japan fought the
  Second World War on a fraction of what they spent. Now the budget rises with the stakes – how much of the country its
  enemies fight for, against how much stronger they are – up to what its people's output leaves above subsistence, and
  what it pays past the soldiers' keep buys weapons. Japan's share of output rises as the war turns against it; a war for
  a border province asks little. Every share is paid by taxes, loans or the printing press, as the country's means allow.
- **An ally counts for what it puts into a war, not for all it has.** The odds a country reads in a war set its whole
  economy's weight against its enemies; an ally fighting far from home now weighs what it spends on its army past
  peacetime and the garrisons it keeps in the war, and a patron's money and arms count for the side they go to. The
  South in Korea no longer reads the whole American economy behind it from the first week, and Soviet and Chinese supply
  counts on the North's side.
- **A war can take more than its people can spare, and they go hungry for it.** A country fighting for its life now
  spends past what its output leaves above subsistence – down to some four fifths of a subsistence ration, as Japan's
  people ate by 1945 – and its people eat less for it, which feeds famine and saps the will to fight. Its allies' aid
  counts on top of what its own output gives.
- **A people that has lost the will to fight stops paying for the war.** Below half the will to fight its people lend
  less to the war and evade its taxes as a falling state's do; what they will not lend is printed.
- **A war is also worth what winning it would take.** A government spends on a war for what its own side means to take
  too, against what its enemies can raise – their output as far as their states reach into it, not their output alone.
  The same means set the odds of losing.
- **China and Japan fight in 1939 for what they fought for.** In the historical mode China fights to have its own land
  back, Manchuria with it, and Japan to keep occupied China as it holds it on the first day, under its client
  governments – Konoe's New Order of November 1938. Japan no longer spends on the war in China as if its home islands
  were at stake, nor as if it meant to take all of China. The free mode's war sets its own aims.
- **Holding what it went to war for on the first day wins no peace.** A side that held its whole goal when its war began
  offered peace on the line every turn, and China took Japan's in 1940. Now such a side offers it only once it has lost
  some of its goal and taken it back.
- **A war budget no larger than its plants can spend.** Japan raised more than half its output for the war in 1942
  while its plants could build weapons with a fraction of it. Now the army line rises only to its soldiers' keep and
  what its plants, as far as they are turned to arms, can make; the rest is never taxed, lent or printed, and turns more
  of its plants to arms.
- **A poor state's war is weighed at its own prices, and against what it has lost or taken.** Indonesia, fighting
  Malaysia for its own Kalimantan, held its army at nearly a fifth of its output for years on money printed: the war
  counted as one for all of its land, and its income, in dollars of the day, left it nothing above subsistence. Now in
  a war without a goal an enemy threatens what it already holds and a side wins what it has already taken, the war's
  ceiling reads income at purchasing power (Eritrea held 34% of its output in 1999, Ethiopia 9.5%), and a war at home
  asks no more than that ceiling.
- **A soldier costs what his own country's output pays.** A war budget follows the soldiers under arms, as a share of
  the people at home – which counted the people of conquered land too, so Japan's army of 1943 cost a smaller share of
  its output the more of China it held. Now the share is read off the people of the land a country began with.
- **The Soviet Union enters the war on Japan by Yalta's terms.** In the historical mode it struck on 8 August 1945
  whatever had happened: at a Japan already at peace, or years late. Now it enters three months after Germany's surrender
  in the game, as Yalta set ("in two or three months after Germany has surrendered"), and only while Japan is still at
  war with America or Britain; with Germany fighting on, or Japan at peace with both, it does not come.
- **A country builds only what its own plants can.** China in 1939 made no tanks or aircraft of its own, yet its arms
  money bought hundreds of each a year. A country's plants now make as much as its industry allows – its income per head
  at home and its heavy industry – and build tanks, aircraft and warships only past the income where the countries of
  1939 began to: China makes rifles and guns, Romania aircraft, Poland tanks too. What its plants cannot make is not
  spent, and the economy panel says so. Japan at war reaches its bound; Germany, the Soviet Union, Britain and America
  do not. At war, a country short of plants turns its civilian factories to arms, at the pace the war's munitions grew
  (some 44% a year, up to six times its peacetime plants), and turns them back at peace. Land won in the war is not
  home: its people and output do not count toward what the home plants can make.
- **A state calls up the men it has trained.** With the enemy on its soil a state called up every man who could serve
  at the pace its reservists come in: Cyprus put 78,000 under arms within three months in a 1964 game, against a nominal
  40,000 for its National Guard in wartime in 1974. It now calls up its trained reserves, and past them only recruits at
  a draft's pace. Germany in 1939 starts from the 4.5 million the Wehrmacht had when the war began, its conscription
  back only since 1935.
- **A power enters a civil war on the side it backs.** In a 1950 game the Soviet Union, backing the People's Republic,
  went into the Chinese civil war beside Taiwan: the engine took the rebels for the attackers, and in that war the
  government attacks (so it does in Afghanistan in 1999 and in Tigray in 2022). It now takes the side the party it backs
  fights on, and no government goes to war against its own treaty partner.
- **A separate peace leaves no one fighting in a province handed back.** In a 1914 run Belgium's own peace of
  November 1917 handed a province of German East Africa back to Germany with Germany's army still marked as
  contesting it, against itself. The fight between the two sides now ends before the province goes back.
- **A truce settles nothing for a cornered government.** In the same run Belgium, down to its strip on the Yser,
  asked Germany for peace in November 1917 because its one war was under a truce, while Britain and France
  fought Germany in theirs. Like a government abroad, it now waits until the truce ends in a peace or is broken.
- **A frozen war hands an ally's land back.** When Belgium's war then froze in 1920, France kept Liège, which it
  held for its ally, with no war between them. The line a frozen war leaves is the enemies'; what a state holds of
  an ally's land on its own side goes back, as at a peace.
- **One province abroad no longer makes a whole country an occupier's own.** An occupier counted as fighting among its own
  people – a civil war, a divided nation, half the hostility – wherever it owned any province of the same country of
  today: Japan's Dalian made all of occupied China so, Germany's Danzig, Memel and Königsberg Poland, Lithuania and
  Russia, Italy's Istria and Zara Slovenia and Croatia. It now counts only in the country most of its own people live
  in, so resistance in occupied China rises toward Poland's.
- **Land taken from an enemy goes back to an owner at peace.** A 1914 run froze Belgium's war in 1919 with Liège still
  German; in 1920 France, still at war with Germany, drove the Germans out and kept the city, with no war with Belgium
  to hold it by. Land a state takes in a turn from an enemy, where it is at peace with the owner and fights no war
  beside it, now goes back to the owner, and a fight the owner is not in ends there.
- **A nation let go takes only the land its state held.** A 1914 run let Tanzania go from Germany in 1920 with a
  province of German East Africa the British held when the turn began; Germany took it back in that turn's fighting,
  and the new state took it from the British with no war. A nation now takes only the land its state or it held at the
  turn's start; a province the turn's fighting changed stays with the war.
- **A province going over to rebels who are no state is held by them, not owned.** A 2022 run had provinces of
  Yemen go over to the Houthis as Yemen's own, and the movement owned land while it was no state. A movement now holds
  what goes over to it, the owner unchanged; rebels who are a state still take it as theirs.
- **An old democracy no longer falls to a coup out of the blue.** France's Third Republic, 44 years old, fell to
  a junta on the first turn of a 1914 game. A democracy now consolidates against coups some eighteen years after
  it began (Svolik), unless it is a presidential republic an army ruled before; and its risk reads its income at
  home at the day's prices, falling to none above the level no democracy has fallen at (Przeworski and others).
  Spain's young republic of 1933 and Chile's of 1964 keep their risk.
- **A war is begun once.** In a played 1939 game the first turn opened the Soviet invasion of Poland twice, as "Soviet
  invasion of Poland" and "Soviet Invasion of Poland": two stages of the turn each wrote it, and nothing stopped a war
  between countries already at war. A war now begins only between countries not yet at war with each other; a second
  copy is dropped, and the game master hears that a country joining a war is entered into it and a war under a truce
  begins again by ending the truce.
- **NATO fights for Kosovo from the air in 1999.** NATO's war on Yugoslavia had no aim in the scenario, so the engine
  took it for a war for all of Yugoslavia: with no land front, the Montenegrin coast became a landing's, and America,
  the member with the most lift, came ashore there in the first month on three seeds of four (in a played game, "U.S.
  forces gain ground in Montenegro" on turn 2). The war now fights for Kosovo alone, as NATO's conditions asked: an end
  to the repression there, Yugoslavia's forces out and an international force in, flown from the air for 78 days
  (www.nato.int/cps/en/natohq/topics_49602.htm). Kosovo has no shore and borders no member, so no ground front opens;
  the peace on Kosovo's terms still comes in June.

- **A total war calls up the nation.** Past its trained reserves a country drafted only for an ally short of soldiers
  at another's door, and a war at home stopped at those reserves. In historical runs Germany held some 4.3 million to
  the end of 1917 (13.25 million drafted in 1914–18, en.wikipedia.org/wiki/Central_Powers), and America stayed at its
  330,000 of 1939 through 1943 (9,195,912 in 1943, The National WWII Museum, "US Military by the Numbers"). A government
  now drafts towards its enemies' armies together when they outnumber its own and it fights for more than a piece of
  their land, as America's Victory Program of 1941 planned its army should the Soviet Union fall. The draft stays within
  a share of the people who could serve: all of them at its door in 1914, three quarters in 1939 (the Wehrmacht's
  9 million in 1943 of some 11.9 million), 0.6 with no enemy at its door (Britain's 4,689,400 men of 18 June 1945, HC Deb
  3 December 1946). Across an ocean a country drafts only if its ships could carry a full landing within a year. The
  draft's pace is a quarter of that pool a year, measured on Germany 1914–18, America 1942–43 and the Red Army 1941–45.
  The people of land that resists the state that took it count among its soldiers only at captured land's share, so
  Germany's France and Japan's China no longer swell their armies by millions. In the historical plans Germany and Italy
  declare war on America on 11 December 1941 (en.wikipedia.org/wiki/German_declaration_of_war_against_the_United_States).
  Same seeds, before → after: Germany at the end of 1917, 4.33 → 7.68 million; in September 1943, Britain 2.78 → 4.48,
  America 0.33 → 8.09 (9.10 at the year's end) and the USSR 10.63 → 12.51.

- **Fleets sail by sea, from their home ports.** A landing's crossing was measured in a straight line from the nearest
  coast its side held, across any land between, and from any port of the side – a neutral ally's, a colony's with the
  whole home fleet in it. Germany landed on Corsica in August 1914 from Tuscany, 90 km off, and on the Comoros and at
  Dalian. A course now keeps to the sea, round Iberia or Italy, from the member's own ports at home, and a lake's shore
  (Como, the Caspian) is no coast of the sea; the islands a side may land on are those within reach by that course. A
  side whose fleets match all its enemies', in every war its members fight, still sails to any port its members hold
  and crosses from the nearest – the Americans of June 1944 from England. A
  member's soldiers its ships cannot carry to its posts over the sea stay at home and fight there, where they went
  missing: Germany's army of 1914 lost a quarter of its strength at home to colonies it could not reach.
- **The dominions go to war in September 1939.** Australia and New Zealand on the 3rd, with Britain's declaration,
  South Africa on the 6th and Canada on the 10th; they had stood out of the war, and their armies stayed at their
  peacetime size. Away from the calendar too, each now follows Britain within a week by its own government's word to
  it – firmest in Wellington and Canberra, weakest in Pretoria – where New Zealand stayed out in two games of three.
- **Britain and France go to war with the Ottoman Empire and Bulgaria on history's dates.** On 5 November 1914 and on
  15–16 October 1915; Britain had fought neither, and no British soldier faced the Turks or the Bulgarians.
- **Plan XVII: France opens 1914 on the German frontier.** A staff plan's axis shifted its army only for a country that
  also held a front elsewhere, so France – its whole army facing Germany – spread it evenly, met Germany's right wing
  at even odds on the Belgian border and stopped it there. France's plan now puts 37 of its 48 first-line divisions on
  the German frontier until 6 September, as Joffre's First to Fourth Armies stood, and the Fifth alone faced Belgium:
  Germany breaks into Nord and the Aisne in the last week of August, and France turns back west for the Marne.
- **1914 bleeds as it did.** The generals of 1914 held where the odds were against them, and an attack that took nothing
  cost nothing when the enemy struck elsewhere along the same sector – France lost 26,000 men by the end of August 1914,
  against 206,515 in history. The offensive à outrance now sends them in at worse odds through 1914, and a failed assault
  is paid for wherever else the enemy attacked: some 66,000 by 30 August and 100,000 by early September on weekly turns,
  about a third of history's, the rest still to find.
- **Manchukuo is in the Soviet Union's war on Japan.** A treaty can now name the member whose army stands on the others'
  land – Japan's, in Manchukuo, by the protocol of 1932 – and an enemy that strikes that member from beside such a host
  strikes the host too, from the first day, with no call it can turn down; an enemy that enters a war later does the same.
  Before, Manchukuo was called by treaty in September 1945, refused as outmatched, and Manchuria was never taken; now the
  Red Army holds 72 of its 83 provinces by January 1946 (1939 historical, from June 1945). The United States, far from
  Manchukuo, strikes none. Saves from before read the garrison from the date's treaty.
- **A victim far stronger than its attacker holds out for its defeat.** A government its enemy attacked, its side three
- **A line drawn by agreement is no front.** A settlement can divide provinces between two of its members – the West Bank's Area C, left to Israel by the Interim Agreement of 28 September 1995 (Oslo II). The division stays with no war between them, and no peace, separate peace or freeze clears it; once the settlement is gone it is a front again. Before, the turn after it was set the engine cleared it as a front with no war behind it.
  times the aggressor's strength or more, neither bled nor in turmoil at home, turns the aggressor's peace down until the
  war has run four years or the aggressor's will is broken – the Allies' unconditional surrender of January 1943. Before,
  the United States took Japan's peace in March 1943 for two provinces; now it fights on, and by January 1947 Japan has
  lost half its land, 120 provinces of it to the Red Army (1939 historical, from November 1941). Japan still does not
  surrender: the United States raises no army for a war overseas, which is the next thing to fix.
- **An ally by treaty does not make a separate peace while it can fight on.** Japan, with Tsingtao and the islands
  taken in 1914, made a separate peace with Germany in 1915–16; it turned down Germany's approaches through 1915 and
  1916 and kept its gains for the general peace. A government whose ally by treaty still fights the same enemy now
  neither offers a peace of its own nor takes the enemy's, unless it has lost a quarter of its land or is in turmoil
  at home – Russia's separate peace of 1918. Measured in 1914: Japan at war with Germany to the end of the run,
  Germany's two offers refused.
- **Fleets fighting the same enemy share the sea.** A country whose war with an enemy was its own counted only its
  own ships against that enemy's whole fleet: Japan's trade lost half its imports to a German fleet the Grand Fleet
  held in the North Sea, and the turmoil drove it to a peace. Everyone fighting its enemies now stands with it at sea;
  Japan's imports lose 5% in 1914–17.
- **The towns go short where the peasants have nothing to buy.** At war, in a land that grows more grain than its
  people eat, the peasants keep back from the towns the share of their grain that money no longer buys goods for –
  Russia's towns in the winter of 1916/17 got 29% of the grain planned for them. A land short of grain, a planned
  economy and a land at peace are not touched. Measured in 1914: Russia's food 96 by 1917 against 99 without it,
  Germany's, France's and Britain's unchanged.
- **Recalled reservists come back trained.** The men a mobilisation calls back to the colours served their time
  before; they joined the army as raw recruits, and its training, its strength in battle and the expedition it could
  send counted them so.
- **A war plan's main effort takes the share of the army its sources give.** Germany's of 1914 put 75 divisions in the
  west against the Eighth Army's ten in East Prussia, where a constant weight with no source stood before; plans with no
  sourced share keep it.
- **A war's losses count every soldier on the line, and each once.** A formation that attacked fought at its target; the
  rest of its sector, and the enemy's line facing it, went uncounted for the turn – most of the Western Front in a year
  of offensives. They now stand under the quiet line's fire like any other. And a province on the fronts of several wars
  (Germany's against France, Belgium and Britain in 1914) held the same soldiers in each, counted in each: now once, each
  war its part. In the Great War from 1914 Germany's dead fall from about 1.2 to 0.86 million and Russia's from 1.5 to
  1.0, France's stay near 0.14 (one historical run) – the Western Front's own shortfall is its front, not its accounts.
- **The staffs' offensives of 1914–18 by the side that did not begin its war.** France attacks on Joffre's plans – Plan
  XVII and the Marne, Champagne and Artois in 1915, the Somme and Verdun in 1916, Nivelle in 1917, the Hundred Days –
  Russia in East Prussia and Galicia, at Lake Naroch, in Brusilov's and Kerensky's offensives, Serbia on the Kolubara
  and Belgium in Flanders in 1918, on history's days in a historical game and as far into the war in a free one
  (Wikipedia's dates). Before, a side attacked by another only held, attacking where the odds were plain. A side whose
  will is breaking still holds.
- **Germany marches through Luxembourg on 2 August 1914**, the way into the Ardennes, as it did. With the offensives
  and the counting above, France's dead of 1914–19 rise from about 0.14 to 0.34 million in a historical run (history:
  about 1.36 million); Britain's stay near 0.07, its army mostly off the Western Front – the next to set right.
- **History's wars keep their days at a half-year turn in every game.** A historical game played at half a year
  opened the Great War in February and March 1915 instead of 1–4 August 1914, the turn's plans cast before the dated
  ones came in. A save loaded at a long turn now brings in the history plans its turn reaches, as picking the turn's
  length does, and the test runs at long turns do the same: Russia on 1 August, France on the 3rd and Britain on the
  4th in the first half-year, Kargil on 3 May 1999.
- **A war begun inside a turn is fought from its day.** Germany's wars on Russia, France, Luxembourg and Belgium of
  1–4 August 1914 entered play at the end of the month-long turn from 28 July and fought nothing until 28 August, while
  their quiet line already bled for the whole month: the battles of the frontiers fell a month late. A war a plan opens
  inside a turn now fights from its day to the turn's end (24 of the 31 days for Belgium), its armies read as far into
  their mobilisation as its own days, and it loses men for those days only; the game master's wars fight the whole
  turn, unless a plan's day comes later in it. A war a plan resumes across a ceasefire fights and bleeds from that day.
  Soldiers on the line of two wars – France's and Britain's against Germany – are shared between them for the days each
  was fought, and civilians die and flee only for the days of fighting. A country entering a war already under way
  still fights from the next turn: its army has to come to the front; a war a nuclear strike opens begins on the next
  turn too, as the turn's fronts never saw it. On longer turns history's dated wars now come on their days: with a turn
  of a quarter, the war of August 1914 came in October to December; picking the turn's length now brings them in or
  sends them back to their days at once. The 2022 game begun a week before the invasion lost Karabakh 2022, the
  Twelve-Day War and Operation Sindoor from its plans; they are back.
- **Home soil is signed away only by a state that can fight on no longer, or without hope.** War weariness alone gives
  up no province of a country's own: its field army must be broken – as many men killed and taken as it has under arms,
  as Poland and France lost in 1939–40 – or its capital and half its people held with no interior left to fall back to,
  as Belgium in May 1940; or, its army still standing, its will broken, it fights without hope – alone, its front
  falling back on its own soil – as Finland in March 1940 and Russia in 1905. China lost its coast and its capital and
  fought on from Sichuan until 1945.
- **A version's page in English opens.** /updates/1.0.8 answered 404 while /ru/updates/1.0.8 and /uk/… opened: the
  proxy let anything ending in a dot and a word pass by as a file, and the version's ".8" looked like one, so the bare
  address was never served from its English page. Only an extension that starts with a letter counts now
  (`tests/proxy.test.ts`); every /updates address of the sitemap answers 200.
- **A saved game's "…" menu in the Load window can be clicked.** It opened down over the first row of "Your games"
  and drew under its posters, so "Download the file" and "Delete" could not be clicked with the mouse (the keyboard
  reached them). The banner now sits above the shelves.
- **The site counts a visitor who meets a real game again.** GA4's `real_view` had not fired since the site's redesign
  took away the front page's "Play for real" block; it now fires when the first of the Dates tab's played games comes
  on screen, once a visit (docs/analytics.md).
- **A date page asks only for the prerendered starts there are.** It fetched the prerendered start of every featured
  country, and on a date whose files are still to be made (1914, 1933, 1939, 1950) each was a 404 in the console. The
  page now learns, as it is built, which featured countries have a file on disk, and fetches only theirs; the others
  start as a game always did.
- **A broken connection is told as one, and the turn tries again.** A game master's answer that went silent or was
  cut off before its end said "The game master took too long" or "Could not reach the game server" – neither was what
  happened. It now says the connection broke off mid-answer; a turn asks the stage it lost once more by itself, keeping
  the stages that landed, and a second break leaves the notice with "Try again", which plays the same turn. The
  server's log names the code a failed stage ended in.
- **The desktop app's update shows on the menu again.** The download's progress, "ready – restart now or later" and
  what's new after an update lived in the header, which the new menu does not have, so the app's first screen showed
  none of them. The menu now shows them in the corner, the "What's new" link in ink rather than orange.

- **On a phone, the tour points at the tab it names.** The phone's tab bar now carries the same hooks as the
  side rails, so a tour step about the orders, the cabinet or the army lights up the tab the player can tap
  instead of a rail hidden on a narrow screen.

- **A hint stays inside the window as its words come.** A quote's author on the turn's screen opens a biography that
  arrives after the hint does: placed for its "…", the card then grew past the screen's edge (Ibn Khaldun's at the
  bottom, on a phone at the right). A hint now moves and turns over as it grows, and one taller than the screen
  scrolls.
- **The turn's window no longer stands black.** Its first paintings and lines, with their portraits, are fetched
  while the player writes orders: once a turn is sent the server writing it had no time for pictures, and the window
  stood black with an empty arch for seconds (1933, a 6-hour turn). Each next line's painting and portrait come while
  the one before is read; one not there yet leaves a warm dusk under the veil and comes up over it when it has.
- **No flash on entering a game.** Between the menu and the game the page showed blank for a moment, then the loading
  screen half came in over it, then the game cut in. The loading screen now stands at once when it follows a click in
  the app, and fades out over the game rather than being cut away; a link followed or a reload still brings it in
  after a moment.

- **A minister the game master names in another spelling keeps the portrait.** «Ханс Генрих Ламмерс» for the data's
  «Ганс Генрих Ламмерс» came out a shadow. A name is now also read with Г and Х alike, Э as Е, the Ukrainian and
  Russian vowels alike and a doubled letter as one, and where the game is known, by the surname among the people of
  the country's posts on its start date – «Г. Ламмерс», «Хайнрих Ламмерс» – with an initial that must agree. Of
  namesakes, the one in that country's posts is meant: «Р. Кеннеди» in 1964 is the Attorney General. On the twelve
  dates' featured countries, 1,079 of 3,623 ways a model writes a minister with a portrait missed it; none now.
- **Land taken from rebels goes back to an owner at peace.** A country that takes a province from a holder it fights,
  where the owner is at peace with it, hands the province back to the owner instead of holding it with no war –
  Japan, at peace with China, no longer keeps China's land it took from the Communists.
- **A truce history dates inside a turn stops the fighting on its day.** The UN truce in Yemen of 2 April 2022 came at
  the end of a month-long turn, after a whole month of fighting: Ma'rib fell to the Houthis in the days after the guns
  were to fall silent. The war now fights only the days before the truce (8 of the turn's 31).
- **A government's call-up counts the allies fighting on its land.** Yemen's government called up from 90 to 374
  thousand men against the Houthis as if the Saudi forces in Sa'dah were not there. An ally holding or contesting its
  land, or with a garrison fighting there, now counts against the enemy at the door; an ally fighting from its own
  land does not, so the world wars' coalitions call up all their reserves as before.
- **A movement defends the land it governs while the front runs along it, not only while the enemy is inside.** The
  Houthis' will to fight halved the month none of their provinces was contested any more, the Saudi and government
  lines still on their borders. They now fight for that land as for home.
- **A peace a worn-out side makes in a civil war stops it on the line held.** Each side keeps what it holds, the country
  owning it all, the dispute open – as Laos's ceasefire of 1973 left the Pathet Lao its zone. Before, every province the
  rebels held went back to the government: in a run from 1973 the Pathet Lao's whole east returned to royal Laos in 1975.
  A government that asks with the rebels holding most of its people loses the war instead, as Laos's did in 1975 – and
  so does one left holding only its capital's province, or one whose rebels fight for the whole state and hold most of its
  land, as the Pathet Lao did. A secession's land alone decides nothing: Mali's north in 2012 was no new state.
- **The wars that froze Transnistria and Karabakh can come in a game of 1991.** Transnistria demands a Soviet republic of
  its own and leaves the Moldova that leaves the Union; Artsakh demands to join Armenia. Before, neither had a movement on
  the 1991 date, and Tiraspol and Karabakh stayed Moldova's and Azerbaijan's in every run.
- **Saudi Arabia no longer sweeps into Sa'dah, Hajjah and al-Jawf on the first turn of 2022.** It fights only Yemen's
  war, so its whole army stood on its three border provinces with the Houthis, eleven to one at each, and the front was
  a pursuit from the first month. A foreign state in another country's civil war now sends an expedition – no more
  than the quarter an ally with no front of its own sends – from its border as from afar, and its whole army only once
  the enemy holds or contests its own land (engine/fronts.ts): the Soviet 40th Army in Afghanistan, not the Soviet
  Army; North Vietnam's troops in Laos. With the Houthis' arms and the highlands' ground in the data, the front's first
  month is a breakthrough at 53 points, not a pursuit at 243–419.
- **The Southern Transitional Council keeps Aden on the first turn.** Its provinces went to the government it fights
  beside as liberated land; a movement without land of its own keeps what it governs beside its owner.

- **An island a side holds most of, across a sea it commands, is within its reach.** A port held overseas was supplied
  only by what the landing fleet lifts, so Japan's reach on Hainan in 1939 was 0.08 – no logistics at all – though
  it had landed there on 10 February 1939, held the north and the base at Sanya by sea through the war, and China had
  no fleet to stop it; even its own Taiwan came to 0.12. Onto an island its side holds most of, with its fleet at
  least the enemy's, its ports now take in its merchant ships, which keep the island supplied as far as the sea lane
  runs: Hainan 0.29, Taiwan 0.42. A beachhead on a corner of an island, or a sea it does not command, leaves the
  landing fleet the limit (`engine/warMeans.ts`). And the world statistics no longer count as taken without the
  means a province the taker already held more than half of, whose last part the front finished.
- **The site's pages open in the player's language from the game.** Dates, About, Privacy and the front page,
  opened from a game, the settings or another page without a language in its address, came up in English for a
  Russian or Ukrainian player; they now open at that language's address, as from the site itself.
- **Insurgents plan their own wars, and a people no longer rallies to its government against its own rising.** HTS,
  the LNA, the Houthis, the SDF and Tigray hold land with an army but own none, so they counted for nothing in the
  plans and kept no course: HTS could never plan its offensive of November 2024. Those who hold land with an army now
  weigh as powers in the plans, keep planning in no war and among the weakest, and plan wars as states do, against
  the same odds (`engine/relations.ts` armedHolders, actorsOf). Their odds against their own government are local, as
  insurgent offensives are won: HTS struck Aleppo in 2024 where the regime's units were thin and hollow. They meet the
  share of the army that faces their front, each side by its will to fight, and the foreign garrisons standing there;
  a patron from afar adds to the army that holds the front at most as much again and never stands in its place
  (`engine/standoffs.ts` armedFront). In a run from 2022 HTS now plans its offensive on its own. A rising reopened on a
  frozen line takes up the standing each side had and who had recognised the
  rebels. And the will of a government fighting its own rising no longer gets the rally of an invaded people: Syria's
  conscripts melted away before HTS in 2024 as Afghanistan's did before the Taliban in 2021, while a nation's
  secession and a foreign invader still rally it (`engine/warMeans.ts` readState).
- **Two nuclear powers no longer freeze a war with one holding the other's land.** In a run from 1999 Pakistan's
  Kargil intrusion was thrown back, but India took seven provinces of Pakistan's Punjab and Sindh, and when its truce
  had held two years the war froze with India in them for good. Under both sides' bombs no side keeps the other's
  land – a holder that stays invites the other's bomb on its own soil, and the great powers press both. So a truce
  between two nuclear powers now ends its war after its first year by a withdrawal to the old line, the quarrel
  unsettled, as Tashkent and Simla returned what India and Pakistan took and Pakistan left the Kargil heights in
  July 1999 (`engine/foreign.ts` ANTE_YEARS, `underBothBombs`). A war against a power without the bomb still freezes
  on the line held. And a side with the bomb no longer drives into a nuclear rival's own land at all: deterrence held
  it back only once the next province put the rival past its danger line, so India could still take Punjab's border
  and Sindh's desert. Now it takes none of the provinces of the rival's nation and holds where it stands, while its
  own land it takes back freely – India fought Kargil under orders not to cross the Line of Control, mobilised in
  2001–02 without crossing and struck Balakot in 2019 from the air (`engine/nuclear.ts` deterrence).
- **A truce no longer lasts for ever: a war planned across it breaks it, and one unbroken for two years freezes its
  war.** Syria's war of 2011 and Libya's of 2014 start the 2022 date under truces – the Moscow protocol and the Libyan
  ceasefire of 2020 – which were carried on each year, and nothing in a game without the model ever broke them: a war
  plan was never made against an enemy one was at war with, even under a truce. In a run from 2022 both wars stood to
  2032, and Syria's legitimacy never moved. Now a war plan may form across a truce and, carried out, breaks it
  (`truce-ended`). A truce unbroken for two years freezes its war on the line held, the way history dates the wars of
  Korea, Transnistria, Karabakh and Libya as ended by their ceasefires. No border is drawn and no peace's goodwill
  given. Each side keeps what it holds, a civil war's rebels with their army (civil end `frozen`), and the claims stay,
  so a later plan may reopen the war (`engine/foreign.ts` freezeWar, FROZEN_YEARS, `War.truce.since`).
- **A great power no longer sends soldiers to a civil war it has no stake in.** How far a government leans to a side
  counted how rightful each side looks, and that alone sent volunteers: once Yemen's government stood far more
  rightful than the Houthis, China sent 17,000 men there in the first year of a 2022 run, with no tie to Yemen at all,
  and Bangladesh 2,000 – and China, short of them, no longer needed ships for Taiwan. Recognition still follows a
  side's right; volunteers and a plan to enter need a stake of the sender's own the same way – trust or a quarrel with
  the government, an alliance, a kindred regime (`engine/civilWar.ts` stakeOf, VOLUNTEER_STAKE).
- **A truce far away no longer crowds out the street at home in the ministers' reports.** Every truce in the world, even
  one carried on unbroken, counted for the player's general staff and foreign ministry: Syria's under the Moscow
  protocol, carried on each 5 March, put Ukraine's foreign minister ahead of the interior in 2022. Only a truce in the
  player's own war, made or broken, touches them now (`engine/reports.ts` turnTouches).
- **A government wholly occupied under a truce no longer gives itself up on the spot.** Since exile began to need allies
  at war with the occupier, a war under a ceasefire counted no allies, and a Poland occupied whole while its war was
  paused capitulated in the same turn. A truce settles nothing: the government waits, neither giving up nor going
  abroad, until the truce ends in a peace or is broken (`engine/warEnd.ts` settleWars).
- **A graphics driver that fails at the start no longer takes the Windows app down.** The Store's crash reports come
  in bursts of four or five from one computer on one day, with no stacks – the pattern of a graphics process that
  crashes again and again until Chromium gives up and ends the app. When the graphics process crashes before the game
  has opened, the app now starts again at once without hardware acceleration, instead of dying and leaving the card
  out only from the next start. Once the game is open, a crash still waits for the next start, so no turn is lost.
  With the player's yes to anonymous statistics, the app now also says how its last run ended badly – which process,
  why, its exit code, whether the card was off and whether it restarted itself – as one error code once the game
  opens again (docs/telemetry.md), so the next reports show whether starts die of the graphics card or of
  something else.
- **A war takes the same calendar time stepped by the week or by the month.** A weekly turn took a month's chance to
  break through at each sector, a month's depth of pursuit and a whole breakthrough of its own each week, so the Soviet
  Union overran Turkey in 1950 in three months by the week and in six by the month (36% against 7% after the first).
  A turn shorter than a month now gets its part of a month's: the month's chance spread over its turns, its part of
  the month's breakthroughs (the last by the dice) and of the pursuit's depth; probes and landings likewise. Monthly
  and longer turns are unchanged. The weekly war still runs a little ahead (14, 36 and 61% at the months' ends against
  7, 25 and 54%).

- **A state goes to war to take back a breakaway's land only when it can fight that war.** A computer government that
  answered a declared nation holding its land by force went to war on it whatever its means, so Somalia, which had no
  central government from 1991 to 2000, went to war on Somaliland in the 1999 world. Now it takes a government – a land
  with none at all, as Somalia's until the Transitional National Government of 2000, has nobody to send an army – one
  that governs (stability 20 and over), and at least a match for the breakaway: odds of 1 or better, its strength
  against the breakaway's army and its keepers', as its army's training and the will at home allow, a hawk's down to
  half of that. Those who took a breakaway back by war were stronger, most by far: Russia in Ichkeria in 1994 and 1999,
  Croatia in Krajina in 1995, Sri Lanka in the north from 2006 to 2009, Azerbaijan in Karabakh in 2020 and 2023; a hawk
  struck at worse odds (Georgia in South Ossetia in 2008). Russia still goes to war on Ichkeria in 1999 and Azerbaijan
  may on Artsakh in 2014; Somalia, at 0.71 against Somaliland in 2014 and 0.88 in 1991, no longer does. Somalia starts
  1999 with no central government (stability 5). Such a war's change names the nation (`movement`), and the world test
  counts it apart from the plans, like a colony's rising.

- **History's peace comes on its day, and KFOR stays in Kosovo.** In a historical game a seeded peace could be signed
  the first month the dice allowed: NATO's war on Yugoslavia ended in April 1999 instead of with the terms of Kumanovo
  on 9 June, after 78 days of bombing. A seeded peace is now held to its day both ways, never later and never before.
  The guard its terms leave on a nation's land (KFOR in Kosovo, with the United States among its keepers) was lost the
  same turn – the land was left before the nations were cast, then written over – and the rising that the war had made
  was read as crushed, so Kosovo rose again within a few years. Now the guard and the war's end carry over,
  and the nation is read the turn after its war ends: declared, holding its land under its guard. A nation is over
  as its own state only when it owns the most of its land, not when it stands on its state's: Kosovo, answered with a
  vote in a 1999 run, was ended in December 2000 and held Yugoslavia's land with no movement and no war.

- **A spy scandal, expelled diplomats, a trade quarrel or a cyber attack no longer start a war.** An incident's answers
  included a march to war whatever the incident, so in a 1999 run Belgium went to war on Yugoslavia over a spy scandal,
  and Spain, Poland and the United States each over another quarrel at peace. No war since 1914 began over one of
  these. Now only shots – across a border, in the air, at sea or over a minority – can be answered with a war; the
  tension the others leave still counts towards a war plan of its own. Of that run's wars, Belgium's, Spain's,
  Poland's, the United States' two and DR Congo's are gone; the shots between India and Pakistan still draw marches
  to war.

- **A NATO member no longer goes to war on its own over shots.** In the same run Italy marched on Yugoslavia in
  November 2000 over an incident: nothing held a bloc's member back, and its allies' own quarrel with Belgrade counted
  as backing for its war. A hegemon-led pledge of defence binds its members to stand by one that is attacked, not to
  its war over a skirmish, and the power that carries it holds the smaller members back – America over Greece and
  Turkey at Imia in 1996. Now such blocs are marked (`defensive`: NATO, the Warsaw Pact and the Soviet treaties before
  it, the Rio Pact, ANZUS, SEATO, the Baghdad Pact and CENTO, America's treaties with Japan, Korea, the Republic of
  China and the Philippines, the Collective Security Treaty and the CSTO, each by its defence article), and a member's
  readiness to answer an incident with war is weighed by its share of its own and its leader's strength when the
  leader is at least twice as strong (relations.ts `freeHand`), and a war plan born of an incident fades at the
  mobilisation and the brink by the rest, as hard as a war between members of one bloc (Germany's march on Yugoslavia
  over a naval incident, January 2004, came of one): Italy in NATO answers with war less than a quarter as often as
  alone, the United States in NATO and the Soviet Union in the Warsaw Pact as before. A war a state plans
  itself is not touched, nor an alliance that pledged more than defence: Italy in the Pact of Steel marches as before.

- **Somalia has its own government in 2014.** It had only the stand-in figures of a country the date does not
  describe; now it is the Federal Government of President Hassan Sheikh Mohamud, the first permanent one since 1991, elected by parliament on 10 September 2012 (Wikidata Q319153), holding Mogadishu
  and the towns the African Union's AMISOM and the army took from al-Shabaab. It starts weak (stability 15) with some
  15,000 troops (16,780 on the biometric register in August 2015, GlobalSecurity), and its president is in the people
  index.

- **Al-Shabaab holds much of southern Somalia in 2014.** The date had no al-Shabaab, so the south looked at peace. Now
  it rules Middle Juba and the south-west of Gedo (Bardera) and of Bay (Diinsoor) outright, all its until July 2015, and
  holds part of Bakool, Bay, both Shabelles, Hiran, Galguduud, Gedo and Lower Juba – among them the towns it lost to
  Operation Eagle in March 2014 (Hudur, Bulo Burde, Qoryooley) and El Dher and Jamame, still its – under its emir Ahmed
  Abdi Godane (Wikidata Q1825075), with about 5,000 fighters (a UN monitoring group's estimate, VOA, March 2014). Its war
  with the federal government is a rising, as the Taliban's, and Uganda's and Burundi's AMISOM contingents, 6,223 and
  5,432 (the Army War College's PKSOI), fight beside the army where they stand. Godane is in the people index.

- **Somalia has its own government in 2022.** It had the stand-in figures of a country the date does not describe
  (92,000 troops, stability 55); now it is President Mohamed Abdullahi Mohamed "Farmaajo" (Wikidata Q558575), whose
  term ran out in February 2021, with PM Mohamed Hussein Roble (Q99605101) holding the overdue elections, under AMISOM's
  protection: stability 12 and some 20,000 troops (24,000 by an official's count, Heritage Institute, April 2021, ghost
  soldiers on the rolls). Both are in the people index.

- **Somalia without a government no longer starts 1999 with 51,000 soldiers.** The date gave it the stand-in figure,
  and once a 1999 run gave it a government it marched on Somaliland in 2014. Its army was disbanded in 1991 and became
  clan militias (GlobalSecurity), the largest faction, Aideed's, 5,000 to 10,000 at its height: now 10,000, below
  Somaliland's 12,000. In the same run's sixteen years Somalia no longer goes to war on Somaliland (it refuses the
  vote, in 2006 and 2014).

- **Manchukuo stands on 1 September 1939, Iceland is its own kingdom in 1933 and 1939, and the Spratlys change hands
  by date.** Manchuria, which the 1938 map draws as Japan's own, is Manchukuo's again, under Emperor Puyi and Zhang
  Jinghui, with Jehol (Chengde and the rest of its prefecture north of the Great Wall, Chifeng) and the Bairin and Kailu banners the map leaves to China; Kwantung stays
  Japan's, the Japan–Manchukuo Protocol stands, Manchukuo has joined the Anti-Comintern Pact (February 1939) and
  fights at Khalkhin Gol beside the Kwantung Army. Iceland, sovereign since 1918 under Denmark's king, which ran its
  foreign affairs, is no longer drawn Danish: a neutral kingdom without an army, under Ásgeir Ásgeirsson in 1933 and
  Hermann Jónasson in 1939. The Spratlys, Philippine on every date after the war, are the Republic of China's from
  1950 to 1964 (Itu Aba, garrisoned 1946–50 and from 1956), the Philippines' in 1973 and 1979, and Vietnam's from
  1991, which has held the most of them since 1988.

- **A democracy always has a day for its next election.** The engine held the player's election only on the day the
  game master named; where it named none – at the start, or after a vote it reported without the next date – the
  country never voted again. Now a state that votes gets the day its constitution sets: a term after the last vote, or
  the next period where that day has passed; at the start, the date's own calendar (Britain's vote of November 1935,
  America's midterm of 1934). The terms follow the year: Britain's Commons seven years until the Parliament Act of 1911
  and five after, America's House two, Mexico's deputies two until 1934 and three since, Finland's three until 1954,
  Turkey's four in 2011–2017, Bolivia's five since 1997, and so on – every term with its source. A house follows
  the president's calendar and term only where it is elected with him (Russia's Duma keeps its own), America's
  president and House vote on the Tuesday after the first Monday of November, and a day the game master names further
  off than the house's term stands only where a law suspends the vote. A house elected apart from the president, or
  one the date's calendar does not list, counts from its real last vote on every start date: Russia's Duma of 2022
  votes on 20 September 2026 (elected 19 September 2021), France's Assembly in June 2022, South Korea's in April 2024 –
  98 houses on the twelve dates, each with its source. The countries the player does not lead count theirs the same
  way instead of by the dice (Ethiopia's House of 2022 votes in June 2026, Iraq's of 2014 on 30 April), and where the
  law sets the day by a rule it holds: Ukraine's Rada on the last Sunday of October of the fifth year of its powers
  (29 October 2023), Russia's Duma on the third Sunday of September, France on a Sunday. Where a law in force on the start date
  extended the house, its term runs to that law's day (Lebanon's chamber of 1972 to 30 June 1980), and where it set
  no end the game begins with elections suspended by law (Angola of 1999).

- **The right rulers carry the portraits on four start dates.** King Abdulaziz ibn Saud (1933 and 1950) no longer shows his son Saud, Pakistan
  in 1979 shows Zia-ul-Haq instead of Bangladesh's Ziaur Rahman, and North Yemen's Ali Abdullah Saleh has his own card (no
  portrait yet: a shadow, not the Saudi king). In Ethiopia in 1973 the emperor leads and his prime minister, Aklilu
  Habte-Wold, heads the government.
- **The American interior post is the police and security.** A player starting as the US minister of the interior is offered
  the Attorney General of the date (Merrick Garland in 2022), not the Secretary of the Interior, who looks after land and
  parks: those eight (Deb Haaland among them) and their two deputies now stand with the resources and industry post.
- **Island territories carry the right flag on every date.** Bermuda and the British Virgin Islands are British, the Cook Islands New Zealand's, French Polynesia French and Guam American on all twelve maps (the sources gave them to the United States, the Dutch or Denmark); the Gilbert Islands are British until 12 July 1979, then Kiribati; Palau is German in June 1914, Japan's in 1933 and 1939, a US trust territory in 1991 and its own country from 1994; the Spratlys are British in 1914 (the 1877 claim, as no tag stands for unclaimed), French in 1933 and Japanese in 1939; Saint-Pierre and Miquelon are French on every date, and Newfoundland, a dominion the 1914 source draws with Canada, stands under Britain in 1914, 1933 and 1939 (it has no tag of its own yet); on the 1914 map German New Guinea, the Carolines, Marianas, Marshalls, Nauru and Kiautschou are German again, while Saint Helena, São Tomé, Zanzibar and Liechtenstein (1914 and 1939) are no longer Germany's; and the small territories of 1991, 2014 and 2022 (the Falklands, Gibraltar, Jersey, Aruba, the Seychelles, Saint Helena, Micronesia and others) are no longer drawn with a neighbour; Goa and Dadra and Nagar Haveli are Portuguese and Puducherry French in 1914, 1933 and 1939 (they were drawn British), the Seychelles, Mauritius, the Comoros and Cape Verde belong to their colonial power there, and the Maldives, Mauritius, Nauru and the other small states already free by 1973 and 1979 stand as themselves; Macau is Portuguese on every date until its handover (1914, 1939 and 1991 drew it Chinese), and the north of Bhutan's Gasa district is Bhutan's, not Tibet's or China's; Norfolk Island is Australian on every date (1914, 1933 and 1939 drew it New Zealand's or French); in 1939 Malta is British and the Imam's Yemen its own kingdom (Aden British), in 1933 Kinmen and Matsu are Chinese, the British Cameroons are British in 1933, 1939 and 1950, and Spanish Sahara with the Tarfaya strip (until April 1958) is Spanish from 1914 to 1973 instead of French or Moroccan; Nauru is Australia's in 1933 and 1939 (its mandate administrator), Norfolk Island still British in June 1914, and the Guantánamo base American in 1914, 1933 and 1939; the desert margins of Al Jawf, Sa'dah and Marib are Yemen's in 1991, 2014 and 2022 (they were drawn Saudi); the border slivers of Laos, Namibia, Oman, the Emirates, Côte d'Ivoire, Mauritania, Guatemala, Colombia, Tanzania and Lake Malawi go to the state they belong to, and East Timor is its own state in 2014 and 2022; on the 1914, 1933 and 1939 maps the Falklands, Gibraltar, Jersey, Bahrain, Pitcairn and the other small territories drawn Spanish, French, Argentine or Venezuelan have their real owners, with Transjordan, Italian Somaliland, Portuguese Timor, Aruba and Sint Maarten corrected; in 1914 British Somaliland and Jubaland (west of the Juba river) are British and Gorizia and the south of Trentino Austrian, in 1933 and 1939 the Spanish zone of Morocco is Spanish, and in 1950 Fezzan and Ghadames are French; East Prussia's Warmia and Masuria are German in 1933 and 1939 (drawn Polish), Southern Dobruja Romanian and the Kwantung territory Japanese in 1914, and on 1 September 1939 Japan holds Beijing, Tianjin, Hebei, Shanghai and Jiangsu and part of nine more Chinese provinces, which stay China's; Hue and Quang Tri are South Vietnam's in 1957, 1964 and 1973 (the North holds only Vinh Linh in 1964 and the north and west of both in 1973), the PAIGC holds half of Portuguese Guinea in October 1973, and in December 1979 Turkey holds Northern Cyprus, which stays the Republic of Cyprus's; the Siachen Glacier is India's in 1991, 2014 and 2022, the Paralimni corner of Famagusta is the Republic of Cyprus's in 1991, 2014 and 2022, Armenia holds Karabakh and the seven districts in 2014 as in 1999, and in 1914 Corsica is French, Libya Italian, Kie-Ntem Spanish and the deserts of Syria, Jordan and Iraq Ottoman; Libya's army holds the Aouzou Strip of Chad in 1973, 1979 and 1991, Israel holds the Golan (the map's Quneitra) in 1991, 1999, 2014 and 2022 as it does in 1973 and 1979, and on 25 June 1950 the Viet Minh holds the countryside of Quang Nam, Quang Ngai, Binh Dinh, Phu Yen, Dong Thap and Ca Mau.
- **No one in the government is introduced as made up.** Asked to invent deputies where the record of a date is thin,
  the game master sometimes wrote it into their background ("A fictional career analyst, he …"). It is now asked to
  write the background as the person's life, and the engine drops the word from a deputy's background, a minister's
  line and a biography before the player sees them.
- **A minister owes the post to the party the record names.** Where a minister's line in the cabinet or their
  biography names a party of the government, "Owes the post to" shows that party, whatever its case in Russian or
  Ukrainian: Macedonia's Merie Rushani of 1999 owes science to the DPA, no longer to a party the dice picked. The
  dice still decide when no party of the government is named.
- **Traits read as traits.** A minister's or deputy's traits start with a small letter wherever they enter the
  game, from the game master's answers and from the prepared starts alike; names and abbreviations keep their
  capital ("Moscow-oriented", "Orthodox", "КГБ").
- **Party names keep their hyphen.** VMRO-DPMNE, TS-LKD, RPR-PARNAS and KP-PSL had a short dash in five prepared
  starts; coalitions of two bodies (SPS–JUL and the like) keep the dash.
- **The map's first frame is drawn at its real scale.** Names, dots and markers no longer show at a third of their
  size for a frame and then jump when the map opens: it takes its size from the browser's first report on it,
  before it paints, instead of measuring the page in an effect.
- **Power stations change hands whole in peace.** A union's heirs, a nation that secedes or a colony set free keep the
  plants on their land working; only land taken in a war loses some of them. Russia no longer starts 1992 short of
  electricity, a power cut costing it an eighth of its output.
- **Unrest moves alike whatever the turn's length.** A week's easing of unrest towards its causes, a third of a point, was
  rounded away every week, while on daily turns the dice now and then moved it a whole point; the rest is now carried
  to the next turn, so a week, seven days or twenty-eight turns of six hours move it alike. The push of a union's
  republics and of colonies and a union's outrage are kept finely enough that daily turns no longer lose them. Under
  held prices a shortage of goods and the queues are the same empty shelves, and unrest and a government's stability
  count them once.
- **An imported save never replaces a game.** A save file whose game is still on this device or in the cloud comes in
  beside it as a new game, under a new id and its name with "(copy)", the dice kept; the game played on since stays as
  it was. A game the player does not have, or has deleted, comes in as before.
- **A standing condition is news once.** On short turns the game master retold a state of things that stayed as it was
  – a road or a building still open, a curfew still in force – as each turn's news. It now reports such a condition
  on the turn it begins, changes or ends, and not again while it stays.
- **A peaceful secession is not a liberation.** Land a republic takes with it as it leaves its union, or as the union
  ends along its nations (the Union's republics, Montenegro in 2006), was told as "liberated" and counted among the
  provinces that changed hands at the front. The turn's report and the world's news now say the republic leaves with
  its land, under politics, the map marks it as a new border, and the fronts count it no more.
- **A partner that backs a war goes in on its own day.** A government a war plan counted on was listed among the
  attackers from the first shot, wherever it stood – Germany at war with Serbia from 28 July 1914. The war now opens
  with the planner and the partners that can strike the target that day: their land touches the target's and their
  means reach an attacker's mark (Slovakia beside Germany on Poland on 1 September 1939). Every other partner weighs its
  own plan to join: at once when it already fights the target's side, sooner when the target's allies enter or
  mobilise, or never if it backs off. Germany now joins the war on Serbia in August, after it is at war with Russia.

## [1.0.8-beta] — 2026-11-17

### Added
- **Turns of hours and days.** Four turns shorter than a week – an hour, six hours, a day and three
  days – sit before the week in the turn-length squares, so the August putsch no longer passes in
  one turn: the 19 August 1991 start now opens at 06:00, a day a turn. Dates show their hour
  wherever a game has one (the header, the turn's report, the chronicle – a card for each turn
  shorter than a day, with its hours – the saves list and the last game on the front page), and
  the game master is told the turn's hours and tells only what happens within them. A week cut into shorter turns
  comes out like one week's turn: limits and chances a turn has are a week's spread over the
  shorter turns, amounts a short turn would round away are rounded by the dice, and a dated event
  comes once on its day. On a phone the game's header shows the date in figures with the hour, and
  the turn on a line under it, so the hour is never cut. A figure the game master sets – growth, prices, jobs, a
  budget's lines, a plot's strength – moves toward his on a shorter turn by its part of a week, so six hours of a putsch
  no longer swing the Soviet economy as a week would. A cabinet plot grows on six-hour turns as it does over a week,
  and the intelligence service makes sure of one as soon. The demo's stand-in game master adds a week's troops and losses
  over a week of short turns, not on each of them. A war's line from him moves a province's front by its part of a week too:
  six hours take a twenty-eighth of a province at most, the holder's answer the same, and a province falls only when it is all
  but taken; an annexation or a republic's departure still passes at once.
  On a turn shorter than a week, an investigation, a purge, a reshuffle and courting one person can be made once in seven
  days, the hint saying when again; the world's incidents keep to a week's two over any seven days.
- **The Soviet Union and Yugoslavia break up republic by republic, and only reform can keep a
  smaller union.** In a game of 1991 the
  Soviet Union and Yugoslavia stood whole as long as the story never ended them, and broke up only
  when the game master wrote it. Now each republic has a movement of its own (engine/republics.ts):
  its nation's will to leave, which the centre's weakness feeds – a falling economy, unrest, a war,
  the republics already gone – and which the centre's course answers. Past 40 a republic claims
  sovereignty, past 70 it declares independence and leaves on its day, a month or three later.
  The core nation – Russia, Serbia – declares only once a tenth of the union's people have gone,
  sooner after the centre's force;
  when the largest nation leaves, the union ends and every republic takes its land. Saving the
  union is hard but real, and only by reform: a new union treaty or a confederation holds the
  moderate republics after months of talks, economic reform gives hope after half a year, and
  letting the most determined go lightens the rest; force holds a republic for a period at best and
  drives every other further. The computer's centre chooses the same way by its regime and its
  state. In the historical mode the republics lean toward history's days and the reforms push
  them back; in the free mode the movements' strength decides. A player who governs a republic
  may declare independence and goes on in it. Measured with a silent game master, month by month:
  a Soviet Union nobody saves ends in January 1992 (free mode), and between 19 December and
  19 January in the historical mode with the Baltic states gone in September and Ukraine in
  December; the confederation, reform and six republics let go keep it to the end of 1995 in both
  modes while the centre holds together – with order kept and the economy coming back the
  movements wear down – but a treaty binds only while the centre keeps its side: under a deep
  crisis from January 1993 (unrest 80, the economy falling 8% a year) Ukraine leaves in March and
  the union ends in May, under a lasting recession from mid-1992 in October 1993; force alone ends
  it in October 1991. The game master is told what each period brings, and the engine drops its
  own lines that take a republic out or end the union unless that republic has declared or left,
  the player's orders let it go, dissolve the union – «Распустить СССР» ends it at once, every
  republic with its land – or declare, or it is war; Yugoslavia in 1991 and Montenegro in 1999
  follow the same rules.
  - **A union with no land of its own is over, whatever its army holds.** A
    Soviet Union whose troops held three Ukrainian provinces when its
    republics took the last of its land lived on with no land, the player,
    2.4 million soldiers, the bomb and three wars. Now it ends: its wars with
    its own republics end with it and the land its army took goes back to
    them; its wars abroad, and what it holds in them, pass to the successor.
    A save left so is mended as it loads.
  - **The player's republic declares only by the player's orders.** However
    hard its people push, the engine no longer declares, signs or refuses for
    a republic the player governs; its orders may now sign the centre's offer
    too.
  - **Force hastens the end, as it was meant to.** In a live force campaign
    the core nation answered the bloodshed with a third of the outrage,
    waited, and the Union ended later than under a passive centre. Now the
    core nation takes the whole outrage – it is its own army and leaders the
    centre spends – and no longer waits for others to go once the outrage
    reaches 40. And when the largest nation left on the same day as another
    republic, only the other's land was split off and the union lived on
    without its core for two months; now it ends that day. Measured over four
    games: a force campaign ends the Union in two or three months, a passive
    centre in four or five, a single crackdown never later.
  - **No one leaves before the talks end.** A republic that declared as the
    centre's talks began left a fortnight before they ended, and the largest
    nation followed it out. Now a republic the whole offer could still win
    waits for the talks' end, its day set after them, as Ukraine's referendum
    came after the talks on the new union; then it signs or leaves by its
    people's push. The player's talks count from the day of the order, not
    from the end of the next turn. At the talks' end a republic weighs the
    offer by whether the centre can keep it – an offer from a centre in
    collapse is worth half – and one near the line signs or refuses by
    chance. Measured over sixteen games: a confederation, reform and the
    most determined let go hold the Union two years in about a third, the
    core's terms on top holding it a few months longer where it fails; a
    passive centre loses it in three to five months, force in two or three.
  - **The core nation's terms.** The player's centre may accept the largest
    nation's terms, as Yeltsin set them in 1991: its own budget and taxes,
    its laws first, its resources. They cost a quarter of the centre's
    revenue for as long as they stand – no figure of the game master's, no
    order to raise taxes and no budget takes the core's taxes back, and what
    the centre may not collect is never banked – and loosen its
    grip; while the centre holds together,
    sheds no blood and keeps most of its people, the core nation waits
    longer before it leaves, and a union without its second nation is still
    worth something to it. As the centre fails, uses force or loses its
    republics, the terms hold it less.
  - **A week before the coup is a real chance.** A game of 12 August 1991
    began as the 19th did: Ukraine at its full push declared in the first
    month whatever the centre did. Now a republic that history saw declare
    later stands below the bar at the start, unless its day was within a
    week – on the 19th the coup had put Ukraine five days from it.
  - **History's days end where the centre goes its own way.** In the
    historical mode a centre that offered a confederation, began the
    economic reform or accepted Russia's terms still lost its republics on
    history's days – Ukraine on 24 August even in a game of the 12th, with
    no coup. Now those days hold only while the centre keeps history's
    course; once it leaves it, each republic leaves or stays by its own push.
  - **The union's debt and gold go to its heirs.** A dead Soviet Union kept
    $438 billion of debt while Russia had none. Now an heir with half the
    heirs' output takes them all, as Russia took the Soviet debt and assets
    abroad by the «zero option»; otherwise they are divided by output, as
    Yugoslavia's were.
  - **A republic inside its union says so in the top bar.** A republic the
    player governs showed a GDP of $50 million and an army of a thousand
    while the union still held its land; now the bar reads that it is a
    republic of the union, with no budget or army of its own until it
    leaves.
- Support the author on the author's Ko-fi page (ko-fi.com/gulfoftrump). A card of its own – a heading, why support helps and a Ko-fi button – sits in About, above the footer of every site page, under the front page's dates and in Settings; in the app its cross hides it until the next launch, and it never appears on a game's own screen. Plain links stay: a heart in the header of every screen but a game's (not on phones, beside the title), a question in Questions and answers, the site's footer, one line on the download page, GitHub's Sponsor button on the repository (`.github/FUNDING.yml`) and a section in the README. A click on the site counts as `support_click` in GA4 with its place. A donation unlocks nothing in the game – no badge or perk – and play on the player's own plan stays free.
- **The demo website's second round of pages: the dates, the updates, the
  press kit.** `/dates` lists the twelve dates over their scenes, each with
  its key countries, an order to try and both starts, and every date's page
  goes back to it in its breadcrumb. `/updates` gives every version out in a
  few words, newest first, from the roadmap; `/updates/1.0.8` sums up this
  version in nine points, dated by the roadmap when it is released.
  `/press` holds the game in a paragraph and at length with a copy button,
  the facts, screenshots and the emblem at full size, the game's pages and
  accounts, and whom to write. All in each language, in the footer, the
  sitemap (36 pages, 108 addresses) and llms.txt, with an `ItemList`, an
  `Article` or the page's own markup (`i18n/datesPage.ts`,
  `i18n/updates.ts`, `i18n/pressPage.ts`).
- **On a phone, the way to the computer.** A touch screen sees, by the
  Store and the installer, a card to send the download page's link to the
  computer – through the phone's share sheet or copied – counted as
  `handoff` in GA4 (`components/PhoneHandoff.tsx`).
- **IndexNow for Bing and Yandex.** `npm run indexnow` sends the live
  sitemap's addresses once a release is out, with the key file the site
  serves (`scripts/indexnow.mjs`, docs/seo.md).
- **How to play, the download and the questions: pages of their own.**
  `/how-to-play` walks through a first game in six steps with the game's
  screenshots, orders that work and tips; `/download` gives the Microsoft
  Store, the installer and itch.io, what to do after installing, what the
  game needs, other ways (the source, the demo) and the questions asked
  before installing; `/faq` folds twenty-one questions in four groups – the
  front page's, playing, the AI game master, installing. In each language,
  linked from the footer and the front page, in the sitemap and llms.txt,
  each a `WebPage` with its breadcrumb and the `FAQPage` of its questions.
  The four prose pages share one shape and one layout (`i18n/infoPage.ts`,
  `i18n/infoPages.ts`, `components/about/InfoPage.tsx`), and a question
  opened on the questions page counts as `faq_open` in GA4.
- **The site's pictures of the game in the page's language.** How to play,
  the front page and the game's markup show the Russian and Ukrainian
  interface on their pages, not the English one: `scripts/screens.mjs` now
  writes the site's pictures in every language (`public/screens/<locale>/`,
  `lib/screens.ts`). On a phone, steps without pictures stand in one column.
- **How the AI game master works: a page of its own.** `/ai-game-master`, in
  each language: a turn in four steps, and the questions a visitor asks –
  what the game master does, who decides what really happens (the engine),
  why ChatGPT on the player's own plan, what is sent and to whom, whether it
  can be wrong, what the demo shows – each answered in its first sentence,
  with the game's facts and the way to the Store. In the footer, the
  sitemap and llms.txt, with a `WebPage` and the `FAQPage` of its questions
  (`i18n/aiMaster.ts`).
- **The demo website says what the game is in one sentence, everywhere, and
  welcomes AI search engines.** The sentence the owner approved opens About,
  the front page's first answer, the game's structured data, llms.txt and
  the README, and About shows the game's facts in a few lines (dates, map,
  a turn, the game master, platforms, languages, price, version) from one
  list the tests check against the dates and the maps (`lib/facts.ts`).
  `/llms.txt` and `/llms-full.txt` give AI assistants the site's text in
  every language (`lib/llms.ts`); `robots.txt` names OpenAI's, Perplexity's,
  Google's, Anthropic's and Common Crawl's crawlers as welcome. A date's page
  is tied to the site and the game in its structured data, and the game's
  own YouTube, TikTok and Instagram accounts are named there.
- **The demo's funnel counts more steps in GA4**: a game begun from a date
  (`game_begin`), the third and tenth turns (`turn_reached`) and the "Play
  for real" block seen (`real_view`), beside the clicks, the tutorial and
  the first turn (docs/analytics.md).
- Intelligence under fog of war: the service keeps a network in each country it works in – built where its chief sends it, by directives and by an order to strengthen it, worn by the police, and sometimes uncovered with its agents arrested. Each foreign figure – army, output, support, stability – is a report kept as learned, with its date and sources (the press, agents, intercepts, satellites, allies), marked confirmed, one source or stale in the country's card. A government at war with the player feeds false figures through the agents; they are believed until a second source or an order to check the reports exposes them.
- **Technology without a tree.** A breakthrough was a date on a list: the
  day a direction's year of technology passed the year history made it, it
  was made, in the order history made them. Now it is found where knowledge,
  the neighbouring fields, money and need come together
  (`engine/technology.ts`) – about when history made it, not on its day.
  - **Within reach, by chance.** A breakthrough comes within reach three
    years of knowledge before its own year and has a chance every turn,
    rising as its field closes on it. The fields it draws on must be near it
    too (radar wants signals and physics, not gunnery alone; each field a
    year behind costs a tenth), the field's money and the minister count, a
    war hastens what armies need and a siege what a cut-off economy needs,
    and what another country already has is twice as easy to make again,
    and easier with every year. The same game throws the same dice; another
    game finds self-loading rifles two years earlier or a year later.
  - **Early, late, from abroad.** Found ahead of its time, a breakthrough
    carries its field half the way to it. Not found when the field's
    knowledge has passed it, the field's effect waits at its year – weapons,
    output, harvests are read at that year – and is all there the day the
    thing is found. Three years after the world has it, it is taken over
    from abroad.
  - **The world keeps its own knowledge.** Each country that matters is
    ahead of the pace it began at or behind it as its army's and industry's
    money moves (the cube root of the ratio, as the player's money counts;
    slower far ahead, helped by what the world publishes when behind), with
    what its strategies lean on: catching up leans on industry, the bomb on
    the strategic field. Its factories build weapons at the year its
    military knowledge has reached, and its output follows its industry's.
  - **Firsts.** The first in the world to make each breakthrough is
    whoever was ready and lucky among the great powers and the largest
    economies, and the report says who; in the historical mode it is
    history's maker on history's day (the first satellite is Moscow's, in
    October 1957). The player's own first is marked as one.
  - **An invention of one's own.** The government may order something
    invented that is on no list: the game master names it and the direction
    it belongs to (`arms.invention`), and the engine decides – the field
    must have a tenth of the money, keep up with the world, wait for
    nothing and have made no such invention in two years; then the dice, by
    what the field's money buys. Made, it gives the field some months of
    knowledge at once; not made, the report says why.
  - **The science panel shows what is close**: under each direction the
    next breakthrough, its chance within a year, what it lacks (which field
    is behind it and by how much, thin money), what hastens it and who has
    it already; and when the field waits. The list of breakthroughs marks
    firsts in the world, what was taken over and from whom, and inventions
    of the government's own.
- **National strategies: what a country is after for decades, and what it
  does about it.** A government's course was its own and changed with it;
  nothing said that France wanted Alsace back under every cabinet, or Russia
  the Straits open to it under tsars and commissars. Each country that
  matters now holds up to three strategies that outlast its governments
  (`engine/strategy.ts`, `engine/strategyRules.ts`), in the order of what it
  will pay most for: one thing to reach, one line to keep, one way to live.
  - **Three kinds, not one bar.** A line – neutrality, an empire, a rival
    in check, a following, the straits open, survival, needing nobody – is
    kept by being held and is never done: it holds, is under threat or is
    failing. A goal – lost land, kin under another state, a neighbour's
    land, a coast, catching up with the rich (income per head against six
    tenths of the leading power's) – ends when it is reached. A project – a
    nation under one flag, the bomb – goes by stages: forces, then the great
    power behind the other half, then the taking; reactor, material, device,
    test.
  - **They drive what the state does.** The government moves money for a
    strategy taken up in play – to the army or to industry, out of what it
    spends on its people and of what its 'other' line has above its upkeep,
    spending as a whole unchanged – and gives it back when the strategy
    ends; one held since before the game is in the scenario's books
    already, and its end is a peace dividend. A project over a sea lays down
    ships (the yards get more of the arms money); the bomb as a strategy
    hastens the atomic work. The rival held in check and the great power
    behind a goal look the more hostile, so allies are sought against them;
    an aim at a country's land alarms that country. And war plans go by
    them: none while a project still gathers its forces (China of 1950 has
    no fleet to cross the strait with), more where the target is the goal,
    less for every strategy that wants peace.
  - **They pull against each other.** A state that wants land and wants
    peace to grow goes to war the less readily the higher the second
    stands; the army's money and industry's are shared by place. Two no
    state holds at once – staying out of the world's quarrels and holding a
    rival in check – are never held together.
  - **A chain of decisions.** What was done for each is kept under it in
    order – money moved, ships laid down, a stage reached, a crisis opened,
    a climb-down, a war, aid short of war, an ally found, a trial of
    strength, a pact in the way – shown in the country's card and told in
    the report where it is the strategy's own decision.
  - **Leaving one costs.** A change of regime drops what the new state
    would not choose, for nothing: the revolution was the price. A
    government that gives a strategy up pays in support and firmness, twice
    as much for a line of ten years as for a new one; one reached pays
    back. A line failing for two years is given up; neutrality lost in a
    war already on costs nothing more.
  - **The player chooses its own.** In its country's card, "Long-term
    goals": take one up from what its world allows, put one first, give one
    up – told beforehand what that costs in unrest and the elites' loyalty.
    The engine measures the player's and keeps their steps; the player's
    budget stays the player's.
  - **Read off the world, with a short table of history.** A nation in two
    states, a claim, no coast, an income far behind, an atomic programme, a
    rival great power, a siege, a hostile great power and no ally. History's
    own, where the map cannot say: the Straits (three provinces, free
    passage or control – not "a coast"), Serbia's South Slavs under the
    Habsburgs, Vienna and the Porte fighting to stay whole, American
    neutrality, German autarky and the East, France against Germany in
    1939, Tehran and Pyongyang seeing to themselves first.
  - The foreign course of another country shows what of this is between it
    and the player; the game master is told all of it and sets none.
- **A roadmap page.** `/roadmap`, in English, Russian and Ukrainian, draws
  the game's versions as one metro line: each version a station with its
  date, its main features as smaller stations by name only, green where
  they are out, ochre for the version being made and dashed crimson for
  what is planned (on a phone the line runs straight down). The footer of
  every public page and the header beside About link to it, and the
  sitemap lists it. Its versions live in `src/i18n/roadmap.ts`.
- **What the fighting cost, in the turn's report.** The engine counted every
  war's dead, wounded and prisoners turn by turn and kept them in the war's
  record and on the army tab, but the report of the turn said nothing: a
  player of Egypt in October 1973 read a month of war without a line of
  Egypt's losses or Israel's. The report now has one line for each war the
  player fights – its own side exactly, the enemy's as intelligence
  estimates it, the same figures the army tab shows – and for the three
  bloodiest wars elsewhere, where a side lost a thousand dead.
- **The demo website, lighter and closed tighter.** A page now asks for the
  game master's connection once, shared by all its screens, instead of
  three or four times; the demo, whose answer never changes, does not ask
  at all, nor for the plan's usage – so no function runs on its host for
  either. The demo sends a Content-Security-Policy (its own origin, Google
  Analytics, the voice's runtime and models), takes a game's request only
  from its own pages and only up to 4.4 MB, just under what its host takes
  at all. Its pages send a game gzipped, about a tenth of its size, and it
  reads up to 16 MB unpacked: a 1991 game some six hundred turns long (a
  larger one is told to continue in the app; the server still takes a
  plain body, and locally a body stays plain). It counts its
  funnel in Google Analytics: clicks on the download and the Store, a
  tutorial started on a first visit or by its link, and a game's first
  turn (docs/analytics.md). `NEXT_PUBLIC_GA_ID` is in `.env.example`.
- **Anyone can be repressed by name.** The engine's cases reached only the
  people on its lists – ministers, deputies, party and protest leaders,
  generals; anyone else was left to the game master, who would not have
  Yeltsin arrested. Now the leader of a republic inside the state or of a
  rising against it is taken by surname, and any person by their full name
  (Politics has a field for it). Such a leader has a guard of their own,
  the stronger the less the army will move for the state. A new measure, a
  killing outside the law, asks no court; an attempt that fails is known
  and costs the government. Courts stop less under a state of emergency
  and nothing under martial law. A special operation to seize, carry off
  or kill a named person is decided the same way, once, and ends with what
  came of it (engine/repressions.ts).
- **The people out of play.** The engine keeps who was arrested,
  imprisoned, driven abroad, executed, killed or removed from office – by
  its own cases, by every minister's leaving, and by what the story itself
  reports in a new "fates" field – and tells the game master each turn.
  Nobody on the record is given a post or a government again until freed:
  such an appointment or new leader is dropped, and whoever is taken
  leaves the ministry, the party's lead and the command of an army with it
  (the plotters of August 1991, arrested on the first turn, no longer
  govern on the eighth; a chief of staff shot in November no longer holds
  the line in December). The story may free those it took; the engine's
  only by the government's order (engine/fates.ts).
- **A crowd in the street is the engine's.** Breaking a protest up, mass
  arrests, sending the army and opening fire are decided by the engine:
  the force told to may refuse – the more the less loyal it is, the graver
  the order, the larger the crowd and the more the country is with it –
  and an army that will not shoot may go over. Carried out, the crowd is
  broken as far as the measure reaches, with its dead, wounded and
  detained counted (some dozens of five thousand, hundreds to thousands of
  a great crowd), and the price follows; a shooting is a crime on the
  record. The protest's card has "Open fire" and "Mass arrests".
- **Elections by how a country votes.** A parliament is no longer shared
  out by the parties' support everywhere; the engine counts its seats by
  how its members are chosen (engine/elections.ts). A house of one official
  list (the Soviet Union, the Reich after 1933, China) is all the ruling
  bloc's and a vote for it changes nothing; one the rulers appoint is all
  theirs. In districts (the United States, Britain, France, India) the party
  ahead in a district takes its seat: every district leans its own way, the
  same at every election of a game, so safe seats stay safe, the swing ones
  decide, a lead of three points in votes is some 54% of the seats, and a
  small party spread over the country wins next to nothing. Party lists
  share seats in proportion above the threshold (Weimar, Italy, Israel);
  mixed houses are half districts, half lists (Russia from 1993, Ukraine,
  Japan from 1994). A managed vote also carries the districts the ruling
  party would have lost narrowly. Which country votes how is a table by
  years; the game master's word is taken for a country it does not list,
  and a ruling party's regime makes any house one of one list. Politics
  shows how the house is chosen.
- **A president elected apart from the house.** In a presidential republic
  (the United States, most of Latin America, France since 1962, Russia and
  Ukraine since 1991) the president's election decides who governs, on a
  day of its own, in one round or two as the country votes: in a second
  round the beaten candidates' voters go to whichever finalist stands
  nearer their ideas. The engine counts it before the turn is written and
  the game master is told the count to narrate (engine/presidency.ts). An
  election of the house there changes its seats only – a president can face
  a house the opposition holds, and no longer falls with a lost midterm.
  Politics shows both days.
- **Deputies who stop obeying.** In a house of one list or of the rulers'
  pick the members are the elites: they vote as one while the elites are
  loyal and their own minds when that loyalty is gone, as the Supreme Soviet
  of 1991 did. Its non-party members vote with the bloc.
- **A parliament can be called again.** Where no parliament sits, a
  government now has a button for it in Politics: the dissolved house comes
  back under its name and at its size (a dissolution now remembers both),
  filled as the country now chooses one, and the next turn's game master is
  told to show how the country takes it. An opposition cannot call one.
- **A special operation under way can be changed.** The pencil beside an
  operation opens it in the form: its name, target, goal, means, timing and
  secrecy can be rewritten, and it stays the same operation of the same
  ministry from the same day. The game master carries it on as it reads now
  and is told the day its terms changed.
- **Google Analytics on the demo website.** The demo counts its visits with
  Google Analytics 4 – the pages opened, where visitors came from, country,
  device – until a visitor turns it off: a bar at the foot of its public
  pages says so on the first visit, with a button to turn it off, and
  Settings switches it later. Visitors in the EU, the EEA, the UK and
  Switzerland (told by the browser's time zone, and by Consent Mode's region
  defaults on Google's side) are asked first and counted only after a yes.
  Ads and Google signals stay off, no id of the visitor's is sent, and a no
  stops it and deletes its cookies. Never in the Windows app or a local
  game, and not without `NEXT_PUBLIC_GA_ID` (docs/analytics.md). The privacy
  policy says so in all three languages.
- **The demo site's pages for search engines.** A date's page now tells
  its day before the map loads: who leads the date's main countries, the
  wars under way, what history did next (from the date's own plans), three
  orders a player might give, and the questions a newcomer asks, answered
  with the date's facts. A date's two starts link to each other, and the
  date pages, About and Privacy end with a footer listing the twelve dates.
  The front page's heading says what the game is, About's names the game,
  and About counts twelve turning points, not eight. Date pages carry titles
  aimed at the game (“1914: The Shot at Sarajevo – strategy for any
  country”, shortened where a search engine would cut them), the demo
  notice is kept out of search snippets, and the header's Back link has
  text a crawler reads.
- **The Soviet government of 1933 with its faces.** Litvinov (foreign
  affairs), Menzhinsky and Yagoda (the OGPU), Artuzov and Berzin
  (intelligence), Grinko (finance), Ordzhonikidze and Kuibyshev (industry,
  the Gosplan), Kalmanovich (the State Bank) and Alksnis (the air force) are
  among the game's people, painted from free pictures; Poskrebyshev,
  Kalinin, Molotov, Voroshilov and Karpinsky hold their posts on the date
  too. Bryukhanov (finance until 1930) and Fersman (the mineralogist, among
  the famous of 1933), named by a game master, are known with their
  portraits.
- **The governments of 1933, 1957, 1973 and 1979 with their faces.** The
  four dates had their leaders and little else; now the ministers, chiefs
  of staff, heads of intelligence and central bankers of the great powers
  and of the countries at the heart of each date are among the game's
  people – 97 new ones (75 painted from free pictures) and 195 known ones
  given their posts on these
  dates, from Hindenburg's Germany and Hoover's last weeks in 1933 to the
  Chilean junta, the Saudi oil ministry and the Yom Kippur cabinets of
  1973 and Khomeini's Iran in 1979. A player who starts as a minister or a
  general on these dates finds who held the post. The data now says which
  post a person held on which date, so someone who served on several dates
  in different posts is never shown in the wrong one.
- **Long lists a few at a time.** The foreign policy and army tabs drew
  every war, crisis, bloc, letter, formation and front change at once, and
  slowed the game down in a long war. Now they show the first few and a
  button for more.
- **Launch sites of your own.** The sites history opened after your start
  date – Baikonur, Plesetsk and Vostochny for the Soviet Union of 1950 –
  no longer open in your land by themselves: you build your own, as many
  as two hundred, several in one province if you like. The space panel
  builds one with a click – a province you hold, the cost, two years to
  open – and the orders can build up to twenty a turn. Computer
  governments keep history's sites.
- **People who react.** People only fled a war when the game master said
  so. Now they leave a country that gives them reason to: unrest past hope
  or a deep slump sends up to one in a hundred a year to the richest open
  country that takes them – at peace, where people vote, a third richer per
  head, a neighbour likelier – as far as the exit law lets them (a closed
  border lets three in a hundred of them out, a permit three in ten) and the
  era: mass emigration before 1914, quotas and closed borders until the
  1960s, an open world since the 1990s. Of the men called up to a war that
  has lost its will, up to a third stay away – fewer with the enemy at home,
  under a police state or martial law, none in a volunteer army – and the
  army is short of them; some flee to a neighbour at peace. The emigrants
  leave by age and sex, young workers and their families, the evaders young
  men. A heavy war leaves its mark on a generation: a new war's losses weigh
  more there, and land lost and not regained is wanted back – France's lost
  generation and Germany after Versailles in 1939, the Soviet people after
  1945, the Vietnam and Afghan syndromes, Armenia after 2020. The society
  tab shows who leaves and why and the generations of your wars, the army
  tab the men who did not report.
- **The human cost of war.** The engine counted the soldiers taken
  prisoner and forgot them. Now they are held by the enemies who took them
  and treated each captor's way: by the Geneva rules where people vote,
  harshly elsewhere, and as history had it while the regime of the date
  holds – Germany starving the Soviet prisoners and keeping the rules for
  the British, Japan's camps, North Korea's – or as your orders set it.
  One prisoner in a hundred dies in a year of decent captivity, six in a
  harsh camp, three in ten in a brutal one, and the dead leave their
  country's people. Only a decent captor reports the names: the families
  of the others have no word, and the missing weigh on the war at home as
  the dead do. The world learns of the camps and trusts their keeper less.
  Two governments at war exchange batches of prisoners now and then – sooner
  through a mediator, all for all under a truce, never where one side kills
  the other's men – and you exchange by order as many as both sides hold.
  A peace sends them home at the captor's pace: weeks, or years from a
  harsh camp. A state funeral, a day of mourning, a memorial or medals for
  the fallen rally the country for some months, only for dead not honoured
  before. The army's losses tab shows each war's prisoners, ours and
  theirs. An old save's prisoners are read from its wars (save step 57).
- **The world's memory.** The game master read only the last twelve
  headlines and four turns in full: a war of three years ago, the land a
  country lost or the pact broken to start it were gone from every later
  answer. Now the engine keeps the game's major events – wars and who began
  them, peaces and their terms, land ceded, a treaty broken by an attack on
  an ally or a partner, blocs formed, joined, left or dissolved, successful
  coups, new states, capitulations – and the claims land ceded leaves while
  the winner holds it. The story and the world are told the latest of
  them; a government answering a letter, its own part (Moscow remembers
  who broke the pact). An old save reads them from its chronicle (save
  step 56).
- **The story of a turn as it is written.** The report waited for the
  whole story stage – the headline, the narrative and the verdicts – while
  the waiting screen counted characters. Now it opens as soon as the
  headline is written and the narrative fills in as the game master
  writes it, with a mark that the story is still being written; the
  verdicts and the checked text come when the stage lands, and nothing of
  the draft reaches the game. Closed meanwhile, the report stays closed
  until the story is in. The offline game master's story is written at a
  model's pace when the stand-in's stages are slowed for development
  (`GOT_MOCK_STAGE_MS`).
- **Mediation you can see.** A mediator – a great power or a bloc's leader
  both sides trust, standing by neither – already brought crisis talks
  about and made the other side readier to accept, unseen. Now, when talks
  that would defuse a crisis open or a government at war asks for peace,
  the mediator is named with its envoy (its foreign minister of the date,
  while still in office: Gromyko for the Soviet Union in 1964, Kissinger
  for America in 1973) and the city of the conference (its seat, by the
  year: Rio until 1960, Brasília after; Nanjing, Chongqing, Beijing). The
  news tells the envoy's shuttles, the conference and the accord signed
  there; the crisis and war cards in the Foreign tab show who mediates; the
  game master is told. The player's own talks and peace stay the player's.
- **Mediators found where history had them.** A mediator had to be trusted
  at 10 or more by both sides, which almost no one ever was: none turned up
  in two years of 1964 or 1999. Now a great power needs to be a friend of
  one side and distrusted by neither (Moscow at Tashkent, Washington at
  Camp David), with an eye on the quarrel – a tie of its own to a side, or a
  side's to it – so a far-off power stays out; the neutrals of the date
  (Switzerland, Sweden, Austria, Finland and the rest) offer their good
  offices where they keep such a tie, worth more than their size; among
  equals the one that knows both sides better is chosen, no longer the
  first by name. In 1964 the Soviet Union is India's friend and China
  estranged from it, as after 1962, so Moscow brokers between India and
  Pakistan. Awaits the next world statistics run.
- **Aid to countries at war.** Aid was only the arms the givers of an
  aggression case sent its victim. Now it is a line of its own, from one
  government to a country at war against an enemy: money into the
  receiver's reserves, paid outside the giver's budget, and arms from the
  giver's stores (the oldest first), sent every turn while the war lasts.
  The player begins, changes or stops aid by order (up to 5% of the
  economy a year in money and in arms). Computer governments give to their
  allies, to friends in their own part of the world and, if they are great
  powers, against a rival; they drop it when the war ends, when trouble at
  home or a cooled friendship turns them away, or when the treasury is
  empty. All aid to one country stays within 30% of its economy a year. A
  new line is remembered by the receiver and taken ill by its enemy. A
  year into 2022 America sends Ukraine about $54bn a year, Britain about
  $7bn and Poland $2bn; in 1979 the Soviet Union arms Vietnam and
  Ethiopia. The war card in the Foreign tab lists who aids whom, how much a
  year and how much has gone; the game master knows it too.

### Changed
- **Next.js 16.4.6.** The framework moves up from 16.4.2 for advisory GHSA-mfr8-8qww-v76h (information disclosure when a `'use cache'` function is called through `unstable_cache()`); the game never used that cache.
- **Who stands at the brink on a date's first day is the date's own.** A
  republic starts at the push of a declaration only where the start names it –
  on 19 August 1991 Estonia, Latvia, Ukraine and Moldova; on the eve of 12 August
  none – rather than by a window of seven days that held Moldova back by one.
- **A new protest starts in proportion.** Its first crowd is at most a tenth of
  the country's restless people – twice that where protesters were killed as it
  began – however large the game master wrote it; it grows from there as any
  protest does. Abroad, a protest led by an actor the game keeps as a country –
  a republic inside its union, a movement – starts as organised as a party's.
- **A state sport system's legacy follows the fall of the party's rule.**
  It used to begin in 1990 whatever happened. Now Hungary freed in 1975
  keeps its coaches and schools from 1975, and a Poland the party never ruled
  in a game of 1939 has none in 1995.
- **Neutrality that began or ended on history's day now depends on the
  world.** These days apply in the historical mode only. Austria's
  neutrality of 1955 comes while the four powers of the State Treaty are at
  peace with each other. Moldova's, Turkmenistan's and Serbia's need a state
  standing on its own. Turkey gives its neutrality up in 1945 only while
  Germany still fights. In the free mode a state neutral on the start date
  stays so until a war or an alliance; one that was not never becomes so.
- **History's wars can be stopped.** In the historical mode a war of
  history's – Barbarossa, Pearl Harbor, the Six-Day War – used to be held to
  its day whatever happened: nothing could stop it before then, or even
  delay it. It is still held against the world as history had it. But what
  changed since it entered play now counts:
  - the player mediating, or in talks with the planner;
  - the balance turning against the planner;
  - a bomb its target did not have;
  - the planner's trust in its target growing.
  A war of a later date no longer enters play between close friends.
  Without the player, a 1939 game runs to August 1941 exactly as before.
- **History's joint projects need partners at one.** In the historical mode
  the Manhattan Project, Concorde, Druzhba and the others no longer open on
  history's day whatever the world is like. A partner at war with the lead,
  sanctioning it or sanctioned by it, distrusting it or in a quarrel with it
  stays out; with fewer than two left the action waits and is asked again
  each turn until history's last day has passed. Opened late, it takes
  history's length of time from then. A project is built as far as its
  members pay: a member deep in debt pays nothing, and one at war pays less
  by the share of its people the war has reached.
- **How planned an economy is comes from its date and from what governments
  do.** Each date has a table of its planned economies
  (`src/engine/scenarios/planned.ts`), and the game moves it from there:
  - a government's market course frees part of its plan;
  - a union's reform frees part of the union's, as before;
  - the player's economic law decides for the player;
  - republics that leave a union take its plan as it stands.
  It used to be read from the words of a government's name and the year,
  which got several countries wrong:
  - the Soviet Union of August 1991 ("a federal union in crisis") and its
    republics had no plan, so its reform freed no prices;
  - Germany of 1939 and Singapore counted as Soviet plans;
  - North Korea and Cuba lost theirs after 1992.
  Wages are flat where the plan holds half the economy or more. A reform
  that frees the whole Soviet plan at once sends prices from 90% to some
  450% a year in a month when no government fights them.
- **Runaway prices bite by their order of magnitude.** 60% and 2,500% a
  year were the same crisis. Now a crisis of prices weighs more the higher
  they run – half as much again at 160% a year, twice at 500%, at most two
  and a half times – in unrest, in stability and in the floor under unrest.
  Growth is capped at −3% a year at 100% inflation and −7% at 1,000%, and a
  union's centre weakens on past 90%, up to two fifths at 900%. A union's
  reform no longer weakens its centre by a flat amount for half a year: its
  first cost is the prices it frees.
- **Inflation, jobs, unrest and support move by their causes, not by the game
  master's word.** Inflation, unemployment,
  the country's unrest, a party's support and a protest's support and
  organisation were whatever the game master wrote: in a live game he took a
  Soviet Union's inflation from 90% to 215% and its unrest from 56 to 75 in
  four months, and so ended it. Now the engine counts each from its causes,
  as it counts growth, and his figure moves it only within a band:
  - **Prices** follow the deficit and how it is paid – printed money reaching
    prices as far as they are free – imports cut off by war or sanctions,
    shortages and prices freed from a plan, which jump at once. Once the
    causes go, prices calm within months, however he holds them, and never
    all at once; hyperinflation stays possible where the presses run. A
    freeing jumps as far as the plan really drops: a reform frees part of a
    mixed economy's planned share too, and frees nothing of a market's –
    nor does it then shake the turn's other figures as a shock.
  - **Jobs** stay within a few points of what growth, the draft and the men
    sent home make of them.
  - **Unrest, a party's support and a protest's** move by a step at most –
    about nine points a month, twenty a year; a vote's results still set
    the parties on an election's day, and the crises' floors still hold the
    unrest up. A new protest starts with no more people behind it than are
    restless, a step more – twice that where protesters were killed – and
    loosely organised unless a party of the country leads it.
  - **Unrest heads for its causes.** The level the kind of state, the
    government's support, land lost and the crises of the economy, the
    supply, the war and the street hold it at – the same that steers a
    foreign government's stability – and at a union's centre less as its
    nations settle, signed to a treaty or let go. The game master's figure
    rises to it by a step and past it only on a shock, eases toward it when
    above, and calms it no more than a step below it: a reforming Soviet
    Union's unrest no longer climbs from 64 to 77 while its inflation falls.
  - **A real shock still jumps.** A coup, a massacre, a nuclear strike, the
    capital lost, prices freed or the leader's death widen the band threefold
    for that turn.
- **The game master can no longer give the player land, a peace or a nuclear
  strike for nothing.** The game master could hand the player
  a country, a peace or a nuclear strike for free. Now:
  - **Land needs a cause.** The player annexes what its side holds, what a dictated
    peace gives it, its own client's land, or what a government agrees to give by a
    treaty in this turn's letters – never a great power whole. A line in the answer
    alone takes nothing: Canada does not become American by decree. One province
    outside a war passes between any two governments only within the taker's reach
    and with the giver's word, or from a small country to a far stronger neighbour.
  - **A peace needs the enemy.** Asked for peace, the enemy answers by how the war
    goes and its will to fight: Germany in September 1939 refuses Poland, and the war
    goes on. Giving in is always possible – a capitulation the enemy takes at once,
    keeping the land it holds; the allies may fight on – except in the tutorial's
    written weeks, whose story has Ukraine fight on. The one who began the war
    counts as ahead until it falls behind on the map: Germany no longer takes a
    white peace a week into its invasion.
  - **A separate peace is the two sides' alone.** Poland's peace with Germany
    ended Britain's and France's war with Germany too. Now the player leaves the
    war while its allies fight on, and only the land between them goes back; a
    player that fights alone makes peace with the enemy's whole side.
  - **A nuclear strike on an ally ends the alliance.** The victim and its allies
    react as victims – full sanctions and the atrocity remembered in full – not as
    the striker's friends. At home a first strike costs by the regime: in a
    democracy the elites and the generals turn, the governing party loses to the
    opposition and a plot against the government rises; an autocracy loses little;
    an answer to a strike on the country costs a fraction, and the world's outrage
    halves.
  - **The broken taboo.** After the bomb is used in war, every atomic power draws
    its lines lower, holds back less and fears the answer less; the effect halves
    every five years. The nuclear red lines of a war now say so: the day it broke,
    how much lower the lines are and how much weaker the restraint. A strike
    destroys twice the share of a city's output that it kills of its people, as
    at Hiroshima, not one and a half times.
  - **The plots against the bomb and the crimes in the player's language.** The
    report's lines on them – discovered, foiled, succeeded, faded – read in
    English; now in Russian, Ukrainian or English like the panel.
  - **Mass crimes cost by their size.** A crime's weight stopped at 300,000 dead:
    a genocide of millions cost the world's trust no more and drew at most three
    partial sanctions. Past 300,000 each doubling of the dead now weighs as much
    again, so a million dead weighs about as a nuclear strike on a city. The
    sanctions follow the whole crime so far: more governments the graver it is,
    and past about half a million dead full sanctions, the limited governments
    joining the democracies; an international court indicts a long campaign once
    its total is grave enough. At home the price grows with the crime too – half
    for a crackdown on one city, about twice at a million dead – and by the
    regime: a democracy's people, elites and army turn hard and its officials
    and generals plot, openly, towards a fall; under a police state fear keeps
    the people's support, while the elites and the army lose faith faster the
    larger the toll, as the officers did in 1937. Under any regime the dead,
    the prisoners and the deported take their labour from the economy.
- A game opens and answers each change faster, on a phone above all: the country's crises read the people's provision off the economy already counted rather than counting the world's again (a third of the time they took), the figures walk the map's six thousand provinces without building a pair for each, a map's shores decode only the coast, the strategies the government may take up are worked out when their list is opened rather than at every drawing of the card, and the coup risk once for the state. Every figure the same.
- A map opens faster: merging its 25,000 towns with the cities takes a quarter of the time it did (numbers for cells, nothing built per town but the town), the list unchanged.
- **A date's page and a new game open sooner, on a phone above all.** On a phone slowed four times, the date page's blocking time fell from 6.4 to 2.9 seconds and its longest freeze from 3.4 to 1.4; a new game's, from 5.6 to 3.8 seconds, and the game no longer jumps as it opens. The date page asks for its map and cities with the page itself; the map, the country list, the card and "Play as" no longer wait for the people of the date, whose portraits and lists fill in a moment later; the game's code, and the code that makes a new game, are fetched while the player chooses (the page's first scripts went from about 1.1 to 0.9 MB compressed); the front page leaves that code to the tutorial, which fetches it with its map on a first visit, and the checks of a save and the file export to the moment a game is opened, copied, renamed, downloaded or brought in, fetched while the page is idle in the app, and on the demo as a played game is pointed at, touched or focused (its first scripts, 1.0 to 0.44 MB compressed; on a phone its longest freeze, 0.93 to 0.34 seconds). The country card comes with the page itself: its name, government and leader at once, its figures a moment later in the room kept for them, and the map's first picture follows the card rather than holding it up, so the page's largest picture is there from its first paint (on a computer, 1.1–1.3 seconds back to 0.2). "Play as" shows its spinner at once and hands the game to its page in memory, written as the page loads. The map draws its first picture at the country, not the whole world first; towns load once the map is zoomed in far enough to show them, and the close-up layers are built when wanted or when the browser is idle; colours, country labels and place lookups are remembered rather than worked out again. A game begun from /ru or /uk no longer downloads the English strings.
- A new game counts its world sooner: each country's ages are fitted with the survival curve worked out once per try rather than once per age band, a name in plain Latin or Cyrillic letters is split into words without the full Unicode pass, each language's date formats are built once, a colony's land is remembered per map, and a map's shores are decoded only when first asked for. Every figure the same.
- **The game's top bar never cuts a figure in half.** Where the bar is short of room it drops details in five steps – the figures' names, the tension's name, the turn changes and side figures, then GDP's – and a figure that still does not fit whole fades until the row is scrolled to it (GDP never does). The bar keeps one height whatever it shows.
- **The demo website moves to thegulfoftrump.com.** Canonical links,
  hreflang, link cards, the structured data, the sitemap and `robots.txt`
  give the new address, and the privacy policy names it in every language.
  `www.thegulfoftrump.com` and the old `gulfoftrump.vercel.app` redirect
  to it permanently, keeping the page, so old links still work
  (`constants/app.ts`, `i18n/privacy.ts`, `docs/seo.md`).
- **A Russian or Ukrainian browser opens the page in its language at
  once.** The bare pages are English on the server and were redrawn in
  the player's language once they opened: an English flash, and on a
  phone the front page's text grew a line and pushed the picture down
  (layout shift 0.18). A player who chose Russian or Ukrainian, or chose
  nothing in a browser that speaks one, is now sent from a page with a
  twin in every language (the front page, a date, About, Privacy, the
  roadmap) to that language's address before anything is drawn, without
  a step in the history. A player who chose English stays at the bare
  address; search engines and link previews stay too, so
  canonical and hreflang are as they were (`components/ThemeController.tsx`,
  `lib/bots.ts`, `lib/localePath.ts`).
- **The map draws in a fraction of the time.** Its 6,300 provinces were
  drawn by streaming every point through d3's clipping, resampling and
  projection, with each shared border decoded twice, once per side: seconds
  of a phone's main thread on every page with the map. The new
  `components/map/geometry.ts` projects and writes each border of the map
  file once and joins them into provinces, borders, a country's outline
  and the pieces its name is placed by, the same text d3 gave (a test
  compares them to the character), and keeps the drawing for every map
  opened from the same file, so a game opened from its date draws at once.
  On the demo, Lighthouse on a phone: a date's blocking time 11.2 s -> 7.7
  s and its largest paint 8.5 s -> 4.3 s, a played game's blocking time
  17.6 s -> 12.2 s, the tutorial a first visit opens 18.0 s -> 14.6 s; a
  date on a desktop 2.3 s -> 1.3 s.
- **A pact of non-aggression holds a war back, and does not outlive one.**
  Only a military alliance stopped a government from planning a war on its
  partner: Germany of 1939, with the East as its aim, could plan the attack
  on Moscow a week after signing with it. A pact now bars such a plan for
  its first year and a half and leaves a quarter of the usual rate while it
  stands (`relations.ts` `pactBrake`; history's own plans keep their
  dates), and a war between two of its members ends it (`endPactsAtWar`).
- **The website as Lighthouse measures it.** Lighthouse over the demo's
  front page, a date, the roadmap and a played game, on a phone and on a
  desktop, found what follows, now put right. Every page's footer named
  the twelve dates by loading all their worlds; it reads their names alone
  (`engine/scenarios/titles.ts`, where the scenarios take them too), so the
  roadmap, About and Privacy start with about 200 KB less script. The
  paper every page paints first is fetched with the page rather than when
  the stylesheet asks for it; a date's flags load as they come into view;
  zod no longer trips the demo's Content-Security-Policy by trying eval.
  The tutorial's ring and card move without shifting the page (a played
  game's layout shift 0.19–0.33 before, 0.002 after). Grey text in the
  light theme reaches 4.5:1, the economy bar's figures are named by what
  they show, the footer's links are targets a finger can hit, and a date's
  chosen start is captioned in ink rather than orange. Accessibility now
  scores 96–100 and best practices 96–100 on every page measured.
- **The browser fetches one language, not three.** Every interface string
  in English, Russian and Ukrainian travelled to the browser in one script
  of 875 KB, two thirds of it never read. Each language is now a file of
  its own (`src/i18n/messages/`), and the browser fetches the one it shows –
  221 KB of English, 324 of Russian or 319 of Ukrainian – and another only
  when the player picks it; until that arrives the page reads in the last
  one. The server and the tests hold all three (`src/i18n/tables.ts`; the
  bundler puts `tables.browser.ts` in its place for the browser).
- **A nuclear strike the orders give by name is the engine's from the first
  word.** The strike was carried out only if the game master put it in its
  answer, and the story was written before the engine counted anything: on
  ChatGPT a strike on New York was "about 55 thousand dead" in the story
  beside the engine's 491 thousand, and an American and British answer on
  Moscow was told that the engine never made. Now an order that says to
  strike and names whom – a country, a city, a land, in any of the three
  languages, with the number of warheads it gives – is read by the engine
  itself before the turn is written and carried out whatever the game
  master writes or leaves out; the story is given it as a fact: the toll
  as the engine counts it, the war it opens, and the answer in kind the
  dice cast, or that there is none. The order is marked carried out. An
  order that only threatens, prepares or sets a condition, or names
  nobody, is the game master's to judge as before (engine/atom.ts
  `castStrikes`).
- Orders of one turn are judged together and in their order, and what is
  the government's own to do is done: the game master is told that an
  earlier order of the turn (a war declared, a ban lifted) stands when a
  later one is judged, and that granting independence, ceding a province,
  calling an election or lifting the government's own ban needs nobody's
  consent. From games where a strike was refused "for want of a war" beside
  the order that declared it, independence for Chechnya failed because "the
  republics did not consent", and Crimea could not be given away because
  "the West did not agree".
- The game master is told not to run ahead of the engine: a war, a country
  entering one or a bloc among other governments that has not reached
  action has not happened, though real history has it on those dates, and a
  colony comes free in the story only when the engine's line of the period
  says so (from games where Zambia's independence and Iraq's entry into the
  war of 1973 were told a turn early and again by the engine).
- **Portraits in AVIF.** The 6,172 painted portraits and shadows are AVIF
  at quality 40 instead of WebP: 21.3 MB in place of 39.9 MB, the same
  256×320 pictures. The painter writes AVIF from now on
  (scripts/portraits.mjs); the scenes and the author's portrait stay WebP.
- **People counted as each language writes them.** The report mixed "1k"
  and "429k" with the top bar's «250 тыс.»: in Russian and Ukrainian the
  chronicle now says «1 тыс.», «429 тыс.», «1,2 млн».
- **The orders box stays open.** While a question to a minister or the
  opening description was being written – up to two minutes – the box was
  closed. Only the turn being played closes it now; what is written waits
  in the box, is added once the request is back, and is kept when the
  panel is closed and opened again.
- **The offline game master knows a war.** Its headline for a country at
  war is no longer "A quiet period".
- **Forces obey by their numbers.** The game master is told to read whether
  the army and the police obey from their loyalty and from the engine's own
  cast, not from what history's units did.
- **The author's tips come now and then.** A tip used to take turns with
  every quote of the waiting screens; it now comes about one line in
  seven, by chance and never twice in a row. The tips that were out of
  date are rewritten (twenty orders, twelve dates, how the forces refuse),
  and ten new ones tell of the elections, the repressions and the union's
  end.
- **«В Украине», not «на Украине».** The game master is told to write
  «в Украине», «в Украину», «из Украины» in Russian (and «в Україні» in
  Ukrainian), and its text is put right as it streams, the way long dashes
  are shortened. Only the preposition of place changes: «напала на Украину»,
  «давление на Украину», «лежит на Украине» and «снять с Украины санкции»
  stay as they are (engine/wording.ts). The 1933 date's story and one of
  its suggested orders say «в Украине» too.
- **The people data travels once.** The seven thousand people the game
  knows by name (1.7 MB) were built into the scripts: into the first script
  of every page, the home page's included, and into each group of the
  server's routes – eight copies in the desktop app's server. They are now
  one file, `public/data/people.json`, that the server reads from disk and
  the browser fetches once when a game or a new game opens; the home page
  no longer carries the engine behind a new game.
- **History's truces on their days, and the Winter War on its.** In the
  historical mode of 1939 the Winter War came on time in one game of six:
  the Soviet Union often refused Japan's truce at Khalkhin Gol, so with
  Japan's army in its Far East it began no new war, and elsewhere its
  threats against Finland ran too slowly to reach the brink by 30 November.
  Now history's peace is offered on its day and taken, as its wars begin on
  theirs, and a war of history's still at its threats a mobilisation and a
  month before its day mobilises then.
- **The Great War on its days, and armies where they can be supplied.** In
  the historical mode of 1914 the general war never came: Austria-Hungary
  struck Serbia weeks late, Russia joined in December, France and Britain
  only in 1915, and there was no Western front. Now history's wars begin on
  their days – Serbia on 28 July, Russia on 1 August, France on 3 August,
  Belgium and Britain on 4 August – and the later entries of Japan, Turkey,
  Italy, Bulgaria, Romania and America are held to theirs. A country's army
  is also spread over its fronts by how much of it can be supplied at each,
  so a front it reaches only across a sea the enemy commands takes less of
  it. A colony's garrison is no longer the home army: a colony across the
  sea takes one share of what the ships carry from the capital, however
  long its border, where Germany's and France's African borders drew much
  of their armies. And an ally with no front in a theatre sends less there
  the more front it holds of its own: Germany no longer sends a quarter of
  its army to Serbia. Serbia no longer falls in the spring of 1915.
- **The staffs' main effort.** A country at war on several fronts spread its
  army over them by how much could be supplied at each. Now a date's war
  plans put its weight on one: in 1914 Germany's in the west, through
  Belgium, with one army to hold East Prussia (Schlieffen's plan), and
  Austria-Hungary's against Russia, with Serbia held by a smaller group
  (Conrad's), until the opening campaigns are over. A front of the main
  effort takes three times the share of the others.
- **General mobilisation.** A government the engine plays called up its
  reserves only once the enemy stood on its soil, so the powers of 1914
  fought their opening campaigns with their peacetime armies – Germany with
  0.8 million in August, where history's had 3.8. Now a country at war
  calls up its trained reserves to stand against the armies at its door,
  twice over, the nearer the more, within the era's mobilisation – a month
  in 1914, three and a half in 2022 – so the call-ups of neighbours answer
  each other. The reserves come from its own soil, not its
  colonies, and are fewer where fewer can read: Russia's 1914 call-up is
  larger than Germany's but not the double its numbers would give. Britain
  and America, whose enemy cannot march in, and a great power against a
  small neighbour fight with the army they have.
- **Wars that no longer end too soon by terms.** The Sino-Japanese war of
  1939 ended in 1940 or 1941 and the Russo-Ukrainian war in 2023 or 2024,
  each by a peace of weariness that left everything where it was. Now:
  - *A peace on the line.* A side that holds more of its enemy's land than
    the enemy holds of its own and asks for peace keeps what it holds –
    before, its gains went back. A people with the will to win that land
    back refuses such a peace; one worn down or broken signs.
  - *Land a people will not sign away.* A government with a firm claim on
    its enemy's land – China's on Manchuria and the coast, Ukraine's on
    Crimea and the Donbas, France's on Alsace-Lorraine in 1914, or land it
    ceded and has not won back – neither asks for nor grants a peace that
    leaves that land with the enemy while its people will fight. Weariness
    wears the will down, so a long war still ends.
- **History's booms and hollows in the start's pyramids.** The pyramids a
  game opens with were smooth but for the wars' scars. Now they carry the
  post-war baby boom (America's and the Dominions', Western Europe's, West
  Germany's later one and the pill's kink after it), Japan's dankai of
  1947–49, the year of the Fire Horse and the dankai's children, Korea's
  boom and its collapse of births, China's boom after the famine, its echo
  and the one-child years, Iran's boom after the revolution, Romania's
  under the decree of 1967, and the 1980s' in Poland and the Soviet lands –
  each from the year it happened. The shares under 15 and over 65 stay
  history's own: the scars and booms shape each group from within, so a
  war's lost births no longer shrink the share of children the UN counts.
  Korea in 2022 opens with its fifty-year-olds a quarter more numerous than
  its thirty-year-olds, as the UN counts them.
- **War decisions that read whom a treaty is aimed at, who is busy, and
  the sea.** Three gaps the world statistics showed:
  - *Treaties and guarantees aimed at one power.* A military treaty or a
    guardian's word can be aimed at some powers alone and binds against
    their attack only: the Serbo-Greek treaty of 1913 against Bulgaria
    (Greece stays out when Austria attacks Serbia), the Dual Alliance
    against Russia, the Little Entente against Hungary and Bulgaria, the
    Polish–Romanian alliance against the Soviet Union, the Sino-Soviet
    treaty of 1950 against Japan and America, France's eastern alliances
    of the 1930s, Mussolini's word to Austria against Germany – and the
    British and French guarantee of Poland in 1939 against Germany, so a
    Soviet invasion calls neither of them. A pledge a great power gives a
    victim after an aggression is aimed at that aggressor (and at the next
    who attacks there). Such a treaty neither deters nor calls its members
    against anyone else, and the game master reads the aim among a
    government's aims.
  - *A supporter at war elsewhere.* A backer or patron already fighting a
    war in which neither side of the crisis takes part spares it only part
    of its strength, as a planner already did – Russia, at war with
    Ukraine, weighs half behind Armenia against Azerbaijan, and a great
    power's guarantee weighs as much less.
  - *The fleet at the brink of a war across the sea.* The ships that carry
    an army and the command of the sea against the target's fleet (an
    equal fleet or better is enough) now hold a planner back at the brink
    on their own, however great its strength on land: a navy stripped
    away makes such a war rare, not a few points less likely.
- **The cloud copy of a game saved apart from play.** Every lever moved or
  minister appointed rewrote the whole save – megabytes of JSON – in
  Supabase and ran through the project's Disk IO budget. The browser's copy
  is still written at every change; the cloud's when the player leaves the
  game, hides or closes the tab, or presses **Save to cloud** in Settings
  (Account), which also tells what waits to be sent and when the last copy
  went. The saves list reads only the table's own columns (no name read out
  of every state), and opening a game fetches the cloud's state only when
  it is newer than this device's – a device that played on past it sends
  its copy with the next save. A game kept only in the cloud shows its
  country and year in the list until it is opened.
- **The parliament's half ring flat again.** The seats and the factions'
  wedges are drawn in flat colours with clean seams, as before they were
  painted in oil; the parties' circles keep their paint.
- **Weapons counted by generation.** Each kind of weapon was one stock
  with an average "level", shown as "level 2/6": new ones blended into the
  old, and the whole stock seemed to move up together. Now every stock is
  counted by the generations in service – in 1950 the Soviet Union has
  24,500 wartime medium tanks (T-34-85) beside 10,500 interwar ones, Russia
  in 2022 a minority of its newest tanks beside the third generation and a
  few older ones. A start takes the mix that served on the day (a poor army
  a generation behind). Factories build a new generation once it is reached
  – the player's from the year its research gets there – turning over to it
  in a few years; what serves stays as it is until it retires, the oldest
  first, or is lost; arms given from stores are the oldest. In battle each
  generation weighs more than the one before, measured against what the era
  had in service. The Army tab lists each kind by generation with its
  numbers and the weapons that stood for it (MiG-15, T-34-85, M1 Abrams,
  S-300), and what the factories build now; the game master reads the same.
  Older saves are counted by generation from their average level (save
  step 54).

### Fixed
- **A nuclear power's heartland is not conquered.** A computer government at war with a nuclear-armed state takes no
  more of that state's own land once losing it would bring the state to a nuclear test; it holds what it has and takes the
  peace offered. Limited wars still happen – India and Pakistan no longer fight their way into each other's heartland
  and then trade strikes for years.
- **Restraint after the bomb is used.** Between computer governments an answer in kind is held back by the era's taboo as
  a first strike is, and matches what it answers – a strike at the front for a strike at the front, cities only for
  cities. After any nuclear strike both sides seek a truce within weeks, unless the enemy holds their capital or most of
  their land; the truce leads to peace, and nobody strikes again while a truce or a peace is being asked for.
- **Hold means hold.** A side whose troops hold in a province can lose ground there but never gains it: a lodgement on
  the hold no longer creeps forward on chance until the province changes hands.
- **Frozen lines under the nuclear shadow.** A war deterrence holds back, or one between two nuclear powers, whose line has
  not moved for three months goes to a ceasefire within weeks unless the enemy holds a capital; under it the armies stop
  bleeding and nobody climbs towards the bomb – as 1965, 1971 and Kargil ended and the Line of Control froze.
- **Incidents go to war only within reach.** An incident becomes a war plan only between neighbours by land or sea, or for
  a great power whose ships carry an army that far: Croatia no longer marches on Pakistan.
- **A few hours of unrest no longer move history's days.** The republics of 1991 read how weak the centre has been over
  the last month, not in one turn: the putsch's unrest of a few hours leaves Estonia's declaration on 20 August and Latvia's
  on the 21st, while a crisis that lasts still brings every later day forward – and the day a computer's centre lets a
  republic go.
- **The front page fits a phone.** The row of year chips over your saved games scrolls sideways in its own
  box instead of widening the page, and the chosen year stays in view; a saved game's card fits the screen –
  a long name or date ends in an ellipsis and the play button always shows whole.
- **The Great War comes on its day again.** A war history holds to its day no longer fades because the war it counted on began: Germany's war with Russia, France's ally, cost its plan against France nothing, and its part beside Austria-Hungary on Serbia only a slice. The balance is weighed on the sides as they stood when the plan entered play; a war elsewhere still draws strength by its size, and a new ally of either side still counts.
- **A strike's line says which Norfolk.** A town the map keeps as a province of its own is named with the state or region around it – «Norfolk, Nebraska», not «Norfolk» alone.
- **A start on the putsch's morning keeps history's days.** On 19 August 1991 the republics no longer all declare in the first turn – Estonia, Latvia, Ukraine, Moldova and Macedonia did within its six hours. History's days are now reckoned from the centre's weakness on the game's first day where it was already weaker than history's, so each republic declares on its day, moved only by how much weaker or stronger the centre grew since; until that day its people's own push stays short of a declaration, though the anger the centre's force stirs can still bring it forward. On turns shorter than a day every dated event – history's days, elections, the Games, a term's end – now belongs to the first turn that covers part of its day, once, whatever the length of the turns before and after; a game's first day stays the start's. In the historical mode the computer's centre lets a republic go no earlier than history's day of its leaving, and its strength moves history's days only earlier, never later; a union whose largest nation leaves last and alone now ends, its debt with the heir.
- **A turn stage that never ends is given up.** A stage stuck anywhere but the model's own answer kept its connection alive and the player waiting – one hung for some twenty minutes until the page was reloaded. The game server now ends any request to the game master after 13 minutes and the game after 14, with the usual "took too long" message and a retry.
- **One reform is counted once.** When you play a union and the same act both writes your economic law as mixed and begins the union's economic reform, the two no longer multiply: the economy stays 40% planned instead of 16%, prices free up by the reform's share and no more, and the republics take 40% at the union's end.
- **Only a people's own movement organises its protest.** A protest abroad is organised from its first turn when it is led by a republic of the country's union, its civil war's rebels, the nation of its land or a movement holding its land – named in Russian, Ukrainian or English. A foreign government named as its leader no longer makes it so.
- **History's wars are held back only by what changed.** A war history holds to its day now counts trouble at home, its economy's pain (sanctions, inflation, a slump) and a bloc it shares with the target only as far as they rose since the war entered play – not the troubles history itself overcame.
- **Twin parties made one keep power and looks.** Where an old save held a party twice under one name, the merged party now keeps the higher standing of the two (a ruling twin without seats no longer drops it to the opposition), and the emblem, picture and colour you gave either twin stay with it.
- **No nuclear strike the player never ordered.** Words for a kind of place – «по городу», «в штате», "city", "state" – no longer match a province by name (a strike order "on the city" hit Taiwan's «Города центрального подчинения»). An order that names no government lets the game master strike only an enemy already at war with the player. The game server rebuilds a stale map index too, so a city named in an order (Norfolk, Virginia) is found on the 1950 map. Strike lines in the turn report read without case endings in all three languages.
- **A union's heirs no longer default the day it ends.** The republics woke with the stub economies they kept while dormant, so the union's debt landed on output near zero: every heir defaulted, printed money and Russia's prices ran at +280–680% a year beside the centre's +123%. Now a republic that wakes takes the union's prices, growth, jobless rate and budget lines in proportion to its output, and the debt and gold are split after that, by real output.
- A union's debt and gold no longer vanish at its end when its heirs have no
  output yet or the successor has no economy: the successor, or the heir with
  the most people that has one, takes them; with none, the union keeps them.
- **Mending an old save splits only a union of republics.** A state that
  took over its predecessor's land in one move – an Ottoman Empire that
  became Turkey – is no longer read as a union that broke up.
- **A party an old save held twice is one again.** Some saves begun before
  the short dashes held «X — Y» with its seats and «X – Y» without. Loading
  such a save now merges them: the party with seats keeps them and its
  status, and takes the other's support. The record's mentions of the other
  point to it.
- **A nuclear strike on a city falls on that city, and the report says which.**
  A strike "on Norfolk" fell on the province of Nebraska called Norfolk, named
  after its town of 24,000, and not on the naval port of a million in
  Virginia, which the map knew only as a city inside Virginia Beach's
  province. Every city on the map's list now belongs to the province it lies
  in, so an order can name any of them, in English, Russian or Ukrainian.
  Among cities of one name, the one with more people is meant unless the
  order names its state or country: "Norfolk, Nebraska" is the town, "Norfolk
  Island" the island. A city named with its state is struck alone, not the
  state around it as well ("London, Kentucky"). The game master's line and
  the turn's report name the city and its province: "Norfolk, Virginia".
- **What Supabase's Security Advisor found.** No role the API serves may call
  the sign-up trigger's function, and the opt-in stats take rows only within
  limits: each row gets the database's own id and time, whatever was sent,
  and a copy of the game may send at most 120 rows a minute, everyone
  together 600 – far above the game's own traffic. A refused batch is
  dropped, as before (`supabase/migrations/20261116000000_advisor.sql`; it
  has to be applied to the live project by hand).
- **A game's actions on the front page say when they did not work.**
  Renaming, copying, downloading or bringing in a game fetches its code at the
  first click; when that download fails (the network dropped, or the site was
  updated under an open tab), a dialog says so, with a button to reload the
  page, where nothing happened before and a file brought in read as "not a
  save". A played game (the app's examples, the demo's games to watch) whose
  code does not come says the same, not "try again". A game in the list that
  cannot be read or written (one kept only in the cloud, with no connection)
  says that instead. A dialog closed gives the focus back to what had it, so
  the rename box is under the keyboard again, and every dialog is named by its
  title for screen readers.
- **A game deleted without a connection stays deleted.** Its cloud copy came
  back with the next list, as if the delete had not happened. Now the delete
  is kept on the device for the signed-in account (read from the session the
  browser keeps, before the cloud is asked, so a page closed while it waits
  keeps it too), the game stays out of the list and of old links, and the
  cloud's copy goes with the next list, send or return of the connection. The
  confirm dialog closes as soon as the game is gone from the device; when the
  cloud has not taken the delete within a few seconds, a dialog says its copy
  there goes later, and Settings counts it as waiting. A delete waiting this
  way goes only with its own account's session; any delete leaves a copy
  another device has played on since; and an upload still on its way, a turn
  another tab had not sent yet, leaving the game in a tab that still had it
  open, or a list read just before the delete no longer brings the game back.
  Signed out, a delete stays this device's own, online or not.
- **Four kings read the right way round in Russian and Ukrainian.** Peter I and Alexander I Karađorđević, Peter II and Nicholas I of Montenegro were named with the number first – «I Карагеоргиевич Пётр» – on the 1914 date's card and in the game; now «Пётр I Карагеоргиевич», «Петро I Карагеоргійович» and the rest, with the backward aliases (and «Первый Пётр») gone and a test that no name in the index starts with its regnal number.
- **Whole words in the game's tab rail.** «Внутренняя политика» broke as
  «Внутрення/я» where the browser has no hyphenation dictionary – the
  desktop app among them; the labels now break only between words, with
  the 4 px the buttons kept for padding. The covert operations' ministries
  («Внутренние дела») had the same break.
- **Decimals in the game's language.** Interest a year read «1.4%» beside
  «73,7%»; party support, election shares, trade partners, risks, resource
  output, landing odds and the turn report's figures now take the decimal
  comma in Russian and Ukrainian, whatever the computer's own language.
- **The game's tab in the player's language.** A Russian game's tab and
  window bar read "Gulf of Trump – alternate-history strategy with an AI game
  master": the game's address is the same in every language, so the server
  wrote English. It now names the game as its header does – «Сербия · Gulf
  of Trump» – and the settings and sign-in pages are "Gulf of Trump" alone.
- **A save file brought back in is the one that opens.** Importing an
  older file of a game already in the cloud, played on since, opened the
  cloud's newer copy instead and then saved it over the file, so the import
  was lost without a word. An imported file now counts as saved
  the moment it is imported: it opens, and it goes to the cloud with the
  game's next save.
- **Old saves are mended as they load.** A game whose union came apart
  under the old rule – the whole Soviet Union given to Russia in one line,
  the army, the bomb and the seat at the United Nations left with a state
  that no longer existed, the player in exile from it – gets the republics
  their land back, where nothing touched it since, and the Union's army by
  people, the bomb and the seats abroad to Russia; the player goes on in
  Russia. Land Russia took in a later turn stays Russian. Long dashes left
  in a save become short ones, and a party written with either dash is one
  party, no longer two. The first governments of the colonies that become
  states read in Russian and Ukrainian (Махмуд аль-Мунтасир, not "PM Mahmud
  al-Muntasir"): seventy-seven of their leaders were added to the people
  the game knows.
- **The Soviet Union's end, told by the story, takes the player on into
  Russia.** When the Union ended in the turn its government fell – as it did
  with Gorbachev's resignation – the fall was counted first, and the player
  stayed in a Union with no land, an army of a thousand and the whole Soviet
  debt. The Union's end now comes first: the game goes on in the successor.
  A republic that leaves alone takes its share of the Union's army with its
  land – Ukraine had kept none from its independence on – so the army comes
  out the same whether the Union ends in one line or republic by republic –
  also when the game master gives a republic its land province by province
  (from a live game: Ukraine and the Baltic states came free with no
  soldiers, and Russia took 2.19 million of the army at the end instead of
  1.74), or part of its land first and the rest on a later turn, and a
  union whose every province is given away that way ends as in one line; and a republic with land of its own reads as an independent
  one, no longer "Union republic of the USSR".
- **The space programme has a name in the cabinet.** Its empty seat showed
  "post.space" and the advisers' strip "advisor.short.space", in every
  language; now "Space", «Космос». A test names every seat in each language.
- **The site's pictures are taken again.** `scripts/screens.mjs` had fallen
  behind the game: the map's modes now unfold from the dock on a hover, a
  front's hatching can cover the province it clicked, and the armies' close
  view is for the Store alone.
- **The map's size is told as it is: about 6,300 provinces.** The front
  page, About, the README and the Store text still said 2,700, the standard
  map's count from before every era moved to its finer map on 29 October;
  the README also said nine dates where there are twelve.
- A lasting peace with the country a war was begun over ends that war while its guns are silent and nothing is held across the line: from a long game of 1939, the German-Polish war stayed on the panel under its truce after the peace with Poland, Britain and France still in it.
- A protectorate dictated to an enemy the player's side holds too little of to set up a government is a treaty that disarms and binds it, not a peace dropped: Denmark's war stayed open under a story of a protectorate. The game master is told how a protectorate and a ceded province go into the terms, and that a peace it tells is a peace it gives.
- An order to withdraw from an enemy the player holds no land of stops the fighting there as any whole withdrawal does: Norway's war stayed open thirteen months after "all troops withdrawn".
- A country's alliance talks read against the power it fears – "Belgium (threat: Germany): alliance talks" – not as talks with it in the middle of their war.
- The headline speaks for the player's side: "Oslo lost" no longer follows an order to take Oslo.
- **Emigrants are counted once.** "Ukraine: 2 thousand fled – to the United
  States" stood in a report beside the engine's own "2 thousand emigrated –
  to the United States": the game master, told of the engine's emigration,
  reported it again as refugees. A story's flight to the country the
  engine's emigration goes to, of about as many people (up to three times),
  is that emigration told again and is dropped; its dead stay, and a war's
  flight of millions is kept (`exodus.ts` `withoutEmigrants`).
- **Historical regions in an order, land an army only holds, and an arrow
  for "to".** "From Western Ukraine", "from Galicia and Volhynia" named no
  land of the state's while Poland's east was occupied and not yet its own
  – the same provinces by their cities' names were found; "Прибалтика →
  Сибирь" had no "to" in it and emptied Siberia; East Prussia and the
  Sudetenland were no names at all; and "from Western Ukraine … to Siberia
  and the Urals", with Western Ukraine not held, took the people from
  Siberia. Now (`whereabouts.ts`): people are taken from land the state
  holds, its own or occupied (never land still fought over), and sent into
  its own; an arrow reads as "to"; a source that names somebody else's land
  is no source, and the destination is never taken for it; and the regions
  history knows by name are in the dictionary with what they open into –
  Volhynia (two oblasts, not one), Bukovina, Bessarabia between the Prut
  and the Dniester, East Prussia, the Sudetenland, Silesia, Transylvania,
  Manchuria, Alsace and Lorraine, Karelia – for deportations, strikes and
  army orders alike.
- **An order against the dead goes to no court.** "Khasbulatov is dead and
  cannot take the post" stood beside "the order to shoot him was blocked by
  the courts": the record knew him by his full name and the order by his
  surname, so a case was opened. The record is read by the surname and the
  first name's initial where the names are written differently
  (`people.ts` `likelySame`), and the game master is told that the order
  came too late – no court, prosecutor or service had a say.
- **No vote is put off for a war that is over.** The dice for a period are
  cast on the world as it finds it: a country whose war ended within the
  period was still reported as "election postponed – a war on its soil".
  The postponement is checked again on the world the period left; at peace,
  the vote is held within three months (`abroad.ts`).
- **The panel says when the plan's limit is reached.** With the ChatGPT
  plan's allowance for apps used up the connection still read "ChatGPT
  connected", green, until a turn failed. The status now carries the last
  word of the limit (`/api/ai/status`), and the panel reads "ChatGPT
  connected – the plan's limit for apps is reached", amber, with the time of
  the reset below it or that ChatGPT did not say; the first answer that
  comes clears it.
- **What the logic audit of 13 November found, of the first and second
  rank.** A truce no longer becomes a war again by the calendar: when its
  date comes with nobody having broken it, it is carried a year on, and the
  answer may break one only as a war is begun – the player's by its order,
  another's by a plan. The map's cities bear their Russian and Ukrainian
  names (from `cities.json`, on the server and in the browser alike), so a
  strike "по Варшаве" finds Warsaw; and a city is a name – written with a
  capital or after a word of place – not a common word a town also bears.
  A deportation's ceiling holds over twelve months, however many orders
  give it. The freed are kept two years of the calendar. A colony's hunger
  is its own, read on its own fields; a metropole's ships from its colonies
  are stopped by a blockade, not by others' sanctions; and land far over
  the sea is a colony from the first day in either mode, so Germany of 1914
  no longer eats from Cameroon. A whole country passes in peace only to a
  stronger government within reach, and the same line written province by
  province is held to the same rule. A withdrawal brings a ceasefire only
  where nothing is left to fight over; where the player's allies fight on,
  the player leaves the war, and where the enemy holds the player's own
  land the war goes on. A yes to an invitation into an alliance is weighed
  by the engine; a war that ends in the turn tells its last period's
  losses; and the table of tilled land was checked against the FAO's
  figures (seven of its thirty-two values moved a little).
- **A strike falls on the city named, not on the country named as the
  reason.** "A strike on Warsaw, to frighten Germany" struck Berlin, and "on
  Paris, in answer to American arms for Ukraine" struck Kyiv: a country's
  provinces outweighed the one city by their number. The target is now read
  before the reason, a city named is the target, and a land is one only
  where no city is named. Found by the logic audit of 13 November
  (`docs/audits/2026-11-13-logic.md`), with two slips of the days before: a
  withdrawal reads only the land after "from" ("back from the border with
  Ukraine" leaves nothing), and the check on the player's own wars binds
  only a player who governs.
- **A country does not vanish by a line of the answer, and the player's
  war needs the player's order.** From the audit of 10 November. A whole
  country handed to another government by treaty passed unchecked; between
  other governments it now passes in peace only to a stronger one, and
  never a great power – the Baltic states into the Soviet Union, not the
  Soviet Union into Estonia. A war between the two, land already held, a
  state being born, a union coming apart and the player's own treaties
  stay causes of their own. And a war the answer opens with the player as
  the attacker is kept only when an order of the turn or a directive under
  way asks for one – names whom it attacks, a place of theirs, or orders
  fighting at all.
- **A yes in a letter does not take a country to war.** A government that
  answered "agree" to the player – the game master's word, and one talked
  round in a letter says yes to anything – could at once join the player's
  war or military bloc. Whether it would go so far is now the engine's to
  weigh: trust and the treaties it has with the player for it, tension,
  broken relations and a treaty with those it would have to fight against,
  and the dice of the turn (`standsBy` in `engine/intentions.ts`). And an
  agreement at a meeting binds whom it names, not everyone at the table.
- **Taipei does not return to the United Nations as a new state.** Once
  Beijing had China's seat, the rule that admits new states could take
  Taiwan back in – one turn in twelve, the very month it lost the seat.
- **Invented leaders stop sharing a name.** Three games gave their
  underground leaders Voronin, Vorontsov and Voronov: a game master asked to
  make someone up reaches for the same few names. An opposition leader the
  player did not name now gets a surname beginning with a letter that falls
  by the game's own seed, so no two games name alike.
- **Three things a long game showed** (fifteen turns of 1991 on ChatGPT).
  A cabinet has eight ministries and more, and the list of their words was
  held to six: the answer was cut on thirteen turns of fifteen. Every
  ministry may now have its word, and the game master is told that a short
  text is 300 characters at most. Someone freed is told to the game master
  as free for two years of turns ("PEOPLE FREE AGAIN"): a vice-president
  released and reinstated on the fourth turn "remained under arrest" on the
  seventh, the record having dropped him without a word of his freedom. And
  an order to withdraw the troops from another country's land is the
  engine's to carry out (`engine/withdrawal.ts`): the provinces the order
  names go back to their owner at the period's end, whatever the story says
  – after a truce and an order to leave Kazakhstan, its people were still
  "dying under occupation" a turn later. A condition, a plan or a threat is
  left to the game master.
- **A strike "on London" falls on London.** An order to strike was read as
  every province bearing the name: a game of 2022 struck Greater London,
  East London in South Africa and London in Kentucky with one order, opened
  a war with South Africa and brought the Security Council together over
  it. A name several places bear now means one of them (`theOne` in
  `engine/whereabouts.ts`): the place whose name is said in full ("East
  London" only where the order says East), the one whose state is named
  beside it ("London, Kentucky"), otherwise the largest – and among
  namesakes of a like size, the one in a country the order names, then an
  enemy's. A word that is only part of several names ("the enemy's
  capital") names none.
- **Western Ukraine is the land of that name.** "Deport the Poles from
  Western Ukraine" took the western third of the republic that the state
  held – Korosten, Khmelnytskyi, Vinnytsia, Soviet since 1920 – and not
  Lviv, Ternopil, Stanislav, Volhynia or Rivne. Western Ukraine and Western
  Belarus are now lands with borders of their own (what was Poland's until
  1939, with Transcarpathia and Bukovina); before the state holds them the
  order names no land of its own and is not carried out. Galicia is read by
  its provinces' smaller parts too, and a generic word of a province's name
  ("край", "автономный") no longer names every province that has it.
- **A deportation is counted, not capped.** Every large deportation came
  out as "1.5 million deported, 225 thousand dead" – a flat ceiling – for
  Western Ukraine in 1939 and for Moscow in 2022 alike. It is now as large
  as the state can make it: 0.3% of its own people a month (the NKVD's
  half-million of February 1944), a quarter's worth at most in one period,
  four times that where people are only driven over a border; and the share
  that dies falls from one in seven in the 1940s to one in twenty-five
  today.
- **A union's soldiers reach its heirs as they served.** After the Soviet
  Union's end Russia had "recruits in training 1,741,148, career 0, trained
  0": the inherited army was counted as that month's call-up. The heirs now
  take career men, trained conscripts and recruits in the union's own
  shares.
- **A World Cup final that history played, a minister history had.** In the
  historical mode the engine played every Cup by its own dice from the first
  day: the Cup of 1950 was "won by the hosts over Spain 3:2" three weeks
  into a game, the final of 2022 was "Italy against Germany". For the first
  two years of a historical game a final is now history's – Uruguay over
  Brazil 2:1 on 16 July 1950, Argentina over France on penalties in 2022 –
  while both finalists take part; later, or with one away, the Cup is the
  engine's. (The Winter Games of 1936 given to Garmisch in June 1933 are
  history, not a second vote on Berlin.) And a player who takes a minister's
  or a general's post without a name is whoever really held it: the game
  master was told to name "a person" and made up a Chen Ming beside Zhou
  Enlai, premier and foreign minister both in 1950. An invented person – an
  opposition leader of the player's own making – no longer gets a famous
  surname of the country's history.
- **Germany no longer starves in the Phoney War.** A country's harvest was
  read from its land alone – area, fertility, terrain – so a crowded country
  grew, on paper, a fraction of what it ate: Germany in 1939 a third (it
  grew some four fifths), Egypt a tenth, India a sixth. Any cut to its
  imports then starved it: a game as Germany lost 32 thousand people to
  hunger in the last quarter of 1939 and 194 thousand in the first half of
  1940. A harvest now follows the hands on the land as well as the land
  (`LAND_SHARE` in `engine/deals.ts`): Germany grows four fifths of its
  bread in 1939 and Egypt some three fifths today, while Canada, Argentina,
  Australia, Russia and Ukraine still have grain to sell. Where the map's
  terrain is far from the land a country tills – all of Japan, Korea and
  Taiwan plains, a third of India mountains, Spain hills – a table of
  thirty countries sets it by the FAO's figures (`TILLED`): Japan and Korea
  buy their grain again, India nearly feeds itself. And a metropole
  eats from its own soil: what its colonies grow feeds them first and
  reaches it over the sea like any import – paid for without foreign money,
  cut by a blockade – so a blockaded Britain goes hungry whatever India
  grows, and the hunger is Britain's, not its colonies'.
- A veto in the Security Council is shown only when it decided the vote: a
  resolution that had no majority anyway ("vetoed: USA, Britain, France
  (2–6–3)") has failed, not been vetoed, and does not go on to the General
  Assembly as one blocked.
- A party's card in a sitting says how the party voted once the votes are
  counted, with the count: the CPSU's card read "For" where 130 of its 475
  deputies had voted for – it reads "Split" now.
- **A deportation takes people from where the order says, never from where
  it sends them.** In a game of 1939 on ChatGPT "deport the Poles from
  Western Ukraine to Kazakhstan" was marked done with the engine's line
  "Deportation (Karaganda, West Kazakhstan, the West Siberian Plain):
  267 thousand deported, 40 thousand dead": no province is called Western
  Ukraine, and the engine fell back on every place the order named – the
  destination. The source and the destination are now read apart
  (engine/whereabouts.ts): what follows "from" is the source, the last land
  named after "to" the destination, and the destination is never a source.
  A land is named by a nation ("from Ukraine": its provinces by the map's
  modern borders), a part of one by the compass ("Western Ukraine"), and
  the historical regions no province is called after – the Baltic, the
  Caucasus, Central Asia, Siberia, the Far East, the Urals, the Volga, the
  Donbas, Galicia, Bessarabia – in the three languages. The deported are
  sent where the order says: its own provinces there, or across the border
  into the country it names. An order that names no land of the state's to
  take them from is refused – "the order did not say from where" – and
  nobody is moved; and people a deportation of the engine's moved are no
  longer counted again from the story ("Kazakhstan: 789 thousand fled
  (forcibly resettled…)").
- **A government falls when power changes hands, not when a report renames
  who is in it.** In a game of 1991 on ChatGPT the first turn ended with
  "The government is deposed: Democratic Russia" and "the CPSU goes into
  opposition" – with Gorbachev still the leader, a government that "lasted
  1 turn". The game master had moved the parties' places in its account, and
  the engine read that as a fall. Outside an election the engine counts, a
  government now falls by this road only on a vote of confidence it counted
  as lost; while the player governs, a word that takes the governing party
  out of the government or seats another as ruling is dropped unless the
  government's own orders name that party; a coup or a removal is an
  overthrow, weighed as before (engine/role.ts `keepGovernment`).
- **A union that comes apart leaves its republics an army, and its player a
  country.** The land went by nation, but everything else stayed with a
  name that held no land: measured on the Soviet Union of 1991, the
  republics came free with not a man under arms while 3.4 million soldiers
  and all 33,740 warheads remained "the Union's", and a player who governed
  it went on governing nothing. Now the army is divided by the people each
  republic took (and armed by the era's measure), the atomic programme and
  every warhead go to the successor – the largest nation – which also takes
  the union's seats in the blocs, its wars, sanctions and aid; and the
  player's government ends with the state: the game goes on in the
  successor under that country's own leader, with the choice any fall
  gives – govern it, or stay with the leader who fell, in opposition or
  abroad (engine/union.ts `inheritUnion`, `endPlayerUnion`).
- A republic or a rising whose leader the state takes is led by them no
  longer: its leader's line stands empty until the story names who follows,
  so a republic that comes free later is not led from a cell or by a dead
  man. And the record holds for the security service too: the dead are past
  every measure, someone held is not arrested again (tried or shot they may
  be), someone driven abroad is beyond arrest and trial.
- Four places where the new mechanics did not meet (from the audit of how
  they connect): the government's candidate in a presidential election is
  the president in office, not the ruling party's chairman – in Russia of
  2022 the count read "Medvedev wins" while Putin stayed president; a player
  who is a minister sees again what his own ministry did by itself; nobody
  arrested, driven abroad or dead is proposed for a post, and the game
  master is told who they are when asked for candidates; and an answer's
  whole field of the wrong kind is asked for again before it is given up
  for its default.
- An ally's arms come while the war is still on. A government began its
  aid to a country at war by a year's odds cut to the turn's length, so in
  weekly turns even a guardian gave within months: in the October war of
  1973 American arms never reached Israel and Soviet ones came to Egypt a
  turn late. An ally or a guardian with its will intact now begins within a
  turn or two, whatever the turns' length (engine/aid.ts).
- The tutorial's second turn judges "ask the West for more air defence and
  fighters" as done in part: it was marked done beside the note that the
  fighters and the closed sky were refused.
- A ceasefire from history's calendar is told as one. Playing Egypt in
  1973, the report said "Israel asks for terms" in the second week of the
  October war: the ceasefire of 24 October, which the engine puts to the
  player to accept or refuse, was worded as a beaten side suing for peace.
  It reads "proposes a ceasefire on the line held", and the game master is
  told the proposer is not beaten (engine/warEnd.ts).
- Arms for the victim of an attack follow the camps of the day. In a game
  of 1914 Britain began arming Austria-Hungary the day after Serbia's
  declaration of war, beside Germany, and the story told "London, though at
  war with Germany, went on supplying Vienna". A government no longer arms
  a victim against the ally or the protégé of its own allies – Serbia stood
  under Russia's protection, and Russia in the Entente – nor one whose
  allies are its enemies and rivals (engine/aggression.ts `acrossCamps`).
- A request that will never answer is given up after a minute and a half
  of silence. A stage of a turn sent before the computer slept hung for
  fifty-five minutes after it woke, the orders box closed until the browser
  noticed. The game server now writes a line every fifteen seconds while
  the model thinks, and a stream silent for ninety is told as "the game
  master took too long" at once, with the turn's stages already written
  kept for the retry (lib/api.ts `STALL_MS`, server/stream.ts).
- A leader who has just fallen is not offered exile with the enemy he was
  at war with: the king of Serbia, deposed in 1914, was sent to
  Austria-Hungary. His own allies and friends take him in; a movement that
  was never in power still finds shelter with the government's rivals
  (engine/exile.ts).
- Names no longer mix alphabets or languages: a word the game master wrote
  with a look-alike letter of the other alphabet in it ("Срджa Божович"
  with a Latin a, "Тage Эрландер" with a Cyrillic Т) is put into one before
  anything reads it, and a new state's first government from history's
  calendar is named in the reader's language – "Кеннет Каунда", not
  "President Kenneth Kaunda" (engine/wording.ts `oneScript`,
  engine/people.ts `leaderLineIn`).
- The guide and the start page's FAQ say "up to twenty orders" a turn, as
  the game has allowed since the limit was raised; they still said twelve.
- Small things from play on ChatGPT: the orders box asks a general what
  his troops do, a minister what his ministry does and the opposition what
  its movement does, not "what does the government do"; a war that marked a
  generation with next to no dead is no longer "0% of the people dead"; a
  dialog's close button is named in the interface's language; and what a
  player who does not govern did by their own orders is no longer listed as
  "Plot uncovered: … – succeeded".
- **The country as the game finds it is not the first turn's news.** On
  every date played on ChatGPT the first report listed the starting picture
  as events: "New party" two to eight times (the Republicans and Democrats
  of 1964, the NSDAP of 1933, each with "+40%" of support gained), "Law
  changed" three or four times, and colonial wars years old as breaking out
  that month – Angola's of 1961 and Aden's of 1963 in 1964, Namibia's of
  1966 in 1973. A game begins with its parties and laws unwritten and the
  first turn describes them: that account now enters the state without a
  line in the report, and from then on a party that appears or a law that
  changes is news as before; a bill or a decree is always news. A colonial
  war history began before the date is put on the map and in the list of
  wars with history's date, the game master is told it "has been fought
  since", and nothing announces it (engine/politics.ts, engine/laws.ts,
  engine/colonies.ts).
- **The cabinet's word stays in the cabinet.** Playing a dissident in 1979,
  the opposition in 2014 and a general in 1933, the player was shown the
  ministers' views of the turn as written for the head of state – "Leonid
  Ilyich, the arrests have broken the movement's links", "Herr
  Reichskanzler…": the underground read the regime's own assessment of it.
  After a turn the leader hears the cabinet, a minister the colleagues at
  its table (not his own ministry speaking for him), a general the minister
  he answers to, and the opposition nobody of the government – no view is
  owed, asked for or accepted, and the ministers' own doings are shown the
  same way. A minister who speaks to a colleague or to a general is told
  who listens (engine/reports.ts `hearsMinister`).
- **The home stage no longer fails over one wrong field, and says why when
  it does.** Playing the opposition in 2014 and a dissident in 1979 on
  ChatGPT, the second turn's home stage ended with "the answer could not be
  read twice in a row" after four minutes, and nothing anywhere said what
  was wrong. A field outside any list that is of the wrong kind is now taken
  out and the schema's default stands for it (an object that lacks what the
  schema wants goes whole), a comma before a closing bracket is forgiven,
  and when both answers fail, the fields either wrote in full before it
  broke are used. Every answer that could not be used as it came is written
  to `~/.gulf-of-trump/logs/game-master.log`: the request, the field's path,
  the schema's code and the kinds of value wanted and found – never the
  answer's words (docs/ai-providers.md, "When an answer cannot be used").
- **The courts are as free as the state is in fact.** From a game of 1914 on
  ChatGPT: a regent who had banned every opposition party, sent the house
  home and had a man shot without trial was told "the courts and prosecutors
  blocked the arrest" of Pašić – the engine read the courts' freedom off the
  regime's name alone. Their say now falls with how hard the state holds
  down what it outlaws (the laws on assembly, the press and elections, the
  services' loyalty), with the power the security organs have already
  taken, and where no legal opposition is left or no house sits; the card's
  hint follows it (engine/repressions.ts `courtsSay`).
- **A nuclear strike on a country the player is not at war with is an act
  of war, not a story.** In the same game Russia struck London: the story
  told it and the order was marked done, but the engine carried out a strike
  only against an enemy of a war, dropped this one without a word, and the
  world neither answered nor remembered – no war, no sanctions, Britain
  still arming Kyiv a turn later as if nothing had happened; in 1964 the
  game master refused a strike on Hanoi "for want of a war" beside the order
  that declared it. Now a strike on a government the order itself names – by
  its name or a place of its own, in any of the three languages – is carried
  out by the engine whether a war stands or not: the war opens with the
  strike, the player the attacker, and everything a strike already brought
  follows – the dead as the engine counts them, the answer in kind the dice
  cast, the largest economies' full sanctions, trust gone, unrest at home,
  and the strike on the record the game master reads every turn after. A
  word against a government the order does not name is still dropped, and a
  strike breaks a ceasefire. The game master is told whom the order names,
  that the strike opens the war, and what one warhead kills where it would
  fall, so the story no longer gives tens of thousands where the engine
  counts half a million (engine/atom.ts `strikeTargets`, `openStrikeWars`).
- **An appointment no longer changes who leads the player's country.** From
  a game of 2022 on ChatGPT: "arrest Shoigu, Prigozhin as defence minister"
  made Prigozhin the president – the game master listed him in `leaders`,
  the leader's card, the cabinet and every later report gave the
  government's orders as his. The leader of the government the player leads
  now changes only by the engine – a vote it counts, a fall, the leader's
  death or resignation – or by the government's own order that hands the
  top post to a named person ("hand the presidency to …", "уйти в отставку"
  – the story then says who follows); a line for anything else waits, and
  stands only if the government falls that turn with nobody named to follow
  it. The game master is told so (engine/fates.ts `mayLead`).
- **The dead the game master reports are held to the period.** In the same
  game a quarter of stalemate cost "12M" Russians and "4.8M" Ukrainians, and
  a strike on London "8.1M" Britons, while the story spoke of tens of
  thousands: people written where thousands were asked, cut only by the
  limit of a quarter of a country. A figure beyond what the period could
  cost – three times what the engine itself counted of the fighting, the
  crimes and the strikes, or half a percent of the people at once and a
  quarter of a percent a month for what it does not count – is read as
  people, not thousands (engine/population.ts `plausibleDeaths`).
- **Sign in with ChatGPT puts itself right.** A player could be refused
  with `3p_login_workspace_scope_denied` – "only available to members of
  workspace …" – and never get in: the client id ChatGPT issued on the
  computer's first sign-in stays bound to the workspace it was registered
  from, the game used it for every sign-in, and only deleting a file by
  hand registered a new one. Now a refusal that names the workspace, or a
  client ChatGPT no longer knows, makes the game forget the saved id and
  send the same browser tab straight to a first sign-in, once; a sign-in
  with the saved id that was refused plainly or never came back makes the
  next one a fresh registration; and Settings has "Sign in with another
  account". A dead refresh token clears the tokens and asks for a new
  sign-in instead of failing every request; a failure that passes (503,
  the plan's usage or the account unavailable for a moment) is tried twice
  more with a pause. Each error has its own text in the three languages,
  and its code and description go to the server's log, never a token
  (docs/ai-providers.md, "When the sign-in goes wrong").
- **Bahrain is a country again.** On the dates of 1991, 2014 and 2022 the
  island was drawn inside Saudi Arabia, and the free mode had Riyadh
  "negotiate the independence" of its colony – the first news of the world
  in the tutorial. It has its own land now; no other modern country is
  given whole to another on a date after its independence.
- **Admirals and ministers no longer command armies.** A formation the
  engine names took the date's military people in their order – the Grand
  Admiral, an air fleet's chief, a secretary of defence. Those lead no army
  in the field now, and a commander the record holds out of play is
  relieved by the next general of the date.
- **A minister taken in the period is not shown at his desk in it.** The
  ministers' routine no longer lists the acts of one arrested, driven out
  or dead in the same period.
- **A side tab opens at its top.** The side panel kept one scroll for all
  its tabs: Army, Economy and Foreign policy opened where the Cabinet had
  been scrolled to.
- **The desktop app frees its own port.** A window that crashed could leave
  the game's server on port 41914, and the next start ended in "the port is
  taken". The start now ends that leftover – only a process this copy
  started and that is still this program – and goes on.
- **The Somme's test front has rifles for its reserves.** Germany, alone on
  that front, calls up the rest of its trained men; the test now arms
  them, as the Germany of 1916 did.
- Words: «тероборона», «из-за спада нет работы».
- **No reactors of 0 GW.** From a decade after nuclear power is known
  every country could add a sliver of a reactor to what it built, and each
  first one was the world's news: in 1991 some hundred countries – Andorra,
  the Bahamas, Liechtenstein – "began nuclear power plants of 0 GW". A
  country whose whole demand would not fill a reactor now starts none, and
  a first reactor is a whole one (0.3 GW at the least) or is built as
  something else.
- **A stage of the turn no longer pays twice for saying too much.** With
  the real ChatGPT the home stage's first answer failed its schema on
  eleven turns of twelve and was asked for again, doubling the stage's time
  and tokens; nothing said why. An answer with a list or a text past its
  field's limit, or one bad item in a list, is now made to fit on the spot
  (engine/json.ts fitAnswer), the changes of office a turn may report rose
  from six to twelve, and what did not fit is written to the server's log
  – the fields' paths and the schema's codes, never the answer's words.
- **The Soviet Union comes apart along its republics.** One line of the
  game master – the whole country to Russia – gave Russia all 533
  provinces, Kyiv, Minsk and Tashkent among them, while the story told of
  fifteen independent states. A whole country given to one of its own
  nations is now read by the map: to the largest it is the union's end and
  every republic takes its own land, to any other it lets that republic
  go; a union left without land is no more, not a government in exile
  (engine/union.ts). Stress runs: the Union stands through 24 turns the
  story leaves alone, and fifteen states live on after its end.
- **A government does not fall for banning its own party.** Any change of
  the ruling party counted as a fall – three times in five turns of one
  game. Outside an election a party outlawed is no fall, nor a change with
  nobody else in the government's seat; and a winner's leader who already
  leads another country is not made this one's too.
- **A turn of more than twelve orders is read again.** The panel has taken
  twenty orders since 5 November, but the game master's answer held twelve
  verdicts at most, so every turn of thirteen orders or more ended in “the
  game master's answer could not be read”, after two requests. The panel,
  the server and the answer now share one limit (engine/turnLimits.ts).
- **A parliament with nobody in it.** The game master could name a
  parliament and leave its benches empty – the Supreme Soviet of 1991 came
  with 542 seats and no party's members counted – and then every vote was
  542 abstentions. The engine now seats such a house by how it is chosen:
  the Supreme Soviet is all the party's. Saves with an empty house are
  seated on load.
- **Election seats are the engine's count.** An election the game master
  reported could come with seat figures of its own, proportional or not;
  the seats are now always counted by the engine from the reported shares
  of the vote.
- **The desktop app starts without the graphics card after a crash.** The
  Store's crash reports came without stacks; after the image optimiser
  left in 1.0.7, a graphics driver that takes the app down at the start is
  the cause left. A start that dies before the game opens, or a graphics
  process that crashes, now turns hardware acceleration off from the next
  start until the app's next version. A crash leaves a minidump in the
  app's `logs\crashes` folder, sent nowhere, for a player to attach to a
  bug report.

## [1.0.7-beta] — 2026-11-07

### Changed
- **Governments call up their reserves when they are invaded.** A
  government the engine plays fought every war with its peacetime army
  and only replaced its losses: Israel met Egypt's 180 thousand with 45
  thousand, lost five of its six provinces and, in a 1964 game, struck
  Cairo with the bomb five times. Now, with the enemy on its soil, it
  calls up reservists towards an army as large as the enemy's standing
  one beyond its allies' – each army weighed by how near it is and split
  between the wars it fights – within what its people allow, the more of
  it the more of its people the fighting reaches, and sends them home
  over months after the peace – those the war left: its losses fall on
  the reservists as on the standing army, so a peace after a costly war
  no longer sends home what was left of the army itself. The economy
  pays their labour and pay, and the strain of a long mobilisation
  follows. In the same game Israel now holds the Negev with some 175
  thousand, and the Americans' army across the Pacific counts for a
  tenth of itself to North Vietnam.
- **No second war while fighting off the first.** A country with the enemy
  on its soil, or attacked by a side at least as strong as its own, no
  longer opens a new war – history's planned ones included (Israel's
  front against Syria in 1967, opened in that game in the middle of
  Egypt's invasion) – and any country weighs a new war with the strength
  its other wars leave it.
- **Parties painted, their leaders in portrait.** The party colours are
  toned like a painter's pigments – no more highlighter greens – and the
  ideas compass and the house draw them with a brush: strokes with a faint
  relief, broken edges, a rim of their own colour. Each party card has the
  party's emblem as a small oil painting in the officials' portrait frame
  (its camp's: a star, a rose, wheat, a torch…) and its leader with a
  portrait. The player's own party picks its emblem from 34, or brings a
  picture of its own, which the browser paints in oil as the portraits are.
  The moves against a party – smear, suppress, arrest, ban, a crackdown –
  and the repression of its leader move to the threats tab, under
  "Pressure on the parties".
- **A new ministry with advice.** The dialog is wider: a minister of the
  player's choosing sits on the right, with a portrait, to consult on the
  new ministry; a spark drafts its remit (three versions, from the
  game master); the icon list opens from its button.
- **Panels away, keys for the tabs.** Pressing the open tab again puts both
  panels away and leaves the map; a tab or another place picked brings
  them back. F1–F9 open the rail's tabs in their order.
- **The army's formations in person.** Each formation shows its
  commander's portrait, its divisions and the commander's loyalty – the
  army's own and his leaning, the same for the same name; a disloyal one
  carries orders out half-heartedly more often. Orders to a formation are
  written in the player's own words: the staff reads the kind of order in
  them (an offensive, a hold, a withdrawal, a new commander…) and the game
  master reads the words; words with no kind of order in them go to the
  turn's orders.
- **The tutorial told by the government.** The tour's and the guide's
  cards are wider, each part told by its minister – the chief of staff
  first, the interior for politics, the foreign minister for diplomacy,
  the military for the army, finance for the economy – with the portrait in
  the card's bottom right corner, signed.
- **Signs of the movements, the map's buttons in oil.** Twelve new party
  emblems drawn for the game – the hammer and sickle, the eagle with one
  head and two, the skull, the crescent and star, the fasces, the
  anarchists' A, the Latin and the Orthodox cross, the star of David, the
  olive branch, the torch – and a party's emblem follows its own words
  first (communists, nationalists, liberals, social democrats, Christian,
  Islamic, green, agrarian, populist, centrist parties in the three
  languages), its camp after. The pressure on a party is back on its card
  as a row of red squares. The map's controls – zoom, the turn's length,
  the layers and the modes – are one set of painted squares, orange only
  for the one chosen. A new ministry's icon is a square beside its name
  that opens its own list; the remit's drafts say what they are. A dialog
  opened over another closes alone on Escape.
- **The leader in one's own photo, a dissident and an émigré, landings
  as orders.** The card of a leader the game has no portrait of takes a photo
  of the player's own (a real portrait is never replaced), which the
  browser paints in oil as the portraits are – it shows wherever the
  leader does, and the leader's portrait comes back on the same button. A
  game may start as a dissident (one voice and a few friends at home,
  underground) or an émigré (abroad, sheltered by the government that would
  take them in) beside the leader, the opposition, a minister and a
  general. The army's landings put what is missing in the orders on one
  press: landing ships and transports from industry, or the command of the
  sea and the air off the shore.
- **A new ministry with its colour and tasks; headquarters behind the
  lines.** The new ministry's dialog has the ministry's colour beside its
  icon (it tints the icon on the cabinet's tiles), the description in the
  player's own words – the spark corrects it in place, clearer and shorter,
  with a way back to one's own words – and a list of the ministry's tasks,
  told to its minister and to the game master with the description; the
  game master's edits box is gone. An army's headquarters stands only in
  land the player holds behind its lines – never in a province the enemy
  took or one fought over; a sector all in enemy hands gets the nearest
  held province.
- **The map's buttons as they were, its markers to match.** The corner's
  buttons are the sheets they were – the length, the layers and the modes
  each in a tray, tight, ink for the one chosen – still folded to the right
  and unfolding as a stair. The markers take the same format, round: a disc
  of the sheet's colour, a fine line, the sign in ink, the player's own
  headquarters dark, a riot in red. A party's colour has a button of its own
  beside its emblem. A remit's edits show on the player's words – in green
  what they add, struck through what they take out – and the spark shows
  only once there are words to edit; the orders' spark too.
- **A lighter dock, a party's colour, help after one's own words, a
  microphone in every box.** The map's corner is lighter and folds to the
  right: only the turn's length and the map mode chosen show, and a hover
  unfolds the rest as a stair – the five lengths over the seven layers over
  the eight modes. The player's party picks its colour beside its emblem,
  from fourteen of the press's or any from a palette. The spark sits inside
  its field, the microphone to its right: the orders, a rename, a new
  ministry's remit; the remit's edits come once the player has written it –
  something to add, something to cut, the same said better. Every box of
  free words takes dictation: the army's orders, a front's, the
  operations, a motion, a role's proposal, the order being edited, a new
  ministry's name and the question to its adviser, the figure's story at
  the start.
- **A lighter Windows app.** Chromium's own translations only for the
  game's three languages, and no image optimiser in the app's server (its
  pictures are on the player's disk), so the sharp library stays out.
- **A quicker stylesheet.** Tailwind reads the classes from src only, not
  the maps, portraits and docs as well: the stylesheet builds in about a
  second instead of eighteen, and the dev server no longer times out on it
  under load.
- **Map markers in oil.** Headquarters, ports, protests and rocket sites
  are painted medallions: a warm ground lit from the upper left, brush
  strokes, an umber rim, a soft shadow and the sign laid on in paint.
- **Politics opens with the study.** Until the political situation is
  studied, the tab shows only the button to study it – no parliament,
  parties, threats or society sections. Sport moves into Society. The
  ruling party's pencil shows when governing.
- **The army tab in four sections.** Segment buttons at the top – Forces,
  Fronts, Losses, Command – and the open one is remembered in this browser.
  *Forces*: the money for new weapons, soldiers by training, each kind of
  weapon – aircraft, ships and armour by type – with its technology level
  (and the level new ones are built at), the turn's gains and losses, and
  the orders to industry. *Fronts and movements*: the turn's front changes
  in full, war by war – provinces occupied, fought over (the share held
  before and after), liberated, pushed back and left behind – each leading
  to the map, which lights the turn's changes as the chronicle's "On the
  map" does, with arrows to step back through the turns the fronts moved
  in; then each war's divisions and strength, means and pace, outlook and
  theatres with the provinces fought over, the enemy's plans known and an
  offensive to order. *Losses*: each war's killed, wounded, prisoners and
  equipment, since it began and in the last turn, the player's own
  equipment by kind; the enemy's as the intelligence estimates them.
  *Command*: the general's own command, the formations with their
  commanders, divisions, theatres and headquarters (the star the map draws,
  found the same way), and the request that describes them anew. The turn
  report's "see the army tab" opens Fronts at that turn's changes.
- **A war's losses keep the last turn's part** beside the total, for the
  army tab (a record only: nothing reads it back into the world).
- **The country card keeps the section you opened.** Reading "Power" and
  clicking another country or province now keeps "Power" open instead of
  jumping to the province; the province opens by itself only when no other
  section was picked.
- **Breakthroughs fall on the day history made them** (Sputnik on 4
  October, Trinity on 16 July), not all on the first of January, and their
  effects say plainly what changes. The flat bonus to intelligence once
  satellites were researched is gone: reconnaissance comes from the space
  programme's satellites.
- **The turn report no longer repeats the top bar.** Its economy block –
  GDP, reserves, soldiers and people before and after – is gone: the top
  bar shows the same figures with what the last turn changed.
- **The turn report is told in stages.** The story (the narrative and the
  orders judged) opens first; politics at home, the economy, the army and
  the world follow, each folded to one line with a count until opened. Each
  minister's view goes to its own stage – the general staff's to the army,
  the foreign minister's to the world – and the numbers (stat swings) fold
  away. The fronts' changes (land occupied, freed, fought over, thrown back,
  left behind) leave the lists: one line counts the provinces that changed
  hands and those where the line moved, with a link to the army tab. The
  chronicle and its full report use the same stages.
- **Map layers by the zoom buttons.** Seven quick toggles – fronts,
  movements and arrows, army headquarters, towns, country names, ports and
  resources, protests – sit next to the turn length; the layers menu lists
  every layer with its icon, the base map (rivers, railways, province
  borders) last, and the choice is remembered. "Ports and resources" brings
  the resource bubbles to any map mode, once the provinces are big enough
  to hold them.
- **Lighter turn prompts.** A bloc most of the world belongs to – the
  United Nations, the League of Nations – is written by the countries
  outside it: 3 tags instead of 176 for the UN in 2022, about 4% off the
  world stage of a Ukraine 2022 turn, with nothing lost.
- A country at war may join a military bloc whose members already fight its
  enemy, as Turkey joined NATO while its brigade fought in Korea.
- The countries a government guards no longer crowd out its claims: a course
  keeps three claims and up to five protégés (America's fourth protégé in
  2014, Taiwan, was dropped before).
- A bloc's leader at war with an aggressor leads its members' sanctions as
  one that sanctions it does.
- **Incumbents lose about as often as in reality.** Years in office wear a
  government's support down by a point and a half a year, at most eight
  (it was two and a half, at most twelve), and a free vote's chance follows
  support around 50 less steeply: governments in democracies lose 35–50% of
  national elections instead of three in four, most of them after a slump,
  fewest in a boom.
- **The tutorial answers orders its script does not expect.** An order to
  pull back from Kyiv, move the government to Lviv, refuse talks, strike
  Moscow or deep into Russia, resign, or nonsense is read as such – and
  "never give up" is no surrender – each with a verdict that says why the
  written week went as its story tells it.
- **France's open licence for portraits.** The licence check accepts the
  Licence Ouverte (Etalab), compatible with CC BY, that the French
  government's photographs carry, credited with their source: Laurent
  Nuñez, François Bayrou and Fabien Mandon are painted (Mandon cut from a
  full-length picture to his face). Commons' "copyrighted free use" (any
  use allowed by the holder) is accepted too: Ernst Welteke, Nebojša
  Stefanović and Nikolaos Plastiras are painted. A JPEG libjpeg only warns about is
  read, so Bill Gates, Viktor Pinchuk, Antonio Tajani and Fakhruddin Ali
  Ahmed are painted too.

### Added
- **The game's own politicians on the waiting screen.** 190 new quotes by
  141 of the game's heads of state and government, party leaders and
  ministers of every date – from George V, Piłsudski and Atatürk to
  Macmillan, Nasser, Nyerere, Zhu Rongji and Niinistö – each
  taken from its Wikiquote page and found there again, in Russian,
  Ukrainian and English, with the portrait the game already has (702
  quotes in all).
- **Russian and Ukrainian names for many more towns, and the finer map's
  parts named after them.** The towns take GeoNames' Russian and Ukrainian
  names for every country, then Wikidata's labels of the same places:
  16,212 of the 25,284 towns have one now (12,111 before). A part of the
  finer map with no town in it takes its largest village with a Cyrillic
  name (GeoNames' places of 1,000 and more) before a landform or a side,
  and the selva's empty parts are "Сельва". 166 of about 6,300 parts are
  left without a Russian name (286 before), 164 without a Ukrainian one
  (272). A part keeps its id when its name changes (scripts/split-ids.json
  holds every split part's id), so saves and scenario data stay valid.
- **Every resource region's output where its mines are.** On the finer
  maps a region's oil, gas, coal, ores and rubber went to the provinces
  holding its real fields and mines for four regions only; now for all
  280 – Samotlor and Urengoy, the Kuzbass, the Witwatersrand, the Permian,
  the Pilbara – an offshore field at the coast it is worked from (Macaé
  for the Campos basin, Sullom Voe for the Shetland oil), so the side of a
  front or a border a mine lies on holds it.
- **The commanders of every start date, and the opposition's faces.** 60
  commanders of fronts, armies and fleets – Foch, Kluck, Brusilov,
  Samsonov, Haig, Beatty, Tukhachevsky, Blomberg, Manstein, Konev,
  Kesselring, Wavell, Kutrzeba, Gonen, Tlass, Kulikov, Ogarkov, Sokolov,
  Schwarzkopf, Lebed, Troshev, Shamanov – on the dates they held a
  command, and those who rose later (Nivelle, Kornilov, Pershing, Rommel,
  Nimitz, Patton, Gromov) among history's successors; twelve public
  figures outside office (Luxemburg, Liebknecht, Thälmann, Wels,
  Solzhenitsyn, Sakharov, Nemtsov, Khodorkovsky, Kasparov, Yashin,
  Kara-Murza, Shtefanov). All found by the names a model writes in three
  languages, all with portraits; Rokossovsky, Weygand, Montgomery, Dayan,
  Elazar, Shazly, Ahmad Ismail Ali, MacArthur, Malinovsky, Mandela and Mike
  Jackson hold their command on more dates. New portraits for López
  Portillo, Sabah al-Salim, Castex, Hasanov and Schulthess from free
  pictures of their own; İbrahim Şevki Atasagun's picture, which showed
  Ceaușescu and Sunay, is gone for a shadow. A changed picture is
  downloaded afresh, so the credits always name what is painted.
- **The faces of the parties.** The party cards show each leader's
  portrait: 143 more leaders of the main parties on the start dates, ruling
  and opposition, for the great powers and the countries that matter then
  (1914: Bonar Law, Caillaux, Haase, Bassermann, Guchkov, Martov, Chernov,
  Adler, Turati, Debs, Hara...; 1939: Blum, Thorez, Doriot, Dewey, Witos;
  1950–1964: Schumacher, Togliatti, Nenni, Waldeck Rochet, Lecanuet,
  Kamaraj; 1991–1999: Gysi, Ashdown, Marchais, Takako Doi, Mazowiecki,
  Bahçeli, Moroz, Vitrenko; 2014–2022: Farage, Grillo, Kipping, Schumer,
  Mironov, Slutsky, Nechayev, Liashko, Vakarchuk, Weidel, Söder,
  Hołownia, Akşener, Rajoy, Sánchez, Abascal...), with those already known
  (Zelensky, Poroshenko, Tymoshenko, Zyuganov, Zhirinovsky, Medvedev and
  the rest) about 260 leaders in all; 141 of the new ones painted.
- **The famous of every date, in portrait.** 593 people outside office a
  game master names – TV hosts, journalists and propagandists, political
  bloggers and YouTubers, writers, scientists, artists, sportsmen,
  magnates and church leaders – on each start date they were alive and
  grown on, from 79 on 1914 to 227 on 2022. Russia and the USSR (Solovyov,
  Kiselyov, Simonyan, Pozner, Dud, Varlamov, Kats, Puchkov "Goblin", Klim
  Zhukov, Lebedev, Dugin, Prilepin, the oligarchs, Patriarchs Kirill and
  Alexy II, Pugacheva; Gorky, Blok, Chaliapin, Pavlov in 1914; Sholokhov,
  Akhmatova, Shostakovich, Levitan, Gagarin, Vysotsky later), Ukraine
  (Gordon, Portnikov, Arestovych, Prytula, Shariy, Butusov, Kolomoyskyi,
  Akhmetov, Pinchuk, Metropolitans Epiphanius and Onufriy, Klitschko,
  Usyk), Belarus, the USA (Musk, Carlson, Rogan, MrBeast, Oprah, Murdoch,
  Soros, Gates, Bezos; Hearst, Ford, Edison, Lindbergh, Father Coughlin,
  Murrow, Cronkite, Billy Graham), the UK (Northcliffe, Beaverbrook, the
  Pankhursts, Diana, Attenborough, Rowling), France, Germany, Italy with
  the popes from Pius X to Francis, Spain, Poland, Central Europe, Turkey,
  Israel, Iran, the Arab world, India, China, Japan, Korea, Latin America
  and Africa. They hold the post `media` – the political ones, party and
  movement leaders, dissidents and activists, `party`, as the opposition's
  faces do – and neither ever makes a minister. Names given name first in
  Russian and Ukrainian, with the nicknames and spellings a model writes
  ("Гоблин", "Мистер Бист", "Тёма Лебедев", "Шарий", "Патриарх Кирилл");
  an alias someone else of the same years goes by is left out. Michael
  Jackson is the singer and General Sir Mike Jackson goes by Mike, so
  each is found by his own name. Nineteen of
  the writers quoted on the waiting screen (Einstein, Shaw, Wells, Kipling,
  Orwell, Hemingway, Bulgakov, Brodsky, Hayek, Friedman...) are the game's
  people now, so a game master's mention finds them. 578 painted from free
  pictures, every face looked at on contact sheets, 39 cut to the face and
  Kolomoyskyi, Abramovich and Amanpour from better pictures in their own
  Commons categories; 15 keep a shadow – no free picture of Liu Xiaobo, Paul Dacre,
  Robert Runcie or Mary Whitehouse, and for Jamala, Kazantzakis, Meinhof,
  Baader, Amancio Ortega, Fela Kuti, Aziz Nesin, Geoffrey Fisher, Henriette
  Caillaux, Assis Chateaubriand and Petro Hryhorenko only a caricature, a
  plaque, a coin, a stage or a crowd.
- **How an order is carried out.** Each order has its settings beside
  its words (the sliders on its card): the ministry entrusted with it –
  its minister's competence and loyalty decide how well it is done, and a
  ministry that drags its feet marks down what it was given; the
  ministries it is kept from – their ministers never learn of it, not in
  talks, deputies, reports or the history they read – each ministry an icon
  with its name on hover; how pressing it is (ordinary, important, urgent)
  and whether it is secret (kept from the press, the public and other
  governments); when it begins (in so many days – until then it waits,
  untold); and how long it runs – this turn, a number of days typed or
  picked (fifty days on weekly turns is eight turns), or until cancelled;
  an order that runs past the turn stands every turn until its date, then
  lapses into the turn's record. The card shows them as small icons, each
  saying what it is on hover; the game master reads them beside each order.
- **The date's real generals command the fronts.** The formations the
  engine fights its wars with had no commanders' names unless the game
  master described the army; now they take the date's own military people
  (Joffre, Gallieni, Moltke on the Western Front of 1914), each once, alive
  and of age, their character the same in every game – the offline game
  master's army names them too, in the player's language.
- **The leader at the world body in person.** A case at the United
  Nations (or the League) has a "Speak in person" button: an order that
  sends the leader to the session. The governments on good terms with the
  player's that had not made up their minds vote with its delegation, and
  the next game master tells the speech and how the hall took it.
- **Landings, told.** Each war in the army's fronts now lists the islands
  and shores the player's side could land on, about how many soldiers its
  ships could put ashore and keep there, and the odds once ashore – and
  says what is missing: landing ships and transports to order from
  industry (Taiwan), or the sea and the air the enemy holds (Malta while
  NATO holds the sea).
- **Headquarters before asking.** The map showed headquarters only after
  "Learn about the army"; until the army is described, the engine's own
  formations stand on the map at their sectors, with their commanders.
- **A ministry costs money.** Creating or closing ministries cost nothing;
  now each ministry the government creates raises the state's usual running
  costs (the budget's "other" line) by 2% and each standard one it closes
  lowers them by 1.5% – an "other" line left where it was falls short and
  the state runs down as it does under any cut. The line's hint and the
  ministry dialogs say so, and the game master is told.
- **A ministry's icon.** Every ministry wears an icon on the cabinet's
  tiles, in the orders' settings and in the reports; the player picks
  another for any ministry by its name in the cabinet, and one for a new
  ministry when creating it.
- **Up to twenty orders a turn.** Twelve were too few and orders had to
  be merged; past a dozen the orders panel says that each one more makes
  the turn longer to write, since the game master answers every one.
- **Pencils that write orders, with names to pick.** By a minister's post,
  a ministry's name, the ruling party (on its card), the movement (in
  opposition), a war (the army's fronts) and a formation (the army's
  command): a small pencil opens a pop-up with the name, a spark asks the
  game master for names of the era when wanted, and "To the orders" puts the
  rename into the turn's orders – the game master carries it out, so
  nothing changes before the turn. The post's pencil no longer renames it at
  once.
- **Tidy up an order.** A spark beside "Add", and on every order already
  added: the game master drafts the order as it should read – the same
  meaning, every name and number kept, fewer words – in two versions to
  pick; the one picked takes the order's place, its settings with it.
- **More can be renamed by order.** Beside the country and its cities, an
  order may rename one of the cabinet's ministries, the ruling party, a war
  the country fights or one of its formations – and an opposition player
  its own movement. The game master answers it as an act of state, with how
  the country takes it, and the new name takes effect at the end of the
  turn, in the chronicle like any other.
- **A review in the Microsoft Store, or a letter.** The Store copy asks
  once, after half an hour of play counted across sessions, for a review in
  the Microsoft Store – or, beside it, a letter to the author for what went
  wrong, said in private; "later" asks again after two more hours, "don't
  ask again" never. Never over a turn being written, its report, the tour
  or the tutorial; nothing in a browser or the other desktop copies. The
  desktop app now opens mail links (the About page's too) in the mail app.
- **Three new dates, twelve in all, each with its eve.** Every date now has
  the next within its twenty years, and the front page lays the twelve out
  four to a row.
  - *30 January 1933, Hitler Comes to Power* (eve: 23 January, Schleicher's
    cabinet falling). The 1938 map undone for 1933: Austria, Czechoslovakia
    whole, Memel Lithuanian, the Saar under the League, Ethiopia and Albania
    free, Manchukuo without Jehol. The Depression's economy, the League with
    Germany and Japan still in, Locarno and France's eastern alliances; the
    wars over Manchuria, the Jiangxi Soviet, the Chaco and Leticia; history
    to come from Japan leaving the League to Pearl Harbor.
  - *6 October 1973, the Yom Kippur War* (eve: 29 September, Operation Badr
    planned, Iraq to follow). Israel on the canal and the Golan
    with Egypt's bridgeheads and Syria's breakthrough contested, Indochina
    after the Paris Accords, Portugal's three African wars, Rhodesia and
    Eritrea; the oil prices of the eve of the embargo.
  - *25 December 1979, Into Afghanistan* (eve: 18 December). The Soviet
    Union joins the War in Afghanistan against the mujahideen; Vietnam's
    Cambodia against the Khmer Rouge, Polisario, UNITA, the Patriotic Front
    before the Lancaster House ceasefire; Iran's revolution and the hostages;
    history to come from the Iran–Iraq war to Kuwait.
  - Some 230 countries' and movements' leaders in three languages, 119 new
    people with their portraits (six left a shadow where no free picture
    exists); the scenes painted from free pictures (the torchlight march,
    the canal crossing, the Tajbeg Palace); link-preview cards and a home
    card of all twelve; every per-date table (economy, arms, research,
    space, parties, trade, crises, cities); history's crimes of the new
    twenty years (the Great Purge, the Night of the Long Knives,
    Kristallnacht, the Red Terror, East Timor, Hama, the Anfal); cloud saves
    for the new dates (a Supabase migration).
  - Their power and their colonies: each date's generation and mix, its
    reactors; the Portuguese wars of 1973 taken up by the colonies they
    free, and the calendar's Spanish Sahara and Portuguese Timor (1976),
    Zimbabwe (1980, ZANU's war ended at Lancaster House), Namibia (1990)
    and Eritrea's thirty-year war; the Urengoy pipeline among history's
    joint projects.
- **Joint actions with allies.** A new section of the foreign panel, "Joint
  actions": propose to an ally, or to every member of one of your blocs, one
  of ten kinds, and see each one's likely answer before it is sent – keen,
  unsure or reluctant, the chance and what weighs most – or why it will not
  take part at all. The ally answers at once by the engine's dice, from its
  trust in you and the tension between you, its alliance or common war with
  you, its interest in the aim, its trade with the target, its appetite for
  force and its means, and your record of walking out (engine/joint.ts):
  - *a joint offensive*: pick a war you fight side by side and where your
    lines meet (an enemy province next to both), this turn or the next; both
    formations there take the offensive and each attacks with 0.2 doublings
    more (the enemy cannot shift its reserves), counted over the two months
    such a push lasts in a longer turn; the ground it gained is told;
  - *a joint air and naval operation*: cover for the formations fighting a
    war for its term, up to 0.15 doublings by the supporter's aircraft
    against the enemy's; a supporter not in the war loses 1% of its
    aircraft a month and earns the enemy's anger (the Soviet MiGs over
    Korea);
  - *joint manoeuvres*: a warning to a rival – trust among the members, the
    rival's threat and tension up, and by the dice and the members' weight
    its war plans against them given up;
  - *joint research* in one direction, *a joint space programme*, *a joint
    atomic programme*: each member's money counts for the others less a
    quarter lost to coordination, the pace rising by the root of the pooled
    money (at most doubled); the player's breakthroughs come as usual, a
    partner's economy gains a little of what is learnt, a feat in space is
    every member's pride, and the bomb's design goes to every member at the
    lead's test or stays with the lead, as agreed;
  - *a joint project* – pipeline, canal, plant, airliner, railway, tunnel –
    built over its years (4 to 12), every member paying 0.1–0.2% of its
    economy a year from reserves or borrowing, every economy 0.1–0.5% larger
    once built (an airliner more prestige than money);
  - *a joint note*, which the target yields to or rejects by the members'
    weight against its own and its appetite; *joint sanctions*, imposed by
    every member at once and biting half again as hard (no way round
    through the partner); *one line at the world body*, the partner's
    delegation voting with yours on that government.
  Actions under way show their term and progress, with a way out (the
  partners remember it). Other governments run joint actions among
  themselves – allies attacking together where their lines meet, a bloc's
  yearly manoeuvres, an economic community's project, two friendly powers'
  space programmes, an ally joining sanctions one of them imposed – and
  offer some to you, to answer before the next turn. In the historical mode
  history's own open on their days: the Manhattan Project (1942–45), Soviet
  air cover over Korea (1950–53), the Druzhba pipeline, Concorde, Interkosmos,
  Airbus, Apollo–Soyuz, Ariane, the Channel Tunnel, the International Space
  Station, Nord Stream – offered to you when you play one of their members.
  The game master is told what is under way and what the engine decided for
  the period; the news tells each step in Russian, Ukrainian and English.
  Save step 52.
- **The war's toll on the people, beside the soldiers'.** Every war now
  counts the civilians it kills and drives from their homes, by its means
  and its era, and keeps them per war and country beside the soldiers'
  record: bombing where the enemy's strategic bombers reach (a few hundred
  kilometres in the Great War, a thousand by 1940, the whole world in the
  jet age) at the era's lethality – the Blitz comes to some 43,000 a year,
  Russia's strikes on Ukraine to about a thousand; sieges – a town cut off
  from its side's land, or three quarters surrounded – where the shells
  kill from the first day and hunger once the stores run out (Leningrad,
  sealed, loses nearly a quarter of its people in half a winter), unless
  its side's fleet keeps the sea open; occupation,
  more where the people resist; the fighting in a front province's
  streets, and the people it drives out; and the war's hunger where a
  country's food runs short. The dead leave their provinces, the game
  master's own figure for a country's dead counts them among its own
  rather than on top, and they reach the country's age cohorts once – the
  small children and the old the most. Mass crimes keep their own toll.
  The army tab's losses show each side's civilian dead and fled with the
  last turn's part and the causes (the enemy's under the fog as an
  estimate), the turn report and the news a line per country hit, and the
  game master each war's toll.
- **A long mobilisation strains the country.** The share of the people
  under arms beyond the peace's, the months they have been kept there and
  the soldiers the wars have killed and taken make a strain of 0–100 – a
  year of Ukraine's war from 2022 comes to about a third, Germany's third
  year of the Great War to all of it. It takes up to 8% of the output while
  it lasts – given back as the men come home, not a toll on growth that
  compounds for a decade – and some of the people's goods and food (a
  "mobilisation" cause in the people's provision), puts a floor under
  unrest, feeds the parties' war discontent and wears down the support of
  governments abroad. The families come out openly where people vote – rallies to
  bring the men home, then strikes, then riots, an engine-made protest that
  climbs a step a turn and goes home once the men do – and under a police
  state only once its grip slips, as strikes first. The losses section
  shows the strain; the game master is told it. Months under arms count
  only at war, so a standing army in peacetime is no strain.
- **Civil wars, playable from either side.** A coup abroad can half
  succeed (4–16% of coups, the shakier the state the likelier), and in the
  free mode a state near collapse can see a revolution or a rising and a
  restless nation inside it can break away; at home, an overthrow the game
  master reports may be left half done by the engine's dice where a pillar
  of the state still stands by the government, and the opposition's
  revolution or coup may take only part of the country. Then the rebels set
  up a government of their own holding their side's regions – grown from
  where the rising began by the provinces most inclined to it, a nation's
  own land for a secession, under its waiting government (Croatia from
  Yugoslavia) – the army and its weapons divide by its loyalty, the
  player's formations in the rebels' land go with them, and a coup's
  capital is fought over. The fronts, formations, losses and the people's
  toll work between the two as in any war. Each side's legitimacy follows
  the people and the capital it holds, its form of government and the
  recognition it has; soldiers and provinces by the front go over to the
  more rightful side; governments abroad recognise the rebels, send
  volunteers from their own armies or plan to enter the war by how they
  stand to the old government and each side's kind of regime, and the
  world body's seat follows most great powers. It ends in victory (the
  winner governs the whole country under its name – the player's
  government, if beaten, has fallen), partition (a secession, or rebels as
  rightful as the government, at a peace – or a front that has not moved
  in years with both sides worn out) or a settlement (one country again,
  power shared). The leader of the opposition whose rising half succeeds
  leads the rebels' government – its politics, army and orders – until it
  wins the country, is crushed (back underground) or keeps its land. The
  fronts section shows each civil war's state; the news and the game
  master are told every step.
- **Energy: every country's power plants and the electricity they give.**
  Seven kinds – coal, oil, gas, hydro, nuclear, wind, solar – in gigawatts,
  and a demand in terawatt-hours that grows with the economy (faster in the
  age of electrification). Each start date is history's for the great
  powers and featured countries (the United States of 1950 at 389 TWh,
  coal 47%, hydro 29%, gas 14%, oil 10%; the Soviet Union at 91 TWh, three
  quarters coal; France's reactors in 1991; China's coal in 2022), the rest
  get the era's mix leaned by their own coal, oil, gas and mountains. Coal,
  oil and gas plants burn the strategic resources a country digs or
  imports, reactors burn uranium – a blockade or sanctions that cut the
  imports empty the stores and then darken the plants – and land the enemy
  holds takes its plants out of use. Plants are built from the industry
  line over the years each kind takes: by the player's orders
  (`energy.build`), by the industry minister's own routine, and by every
  other government's planners ahead of the demand they see coming, in the
  era's mix; old ones retire. A front wrecks the plants it runs through,
  bombers wear them down, land that passes for good takes its plants with
  it. A shortage is a cause of growth of its own, darkens the people's
  homes (the energy line of the provision), is a crisis that holds unrest
  up, and is news for the great powers. The uranium a country needs now
  follows its reactors. A new *Energy* tab in the economy panel: demand and
  supply, the mix as a bar, the plants by kind with the fuel each has left,
  the plants under construction and what they take of the industry line.
- **The atom: atomic programmes, the bomb and its stockpile.** Every
  programme history had – the United States, the Soviet Union and Russia,
  Britain, France, China, Israel (never tested), India, Pakistan, North
  Korea, South Africa (given up), the war's German and Japanese attempts,
  Iran's – moves through its stages: a first reactor, the material for a
  bomb, a device, the first test, the hydrogen bomb. In the historical mode
  other governments test on history's days (16 July 1945, 29 August 1949,
  3 October 1952, 13 February 1960, 16 October 1964, 18 May 1974, 28 May
  1998, 9 October 2006); in the free mode by their money and the engine's
  dice, a test that can fizzle. The player's programme runs on the
  strategic direction of research as before, now through the same stages.
  Stockpiles follow history's from the day a country tested (earlier or
  later with it); the player can order its own built up or cut
  (`atom.goal`), paying for what is built. Deterrence weighs in war
  decisions: a nuclear power is far less likely to be attacked – fewer war
  plans against it, crises against it fade at preparation and at the brink,
  the player with the bomb is provoked less – the more so with more
  warheads, a later era, missiles and the hydrogen bomb; a hostile nuclear
  power is a threat however far away. Other governments use one only as
  their nuclear doctrines decide (below). A player's order to use one, in so many
  words, at war with the target and with warheads in store (`atom.use`), is
  carried out by the engine alone: a city's people killed, its plants and
  output destroyed, every government's trust lost and an atrocity
  remembered, the largest economies' full sanctions, unrest at home, and an
  answer in kind from a nuclear power or its nuclear ally, cast by the dice
  before the turn and told to the game master. The atomic programme beside
  the space programme in the science panel: its stages and when the next
  comes, the stockpile, the world's atomic powers, the strikes made. The
  game master is told the atomic powers and their stockpiles, the secret
  programmes, and each country's mix and shortages in a few lines.
- **Save step 47** gives a save from before them its power plants (history's
  for its start date, grown into its own date) and the atomic programmes as
  of its date, the bombs it already counts kept and the player's old atomic
  progress carried into the stages.
- **People and society.** Society is its own tab in domestic affairs, the
  people are widened into classes, and light and heavy industry are two
  parts of the economy (engine/societyRecord.ts, engine/classes.ts,
  engine/industry.ts).
  - *The society tab* (politics, beside parliament, parties, threats and
    sport) shows the people now – population and its change, life
    expectancy, literacy, the age pyramid with the one the record opened
    with drawn in outline – the classes, and charts of how the country
    moved turn by turn: births and deaths a year per thousand, life
    expectancy and medicine, literacy and towns, income per head, the
    poor, the rich and inequality (Gini), unemployment, the people's
    provision, migration and refugees (fled, came, deported) and the toll
    of wars and crimes (soldiers killed, civilians dead, the state's
    victims) with their totals. The record is kept in the save, a point a
    turn, never more than 96: past that the oldest half is thinned two
    turns into one, keeping the later levels and the sum of both turns'
    tolls, so a long game keeps its whole course and loses no dead. A role
    sees what it would know: the minister of the interior and the leader's
    office the state's statistics, other ministers and generals rough
    estimates, the opposition the official figures – less poverty and
    joblessness, longer lives, the moods of a united people, the state's
    crimes kept secret where the regime and the press let it.
  - *The classes*: workers, peasants, the middle class, the intelligentsia
    and the elites – the collective farmers, office workers and
    nomenklatura of a planned economy, the nobility before 1918 – each
    with its share (from the farms, industry, services, schooling and the
    rich), a mood that moves most of the way to what the times make it
    within the year, and what it wants most: jobs, wages, prices, goods,
    bread, welfare, lower taxes, peace, freedom, land, order. Growth and a
    slump, joblessness, prices, the goods and the bread, the social budget,
    taxes, the war and its dead, censorship and the state's crimes, light
    industry against heavy, disorder in the street – each weighs on the
    classes it touches. Angry classes that count put a floor under unrest,
    swell the camps of opinion they lean to (angry workers the communists
    and socialists, peasants the agrarians, the intelligentsia the
    liberals and greens), where new parties rise; the game master is told
    each class's share, mood and want, for the street and the vote.
  - *Light and heavy industry.* Heavy industry's share of output is the
    usual for a country's income (Hoffmann's law: India and China about a
    fifth to two fifths around 1950, Britain and America a half and more)
    and its system – a planned economy leans 25 points heavier: the Soviet
    Union of 1950 stands at 68% heavy, the United States at 55%. The
    government splits the industry line between the two (a slider in the
    economy centre's budget tab, up to 20 points either way; the industry
    ministry's lever for a minister-player), and the industry minister
    moves it on his own – heavy at war or for the plan, light when the
    shops are empty – within three points of a split set by hand. The
    plants follow the money over about six years, faster with more; a
    system changed overnight leaves them as they were. Heavy industry past
    the usual makes the arms money buy more (up to a quarter), money tilted
    to it adds growth (up to 0.6 points a year), but takes goods from the
    shops; light industry past the usual holds the goods up and pleases the
    workers. Every effect is measured from the usual for the era, income
    and system, so the starts play as before. The game master is told both
    industries, the split and what each feeds.
  - *Refugees by age and sex.* Women, children and the old leave first; in
    a war the men of 20–59 stay, called up or kept from leaving. The
    country they leave and the one that takes them in both carry it in
    their cohorts.
  - Save step 50: nothing changes at once; the record opens with the next
    turn played.
- **Nuclear doctrine for computer governments.** "If America takes Russia in
  2023, Putin uses the bomb": every atomic power the computer plays now has
  the doctrine of its era – the Soviet Union's massive answer (a no-first-use
  pledge declared from 1982), Russia's "existence of the state" from 1993,
  lowered in 2000, spelled out for a conventional attack in 2020 and
  extended to Belarus in 2024; the United States' monopoly, massive
  retaliation and flexible response, with its allies (NATO, Japan, South
  Korea) under its umbrella; Britain's minimum deterrent; France's "vital
  interests" and a single warning strike; China's and India's no first use,
  answering only a nuclear strike; Israel's last resort; Pakistan's first use
  against a defeat by India (land lost, the army destroyed, the economy
  strangled, the state destabilised; lower once it had tactical weapons in
  2011); North Korea's regime survival and pre-emption (by law from 2022);
  South Africa's demonstration only; a newcomer's by its regime, lower
  against an enemy with the bomb. At war the engine climbs an escalation
  ladder for each: open threats, a raised alert, a demonstration (a test or
  a warning shot at sea), a tactical strike at the front, a strike on
  cities. A rung is reached when the danger the country sees passes its
  doctrine's line – the capital held, fought for or approached, the
  heartland and the land lost (by output, so a colony's rising is not the
  homeland), the army's losses, the regime about to fall, the economy
  strangled, the enemy on its soil, a nuclear strike on it, its allies'
  danger under its umbrella – and climbed by the dice: faster the further
  past the line, slower for a cautious leader (Gorbachev never goes past the
  alert, Kennedy or Brezhnev past a demonstration, unless struck), against
  an enemy that can answer (its stockpile, missiles, a nuclear ally) and
  under the era's taboo, strongest after the Cuban crisis and through the
  arms-control years; both weigh less the nearer defeat is, and never
  nothing. When the danger recedes it climbs down; when the war ends its
  forces stand down. A strike goes through the atom's machinery – the toll,
  the world's outrage and sanctions (never the player's: that is its own
  decision), unrest at home, an answer in kind by the dice (the player
  answers by its own orders) – and a tactical strike kills and wounds the
  struck side's soldiers in thousands where it falls, its formation there
  falls back and its advance in that war stops for the turn. All of it is
  cast before the turn: the game master is told every atomic power at war,
  its doctrine, rung and danger, and what the engine decided for the
  period, and adds nothing of its own. The army tab's war card shows each
  atomic power's rungs and red lines ("Russia: threats – alert raised"; the
  capital, the heartland, the army… far, near or crossed), and threats,
  alerts, tests, warning shots, strikes and stand-downs are news. With the
  USA at Moscow's approaches in 2023 Russia threatens and raises its alert
  in the first month, fires a warning shot at sea in the second and strikes
  at the front within six months in 18 of 20 seeds (by the fourth in most);
  a border war never goes past threats; the world statistics count the rungs
  climbed and hold the computer governments to no strike in an ordinary
  world, and so does the long run of the ordinary suite. Older saves need no
  step: a ladder begins with their next turn.
- **Repressions and mass crimes, carried out by the engine.** The game
  master would not write an execution or a purge, so the engine decides
  them, records them and writes a fixed, dry line the story is told around;
  whatever the model writes, the line, the result and the order's verdict
  stand (engine/repressions.ts).
  - *A named person.* An order to arrest, try in a show trial, exile or
    execute a minister, a deputy, a party's or a protest's leader or a
    general – written in any of the three languages, any case ending, or
    from the "Repress" square on their card, which shows the odds – is
    carried out by the security service: the chief's competence and
    loyalty and the police state set the odds, the target may be warned
    and flee abroad (less often behind a closed border), the one told to
    do it may refuse (more often when disloyal or of the target's faction),
    and where the courts are free they stop it (never an execution).
  - *Both ways.* The person leaves the post, the party's lead or the
    crowd; an underground loses a quarter to nearly half of its strength,
    a rising whose leader is shot falters. But the victim may become a
    martyr – likelier the harsher the measure, the better known the victim
    and the freer the press – and the cause grows instead; the elites and
    the army fear for themselves and plot, the target's faction most; a
    show trial or a shooting of someone known costs trust abroad.
  - *The organs' power.* Every case and campaign adds to the security
    services' power, which fades when they are given nothing; past 60
    their chief grows ambitious and shields his own plots, and where one
    man rules the leader may turn on him – on the player, when he is that
    chief (Yagoda, Yezhov).
  - *The leader's orders.* A minister of the interior or of intelligence
    under a party, autocratic or military rule is ordered from time to time
    (about one month in nine under Stalin) to repress the man the leader
    trusts least, a plotter, an underground's or a rising's leader – or to
    carry out history's own operation. Obeying wins the leader's ear and
    leaves the player's hands on it; refusing costs influence, may cost
    the player's freedom, and someone else does it anyway; silence counts
    as refusal. A new leader may clear the old one's victims and make the
    executioner answer for them (Beria, 1953).
  - *Mass crimes.* A deportation, a purge of the army, the party or the
    state, mass killings or a famine made by requisitions go down the chain
    of command and can be refused there (a disloyal minister, a pillar
    whose loyalty is low; a democracy's parliament, courts and army refuse
    almost always). Carried out, each is recorded with its toll on the
    people of the provinces it names (the deported sent to the country's
    emptiest provinces, about one in seven dying), and its price: unrest,
    the ruling party's lost support, the elites' and the army's loyalty, a
    split army, anger among the victims' kin elsewhere, condemnation abroad
    by the era's norms and, since 1950, sanctions for the gravest; a
    tribunal after the government falls, an international indictment since
    1993. A purge breaks the plots and takes one of the cabinet with it,
    and its dead leave a gap among the country's grown men; a deportation
    breaks a revolt's base for a while. Never free.
  - *History's own, in the historical mode*, on their dates with their
    toll, wherever the government still stands as it was and holds the
    land: the Armenian Genocide, dekulakisation, the Kazakh famine and the
    Holodomor (1914's twenty years); Aktion T4, the Holocaust, Katyn, the
    Soviet deportations of 1940–49 (1939); the Leningrad affair, Operation
    North, China's campaigns, the Great Famine and the Cultural Revolution,
    Indonesia 1965–66 (1950); Cambodia, Chile, Argentina, East Pakistan
    (1957, 1964); Rwanda, Kosovo, Darfur (1991, 1999); the Rohingya and
    Xinjiang (2014); the children taken from occupied Ukraine (2022). The
    Great Purge of 1936–38 falls between the dates. The player who rules
    sees them coming in the street tab and may stop them, or order a
    deportation or a purge harsher.
  - *The record.* The street tab keeps the organs' power, history's course
    ahead, the repressed with an order to rehabilitate them (one by one or
    all), and the mass crimes with their toll, tribunals and condemnation.
    The news, the turn report, the ministers' views and the world news
    carry the lines in Russian, Ukrainian and English. Nothing to migrate:
    a save from before simply has none of it.
- **Sport: the Olympic Games and the World Cup** (engine/sport.ts, save
  step 43). The Summer and Winter Games and the football World Cup from
  1930 keep history's calendar; in the historical mode history's hosts,
  each chosen on the day history chose it (Tokyo and Sapporo giving up
  1940, Denver 1976 and Colombia the Cup of 1986 on their days too); in
  the free mode, and past the calendar history knows, the committees vote
  about seven years ahead among the bids – wealth, size and the world's
  goodwill weigh, a recent host weighs less, the dice decide.
  - *Hosts lost.* A host that can no longer hold its Games loses them, in
    the historical mode too: conquered, gone, or at war on its home soil
    (a colonial war far away is not), the Games go to a new vote while
    there is time and are cancelled when there is none. A great war – one
    whose weaker side holds a quarter of the largest economy – cancels the
    Games that fall in it or the year after, and no vote is held while it
    lasts.
  - *Results made, never replayed.* Every Olympic event is drawn among the
    countries that come, weighted by people at home, wealth (a poor
    country is held back far more than a rich one lifted), a state sport
    system (the Soviet Union's, East Germany's above all from 1968, and
    what they leave behind after 1990), a sporting tradition, the money
    the player gives sport, the host's edge and the luck of the Games. A
    World Cup is a knockout by football strength and the host's edge,
    upsets and penalties included.
  - *Boycotts and bans.* Countries at war with a host stay away. History's
    boycotts (1976, 1980, 1984, 1988) come again in the historical mode
    while their leader distrusts the host; a great power stays away from
    the Games of an aggressor it condemned, a host whose Games were
    boycotted answers in kind, deep hostility keeps a country home. Bans:
    South Africa 1964–1991 and Russia and Belarus during their war, an
    aggressor under the world body's sanctions, a ban the player calls for
    and the world votes on. The host remembers a boycott, the target a
    call for its ban, and their friends cool too.
  - *Money and prestige.* Hosting costs the host a share of the largest
    economy over the years before the Games and lifts its people when they
    are held; leading the medal table, beating hopes or winning the Cup
    lift them too. The player's money for sport, a share of the social
    budget, costs more above the usual share and saves below it, builds
    the team's form over years and with it a little of the nation's health
    (engine/society.ts).
  - *The sport tab* in politics: the country's place among sporting
    nations and its money for sport; the coming Games with their hosts or
    the year the host is chosen, a bid, a boycott, or giving up the
    country's own Games (an order); the bans; the last Games of each kind
    with their medal table or final. Orders can do the same through the
    game master ("sport"), and a line in the news for every host chosen or
    lost, Games cancelled, boycott, ban, medal table and final, in RU, UK
    and EN.
  - *The game master* is told the coming Games, hosts, bids, boycotts and
    bans, the player's money and strength, and what the engine decided for
    the period, so the story tells it; national champions and record
    holders (the all-Union ones in the Soviet Union) are its flavour.
- **Decolonisation as a process.** Until now no colony ever came free
  unless the game master wrote it (in a USSR 1950 game no African state was
  independent by June 1953). Every colony – land a power rules overseas
  that would be a state of its own – now has a national movement whose
  pressure grows with the era's norm (low before the Great War, rising
  after 1945, all but universal after 1960), the metropole's weakness, the
  wave of colonies already free and war. It climbs from quiet rule to
  demands; the metropole answers – hands it over (talks, a day set),
  offers self-government in a federation (independence later, inside its
  community), puts it off or fights – and a colony kept too long rises in
  a colonial war: a liberation movement with fighters of its own, fronts
  in the colony's roughest provinces, which ends in a handover, the rising
  crushed, or the movement taking the land. No treaty calls a metropole's
  allies into its colonial war, and the war-weariness that ends other wars
  leaves these to the colony's own course.
  - *The historical mode keeps history's calendar* (from 1914 to 2011):
    Egypt 1922, Ireland after its war, Iraq 1932, Lebanon, Iceland, Syria,
    the Philippines, India and Pakistan 1947, Burma, Ceylon, Israel,
    Indonesia after its revolution, Indochina, Libya in December 1951,
    Eritrea joined to Ethiopia, the Rhodesian federation, Sudan, Morocco
    and Tunisia 1956, Ghana and Malaya 1957, Guinea 1958, the seventeen
    states of 1960, Cyprus after EOKA, Algeria in 1962 after its war since
    1954, Kenya after the Mau Mau rising was crushed, Malaysia, Singapore,
    the Caribbean, the Gulf, South Yemen after the Aden emergency,
    Bangladesh 1971, the Portuguese colonies in 1974–75 after their wars,
    the last islands to Brunei in 1984, Hong Kong 1997, East Timor and
    South Sudan. Each is a plan the engine moves toward its day, a few
    weeks either way; a beaten metropole lets go sooner, and the colonial
    wars open and close on history's days.
  - *New states take their modern borders*, the name of their day
    (Dahomey, Upper Volta, Tanganyika, Congo (Léopoldville)) and their real
    first government (King Idris, Nkrumah, Sékou Touré, Kasa-Vubu and
    Lumumba, Ben Bella, Kenyatta…); one the free mode frees far from
    history's day is named by the game master. A movement that fought for
    its land becomes the state; those that joined their metropole's
    community join the Commonwealth or the French Community.
  - *The player's colonies wait for the player's answer.* The foreign
    panel's new Colonies section shows each with its pressure, stage and
    history's day, and four answers – hand over, delay, fight, federation –
    acted on when the turn is played; an order does the same through the
    game master. Left unanswered, a colony's patience runs out. The section
    also lists the world's colonial wars, the independences to come and the
    states lately free, and the news tells each step in three languages.
  - *The game master is told* what the period brings for the colonies,
    the colonial wars under way, the days to come and the player's own
    colonies, and never makes a colony's state itself. Save step 45: a save
    from before reads its colonies from the map on its next turn.
- **Formations that fight on their own, and losses by how they fight.**
  Each side of a war now fights it with formations – armies, corps and
  fronts – each holding a sector of the front with its soldiers, tanks,
  guns and aircraft (the staff masses them where it attacks), supply,
  commander (his character and skill) and task. The player's are the ones
  the game master described where they stand near the front; the rest the
  engine makes from the front itself, an army to about every hundred
  kilometres, and they keep their numbers, commanders and guns from turn to
  turn (engine/formations.ts).
  - *Postures.* Every turn the general staff sets each formation's task
    (attack where the odds are no worse than the era's staffs would attack
    at, or hold) and its commander picks how to fight it – hold, probe,
    offensive or all-out assault – by the odds on his sector, his supply,
    the era's doctrine and his character, with his own dice: a reckless one
    assaults, a careful one waits for the guns, which make his attack
    cheaper when it comes. The player's staff follows its minister's line
    (pressing or holding), other countries' the side that began the war.
  - *Orders to the armies.* In the Army tab's Command section each
    formation can be given an order – hold the line, take ground, an
    offensive, an all-out assault, fall back, a new commander (bold,
    steady or careful, named or not). Orders come first, but the general
    staff decides how: by its chief's competence and loyalty, the
    commander's character, supply and the odds an order is carried out as
    given, late, half-heartedly or badly, and the turn says which. With no
    order the staff and the commanders carry on.
  - *Each sector's turn told.* The Fronts section shows, for every turn,
    each formation's fight: "Assault at the Somme: 57 thousand lost, 2 km
    gained", the enemy's losses against it, prisoners taken and the fate of
    the order; the game master is told the plan before it writes the turn.
  - *Losses by posture and defence.* An attack that fails costs the
    attacker 2 × Δ and the defender 0.7 / Δ of the fight, where Δ is the
    defence's advantage: the era's (machine guns and wire in 1915–17, mines
    and drones since 2015), the months the line has stood, the ground and
    its rivers, less the attacker's guns, gas (1915–18), tanks and aircraft.
    A failed assault on the trenches of 1916 costs 10–20 times the
    defender's loss in a week; a breakthrough turns it round, with
    prisoners; a quiet line costs both sides alike, more for the side under
    the guns being gathered against it. A season on the Somme comes to
    about 1.3 : 1, near history's.
  - *Lines dig in.* Every front province counts the months its line has
    stood (`dug`): an attack needs that much more edge to gain ground there,
    and a lodgement dug in is as hard to clear – between the two the line
    stands, most in 1915–17, in Korea's second year and since 2015.
- **Island parts.** A landing on one part of an island (Corsica, Cyprus,
  Taiwan on the finer maps) no longer takes the other parts beyond what its
  ships keep supplied: no side gains ground, breaks in or probes where its
  reach is below 0.15, as the world statistics count it.
- **Each role its own game.** The leader keeps every panel as before. A
  minister governs their own ministry's panel – the foreign minister
  foreign affairs, the interior minister politics, the general staff's
  minister the army, the finance minister the budget and the industry
  minister the trade deals, the science minister research – and only reads
  the rest; a general commands the army and reads the rest; the opposition
  runs its party and plays parliament from its benches, and reads the
  economy, the army, foreign affairs and research. A panel the role only
  reads says so and why, and has no buttons that do the government's work.
  - *What a role knows.* Along the top and on the panels it reads, a role
    that does not govern sees its own country as it would know it: a
    minister their ministry's figures exactly and the rest as estimates
    (≈, with a range); a general the army; the opposition the official
    figures – the true ones under a free press, dressed up under a
    dictatorship as far as the kind of rule and the press law let the
    government (more growth, less inflation, joblessness, debt, deficit
    and unrest), with the reserves and the army kept secret – and beside
    each the rumours, as near the truth as the movement's press and friends
    inside get them. The game master is told the same limits.
  - *Proposals to the leader.* What lies beyond a minister's or a general's
    post they propose from that panel, up to two a turn; the leader takes
    each up or not by the engine's dice – the kind of rule, the player's
    influence and how far the leader trusts the colleague whose field it is
    – and the game master plays an accepted one as the government's own.
  - *Inside the government.* The post panel shows how the leader hears the
    player, a minister's colleagues with their factions and standing, the
    plots against the player that anyone whispers of, a general's general
    staff and the other commanders, the career so far and the proposals
    waiting.
  - *The party.* The opposition's own panel is the party's: its
    organisation, its programme, coalitions with other parties – offered
    there and taken up or turned down by the engine's dice, the nearer
    their ideas the likelier, an ally bringing half its voters to an
    election and joining the government if the movement takes power – and
    the campaign, with how far the movement and its allies are from
    winning. In parliament it tables its own bills, changes of law, early
    elections and motions of no confidence where its party holds seats;
    the government's parties vote against, the rest of the opposition
    leans for, and a carried motion of no confidence is the government's
    crisis. The politics panel gives it moves of its own on other parties
    and in the street, and keeps the government's intelligence on plots to
    itself.
- **Hints inside hints, as in Crusader Kings.** A hint opens on hover,
  keyboard focus or a tap, and a highlighted word inside it – in the
  accent, underlined – opens its own hint, up to three deep; a word already
  explained further up the chain opens nothing again. The chain stays open
  while the pointer is in any of its hints and closes a moment after it
  leaves; a click pins a hint, Escape closes the innermost. A glossary of 48
  terms in Russian, Ukrainian and English – GDP and growth, the budget
  lines, debt, interest, reserves, inflation, unemployment, the five needs
  of provision, war footing, mobilisation, readiness, supply, will,
  war-weariness, resistance, command of the air and the sea, blockade,
  landing, theatre, front, contested provinces, sanctions, pledges, blocs,
  the Security Council, the veto, Uniting for Peace, support, stability,
  unrest, plots, factions, loyalty, research directions and society's
  strata – says what the engine does with each. The top bar's figures, the
  economy centre's overview, budget lines and causes of growth, the
  provision panel, the war means and outlook in the foreign and army
  panels, and the UN cases use them (`components/ui/Tip.tsx`, `Term.tsx`,
  `i18n/glossary.ts`).
- **Parties that live and die.** The engine, not only the game master,
  decides when parties end and begin. A banned or underground party keeps
  an organisation (strength 0–100, on its card) that the state wears down
  – faster under a hard police state (its laws, a loyal police and
  security service), a steady regime and orders that strike at it, slower
  with a foreign backer, mass discontent or a war on the land, which also
  draws the state's forces away – until it is crushed or fades away. In a
  Soviet game of 1950 the Forest Brothers end in 1951, the Lithuanian
  partisans in 1952 and the OUN, backed from abroad, in 1954; in the
  historical mode the undergrounds history broke (the OUN–UPA, the
  Lithuanian partisans, the forest brothers, the Polish underground) follow
  its dates. A camp of opinion no party speaks for, in a slump, a war, a
  scandal or a generation later, gives rise to a new movement (underground
  under a police state) that the game master names in the next turn; a
  divided party (power lost, ideas moving fast, a coalition partner far
  away) may split, two small legal parties close in their ideas may merge,
  and a fringe party folds when a larger one speaks for its people. Each
  change is news, the game master is told which parties ended and cannot
  bring them back under any of their names, and the parties tab folds the
  ended ones into a short list with how and when. Saves get the strength
  of their outlawed parties (step 40).
- **Ministers who work every turn.** Each minister now does his ministry's
  routine on his own, unasked: the economy minister keeps the deficit and
  the debt within the era's norms (spending trimmed and taxes raised, the
  army spared in a war, or more for industry when there is room); the
  foreign minister renews a bilateral treaty about to run out, answers the
  notes of a country that provoked or threatens the country, tends the
  ties of the ally that trusts it least, eases the tension with a rival –
  or, a hard-liner, holds a firm line; the interior minister polices the
  biggest protest (within the law, or hard), watches the opposition and
  may uncover a plot, and keeps the country calm; the chief of staff puts
  the most pressing ministry first on the leader's agenda (it works better
  that turn), keeps the cabinet together or looks after the leader's
  image; the general staff keeps the fronts holding or pressing and drills
  the recruits (formations of their own come with item 9); intelligence
  works its networks where the danger lies (the government knows more of
  that country) or watches the elites; the science minister moves the
  research split towards his causes and the directions left behind;
  industry orders arms to make good the army's losses and lays in the
  stores the people's provision draws on; the head of the space programme
  sets its share and what it puts first. The engine decides what each may
  do – a small menu per ministry, within its means – and picks by the
  turn, the minister's causes and character; competence sets how well it
  is done and the chance of a botch (an incompetent minister botches a
  routine month in ten), and a disloyal minister serves his faction
  instead. The acts are cast before the turn, seeded and pure like the
  plans of governments abroad, so the game master tells what came of
  them and the engine applies them; each minister's view of the turn hears
  what he did, and the turn report tells each in his stage. The
  government's word comes first: a standing directive, an order of the
  turn in his field or a lever set by hand (the budget, the research
  split, the space programme) holds a minister to it, and a lever set by
  hand stays the government's word – the minister keeps within two points
  of it from then on. In the cabinet's tasks a minister can be told to act
  "only on my orders"; the player's own post when playing a minister is
  never acted for (`engine/ministers.ts`). No save step: what saves gain
  is optional.
- **The ChatGPT plan in Settings.** Under the game master, "ChatGPT plan"
  shows each limit window the plan reports – the 5-hour and the weekly one
  on ChatGPT plans – as a bar of the share used (orange from 75%, red from
  90%), when it resets ("resets in 2 h 14 min – 23:24") and when the
  numbers were last heard, after the last answer. When ChatGPT sends no
  numbers it says so plainly instead of drawing zeros. The game reads what
  OpenAI's Codex CLI reads from ChatGPT's backends (`x-codex-*` usage
  headers, a `codex.rate_limits` event, `resets_at` / `resets_in_seconds`
  on a limit error); Sign in with ChatGPT documents none of them, and on
  29 October its refusals carried none, so for now the block mostly says
  that. The latest numbers stay in `~/.gulf-of-trump/plan-usage.json`
  (numbers only) and are forgotten on sign-out; `GET /api/ai/usage` serves
  them to the page.
- **The usage limit as the game's own red dialog.** When the plan runs out,
  a dialog in the game's red opens over any screen: the limit is reached,
  the time until it resets counts down live (or it says ChatGPT did not
  tell), and what to do meanwhile – wait and play the turn again, play on
  with the offline game master until the reset (it hands back to ChatGPT
  by itself), or check the plan on ChatGPT. Other errors keep their notice.
  The header chip's dot turns red while the limit stands.
  `GOT_MOCK_PLAN=usage` or `limit` makes the mock pretend, for work on
  these screens.
- **The demo site in Russian and Ukrainian, for search engines too.** The
  front page, every date and start, About and Privacy have their own
  addresses in each language – `/ru`, `/uk/new/1939/eve` – rendered on the
  server in that language, with `<html lang>` to match; English keeps the
  bare addresses. Opening `/ru` sets Russian for the whole app, and picking
  another language in Settings opens the same page at that language's
  address. Each page has its own title and description ("1 September 1939 –
  The Invasion of Poland"), a canonical address, hreflang links between the
  three languages, and a link-preview card: the date's scene in oil under
  its year (`npm run og`). The sitemap lists every page in every language,
  structured data describes the game, the dates and the questions now
  answered on the demo's front page, and a date's page tells its story and
  links the other dates. Unknown addresses get a 404 in all three
  languages. Slots for Yandex and Bing verification codes; docs/seo.md has
  the owner's steps.

- **Trade talks.** A deal is no longer only signed or declined. The market's
  offers can be countered, any government can be offered a deal of your
  own, and a deal in force can be reopened once a turn. The terms are
  fields – volume, price, term, payment in money, in goods or on credit, and
  terms besides (recognition, votes at the world body, a base, mutual
  assistance, technology, exclusivity, asked or given). The card shows the
  other government's stance (eager, cool, hostile) and why, the likely
  answer before the offer goes, and the offers so far. The other side
  answers at once by the engine's dice, from its need of the good, the
  other suppliers or buyers it has, its ties and claims, rival camps and
  your record of keeping deals: it signs, counters (twice at most) or walks
  away, and haggling hard costs its trust. A counter left unanswered lapses
  with the turn. The game master hears every offer and answer.
- **Deals that live.** Deliveries fall short under a blockade of either
  side's sea trade (not overland), partial sanctions between the two, or a
  shortage of what you sell; a deal cut below 60% two turns running breaks,
  and a partner you failed remembers it. A deal binds both sides: its
  partner's trust grows while it runs, and tearing it up costs it. On
  credit the buyer owes the seller until the deal runs out; a treaty of
  mutual assistance in the terms is founded with the deal and ends with it;
  votes pledged are cast with you at the world body; a good promised to one
  buyer alone is offered to no one else. The turn report tells signings,
  refusals with their reason, lapsed and renegotiated talks, cut deliveries
  and torn-up deals. Saves need no new step: a proposal left waiting in an
  older save gets the engine's answer when its turn is played.
- **Each person is read aloud in a voice of their own.** A minister's
  answer and view, a deputy's word, a foreign leader's letter, a speech in
  parliament or at a summit and a protest leader's reply are read by a
  voice of the speaker's sex where the computer has voices of both, picked
  by their name so the same person always sounds the same, and at a pitch
  of their own – so people differ even on a computer with one voice; the
  game's own Ukrainian and Russian voices pick their speakers the same way.
  The narration keeps the voice chosen in Settings, where "Each person in
  a voice of their own" can be turned off.
- **Ask a minister by voice from any tab.** The minister's line under the
  army, economy and other tabs takes dictation like the cabinet does.
- **Everyone speaks in a voice of their own.** Each minister, candidate
  and deputy gets a speech profile when the game master first names them –
  two or three pet phrases, the register they speak in, how they argue and
  what they never say – and their conversations, views and private words
  are written in it; a real person's is how they really spoke. Someone
  named before voices were kept gives theirs in their first answer. The
  minister's "About" tab shows it. Foreign governments' letters, summits,
  sittings of parliament and talks with protest leaders are written in
  each speaker's own voice, never the same boilerplate.
- **Your delegation's vote.** On a case of aggression before the world
  body your country sits in, the foreign panel's resolutions take an
  instruction for your delegation – for, against, abstain, or as usual
  (against a friend, for an ally) – and the votes still to come follow it.
- **The civilian toll of every war.** The game master now says which of a
  period's deaths were civilians a war killed – bombing, shelling,
  massacres, a siege's hunger – and with which war; each war keeps them
  beside the soldiers. The war's card shows a "Civilians" column (estimated
  under the fog of war for others), and the game master reads the toll so
  far.
- **A long mobilisation wears the country down.** A year of war with over
  a third of those who can be called up in uniform is a warning, two years
  with half a crisis: families want their men home, factories and farms
  miss their workers. It holds unrest up like any hardship, shows among the
  crises and is told to the game master (the player's country only).
- **Ministries closed, reopened and created.** Under the cabinet's
  ministries: close the one on screen (not the chief of staff's office, not
  your own ministry as a minister) – its minister leaves the government, its
  deputies, their plots and its directives go, its work passes to the chief
  of staff; reopen a closed one, its post vacant; or create a new ministry
  with a name and a portfolio in your words, up to twelve in the cabinet
  whichever were closed – its name given in each language by the next
  turn's game master. A new ministry is a ministry like any other: a
  minister to appoint, a conversation in its own voice, deputies,
  directives, reports; its tile shows the name without "Ministry of". The
  game master is told the cabinet's shape and what changed, fills no closed
  post and reports nothing for it; the turn's report lists the changes.
- **A protest's card on the map.** Pointing at a protest's marker (or
  tapping it) shows what it is: its stage and size with the last turn's
  growth, whose government it stands against when not yours, its demands,
  who leads it, its support, organisation, dead and foreign sponsor, and
  since when. A click on a protest against your own government opens it
  in domestic politics, on the street; one abroad picks its country.
- **Cards for the map's arrows and front lines.** Pointing at an arrow of
  the turn shown tells who moved, how (an advance, a landing, a liberation,
  a push on the front, a counter-attack), against whom and through which
  provinces; pointing at a front line names its war, its sides, since when
  and any truce. A click on either still picks the province beneath.
- **A post renamed by order, or by hand.** An order such as "the chief of
  staff is to be called Commander-in-Chief from now on" renames the post
  and keeps its holder: the game master answers it as "retitled", the
  cabinet shows the new title, the turn's report says so. The pencil by a
  minister's title in the cabinet renames it at once, and the next game
  master is told.
- **A parliament that goes.** A parliament dissolved in play – a coup, a
  decree, a constitution without one – leaves the game: its tab disappears
  from domestic politics, the parties lose their seats, the tile reads
  "dissolved" with the date, laws come by decree and the game master stops
  asking to describe one. Where the regime had none on the start date, it
  never appears. A parliament elected or convened again brings its tab
  back; the turn's report tells both.
- **Army headquarters on the map.** Each of the player's armies, corps,
  fronts and reserves, as the game master last described them, gets a
  headquarters where it stands: a star for a front, a flag for an army, the
  size of the other markers at every zoom. Its card names the formation, its
  divisions, theatre and commander; a general's own command is orange.

- **Armed forces by type.** Aircraft are fighters, attack planes and
  tactical bombers, strategic bombers and transports; ships are capital
  ships and carriers, destroyers and frigates, submarines, and landing
  ships with transports; armour is light, medium, heavy and main battle
  tanks with infantry fighting vehicles. Each does its own job: fighters
  against fighters and air defence decide command of the air, attack planes
  weigh most at the front, strategic bombers take a little of the enemy's
  output and arms industry, submarines and a fleet that commands the sea
  cut its imports, landing ships and transports carry an army over the sea,
  and tank types weigh differently in a breakthrough. Every country starts
  with the era's mix for the size of its forces, the great powers with
  their own (the Soviet fleet of 1950 mostly submarines, the Wehrmacht's
  tanks of 1939 mostly light); the counts of the day stay those of the
  combat types, the support types come on top. The army panel shows the
  types under each kind with what each does on hover, the country card on
  hover over the kind. The game master reports losses by type and turns the
  player's orders to build ("200 landing ships") into orders industry
  serves first from the arms money, within two years of it; save step 37
  splits an old save's totals by the era's mix.
- **The space race.** Every country's rocket programme races history's
  twelve feats – an intercontinental missile, the first satellite, an animal
  and a man in orbit, reconnaissance and early-warning satellites, a
  spacewalk, a crew around the Moon and on it, a station, a reusable craft,
  satellite navigation – by the game's dice and its means: a share of the
  research money, rockets, industry and the head of the programme. The race
  can go either way. Firsts bring support at home, trust abroad and a
  headline; missiles and early warning raise a nuclear power's deterrence a
  little, and reconnaissance satellites sharpen the fog of war. The science
  panel shows the programme, its next feats and the world's firsts.
- **Launch sites** – Kapustin Yar, Baikonur, Plesetsk, Cape Canaveral,
  Vandenberg, Hammaguir, Kourou, Jiuquan, Uchinoura, Tanegashima,
  Sriharikota and more, each from the year it opened – stand on their
  provinces, change hands with them, show on the map and can be ordered
  built.
- **The head of the space programme**, a minister of the cabinet while the
  government runs a programme: Korolev, von Braun, Glennan, Webb, Qian
  Xuesen, Itokawa, Sarabhai and others, with portraits where a free picture
  of the right person exists. Ask them and give them directives as other
  ministers.
- **A ninth date: the space race, 4 October 1957**, and its eve, 27
  September, before Sputnik: the decolonised and the still colonial world of
  that autumn, Algeria at war, the Syrian crisis, the Malayan Emergency,
  Castro in the Sierra Maestra, NATO with West Germany, the Warsaw Pact,
  SEATO and the Baghdad Pact, a scene of Sputnik on its card.
- **The full report from the chronicle.** An unfolded turn in the
  chronicle has "Full report", which opens it whole, as it opened at the end
  of its turn.
- **The world answers aggression, and the UN acts.** In a 1950 Soviet game
  the player attacked Turkey, Afghanistan, Iran and Greece and nobody
  sanctioned the Soviet Union in three years: a war was remembered by its
  victim alone, the West could not sanction a country it already fought in
  Korea, and the UN did nothing. Now an attack on another country is weighed
  by the era's norm against conquest (faint in 1914, firm after 1945), the
  attacker's weight against the victim's and its other attacks within a
  year – a second and a third weigh more. Every government with a stake
  condemns it and loses trust in the attacker; rivals, democracies and the
  allies of a great power that opposes it impose sanctions; those who fear
  it arm and look for a bloc sooner; up to three strong governments send
  the victim arms from their stores while the war lasts; since 1950 a rival
  great power pledges to defend the victim's neighbours, and the victim
  itself after the gravest attacks, which brings it in by treaty. The world
  body meets in emergency session the same turn and votes condemnation,
  then sanctions, then a call for collective action, by its members'
  stances: a permanent member's vote against is a veto in the Security
  Council, and from 3 November 1950 (Uniting for Peace) the General Assembly
  takes up what a veto blocked; before 1945 the League of Nations votes in
  its Assembly, expels a member that attacked and calls no one to arms.
  Members that voted for sanctions impose them, and a call for collective
  action opens plans to enter the war and raises the odds of going. The news
  tells the outcry, the session, each vote with its count and veto, arms and
  pledges in three languages; the war's card shows how grave the attack was
  judged, who condemned, sanctions, arms, who may enter, pledges and votes,
  with hints, and the blocs list the world body's cases; the game master
  reads one line. A lone small war far from anyone draws a shrug. Saves keep
  the cases (save step 33).
- **1950 as it was:** the Truman Doctrine (America's word to Turkey and
  Greece), the Cold War's distrust between the blocs and between Tito and
  Stalin, and Greece and Turkey joining NATO in February 1952 in the
  historical mode.
- **Wars end when nobody is left to fight, and the war panel says how they
  will end.** A government that holds no land goes into exile while allies
  fighting for it, a host, its soldiers abroad or resistance at home keep it
  going; its standing fades without them, and at nothing it capitulates. With
  neither allies nor a host it capitulates at once: it leaves its wars on the
  winners' terms, out of its blocs, and dissolves. Under every war the panel
  shows each side's state – holding, collapsing, broken, in exile – what
  would end the war (the will falling below 25, the last provinces, allies
  leaving, a government in exile giving up, a request for terms) with how
  close each is, and the likeliest in a sentence; the game master reads the
  same.
- **Provisional governments.** An occupier can set up a government of a
  country's own people in land it took: the player by order or from the
  country's card (name, leader, the land at once or over months), the engine
  checking that the country is taken or mostly held; governments abroad now
  and then instead of annexing a country that capitulates. It is the country
  brought back or a new one beside an old government that fights on, tied to
  its patron by treaty, on the map in its own colour. Its people's
  acceptance calms or stirs resistance; the patron's allies recognise it,
  rivals refuse at a cost in trust. The player can later grant it
  independence or annex it.
- **Peace on terms.** When the player's enemy collapses or asks for terms,
  the war panel offers the terms as orders – annex, a provisional
  government, restore, disarm, reparations – each applied by the engine.
  An enemy's request for terms now stands for a month for the player to
  answer, instead of being refused in its name the turn it was made.
- **Finer provinces, a prototype behind a flag.** `npm run maps -- --fine
  1994` builds `world_1994_fine.json`: about 6,300 provinces instead of
  2,700 – Natural Earth's divisions kept where the generator used to merge
  them (France's departments, Japan's prefectures) and the large ones split
  by land and people into parts named after their towns. Development builds
  play it with `NEXT_PUBLIC_GOT_FINE_MAP=1`; a save of the standard map is
  carried over part by part (save step 35, which changes nothing on the
  standard map). The plan, the numbers and the steps to switch every era
  are in docs/map-plan.md, "Finer provinces". The standard maps are
  unchanged; `npm run maps -- --era <year>` builds one era.
- **The statistics run covers every date, for twenty years.** `WORLD_STATS=1`
  now plays all eight dates (1914, 1939, 1950, 1964, 1991, 1999, 2014, 2022)
  twenty years forward, up to a hundred seeds a date in pieces
  (`WORLD_STATS_ERA / MODE / SEEDS / FIRST / YEARS`, every seed cached), with
  date-aware bounds (more wars allowed in the world wars and the breakups
  after 1991, the growth bound scaled by the years played) and new numbers:
  how often governments lose free elections (after a slump, in a boom),
  elections put off in wartime, and the spread of growth between countries.
  `docs/playtests/world-stats.md` puts every date on one page.
- **Elections put off in wartime.** A national election that falls due in a
  country with the war on its own soil, or a strong enemy holding land near
  its heartland, is put off a year at a time and held soon after the peace
  (Britain and France in 1940, Finland in 1943, Ukraine in 2024); the news
  says so and why, and the game master is told no vote is held. The player's
  own election is put off under martial law or with the war on its soil,
  unless the orders lift martial law and the vote is held anyway.
- **Economies that can diverge.** Each country's economy drifts to a trend of
  its own instead of one trend for its era: the frontier's growth per head,
  catching up with the frontier as far as the country's literacy,
  government, stability, open trade and peace allow, and its people's
  growth. Japan, West Germany and Italy of 1950 and South Korea of 1964 grow
  fast; a country that cannot yet read, an unstable, closed or war-torn one
  lags; a rich one grows at the frontier's pace. The economy panel's trend is
  the country's own.
- **Demography that follows the game.** Every country's age cohorts are kept
  from the day its record opens – the start date's profile and scars, or an
  old save's own year with the gaps its wars left (save step 38) – and from
  then on they age, children are born by the country's own schooling, towns,
  income, child survival, wars and slumps, and people die by its income, the
  decades' medicine and the player's medical research. Its natural growth
  moves its population; a game begun in 1950 or 1964 grows by its own births
  and deaths rather than the 1990s' pace its map carries. Two histories from
  one start end with different pyramids; an untouched one stays close to the
  real.

- **The "other" budget line matters.** It is the administration, police,
  courts, roads and the state's upkeep, with a usual share of a seventh of
  revenue. Kept below it, the state runs down over months – the deeper and
  the longer the cut, the more – costing growth (a new cause on the economy
  panel), order (a crisis that raises the floor under unrest) and housing,
  and mends once the line is restored; above it more brings nothing. The
  line's hint gives its usual share; the game master is told it is no purse
  for every order, and one answer cuts it no lower than half its usual share.
- **Finer provinces in every era.** Each date plays a map of about 6,300
  provinces instead of 2,700 (`npm run maps -- --fine <year>`):
  Natural Earth's divisions kept where the generator used to merge them
  (France's departments, Japan's prefectures, Vietnam's provinces) and the
  large ones split by land and people into parts named after their towns –
  Manchuria, Siberia, Iran and Indochina no longer move a vast province at a
  time. A save of the standard map is carried over part by part when it
  opens (save step 35): owner, holder, people, occupation and resistance to
  every part, a front laid out again from the side holding part of it, the
  chronicle, formations and protests moved to the parts. Every standard
  province is still found on the finer map, so scenario data and old saves
  resolve. The `NEXT_PUBLIC_GOT_FINE_MAP` flag is gone.
  - Slivers the finer cut makes along the historical source's loose borders
    have their owners of the day (Belfort French and Metz German in 1914,
    Jehol Manchukuo's in 1939, Nuevo Laredo Mexican); some are right where
    the standard map was not and stay (Vyborg and Ladoga Karelia Finnish
    and Transnistria Soviet in 1939, Trieste Italian after 1954).
  - Lorraine's iron, Upper Silesia's coal, Hunedoara's mines and Sakhalin's
    oil lie in the provinces that hold their mines, on the right side of the
    1914 and 1938 borders.
  - The 1950 Indochina front is laid out by province: the French hold Hue
    and the road to Quang Tri, the Viet Minh contest a third of each Red
    River Delta province. Guerrillas with no land of their own (the Viet
    Cong in 1964) fight in every part of a province at their share.
  - Fronts move by land, not by province: pace in points of a 10,000 km²
    province, breakthroughs and pursuits counted by area. Manoeuvre is
    faster and a pursuit opens more of the front at once, so Poland 1939
    falls and Korea 1950 reaches the Pusan corner on the finer maps;
    Ukraine 2022 stays a slow front. Hainan falls in the third month.
  - The game master's prompt groups the player's interior provinces by the
    province they lie in, one line each (the USSR in 1950: 19,900 tokens
    instead of 25,700; 15,800 on the standard map).
  - A turn walks the map once where it walked it once a country (provision,
    incomes under the fog, homes at the fronts, beachheads): a new 1950
    game as the USSR takes 1.5 s a turn instead of 2.2 s, Ukraine 2022 1.2 s
    instead of 2.6 s.
  The plan and the numbers are in docs/map-plan.md, "Finer provinces".

- **Each person speaks in their own way.** A person about to speak gets a
  short speech profile, written once by the game master in the player's
  language: their register, a few turns of phrase, how they argue and lead
  a talk, what they avoid and their habits of speech – from the record for
  a figure of history, from the traits and manner of an invented one,
  describing manner, never caricature or stereotype. It goes into every
  prompt where that person speaks: the ministers' chat and their views of a
  turn, a deputy in private, letters from another government (its leader),
  meetings held in person and talks (those who answer), and sittings of
  parliament (the party leaders). It is asked for only for people about to
  speak – a question being written to a minister, a meeting, sitting, talks
  or letters opened, a minister's view due – at most four new ones a turn,
  in the background, and never holds a turn up; the save keeps it by person
  and language, about a thousand characters at most each, for up to 60
  people. The offline game master gives a plain one from the traits and
  manner. Old saves load as they are.

### Fixed
- **Pinning an order keeps it.** Pinning changed the draft and the
  standing list from the same old state, the second change undoing the
  first; both now build on the latest.
- **A government that is gone keeps no land.** A government an occupier
  had set up, at war with its patron again and beaten, handed its land
  "back" to itself as it gave up, and went on owning it once dissolved – a
  country out of the game holding a whole country (Rwanda, set up by DR
  Congo, in a 2022 game). Its land now goes to whoever holds it, and a
  dissolved government owns nothing.
- **An insurgency that wins its land is a state.** A movement that fought
  on the winning side and held its province when the beaten country gave up
  its land (Abkhazia after Georgia's defeat, in a 1999 game) got the land
  but stayed a movement, owning a province from outside the game. It is a
  state from then on, as at a peace it asked for.
- **1957's people grow by their own births and deaths.** The date plays
  on the 1994 map, as 1950 and 1964 do, but was missing from the dates
  whose people grow at their own pace rather than the map's later one.
  The world statistics now play 1957 too: it had no horizon and ran
  without end.
- **A crushed rising leaves no foreign army behind.** A country that fought
  the rebels and held their provinces kept holding them once the rising was
  crushed and the land was the government's again – Russia on four of
  Belarus's provinces with no war against Belarus, in a 1999 game. That
  land now goes back to the government, unless the foreign army is at war
  with the government too.
- **The economy loop, after its audit (docs/audit/economy.md).** Ukraine's
  2022 campaign on quarterly turns no longer shrinks 21% a year behind a
  front that has stopped, nor runs its debt to fourteen years of GDP.
  - *Losses of level, not of growth.* A power shortage, trade cut off, a war
    on the country's own soil and strategic bombing hold output below its
    level while they last and give it back as they end – a gap, not points of
    growth taken every year for as long as the cause stands. The panel shows
    them on a line of their own ("output held down"), and the game master is
    told them apart from growth's causes. The demand for electricity follows
    the output they take; a heavy appetite for a resource (Ukraine's iron)
    goes with the land that justified it.
  - *The war's toll on power.* A front wrecks the plants of the land it runs
    through and no further, and they are repaired once it goes; land an
    enemy holds is off the supply and the demand alike. Bombing's toll on
    the plants is inside its toll on output, and a nuclear strike takes the
    city's demand with its plants: each is charged once.
  - *The player's credit.* With no reserves, lenders lend a tenth of GDP a
    year, nothing past 150% of GDP in debt and nothing for three years after
    a default; the rest is printed, not borrowed as well, and prices rise as
    far as it is printed. Past 300% of GDP the state defaults – the player's
    as any other – and the default is a crisis. The pull a borrowed deficit
    puts on prices is bounded. The economy minister counts the interest in
    his deficit, cuts or taxes even at war once the debt has run away, and
    says what the debt is instead of calling it "within the norms".
  - *Shortages as deep as the cut.* The stores refill by the imports that
    still come, so a cut of a tenth no longer ends in a permanent shortage;
    a shortage is the share cut off once the stores are empty, and its toll,
    its push on prices and its crisis follow that share. Gold is never short.
  - *Money counted once.* The society tab deflates 1973 and 1979 by the
    economy's own dollar (real incomes no longer sank 2–6% a year); the men
    under arms pay their labour once, by the draft, and a long mobilisation's
    strain only the rest; crises of one cause (power, provision, shortage;
    recession and unemployment) count once under unrest; sport below its
    usual share saves nothing from nowhere; a trade deal for a resource the
    accounts already export moves only its premium; plants, weapons and
    warheads are priced in the era's dollar like GDP; the industry line is
    spent once: what the plants take past their usual share builds no
    consumer factories.
  - *Joint projects.* A pair is not asked again for three and a half years
    after an offer lapses, is refused or is built (an offensive, a year); the
    player is offered one at most every three years; the lead is the largest
    economy that can pay; no offer to a government at war on its own soil or
    with its debt past twice the era's norm; pipelines, railways and canals
    join neighbours only.
  - *The books the player reads.* Projects, the Games, warheads and launch
    sites paid outside the budget count in the deficit and are shown under
    it; a crisis that caps growth is named beside growth's causes; the
    statistics report real growth beside nominal.
- **Twelve dates, not eight.** The front page, its search description
  and the Store listing still spoke of eight turning points.
- **The politics loop, as its audit found it** (docs/audit/politics.md, all
  22 findings):
  - **An election the answer leaves out is held.** One missed vote wiped
    the player's election calendar for good; the engine now holds it by the
    parties' support (seats by D'Hondt, a vote on the record), and a lost
    one is the leader's fall. Elections suspended by law put the vote off
    a year at a time and the game master reads "suspended by law".
  - **The cabinet's plots strike by their own dice.** A cabinet plot past 60
    let the game master end the game before the engine's plot struck; the
    fall test now leaves them out, and the engine's own strike brings the
    government down without asking again.
  - **Losing a civil war leaves the fallen leader.** "Stay with the person"
    made the player the rebels' leader; the fallen one is recorded first.
  - **No coup trap.** A junta promises a vote in two to six years, the next
    attempt waits two or three, the state loses 3 stability, not 10, and a
    junta's base risk is no longer the highest; coups breed coups for ten
    years after one, whatever the government since. The statistics count
    coups that repeat within five years.
  - **A colonial war is a war away.** France's elections were put off for
    the whole Algerian War; a colony's land is told from the metropole's own
    soil for elections, the classes, the parties, war-weariness, the
    occupation crisis and the economy's front at home.
  - **The regime after a fall the player plays on from** is the junta's only
    until the game master names it anew; parliament reads it the same way.
  - **One floor under unrest.** The crises, war-weariness, the classes and
    the strain hold unrest in one step at the end of the turn, so a
    minister's calm or a medal no longer undoes a hardship floor; the game
    master reads the floor and which unrest and loyalty the engine moves
    itself, and a pillar moves at most 20 a turn in all.
  - **Undergrounds worn by one hand.** The interior minister's watch is one
    of the period's blows, an order already carried out as a case is not
    struck again, and a crushed rising restores only the parties it
    outlawed; the old government's party is not worn down while it fights.
  - **Abroad, a war's dead lower support once**, as war-weariness.
  - **The story is told the engine's fall test**, loyal army and police
    included, and the election's pause by people, as home reads it.
  - **An interior minister brings bills and laws** and proposes elections,
    postponements, confidence votes, amendments and emergency rule to the
    leader.
  - **The country the player leaves for the rebels** keeps its politics
    abroad: support, stability, elections and coups.
  - **Losing the government outside an election is a fall** (deposed), as a
    minister falls for the same.
  - **A civil war counts as a regime change's cause**, and a government that
    came by one says whether it was a coup, a revolution or a rising.
  - The families' protest dispersed or conceded stays home a while; a
    purge's arrests go on the repressions' record; a minister's economy
    panel shows his estimates; support abroad keeps its decimals after
    sport, joint feats and crimes.
- **A client government fights its patron only for its independence.** A
  government set up by a victor (DR Congo's in Rwanda, in one long run)
  could see its patron leave the treaty between them, quarrel with it and
  begin an ordinary war on it. Now neither leaves that treaty and they have
  no incidents, crises or war plans between them; a client turned against
  its patron – its trust at −50 or worse, or a new government hostile to
  it – declares itself independent, the treaty ends, and the patron lets
  it go or fights a war to keep it, as its regime, appetite and strength
  decide. A civil war inside the client goes on as before.
- **Sanctions lifted stay lifted for a year.** A government that lifted its
  sanctions on a country – trouble at home, a quarrel that ebbed – was
  drawn back into an ally's new sanctions on it within months; an ally now
  joins only if it has not lifted its own within the year, and its
  sanctions carry the reason of the plan it joins.
- **The world and diplomacy loop, as the audit found it**
  (docs/audit/world.md, findings 1–22).
  - *Treaties bind where they say.* NATO is called to the North Atlantic, the
    Rio Pact to the Americas, ANZUS and America's treaties to the Pacific,
    SEATO, CENTO, the Warsaw Pact and the old European alliances each to
    their own; a treaty without an area, or a pledge, binds for the
    defender's home only – no NATO member goes to the Falklands, no
    Portugal's ally to Goa. The land a war is about is what the attacker
    holds of the defender, else the defender's province nearest it. A
    guardian that cannot reach the war, over land or with ships, is not
    called; a civil war calls no one by treaty and has no weariness peace of
    the generic kind – its own recognition, volunteers and interventions
    decide.
  - *Only open blocs take members.* NATO, the Warsaw Pact, the Rio Pact,
    SEATO, CENTO and blocs of three or more do; a bilateral treaty never
    (no Taiwan in the Soviet–Vietnamese treaty). The other half of a divided
    nation and a ruling party are partners in no bloc.
  - *Neutrals stay neutral.* Each date has its neutrals (Switzerland,
    Sweden, Ireland, Austria from 1955, Finland in the Cold War, Costa Rica,
    Turkmenistan, Moldova, Serbia…): no bloc, no war entered by treaty,
    opportunity or as a vulture, a war planned only on an attacker on their
    soil; they still sanction and vote. Neutrality ends with an alliance –
    history's (Finland and Sweden after 2022's invasion) or one a grave
    attack next door brings – or a war.
  - *The delegation's line counts the turn it is given:* the votes on that
    turn's aggression are cast by it.
  - *The Sino-Soviet treaty is a pact from 1964,* with the split's distrust
    seeded; the Soviet friendship treaties with Egypt, Afghanistan and
    Vietnam are pacts of consultation, not military alliances.
  - *Arms control binds no one.* SALT, New START, the INF and START
    treaties, the Test Ban, Montreux, the Budapest Memorandum, Dayton, the
    Paris and Geneva accords and other settlements settle no trust between
    their members, ease no threat and make no war between them a broken
    pact; the game master sees them marked as binding no one.
  - *Allies may fall out.* A war between members of a bloc of three or more
    is braked at every step instead of barred (history's Panama now comes);
    a bilateral ally is still never attacked. An attack on an ally is the
    gravest broken bond, puts the attacker out of every bloc it shared with
    its victim, and calls the rest to the victim's side where together they
    outweigh the attacker (no one fights America over Panama).
  - *One deed is remembered once.* A war on several neighbours is one case
    at the world body, judged by the weightiest victim; its belligerents
    judge it as belligerents, not as onlookers; the same hostile deed by the
    same government within a year is kept at its gravest, not summed
    (recognising rebels, sending volunteers and entering their war are one
    siding with the enemy); no sanctions on an enemy already fought; the
    engine's incident told by the game master raises no tension twice; a
    small state attacked remembers it.
  - *Alarm lasts.* Manoeuvres, a first satellite or missile and a nuclear
    strike raise an alarm the courses keep on top of the threat, halving in
    a year, instead of one erased the same turn.
  - *Broken relations hold things up.* No treaty, trade agreement or joint
    action while relations are broken, and coolness while the ambassadors
    are recalled; a recall and a break are remembered by the other side.
  - *The enemy's bombs weigh on entering its war,* less under a treaty or
    for a government with the bomb or a nuclear ally; nobody joins a war on
    a nuclear power for the opportunity.
  - *The era follows the date.* The norm against conquest, pledges, the
    bomb's restraint, appetite for force, a great power's guarantee, the
    brink and the pace of war plans are read by the year, drawn between the
    dates – a 1939 game in 1955 lives by the 1950s.
  - *The United Nations grows.* Freed colonies, winners of a secession and
    new states are admitted about a year after, unless a permanent member
    that distrusts them vetoes; Beijing takes China's seat on 25 October 1971
    (by the Assembly's majority in the free mode), with the Council veto.
  - *Blocs founded in play end.* They run ten to twenty years and end at
    once when the threat they were founded against is gone, or when no
    member fears it any more; no second bloc of the same kind between the
    same partners, and an alliance takes the place of their pact.
  - *Votes follow deeds.* A government at war with the aggressor, its
    victim's guardian, an arms giver of the case and – on condemnation and
    sanctions – one already sanctioning the aggressor vote yes.
  - *An eve's war comes on its day.* The war an eve opens with no longer
    fades before its day and a fortnight after, and strikes on history's day.
  - *A space feat wins no trust from enemies at war or rivals.*
  - *Less noise for the game master.* The story stage gets the player's own
    joint actions, the period's Games are told once a turn (the story; the
    standing of the Games is home's), and each tension between two
    governments is listed once.
- **The war loop, as its audit found it (docs/audit/war.md).**
  - *Soldiers killed and taken leave the army.* The war's killed, its
    prisoners and a third of its wounded come off a country's soldiers –
    career, trained and recruits alike, recruits hardest – and the killed off
    its people, once; the game master's troops are mobilisation and
    demobilisation only (a cut it still writes counts against the same
    losses, not on top). A government the engine plays calls up recruits in
    their place while it has people left to call up, so its numbers hold and
    its training falls; an armament policy calls up within those left, and
    none for a country that has lost most of its land.
  - *A beaten army is lost with its country.* A government that goes into
    exile or gives up keeps a tenth of its soldiers (more of its ships and
    aircraft); most of the rest are taken prisoner, on the war's record, and
    the winner takes half of the weapons left behind. A government that is
    gone keeps no army budget; one installed or brought back raises a small
    army from its land instead of inheriting the old one; a country that has
    lost land spends at most half of what it still makes on its army.
  - *Land freed for a government in exile goes back to it,* and the
    government comes home with it; a landless government whose land a
    friend holds is home again rather than given up, so no co-belligerent
    annexes what it freed (Germany kept a Finnish province for years).
  - *One budget for each member:* the quarter of its power a member sends to
    the theatres it holds nothing in is split between them and taken from
    where it fights – no more than its whole power in all its wars.
  - *A government with no land reaches a front from its host's or allies'
    land, or not at all* – not at full reach everywhere.
  - *Massing tanks and guns weighs where the formations attack:* a sector a
    formation attacks from has more of its country's tanks and guns, and its
    armour edge there, a holding one fewer, with diminishing returns.
  - *Civil wars under way on a date are civil wars:* China's of 1933 and
    1950, Laos's, Cambodia's, Angola's and Afghanistan's of 1979 and 1999 are
    recorded from the first day, with legitimacy, defections, recognition,
    volunteers and their own end (a save from before gets them on opening,
    save step 53); a rump smaller than the usual threshold – Taiwan's – loses
    only below half of what it held, a movement without land of its own (the
    Pathet Lao, the mujahideen) stands while it holds some instead of being
    taken for crushed, a secession that makes peace keeps its land however
    small, and soldiers go over only across a line where the two sides meet.
  - *Every toll the engine takes is part of the game master's dead:* the
    soldiers killed, the dead of mass crimes and of nuclear strikes join the
    war's civilians in what its figure is read net of.
  - *A truce's line is quiet:* contested provinces under a truce no longer
    lose people every month.
  - *A war's last period costs as any other:* a war ended in the turn – by a
    peace, a capitulation, a plan – still takes its soldiers, weapons and
    civilians for the fighting until it ended.
  - *The game master cannot end any war:* a war among other governments ends
    by the answer only where a peace plan of it reaches action or a side has
    no land left; the player's own it may end as before.
  - *Volunteers are lent and must reach:* they come home at a civil war's
    end, less their share of their side's losses, and go only as far as
    their country reaches – by land next to it, or by its ships.
  - *Joint operations:* members already at war add no operation edge (their
    aircraft fought in the fronts' air edge already); a supporter's aircraft
    count by what reaches the front, and those it loses go on the war's record.
  - *The atom:* an ally answers a strike in kind only by entering the war at
    its partner's side; a strike's dead are the war's civilians, under their
    own cause; a treaty's call against an atomic power is weighed against its
    bomb, and an atomic power high on its escalation ladder is granted the
    peace it asks for more readily.
  - *Arms given to a country at war arrive by its routes:* in full over a
    land border with the giver or a country at peace with it, through a
    blockade in part, to an encircled land not at all.
  - *A general's own formation goes over only with him* when his country
    splits.
  - *One strength for a war:* the arms list splits a member's power between
    its wars as the wars' lines do.
  - *Relations follow who is at war with whom:* a country leaving a war that
    goes on recalls its ambassadors, and one entering it is news.
  - *A truce between great economies no longer cancels the Games.*
  - *No landing where the supply does not reach:* the engine's landings keep
    to the reach every other advance keeps to (a far power's beachhead at a
    reach of 0.13 in Konfrontasi).
- **The tutorial plays the same in every game.** Its weeks are written in
  advance, but each tutorial took a random seed, so on the finer map the
  fronts could drift into a corner of Kherson in one game and not in
  another; it now has one seed.
- **A government set up abroad gets a name at its head.** One a victor
  installed in a capitulated country had no leader, and the game master was
  never asked for one; it is now asked, as for a government that fell.
- **A peace draws no arrows.** The fronts a peace closed were told and drawn
  as the holder throwing the enemy back; they are now "the front closes with
  the peace", with no arrow and no count of moved fronts.
- **An insurgency that takes a province stays in its war.** It became a
  state as soon as it held land, and a state that owns nothing counts as
  conquered, so its own war ended; it now becomes a state only when the
  land is its own.
- **An empire lives at home.** A country's centre for trade, distances and
  who fears whom was its people's average with its colonies, so the 1950
  Netherlands "lived" in Iran; it is now around its most populous province.
- **A pledge to defend lapses after a decade.** A great power's word given
  after an aggression held forever; it now holds ten years, renewed when the
  same region is attacked again. Protégés of the start date stay guarded.
- **The orders tell the delegation how to vote.** The player's delegation at
  the United Nations or the League abstained unless an ally was attacked; an
  order to condemn, oppose or abstain on an aggressor now sets its line, the
  engine casts its votes by it, and the game master knows it.
- **A war breaks relations.** Attacking Albania left its ambassador in
  Moscow. Now a war closes the embassies of the governments that fight it
  at once, truce or not, and the news says so; a peace brings the
  ambassadors back after a year. The player's government recalls its
  ambassador, breaks off or restores relations by its orders, and the game
  master tells the same of others – never restored with an enemy at war.
  The country card and the talks list show relations that are not normal,
  and the game master sees them and is told an enemy has no embassy.
- **Every leader of 1957 is someone the game knows**, with a portrait:
  Zoli and Gronchi, Salazar, Raab and Schärf, Karamanlis, Gomułka, Novotný,
  Kádár, Zhivkov, Suhrawardy, Bandaranaike, Ngo Dinh Diem, King Hussein,
  King Saud, Haile Selassie, Nkrumah, Diefenbaker, Batista, Kubitschek and
  the rest of the date's 46 – found by their names in Russian, Ukrainian and
  English as a model writes them.
- **History's successors have faces.** Eisenhower had none in a 1950 game:
  the data knew only who ruled on the start day. Now everyone the offices
  of each date passed to in the twenty years after it – heads of state and
  government in the thirty countries that matter, and the ministers of the
  great powers and the featured countries – is known by name in the three
  languages, most with a free picture looked at one by one (busts, stamps
  and crowd photographs replaced or left as a shadow, never someone else's
  face).
- **Protests end with the government they stood against.** A conquered,
  annexed or vanished country, or one whose rulers are in exile, no longer
  keeps its crowds (Turkey, long annexed, still had 3.6 million protesting
  with 98% support): the protest ends with a line in the news, and what the
  land's people think of their new rulers is the occupation's resistance.
- **A post is no longer called "chief".** Appointing someone to an empty
  post with no title of its own stored the post's inner name, and every
  later appointment kept it. The post now shows its usual title (Chief of
  Staff, Head of State and so on) until the game gives it one, and saves
  that already show "chief" are mended.
- **Map cards stay on the map.** A card for a province, city, protest or
  headquarters near the map's right or bottom edge opened past it; it now
  opens to the left or above the pointer.
- **Refugees are mostly women and children.** Those who flee left every
  age and both sexes evenly; they now leave from the bands they really
  leave from – children and women more, the old a little less – and in a
  war the men of fighting age mostly stay. The age pyramid and what the
  game master and the ministers read of society show it.
- **Ten painted politicians are the game's people.** Kennedy, Kissinger,
  Hammarskjöld, Eleanor Roosevelt, Lee Kuan Yew, Gandhi, Reagan, Theodore
  Roosevelt, Vynnychenko and Keynes had pictures painted for the quotes
  but were not among the game's people, so a game that named them found
  no face; they are recognised by name now, in three languages.
- **Pledges to defend lapse.** A great power's word to defend a country,
  given after an aggression, bound it forever; it now lapses after ten
  years unless given again (a new pledge renews it).
- **Governments set up abroad get a leader.** A coup, a lost vote or a
  government an occupier sets up left the country with no named leader for
  good; the engine now marks it, and the next game master is asked to name
  the leader – the real one where history had one.
- **A peace draws no push-back arrows.** The fronts a peace clears were
  logged as land thrown back and drawn as arrows on the map; they are now
  "the front is gone with the war", with nothing drawn.
- **A war breaks relations.** Writing to a government at war with yours,
  the talks show that relations are broken – the embassies closed, the
  ambassadors recalled – and the letter goes through a neutral
  intermediary: the enemy answers by note, as an enemy, until a peace (a
  ceasefire does not mend relations).
- **No more protests against governments that are gone.** A protest abroad
  against a government that no longer rules its places – a country
  annexed, a government in exile, land that changed hands – loses those
  places and ends when none are left ("over – the government it stood
  against no longer rules there"); the people of a conquered land resist
  the conqueror in their provinces instead. Saves that still list such
  protests (Turkey annexed with 3.6 million on strike) are cleaned on the
  next turn.
- **A new minister keeps the post's name.** Dismissing a minister and
  naming another left the post titled by its internal id ("chief") or
  without a name; a vacant post now keeps the title it last had (from this
  turn's moves, the appointments or the chronicle) and otherwise takes the
  post's own name in the government's language. Saves that already show
  "chief" read the proper title.
- **The map in Russian and Ukrainian.** 261 provinces Natural Earth names
  only in English – the regions of France, Italy, Spain, Britain, Hungary,
  Japan, the Philippines, Thailand, Vietnam and others, small countries and
  territories – now have their names, applied when the map loads, with
  short dashes; 125 more rivers are named; specks named by a code
  ("COL+99?") have real names.
- **A province's largest city is the era's and in your language.** The
  province card named Natural Earth's pick in English, and sometimes the
  wrong place (Nakhodka, the Primorye port, in the Yamal-Nenets okrug). It
  now finds the biggest city inside the province on the start date, under
  the name it had then: Novy Urengoy for the Yamal north today (the 1989
  and 2021 censuses), Salekhard before the gas towns were built, Obdorsk in
  1914; Stalingrad in 1939.
- **A great army no longer loses more for being great in a war over water.**
  In a war with no land front (fought at sea and in the air), losses were a
  share of the whole army, so the biggest army lost the most whatever it
  met; they now follow the forces that meet – a side's share of its army for
  the war, no more than half as much again as its enemies bring – and so
  does the cap on the game master's figures.
- **A minister's old answers keep the name of the one who gave them.**
  Naming a new minister renamed every earlier reply in the chat to the
  newcomer; each answer now records who held the post when it was given.
- **Every movement of the turn is drawn.** The map was given the turn's
  list of changes as the report lists them, without the fronts' movements,
  so a turn in which the fronts only shifted – most turns of a war of
  attrition, and every one the engine moved on its own – drew no arrows at
  all. The map now gets the whole list: each stretch a side pushed into, and
  each stretch where the holder threw the other side back, has its arrow.
  Arrows start where their side stood before the turn (a past turn's no
  longer turn into landings), push-backs are grouped like pushes, and the
  cap of 30 arrows is gone.

- **Landings on islands move, and a far theatre no longer stalls a war.**
  In a 1950 game a war against Taiwan had no front at all – an island has
  no land neighbours – so the game master took towns that never reached
  the map; Vietnam had not moved for half a year. Now a landing fights
  with what its ships can carry and keep: landing ships, transports and,
  across a narrow strait, boats of every kind, in thousands of soldiers a
  month, built up from the day it began, against the enemy's fleet and
  aircraft; no more soldiers fight in a province than its breadth holds,
  and a garrison on an island far from home lives on what the sea brings
  it. Straits are measured shore to shore from the map: Hainan, Kerch, the
  Channel are crossed as land, the Taiwan Strait is a sea. The engine lands
  on its own on enemy islands it can carry enough to; the game master sees
  each war's landing targets with what each side could put ashore. A war's
  theatres are apart: the Soviet army fighting on Malta is no longer absent
  from Vietnam, and the game master leading one theatre leaves the others
  to the engine. Against history on fixed seeds: Hainan 1950 falls in
  weeks (before, a landing there was thrown back), Taiwan holds against a
  China with no navy, Turkey takes northern Cyprus and X Corps Inchon in a
  month, and a Normandy-sized fleet widens its beachhead where one without
  landing ships is thrown back. A civil war's people (the two Vietnams)
  resist at half a foreign occupier's hostility.
- **Map markers keep their size while the map zooms.** Arrowheads, town and
  city dots with their names, ports, protests and resource bubbles are drawn
  in pixels around their points, and the wheel or a pinch scales them back
  with the drawing, so they no longer swell while the map zooms and shrink
  back when it stops (an arrowhead went from 13 to 22 px and back, a name
  from 15 to 26 px). A city's dot no longer grows into a disc of its
  built-up area at the closest zooms; country names still grow, as the
  square root of the zoom, now during a gesture too. The stripes of occupied
  and contested land stay thin while zooming as well.
- **GDP growth says it is a yearly rate.** The top bar showed the growth
  right after what the last turn added – "▲+$103 M +1%" – so the yearly
  rate read as the week's change. It now reads "+1% a year ▲+$103 M a turn"
  (в год, за ход; на рік, за хід), as do the country card and the economy
  tab, whose debt and reserves say "a turn" too, and the hint explains that
  the turn's change in dollars also counts the dollar's inflation, land and
  people won or lost and men called up. The engine, the game master's
  figures and the panels already treated growth as % a year; the game
  master's instructions now say outright that it is not the change over one
  turn. Shares of GDP in the economy tab use the language's decimal comma.
- A country that lost all its land stayed at war for good in a coalition's
  war (Turkey in the Korean War, a year and a half after the USSR took it):
  it now capitulates or fades out of it.
- An insurgency that holds land it does not own (the Pathet Lao in 1964,
  Abkhazia and Chechnya in 1999) no longer fails the statistics' invariants.
- An insurgency granted land at a peace becomes a state instead of staying
  a dormant movement that owns land.

## [1.0.6-beta] — 2026-10-26

### Added
- **A tutorial, and a first launch that goes straight into it.** The 2022
  card has a third start beside 24 February and the week before:
  "Tutorial", the first morning of the invasion played as Ukraine, a week a
  turn, with its own story, briefing and background for the game master in
  three languages. A player's first visit (no saves, no tutorial or tour
  seen) opens it instead of the front page – in the desktop app, on the demo
  site and in local runs – with Zelenskyy's cabinet and the Rada already
  described. A guide drawn like the first-run tour, but beside a page that
  stays usable, teaches the game by doing it, each step waiting for the
  player: the briefing and the map, a first order offered to use or edit,
  ending the turn and reading the report, the front moved, a question to
  the commander-in-chief, the army and the economy, a letter to Poland, a
  free turn, then who plays the world from there – ChatGPT, or the offline
  game master, labelled as simplified. The first two turns need no account:
  their answers are written in advance (the story, a verdict for every order
  by what it is about, the news, the front with its towns, the people who
  fled, sanctions, every minister's answer and view, replies from Poland,
  the West, Moscow and the rest) and go through the same schema, sanitizer
  and engine as the model's. "Skip tutorial" leads to the front page; the
  card, the pick page and Settings start it again. The question about
  anonymous statistics waits until the tutorial is behind the player, the
  old tour does not show in its game, and the smoke test plays its first
  turn, skips it and starts it again.
- **Society in numbers.** Every country's people are now counted by age
  and sex, between the poor, the middle and the rich, town and country,
  farming, industry and services, the literate and the jobless
  (`engine/society.ts`). Each province brings its modern country's profile
  for the date – the UN's age shares from 1950, historical censuses before,
  urban, literacy, sector and inequality tables for eleven parts of the
  world with the main countries' own – and history's scars from before the
  start: the cohorts the world wars, famines and the post-Soviet slump left
  smaller. Incomes spread around the economy's GDP per head: the poor below
  the World Bank's societal poverty line, anchored to the income people had
  at the start, the rich above three times the median; planned economies
  pay flat wages. It moves with the game without a model call: the war dead
  thin the young men and age with them, a war past its first year cuts
  births, growth widens the middle, a slump, high prices, sanctions and
  occupation push people into poverty, and programmes, the industry and
  social budgets and a war economy shift the sectors and schooling. The
  country panel's economy has a folded Society section – an age pyramid,
  bars for income, town and country and work, literacy, the jobless and the
  young, each with its change since the start for the player's country –
  and another country's figures are estimates under fog of war. The game
  master and the ministers get one line on it (about 40 tokens). Only what
  the figures cannot show is saved; step 31 marks older saves, whose record
  opens with their next turn.
- **How many ministers report after a turn** is a setting, 0 to 5 (three
  by default, as before): fewer reports make turns faster and spend less of
  the ChatGPT plan, and with none the ministers do not report on their own
  but any of them can still be asked. Those who report are the ones the
  turn touched most – the general staff in a war, the economy minister in a
  swing of the economy, the foreign minister after treaties and talks, the
  interior during protests – along with whoever was asked a question.
- **Open a played game in the demo.** The public demo's front page now
  begins with four games already played – Austria-Hungary in the July
  crisis of 1914, Poland in September 1939, the United States at the Gulf
  of Tonkin in 1964 and Ukraine from February to November 2022 – each with
  its flag, its dates and a line on what happened. One opens at its last
  turn in the visitor's language, with its chronicle, the turn reports and
  verdicts, the ministers' views and answers, the timelapse of the borders
  and any turn as a picture; a reload brings it back as it was. The visitor
  can play on, and the page says plainly – on the front page before a game
  opens, and in the strip under the header while it plays – that the turns
  so far were written for the game and the demo's simple offline game
  master plays from there, with the way to the desktop app. The app lists
  the same games quietly below the player's own and opens each as a copy
  among them. They are the saves the Store's screenshots are taken from,
  now in `public/played/` and written by `npm run played`; a test opens
  each in every language through the schema, the migrations and
  refreshSave.
- **The world is checked over many seeds, not one story.** An opt-in
  statistics run (`WORLD_STATS=1`) plays 2022 for ten years and 1939 for
  five over many seeds, in both game modes, and measures what a historian
  would ask: wars begun a decade and with what means, how wars end, coups
  and regime changes per country, flips within a year and their causes,
  blocs and the trust inside them, distant entries into wars, incidents,
  crises, sanctions, economies out of bounds, how many states ever act and
  how different the seeds' histories are. Every turn it checks the state's
  invariants (owners, fronts, occupations, wars, blocs and plans that
  agree), and the save schema every year of turns; the ordinary suite's
  long runs check the invariants too. Each seed must pass the clear-cut
  rules – no land taken without the means to reach it, no war begun far
  short of the means but by history's dates, no bloc of open enemies, no
  regime change or flip without a cause, a world that neither freezes nor
  explodes – and none asks for a minimum of wars. The numbers and what to
  look at are in docs/playtests/world-stats-2022.md and
  world-stats-1939.md, two chronicles per date beside them.
- **Counterfactuals check that events follow their causes.** The same seeds
  played with one change – lower tension, more trust, America's word to
  Taiwan withdrawn, a government's support crashed before its election, no
  fleet for a distant war – with the odds compared pair by pair
  (docs/playtests/world-counterfactuals.md); none may move the odds the
  wrong way beyond noise, and the clearest must move them the right way.
- **Crises between states grow in stages you can follow.** A crisis now
  climbs five steps in the open – an incident, escalation (threats and
  demands), preparation (troops massing), the decision at the brink (an
  ultimatum) and the outcome – and in one game it ends in war, in another
  it fades. The odds of each step come from the state of the world:
  everyone who would stand by each side and how firmly (allies, guardians,
  those who sanction, close friends, each by its own politics), a great
  power's guarantee since the bomb, a mediator both sides trust (a great
  power or the leader of their bloc), talks the side under threat opens,
  trade at stake, each government's trouble at home and the era. The Wars
  tab of foreign policy lists the live crises, those touching you or a
  great power first, with the step each has reached, what it grew from,
  what pushes it on and what holds it back; the game master gets one short
  line a crisis. A government that joins a distant war no longer drags all
  its allies in by treaty. Saves move a war plan from its old secret
  decision back to escalation (save step 25).
- **Politics at home steer what governments do abroad.** An unpopular
  government, a shaky state, a slump, soaring prices, sanctions or an
  election near hold a government back where votes count – fewer wars,
  less appetite for going to a friend's war and for sanctions that cost it
  trade, sooner talks and peace – and tempt an autocracy into a quarrel
  abroad instead. A crisis at home cools a government's backing for a
  country at war: it may lift its sanctions on the aggressor, its word
  counts for less, and a country whose friends turn away sues for peace
  sooner. New governments change course: doves lift sanctions and cut
  their word to a protégé at war, hawks raise partial sanctions to an
  embargo.
- **World news says why.** Crises tell what they grew from and why they
  ended – "after the border clash of May 2024", "deterred by the United
  States", "after mediation by China", "after the lost election" – coups
  and lost elections tell the slump, the prices, the long war or the years
  in power behind them, and sanctions the war or the new government behind
  them; talks opened to defuse a crisis join its story.
- **Wars need means.** What an army can do now depends on more than its
  soldiers and guns. A peacetime army cannot strike at full weight in its
  first week: the side that chose the moment starts mobilised, the side it
  attacked with what stood ready, and both reach full weight over their
  era's mobilisation. Strength falls with distance from home, and across a
  sea it takes ships and a sea the enemy's fleet does not close – Britain
  can no longer save Poland from London, and an army cut off inland fights
  with what it carries. The will to fight comes from support at home (most
  of all where votes count), an invaded people rallies whatever it thinks
  of its government, and war-weariness – losses against the population and
  the years of war, felt most by democracies – wears it down; an army
  without the will fights at a fraction of its weight. A government that
  weighs a war consults its means: without a fleet for a distant target, a
  trained army or the will at home it backs down more often, or fights for
  a border instead of a country.
- **Taking a capital is not winning a war.** Land an enemy takes resists
  him: partisans tie down troops, kill soldiers (in the war's record) and
  cut supply near the front, more under a harsh occupier, less for a
  claimant taking land it calls its own. Its people come to accept new
  rulers only after a peace, over years, and land held since the start date
  has none. A war ends by terms: a side whose will breaks seeks them, and
  abroad its losses hold a government's support down; at home they keep
  the street restless. The game master gets one short line of each war's
  means; the war and army panels show readiness, supply, will, weariness
  and partisans for each side with a hint on each, and a province's card
  its people's resistance. Saves under way get resistance in the land taken
  in play, from the chronicle (save step 26).
- **Play a minister or a general.** "Who you are" in the country picker
  now offers a minister of one of the eight ministries or a general
  commanding all the forces or one front, besides the leader and the
  opposition. The people who held the post on that date are offered with
  their own portraits (or none) – Ribbentrop at the Foreign Office, Halder
  or Rundstedt in 1939 – or the player names someone, or leaves it to the
  game master. The player serves a government the game master plays: each
  role has its standing (influence with the leader, the post's budget or
  the troops' strength, the loyalty of its people), its orders stay within
  the post, and the engine's dice decide before the turn is written which
  of them the government accepts or the high command lets stand. The
  leader may dismiss them; they may rise – named head of government when
  the leader listens enough, a coup when their troops follow them (a
  failed one ends in arrest), or a resignation that brings a coalition
  cabinet down. A panel of its own, in the manner of the opposition's,
  shows the standing, the chance of acceptance and of dismissal, actions
  for the turn and the ways up; a general also gives orders to the army's
  formations. Each role sees only what its post lets it see: the foreign
  ministry and intelligence more of the world, a general more of enemy
  armies and less of politics, an opposition only what the press prints.
- **Exile with a host government.** A fallen leader, a dismissed minister
  or an opposition can go abroad, to the government that would shelter
  them – a rival of the government at home, one at war with it, a
  democracy, a power strong enough to protect them, never its allies.
  From exile the movement lobbies its host, broadcasts home and writes to
  governments: the opposition now has the letters too, as its contacts
  abroad, and the answer knows they are not the government's word. It can
  come home, watched by the police from the first day.
- **Resignation and death as falls.** Any role can step down – the leader
  from the country card – and it happens as the next turn is played.
  Anyone may die, rarely, of age, an illness or an assassin's hand, more
  likely at the front of a war, underground or in turmoil, and never of
  age before history's own date. Each fall ends with a choice, as a
  fallen government does: play the country's government, go on as the
  successor, or stay with the person – in opposition, underground or in
  exile. The turn's prompt grows by about 130 tokens a stage for a
  minister or a general and not at all for a leader. Saves from before
  keep their role; a movement already abroad gets its host (save step 27).
- **A cabinet that intrigues.** The ministers and their deputies now fall
  into factions by what they want – hawks and doves, reformers and
  hardliners, a security clique, and the ministers a coalition partner sent
  – read from the causes, party and ambition the dice dealt them, so the
  factions change as people are appointed, dismissed or fall out; two
  ambitious ministers, or two whose causes cannot both be served, are
  rivals. Loyalty answers to the player: the budget, laws, wars, deals and
  orders that serve or trample a person's causes (the game master says
  which orders did), favours and promotions, humiliations and the dismissal
  of allies fill a measure of favour, and a full measure moves loyalty a
  step. A disloyal faction turns on the government: its ministries drag
  their feet – an order they carry out comes off at best partly, marked in
  the turn's report, and the dice hold some of their directives up – it
  leaks to the press, giving away a secret operation of its ministries, and
  it plots to replace a minister or the leader himself. Its plot is one of
  the plots of the player's politics, kept by the engine: it grows turn by
  turn, can be talked to or foiled once known, and strikes when it is ready
  – forcing a minister out, deposing the leader, or failing, with the
  plotters dismissed or arrested. What the government knows of it is what
  its intelligence service hears: first a rumour, which a weak service
  often pins on the wrong faction, and only then the truth. The government
  can grant a favour, give a seat at the top table, reshuffle two ministers,
  dismiss one, have intelligence investigate a faction (finding nothing
  proves nothing, and a spymaster in the plot covers it up) or purge a
  faction, at the price of the elites' and security services' loyalty,
  stability and, in a democracy, votes. All are the engine's seeded dice,
  and the next turn's game master tells them. The ministers' list shows the
  factions with their temper, what intelligence reports, each minister's
  faction badge and where their loyalty is heading, with a hint, and the
  moves as small buttons; a minister on a restive or disloyal faction's
  side has a dot on their tile. The game master gets a few lines on the
  factions and their intrigues, and each minister and deputy their own
  faction, rivals and plot, so they speak in character. Saves from before
  load as they were (save step 28).
- **A second start for every date, a week before it.** Each of the eight
  cards on the front page now offers two days in a small switch over its
  scene – "21 июня / 28 июня", "25 августа / 1 сентября" and so on – with
  no new card; the tagline, "More" and the link follow the chosen start,
  and the country picker (`/new/1939/eve`) has the same choice above the
  briefing. A week earlier the war the date opens with has not begun but
  is planned at its last stage, and those who joined it wait for it:
  Franz Ferdinand is alive on 21 June 1914 and Peter I still reigns in
  Serbia; on 25 August 1939 the attack on Poland is called off for now,
  the pact and the Anglo-Polish alliance just signed, Hiranuma still
  Japan's prime minister; on 18 June 1950 Korea is split at the 38th
  parallel with Dulles in Seoul and Bidault still in office; on 26 July
  1964 the Americans advise and prepare, the Maddox not yet sent; on 12
  August 1991 Gorbachev is on holiday in Foros before the Union Treaty;
  on 17 March 1999 the talks go on in Paris; on 9 January 2014 the Maidan
  has no "dictatorship laws" against it yet; on 17 February 2022 the
  Donbas line is shelled and the "republics" are not recognised. Each
  start has its own story, briefing and background for the game master in
  three languages and begins with a turn of a week. A war a start's plan
  begins takes the date's name, its allies' plans follow it into play,
  and a line of contact with no war on it, like the Donbas or the 38th
  parallel, costs no lives until the war comes. Games begun before keep
  their date's day (save step 24).
- **New screenshots for the Store, the site and the README: four games
  instead of one.** Poland in September 1939 (the orders over the front in
  Europe, the armies in the field), Ukraine from February to November 2022
  (the report of the turn Kherson was freed, a sitting of the Verkhovna Rada
  on the budget for 2023, the war as a timelapse), Austria-Hungary in the
  July crisis of 1914 (the war budget, August 1914 as a picture) and the
  United States at the Gulf of Tonkin in 1964 (Johnson's cabinet with its
  portraits, the diplomatic map, the oil of the Persian Gulf on the
  resources map). Each game is played through the engine's own path by
  `scripts/screens/make-saves.ts` – real ministers of the day, their views
  and answers, letters to governments, the turns' stories and verdicts, the
  army's organisation – and written in English, Russian and Ukrainian, so
  each listing has its own ten pictures in its language
  (`desktop/store-screens/en`, `ru`, `uk`). `docs/store.md` lists them with
  a caption for each in the three languages. The site's pictures moved from
  `public/screens/1950/` to `public/screens/`; the 1950 save and its script
  are gone.
- **The left panel can be widened.** Drag its right edge – a thin handle
  that lights up under the mouse – to make orders, the chronicle, the
  cabinet and the other tabs wider or narrower; the arrow keys move it when
  it is focused, and a double-click brings back the usual width. It never
  gets narrower than the cabinet needs or so wide that the map loses its
  zoom buttons, and the browser remembers it. Phones keep their stacked
  panels.
- **Anonymous statistics, only with consent.** On the first start the front
  page asks once whether to help with anonymous statistics – "No, thanks"
  as plain as "Yes, send", a link to the privacy page, and closing the
  question counts as a no – and Settings → Anonymous statistics turns them
  on or off at any time. Nothing is queued or sent before a yes or after a
  no. With a yes the game sends its own Supabase project a few events under
  a random id of the copy, made anew whenever statistics are turned off and
  on: the game started; a game begun or opened (date, start, country, mode,
  role); each turn (number, length, how long it took, tokens in and out,
  model, success or error code); the error codes players are shown; the
  left panels and the requests to the game master they use. Every event is
  rebuilt from a whitelist of columns, each checked, so orders, letters,
  the model's text, typed names, e-mails, accounts, tokens and saves have
  nowhere to go, and a game is named by a salted key that cannot be matched
  to its save (`src/lib/telemetry/`). Events go in small batches by a plain
  fetch to PostgREST with the anon key, one request at a time; a failed
  batch is dropped, never retried, and nothing ever waits on it. The turn
  route now tells the page each stage's model and token counts. The new
  migration adds an insert-only `telemetry_events` table and a nightly
  pg_cron job that deletes rows after twelve months; it has to be applied
  to the live project by hand. Builds without Supabase,
  `NEXT_PUBLIC_GOT_TELEMETRY=off` (set in CI and the smoke test), tests and
  runs with `GOT_MOCK_AI=1` never ask and never send. The privacy policy,
  `docs/security.md` and `docs/store.md` say what is collected;
  `docs/telemetry.md` lists the events and ready SQL for installs, games,
  turns, errors, versions and platforms.

### Changed
- **What a turn did to the money, to the decimal.** A weekly turn moves a
  large economy by a fraction of a billion, which "$117 bn → $117 bn" hid,
  so the books seemed to stand still. The top bar now shows GDP, the debt
  and the reserves with one more decimal and, beside each and the soldiers
  under arms, what the last turn changed (▲+$370 M, green when it went the
  good way). The turn report gives each figure with just enough decimals to
  tell before from after, and the change in brackets.
- **Goods and resources answer effort.** In a 1950 Soviet game at war, with
  the army at a quarter of GDP, everyday goods sat at 75% of need whatever
  the player spent, and the stores of lacking resources only fell: nothing
  raised goods, and nothing could raise the output of the land. Now
  industry spending past the era's usual share of GDP, with industry and
  infrastructure policies, builds consumer factories over months (tripling
  the industry line lifts the Soviet goods from 76% to 84% in a year, at
  eight points of GDP a year more on the deficit); a lead in industry
  research adds a little, and goods are bought abroad while trade is open,
  paid from the reserves until they near half the era's usual level.
  Together these win back at most three fifths of what the army and the
  rest take, so guns still cost butter: about 90% at best with a quarter of
  GDP in the army. The same effort makes mines and wells give more – about
  3% a year with the industry line tripled, up to 30% over a decade, worn
  off slowly when the money stops – so a country can dig past its need and
  refill its stores; a metals contract now refills every metal lacking, not
  only iron. The provision panel shows what pulls each line down and what
  holds it up, with hints on what raises goods and stores; the resource
  ledger says how much more the mines give and what refills a store; and
  the game master reads the levers in one line, so the story promises
  nothing the engine will not do.
- **Fronts move by the odds and the era, and losses follow the fighting.**
  A played 1950 game showed the Soviet Union, a hundred times Turkey's
  strength, taking fourteen months to overrun it, Turkish pockets lingering
  for weeks around provinces already taken, Korea reaching Pusan only in
  December 1951 – and the Soviet Union losing 4,700 tanks and 64,000 dead
  against Turkey, which began with 226 tanks. Fronts moved at one capped
  pace whatever the odds, and losses were a share of a country's whole army
  and arsenal. Now an even fight is attrition, a few points of a province a
  month, as in 1915 or 2022; past about two to one an attacker breaks
  through, and with overwhelming odds it pursues, whole provinces falling
  in days or weeks – as fast as the era's lorries and tanks allow and as
  freely as its armour against the enemy's, its aircraft against the
  enemy's air defence and the enemy's drones let it. A defender whose will
  is breaking or that is encircled gives ground faster; mountains and
  rivers slow manoeuvre more than a grinding advance; an expedition across
  the sea builds up over months. Losses are worked out province by province
  where the front ran: an even fight costs both sides alike, a strong side
  advancing loses a small share of what it sent and less once through, the
  side in rout loses far more and gives up prisoners, and nobody loses more
  than it had engaged; the game master's figures stay within three times
  the engine's. Against history, with an empty game master: Korea 1950
  overruns most of the South within a month and reaches the Naktong while
  the Americans come over the sea, Poland 1939 falls within two months,
  Ukraine 2022 has no blitz and a slow front, and the Soviet Union takes
  most of Turkey in half a year, losing a fraction of what Turkey loses.
  The game master reads each war's pace in one line (stalemate, attrition,
  breakthrough or pursuit, by whom and why), and the war panel says it in
  plain words, with the prisoners taken in the losses table.
- **The budget, the war and the call-up move the economy.** The industry
  line now builds growth: past the era's usual share of GDP it adds up to
  two points a year (less for every doubling), below it costs up to one and
  a half; taxes far past the era's usual take hold growth back, so taxing
  to build is no free lunch. A war on a country's own soil takes up to ten
  points of growth when it arrives, fading to three tenths as the economy
  learns to live with a front that stands. Men called up from work take
  their share of output with them, and bring it back when sent home in
  peace. A government abroad at war puts its army on a war footing within
  about half a year – half as much again as the era's usual share in a war
  abroad, rising to a tenth of GDP or more as the war reaches its own soil –
  borrowing most of it, and gives it back after the peace: the United
  States no longer fights in Korea on its peacetime budget. The game
  master's growth figure is held within ten points below and six above the
  engine's causes, so a country losing land no longer loses it twice (South
  Korea and Turkey were left with 2% of their economies at −39.6% a year).
  The economy tab shows growth with its causes, and each budget line says
  on hover what it does and the share of GDP it is judged against.
- **Research follows the money, and its lead shows.** A strategic
  programme's pace is set by the research money against what the largest
  economy normally spends, not by GDP (the Soviet Union of 1950, spending
  more on research than America, ran its rockets at 0.45). Industry and
  communications ahead of history raise the economy's output – 1.5% and
  0.75% for every year of lead, up to a fifth – instead of an invisible
  hundredth of a point of growth; a lead lost takes the gain back. The
  science panel shows the research money against the era's usual and each
  direction's pace in years of technology a year, with hints.
- **The code moves to the GNU AGPL-3.0, and the name stays the author's.**
  From this version the game's code is under the GNU Affero General Public License
  v3.0 (AGPL-3.0-only) instead of MIT. It stays open source: anyone may
  play, study, change and share it. But whoever distributes a changed
  version, or runs one for others over a network, must publish its whole
  source under the same licence, so nobody can turn the game into a closed
  product. Versions up to 1.0.5 were released under MIT and stay so. The
  name Gulf of Trump and its logo are trademarks of the author, outside the
  code's licence: a fork takes a name of its own (TRADEMARKS.md). The map
  data stays under GPL-3.0; the installer shows the new licence, and About,
  Settings and the front page say so in three languages.
- **Small states late in the alphabet get their turn.** When more
  governments wanted a new policy or a move abroad than a period allowed,
  the first in the alphabet took them all; every government now casts its
  dice first and a seeded priority by need and weight decides, and the caps
  are backstops (six policies, four moves and two incidents a month) rather
  than quotas that dropped a quarter of the world's incidents. What the
  game master is told is ranked by what matters to you – your neighbours,
  the great powers, a march to war – and the world news folds a distant
  small state's routine policy into one line a turn.
- **Trust holds a quarrel back.** Governments that trust each other open
  fewer crises over their claims, march to war less readily after an
  incident, and find a compromise more readily at escalation and at the
  brink.
- **The leader's biography runs under the portrait.** The name, title and
  faction stay beside the photo; the biography and the traits take the
  card's full width below it, so a long life such as Stalin's no longer
  makes the card a narrow, very tall column.
- **The chosen ministry and its minister on two lines.** Under the eight
  ministry tiles the post and the minister's full name now sit one above
  the other and wrap instead of being cut ("Глава развед… Сергей Романович
  Савчен…").
- **A plot's name across its card.** Talks and "Foil" beside a known
  plot's title were two wide buttons that squeezed it into a column of a
  word or two per line; they are now two small squares on the row of the
  plot's strength, with their words and the order they add in a hint on
  hover and keyboard focus. The title and who is behind it take the card's
  full width. A protest's talks, "Concede", "Disperse" and "Send the
  army" are squares with hints the same way.
- **A new sitting starts from a bill.** "Bill" is the first and default
  motion, then a change of law, an amendment, a vote of confidence, the
  elections and a state of emergency.
- **A one-shot action says it went through.** "Foil", a protest's
  measures, a party's moves, the opposition's actions and a minister's
  drafted orders turn into a tick and "In orders" once the order is in the
  turn, and come back when it is removed under Orders, so the same order
  cannot be added twice; with the turn full they say why they are off. An
  approved budget, a started operation, sent invitations, a scheduled
  summit and a signed deal say so on the spot for a moment; a minister's
  budget put into the fields reads "Filled in", and an applied proposal
  "Applied" on its button; the army's own order and a task given to a
  minister say "In orders" and "Assigned" for a moment too. The note at the
  top of domestic politics, out of sight below the fold, is gone. One shared
  button (`DoneButton`) does it everywhere.

### Removed
- **"Build first" is gone.** The stars on the army's weapons that gave two
  kinds twice the money, the general staff's proposals of what industry
  should build first, and the game master's `arms.focus` with them: the
  arms money is split by the era's mix (and drones at war), and research
  is still the science minister's. A save loses the kinds it had put first
  (save step 23).

### Fixed
- **Land taken back in the turn of a peace goes home.** A country that took
  an ally's province from their common enemy in the very turn the ally made
  peace with that enemy kept it, holding the ally's land with no war between
  them (the Soviet Union in Lesser Poland, 1943, in a statistics run); it
  goes back to its owner as the fronts move. And an expedition across the
  sea no longer reaches an inland province better than the coast it lands
  on.
- **Weekly games: research split and rates that froze.** The year of
  technology was kept to two decimals, so a weekly turn rounded every pace
  from 0.78 to 1.3 years a year to the same +0.02 and the split of the
  research money did not matter (in the owner's 1950 game, agriculture at
  5% kept pace with industry at 20%); it is kept to four, and the calendar
  research is measured against moves by the day, not the month. Growth,
  inflation and unemployment were kept to one decimal, so their weekly
  drift was rounded away: growth five points off its trend, inflation five
  off calm and unemployment thirteen off normal never moved. They are kept
  to three and shown to one.
- **An ally's land taken back goes back to the ally.** A country that drove
  the enemy out of an ally's province kept it, holding another
  government's land with no war between them; it is now a liberation. A
  side still fighting in a province whose holder it is not at war with –
  after a peace handed it back to its owner – withdraws.
- **Treaties defend the attacked.** A country that enters a war no longer
  drags its allies in by treaty, even at its door (Turkey defending
  Azerbaijan called all of NATO against Armenia); an aggressor's allies are
  not bound when others come to its victim's aid (Mongolia fought France
  over Poland); and a guardian already at war at a country's side is not
  dragged into a second war over it (Britain and France no longer declare
  war on the Soviet Union over Poland in 1939). Allies may still follow by
  opportunity.
- **A neighbour by land needs no fleet.** The war-plan decision counted a
  neighbour whose people live far away – Russia from Ukraine, the Soviet
  Union from Germany – as overseas and weighed the attacker short of ships;
  governments now know whose land touches theirs.
- **An ally's word to defend is no backing for an attack.** A planner counted
  every friend behind it, so Russia's place in the CSTO made Armenia the
  stronger side against Azerbaijan and Turkey, and it attacked in many
  games; a patron now backs only a quarrel of its own.
- **Japan does not join NATO.** A government that feared a threat joined any
  military bloc standing against it, however far away; it now joins one
  only in its own part of the world and otherwise founds its own.
- **No war begins after its turn has ended.** In February a plan could act
  two days past the end of a monthly turn; its days now stay inside the
  turn.
- **Coups follow trouble.** The army moved in quiet, growing states with
  steady governments – Malaysia, Tanzania, Angola – about twice as often as
  the world saw coups in a decade; a steady state with a government that is
  not unpopular now runs a fraction of the risk.
- **Sanctions are not dropped the season they are imposed.** Sanctions over
  an incident were lifted as soon as the tension faded; a quarrel that has
  ebbed lifts them after a year at the earliest.
- **The caption under the ministries names the minister's own post.** It
  showed the ministry's general name ("Chief of the General Staff") over
  Robert McNamara, the Secretary of Defense; it now reads the post as the
  country called it, the ministry's name only while the post is vacant.
- **An approved operation is carried out, and its note reads in the
  player's language.** The game master was told to note a directive's
  progress "in short English" – a brief for the minister's own report – and
  the special operations and the cabinet showed it to the player as it was;
  it now writes the note in the player's language and keeps it in step with
  the status. And an operation's line did not say the government had
  approved it, so a plan that spoke of "approval" could be held back as
  "not approved" while shown "in progress": every directive is now marked
  approved and under way.
- **The player is no longer among their own ministers.** The cabinet's list
  of ministers showed the player's own leader too, and only a head of state
  went without "Replace": in a 1950 game as the USSR, Stalin, the head of
  government, could be replaced from there. The leader is now left out of
  the list whichever top post they hold, and has the card above the
  ministries; the other top post stays – a ceremonial head of state such as
  Shvernik, or a premier under a ruling president.
- **Ministers, deputies and the people around them, with their faces.**
  The game now knows 2,483 people instead of 729: on each of the eight
  start dates the holders of every post of the government in the countries
  that matter – head of state and of government, chief of staff, the
  ministers of war, finance, industry, foreign and home affairs, the heads
  of intelligence and of science, the central banker – their deputies (first
  deputy premiers, deputy ministers, under-secretaries, deputy chiefs of
  staff), and the party leaders, rebels and commanders of the date: Vasyl
  Kuk and the Lithuanian partisans in 1950, the Euromaidan's leaders in
  2014, Prigozhin and Kadyrov in 2022, every Secretary-General of the UN.
  Most were taken from the offices Wikidata records with their dates, the
  rest checked against it by name and year of birth. 2,197 of them (1,513
  new) have an oil portrait, painted from a free picture and credited; the
  others get a shadow. The ministries of industry and science, empty
  before, have their people too: Saburov at Gosplan and Vavilov at the
  Academy of Sciences in 1950, Sawyer, Gordon Dean and McGrath in
  Washington.
- **Names as a model writes them.** Russian and Ukrainian names with and
  without the patronymic and surname first, the usual English spellings
  (Sergei, Sergey), and English-speaking officials in Russian and Ukrainian
  find the same person and portrait. Of two people with one name, the one
  alive in the game's year is meant: "King Abdullah" in 2014 is the Saudi
  king, "Gerhard Schröder" in 1964 the foreign minister.
- **No one wears someone else's face.** A re-check of every person against
  Wikidata dropped those who were not who the data said: the American who
  brought baseball to Japan had been Chamberlain's adviser Sir Horace Wilson
  (and lent him his portrait), a Japanologist dead since 1935 was Japan's
  foreign minister until 1950, judges from Nîmes headed France's
  government, prime ministers' wives, a chief of protocol as foreign
  minister, a military bandmaster and a surgeon-general as commanders.
  Junior ministers are now deputies, not ministers; weak crops (a face at
  the edge, a stamp's frame, a figure lost in a room) were cut again. A
  minister an older save gave a portrait the data no longer has loses it.
- **The first-run tour shows domestic politics, not the State tab.** One
  of its steps still pointed at the State tab, gone in 1.0.5, and spoke of
  laws, the country's name and its colour; it now points at domestic
  politics: parties and parliament, its sittings, the street and the
  plotters. The interface smoke test follows the new panels too.

## [1.0.5-beta] — 2026-10-22

The whole game in oil, a world that governs itself, and a turn that tells
its story first. Since 1.0.4-beta:

- every screen walked through and redrawn in oil and on paper, with plainer
  words and short dashes;
- a world that governs itself: every government takes peaceful decisions,
  and incidents grow out of friction between countries, not out of dates;
- a turn written in stages: the story of the period comes first, the world
  and home follow;
- eight ministries, industry split from the economy; the tab's minister
  sits at the top of each tab and proposes a budget, a research split or
  orders only when asked;
- parliament sits with speeches, talks with strikers and plotters, foreign
  policy in four parts and a diplomatic map as in Hearts of Iron;
- the army by training, its fronts and offensives; land the front has left
  behind stays with its captor until the peace;
- 512 quotes with portraits and 103 author's tips while a turn is written,
  and the game's own voice for Russian and Ukrainian;
- sealed save files, and economies no game could reach brought back on load;
- the game is in the Microsoft Store.

### Added
- **The game's own voice for Russian and Ukrainian.** Where the system has
  no voice for the language – Windows has no Ukrainian one at all, and an
  English Windows no Russian – reading aloud can use a voice of the game's
  own, downloaded once from Settings or from the note that says the voice is
  missing (about 90 MB for Ukrainian, 60 MB for Russian) and then working
  offline. Ukrainian is Piper's `ukrainian_tts` (three speakers, data CC0);
  Russian is the light UtrobinTTS (a woman and a man, Apache-2.0), plainer
  to the ear. Numbers, per cent, money and abbreviations are said in words
  that agree. The models run in the page and are checked against their
  hashes; the desktop app's page is cross-origin isolated so they run on
  several threads. About credits the voices
  ([docs/built-in-voice.md](docs/research/built-in-voice.md)).
- **The game is in the Microsoft Store**
  ([apps.microsoft.com](https://apps.microsoft.com/detail/9n07jx2chmw0)).
  "Get it from Microsoft Store" stands beside the GitHub installer on the
  demo site (the front page, a date's story, the country picker, the header
  and the game), on the About page and in the README; the front page says
  the Store version is signed by Microsoft and updated by the Store.
- **The first news comes first: a turn is written in stages.** The game
  master now writes a turn in three requests
  ([src/engine/stages.ts](src/engine/stages.ts),
  [src/engine/stagePrompts.ts](src/engine/stagePrompts.ts)): the story – the
  headline, the narrative of the player's period and a verdict on every
  order – then the world (the map and fronts, wars, blocs, other governments,
  the world's news) and home (the economies, politics, the government, money,
  the street) side by side, each carrying the story out; the ministers' views
  follow as before. The waiting screen turns into the turn's report as soon
  as the story is in, and the report fills in as the rest arrives, with quiet
  placeholders and a way to cancel. Each stage reads only its sections of the
  world and its own rules and is checked by its own sanitizer; nothing is
  applied until all three are in, so the map and the panels change once and
  the engine's dice stay the same. A turn cancelled or cut off keeps what
  landed and, played again with the same orders, asks only for the rest – the
  story already read stays. Together the three requests spend about what the
  one did (from 5 % less to 6 % more, measured on three dates). The summits
  held during a turn now open after its report rather than before.
- **512 quotes and 103 author's tips, so the wait no longer repeats itself.**
  The game's statesmen of 1914–2022 now speak beside 234 voices in all:
  writers, thinkers and sages from Confucius, Thucydides and Seneca to
  Montaigne, Swift, Twain, Chekhov, Shevchenko, Orwell and Pratchett. Every
  quote has its source, date and speaker in Russian, Ukrainian and English,
  and a game still never shows a line said after its date (a year alone
  counts from its last day; 500 BC reads as such). 466 of them come from the
  sourced sections of Wikiquote (en, ru, uk; never the disputed or
  misattributed ones) and `npm run quotes -- --check` finds each again on its
  page ([scripts/quotes.mjs](scripts/quotes.mjs)); the About page lists the
  Wikiquote pages (CC BY-SA 4.0) beside the portrait credits. The tips,
  signed "Author's tip", are short and checked against the game: hotkeys,
  standing orders, limits, the fog of war, parliament, the map's modes and
  layers, the timelapse.
- **A face for every quoted writer and thinker.** 167 of the 174 who are not
  the game's people are painted in oil like the leaders, from free pictures
  on Wikimedia Commons (busts and old paintings for the ancients), by
  `npm run portraits -- --quoted` from `scripts/portraits/quoted.json`; the
  other seven get a shadow of their era. They stay out of people.json and
  the engine's index.
- **The quotes load faster.** The game fetches only its own language's lines
  (`public/quotes/<locale>.json`, written by `npm run quotes`, quotes and
  tips together, about 130–170 KB) when the first wait begins, instead of
  every quote in three languages; the desktop loading screen reads the same
  file.
- **A world that governs itself, not only one that fights**
  ([src/engine/policies.ts](src/engine/policies.ts),
  [src/engine/programmes.ts](src/engine/programmes.ts),
  [src/engine/incidents.ts](src/engine/incidents.ts)). Every government but
  the player's, small states included, now takes peaceful decisions of its
  own, as plans that climb stages like a war plan and that the game master
  tells: policies at home (infrastructure, industry and technology
  programmes, market reform, austerity, stimulus, rearmament, defence cuts,
  a political opening, a crackdown), sanctions imposed and lifted, trade
  agreements, and talks that ease a quarrel. At action the engine applies
  them: budget lines, the growth an economy drifts to, support and
  stability, the regime, sanctions and trade (a trade agreement is a trade
  bloc of two for eight years), and the ties between governments. The
  states without a foreign course choose by their own numbers, their
  neighbours and their bloc's leader; the cap of sixteen live plans now
  counts only wars, war entries, blocs, leaving and peace. Crises grow out
  of the state of the world: every turn the engine weighs the friction
  between pairs of states (claims, tension and distrust, rival blocs,
  sanctions, opposed regimes next door, a war nearby) and casts incidents –
  a border clash, an airspace violation, a spy scandal, diplomats expelled,
  a cyber attack – before the turn, so the game master tells them; each
  draws an answer by the dice (a march towards war, sanctions, talks, or
  protests alone), so the same quarrel can end in war in one game and in
  talks in another. The quarrels of 2022 are seeded (India and Pakistan,
  Iran and Israel, Armenia and Azerbaijan, Serbia and Kosovo and more). The
  news and the chronicle tell policies, accords and incidents in three
  languages. Save step 22. Design: [docs/world.md](docs/world.md).
- **The world left alone for years, as a test**
  ([tests/world-run.test.ts](tests/world-run.test.ts)). 2022 plays ten
  years and 1939 five with no orders and an empty game master, and must
  stay sane: finite numbers, no runaway debt or GDP, wars that end, far
  more peaceful decisions than wars. `WORLD_RUN=1` plays monthly turns and
  writes the alternate histories, every major event with its chain of
  causes, to [docs/playtests/world-2022-2032.md](docs/playtests/world-2022-2032.md)
  and [docs/playtests/world-1939-1944.md](docs/playtests/world-1939-1944.md).
- **The demo site shows where to download the game.** A "Download for
  Windows" button in the header of every screen, a prominent one with a line
  on why under the front page's title, and quieter links in a date's story,
  under the country picker's start button, in the footer and in the demo
  banner. Each goes to the latest release's installer
  ([src/components/DownloadButton.tsx](src/components/DownloadButton.tsx)).
- **The demo site saves nothing.** A demo game lives only while the page is
  open, never in the browser's storage or the cloud
  ([src/lib/localSaves.ts](src/lib/localSaves.ts)); the front page has no
  "Your games", no last game and no loading of saves, and a game reloaded
  after it is gone says so and offers a new one or the download. The app and
  a local run keep their saves as before.
- **A diplomatic map, as in Hearts of Iron**
  ([src/engine/sides.ts](src/engine/sides.ts)). A new map mode (the handshake
  in the map's mode buttons) colours the world by its side towards one
  country – the one picked on the map, or the player's own: allies green
  (a military alliance or a war fought on the same side), bloc and trade
  partners a paler green, pacts and truces a muted tone, enemies at war red,
  the country itself in orange, everyone else quiet. A war outweighs a
  treaty; a world body colours nobody. Under the fog of war a pact between
  two foreign governments shows only when the player's government knows
  enough of one of them; wars and alliances are public. A legend names
  whose relations they are. It works on the country picker too.
- **The front page in oil and on paper.** Each of the eight dates sits on its
  own scene painted in oil from a free picture of that moment on Wikimedia
  Commons (the arrest in Sarajevo, the barrier on the Polish border, refugees
  on a Korean road, the destroyer Maddox, a tank with flowers in Moscow, a
  Tomahawk leaving its cruiser, the Maidan, a wreck on 24 February 2022),
  painted by a new `npm run scenes`
  ([scripts/scenes.mjs](scripts/scenes.mjs)) and credited on the About page.
  Under each title one sentence, and **More** opens the world of that day in
  three paragraphs, with a button on to the country picker. The pages lie
  on worn, oiled paper (an ivory page in the light theme, a faint wear in
  the dark one) instead of the plain modern grey.
- **The tab's minister at the top of the tab**
  ([src/components/game/AdvisorStrip.tsx](src/components/game/AdvisorStrip.tsx)).
  - Army, Science, Foreign policy, Domestic politics and Economy each open
    with a small strip: the minister's portrait, name and a field to ask or
    request. The Economy tab has the economy and industry ministers with a
    small switch between them.
  - The conversation opens when used and folds back. It is the cabinet's
    own thread with that minister, so a question asked on a tab shows in
    the cabinet and the other way round.
  - The minister says nothing unasked.
  - With no government named yet, the strip offers to name it, as the
    cabinet does.
- **Ministers change things when asked to**
  ([src/engine/advice.ts](src/engine/advice.ts)).
  - Asked to rebalance the research money, the science minister proposes a
    new split; asked what industry should build first, the general staff
    proposes it; asked about the budget, the economy minister proposes one,
    as before.
  - Each proposal comes as a card in the conversation, on the strip and in
    the cabinet, with "Применить". Nothing changes until the player clicks
    it; then the engine checks it again against the state as it is (only
    the minister's own field, a valid change: the research split whole and
    to 100, at most two kinds the country can build, the budget within the
    limits of a budget change) and applies it once.
- **Ministers draft orders when the player asks for them.**
  - Asked for an order or what to do, a minister drafts at most two in
    their answer, on the strip or in the cabinet.
  - Each comes as a card with "+", which adds it to the turn's orders as it
    is; there the player can edit or remove it.
  - The engine trims them and drops repeats and what the turn already
    holds. Otherwise ministers advise in words, and their views after a turn
    stay opinions with nothing to add.
- **Tension in the stats bar**: the country's unrest, out of 100 with a
  small bar, just left of the crises, red from 70 and amber from 40.
- **Sound in Settings**: the microphone voice input listens to (the
  system's by default; a missing one falls back to it), the reading
  volume, and where the voice comes out – the system's speaker, with a
  button to Windows' sound settings in the desktop app.
- **Parliament sits; politics has no catalogue of moves**
  ([src/engine/parliament.ts](src/engine/parliament.ts)). The Politics
  panel's "Actions" tab is gone. The government brings a motion to the house
  instead:
  - the motions: a change of one law, a bill or a constitutional amendment
    in its own words, a vote of confidence, an early election, putting an
    election off, or a state of emergency;
  - members of the parties speak in character, the player answers, and the
    model says how each speech moved the parties; the engine allows a speech
    0.15 of sway and a sitting 0.35;
  - the engine counts the vote, seat by seat, from where each party starts
    (in government or not, and how its ideas sit with the law) with seeded
    dice for the waverers;
  - a passed law is in force at once, an election is called or put off, an
    emergency begins, and the next turn's game master is told what passed.
- **Talks with strikers and plotters** ([src/engine/talks.ts](src/engine/talks.ts)).
  "Переговоры" on a protest at home or on a plot the government knows of
  opens a conversation with their leaders. When it ends, the model says
  what came of it and the engine decides and applies it:
  - a deal halves a protest or weakens a plot;
  - a concession ends it, at the elites' goodwill;
  - a split thins its ranks;
  - plotters may only play for time, the likelier the stronger the plot.
- **Sittings and talks never play out without the player.** The house
  votes only after the government has spoken, and talks end only after it
  has said something; the server refuses to settle talks the player has not
  spoken in. On request the interior minister drafts the next speech or
  reply ("Черновик"); the draft lands in the player's box to edit and give
  and is never said for them.
- **No elections where there are none.** Under a dictator, a single party or
  a junta, or with elections suspended by law, the panel says there are no
  free elections and offers no election motions.
- The Politics panel no longer shows tension or the covert operations abroad
  ("Разжечь протесты"); the parliament's seats and the parties' circles are
  painted in oil.
- The offline game master's politics follow the country's regime: one party
  and no elections for a dictatorship, a dominant party under managed
  elections, a democracy's next election a couple of years ahead. Nazi
  Germany no longer gets a multiparty assembly elected in 2030.
- **The economy minister proposes a budget**
  ([src/engine/budgetAdvice.ts](src/engine/budgetAdvice.ts)). Asked about
  the budget – in the cabinet or from the budget itself, "Попросить
  министра" – the minister may answer with new figures for every line and a
  reason. The engine holds them to what the country can do: nothing below
  zero, no line more than triples, taxes below 70% of GDP, and a deficit no
  wider than 6% of GDP (or today's, if wider), trimming spending in
  proportion. The proposal shows in the budget as a card; "Применить" fills
  the fields, and the budget still takes effect only when the player
  approves it.
- **A plainer economy tab.** The explanatory notes are gone (the debt and
  reserves, the new budget's effect, the people's 70% line), and so are the
  "Economic decisions" buttons. Sanctions left the trade tab: the government
  imposes, tightens or lifts them by order, and the game master answers in
  the turn. The deals tab no longer drafts the player's own proposals; it
  shows the market's offers and the deals in force.
- **The state's debt and reserves move every turn**
  ([src/engine/economy.ts](src/engine/economy.ts)). They looked frozen: a
  deficit went wholly into the debt, and the reserves were pulled back to
  the era's norm each turn. Now the interest is paid every turn; a deficit
  with it is met a quarter from the reserves while they stand above half
  the era's normal holdings, the rest borrowed; a surplus pays down half of
  the debt it can and puts the rest by; resource trade moves the reserves,
  which settle back only outside a band of half to twice the era's norm.
  The economy tab shows how much each moved since the last turn.
- **No more State tab: acts of state are orders.** The talk with the chief
  of staff, its drafts and the acts list are gone. To rename the country or
  one of its cities, or give it a new colour on the maps, write it as an
  order ("Переименовать Днепропетровск в Днепр"): the game master answers it
  in the turn with the new name in three languages and how the country takes
  it, and the engine proclaims it as the turn ends – only when an order asked,
  only for the country or a city it holds, named by any of its names. Laws
  still change by the game master's word or a bill.
- **The country panel in sections**: Province (when one is chosen),
  Government, Economy, Army and, for your own country, Laws – the laws in
  force, each with what it means on hover. Army shows the soldiers, your
  weapons, the wars, alliances and pacts.
- A click on the sea closes the chosen province; the panel shows the
  country again.
- **The turn's report ends with one button, "Back to the game".** "Show on
  the map" and "Picture" are gone from it; the chronicle keeps both for a
  past turn.
- **"What changed" lists no front movements.** A share of a province won or
  lost, a new front or a front pushed back are left out of the turn's
  report, the chronicle, its download and the world's news; the ministers
  tell of the fronts when asked. Land that changed hands, wars begun,
  joined and ended and everything else stay. The map's "Turn N: what
  changed" highlights and counts the same land the list names.
- **Nothing moves when a turn ends.** The map keeps its zoom and place (the
  report no longer zooms it to the turn's changes), and the side panels keep
  their tab and their scroll while the turn is played, while its report is
  open and after it closes, whatever arrives meanwhile.
- **Quotes and tips stay long enough to read.** Each line stays ten seconds
  and half a second a word (up to forty), about twice as long as before for
  a long quote, and fades out gently before the next, on the waiting screen
  and on the app's loading screen alike.
- **The author's tips between the quotes.** While a turn is written, and on
  the app's loading screen, a quote of the era and a short tip from the
  author take turns: 26 small things a player may miss (a pinned order
  repeats every turn, a quiet minister answers when asked, a save file can
  be dropped on the front page…), in Russian, Ukrainian and English.
- **More voices in the quotes, each with a face.** 46 quotes from 41
  people, most of them leaders of the game's own start dates – Franz Joseph,
  Wilhelm II, Bethmann Hollweg, Poincaré, Józef Beck, Chiang Kai-shek,
  Hirohito, Omar Bradley, Khrushchev, Sukarno, Kohl, Bush, Clinton, Obama,
  Macron, Scholz and more – every one beside the speaker's oil portrait. The
  quotes by people the game has no portrait of, and Putin's, are gone.

### Changed
- **The screenshots show the new interface.** The pictures of the 1950 game
  on the demo's front page and in the README, and the Store's screenshots,
  are retaken from the game as it is now: the cabinet's eight ministries
  with the Secretary of Defense's view of the turn, a sitting of the House
  on the Defense Production Act, debt and the budget, China under fog of
  war with its economy and army as ranges of estimates, the orders, the
  turn's chronicle, a turn as a picture, the timelapse and four maps. New
  ones show the army and science panels with their minister on top, and
  the diplomatic map for the United Kingdom; the picture of the old "State"
  tab is gone, as acts of state are orders now. The Store gets ten
  screenshots (with the diplomatic map and the army), written to
  `desktop/store-screens/`, which git ignores. `scripts/screens/make-save.ts`
  plays the save through the engine again – eight ministries, ministers'
  answers with their proposals and drafted orders, the army's organisation,
  biographies, a sitting under way – and seals it as
  `scripts/screens/1950-usa.gotsave`, since "Import a save" opens only
  sealed files; the plain JSON save is gone. `scripts/screens.mjs` follows
  the new panels and imports the sealed file.
- **Reading aloud at a person's pace.** "Normal" speed is the brisk pace of
  someone reading aloud (1.15 of the engines' own, which drags), "fast" is
  1.45 and "slow" 0.9. The game's Ukrainian voice speeds up by its own pace
  rather than by stretching the sound.
- **About says what the game has now.** "What is in the game" grows from
  six cards to nine – the map at war, the army piece by piece, the economy,
  science against history, a government of people, politics at home, a world
  that answers, a turn and its report, your games – each saying what is
  there today; the line under the author's portrait is gone.
- **Save files can no longer be edited by hand.** "Export a save" writes a
  sealed `.gotsave` file – compressed and encrypted, about a tenth of the
  old JSON – and "Import a save" refuses one changed by a single byte
  ("changed by hand or damaged"). Plain JSON saves exported before still
  import. On every load the engine also brings back what no game could
  reach – reserves past two years of output and one more for every year
  played (a tester's 1939 USSR had $100 trillion, over 3,000 years of
  output, in its first week), taxes past two, a billion soldiers, stores
  past twelve months; a played game, however long, loads unchanged, and
  debt and spending keep no ceiling.
- **The turn length takes less of the map.** Five small squares the size of
  the zoom buttons – 1w, 1m, 3m, 6m, 1y – under those buttons, instead of a
  wide bar of words above them; hovering one says how long a turn then lasts
  ("One turn – 3 months").
- **The whole game in oil and on paper, as the front page is.** The theme's
  colours are warmed into paper and ink in both themes – an ivory page and
  lighter sheets on it by day, a warm dark by night, lines in a soft ink
  rather than grey, shadows umber
  ([src/app/globals.css](src/app/globals.css)). The game's side panels lie
  on the same worn paper as the pages; cards, panel heads, the header and
  the stats bar, the side navigation, every popup (the turn's report,
  sittings, talks, summits, settings, about) and the tutorial are lighter
  sheets with the paper showing through
  ([src/components/ui/classes.ts](src/components/ui/classes.ts)). The
  header no longer blurs the page scrolling under it. The map
  stays a map: it sits in a fine mount with a soft shadow at its edges, and
  its legend, buttons and the turn's length are paper sheets that no longer
  blur the map under them, which also keeps panning quick. The portraits on
  the turn's waiting screen and the desktop's loading screen take the
  mirror frame, and the loading screen lies on the paper too. The tile is
  small and only painted, with no filters over the scrolling panels.
- **What the long runs showed, fixed.** A peace the engine makes by itself
  (one the game master left out) costs the side that asked for terms the
  land the other holds of it, instead of returning everything. A war plan
  against a target a great alliance stands behind backs down at its
  decision, and a military bloc admits no country at war or with a claim it
  means on a strong state outside it – a quiet 2022 no longer ends in NATO
  against Russia. Fronts slow as a war drags on and an offensive deep in
  enemy land runs short of supply (`fronts.ts`), so long wars settle into
  lines. Coups are rare in rich states. A government abroad whose debt
  passes three years of GDP (a state that lost its land and kept its debt)
  defaults to 120%; one with a surplus and little debt gives it back in
  lower taxes and spending; reserves past their band pay off debt, and the
  resource trade moves them by at most a quarter of GDP a year.
  Unemployment returns towards the era's level after a slump instead of
  staying lost for decades. The civil budget (industry, social, other)
  follows land lost or won, as taxes already did. Western sanctions on an
  aggressor come from the attack itself, however far away (partial, an
  embargo only where tension is past bearing); a bloc follows its leader's
  sanctions only against an aggressor, never against a member. The
  fifty-turn economy campaigns play with fixed dice instead of a random
  game id.
- The turn prompt lists trade agreements between two governments on one
  line, and the living world's sections add on average about 260 tokens a
  turn (peaceful moves ~75, incidents ~25, the trade-agreement line ~120
  instead of ~320, sanctions ~35).
- The front page's lead is one sentence, and its footer names the author
  without the photograph.
- The oil painting the portraits, the shadows and the scenes share lives in
  [scripts/portraits/oil.mjs](scripts/portraits/oil.mjs), for a canvas of
  any size; the portraits and shadows it paints are the same to the byte.
- **Land the front has left behind is the captor's until the peace**
  ([src/engine/occupation.ts](src/engine/occupation.ts)). A province an
  enemy took counts for its owner while the front runs through or beside
  it. Once the front has moved on to the next provinces – not contested,
  nothing of the owner's side around it – it joins the captor's country
  until a peace decides: its people, 60% of its output and taxes, its food
  to find and a quarter of its people towards the call-up. The owner stays
  recorded for the peace talks, the map still hatches the land as occupied,
  and the turn's report says so ("the front has moved on – Germany's until
  a peace"). A peace returns it or, by annexation, gives it for good; land
  held without a war stays its owner's. Over twenty months of 1939 Germany
  grows from 85 to 104 million people as Poland falls to 13 million.
- **Soldiers by training** ([src/engine/army.ts](src/engine/army.ts)). Every
  army is career soldiers, trained conscripts and recruits still in
  training, adding up to its soldiers. The call-up adds recruits, a few
  months of training make them soldiers, a few conscripts sign on in peace,
  and war wears down all three, recruits worst. Training counts in a war's
  strength: a career soldier weighs a quarter more than a conscript, a
  recruit about half. Volunteer armies (Britain since 1963, the United States
  since 1973 and the rest) are mostly career soldiers, and the player's
  conscription law sets the player's. Saves get the split of their era by
  migration step 17.
- **"Learn about the army."** The game master describes the player's armies,
  fleets and air forces: their divisions, commanders and where they stand,
  shown on the map with a click. The engine keeps only provinces the player
  holds or fights in and no more divisions than its soldiers can fill. The
  button is a reusable piece (RefineButton) for other panels to ask the game
  master the same way.
- **Fronts and offensives in the army tab.** For each war: each side's
  divisions (the enemy's as an estimate under the fog of war), the balance
  of strength, the front line province by province, last turn's losses, the
  enemy plans the government knows of, and a field to order an offensive for
  the whole army or one of its armies – an ordinary order the player writes.
- **The army tab reads like the army's books.** Weapons and soldiers are
  counted in full ("4 653 287" rifles, not "4 653 thousand"), with a natural
  tail on round counts fixed by the game, the country, the kind and the turn;
  the shown figures change nothing the engine counts. Technology levels and
  the explanatory paragraphs are gone from the tab.
- **Special operations beside the orders.** The orders panel has a second
  tab, "Special operations": the operations under way, each with its
  ministry, target, secrecy and the last word on it, and those finished,
  done or failed. A form plans a new one with the fields a minister's
  proposal has (the ministry that runs it, target, goal, means, timing,
  secrecy); approving it starts it as a standing directive, checked like a
  proposal ([src/engine/advisors.ts](src/engine/advisors.ts) `planOperation`).
  Stirring up protests abroad, backing a protest abroad and foiling a known
  plot at home fill the form under their ministry; the player writes the
  rest.
- **Ctrl+Enter adds an order** (Cmd+Enter on a Mac); plain Enter starts a
  new line. A small hint by the button says so.
- **Orders can be edited.** A click on an order, or its pencil, opens it in
  place, the turn's and the standing ones alike: Enter saves, Escape
  cancels. Under the orders, the last turn's list gives each one "Edit and
  repeat", which brings it back into the draft opened for editing; sending
  it is still the end of the turn.
- **The turn's length sits over the map**, at its bottom right just above
  the map's own controls, instead of at the top of the orders panel.
- **Plainer orders and tutorial.** The order field, its hint and the empty
  list say what to do in a line. The tutorial is shorter and plain, has a
  step for the turn's length, and puts its card beside each target with an
  arrow pointing at it, its highlight inside the window and shaped like the
  target; its last step shows example orders to start from instead of
  adding them with a click.
- "Политика" is now "Внутренняя политика" / "Внутрішня політика" /
  "Domestic politics".
- The Science tab no longer carries the minister's own note on the split,
  the Army tab no longer has a button to ask the chief of the general staff
  in the cabinet, and the Economy tab's budget no longer has a field of its
  own to ask the economy minister: the minister on the strip above answers,
  when asked. The economy minister's latest budget still shows by the
  budget's fields, to fill them in.
- **Short dashes everywhere.** Every string of the interface, the scenarios,
  the treaties, the loading screen's quotes and the offline game master uses
  the short dash (–) instead of the long one (—), and the game master's own
  text is shortened the same way as it streams.
- The front page's header no longer says "Open source · MIT" under the name.
- **The country picker, simplified.**
  - The list shows countries without their province counts.
  - "Historical" history comes first and is chosen by default.
  - Fog of war is always on: the switch is gone from the picker and from
    the game's header.
  - The map's mode buttons no longer spell out the chosen mode; each says
    its name on hover.
- **Say who you are in opposition.** Choosing the opposition opens one
  paragraph in your own words – who you are, which party or movement you
  lead, whose side you are on – instead of two name fields. The game master
  reads it every turn and names the leader and the movement from it; left
  empty, it names them itself, as before. The text is cleaned and kept to
  600 characters ([src/engine/role.ts](src/engine/role.ts)).
- **Cities on the map keep their size and tell what they are**
  ([src/components/map/places.ts](src/components/map/places.ts)). A city's
  dot is sized in steps by its people and stays that size on screen as the
  map comes closer, a little smaller on the widest views; at the closest
  zooms it grows to the city's true built-up extent, a light disc. More
  towns show as the zoom grows – a dot alone where its name has no room,
  and every town by 12× – up to 1 400 places at once. Hovering a dot (or
  tapping it) shows the city's card: what it is, about how many people
  live there now, who holds it (the other side for a town it took on a
  front), and whether a railway, a main line or a port is there.
- **About and Settings open over the screen**, as popups from the header,
  so opening them never leaves a game; so does Settings from the game
  master's chip and the sign-in offer. The /about and /settings pages stay
  for links.
- **The game's header is plainer.** The fog-of-war switch (the crossed-out
  eye that showed other countries' true figures) is gone; the flag for
  reporting the game master's text moves to the right end.
- **Every figure under the header explains itself** on hover, focus or a
  tap: what it is and what moves it – GDP, the budget, debt, reserves,
  inflation, the army, crises, resources.

### Fixed
- **No figure cut at the edge of the top bar.** Where the figures and their
  names did not fit (a 1440-pixel window), the row scrolled and the army's
  figure read "1.!". The names now shorten first ("GDP", "Army"), then go
  (their hints still give them), so every figure shows whole.
- **A bill is named once in a sitting.** The sitting showed "Bill" above a
  line that already began "Bill: …"; the kind now stands above a law only.
- **A minister asked for a whole plan no longer fails the answer.** An
  answer past 4,000 characters – a detailed plan "from first to last" – was
  refused twice and ended in "The game master's answer could not be read".
  Ministers and foreign leaders who run long are now cut at the last whole
  sentence (5,000 characters at most, the numbered steps of a plan kept),
  and a minister asked for a complete plan gives its main steps as a short
  numbered list and offers to work out any of them.
- **Reading aloud no longer reads only the digits.** Where Windows has no
  voice for the game's language (an English Windows has no Russian one), the
  text went to an English voice, which skipped the Cyrillic and read the
  numbers. Now nothing reads, and the game says why and how to add a voice
  (Settings → Time & language → Speech → Add voices, then a restart); the
  desktop app opens Windows' speech settings, and Settings shows the same
  note in place of the voice list. Ukrainian, which Windows has no voice
  for, is read by a Russian voice as before.
- **Voice input shows its limits.** While listening the microphone's note
  counts the time spoken, against the minute a recording may last where
  speech is recognised on the computer; a recording cut at the minute and
  words that did not fit the field (an order holds 1000 characters) are
  each said; a microphone busy with another field says so. Settings
  explains in one paragraph how dictation works and where it stops.
- **Every ministry has its minister from the start.** The government named
  at the start no longer leaves the science ministry (or another of the
  eight) empty when the country had no ministry by that name: it names
  whoever did that work then. The offline game master names a science
  minister too.
- **No quote from the future.** Every quote knows the day it was said, and
  a game shows only those said before its date: a 1939 game no longer
  quotes Roosevelt's address of December 1941. With no quote old enough (28
  June 1914), the tips alone are shown.
- **An eighth ministry: industry.** The economy splits in two. The finance
  ministry becomes the economy (the budget, taxes, debt, reserves, prices,
  money); the new ministry of industry takes factories and production,
  resources, trade deals and exports, the people's provision and the war
  economy. The cabinet shows the eight as two rows of four. A game begun
  before it has the post vacant until someone is appointed (save step 21).
- **Questions sway ministers.** How the leader asks and what is asked may
  please or offend a minister or a deputy: their mood towards the leader
  moves one step at most per answer, and someone devoted (loyalty 4 or more)
  objects at most.
- **The cabinet's switch reads "Министры | Министерства".** Ministers is the
  list of the government's people; until they are named, its button names
  them. Ministries holds the ministers' tiles, talk, directives and deputies.
- **"About the minister"**, a tab of its own beside talk, directives and the
  ministry: the minister's card and a short biography.
- **Short biographies** of the leader, under their name, and of each
  minister: two or three sentences of their life up to the game's start date
  only, a real person's real life and an invented one's from what the game
  knows. Written once per person and language, when first seen.
- The cabinet's explanatory hints are gone, and so are the suggested
  questions under a ministry's talk: the player asks their own.
- **Foreign policy in four parts**
  ([src/components/game/ForeignPanel.tsx](src/components/game/ForeignPanel.tsx)):
  - **Wars:** each war shows its sides as flags, since when it has been
    fought, what it has cost each side, the fronts (the provinces in battle
    and each side's share, the land each side holds of the other's) and the
    plans abroad that touch it.
  - **Pacts and truces.**
  - **Organisations and alliances**, with their sessions and summits.
  - **Talks** with any government: every past correspondence, and a
    country to write to found by name or picked on the map. They used to sit
    in the right-hand panel's Diplomacy tab, which is gone; a country's
    "Write to the government" opens them.
  Members show as flags, each name on hover; a pact's or a bloc's terms show
  when the card is hovered or tapped.
- **A war's losses are kept**
  ([src/engine/warLosses.ts](src/engine/warLosses.ts)). The game master
  reports a period's soldiers killed and wounded by war and side; the engine
  keeps them within what the armies and the fighting allow and works out the
  rest itself. The weapons a country loses are split between its wars. The
  player's own losses are known exactly; under the fog of war the enemy's are
  an intelligence estimate, with its range on hover.
- **A bloc's session is called by an order**, such as "Convene the UN
  Security Council on Poland", instead of a button. The game master names
  it, and the engine opens it on the next period's first day.
- **No meeting with the player happens without the player.** A summit or
  session the player's country takes part in is never held by the turn's
  game master or the offline stand-in. It opens by itself once the turn's
  report is closed, and the player speaks while the other delegations
  answer in turn. The foreign minister stands by to draft a line, and the
  meeting cannot be closed before the player has spoken. Summits among
  other governments only are reported by their outcome, without a record of
  who said what.

## [1.0.4-beta] — 2026-10-21

Fronts that move, ministers who think, and faces of their time. Since
1.0.3-beta:

- fronts move by the balance of strength when the game master leaves them
  alone, the living world's wars included;
- ministers give one paragraph of their own view after a turn, three at
  most, and advise in words: the orders are the player's own;
- 46 shadows drawn for the game dress strangers for their era; larger
  portraits framed like little mirrors; the ruler leads, not a ceremonial
  head of state;
- research by directions instead of projects;
- play a person: lead the opposition, and play on after losing power;
- a loading screen with the era's quotes, updates you can see, the map
  zooms to 64×, and a sitemap for the demo site.

### Fixed
- **Fronts no longer stand still.** Every front moved only when the game
  master wrote it into the turn, and it seldom did for wars far from the
  player: in twelve quiet months of each start date not one front moved,
  and the wars the living world starts (Austria-Hungary on Serbia, the
  Soviet Union on Poland and Finland, Russia on Ukraine in 2014) never got
  a front at all; in the offline demo nothing ever moved. Now the engine
  moves every front the turn's answer leaves alone, by the balance of
  strength where it runs: soldiers and heavy weapons, spread along every
  front a country fights on. The stronger side gains ground and breaks into
  provinces next to its own; in an even fight the defender holds; mountains,
  forests, marshes, rivers and a lack of railways slow the attacker; a war
  with no fighting yet sees its attacker probe the line. The game master's
  own moves come first: where it moved a war's front, the rest only drifts.
  Nothing moves in a war under a truce or one the turn ends. The game master
  sees each war's strength, and the provinces the front runs through are
  listed first, so a long front's limit never hides one.
- **An attacker the game master leaves with almost nothing of a province is
  driven out of it.** A share under 5% was ignored, and the front stayed
  where it was.
- **The ruler, not a ceremonial head of state, leads the country.** North
  Korea in 1950 showed Kim Du-bong, the Presidium's chairman, as its leader;
  it is Kim Il-sung, whom the leader line names. When the cabinet's top posts
  change, the one who ruled stays first in the line, or whoever takes their
  post: a new president leads, a new ceremonial head under a ruling premier
  does not. Feminine titles ("Президентка") are read as titles.
- **Dialogs are no longer cut off by the header.** The quit dialog opened
  inside the blurred header and showed only its bottom; every dialog is now
  drawn over the whole window.
- **Larger portraits, framed like little mirrors** (an oval arch on top):
  the leader at the top of the cabinet, the ministers
  as portrait tiles, the government list, a country's rulers, diplomacy, the
  opposition and the fall of a government.

### Added
- **People without a photograph look like their era, and not all alike.**
  The one borrowed placeholder bust gives way to 46 shadows drawn for the
  game and painted in oil: beards, stiff collars, plumed hats and the Kaiser's
  officers in 1914; padded shoulders, homburgs and peaked caps in 1939; crew
  cuts and the marshals' big caps in the fifties and sixties; full heads of
  hair and shoulder pads in the nineties; short cuts, trimmed beards and long
  hair today. A stranger keeps the one their name gives them; the era follows
  the game's year.
- **The map zooms closer**, to 64× instead of 24×: labels, towns and fronts
  keep their size on screen.
- **The loading screen scales up on big monitors**, to 1.6× at 1920 px.
- **A loading screen worth waiting on.** The app starts on the emblem, a
  bar that follows the real start (the port, the server, the wait for it,
  opening the game — paced by how long the last start took) and quotes of
  the game's eras with their speakers' oil portraits: 37 lines from Grey's
  lamps going out in 1914 to Zelensky's "we are all here" in 2022, each with
  its source, none repeated until all have been shown. The same quotes keep
  the player company while a turn is being written.
- **Updates you can see.** The app checks at start and every four hours,
  shows the download with its percent, then "Update ready — Restart now or
  Later" (later installs on quit), and on the first start of a new version
  says what it came from with a link to what's new. Settings has the
  version, a "Check for updates" button and the result. Every step goes to
  `logs/updater.log`. The Microsoft Store copy says the Store updates it.
- **The developer, painted in oil** like the game's leaders, on the about
  page, the app's loading screen and the site's footer.
- **A sitemap and robots.txt for the demo site**, so Google can find its
  front page, the eight dates, about and privacy. A copy of the game on
  someone's own computer still asks search engines to stay away.
- **Eighteen more portraits.** The portraits now also take photographs
  under the open licences of the Indian and Korean governments and of the
  European Parliament, the Free Art License, or with no known copyright
  restrictions: de Gaulle, Modi, Shastri, Vajpayee, Manmohan Singh, Kim
  Dae-jung, Moon Jae-in, Park Geun-hye, Zhu Rongji, Iohannis, Jospin,
  Bethmann-Hollweg, George Marshall and others. A photograph chosen by hand
  (`photo` in people.json) comes before Wikidata's: Wałęsa is painted as he
  looked in 1990, not decades later.
- **Ten more portraits**, found beyond Wikidata in Commons categories,
  archives and other Wikipedias: Naftali Bennett, General Nguyễn Khánh (the
  data had confused him with a namesake), Subandrio, Luo Ruiqing, Yim
  Byeong-jik, Kyrylo Shevchenko and others; Jürgen Mertens is cut from a
  group photograph, and his credit says so.
- **Play a person: the opposition** ([src/engine/role.ts](src/engine/role.ts)).
  On the pick screen the player chooses who they are: the country's leader,
  as before, or its opposition — a legal party where votes can change the
  government, a movement underground where they cannot — with their own
  name and the movement's, or names the game master gives them.
  - In opposition the player does not govern. The game master plays the
    government like any other, and the orders are the movement's: rallies,
    the press, coalitions, friends in the government and the army, help
    from abroad, strikes, elections. The sanitizer keeps them off the state:
    no ministries' reports, contracts, bills, arms priorities or research.
  - The engine keeps the movement: support, members, money, press, friends
    in the government and in the army, the street. Each turn it moves only
    within the turn's reach, and the state's hand falls by the game's dice
    — hounding, a ban, the leader's arrest, exile — at a risk the regime,
    its laws and police, and the movement's own noise and friends decide.
  - Power is taken by an election (a legal party with a quarter of the
    country), a revolution (the street when the country boils over), a coup
    (friends in the army) or a call into government (friends inside). The
    engine checks the strength before it lets the game master say so; then
    the player's person leads the country, with their portrait, the
    movement's party rules, and the game turns back into governing.
- **Losing power is not the end.** A government that falls — by a coup, a
  revolution, or now also by losing an election (its party out of the
  government) — offers two ways on: stay with the country and play its next
  government, or stay with the leader who fell, into opposition after a lost
  vote or underground after a coup. A coup or a revolution makes the regime
  harsher for the movement until the game master describes the new one.
- **An interface for the opposition**: a panel with the person and the
  movement, its strength, the risk of repression, actions that add an order,
  and how close each road to power is; the header shows the player's person
  and the movement's standing. The cabinet, acts of state and letters to
  governments are hidden, and the economy, army, research and foreign
  panels can be read but not changed. Saves begin to keep the player's role
  by migration step 15; older games are the leader's, as they were.

### Fixed
- **A click in the app's first moment no longer turns off its updates.**
  Leaving the front page before it had finished loading stopped the start
  short of the update check, and a failed check said nothing anywhere.
### Changed
- **Ministers give their view, not a report**
  ([src/engine/reports.ts](src/engine/reports.ts)). After a turn a minister
  speaks one paragraph of 2–4 sentences in the first person — what they
  think of the period, in their own voice: a real historical minister as
  they really spoke, anyone else from their character, party, interests and
  loyalty. Only the three with most to say speak on their own (a question
  the government put to them, a task done or failed, news, work under way);
  the others stay quiet, their tasks still shown, and can be asked in the
  cabinet. A view runs to 700 characters at most and is cut at its last
  whole sentence rather than asked for again. The turn report and the
  cabinet show each view as a quote beside the minister's portrait. A turn now asks for three views at most instead
  of one report per ministry with anything to say, each from a shorter
  digest of the period: fewer requests and far fewer words on the player's
  plan.
- **Ministers and deputies advise; the orders are the player's.** No more
  ready-made orders under a minister's answer, view or a deputy's word,
  added to the turn with a click. They think a question through — what the
  government is after, what each course costs, what the other side will do,
  what could go wrong — weigh the options, say which they favour and may
  sketch a course or an operation, but the decision and its wording come
  from the player. Special operations are still proposed for approval.
- **The ministry's deputies are under "Ministry"** (Министерство,
  Міністерство), not "People".
- **Research by directions instead of projects**
  ([src/engine/research.ts](src/engine/research.ts),
  [src/engine/researchEffects.ts](src/engine/researchEffects.ts)). The
  research money is split in percent between seven directions: military
  technology, industry and energy, agriculture, medicine and health, science
  and education, communications and computing, and strategic programmes
  (the bomb, rockets, space).
  - The money is the same as before, with no new budget line: a fifth of
    the army budget and three tenths of industry's. It no longer comes out
    of the money for new weapons.
  - Each direction has reached a year of technology. At the game's starting
    split and its era's usual money it keeps history's pace. More of the
    money, a bigger budget, an able science minister, and science and
    education ahead of the world take it ahead. Neglect leaves it behind,
    where the world's published work still reaches it. The game's dice
    bring setbacks and lucky turns. Strategic programmes also need a big
    economy.
  - **Effects are continuous and modest.**
    - The military direction raises every kind of weapon the player builds
      to the level of the year it has reached, ahead of history or behind
      it, and opens drones early.
    - Industry adds growth and makes arms production more efficient.
    - Agriculture raises the harvest in the food provision.
    - Medicine raises the medicine provision and the population's growth.
    - Communications adds a little growth and knowledge of other countries
      under the fog of war.
    - Science and education speed up every other direction.
  - **Named breakthroughs** come when a direction passes the year history
    made them, so heavy investment brings them early and neglect late. There
    are 79 of them, from tanks and blood banks in 1915–17 to drone swarms and
    gene therapy around 2030; examples are radar, jet engines, antibiotics,
    transistors and computers, the green revolution, satellites, the
    internet, drones and precision munitions. Each is announced in the
    chronicle with how far ahead of history or behind it the country is,
    and with what the breakthrough brings.
  - **The bomb comes from an atomic programme.** The programme runs once
    nuclear fission is known and strategic programmes get at least 15% of
    the money, and a bigger economy runs it faster. A country that built
    the bomb within a generation of the start date begins with its
    programme funded.
  - **The science panel** shows the money and the pace, and the science
    minister's word on the split. For each direction it has a share stepper
    (the split always adds up to 100%) and the year of technology reached.
    It also shows the progress to the next breakthrough, when it is
    expected against history, and what the direction gives now. Then come
    the atomic programme and the breakthroughs made, with their dates.
  - **The game master** sees the split and the recent breakthroughs in a
    line or two. A directive to the science minister may shift the split by
    up to 15 points, within bounds, as `arms.research`. The stand-in game
    master answers such a directive by putting more into the direction
    furthest behind.
  - **Migration step 16** gives an old save the default split. Each
    direction goes as far ahead as the save's projects took it: a finished
    project that is still ahead of history counts up to its year, and an
    unfinished one by its progress. An unfinished bomb becomes the atomic
    programme. Finished projects are kept as breakthroughs.

## [1.0.3-beta] — 2026-10-20

A living world, and people in it. Since 1.0.2-beta:

- the countries that matter have aims, relations, memory and plans that
  grow over several turns — a war, a bloc, a peace — whether you act or
  not; a game is free history or historical, chosen at the start;
- fog of war: other countries' figures are what your government knows;
- leaders and ministers are people with oil portraits and interests of
  their own; ministers report after the turn, have deputies, and deputies
  can be turned against their chiefs; anyone can rise to lead;
- an army of tanks, aircraft, guns, ships, air defence and drones, and
  research with a minister of science;
- an economy whose books hold over fifty turns, and the people's provision;
- reading aloud and voice input; the app opens full screen; an offline
  demo game master in every copy, no account needed;
- resources on 1950, 1964 and 1999 follow real output; Turkey has its
  borders in 1914 and 1939.

### Added
- **Leaders and ministers have faces.** Every leader of the eight start dates
  and the key ministers of the main countries are painted in oil from
  photographs Wikimedia Commons gives a free licence (public domain, CC0,
  CC BY, CC BY-SA, OGL), living leaders too; whoever has no free photograph,
  and anyone the game brings in later, gets a shadow of their sex
  ([public/portraits](public/portraits), [scripts/portraits.mjs](scripts/portraits.mjs),
  `npm run portraits`). Each portrait keeps its photograph's licence, apart
  from the MIT code, and the About page lists every photographer.
  - The player's leader sits in the game's header (a click opens the
    country's card) and at the top of the cabinet; foreign leaders appear in
    the country card, the diplomacy panel and on the pick screen; ministers'
    portraits replace their initials.
  - **Anyone can lead.** A leader is a person now, read from the leader line
    ([src/engine/people.ts](src/engine/people.ts)): a name the portrait data
    knows, in English, Russian or Ukrainian, brings its portrait; anyone else
    comes with the shadow of the sex the game master gives, or a guess fixed
    for the name with women as rare as they were in power that year. A
    minister named head of state or of government leaves their old post and
    becomes the country's leader line; so does a deputy, who leaves the
    ministry's deputies with their portrait. Under a king who reigns the prime
    minister leads; in 1914 the ruling emperors still did.
  - Deputies have portraits too, or the shadow of their sex, in the
    ministry's people as in the cabinet.
  - Older saves read their leaders and dress their ministers by migration
    step 13, and again on every load, since an older build drops them.
- **Countries with intentions.** The governments that matter — the
  strongest, the largest economies, and any at war or planning — keep a
  foreign course, moved by the engine every turn with no model call
  ([src/engine/relations.ts](src/engine/relations.ts),
  [src/engine/intentions.ts](src/engine/intentions.ts)):
  - an appetite for force and how far it looks abroad; aims: land to win
    back, designs on a neighbour, countries it protects;
  - ties to the countries that matter to it: trust, tension, the threat it
    sees (strength, distance, hostility) and trade;
  - a memory of who attacked it, came to its aid, stood aside, left its
    bloc, sanctioned or paid it — the player's deeds included;
  - plans that take several turns — a war, entering a war, founding or
    joining a bloc, leaving one, seeking peace — growing from an incident
    through tension and a secret decision to preparation and action. A plan
    can fade (a compromise) or fail (allies refuse, protests at home, the
    other side is too strong, a new government). The dice are seeded, so a
    reload rolls nothing again.
- **Relations and alliances that answer each other.** A country attacked
  calls its allies and protectors to the war; one that enters calls its
  own, and every country facing a new enemy calls its friends. An ally that
  stands aside is remembered.
- **Politics that steer policy.** A lost election swings a government's
  appetite for force, a coup hardens it; a new government judges the plans
  it inherited, may seek peace or leave a bloc. Crises, war-weariness and a
  weak government turn a country inward.
- **The game master follows the plans.** It is told the stage each plan
  reaches; a war, a war entry or a military alliance or pact among other
  governments happens only when a plan reaches action, and one the answer
  leaves out the engine carries out itself. The player's own wars and
  alliances, secessions, and governments that agreed with the player that
  turn are free. Diplomats speak with their government's secret course in
  mind; the military, foreign and intelligence ministers see others' moves
  in the open.
- **Two modes, chosen when a game is created.** Free: from the start date
  the world goes its own way. Historical: the date's later history is
  planned for its date (Barbarossa, Pearl Harbor, Kargil…) and stays a
  strong tendency until the player's actions change the world. Both seed
  the crises under way on the start date and each government's claims
  ([src/engine/scenarios/intentions.ts](src/engine/scenarios/intentions.ts)).
- **The world's news follows plans**: an item opens on the story of its
  plan — the incident, the tension, the preparation, the war. Entering a
  war and joining a bloc are news too.
- **The country panel shows a foreign course**: appetite, aims, plans in
  the open with their stage, relations and what it remembers; on your own
  country, the plans aimed at you and how the powers see you.
- **An offline demo in every copy of the game.** Without a ChatGPT account
  the game no longer stops at the first turn: "End turn" and the game master
  chip in the header ask who plays the world — sign in with ChatGPT, or play
  the demo — and Settings → Game master has the same switch, remembered on
  this computer. In the demo a simple offline game master answers every
  turn, minister, letter, law, candidate and meeting
  ([src/server/mock.ts](src/server/mock.ts)); the chip reads "Demo" and a
  thin banner says so. Nothing reaches ChatGPT: each request carries the
  choice, every route reads it right after its local-only check
  ([src/server/demo.ts](src/server/demo.ts)), and no token is read. Signing
  in with ChatGPT turns the demo off. The Microsoft Store's testers asked
  for this (policy 10.3.1): they could not test without an account.
- **The people's provision.** How well people are supplied with food,
  energy and fuel, everyday goods, housing and medicine, each as a share of
  what they need and with what holds it up or pulls it down
  ([src/engine/provision.ts](src/engine/provision.ts)). The engine reads it
  off what the game already keeps:
  - food from the harvest of the land the country holds, and imports while
    they come in and can be paid for (and the player's grain contracts);
  - energy from its own coal, gas and oil, imports, and the stores while
    they last;
  - goods from what the army leaves, prices, imports, metals and the
    economy's growth;
  - housing and medicine from the war and the occupation and from what
    the budget spends on the people.
  At peace on any start date nobody is short; a war at home, a blockade, a
  war economy or austerity shows. Below 85% it is a warning and below 70% a
  crisis that keeps the player's people restless. Governments abroad lose
  support for it, and the game master is told it in a line.
- **The economy panel has five tabs:** the budget now opens with the debt,
  the interest it costs, the reserves, prices and jobs, and how they are
  linked; then trade, deals, the strategic resources and the people's
  provision.
- **Weapons, counted.** Every country has rifles, artillery, tanks, combat
  aircraft, warships, air defence and drones, each with a technology level
  from 1 (the Great War) to 6 (today)
  ([src/engine/arsenal.ts](src/engine/arsenal.ts)):
  - each kind only from the year it existed: no tanks before 1916, no
    drones before 1982;
  - the main powers of each start date begin with the counts of the day
    (Germany's 3,200 tanks in 1939, the 242 T-34s of North Korea in 1950,
    Russia's 3,300 and Ukraine's 900 tanks in 2022), the rest by their army
    and what it spends on each soldier;
  - the army budget buys new ones every month, a third of it in peace and
    half at war, at the prices of the day, slowed by a shortage of iron,
    coal, oil or bauxite; old ones retire, 3% a year;
  - a war wears them down by the fighting on the country's fronts and the
    balance of strength; the game master may report what a battle really
    cost and what was captured, within a turn of the hardest fighting;
  - arms bought by contract and arms given in kind arrive as weapons, the
    latter out of the giver's stores;
  - the game master sees each side's arms and the strength of each side in
    every war, and battles should reflect them.
- **Research, and a science minister.** A short list of projects: the next
  level of each kind of weapon before history brings it, rockets, the bomb,
  satellites, and civil ones (antibiotics, computers, the green revolution,
  automation, the internet, biotechnology, AI) that lift growth while the
  world catches up. The further ahead of history, the longer and dearer.
  Military research is paid from the army budget, civil from industry's;
  the science minister's competence sets the pace and the dice bring
  setbacks ([src/engine/research.ts](src/engine/research.ts)). The
  minister sits in the cabinet with interests of their own, answers
  questions, takes directives and reports after the turn; a directive can
  start or stop a project or tell industry what to build first.
- **Army and Science panels** in the game: the arsenal with its levels,
  what was built, received and lost last turn, two kinds to build first,
  the strength in each war; the projects under way and on offer, their
  funding, cost and time left. Older saves get weapons and an empty
  research list by migration step 12; the science post stays vacant until
  someone is appointed.
- **Deputies, and plots against their chiefs.** A ministry has one to three
  deputies besides its minister — a "People" tab in the minister's window
  ([src/engine/deputies.ts](src/engine/deputies.ts)):
  - the game master names them the first time the player asks after a
    ministry's people (one short request, never in the turn); the game's
    dice deal what the model is not trusted with — their ambition, their
    causes and how they stand with their own chief;
  - a deputy can be spoken to in private: they talk more frankly than their
    minister about how the ministry really works, and the minister never
    hears of it;
  - the government can sound a deputy out against their chief — to push
    the minister out, take the post, gather evidence or undermine a
    directive. The dice answer for the deputy, weighted by their ambition,
    their grudge or loyalty to their chief and to the leader: they join,
    name a price (the post, money, the leader's protection), decline, or
    tell their chief, who then knows the government tried;
  - a plot grows every turn and may leak, both by the dice before the turn
    is written; the game master is told how it fell and the engine applies
    it: the chief dismissed (and the deputy promoted if they were promised
    the post), the chief brought into line by evidence, the directive
    undone — or, exposed, an angrier, less loyal minister and a deputy
    thrown out or made an enemy;
  - a minister knows only what has leaked; the turn's game master sees the
    deputies and can name one to a post that falls empty;
  - older saves get empty lists by migration step 14.
- **The desktop app opens full screen.** F11 or Settings → Window switches
  to a window and back, and the next start remembers it. The header has a
  Quit button in the app, since a full-screen window has none.
- **Fog of war.** Other countries are shown as the player's government
  knows them ([src/engine/fog.ts](src/engine/fog.ts)):
  - how much it knows of a country is a score: free elections publish more
    than one-party states and juntas; an alliance, a pact or a small
    organisation shared with it, a shared border, letters from its
    government, an intelligence task or operation aimed at it and an able
    head of intelligence raise it; a war and sanctions lower it. The
    country card says how well it is known and why;
  - its GDP, growth, debt and soldiers are estimates: "≈" for a country
    known well, a range the truth lies in for the rest, wider the less is
    known, armies wider still. They hold still all turn and move with the
    next turn's reports;
  - what governments hide is a rumour or unknown: support and stability
    below a score of 35; the risk of a coup is a rumour from 35 and known
    with its figure from 60;
  - the game master and the ministers still see the truth, with a short
    note of what the player's government knows and how big its
    intelligence puts the enemy's armies, so the narrative does not let
    out what the government cannot know;
  - on for a new game (a box on the pick screen turns it off); a game begun
    before it keeps the true figures (migration step 8). The eye in the
    game's header turns it on and off.
- **Ministers have interests of their own.** Each cabinet minister pushes
  two causes of their portfolio (a balanced budget, a professional army,
  keeping out of other people's wars…), has an ambition from 1 to 5 and
  owes the post to a party in government. The game's dice deal them when
  someone takes a post, the same in a copy of the game; older saves get
  them by migration step 9 ([src/engine/interests.ts](src/engine/interests.ts)).
  They show in the minister's window and colour every answer and report:
  where the government tramples their causes they warn, object or — if
  their loyalty is 3 or less — threaten to resign. Their mood after the
  last report goes to the next turn's game master, who decides whether
  they follow through.
- **Reading aloud.** A speaker beside the turn's story, each ministry's
  report, ministers' and governments' answers, the speakers at a summit and
  each turn of the world's news reads them with the system's voices
  (`speechSynthesis`); pressed again, it stops. Settings → Voice: on or off,
  the voice, the speed, and reading each new turn as it arrives (off by
  default). Markdown, links and emoji are not read out; long text goes in
  sentence-sized pieces, since Chrome's online voices stop after about
  fifteen seconds. Where Windows has no Ukrainian voice, a Russian one reads
  Ukrainian, and the game says so once.
- **Voice input.** A microphone in the corner of the orders box, the
  questions to ministers and the state, their directives, letters, a
  summit's speech and the adviser beside it, bloc terms and agendas, and an
  appointment's wishes. On the site in Chrome, Edge and Safari it uses the
  browser's own speech service. The desktop app cannot: its Chromium has
  the API but no service behind it. There, and in browsers without it,
  Whisper (base, multilingual) recognises speech on the computer itself,
  after a one-time download of about 100 MB the player agrees to first
  (`public/voice/whisper-worker.js`). Its code comes from fixed versions on
  jsDelivr and is refused unless its SHA-384 matches; the model comes from
  a fixed revision. A browser whose service fails moves to Whisper too.
  Settings can turn the microphone off or delete the model. Sign in with
  ChatGPT cannot be used for this: OpenAI's preview limits leave the
  transcription API out.
- **The desktop app grants the game's page only what it uses:** the
  microphone (sound, never the camera), the clipboard and full screen;
  other pages and other permissions are refused.

### Changed
- Save migration step 10 gives older saves the courses, the historical mode
  (what the game master was told before) and the date's plans still to come.
- Turn prompts gain a dozen lines at most for the plans that matter.
- **The demo site can be found.** It no longer asks search engines to stay
  away, and it carries Google Search Console's verification tag; a copy of
  the game on someone's own computer still does.
- **The offline game master speaks plainly**, in the interface language:
  no "[mock]" marks or developer wording, a quiet period with a verdict for
  every order, a cabinet headed by the country's own leader, and parties and
  ministers with ordinary names. A rally about prices no longer grows into
  an uprising turn after turn. The site's demo gets the same texts.
- **The Store's keywords** are seven and name no other product (policy
  10.1.3): strategy, alternative history, grand strategy, geopolitics,
  sandbox, AI, history.
- **The screenshots show today's game, and can be taken again.** The ten
  pictures of the 1950 game on the demo's front page and in the README, and
  the Store's eight, are retaken from the game as it is now: no "Details"
  toggle, ministers with interests and a report after the turn, China under
  fog of war (its figures as Washington estimates them, a coup risk with no
  reliable information). The demo's front page shows the turn's chronicle
  beside the title, where a visitor sees it first. `scripts/screens.mjs`
  takes them all against a production build with the offline game master;
  the save it opens, `scripts/screens/1950-usa.json`, is played through the
  engine by `scripts/screens/make-save.ts` — the government and politics as
  the setup call starts them, every turn and minister's report through its
  schema and sanitizer — so it stays a save the game itself could have made.
  The three older pictures nothing used are gone.
- **Ministers report after the turn, each in their own window.** The turn's
  game master no longer writes the ministries' reports. It says in a few
  English words what each ministry has to report on and what became of its
  directives (`ministries`); the engine closes what is done or failed and
  keeps a brief per ministry in the chronicle. Once the turn is applied,
  every minister with directives, a question from the government during the
  turn, or news in their field writes their report in a request of their
  own, one after another in the background, from the settled turn, their
  portfolio and their interests. Each lands in the minister's window in the
  cabinet and in the turn's report as it comes; one that fails, or was
  still being written when the game closed, can be asked for again. The
  main answer gets shorter, so the turn comes back sooner; the report
  requests carry a short digest of the country and the period instead of
  the whole world, and every request of a turn begins with the same text,
  so the service can reuse it
  ([src/engine/reports.ts](src/engine/reports.ts),
  [src/app/api/game/report/route.ts](src/app/api/game/report/route.ts)).
  A report changes only what its sanitizer lets through: its text, the
  orders the minister suggests (one click to add) and the minister's mood.
- **No notes for developers on the player's screens.** Settings no longer
  says the sign-in needs `npm run dev` or why Claude is not offered, and the
  site's "Play for real" shows the download and the code, not the commands
  to build it.

### Fixed
- **A province's change in people counts from the start of the game.** On
  1950 and 1964, drawn on the 1994 map, the card compared today's people
  with the map's 1994 figure, so Liaoning showed "−52% since the start"
  on the first turn; it now compares with the people it began with.
- **The economy keeps its books over a long game.** Fifty quiet turns
  exposed what drifted with no cause; the engine now moves each figure by
  what causes it ([src/engine/economy.ts](src/engine/economy.ts)):
  - reserves: the trade in strategic resources still moves them, and the
    rest of the economy pulls them back towards the era's normal holdings,
    so Japan or Germany no longer ran dry in peace (and then paid crisis
    rates on their debt) while Saudi Arabia piled up reserves worth half its
    GDP;
  - inflation drifts back to a calm level unless a deficit, cut imports or a
    shortage hold it up: Indonesia's 110% of 1964 or Turkey's 70% of 2022 no
    longer last forever, and the printing of a deficit still keeps prices
    rising;
  - unemployment follows growth against the trend, and soldiers called up
    leave the workforce;
  - a call-up costs money: half of the army's budget follows the number of
    soldiers unless the game master sets the budget itself;
  - a blockade the game master reported fades once the country is at peace,
    never below the sanctions in force; before, a cut stayed for good;
  - sanctions also take away the exports the sanctioning countries bought
    (half of them sold elsewhere at a discount), and both lost exports and
    imports gone without slow growth;
  - governments abroad keep their books like most did: a deficit that does
    not raise their debt against GDP runs on, the rest is closed over a few
    years; a war is paid for first. The player's budget stays the player's;
  - money is kept to six significant figures: a small country's monthly
    growth used to be lost to rounding, so its GDP and budget froze;
  - a buyer short of reserves borrows what a trade deal costs instead of
    paying nothing.
  A campaign test plays three dates fifty turns each, a call-up, a blockade
  and sanctions, and checks the books stay within sane bounds
  ([tests/campaign-economy.test.ts](tests/campaign-economy.test.ts)).
- **Turkey has its borders in 1939 and 1914.** The 1938 map's source drew
  Turkey within the Sèvres lines of 1920: in 1939 its east was Soviet, the
  south-east from Hatay to Malatya French, and Smyrna Greek. Turkey now holds
  all its present land, Hatay included (it joined in June 1939), and Iran its
  part of Azerbaijan. In 1914 Constantinople and Eastern Thrace were
  Bulgarian; they are Ottoman again, as after the Second Balkan War.
- **The resources list scrolls.** A country with many resources ran the
  list off the screen; it now scrolls inside its drop-down. The "Details"
  toggle beside it is gone: the full accounts are on the player's own
  country card.
- **Resources on the three newer dates follow real output.** 1950, 1964 and
  1999 had only points drawn between the older dates, so in 1999 Qatar
  produced 135 bcm of gas instead of 20, Norway 243 instead of 48 and
  Bolivia 63 instead of 3, and Indonesia's tin in 1964 was five times too
  much. The curves now have checkpoints on these dates from the output of
  the year before, for the main producers of every resource; the older
  dates keep their figures. Where the leader went above 10 points (South
  Africa's gold in 1964, uranium in Katanga in 1950 and Saskatchewan in
  1999), the whole resource is scaled on that date, so the shares stay and
  10 is still the leading region.
- **Armies need a war and a way there.** An occupation or a contest the game
  master writes now needs a war between the side taking the land and its
  holder (one started or joined in the same answer counts); otherwise the
  engine drops it, for one province or a whole country. One province must
  also be within reach of that side, its co-belligerents or its allies: land
  they hold or fight in next to it, a strait, or a landing on a coast within
  2,000 km of a coast they hold — Normandy and Inchon stay possible, Hawaii
  from Tokyo does not; a movement with no land may still rise inside a
  province. Occupying a whole country with no foothold in it lands only
  where such a landing could. Annexing by treaty still goes anywhere
  ([src/engine/outcome.ts](src/engine/outcome.ts),
  [src/engine/provinces.ts](src/engine/provinces.ts)).
- **Land lost is counted in people.** Coup risk, support and stability
  abroad weigh each lost province by the people in it, so losing the
  capital shakes a government more than losing an empty province
  ([src/engine/abroad.ts](src/engine/abroad.ts)).
- **Election dates that decide the government.** Where the table had a
  vote that could not change the government, or a date that was not due,
  it now has the one that could:
  - France 1939: 1942, as the decrees of July 1939 extended the Chamber;
  - Chile 1939: the presidential election of 1944, every six years;
  - Colombia 1991 and Georgia 1999: the presidential elections of 1994 and
    2000;
  - Portugal 1914 votes every three years;
  - Iran 1999: the presidential election of 2001; Azerbaijan 1999: the
    presidential election of 2003; Moldova 2022: the parliamentary
    election of 2025, not the presidential one;
  - Turkey 2014: the general election of June 2015, not the presidential
    vote of 2014; Fiji 2014 holds its election of September 2014 and no
    longer stays a junta for good; Portugal 2022: autumn 2026, when the
    legislature elected in the snap vote of 2022 was due to end;
  - terms of the day: Chile's president six years from 1994, Turkey's
    parliament five in 1999, Latvia's Saeima three, Austria's parliament
    five from 2014;
  - real dates for Peru, Japan and Finland in 1939, and for Chile and
    Costa Rica in 1914.
- **Taiwan under the Kuomintang** is a one-party state in 1950 and 1964:
  the party holds the army, so a coup is all but ruled out.
- **A year between coups, whatever the turn.** The pause after an attempt
  is measured by the calendar, so leap years no longer shorten it, and
  monthly, quarterly and yearly turns give the same number of coups.
- **No coup risk where no coup can happen**: the country panel and the
  game master's list of shaky governments leave out countries with no
  land, movements without territory and governments abroad.
- **New leaders are asked for until they are named.** A government that
  fell keeps being listed for the game master until it names a leader,
  however the turn fell.
- **Countries born in play** get the kind of government the game master
  gives them; when it gives none, the description is read in Russian and
  Ukrainian too, not only in English.
- **A copy of a game keeps its dice.** A copy made to try another course
  no longer rerolls the world's elections and coups.

## [1.0.2-beta] — 2026-10-20

The world moves on its own. Since 1.0.1-beta:

- every country you do not play keeps its politics: support, stability,
  the next election and the risk of a coup;
- elections fall on their real dates and coups come with their risk, by
  the engine's seeded dice, whether you act or not;
- the chronicle has a second view, the world's news, and each item opens
  on its story.

### Added
- **Politics in every country, in brief.** The engine now keeps the politics
  of every country you do not play, with no model call
  ([src/engine/abroad.ts](src/engine/abroad.ts)):
  - how it is governed: free elections, managed elections, one-party rule,
    no contested vote, or military rule, for every country on each date
    ([src/engine/scenarios/regimes.ts](src/engine/scenarios/regimes.ts));
  - the government's support, which follows growth, prices, jobs,
    blockade, land lost, a war (a rally at first, weariness after) and the
    years in office;
  - stability, which follows support and the country's crises;
  - the next election that can change the government: the real date where
    it is known (about 350 of them across the eight dates), else a day in
    its term;
  - the risk of a coup, from the kind of government, stability, a slump,
    runaway inflation and lost land. A settled democracy, a one-party state
    or a country with almost no army is all but safe; a junta is not.
- **The world moves on its own.** Elections fall on their dates and coups
  come with their risk, decided by the engine's dice before the turn is
  written. The game master is told what happened and names the new leaders.
  The turn report lists each election and coup.
  - Left alone, the dates run close to history: about five coups a year in
    the 1960s and the 1990s, two or three in the 2010s and 2020s, and governments
    losing 40–50% of free elections.
  - The country panel shows support, stability, the next election and the
    risk of a coup, and how the government came to power.
- **World news.** The chronicle has a second view, "The world": what
  happened elsewhere, turn by turn, from the game master's events and the
  engine's changes (elections, coups, new leaders, wars, truces and peace,
  blocs, sanctions, land that changed hands)
  ([src/engine/news.ts](src/engine/news.ts)).
  - Filter by wars, politics, diplomacy or the economy.
  - An item opens on its story: everything before and after about the same
    country, war or bloc, with its date. From there, open the country.
  - Governments that keep power at elections fold into one line a turn.
  - Read from the chronicle, so games saved before it have their news too.
- **Seeded dice** ([src/engine/dice.ts](src/engine/dice.ts)). A roll is
  fixed by the game, the turn and what it is for, so playing a turn again or
  reloading the save before it never rerolls: a lost election stays lost.
  The server and the browser cast the same dice.

### Changed
- Saves go through migration step 7: every country but the player's gets
  its politics, with elections already past moved to their next date.

## [1.0.1-beta] — 2026-10-19

The Windows app and three more dates. Since 1.0.0-beta:

- the game installs on Windows, signs in with ChatGPT and Google there, and
  updates itself;
- Korea 1950, the Gulf of Tonkin 1964 and NATO against Yugoslavia 1999 join
  the five dates;
- a turn as a picture and a whole game as a timelapse;
- characters stay in the game and always lay out your own course;
- choosing a country side by side, with leaders in your language;
- a privacy policy and a way to report the game master's text.

### Added
- **The Windows app.** Gulf of Trump installs like any game, with no Node.js
  and no terminal ([desktop/README.md](desktop/README.md)):
  - It runs the game's own server on this computer and shows it in its own
    window.
  - Signing in with ChatGPT opens the system browser and comes back to the
    app, as OpenAI's guide for open-source apps describes. The tokens stay on
    this computer.
  - It updates itself from the public repository's releases. A release tag
    builds the installer on GitHub.
  - The installer asks what a player expects: the language (English,
    Russian or Ukrainian), the licence, whether to install for this user or
    for everyone, the folder, and whether to put shortcuts on the desktop
    and in the Start menu. At the end it offers to start the game. Its pages
    carry the emblem in the brand's black and orange.
  - Uninstalling asks whether to delete the saved games and the ChatGPT
    sign-in as well. They stay by default, so a reinstall brings them back.
    An update asks nothing and keeps the shortcuts as they are.
  - The installer from GitHub is not signed yet, so SmartScreen warns about
    it.
  - The site's "Play for real" section offers it first.
  - Google sign-in and cloud saves work in it too. Google's page opens in
    the system browser (Google refuses embedded browsers). The browser comes
    back to the game's own server, which passes the one-time code to the
    app's window, and the window finishes the sign-in. The code is accepted
    only for a sign-in the window started, and it is handed out once.
- **A package for the Microsoft Store** (`npm run desktop -- --store`,
  [docs/store.md](docs/store.md)). The Store signs and updates it, so Windows
  shows no warning and the publisher is the developer's own account:
  - It is the same app, except that it never checks GitHub for updates: the
    Store alone updates games.
  - Its tiles and logos are drawn from the emblem at build time. Its identity
    comes from Partner Center in `desktop/store.json`, and the build refuses
    to run without it.
- **A privacy policy** at `/privacy`, in three languages, linked from the
  front page and Settings. It covers what the game sends where: to OpenAI
  for turns, to Supabase for cloud saves, to GitHub for updates.
- **Reporting the game master's text.** A flag button in the game's header,
  in Settings and on the privacy page opens a public "AI text report" form.
  The Store asks this of apps with live generative AI.
- **The brand: black, white and orange.**
  - The accent is a deep orange from the new emblem (a spruce, an eagle and
    mountains at sunset), brighter in the dark theme.
  - The emblem is the favicon and the app icon, and sits beside the name on
    the front page. The version badge is orange.
- **Three new dates, eight in all.**
  - **25 June 1950, the Korean War.** The 38th parallel runs through three
    provinces, so the front starts inside them. Around it: the Soviet
    boycott of the Security Council, Mao's army facing Taiwan, the two
    Germanies, France and the Viet Minh in Indochina, and an Africa that is
    almost all colonies.
  - **2 August 1964, the Gulf of Tonkin.** Vietnam is divided at the 17th
    parallel; the Viet Cong hold shares of the South's provinces and the
    Pathet Lao the north-east of Laos. Also: Indonesia's confrontation with
    Malaysia, Khrushchev's last months, Southern Rhodesia, Portugal's
    colonial wars, and protests against the junta in Saigon.
  - **24 March 1999, NATO bombs Yugoslavia.** The KLA in Kosovo, Montenegro
    drifting away, an alliance of nineteen, and Primakov's U-turn over the
    Atlantic. Also: the Taliban against the Northern Alliance, the Second
    Congo War, Eritrea against Ethiopia, Chechnya and Abkhazia outside
    Moscow's and Tbilisi's control.
  - Each date has its own leaders, treaties and organisations with their
    terms, economy, city names (Stalingrad, Saigon, Léopoldville, Titograd)
    and capitals, flags of the day, and first-turn ideas in the tour.
  - **People on the start date.** The new dates use the 1994 map, so a
    scenario can now give the population of its own year by country (UN
    estimates); the provinces share it out, and economies start from it.
- **A turn as a picture.** "Picture" in the chronicle and in the turn report
  draws the map as the turn left it, centred on what changed, with the
  turn's moves, its headline, its dates and the country played.
  - 1600×900 PNG: save it, copy it, or hand it to the system's share sheet
    where the browser has one.
  - Drawn in the browser in the light theme's colours, so a picture looks
    the same whoever made it; nothing is uploaded.
- **The game as a timelapse.** "Timelapse" in the chronicle plays the whole
  game on one map: the start, then every turn with its moves and headline.
  - Scrub to any turn, play at three speeds.
  - Save it as a video the browser records itself (MP4 or WebM), in real
    time, so the tab has to stay in front.
- **Every turn keeps the borders it changed** (`borders` in a chronicle
  entry: how those provinces stood before it), so the map of any past turn
  can be drawn again exactly. Turns played before this keep only their list
  of changes, from which the timelapse draws them close but not exact; it
  says so.
- **An interface smoke test** ([scripts/smoke.mjs](scripts/smoke.mjs)),
  run in CI on the production build with the offline game master: a game
  started, a turn played, every panel and dialog opened, the game at phone
  size; any error on the page fails it. It plays a turn on every date.
- **How it plays, on the demo's front page.** Ten mechanics, each with an
  English screenshot of one 1950 game as the United States (in
  `public/screens/1950`): orders, the turn's chronicle, ministers, politics,
  the economy, wars and blocs, acts of state, the six map modes, a turn as
  a picture and the timelapse. The texts are in all three languages; the
  README shows the same screenshots.

### Changed
- **Choosing a country.** The list is on the left, the chosen country on
  the right, and the button to start sits at the foot of the briefing, under
  the map:
  - On a wide screen the page stays put and each column scrolls on its own.
    On narrower screens the country moves under the map. On phones the list
    comes before it.
  - The country's card keeps what matters for the choice: the leader, the
    economy and budget, provinces, people, wars, alliances and pacts. Trade,
    resources and organisations wait for the game.
- **Leaders in your language.** Every leader of every date reads in Russian
  and Ukrainian too ("Фюрер Адольф Гитлер", "Прем'єр Кім Ір Сен"). The game
  master still gets them in English. A test makes sure a new date names its
  leaders in all three languages.
- **Alliances and pacts apart.** A country's card lists its military
  alliances, its pacts and, in the game, its organisations separately.
- **Settings without cloud saves** no longer show the developer's note about
  Supabase: the account section is simply absent.
- **Characters stay in the game.**
  - The game master, ministers, the chief of staff and foreign governments
    play harsh orders as history did: arrests, executions, purges,
    deportations, wars. None of them refuses on the model's own account or
    lectures. A character may still object, drag their feet, resign or
    betray inside the world, as their loyalty allows. Violence is written
    like a report, without graphic detail.
  - A minister carries out an order in their field and says how.
- **Your own course is always on the table.** When a minister advises against
  what you want, one of the suggested orders is still the best way to do it.
  The chief of staff drafts an act you insist on all the same.
- **Long answers open at their first line.** In every conversation, a reply
  taller than the window starts at the top instead of the bottom.
- **The site is always a demo on Vercel.** A build there turns demo mode on by
  itself, so a forgotten variable can no longer leave every turn refused.
- **Fronts and violent protests keep their red** (a `war` colour of their
  own), apart from the new orange accent.
- **OpenAI's terms in the docs.** Sign in with ChatGPT keeps tokens and
  requests on the player's own machine, so a hosted copy cannot play on
  players' plans. The docs, the front page and the roadmap say so.
- **The roadmap is rebuilt:**
  1. turns that are cheaper and proven by campaign tests;
  2. a living world, where countries have intentions, relations, crises in
     stages and politics of their own;
  3. a desktop app.

- **Saves upgrade through numbered migrations**
  ([src/engine/migrations.ts](src/engine/migrations.ts)). A save records
  the last one it has been through (`migration`); the rest run once, in
  order, when the game opens, and those that need the map wait for it. The
  upgrades that used to run on every load are the first six steps: politics,
  bloc kinds, false defeats, fronts past half, provinces, the economy. What
  the game ships as data (the palette, world bodies, treaties) is still
  picked up on every load. A new game starts at the latest step.
- **Supabase loads only when cloud saves are configured.** Without its two
  variables (the demo, most local copies) the pages no longer carry its
  code: 235 KB less script on the front page (1,360 KB
  instead of 1,595, uncompressed). With them, it loads on the pages that
  sign in or sync saves.

### Fixed
- **Cloud saves of the 2014 scenario** were refused by the database, whose
  first schema knew only 1914, 1939, 1991 and 2022. A new migration lets in
  2014 and the three new dates, and a test keeps the database's list in step
  with the game's scenarios.

## [1.0.0-beta] — 2026-10-19 (the first public beta)

The first version published in the open, with a demo site for testers. Since
0.2.0 the game has gained:

- acts of state drafted in conversation;
- special operations planned with ministers;
- the 2014 Maidan as a fifth date;
- laws and symbols of the state;
- money that changes hands;
- the loyalty of the army, police, security services and elites;
- crises that bite;
- the treaties and organisations of every date;
- resources in real amounts, near each country's real figures.

For new players there is a first-run tour, and saves live in IndexedDB.

### Added
- **A first-run tour.** Seven short steps on the first game: the map, the
  orders, the turn, the cabinet, the state and diplomacy. It ends with three
  ideas for a first turn on the chosen date, each one click into the orders.
  Skip it at any step; Settings can show it again.
- **The public demo.** Built with `NEXT_PUBLIC_GOT_DEMO=1` for the site
  testers open ([docs/deploy.md](docs/deploy.md)):
  - every request is answered by the offline game master, so it costs nobody
    a plan;
  - ChatGPT sign-in is off;
  - a strip under the header says it is a demo;
  - the front page shows screenshots and how to play for real on your own
    computer.
- **Bug and idea forms** on GitHub, in English and Russian, asking for the
  date, the country, the turn and the save file.
- **The roadmap** ([ROADMAP.md](ROADMAP.md)): what comes next, in order,
  without dates.
- **The laws of the state.**
  - **The list.** Ten laws every country has an answer to: conscription,
    emergency rule, the press, assembly, elections, the economy, the state
    language, alignment, the death penalty and leaving the country.
  - **Who sets them.** The game master gives them for the date and changes
    them when a vote or a decree does, and must respect them in play.
  - **The call-up law** decides the reserve: a volunteer army draws on half
    the usual pool, universal service on half again more, martial law on
    more still.
- **The State tab** on the left rail, for the laws and symbols of the
  country, changed in conversation rather than picked from a list.
  - **Talk.** Tell the chief of staff what to rename, recolour or enact, and
    why. They answer in character and draft each act:
    - a new name for the country or a city, translated into Russian,
      Ukrainian and English;
    - a new colour on the world's maps, declared at the UN;
    - a law or a decree: its text, which laws in force it changes and the
      vote it needs (a majority, two thirds for the constitution, or the
      leader's signature where the regime allows decrees).
  - **The reaction.** Every draft says how the country will take it, from
    support to outrage, judged on the reasons given: an act with a public
    case passes quietly, one made on a whim stirs anger. The reaction moves
    unrest when the act takes effect.
  - **One click** proclaims a draft or puts it before parliament. A
    proclamation takes effect when the turn ends; a bill waits for the game
    master's verdict, passed or failed with the reason, and lapses after
    three turns without a vote. A passed act changes the laws it names.
  - **Laws** lists the ten laws with what each means, the scale of its
    options and what is before parliament.
  - **Acts** lists what waits for the end of the turn (withdrawable), what
    was passed or failed, and what was proclaimed before.
  - A proclamation is told to the game master so the people, the neighbours
    and the UN react, and then shows on the map, in the header and in the
    chronicle. A colour the player chose survives reloading the save.
- **Treaties and organisations of each date,** with what each one binds its
  members to, readable in Foreign policy and known to the game master.
  - **2022 and 2014:** the OSCE, the Council of Europe, the CIS, the SCO,
    BRICS, the G7 (the G8 in 2014), the G20, OPEC, the Budapest Memorandum,
    New START, the Montreux Convention, the US alliances with Japan and
    South Korea, ANZUS, China's treaty with North Korea, GUAM, the Arab
    League, the Gulf Cooperation Council, the African Union, ASEAN,
    Mercosur and North American free trade.
    - In 2014 also the Kharkiv Pact (the Black Sea Fleet in Crimea to
      2042), the Ukraine–Russia Friendship Treaty, the Moscow deal of
      December 2013 and the INF Treaty.
    - In 2022 also the Eurasian Economic Union, AUKUS, the Quad, the
      Sino-Russian treaty, the Shusha Declaration and the Lublin Triangle.
  - **1991:** the CSCE, the Western European Union, the Council of Europe,
    the Visegrád Group, the Two Plus Four Treaty, CFE, INF, START I, the
    Indo-Soviet treaty, EFTA, the OAU and others.
  - **1939:** the Anti-Comintern Pact, the Franco-Polish and Polish–Romanian
    alliances, the Franco-Soviet treaty, the Balkan and Baltic Ententes,
    the Saadabad Pact, Britain's treaties with Egypt and Iraq, Montreux,
    the German–Soviet credit agreement and more.
  - **1914:** the Franco-Russian Alliance, the Entente Cordiale, the
    Anglo-Russian Convention, the Treaty of London of 1839, the Dual
    Alliance, Romania's secret alliance, the Treaty of Bucharest and more.
  - **The blocs that were already there** have their terms too: NATO's
    Article 5, the Molotov–Ribbentrop protocol, the Pact of Steel.
  - A save not yet played gets the new treaties; any save gets the terms.
  - **Foreign policy** shows your country's blocs first, the whole world's
    on request, filtered by kind.
- **A fifth date: 16 January 2014, Euromaidan.**
  - **The start.** The eighth week of the Maidan, on the day parliament
    passes the "dictatorship laws".
    - The protest is already on the map: 200,000 at weekends, in Kyiv and
      the west, organised and with 45% support.
    - Yanukovych's police are loyal, the army wavers, the security services
      are penetrated and the oligarchs wait.
    - Russia's $15bn loan, the EU and US envoys, Crimea still Ukrainian,
      NATO and the EU of 2014, and the Eurasian Customs Union.
  - **Who to play.** Play Yanukovych, the West, Russia or the neighbours.
  - **On the map**, cities have their 2014 names (Dnipropetrovsk,
    Kirovohrad).
- **Money that changes hands arrives.** When the game master writes that a
  government, a bloc or the IMF pays — a grant, a loan, aid, reparations, a
  bribe, arms in kind — it goes in a new `funds` field.
  - The engine credits the receiver's reserves (and its debt, for a loan)
    and charges the giver, who borrows what its reserves cannot cover.
  - The amounts are checked against both economies, and the turn report
    names every transfer.
- **The pillars of power.**
  - **Loyalty.** The army, the police, the security services and the elites
    each have a loyalty from 0 to 100 that moves at most 15 points a turn.
  - **Below 40** orders to use force may be refused; **below 25** they
    defect.
  - **A government falls** only when it is weak: high unrest, an uprising,
    ready plotters, or forces that defect during riots. With the army and
    police loyal, only a coup from inside can bring it down.
  - **On screen.** Wavering pillars are crises in the top bar, and the
    Threats tab shows them as bars with their change.
- **Protests worth the name.**
  - **What they have:** public support, an organisation, a foreign sponsor
    and their dead.
  - **How they move:** they climb at most one stage a turn, and a crowd
    cannot grow more than fourfold in one.
  - **Anywhere.** They can rise against any government, not only yours.
  - **At home, eleven measures,** each with what it gives and what it
    risks: concede, talk, disperse, the army, arrests, a counter-rally,
    a curfew, smears on television, early elections, posts for the
    leaders, an amnesty. The risk of force follows the loyalty of whoever
    has to use it.
  - **Abroad:** condemn the crackdown or help the government crush them in
    the open. Covert help — money, organisers, the media — and stirring up
    protests in any country are planned with the head of intelligence:
    one button opens the cabinet with the question ready.
  - **New measures** in the catalogue: a pay rise for the army and police,
    and a deal with the elites.
- **Crises that matter.**
  - **The alarms.** The engine flags dangerous numbers as a warning or
    critical:
    - debt, deficit, inflation, unemployment, a shrinking economy, low
      reserves while something drains them;
    - shortages, an exhausted call-up pool, sanctions, occupation;
    - unrest, riots or an uprising, a strong plot, a government without a
      majority.
  - **The engine makes them bite:**
    - debt carries interest that rises past 90% of GDP (a trusted borrower
      with big reserves and steady prices pays far less);
    - what the reserves cannot cover is borrowed;
    - a shortage, hyperinflation or a debt crisis caps growth;
    - printing a deficit keeps prices rising;
    - unrest cannot fall below what hardship explains.
  - **The game master** sees the player's crises and the critical ones of
    other countries. The rules require consequences for each, in
    proportion. An order that ignores a critical crisis partly fails, and
    one that addresses it helps at a price. Ministers raise the crises in
    their field unasked.
  - **In the top bar,** a chip shows how many crises there are, red when one
    is critical. Its list says what each one leads to.

### Changed
- **Saves live in IndexedDB.** The browser keeps hundreds of games instead of
  about ten. Games saved in localStorage move over by themselves on the
  first load; a browser that refuses IndexedDB keeps using localStorage.
- **Special operations are planned in conversation.** Ask the head of
  intelligence, the general staff or the interior minister for a coup or
  protests abroad, sabotage, a raid or an arrest. The minister drafts the
  operation (target, goal, means, timing, secrecy) with its risks, and one
  click approves it as a standing directive. This replaces the form.
- **Resources in real amounts.** The resources shelf and the economy panel
  count each resource in tonnes or cubic metres a year:
  - what the country digs and uses;
  - what it sells or buys abroad, and for how much;
  - its store against the size of its stores, and how long it lasts when
    imports are cut.

  The game's points are scaled so the world's output matches the real
  figure for the start year. Contracts count their volumes the same way, so
  a deal and the surplus it comes from read in the same tonnes. The game
  master sees the real amounts beside the points.
- **Each country's resources near its real figures**, not only the world's.
  On every start date the main producers now dig within about 40% of their
  real output: Ukraine about 85 Mt of coal in 2014 (it showed 270),
  Saudi Arabia about 515 Mt of oil in 2022, Norway about 114 bcm of gas.
  - **Output.** A province's points are a square root of its output; the
    engine now squares them back, so small producers no longer swell. The
    points of every field on the five start dates follow real statistics
    (USGS, BP, historical yearbooks), and the big producers the map lacked
    are on it: Shaanxi's and Xinjiang's coal, Indonesian and Philippine
    nickel, Côte d'Ivoire's rubber, Mali's and Tanzania's gold and more.
  - **Use.** A country's need grows with its people as well as its income,
    so poor countries burn what they really burn (Ukraine about 75 Mt of
    coal and 45 bcm of gas in 2014, up from 16 Mt of coal). Coal, gas and,
    less, oil are partly used where they are dug, so China burns its own
    coal and Russia its gas. A short table covers the countries that lean
    harder or lighter on a resource (China's metals, Korea's industry), and
    only countries with reactors need uranium. An occupied coalfield leaves
    its owner short; the need stays with the owner.
  - **Prices.** The world market of each resource is worth its output at
    the prices of the day: uranium, bauxite and tin had been several times
    too dear, and every metal two to three times before 1991.
  - **Deals** in 1914 and 1939 trade in the millions of the day: the
    smallest contract shrinks with the era, so the Ruhr's coal still finds
    buyers.
  - **The game master** sees each country's resources in real amounts too.
- **Detail grows with zoom.** At the whole-world view the map shows no front
  lines and no province borders. Fronts appear first as you zoom in, then
  province borders.
- **The selected province** is outlined dark on a light halo, no longer in
  the front's red.

### Fixed
- **A province cut by a historical border counted its mines on every
  part.** Lorraine's iron, Upper Silesia's coal and the Jiu valley's in
  1914 now go to the side they lay on, and Oman's oil no longer reappears
  in the Emirates.
- **Islands and enclaves had the wrong owner.** The map sources draw many
  with a neighbour; now they have their real owners on every date:
  - New Caledonia is French, with its nickel, and the Riau Islands Dutch,
    then Indonesian, with Bintan's bauxite and Natuna's gas;
  - Singapore and the Solomon Islands are countries of their own from 1991,
    and Singapore is in ASEAN;
  - Réunion, Mayotte, Ceuta, Melilla, Madeira, the Azores, the Andaman
    Islands, Lesbos and Chios, Saaremaa, Pemba, the Chatham and Kermadec
    Islands, Macquarie, Bouvet, Annobón, San Andrés, Kinmen and Matsu,
    Perlis, Temburong and Rason are no longer their neighbours';
  - Kuwait is British in 1939, not Iraqi, and the Lachin corridor is
    Azerbaijan's in 2022.
- **Trade deals could be signed without end.** After a signature the market
  offered the same good from the next partner, as if nothing were
  contracted, and arms came back after every purchase. Now:
  - offers count what is already under contract on both sides;
  - a government makes at most three new contracts a turn;
  - arms from abroad stay within 4% of GDP a year;
  - only an offer the market has right now can be signed;
  - a proposal is cut to what the country can deliver.

  The Deals tab shows the contracts left, what is under contract and what
  can still be contracted.

## [0.2.0] — 2026-10-18 (beta)

The first beta. The game is a sandbox: no goals and no victory screen; the
player makes their own plan and the game gives them the mechanics. Since the
alpha it has gained a map of provinces with fronts between towns, an
economy with trade and deals, a government of people, domestic politics
with a parliament, and foreign policy with blocs and live summits. Every
date was played through on the mock game master before the release.

### Added
- **The About page** describes what is in the game, with the author's photo,
  and its rules match the game as it is now. The roadmap is gone from the
  page and the README.
- **Parliament, seat by seat.**
  - **The house.** The game master gives its name, size, threshold and every
    party's seats on the date, with each party's colour and press abbreviation.
  - **The panel** draws it as a hemicycle with one wedge per faction, a
    majority line and the government's seats against it.
  - **Elections** share the seats out by the D'Hondt method when the model
    gives only the vote.
  - **The game master** sees who holds a majority. A government without one
    has to bargain for its laws, and seats move with defections, bans and
    dissolutions.
- **A catalogue of moves at home**, each with what it gives, what it risks
  and, for a vote, the seats it needs against the seats the government has:
  - **Laws and parliament:** bills, the constitution, a confidence vote,
    calling, postponing or dissolving.
  - **People and press:** addresses, propaganda, referendums, welfare,
    anti-corruption, press freedom or censorship, amnesty.
  - **Force and order:** a state of emergency, the security services, purges.
  - **Party cards** open into what can be done with that party: a coalition,
    a deal, poaching deputies, discrediting, arresting the leader, a ban,
    secret talks with the underground.
- **Trade deals.**
  - **The market's offers.** Each turn the market makes offers built from
    what the country really has: grain from its farmland, oil, gas, coal,
    metals and uranium from its fields, sold to the countries short of them.
    It also offers what the country lacks, and arms from the big makers who
    are not on the enemy's side while it fights.
  - **The terms.** Each offer comes with a volume (millions of tonnes,
    barrels, bcm), a price against the market and a term. Sign or decline
    at once.
  - **Your own proposals.** The partner answers during the turn.
  - **A signed deal** moves hard currency every turn, refills the stores of a
    resource bought and shows in the trade books. A war or full sanctions
    break it.
- **The economy panel** has tabs: budget, trade, deals.
- **Managing saved games.** Every save can be renamed, copied (to try
  another course from the same point), downloaded as a file or deleted from
  its menu. The list has search, a filter by date, sorting (recent, furthest,
  by name), each country's flag and when it was last played. A save file can
  be dropped onto the list to bring it in. A game's own name shows in its
  header.
- **The front page** opens with the last game, ready to continue; each date
  shows the flags of its main countries.
- **Fronts run between towns.**
  - **On the map.** A contested province is divided among its towns, each
    taking the land nearest to it. The towns the attacker holds are painted
    solid in its colour, with no more stripes over the whole province. The
    red front runs between the towns each side holds, and no longer along
    the old border where the attacker is already inside.
  - **2022** starts on the real line of contact: the DPR and LNR hold
    Donetsk, Makiivka, Horlivka, Luhansk, Alchevsk and the rest; Ukraine
    holds Mariupol, Kramatorsk, Sloviansk, Avdiivka, Popasna and the others.
  - **The game master** sees each contested province's towns, each side's
    listed apart, and names those that change hands. Any of a town's names
    is accepted, and unknown ones are dropped.
  - **Given only a share,** the engine moves the towns itself: the attacker
    takes those nearest the towns it already holds and gives up its
    farthest forward first.

- **The front moves through a province by shares.**
  - **The data.** A contested province records how much of it the attacking
    side holds; Donetsk and Luhansk start 2022 at about a third.
  - **The model** moves the share by what the fighting gained or lost: a few
    points for trench fighting, tens for a breakthrough. A province changes
    hands only when it really falls.
  - **The map** draws the stripes as wide as the share.
  - **The report** says "Brest: Ukraine holds 46% (+16)".
  - **Arrows** show every move of a front, the holder pushing back included.
- **"Turn N: what changed"** in the map legend brings the turn's changes into
  view.
- **The government is made of people.**
  - **Who.** The game master names them for the country and date: the head
    of state and of government, the leader's chief of staff, the ministers,
    the head of intelligence and the central banker.
  - **What each has.** A title, traits, a manner of speaking, ability and
    loyalty from 1 to 5, a faction.
  - **Ministers in the cabinet** speak in their own name and character and
    name their colleagues.
  - **The chief of staff** joins the cabinet as a sixth adviser.
  - **The roster** in the cabinet's "Government" view lists everyone, with a
    "replace" button on each.
- **Appointments.**
  - **The dialog.** It proposes candidates, each with traits, ability,
    loyalty and the pros and cons of appointing them. You can also name
    anyone you like, and talk the choice over with a minister first.
  - **Taking effect.** The appointment takes effect at once; the next turn's
    game master judges what it brings.
  - **Events.** Turns can also remove people from the government:
    resignations, deaths, arrests, flight.
- **Meetings held in person.**
  - **Starting one.** Call a session of any organisation you belong to, or
    attend a planned summit before the turn ends.
  - **Speaking.** You write your own statements and the other participants
    answer in character.
  - **"A word in your ear".** Beside the meeting, a minister — the chief of
    staff by default — can be asked quietly what is going on.
  - **Ending it** sums up what was agreed, and the next turn has to honour
    it.
- **The United Nations and the League of Nations.** The League of Nations in
  1939, with its members on 1 September; the UN in 1991 and 2022, with
  everyone who held a seat. Older saves get them when opened.
- **Trade and economy.**
  - **Trade between countries.** Who trades with whom follows the size of the
    economies, the distance between them, wars, blocs and sanctions; the
    main buyers and suppliers are shown with their flags.
  - **Sanctions.** You impose and lift your own at once; governments do so in
    turns. Sanctions cut the target's imports by the share that came from
    those who impose them.
  - **Trade agreements** are a new kind of bloc.
  - **The "Economy" panel.**
    - A budget you set yourself, with the deficit shown as you type.
    - Trade partners, and sanctions both ways.
    - Economic decisions as one-click orders: war economy, nationalisation,
      rationing, war bonds, devaluation, austerity, foreign investment.
- **Flags.**
  - **Where.** On the header, the country card, diplomacy, blocs and wars,
    summits and the pick screen.
  - **Which.** Today's flags for countries that exist; flags drawn in the
    game for those that no longer do or whose flag changed (the USSR,
    Austria-Hungary, the Ottoman Empire, Yugoslavia, the German tricolour of
    1914 and 1939, the Republic of China in 1914…).
- **Conversations stay on the latest message.** The cabinet, diplomacy,
  appointment and meeting chats scroll to the newest reply by themselves.
- **The map shows what happened in a turn.**
  - **Front lines.** They run between sides at war, dashed while a truce
    holds.
  - **Highlighted provinces.** Provinces that changed hands this turn are
    highlighted in the new holder's colour. The highlight flashes when the
    game opens and when the report closes.
  - **Arrows.** Each push gets one, from the land beside it; a landing gets a
    dashed one from the nearest province.
  - **"Show on the map".** It is in the turn report and on every chronicle
    entry, and brings the changes into view.
  - **The camera.** The game opens on the player's country.
  - **Layers.** Fronts and changes are layers that can be switched off.
- **People move with the game.**
  - **Natural growth.** Every province's population grows at its country's
    historical pace for the era (from the population table: fast in Africa,
    flat in Europe, falling in Russia and Ukraine after 1991).
  - **Fighting.** Fighting inside a province drives people out.
  - **Losses reported by the game master.** It reports each country's dead
    (war, famine, epidemics, repression) and refugees, with where they fled.
    The engine limits the losses and lays them heaviest on the front.
  - **What population drives.** It now sets the call-up limit, the economy,
    the population map mode, the province card (with the change since the
    start) and the turn report.
- **GDP follows land and people.**
  - **Annexation.** An annexed province takes its output to the new owner.
  - **Occupation.** It leaves a part to the owner and gives a part to the
    occupier.
  - **Losses.** People lost to war or flight take their share.
  - **Taxes** follow GDP.
- **Exile, protests and the fall of a government.**
  - **Exile.**
    - A government that loses all its land goes into exile with an ally.
    - Its war goes on.
    - It returns when it frees a province.
  - **Protests.**
    - Rallies grow into strikes, riots and an uprising, in named provinces.
    - They are marked on the map and listed under "The street" in the
      politics panel, with orders to concede, talk, disperse or send in the
      army.
  - **The fall.** The game is lost only when the government is overthrown,
    and the engine allows that only for a weak government (low stability,
    high unrest, an uprising, or a strong coup plot). The player can play on
    as the new rulers.
- **Audits.** Two audits of the game: the whole game (design, player,
  developer, product, graphics, performance) and what it lacks for realism.
- **Govern through ministries.** The cabinet is now five ministries — the
  general staff, economy and finance, foreign affairs, the interior (police,
  parties, elections, the press) and intelligence. For each:
  - talk to the minister;
  - give the ministry standing **directives** ("raise the grain harvest by a
    fifth"), in force every turn until done or failed;
  - in the general staff, the interior and intelligence, plan a **special
    operation** in detail: codename, target, goal, forces and means, timing,
    secrecy.

  Every turn ends with the general summary and **a report from each
  ministry** on its directives (under way, done, failed); a minister answers
  questions knowing his directives and last report.
- **Domestic politics** (roadmap step 4, first part). A Politics panel on
  the left rail. The game master first describes your country on its date:
  the regime, 3–8 parties and movements (banned and underground ones too),
  their leaders, support and place on three axes — economy left–right,
  authoritarian–liberal, open–nationalist — the next election and current
  plots. Every turn moves it:
  - support shifts with events; ideas drift slowly (at most 3 points per axis
    a turn), drawn as arrows on a map of where the parties stand;
  - new parties and figures rise (a splinter, a protest movement, a second
    Navalny), others dissolve;
  - elections are held on their date — the opposition can win, a rigged or
    cancelled vote costs legitimacy;
  - unrest follows hardship, repression and war;
  - plots grow in secret until they are found out, foiled, fade or succeed.

  Back, campaign for, suppress, ban or legalise a party, call an election or
  move against a plot from the panel: each becomes an order for the turn.
- **Foreign policy** (roadmap step 3, first part). A Foreign Policy panel on
  the left rail:
  - wars with their truces and the date each truce runs to (a truce that
    runs out ends by itself and the war resumes);
  - alliances, pacts and organisations, each with its members, terms and the
    date its term ends;
  - **invitations**: found a bloc yourself, invite governments, and each
    answers by its own interests with the next turn;
  - **summits**: propose talks with a place, a date, participants and an
    agenda, or watch the world plan its own; when the date comes, a window
    opens with the record of the talks — each leader speaking in turn — and
    the outcome, and whatever was agreed lands in truces, blocs and borders.
- **A bolder game master**: history is a tendency, not a script — a plan
  backed by enough soldiers, money and surprise can succeed where real
  history never tried, and the same well-resourced effort no longer fails
  turn after turn without a reason. Rivals work against you beyond the
  battlefield (spies, sabotage, propaganda, funding the opposition), and at
  home a weak or overreaching government meets protests, strikes and plots.
- **A new game screen.** A rail on the left opens Orders, the Chronicle or
  the Cabinet in a panel beside the map; the right side keeps the selected
  country and diplomacy (on narrower screens an open panel takes its place,
  on a phone one panel at a time sits under the map). Along the top, the
  state of the nation — GDP and growth, the budget, debt, reserves,
  inflation, soldiers and every strategic resource produced against need —
  unfolds into the full accounts.
- **Cities only as you zoom in, every town at the closest zoom**: the world
  view shows the countries alone, capitals come at 1.8×, and from 10× every
  place that fits keeps its dot even where its name does not. Dots grow with
  a place's size, and names, dots and markers keep their size in pixels
  however wide the map is.
- **Fronts inside a province.** A side can now hold part of a province — a
  bridgehead, a city, a stretch of the front — shown as stripes in its colour
  and listed on the war's front; taking the rest occupies it, and the holder
  can push the attackers back out. The game master is told that every claim
  in the story ("Lyman retaken") must move the map. On 24 February 2022 the
  front already runs through Donetsk and Luhansk.
- **Standing orders.** Pin an order and it goes into every turn until you
  unpin it ("keep asking the allies for aid"); a button repeats last turn's
  orders.
- **A cabinet you can question.** A new Cabinet tab with four ministers —
  the chief of the general staff, the minister of finance, the foreign
  minister and the head of intelligence — each with his own field and voice.
  They answer from the world as it stands on the date (the economy and your
  drafted orders included), say when an idea is bad, and suggest up to three
  orders you add to the turn with one click. Asking takes no game time and
  changes nothing in the world; conversations are kept in the save.
- **An economy for every country.** GDP and growth, a budget (revenue;
  army, industry, social and other spending), deficits that add to public
  debt, reserves, inflation, unemployment, soldiers under arms and how many
  more can be called up, and the strategic resources each country produces
  against what its economy needs — the surplus exported, the gap imported,
  and when a blockade or sanctions cut the imports, the stores run down to a
  shortage. Starting figures come from each province's income and population
  scaled back to the date, with hand-set figures for the main countries
  (Germany in 1939: $43 bn, 2.7 million soldiers, oil 0.8 against a need of
  10). The game master proposes economic changes every turn — taxes,
  spending, mobilisation, loans, trade cut off — and the engine limits them
  and keeps the books. The country card shows the economy, in full for your
  own country; the turn report shows what changed.
- **A world of provinces.** About 2,700 provinces instead of one region per
  country, cut along each era's historical borders: Poland in 1914 falls into
  its Russian, German and Austrian parts, the 1939 partition can be fought
  province by province, a war's front moves on the map. Each province has a
  terrain (plains, forest, hills, mountains, desert, tundra, jungle, wetlands),
  a fertility, an area, a coast flag and its largest city; names in Russian and
  Ukrainian. The map has political, terrain and fertility modes, and a click
  opens a province card.
- **Cities, rivers and resources on the map.** Cities with the names they had
  on each start date (Danzig, Königsberg, Lemberg and Batavia in 1914;
  Leningrad, Stalingrad and Peiping in 1939), the capitals of the time, and
  cities that did not exist yet left out (Brasília, Shenzhen); major rivers and
  lakes; eleven strategic resources (oil, gas, coal, iron, copper, gold,
  nickel, tin, bauxite, rubber, uranium) on about 230 provinces.
- **Resources have amounts.** Each field and mine has its output over the
  years on a 1–10 scale against the leading region of its day — Saudi oil
  appears in 1938 and leads the world from the 1970s, Baku leads in 1901, the
  Amazon rubber boom ends in 1920 — so Kursk iron no longer weighs as much as
  Saudi oil. The resources mode shows bubbles sized by output, or one
  resource alone with provinces shaded by output and the year's top producing
  countries.
- **Population.** Every province has its population on the start date (1.8
  billion people in 1914, 8 billion in 2022): country totals for today's
  borders written by hand, shared out by cities, towns and fertile land, with
  today's census for China, India, Russia and Nigeria. A population density mode; the
  province card shows people and density, the country card the total.
- **Railways and ports.** A transport mode and overlays: Natural Earth's
  railways dated by hand (the Murmansk line from 1916, the Turksib from 1931,
  the BAM from 1984, the Tibet railway from 2006), shown by rank as you zoom
  in, and about 1,100 ports. Each province's railway density is on its card.
- **Places appear as you zoom in, and their names never overlap**: capitals
  and cities over five million on the world view, then millions, big cities
  and the scenario's flashpoints, provincial capitals at 5×, and close in
  about 25,000 towns from GeoNames with their Russian and Ukrainian names —
  about 29,000 places. Where names would collide the more important place
  wins, so a region stays readable at every zoom. Calmer markers and labels.
- **A faster map**: panning and zooming move the drawing directly and the
  page catches up when the gesture pauses; only places on screen are laid
  out, towns load the first time you zoom in, and each province is one
  element.
- **A layers panel in the bottom-right corner** next to zoom: six map modes,
  a resource picker, overlays for rivers, railways, ports, cities and province
  borders, remembered per browser; legends in the bottom-left. On a narrow map
  the zoom buttons step aside for pinch.
- **The game master weighs land, people and transport**: each province line
  names its population, railway density, resource output and rivers, each
  country line its population and the output it holds; the rules say what
  population, output, railways and rivers mean for war and economy.
- **A product plan for the map.**
- **A verdict for every order** — done, partly or failed, with a line on why —
  shown next to the order in the turn report and the chronicle.
- **Export and import.** Download a game as a save file or its chronicle as
  Markdown; load a save on the main menu.
- **Corrections for the start dates at province level**: in 1914 Bessarabia
  and Kars are Russian and Transylvania Hungarian; in 1939 Slovakia is a
  German client that joins the attack on Poland, Carpatho-Ukraine is Hungarian
  and Memel German; in 2022 Crimea is Ukrainian land held by Russia, and South
  Sudan and Kosovo exist.

### Changed
- **A sandbox, said plainly.** The front page, the About page and the README
  call the game a sandbox. Being overthrown no longer says "the game is
  lost": the government is gone, the country goes on, and you play on as the
  new rulers.
- **The stage shows in the interface language** ("бета", "beta") on the front
  page, the settings and the About page; the settings link to the About page.
- **The politics panel** is rebuilt in tabs: parliament, parties, actions,
  threats.
  - **The ideas compass** is bigger: abbreviations sit inside the circles,
    overlapping circles are moved apart, the colours are distinct, and an
    axis switch shows economy against freedom or nation.
- **The top bar** keeps the six key figures in one row that the mouse wheel
  scrolls. The resources fold into a chip with a dropdown list (production
  against need, stores), and "More" stays in view.
- **The resource and transport maps** draw the land in grey (dark grey in the
  dark theme) with the countries' borders.
  - **Resources:** provinces take the colour of their main resource, and the
    circles are bigger and outlined.
- **Protest markers** on the map are about twice as big, with a halo.
- **The turn's arrows and highlights** start visible and only flash on top, so
  they show even where the animation does not run (a tab in the background).
- **Occupation hatching** is lighter.
- **The front is one line.** It is the outline of everything a side holds,
  whole provinces and captured towns alike, drawn where it faces the other
  side. It no longer breaks at province borders or runs between two towns of
  the same side. State borders are not drawn through captured towns.
- **A province changes hands when more than half of it is taken.** The
  other side then contests the rest. Luhansk at 66% Russian is now Russia's,
  with Ukraine holding a third, instead of staying Ukraine's. Older saves
  are put right when opened.
- **The game master moves the story on.**
  - An attack the government orders goes in that period, even if it fails.
  - Preparations finish when their time is up.
  - Every period brings something new, the rest of the world acts on its own,
    and a partial or failed order says what was missing.
- **Ministers serve the leader's decision.** They lay out how to do it, what
  it costs and when it can start, with numbers and options, instead of
  refusing again and again. Each speaks in a voice of their own, and the
  first description of the government uses the whole 1–5 range for ability
  and loyalty.
- **More room for the map.** Below 1536 px the right panel steps aside while
  a left panel is open.
- **Ministers are a row of avatars.** Each shows initials, surname, office
  and a count of directives, with a card for the one selected.
- **Chronicle entries fold the story** to its first paragraph; the orders and
  changes stay in view.
- **The 0–100 ratings are retired.** Army, economy and stability ratings are
  gone from the screen, the game master's prompt and its answers. The real
  economy and the army's numbers took their place. Stability is now the
  player's unrest, which every game has from the start, before the parties
  are described. A government can fall only when unrest is high, an uprising
  is in the streets or a strong coup plot is ready.
- **Contested provinces** are striped more boldly, so a front through a
  province reads from afar.
- **A bloc with many members** shows the first twelve and "+N more".
- **A softer map**: place names in a muted grey with a thin, faint halo
  instead of a thick white outline, smaller markers, quieter country names
  and borders, and country colours a shade more pastel (the same hues).
- **Wars end on their own** once a whole side has been annexed, instead of
  lingering in the list.
- **Fuller turn reports and steadier indices**: the game master writes 3–5
  paragraphs on what the government did, what moved at the fronts and what the
  world did, and changes stability, economy and military only for a clear
  cause. Findings behind this came from playtests of the USSR in 1939 and
  Ukraine in 2022.
- **Canonical country colours**: Britain rose-red, France blue, Germany grey,
  Russia green, the Soviet Union crimson, China red, Japan cream, the
  Habsburgs yellow, the Netherlands orange, and about a hundred more; saved
  games pick them up when opened.
- **The game master works with provinces**: it sees the player's provinces,
  their neighbours, every war's front and occupied land, may name provinces by
  id or name or move a whole country, and is told how terrain and fertility
  weigh. It no longer mentions ids, maps or game mechanics in the story.
- **The turn report is easier to read**: occupations are grouped per country,
  your own indices and big swings come first and the rest fold away; province
  and country names are in your language, without the "оккупирован(а)" hack.
- **The chronicle folds** to one headline per turn; the latest is open.
- Saves from alpha 0.1.0 are upgraded to provinces when opened, keeping their
  borders.
- **An About page** — the rules in short, where your data lives, who makes
  the game with links to the author, and the roadmap: a new world map with
  provinces and terrain, then economy, foreign policy and domestic politics.
  Linked from the header and the main menu's footer.
- **`supabase/config.toml`** declares the auth site URL and redirect URLs,
  so `npx supabase config push` sets them on a linked project without
  touching anything else.

### Fixed
- **Town lists in development.** The server could keep a map from before
  the towns existed, so a turn ran without them. The map cache is now
  renewed when the map data gains a field.
- **A government no longer falls because the model wrote that it did not.**
  - An overthrow now needs an explicit `"happened": true`.
  - A false defeat left by this in an older save is dropped when the game
    opens.
- **A turn's changes show on land of any colour.** The highlight has a dark
  outline, so a province regained by the player is no longer invisible in
  the player's own colour.
- **Saves with new kinds of entries load again.** The save schema listed the
  ministries and the bloc kinds by hand, so a report from the chief of staff
  or a trade agreement would have broken loading. Both lists are now shared
  with the engine.
- **"The game master's answer could not be read"** on every turn.
  - The rules show `"overthrow": null`, and the model copied it, but the
    answer's schema did not accept null there. The same went for a
    refugee's destination or a protest's leader.
  - Null now means "nothing" anywhere in a model's answer, except a null
    next election, which still cancels the election.
- **Phones.** "End turn" no longer shows twice in the header, and the
  country's name and date are visible again.
- **Country names** sit on the country's home land. Germany is no longer
  labelled over occupied Greenland, nor France over the Sahara.
- **Occupying a whole country** spreads over land and across straits from
  where the occupier stands. It no longer takes Greenland with Denmark or the
  Indies with the Netherlands.
- **Terrain and fertility read right in the dry lands, the taiga and the
  savanna.** Sinai, Arabia, Iran and Balochistan are desert instead of green
  plains; the Punjab, Sindh, the Nile valley, Cairo and Mesopotamia are
  farmland instead of desert; the Sahel and Gezira are dry plains, not
  Sahara; Khabarovsk, Amur and Sakhalin are taiga; Quebec, Ontario and
  Wisconsin are no longer tundra; Somalia, Nigeria's north and East Africa
  are savanna, not jungle. A province's fertility is now the mean of its
  parts, so the Po valley no longer counts as bare mountain. Province ids are
  unchanged.

## [0.1.0] — 2026-10-16 (alpha)

The first playable version.

### Added
- **Four scenarios, any country.** 28 June 1914 (Sarajevo), 1 September 1939
  (the invasion of Poland), 19 August 1991 (the August Coup — every Soviet and
  Yugoslav republic playable as a country without land yet) and 24 February
  2022 (the invasion of Ukraine), each with its borders corrected for the
  date, leaders, wars, alliances and a briefing.
- **A language model as game master.** Plain-language orders, turn lengths
  from a week to a year, a turn report with headline, narrative, world events
  and the changes that actually happened, and a chronicle of every turn.
- **Diplomacy.** Write to any government; it answers in character, and the
  answer is taken into account when the turn ends.
- **An engine that keeps the books.** Structured world state; the model's
  answer is schema-checked, references to unknown regions or countries are
  dropped, stat swings are clamped, a broken answer gets one repair round.
  Occupation is separate from annexation, and peace returns occupied land.
- **Sign in with ChatGPT.** Turns run on the player's own ChatGPT plan through
  OpenAI's official programme for open-source local apps, with model choice,
  token refresh and revocation on sign-out. Tokens are stored encrypted
  outside the project folder.
- **The map.** Historical borders for 1914, 1938, 1994 and 2010 from
  aourednik/historical-basemaps, fill by holder, hatching for occupation,
  borders that follow the front, labels, wheel/pinch zoom and drag.
- **Accounts and saves.** Automatic saves in the browser; with Supabase
  configured, Google sign-in and cloud saves under row-level security.
- **Interface in Russian, Ukrainian and English**, light and dark themes, and a
  layout that works on a phone.
- **A local-only server.** AI routes answer only a loopback host, refuse
  cross-site requests and accept only JSON.
- An offline mock game master (`GOT_MOCK_AI=1`) for interface work, 69 tests,
  and CI running typecheck, lint, tests and build.
