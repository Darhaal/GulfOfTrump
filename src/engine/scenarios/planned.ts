import type { ScenarioId } from "../types";

/**
 * How planned each economy was on a date, 0–1, where it was planned at all:
 * 1 is a Soviet-type plan – state industry and trade, prices set by the
 * planners – and the part of that held by the plan where a reform had freed
 * the rest. Everyone else ran a market (0). The game moves these from the
 * start (engine/plan.ts): a government's market course, a union's economic
 * reform, the player's economic law, a union's heirs taking its plan.
 *
 * Sources, broadly: Kornai, The Socialist System (1992); Lavigne, The Economics
 * of Transition (1999) for the reforms' dates; the IMF's and the World Bank's
 * country reports for the later dates.
 */
export const PLANNED_START: Record<ScenarioId, Record<string, number>> = {
  "1914": {},
  "1933": {
    ussr: 1,
    // The New Turn of 1932 eased collectivisation; the state still held trade.
    mongolia: 0.6,
    // The Jiangxi Soviet: land redistributed, the soviet's trade and its own money.
    "chinese-soviet-republic": 0.5,
  },
  "1939": {
    ussr: 1,
    mongolia: 0.8,
    // The Price Stop decree of 26 November 1936 and the Four-Year Plan held prices until Erhard freed them in June 1948.
    germany: 0.3,
  },
  "1950": {
    ussr: 1,
    "north-korea": 1,
    mongolia: 1,
    czechoslovakia: 1,
    hungary: 1,
    bulgaria: 1,
    // The Six-Year Plan from 1950; the peasants still farmed their own land.
    poland: 0.9,
    romania: 0.9,
    albania: 0.9,
    // The people's own enterprises made most of industry; a private sector and the open HO shops beside them.
    "east-germany": 0.8,
    // The Soviet-type Five-Year Plan of 1947, the self-management law of June 1950.
    yugoslavia: 0.8,
    // New Democracy: the state held the heights, private trade and farming the rest until 1953–56.
    china: 0.4,
    "viet-minh": 0.3,
  },
  "1957": {
    ussr: 1,
    china: 1,
    "north-korea": 1,
    mongolia: 1,
    "east-germany": 1,
    czechoslovakia: 1,
    romania: 1,
    bulgaria: 1,
    albania: 1,
    // The compulsory deliveries ended in 1957; the plan otherwise held.
    hungary: 0.9,
    // October 1956: most collective farms broke up.
    poland: 0.8,
    // Land reform done, the socialist transformation of industry and trade begun in 1958.
    "north-vietnam": 0.8,
    // Workers' self-management and a market for goods since 1952.
    yugoslavia: 0.5,
  },
  "1964": {
    ussr: 1,
    china: 1,
    "north-korea": 1,
    "north-vietnam": 1,
    mongolia: 1,
    czechoslovakia: 1,
    hungary: 1,
    romania: 1,
    bulgaria: 1,
    albania: 1,
    // Nationalised in 1960–63 and planned by JUCEPLAN.
    cuba: 1,
    // The New Economic System of 1963.
    "east-germany": 0.9,
    poland: 0.9,
    // The Burmese Way to Socialism nationalised industry and trade in 1963–64.
    burma: 0.6,
    // The socialist laws of July 1961 and the first Five-Year Plan.
    egypt: 0.5,
    yugoslavia: 0.5,
    // Banks, insurance and the large firms nationalised in July 1964.
    iraq: 0.3,
  },
  "1973": {
    ussr: 1,
    china: 1,
    "north-korea": 1,
    "north-vietnam": 1,
    mongolia: 1,
    cuba: 1,
    "east-germany": 1,
    poland: 1,
    czechoslovakia: 1,
    romania: 1,
    bulgaria: 1,
    albania: 1,
    burma: 0.8,
    "south-yemen": 0.8,
    // The New Economic Mechanism of 1968 freed part of the prices.
    hungary: 0.7,
    // State industry and the oil nationalised in 1971.
    algeria: 0.5,
    // Siad Barre's "scientific socialism" from 1970.
    somalia: 0.5,
    egypt: 0.4,
    syria: 0.4,
    iraq: 0.4,
    // The Arusha Declaration's nationalisations of 1967 and the ujamaa villages.
    tanzania: 0.4,
    yugoslavia: 0.4,
    libya: 0.3,
  },
  "1979": {
    ussr: 1,
    "north-korea": 1,
    mongolia: 1,
    cuba: 1,
    vietnam: 1,
    laos: 1,
    cambodia: 1,
    "east-germany": 1,
    poland: 1,
    czechoslovakia: 1,
    romania: 1,
    bulgaria: 1,
    albania: 1,
    // Reform began in December 1978 with the farms; industry and prices were still planned.
    china: 0.9,
    "south-yemen": 0.9,
    hungary: 0.7,
    burma: 0.7,
    // The Derg nationalised land and industry in 1975; FRELIMO and the MPLA planned after 1975.
    ethiopia: 0.7,
    mozambique: 0.7,
    angola: 0.7,
    // The people's committees took over firms and shops in 1978.
    libya: 0.6,
    algeria: 0.5,
    afghanistan: 0.5,
    syria: 0.4,
    iraq: 0.4,
    somalia: 0.4,
    tanzania: 0.4,
    yugoslavia: 0.4,
    nicaragua: 0.3,
  },
  "1991": {
    // Pavlov's price rise of April 1991 raised the planned prices, it did not free them.
    ussr: 1,
    russia: 1,
    ukraine: 1,
    byelarus: 1,
    kazakhstan: 1,
    estonia: 1,
    latvia: 1,
    lithuania: 1,
    georgia: 1,
    armenia: 1,
    azerbaijan: 1,
    moldova: 1,
    uzbekistan: 1,
    turkmenistan: 1,
    kyrgyzstan: 1,
    tajikistan: 1,
    "north-korea": 1,
    cuba: 1,
    albania: 0.8,
    // Prices freed from January 1991.
    mongolia: 0.6,
    // Dual-track prices: most consumer goods at market prices, much of industry still on the plan.
    china: 0.5,
    // Prices freed in stages, November 1990 and April 1991.
    romania: 0.5,
    angola: 0.5,
    libya: 0.5,
    laos: 0.4,
    mozambique: 0.4,
    syria: 0.4,
    iraq: 0.4,
    // Đổi Mới: prices freed in March 1989.
    vietnam: 0.3,
    cambodia: 0.3,
    afghanistan: 0.3,
    ethiopia: 0.3,
    myanmar: 0.3,
    // Marković's programme of January 1990 freed most prices; the republics shared it.
    yugoslavia: 0.3,
    slovenia: 0.3,
    croatia: 0.3,
    serbia: 0.3,
    "bosnia-and-herzegovina": 0.3,
    macedonia: 0.3,
    montenegro: 0.3,
    // Prices freed in February 1991.
    bulgaria: 0.3,
    // Prices freed in January 1991.
    czechoslovakia: 0.2,
    hungary: 0.2,
    // The Balcerowicz plan of January 1990.
    poland: 0.1,
  },
  "1999": {
    "north-korea": 0.9,
    cuba: 0.8,
    turkmenistan: 0.6,
    // Lukashenko kept the state's firms and prices; Karimov the cotton orders and the currency.
    belarus: 0.5,
    uzbekistan: 0.5,
    china: 0.4,
    libya: 0.4,
    iraq: 0.4,
    vietnam: 0.3,
    laos: 0.3,
  },
  "2014": {
    // The markets that grew after the famine of the 1990s.
    "north-korea": 0.9,
    cuba: 0.8,
    turkmenistan: 0.5,
    belarus: 0.4,
    uzbekistan: 0.4,
    china: 0.4,
    vietnam: 0.3,
    laos: 0.3,
    // Price controls from 2003 and the nationalisations of 2007–10.
    venezuela: 0.3,
  },
  "2022": {
    "north-korea": 0.9,
    // The Tarea Ordenamiento of 2021 and the private small firms allowed that year.
    cuba: 0.7,
    turkmenistan: 0.5,
    belarus: 0.4,
    china: 0.4,
    vietnam: 0.3,
    laos: 0.3,
    // Mirziyoyev freed the currency in 2017; the controls of 2003–18 dropped in Venezuela's dollarisation.
    uzbekistan: 0.2,
    venezuela: 0.2,
  },
};
