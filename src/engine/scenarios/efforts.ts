import { addDays, daysBetween } from "../calendar";
import { seasonOpens, type FrontClimate } from "../season";
import type { GameState, ScenarioId } from "../types";

/**
 * The general staffs' war plans of a date: in a war against these enemies
 * and others besides, a country puts the weight of its army on the fronts
 * facing these (engine/fronts.ts MAIN) and holds the rest with less, until
 * the plan has run its course. They are the staffs' plans, drawn before the
 * war, so they hold in either mode – on history's days in a historical game,
 * on the war's own in a free one (`effortOf`); a country fighting only these
 * enemies, or none of them, spreads its army as it would without a plan.
 */
export interface EffortSeed {
  by: string;
  against: string[];
  /** The day the campaign opens, when that is after the war began: until then the staff holds the front as it would without a plan. */
  from?: string;
  /**
   * The day history's war began, for a plan it opened with (no `from`): in a free game its course runs as long from its own
   * war's start. With `from`, a campaign of a war under way: in a free game it opens as long after its own war's start.
   */
  began?: string;
  /** The day the plan has run its course: the opening campaigns are over and the staff weighs its fronts again. */
  until: string;
  /**
   * The plan's axis, its Schwerpunkt: the countries whose land its weight goes through, or the provinces where the axis
   * crosses only part of a country, and the share of the army of its main effort on the fronts in or next to that land –
   * the rest holds the plan's other fronts (engine/fronts.ts onAxis). A plan with none puts its weight where its
   * formations find the odds. `historical`: an axis history chose against the enemy's own deployment of the day, not a
   * staff's standing plan – it holds in a historical game only, and a free one fights the plan without it. `until`: the
   * day the axis is spent while the plan's weight stays on its fronts – Schlieffen's wheel through Belgium ended on the
   * Marne, and from the Aisne to the sea the German armies stood side by side, the west still the main effort.
   * `objective`: the provinces whose taking spends the axis, in place of a day – Manstein's corridor aimed at the Channel
   * coast at the Somme's mouth; the run reaches it when it does. `armour`: the share of its tanks on the axis, where history
   * put more of them there than of its men – Army Group A's seven of Germany's ten panzer divisions in May 1940
   * (engine/fronts.ts armourAt); with none its tanks follow its men.
   */
  through?: { tags?: string[]; regions?: string[]; share: number; armour?: number; historical?: boolean; until?: string; objective?: string[] };
  /**
   * History's deployment of the plan's other sectors: the share of the army of its main effort on the posts in the listed
   * provinces (engine/fronts.ts sectorWeights) – France's Second Army held Sedan with B divisions and the Maginot Line was
   * held by fortress troops while the mobile mass went into Belgium. Like a historical axis, an answer to the enemy's plan
   * of the day: in a historical game only, a free one spreads by threat.
   */
  sectors?: { regions: string[]; share: number }[];
  /**
   * The share of the army on the fronts at home that the plan puts against its enemies, the rest holding the others
   * (engine/fronts.ts mainWeight). A plan with none weighs its main effort by MAIN.
   */
  share?: number;
  /**
   * A limited offensive's aim: the provinces its staff attacks and the share of each it stops at, holding everywhere else
   * while it runs (engine/fronts.ts frontMoves, as a war's goal does) – France's Saar Offensive of September 1939 went no
   * further than a strip of the Saarland, by order. On a plan, what its staff takes of the enemy's land while it holds:
   * none, `{}`, for a defensive land war. Its own and its side's land a staff fights for whatever its aim.
   */
  aim?: Record<string, number>;
  /**
   * For a plan that waits for the enemy's blow: the countries beside its own whose invasion by an enemy of the plan ends
   * it, as that enemy's taking of a province of its own does, whichever comes before `until`. The Allies' defensive land war
   * gave way on 10 May 1940 because Germany invaded the Low Countries and the Dyle plan answered, not because of the day.
   */
  guards?: string[];
  /**
   * A plan only history's course drew, kept in a historical game alone: a free game's staff makes its own of the war it
   * finds (engine/fronts.ts effortPlan) – North Korea's army at the Pusan perimeter in September 1950.
   */
  historical?: boolean;
}

export const EFFORTS: Partial<Record<ScenarioId, EffortSeed[]>> = {
  "1914": [
    // Schlieffen's and Moltke's plan: in a war with France and Russia together, seven of the eight armies in the west, through
    // Belgium, and one to hold East Prussia – until the war of movement in the west was over and the weight went east. Its
    // axis through Belgium and Luxembourg: the First to Fifth Armies, 53 of the 75 divisions in the west, against 22 in the
    // Sixth and Seventh in Lorraine and Alsace (en.wikipedia.org/wiki/German_Army_order_of_battle_(1914), divisions listed
    // under each army). The 75 in the west against the Eighth Army's ten in East Prussia – the I, XVII and XX Corps and the
    // I Reserve Corps of two each, the 3rd Reserve and the 1st Landwehr Divisions (en.wikipedia.org/wiki/
    // Battle_of_Tannenberg_(1914)_order_of_battle); the Eighth had roughly a tenth of the army's 1,191 battalions
    // (en.wikipedia.org/wiki/Russian_invasion_of_East_Prussia_(1914)).
    // The wheel through Belgium was spent on the Marne (5–12 September, /First_Battle_of_the_Marne): from the Aisne to the
    // sea the armies stood side by side, Artois and the Somme held as the Aisne was. The war of movement in the west ended
    // with First Ypres (19 October – 22 November 1914, /First_Battle_of_Ypres, oldid 1371039241): over the winter Falkenhayn
    // held the west with small numbers on fortified lines to send divisions east – his memoranda of 7 and 25 January 1915
    // (/Race_to_the_Sea, oldid 1385633403).
    { by: "germany", against: ["france", "belgium", "uk"], began: "1914-08-03", until: "1914-11-22", through: { tags: ["belgium", "luxembourg"], share: 53 / 75, until: "1914-09-12" }, share: 75 / 85 },
    // Over the winter the west stayed the main effort with fewer of the army's divisions: 87 of its 112 infantry divisions
    // stood in the west on 27 December 1914, against 87 of 105 on 22 November (strategypage.com/cic/docs/cic397b.asp,
    // A. Nofi, CIC 397); nine infantry and two cavalry divisions went east from mid-March to mid-May 1915, leaving 97 in the
    // west in early May (M. Humphries and J. Maker, Germany's Western Front 1915, from the Reichsarchiv's Der Weltkrieg).
    { by: "germany", against: ["france", "belgium", "uk"], began: "1914-08-03", from: "1914-11-23", until: "1915-05-01", share: 87 / 112 },
    // Plan XVII: Joffre's offensive into Lorraine and the Ardennes, the First to Fourth Armies – 37 of the 48 first-line
    // divisions – against the German frontier, the Fifth's 11 alone on the Belgian border; the Battle of the Frontiers
    // (7 August – 6 September) bled France for it (en.wikipedia.org/wiki/French_Army_order_of_battle_(1914), divisions
    // listed under each army; /Battle_of_the_Frontiers).
    // Its axes, history's against the German deployment of the day (PM, 6 December 2026: a historical game only, the
    // outcome the engine's): Lorraine, where the First and Second Armies went for Sarrebourg and Morhange from 14 August
    // (en.wikipedia.org/wiki/Battle_of_Lorraine); Upper Alsace, where the VII Corps took Mulhouse on 8 August and the
    // Army of Alsace again on the 19th (/Battle_of_Mulhouse); and the Belgian Ardennes, where the Third and Fourth Armies attacked for Arlon,
    // Virton and Neufchâteau on 21–23 August (/Battle_of_the_Ardennes).
    // Its axis was spent when the Battle of Lorraine ended on 25 August: Joffre took the railways that had carried his
    // armies to the frontier to bring them back west, twenty divisions and three cavalry divisions by 10 September, the
    // Sixth Army among them (en.wikipedia.org/wiki/Great_Retreat, oldid 1384165234).
    {
      by: "france",
      against: ["germany"],
      began: "1914-08-03",
      until: "1914-09-06",
      through: { regions: ["fr-moselle", "fr-moselle-p2", "fr-haut-rhin", "be-luxembourg"], share: 37 / 48, historical: true, until: "1914-08-25" },
    },
    // Falkenhayn's turn east in 1915: the main effort on the Eastern Front, the new Eleventh Army of eight divisions trained
    // in the west entrained for Galicia and broke through at Gorlice on 2 May (en.wikipedia.org/wiki/Gorlice–Tarnów_offensive,
    // oldid 1389209032; /Eastern_Front_(World_War_I), oldid 1384264870), until the front stabilised in August–October
    // (/Great_Retreat_(Russia), oldid 1386141689). The west was held on the defensive meanwhile, fortified to be held "with
    // small numbers of troops, to enable more divisions to be sent to the Eastern Front" (Falkenhayn's memoranda of January
    // 1915, /Race_to_the_Sea, oldid 1385633403). The east's share is the nearest count found, November 1916's 76 of 197
    // divisions (/Battle_of_the_Somme, oldid 1384744240) [est. for 1915]. No count of mid-1915 was found: about 97
    // infantry divisions stood in the west in early May and some 14.5 went east from mid-April to early August
    // (M. Humphries and J. Maker, Germany's Western Front 1915). The share now holds below an even spread of posts
    // (engine/fronts.ts mainWeight): the East's main effort 39% where the floor gave 64%.
    { by: "germany", against: ["russia"], began: "1914-08-01", from: "1915-05-02", until: "1915-10-31", share: 76 / 197 },
    // The weight back in the west: Falkenhayn's Verdun, 21 February to 18 December 1916 (en.wikipedia.org/wiki/
    // Battle_of_Verdun, oldid 1386968045), and Ludendorff's spring offensive from 21 March 1918 with the nearly 50 divisions
    // Brest-Litovsk freed, until the French counter-offensive of 18 July (/German_spring_offensive, oldid 1377678648).
    // In July 1916 there were 112 German divisions in the west and 52 in Russia (/Battle_of_the_Somme, oldid 1384744240).
    { by: "germany", against: ["france", "belgium", "uk"], began: "1914-08-03", from: "1916-02-21", until: "1916-12-18", share: 112 / 164 },
    { by: "germany", against: ["france", "belgium", "uk", "usa"], began: "1914-08-03", from: "1918-03-21", until: "1918-07-18" },
    // Conrad's plan R: in a war with Russia, the weight in Galicia and the Balkan group alone against Serbia. In Galicia
    // 33 infantry divisions: the 1st Army (Dankl) and the 4th (Auffenberg), nine each, struck north into Russian Poland
    // for Lublin and Kholm – Kraśnik, 23–25 August, and Komarów, 26 August – 2 September – while the 3rd Army's six and
    // Kövess's group's nine held east of Lemberg (en.wikipedia.org/wiki/Battle_of_Galicia, oldid 1389642901, its order of
    // battle). The drive north ended with the retreat from Rava Ruska on 11 September (same page). Against Serbia Potiorek
    // began with some 460,000 men in 19 divisions, the 2nd Army among them until it went to Galicia from 18 August, and
    // invaded three times until the Balkan campaign of 1914 ended on 15 December (/Serbian_campaign_(1914), oldid
    // 1380584682): a sector of the plan that holds its 19 of the 52 divisions, not a front stripped to what Serbia's
    // army asks (engine/fronts.ts holdK) – the 18 on the axis and the 15 east of Lemberg the rest.
    {
      by: "austria-hungary",
      against: ["russia", "serbia", "montenegro"],
      began: "1914-08-06",
      until: "1914-12-15",
      through: { regions: ["pl-lublin-voivodeship", "pl-lublin-voivodeship-zamosc"], share: 18 / 52, historical: true, until: "1914-09-11" },
      // Austria-Hungary's posts on the borders of Serbia and Montenegro – Bosnia and Herzegovina, Syrmia, Bačka, the Banat
      // and Dalmatia's south – and in the land of the two kingdoms its armies take (the 1914 map's Serbia, with Kosovo and
      // Vardar Macedonia, and Montenegro).
      sectors: [
        {
          regions: [
            "ba-bijeljina", "ba-foca", "ba-trebinje", "ba-vlasenica", "hr-dubrovnik-neretva", "hr-vukovar-syrmia",
            "ro-caras-severin", "rs-central-banat", "rs-south-backa", "rs-south-banat", "me", "mk-bosilovo",
            "mk-drugovo", "mk-eastern", "mk-gevgelija", "mk-greater-skopje", "mk-jegunovce", "mk-mogila",
            "mk-northeastern", "mk-oslomej", "mk-pelagonia", "mk-plasnica", "mk-polog", "mk-rosoman", "mk-skopje",
            "mk-southeastern", "mk-southwestern", "mk-staro-nagoricane", "mk-strumica", "mk-tearce", "mk-tetovo",
            "mk-vardar", "mk-vrapciste", "mk-zrnovci", "rs-belgrade", "rs-bor", "rs-branicevo", "rs-jablanica",
            "rs-kolubara", "rs-macva", "rs-moravica", "rs-nisava", "rs-pcinja", "rs-pirot", "rs-podunavlje",
            "rs-pomoravski", "rs-rasina", "rs-raska", "rs-srem", "rs-sumadija", "rs-toplica", "rs-zajecar",
            "rs-zlatibor", "xk-akovica", "xk-gnjilane", "xk-kosovska-mitrovica", "xk-pec", "xk-pristina", "xk-prizren",
            "xk-urosevac"
          ],
          share: 19 / 52,
        },
      ],
    },
    { by: "austria-hungary", against: ["russia"], began: "1914-08-06", from: "1914-12-16", until: "1915-12-31" },
  ],
  // The OKW's campaigns of 1939–41, one after another, each with the weight of the army and the other fronts held with less:
  // Fall Weiss to the last Polish surrender at Kock (6 October 1939); Fall Gelb and Fall Rot from 10 May 1940 to the
  // armistice in force on 25 June; Directive 25 against Yugoslavia and Marita against Greece from 6 April 1941 to the end on
  // Crete (1 June); Directive 21, Barbarossa, from 22 June 1941 to the Soviet counter-offensive before Moscow (5 December).
  // Between them – the winter of the "phoney war" – the west was held, not attacked. Fall Gelb's weight stays in the west
  // to the end of 1940 [est.]: the staff turned east only once France was beaten (Hitler's decision of 31 July 1940), so
  // where France still stands at midsummer the weight does not leave it; once France and the Low Countries are out of the
  // war the plan has no front left to weigh (engine/fronts.ts mainPosts).
  // en.wikipedia.org/wiki/Battle_of_Kock_(1939), /Battle_of_France, /Invasion_of_Yugoslavia, /Battle_of_Crete, /Operation_Barbarossa
  "1939": [
    { by: "germany", against: ["poland"], began: "1939-09-01", until: "1939-10-06" },
    // The Red Army's invasion of eastern Poland from 17 September to the end of the last Polish field forces (6 October):
    // 600,000–800,000 men, 33 divisions and 11 brigades (en.wikipedia.org/wiki/Soviet_invasion_of_Poland), its staff sizing
    // the effort, not the few Border Protection Corps troops Poland had on that front.
    { by: "ussr", against: ["poland"], began: "1939-09-17", until: "1939-10-06" },
    // Manstein's plan, Aufmarschanweisung Nr. 4 of 24 February 1940: Army Group A's 45½ divisions, seven of them panzer,
    // through Luxembourg and the Belgian Ardennes to cross the Meuse between Namur and Sedan; B's 29½ into the Low
    // Countries to draw the Allies forward; C's 18 holding the Maginot Line – A's share of the 93 at the front. It answered
    // the Allies' Dyle plan once the old plan's papers fell into Belgian hands at Mechelen (10 January 1940): history's
    // axis, not a standing one (en.wikipedia.org/wiki/Manstein_plan, oldid 1382584172; /Battle_of_France, oldid 1388026380).
    // Over the Meuse the panzer corridor ran west to the sea, not south: Guderian's headquarters at Montcornet (Aisne) on
    // 17 May, the 2nd Panzer Division's reconnaissance at Noyelles-sur-Mer on the Somme's mouth on 20 May, the Somme held
    // from Amiens to Abbeville (/Battle_of_France, oldid 1388026380). The corridor's objective was the Channel coast at the
    // Somme's mouth: the axis is spent once it is taken, whenever the run takes it – Noyelles on 20 May and Dunkirk's fall on
    // 4 June are checks for the run, not the plan's days.
    {
      by: "germany",
      against: ["france", "belgium", "netherlands", "luxembourg", "uk"],
      from: "1940-05-10",
      until: "1940-12-31",
      // Seven of Germany's ten panzer divisions went with Army Group A; B had the 3rd and 4th (XVI Corps, to the Gembloux
      // Gap) and the 9th (to Rotterdam), C none (/Battle_of_France, oldid 1388026380).
      through: { regions: ["lu", "be-luxembourg", "be-namur", "fr-ardennes", "fr-aisne", "fr-somme"], share: 45.5 / 93, armour: 7 / 10, historical: true, objective: ["fr-somme"] },
      // Army Group C's 18 of the 93 held the Maginot Line from the Saar to Switzerland (/Battle_of_France, oldid 1388026380),
      // not by the French army facing them there; Army Group B's 29.5 took the rest, the Netherlands and northern Belgium.
      // The Saar and Baden's two districts on the Rhine face the Line; the Palatinate, on Luxembourg too, is the axis's flank
      // (Army Group A's Sixteenth Army).
      sectors: [{ regions: ["de-saarland", "de-baden-wurttemberg-karlsruhe", "de-baden-wurttemberg-freiburg-im-breisgau", "fr-moselle", "fr-bas-rhin", "fr-haut-rhin"], share: 18 / 93 }],
    },
    // The winter of the Phoney War: Germany's offensive in the West was to go through the Low Countries (Directive No. 6,
    // Fall Gelb), and was put off from 12 November 1939 – Brauchitsch answered that the army had yet to recover from the
    // Polish campaign – and again in January 1940 for the weather (en.wikipedia.org/wiki/Battle_of_France, oldid
    // 1388026380). On the French border the Westwall held, and no attack went into Lorraine or Alsace until June 1940
    // (/Phoney_War, oldid 1383733534): a defensive land war against France until the offensive of 10 May. History's
    // alone – a free game's staff makes its own of the war – and after Fall Gelb, which leads in the turn that holds 10 May.
    { by: "germany", against: ["france", "uk"], began: "1939-09-03", from: "1939-10-07", until: "1940-05-09", aim: {}, historical: true },
    // The Allies' Dyle plan with Gamelin's Breda variant of 12 March 1940: on the invasion of the Low Countries the 1st Army
    // Group's left went forward – the Seventh Army (6 divisions) to Breda, the First (10) to the Gembloux gap beside the BEF
    // on the Dyle – the best and most mobile divisions of the French army: 16 of the 104 French divisions for the north,
    // which were 104 of 117 (en.wikipedia.org/wiki/Battle_of_France, oldid 1388026380; /Battle_of_France_order_of_battle,
    // oldid 1381564182). The Ninth Army's left wheeled up to the Meuse at Namur; it stays off the axis here, as the provinces
    // of Namur and Hainaut touch the French Ardennes, which the Second Army held at Sedan. History's axis, as Manstein's.
    // Its sectors, divisions counted under each army in the order of battle: the Second Army's six infantry divisions – the
    // 55th and 71st of them B divisions – on its 70 km of the Meuse at Sedan (/Battle_of_Sedan_(1940), oldid 1382949448) and
    // the Ninth's 61st and 102nd Fortress at Monthermé, the rest of the Ninth gone forward to the Belgian Meuse; Army Group 2's
    // 30 and the Eighth Army's 9 on the Maginot Line from Montmédy to the Swiss border.
    {
      by: "france",
      against: ["germany"],
      from: "1940-05-10",
      until: "1940-06-25",
      through: { regions: ["nl-north-brabant", "nl-zeeland", "be-antwerp", "be-flemish-brabant", "be-walloon-brabant"], share: 16 / 104, historical: true },
      sectors: [
        { regions: ["fr-ardennes", "fr-meuse"], share: 8 / 104 },
        { regions: ["fr-meurthe-et-moselle", "fr-moselle", "fr-bas-rhin", "fr-haut-rhin"], share: 39 / 104 },
      ],
      share: 104 / 117,
      // The Allies' long-war strategy: a defensive land war and a blockade until they were ready to invade Germany, in 1941
      // or 1942 (/Battle_of_France, oldid 1388026380) – France's counter-attacks of May and June 1940 went in on its own and
      // Belgium's soil, Arras, Montcornet, Abbeville, never over the German border.
      aim: {},
    },
    // The same long war from France's declaration: the Allies' strategy "was to contest any specific German aggressive
    // actions, but to essentially maintain a defensive posture"; the Saar Offensive was "their only offensive action during
    // the Phoney War" (OFFENSIVES), and on 12 September the Supreme War Council halted all offensive actions "as the French
    // opted to fight a defensive war" (en.wikipedia.org/wiki/Phoney_War, oldid 1383733534). It gives way to the Dyle plan
    // above in the turn that holds 10 May 1940. It waited for Germany's blow: the invasion of the Low Countries, which the
    // Dyle plan answered (/Battle_of_France, oldid 1388026380), or German troops taking French land, whenever it came.
    { by: "france", against: ["germany"], began: "1939-09-03", until: "1940-05-09", aim: {}, guards: ["belgium", "netherlands", "luxembourg"] },
    // While France fights on past its armistice's day, the long war's defensive land war goes on [est. to the end of 1940:
    // the invasion was for 1941 or 1942].
    // Its war's day with it: in a free game it follows as long after the war's start as the armistice did, not the day the
    // army stands at full weight, which would hold France on its line however Germany struck.
    { by: "france", against: ["germany"], began: "1939-09-03", from: "1940-06-26", until: "1940-12-31", aim: {} },
    { by: "germany", against: ["yugoslavia", "greece"], from: "1941-04-06", until: "1941-06-01" },
    { by: "germany", against: ["ussr"], from: "1941-06-22", until: "1941-12-05" },
    // Japan's southern operation: of the army's 51 divisions on 7 December 1941, ten went to the Southern Army – the 14th
    // Army's 16th and 48th for the Philippines, the 15th's 33rd and 55th for Thailand and Burma, the 16th's 2nd for the
    // Indies, the 25th's Imperial Guard, 5th, 18th and 56th for Malaya, and the 21st – while 21 held China and 13 Manchuria
    // (Demobilization Bureau, Organization and Disposition of Japanese Army, 7 December 1941, compiled 14 January 1952,
    // globalsecurity.org/military/world/japan/ija-orbat-411207.htm). Its first phase ended with Corregidor's surrender on
    // 6 May 1942 (en.wikipedia.org/wiki/Battle_of_Corregidor). Its landings draw on that share (engine/fronts.ts landingAt).
    { by: "japan", against: ["usa", "uk", "netherlands"], began: "1941-12-07", until: "1942-05-06", share: 10 / 51 },
  ],
  "1950": [
    // The Great Naktong Offensive, 1–15 September 1950: North Korea threw its 13 divisions at the Pusan perimeter, some
    // 97,850 men on 1 September, a third of them raw recruits and conscripts from the South
    // (en.wikipedia.org/wiki/Great_Naktong_Offensive, oldid 1377576563; /Battle_of_the_Pusan_Perimeter, oldid 1390080928;
    // both after Appleman, South to the Naktong, 1998, pp. 392–393), against about 6,500 infantry at Incheon and Seoul when
    // X Corps landed on the 15th (/Battle_of_Inchon, oldid 1389317086): the axis's share is the perimeter's of the two. The
    // divisions forming in the North had no trained men yet and hold no post. EFFORTS ends a plan on its day or with its
    // objective taken, not when its army is cut off or broken, so it ends with the offensive's day.
    {
      by: "north-korea",
      against: ["south-korea", "usa"],
      began: "1950-06-25",
      from: "1950-09-01",
      until: "1950-09-15",
      through: { regions: ["kr-busan", "kr-ulsan", "kr-daegu", "kr-south-gyeongsang"], share: 97.85 / (97.85 + 6.5), historical: true, objective: ["kr-busan"] },
      historical: true,
    },
  ],
};

/**
 * The general staffs' offensives of a date by a country that did not begin its war: the side that began one presses from
 * its start (engine/formations.ts lineAbroad), the other holds – unless its staff attacks, as France's did on Joffre's
 * plans and Russia's to draw the German weight off France. In an offensive the staff sends its formations in at the
 * era's odds (engine/doctrine.ts attackThreshold); between them it holds, attacking only where the odds are plain.
 * Infobox dates of en.wikipedia.org/wiki/<page>.
 */
export const OFFENSIVES: Partial<Record<ScenarioId, EffortSeed[]>> = {
  "1914": [
    // Plan XVII and the Battle of the Frontiers (7 August – 6 September), the Marne (5–12 September) and the Race to the
    // Sea (17 September – 19 October): /Battle_of_the_Frontiers, /First_Battle_of_the_Marne, /Race_to_the_Sea.
    { by: "france", against: ["germany"], began: "1914-08-03", from: "1914-08-07", until: "1914-10-19" },
    // Joffre's offensives of 1915: First Champagne (20 December 1914 – 17 March 1915), Second Artois (9 May – 18 June),
    // Second Champagne (25 September – 6 November): /First_Battle_of_Champagne, /Second_Battle_of_Artois, /Second_Battle_of_Champagne.
    { by: "france", against: ["germany"], began: "1914-08-03", from: "1914-12-20", until: "1915-03-17" },
    { by: "france", against: ["germany"], began: "1914-08-03", from: "1915-05-09", until: "1915-06-18" },
    { by: "france", against: ["germany"], began: "1914-08-03", from: "1915-09-25", until: "1915-11-06" },
    // The Somme (1 July – 18 November 1916) and the counter-offensives at Verdun from Douaumont (24 October) to the battle's
    // end on 18 December: /Battle_of_the_Somme, /Battle_of_Verdun.
    { by: "france", against: ["germany"], began: "1914-08-03", from: "1916-07-01", until: "1916-12-18" },
    // The Nivelle Offensive (16 April – 9 May 1917): /Nivelle_Offensive.
    { by: "france", against: ["germany"], began: "1914-08-03", from: "1917-04-16", until: "1917-05-09" },
    // The counter-offensive on the Marne from 18 July 1918 and the Hundred Days (8 August – 11 November):
    // /Second_Battle_of_the_Marne, /Hundred_Days_Offensive.
    { by: "france", against: ["germany"], began: "1914-08-03", from: "1918-07-18", until: "1918-11-11" },
    // Belgium's Flanders offensive: Fifth Ypres (28 September – 2 October 1918), Courtrai (14–19 October), on to the
    // armistice: /Fifth_Battle_of_Ypres, /Battle_of_Courtrai_(1918).
    { by: "belgium", against: ["germany"], began: "1914-08-04", from: "1918-09-28", until: "1918-11-11" },
    // Russia's invasion of East Prussia (17 August – 14 September 1914), in its pledge to strike Germany while France
    // bore the German weight; the Battle of Galicia (23 August – 11 September): /Russian_invasion_of_East_Prussia_(1914), /Battle_of_Galicia.
    { by: "russia", against: ["germany"], began: "1914-08-01", from: "1914-08-17", until: "1914-09-14" },
    { by: "russia", against: ["austria-hungary"], began: "1914-08-06", from: "1914-08-23", until: "1914-09-11" },
    // Lake Naroch (18–30 March 1916), to relieve Verdun; the Brusilov Offensive (4 June – 20 September 1916); the Kerensky
    // Offensive (1–19 July 1917): /Lake_Naroch_offensive, /Brusilov_offensive, /Kerensky_offensive.
    { by: "russia", against: ["germany"], began: "1914-08-01", from: "1916-03-18", until: "1916-03-30" },
    { by: "russia", against: ["austria-hungary"], began: "1914-08-06", from: "1916-06-04", until: "1916-09-20" },
    { by: "russia", against: ["austria-hungary", "germany"], began: "1914-08-01", from: "1917-07-01", until: "1917-07-19" },
    // Serbia's counter-attack on the Kolubara (2–15 December 1914): /Battle_of_Kolubara.
    { by: "serbia", against: ["austria-hungary"], began: "1914-07-28", from: "1914-12-02", until: "1914-12-15" },
  ],
  "1939": [
    // France's Saar Offensive (7 September – 16 October 1939), to draw German divisions off Poland: eleven divisions on a
    // 32 km front near Saarbrücken went "as far as 8 km" in some areas; the Supreme War Council halted all offensive
    // actions on 12 September and Gamelin's troops stopped "not closer than 1 kilometre" from the Siegfried Line
    // (en.wikipedia.org/wiki/Saar_Offensive, oldid 1370826525; /Phoney_War, oldid 1383733534). Its aim: 32 km by 8 km of
    // the map's 2,760 km² Saarland, 9% [est.].
    { by: "france", against: ["germany"], began: "1939-09-03", from: "1939-09-07", until: "1939-10-16", aim: { "de-saarland": 9 } },
  ],
};

/** The day the first war still on between `tag` and any of `enemies` began. */
function warWith(wars: GameState["wars"], tag: string, enemies: readonly string[]): string | undefined {
  let since: string | undefined;
  for (const w of wars) {
    const other = w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : null;
    if (other?.some((t) => enemies.includes(t)) && (!since || w.since < since)) since = w.since;
  }
  return since;
}

/**
 * The enemies a country's staff puts its weight against in a turn from `date` to `end`, if its date's plan holds in it: a
 * campaign that opens within the turn weighs from its start, as the staff struck on its day (Fall Gelb on 10 May 1940 in
 * a month's turn from 1 May). A historical game keeps history's days. A free one keeps none: a plan the war opened with
 * holds from the war's start; a campaign opened in a war under way waits until the army stands at full weight
 * (`readyMonths`, the era's mobilisation, engine/warMeans.ts) and the season on that front allows (`climate`, its front's
 * climate: engine/season.ts – no season holds it back without one); each runs its course as long as it ran in history.
 */
export function effortOf(
  state: Pick<GameState, "wars"> & Partial<Pick<GameState, "scenarioId" | "mode">>,
  tag: string,
  date: string,
  end = date,
  readyMonths = 0,
  climate?: (enemies: readonly string[]) => FrontClimate | undefined,
): string[] | undefined {
  return planOf(state, tag, date, end, readyMonths, climate)?.against;
}

/** The staff's plan of the date that holds for `tag` in a turn (`effortOf`), its axis with it. */
export function planOf(
  state: Pick<GameState, "wars"> & Partial<Pick<GameState, "scenarioId" | "mode">>,
  tag: string,
  date: string,
  end = date,
  readyMonths = 0,
  climate?: (enemies: readonly string[]) => FrontClimate | undefined,
): EffortSeed | undefined {
  const seeds = state.scenarioId ? EFFORTS[state.scenarioId] : undefined;
  return seeds ? openIn(seeds, state, tag, date, end, readyMonths, climate)[0] : undefined;
}

/**
 * The enemies a country's staff attacks in a turn from `date` to `end` by its offensives of the date (`OFFENSIVES`), the
 * days reckoned as `effortOf` reckons them.
 */
export function pressOf(
  state: Pick<GameState, "wars"> & Partial<Pick<GameState, "scenarioId" | "mode">>,
  tag: string,
  date: string,
  end = date,
  readyMonths = 0,
  climate?: (enemies: readonly string[]) => FrontClimate | undefined,
): string[] {
  const seeds = state.scenarioId ? OFFENSIVES[state.scenarioId] : undefined;
  return seeds ? openIn(seeds, state, tag, date, end, readyMonths, climate).flatMap((e) => e.against) : [];
}

/**
 * What a country's plan of the date (`planOf`) lets its staff take of `enemies`' land while it holds (`EffortSeed.aim`):
 * none for a defensive land war; no limit where the plan sets no aim or is against others.
 */
export function planAimOf(
  state: Pick<GameState, "wars"> & Partial<Pick<GameState, "scenarioId" | "mode" | "regions">>,
  tag: string,
  enemies: readonly string[],
  date: string,
  end = date,
  readyMonths = 0,
  climate?: (enemies: readonly string[]) => FrontClimate | undefined,
): Record<string, number> | undefined {
  const plan = planOf(state, tag, date, end, readyMonths, climate);
  return plan?.aim && plan.against.some((t) => enemies.includes(t)) ? plan.aim : undefined;
}

/**
 * What a country's limited offensives against `enemies` aim at in a turn (`EffortSeed.aim`): the provinces its staff
 * attacks and the share of each it stops at; none when it runs no offensive against them, or one without an aim.
 */
export function aimOf(
  state: Pick<GameState, "wars"> & Partial<Pick<GameState, "scenarioId" | "mode">>,
  tag: string,
  enemies: readonly string[],
  date: string,
  end = date,
  readyMonths = 0,
  climate?: (enemies: readonly string[]) => FrontClimate | undefined,
): Record<string, number> | undefined {
  const seeds = state.scenarioId ? OFFENSIVES[state.scenarioId] : undefined;
  const open = seeds ? openIn(seeds, state, tag, date, end, readyMonths, climate).filter((e) => e.against.some((t) => enemies.includes(t))) : [];
  if (!open.length || open.some((e) => !e.aim)) return undefined;
  return Object.assign({}, ...open.map((e) => e.aim));
}

/** The plans of `seeds` that hold for `tag` in a turn from `date` to `end`, in their order (`effortOf`). */
function openIn(
  seeds: readonly EffortSeed[],
  state: Pick<GameState, "wars"> & Partial<Pick<GameState, "mode" | "regions">>,
  tag: string,
  date: string,
  end: string,
  readyMonths: number,
  climate?: (enemies: readonly string[]) => FrontClimate | undefined,
): EffortSeed[] {
  // An axis spent before its plan – on its day (`through.until`) or once its objective is taken (`through.objective`) –
  // leaves the plan's weight on its fronts without it.
  const taken = (e: EffortSeed) => Boolean(e.through?.objective?.length && e.through.objective.every((id) => state.regions?.[id]?.controller === e.by));
  const spent = (e: EffortSeed, until?: string) => ((e.through?.until && until !== undefined && date > until) || taken(e) ? { ...e, through: undefined } : e);
  // A plan that waits for the enemy's blow ends once it falls (`EffortSeed.guards`): a war of the enemy's on a country it
  // guards, or the enemy holding a province of its own.
  const struck = (e: EffortSeed) =>
    e.guards !== undefined &&
    (e.guards.some((g) => warWith(state.wars, g, e.against) !== undefined) || Object.values(state.regions ?? {}).some((r) => r.owner === e.by && e.against.includes(r.controller)));
  if (state.mode === "historical") return seeds.filter((e) => e.by === tag && date <= e.until && (!e.from || end > e.from || date >= e.from) && !struck(e)).map((e) => spent(e, e.through?.until));
  const out: EffortSeed[] = [];
  for (const e of seeds) {
    if (e.by !== tag || struck(e) || e.historical) continue;
    const since = warWith(state.wars, tag, e.against);
    if (!since) continue;
    // A campaign opened in a war under way waits for the army at full weight, and for as long into the war as history's
    // came when its war's day is known (`began` with `from`): Joffre's offensives followed one another, not all at once.
    const after = Math.max(readyMonths * 30.44, e.from && e.began ? daysBetween(e.began, e.from) : 0);
    const opens = e.from ? seasonOpens(addDays(since, after), climate?.(e.against)) : since;
    const closes = addDays(opens, daysBetween(e.from ?? e.began ?? e.until, e.until));
    const axisEnds = e.through?.until ? addDays(opens, daysBetween(e.from ?? e.began ?? e.until, e.through.until)) : undefined;
    const free = e.sectors ? { ...e, sectors: undefined } : e;
    if (end > opens && date <= closes) out.push(free.through?.historical ? { ...free, through: undefined } : spent(free, axisEnds));
  }
  return out;
}
