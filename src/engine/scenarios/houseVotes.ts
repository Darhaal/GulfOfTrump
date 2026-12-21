import type { ScenarioId } from "../types";

/**
 * The last election of the house before each start date, where the date's table of elections (regimes.ts) does not give
 * the house's next one: a president elected apart from the house (France's Assembly, Russia's Duma, South Korea's
 * National Assembly), or a parliament the table does not list. With no vote of its own on record, a game counts the
 * house's next election a term after this one (engine/parliament.ts withElectionDay) and caps the game master's day
 * there. The countries the player does not lead count it the same way (engine/abroad.ts schedule). A second day is the
 * next election where the term would not find it: a house that sat longer than its term (Brazil's constituent of 1945),
 * or one whose next vote fell later in the year than its last (Iraq's of 2010, elected on 7 March, its successor on
 * 30 April 2014); or the day a law in force on the start date extended the house to (Lebanon's of 1972, to 30 June 1980
 * by the law of 1978 – not its civil war's later extensions). "suspended" where that law kept the house with no end
 * (Angola's of 1992, by Law 18/96): the game begins with elections suspended by law (engine/parliament.ts
 * electoralAtStart), and a country the player does not lead counts it overdue – the war pause (engine/abroad.ts) holds it
 * while a war is fought on its soil, and it votes soon after the peace. Never a later vote's day the law on the start
 * date did not set: that is hindsight, and it would let the game master put the vote off with no law. The day is the vote's last, the
 * second round where there were two; where the source gives only the month, its first day.
 *
 * Not listed for want of a house elected and sitting on the date, or of a dated source: Persia 1914; Paraguay, Liberia,
 * Siam and Lithuania 1933; Pakistan, Indonesia and Iran 1950; Iran and Morocco 1957; the Congo 1964; Jordan 1973 and 1979;
 * Yugoslavia 1991; Azerbaijan 1999; Yemen and Rojava 2014; Yemen, Libya and the SDF 2022.
 */
export const HOUSE_VOTES: Partial<Record<ScenarioId, Record<string, readonly [last: string, next?: string]>>> = {
  "1914": {
    "austria-hungary": ["1911-07-01"], // https://en.wikipedia.org/wiki/1911_Cisleithanian_legislative_election – the Imperial Council, "in June and July 1911"
    russia: ["1912-09-01"], // https://en.wikipedia.org/wiki/1912_Russian_legislative_election – the fourth Duma, "in September 1912"
    bulgaria: ["1914-02-23"], // https://en.wikipedia.org/wiki/1914_Bulgarian_parliamentary_election
    romania: ["1914-05-28"], // https://en.wikipedia.org/wiki/1914_Romanian_general_election – "between 18 and 28 May 1914"
    montenegro: ["1914-01-11"], // https://en.wikipedia.org/wiki/1914_Montenegrin_parliamentary_election
    spain: ["1914-03-08"], // https://en.wikipedia.org/wiki/1914_Spanish_general_election – the Congress of Deputies
  },
  "1933": {
    chile: ["1932-10-30"], // https://en.wikipedia.org/wiki/1932_Chilean_general_election
    colombia: ["1931-05-10"], // https://en.wikipedia.org/wiki/1931_Colombian_parliamentary_election
    argentina: ["1931-11-08"], // https://en.wikipedia.org/wiki/1931_Argentine_general_election
    bulgaria: ["1931-06-21"], // https://en.wikipedia.org/wiki/1931_Bulgarian_parliamentary_election
  },
  "1939": {
    poland: ["1938-11-06"], // https://en.wikipedia.org/wiki/1938_Polish_parliamentary_election – the Sejm (the Senate a week later)
    hungary: ["1939-05-29"], // https://en.wikipedia.org/wiki/1939_Hungarian_parliamentary_election
    yugoslavia: ["1938-12-11"], // https://en.wikipedia.org/wiki/1938_Yugoslavian_parliamentary_election
  },
  "1950": {
    brazil: ["1945-12-02", "1950-10-03"], // https://en.wikipedia.org/wiki/1945_Brazilian_general_election, https://en.wikipedia.org/wiki/1950_Brazilian_general_election
    "south-korea": ["1950-05-30"], // https://en.wikipedia.org/wiki/1950_South_Korean_legislative_election
    argentina: ["1948-03-07"], // https://en.wikipedia.org/wiki/1948_Argentine_legislative_election; sat to 1952 by the constitution of 1949 (HOUSE_TERM) – the vote of November 1951 was brought forward after the start date
    burma: ["1947-04-09"], // https://en.wikipedia.org/wiki/1947_Burmese_general_election
    laos: ["1947-08-24"], // https://en.wikipedia.org/wiki/1947_Laotian_parliamentary_election
    cambodia: ["1947-12-21"], // https://en.wikipedia.org/wiki/1947_Cambodian_general_election
    egypt: ["1950-01-10"], // https://en.wikipedia.org/wiki/1950_Egyptian_parliamentary_election – the second round
    jordan: ["1950-04-11"], // https://en.wikipedia.org/wiki/1950_Jordanian_general_election
    iraq: ["1948-06-15"], // https://en.wikipedia.org/wiki/1948_Iraqi_parliamentary_election
  },
  "1957": {
    brazil: ["1954-10-03"], // https://en.wikipedia.org/wiki/1954_Brazilian_legislative_election
    "south-korea": ["1954-05-20"], // https://en.wikipedia.org/wiki/1954_South_Korean_legislative_election
    indonesia: ["1955-09-29"], // https://en.wikipedia.org/wiki/1955_Indonesian_legislative_election
    laos: ["1955-12-25"], // https://en.wikipedia.org/wiki/1955_Laotian_parliamentary_election
    cambodia: ["1955-06-09"], // https://en.wikipedia.org/wiki/1955_Cambodian_general_election
    "south-vietnam": ["1956-03-04"], // https://en.wikipedia.org/wiki/1956_South_Vietnamese_Constitutional_Assembly_election
    jordan: ["1956-10-21"], // https://en.wikipedia.org/wiki/1956_Jordanian_general_election
    iraq: ["1954-09-12"], // https://en.wikipedia.org/wiki/September_1954_Iraqi_parliamentary_election
    lebanon: ["1957-06-23"], // https://en.wikipedia.org/wiki/1957_Lebanese_general_election
    syria: ["1954-10-05"], // https://en.wikipedia.org/wiki/1954_Syrian_parliamentary_election
    libya: ["1956-01-07"], // https://en.wikipedia.org/wiki/1956_Libyan_general_election
    tunisia: ["1956-03-25"], // https://en.wikipedia.org/wiki/1956_Tunisian_Constituent_Assembly_election
    rhodesia: ["1954-01-27"], // https://en.wikipedia.org/wiki/1954_Southern_Rhodesian_general_election
  },
  "1964": {
    france: ["1962-11-25"], // https://en.wikipedia.org/wiki/1962_French_legislative_election
    "south-korea": ["1963-11-26"], // https://en.wikipedia.org/wiki/1963_South_Korean_legislative_election
    laos: ["1960-04-24"], // https://en.wikipedia.org/wiki/1960_Laotian_parliamentary_election
    cambodia: ["1962-06-10"], // https://en.wikipedia.org/wiki/1962_Cambodian_general_election
  },
  "1973": {
    france: ["1973-03-11"], // https://en.wikipedia.org/wiki/1973_French_legislative_election
    "south-korea": ["1973-02-27"], // https://en.wikipedia.org/wiki/1973_South_Korean_legislative_election
    argentina: ["1973-03-11"], // https://en.wikipedia.org/wiki/March_1973_Argentine_general_election
    morocco: ["1970-08-21"], // https://en.wikipedia.org/wiki/1970_Moroccan_general_election
    "south-vietnam": ["1971-08-29"], // https://en.wikipedia.org/wiki/1971_South_Vietnamese_parliamentary_election
    laos: ["1972-01-02"], // https://en.wikipedia.org/wiki/1972_Laotian_parliamentary_election
    kuwait: ["1971-01-23"], // https://en.wikipedia.org/wiki/1971_Kuwaiti_general_election
  },
  "1979": {
    france: ["1978-03-19"], // https://en.wikipedia.org/wiki/1978_French_legislative_election
    "sri-lanka": ["1977-07-21"], // https://en.wikipedia.org/wiki/1977_Sri_Lankan_parliamentary_election
    nigeria: ["1979-07-14"], // https://en.wikipedia.org/wiki/1979_Nigerian_parliamentary_election
    egypt: ["1979-06-14"], // https://en.wikipedia.org/wiki/1979_Egyptian_parliamentary_election
    morocco: ["1977-06-03"], // https://en.wikipedia.org/wiki/1977_Moroccan_general_election
    lebanon: ["1972-04-30", "1980-06-30"], // https://en.wikipedia.org/wiki/1972_Lebanese_general_election; the term as the law stood on the start date: "3/78 dated February 20, 1978 extended Parliament's term until June 30, 1980" (https://monthlymagazine.com/article/1248/precedents-in-term-extension-of-parliament--16-years-and-6-months; the first extension: https://monthlymagazine.com/article/920/january--first-extension-of-the-1972-parliament-cabinet-requests-extension-and-the-mps-approve-it) – the next, 14/80, came on 2 June 1980
  },
  "1991": {
    france: ["1988-06-12"], // https://en.wikipedia.org/wiki/1988_French_legislative_election
    russia: ["1990-03-18"], // https://en.wikipedia.org/wiki/1990_Russian_Supreme_Soviet_election – "the second round on 14, 17 and 18 March"
    ukraine: ["1990-03-18"], // https://en.wikipedia.org/wiki/1990_Ukrainian_Supreme_Soviet_election
    georgia: ["1990-11-11"], // https://en.wikipedia.org/wiki/1990_Georgian_Supreme_Soviet_election
    armenia: ["1990-07-15"], // https://en.wikipedia.org/wiki/1990_Armenian_Supreme_Soviet_election
    azerbaijan: ["1990-10-14"], // https://en.wikipedia.org/wiki/1990_Azerbaijani_Supreme_Soviet_election
    moldova: ["1990-03-01"], // https://en.wikipedia.org/wiki/1990_Moldavian_Supreme_Soviet_election – "in February and March 1990"
    kyrgyzstan: ["1990-04-07"], // https://en.wikipedia.org/wiki/1990_Kirghiz_Supreme_Soviet_election
    tajikistan: ["1990-02-25"], // https://en.wikipedia.org/wiki/1990_Tajik_Supreme_Soviet_election
    kazakhstan: ["1990-03-25"], // https://en.wikipedia.org/wiki/1990_Kazakh_Supreme_Soviet_election
    ussr: ["1989-03-26"], // https://en.wikipedia.org/wiki/1989_Soviet_Union_legislative_election – the Congress of People's Deputies (run-offs to May)
    ethiopia: ["1987-06-14"], // https://en.wikipedia.org/wiki/1987_Ethiopian_general_election
  },
  "1999": {
    france: ["1997-06-01"], // https://en.wikipedia.org/wiki/1997_French_legislative_election
    "south-korea": ["1996-04-11"], // https://museum.nec.go.kr/eng/eexh/eexh_1996_04_11.html, the infobox of https://en.wikipedia.org/wiki/1996_South_Korean_legislative_election
    taiwan: ["1998-12-05"], // https://en.wikipedia.org/wiki/1998_Taiwanese_legislative_election
    georgia: ["1995-11-19"], // https://en.wikipedia.org/wiki/1995_Georgian_parliamentary_election
    colombia: ["1998-03-08"], // https://en.wikipedia.org/wiki/1998_Colombian_parliamentary_election
    "sri-lanka": ["1994-08-16"], // https://en.wikipedia.org/wiki/1994_Sri_Lankan_parliamentary_election
    russia: ["1995-12-17"], // https://en.wikipedia.org/wiki/1995_Russian_legislative_election
    ukraine: ["1998-03-29"], // https://en.wikipedia.org/wiki/1998_Ukrainian_parliamentary_election
    belarus: ["1995-12-10"], // https://en.wikipedia.org/wiki/1995_Belarusian_parliamentary_election – "further rounds of voting were required on 28 May, 29 November and 10 December"
    uganda: ["1996-06-27"], // https://en.wikipedia.org/wiki/1996_Ugandan_parliamentary_election
    armenia: ["1995-07-29"], // https://en.wikipedia.org/wiki/1995_Armenian_parliamentary_election
    angola: ["1992-09-30", "suspended"], // https://en.wikipedia.org/wiki/1992_Angolan_general_election; Law 18/96 of 13 November 1996 kept the house until new organs were sworn in, an extension with no end: elections suspended by law (https://www.refworld.org/docid/3ae6aa2030.html)
    "sierra-leone": ["1996-02-27"], // https://en.wikipedia.org/wiki/1996_Sierra_Leonean_general_election
    yugoslavia: ["1996-11-03"], // https://en.wikipedia.org/wiki/1996_Yugoslavian_parliamentary_election
    montenegro: ["1998-05-31"], // https://en.wikipedia.org/wiki/1998_Montenegrin_parliamentary_election
    "bosnia-and-herzegovina": ["1998-09-13"], // https://en.wikipedia.org/wiki/1998_Bosnian_general_election
    abkhazia: ["1996-12-07"], // https://en.wikipedia.org/wiki/1996_Abkhazian_parliamentary_election
    chechnya: ["1997-01-27"], // https://en.wikipedia.org/wiki/1997_Chechen_general_election
  },
  "2014": {
    france: ["2012-06-17"], // https://en.wikipedia.org/wiki/2012_French_legislative_election
    "south-korea": ["2012-04-11"], // https://en.wikipedia.org/wiki/2012_South_Korean_legislative_election
    ukraine: ["2012-10-28"], // https://en.wikipedia.org/wiki/2012_Ukrainian_parliamentary_election
    russia: ["2011-12-04"], // https://en.wikipedia.org/wiki/2011_Russian_legislative_election
    belarus: ["2012-09-23"], // https://en.wikipedia.org/wiki/2012_Belarusian_parliamentary_election
    kazakhstan: ["2012-01-15"], // https://en.wikipedia.org/wiki/2012_Kazakh_legislative_election
    iraq: ["2010-03-07", "2014-04-30"], // https://en.wikipedia.org/wiki/2010_Iraqi_parliamentary_election; the next fixed in November 2013, ahead of the start date – "Iraq Amends Its Electoral Law and Is Ready for Parliamentary Elections in April 2014, historiae, 4 November 2013" (a reference of https://en.wikipedia.org/wiki/2014_Iraqi_parliamentary_election), the vice-president's decree "specifying April 30, 2014", confirming parliament's decision (AFP: https://gulfnews.com/world/mena/iraq-announces-parliamentary-polls-for-april-30-1.1251160)
  },
  "2022": {
    ukraine: ["2019-07-21"], // https://en.wikipedia.org/wiki/2019_Ukrainian_parliamentary_election
    france: ["2017-06-18"], // https://en.wikipedia.org/wiki/2017_French_legislative_election
    turkey: ["2018-06-24"], // https://en.wikipedia.org/wiki/2018_Turkish_general_election
    "south-korea": ["2020-04-15"], // https://en.wikipedia.org/wiki/2020_South_Korean_legislative_election
    russia: ["2021-09-19"], // https://en.wikipedia.org/wiki/2021_Russian_legislative_election
    belarus: ["2019-11-17"], // https://en.wikipedia.org/wiki/2019_Belarusian_parliamentary_election
    kazakhstan: ["2021-01-10"], // https://en.wikipedia.org/wiki/2021_Kazakh_legislative_election
    ethiopia: ["2021-06-21"], // https://en.wikipedia.org/wiki/2021_Ethiopian_general_election – 21 June (30 September in some regions)
    tigray: ["2020-09-09"], // https://en.wikipedia.org/wiki/2020_Tigray_regional_election
  },
};
