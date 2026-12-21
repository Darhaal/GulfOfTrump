/**
 * The central government's gross debt, domestic and external together, share of GDP, at the year-end before a date's
 * start (1913 for 28 June 1914, 1932, 1938, 1949, 1963): Reinhart and Rogoff's debt-to-GDP workbooks for "From Financial
 * Crash to Debt Crisis" (NBER Working Paper 15795, 2010; American Economic Review 2011), last updated 8 November 2010,
 * https://carmenreinhart.com/wp-content/uploads/2020/02/7_data.xls (Algeria to El Salvador), 18_data.xls (Finland to
 * Morocco), 19_data.xls (Myanmar to Switzerland) and 20_data.xls (Taiwan to Zimbabwe), read 11 December 2026; each
 * figure with its workbook, sheet and year (the year before where the year itself is blank, as France's 1931). The
 * general government's where a sheet has no central series (Italy, the Netherlands, New Zealand, Iceland); Britain's is
 * net. Rounded to 0.01. Generated (scratchpad tool reinhart_match.py); do not edit by hand. A seed's own `debt`
 * (engine/economy.ts ECONOMY_SEEDS) stands before it – Britain's of 1933 and 1950 are the IMF's; a country neither gives
 * takes its era's. The workbooks split no debt into domestic and external for these years (engine/debtLine.ts
 * EXTERNAL_SHARE).
 */
import type { ScenarioId } from "../types";

export const START_DEBT: Partial<Record<ScenarioId, Readonly<Record<string, number>>>> = {
  "1914": {
    argentina: 0.23, // 7_data.xls Argentina, 1913
    australia: 0.37, // 7_data.xls Australia, 1913
    "austria-hungary": 0.63, // 7_data.xls Austria, 1913, the Hungary sheet gives the same
    belgium: 0.5, // 7_data.xls Belgium, 1913
    brazil: 0.58, // 7_data.xls Brazil, 1913
    canada: 0.19, // 7_data.xls Canada, 1913
    chile: 0.27, // 7_data.xls Chile, 1913
    colombia: 0.1, // 7_data.xls Colombia, 1913
    "costa-rica": 0.06, // 7_data.xls CostaRica, 1913
    denmark: 0.16, // 7_data.xls Denmark, 1913
    france: 0.66, // 18_data.xls France, 1913
    germany: 0.09, // 18_data.xls Germany, 1913
    greece: 1.12, // 18_data.xls Greece, 1913
    italy: 0.69, // 18_data.xls Italy, 1913, general government
    japan: 0.51, // 18_data.xls Japan, 1913
    mexico: 0.36, // 18_data.xls Mexico, 1913
    netherlands: 0.62, // 19_data.xls Netherlands, 1913, general government
    "new-zealand": 1.11, // 19_data.xls NewZealand, 1913, general government
    norway: 0.2, // 19_data.xls Norway, 1913
    ottoman: 0.79, // 20_data.xls Turkey, 1913
    peru: 0.1, // 19_data.xls Peru, 1913
    portugal: 0.51, // 19_data.xls Portugal, 1913
    russia: 0.49, // 19_data.xls Russia, 1913
    siam: 0.11, // 20_data.xls Thailand, 1913
    "south-africa": 0.74, // 19_data.xls SouthAfrica, 1913
    spain: 0.75, // 19_data.xls Spain, 1913
    sweden: 0.17, // 19_data.xls Sweden, 1913
    switzerland: 0.29, // 19_data.xls Switzerland, 1913
    uk: 0.26, // 20_data.xls UK, 1913, net
    uruguay: 0.55, // 20_data.xls Uruguay, 1913
    usa: 0.08, // 20_data.xls US, 1913
  },
  "1933": {
    argentina: 0.28, // 7_data.xls Argentina, 1932
    australia: 0.98, // 7_data.xls Australia, 1932
    austria: 0.3, // 7_data.xls Austria, 1932
    belgium: 0.77, // 7_data.xls Belgium, 1932
    bolivia: 1.7, // 7_data.xls Bolivia, 1932
    brazil: 0.74, // 7_data.xls Brazil, 1932
    bulgaria: 2.7, // 7_data.xls Bulgaria, 1932
    canada: 0.83, // 7_data.xls Canada, 1932
    chile: 2.08, // 7_data.xls Chile, 1932
    colombia: 0.19, // 7_data.xls Colombia, 1932
    "costa-rica": 0.1, // 7_data.xls CostaRica, 1932
    denmark: 0.25, // 7_data.xls Denmark, 1932
    "dominican-republic": 0.33, // 7_data.xls DominicanRepublic, 1932
    ecuador: 0.38, // 7_data.xls Ecuador, 1932
    egypt: 0.57, // 7_data.xls Egypt, 1932
    "el-salvador": 0.64, // 7_data.xls ElSalvador, 1932
    finland: 0.18, // 18_data.xls Finland, 1932
    france: 1.61, // 18_data.xls France, 1931
    germany: 0.24, // 18_data.xls Germany, 1932
    greece: 1.3, // 18_data.xls Greece, 1932
    honduras: 0.22, // 18_data.xls Honduras, 1932
    iceland: 0.28, // 18_data.xls Iceland, 1932, general government
    ireland: 0.24, // 18_data.xls Ireland, 1932
    italy: 0.9, // 18_data.xls Italy, 1932, general government
    japan: 0.56, // 18_data.xls Japan, 1932
    mexico: 0.38, // 18_data.xls Mexico, 1932
    netherlands: 1.01, // 19_data.xls Netherlands, 1932, general government
    "new-zealand": 2.37, // 19_data.xls NewZealand, 1932, general government
    nicaragua: 1.31, // 19_data.xls Nicaragua, 1932
    norway: 0.4, // 19_data.xls Norway, 1932
    panama: 0.72, // 19_data.xls Panama, 1932
    paraguay: 0.28, // 19_data.xls Paraguay, 1932
    peru: 0.33, // 19_data.xls Peru, 1932
    portugal: 0.48, // 19_data.xls Portugal, 1932
    "south-africa": 1.13, // 19_data.xls SouthAfrica, 1932
    spain: 0.63, // 19_data.xls Spain, 1932
    sweden: 0.24, // 19_data.xls Sweden, 1932
    switzerland: 0.26, // 19_data.xls Switzerland, 1932
    thailand: 0.1, // 20_data.xls Thailand, 1932
    turkey: 1.23, // 20_data.xls Turkey, 1932
    uruguay: 0.35, // 20_data.xls Uruguay, 1932
    usa: 0.33, // 20_data.xls US, 1932
    venezuela: 0.01, // 20_data.xls Venezuela, 1932
  },
  "1939": {
    argentina: 0.29, // 7_data.xls Argentina, 1938
    australia: 0.69, // 7_data.xls Australia, 1938
    belgium: 0.68, // 7_data.xls Belgium, 1938
    bolivia: 0.78, // 7_data.xls Bolivia, 1938
    brazil: 0.6, // 7_data.xls Brazil, 1938
    bulgaria: 1.57, // 7_data.xls Bulgaria, 1938
    canada: 0.64, // 7_data.xls Canada, 1938
    chile: 0.51, // 7_data.xls Chile, 1938
    colombia: 0.17, // 7_data.xls Colombia, 1938
    "costa-rica": 0.15, // 7_data.xls CostaRica, 1938
    denmark: 0.17, // 7_data.xls Denmark, 1938
    "dominican-republic": 0.19, // 7_data.xls DominicanRepublic, 1938
    ecuador: 0.16, // 7_data.xls Ecuador, 1938
    egypt: 0.51, // 7_data.xls Egypt, 1938
    "el-salvador": 0.26, // 7_data.xls ElSalvador, 1938
    finland: 0.1, // 18_data.xls Finland, 1938
    germany: 0.2, // 18_data.xls Germany, 1938
    greece: 0.92, // 18_data.xls Greece, 1938
    honduras: 0.49, // 18_data.xls Honduras, 1938
    iceland: 0.23, // 18_data.xls Iceland, 1938, general government
    ireland: 0.21, // 18_data.xls Ireland, 1938
    italy: 0.88, // 18_data.xls Italy, 1938, general government
    japan: 0.66, // 18_data.xls Japan, 1938
    mexico: 0.2, // 18_data.xls Mexico, 1938
    netherlands: 1.13, // 19_data.xls Netherlands, 1938, general government
    "new-zealand": 1.35, // 19_data.xls NewZealand, 1938, general government
    nicaragua: 0.65, // 19_data.xls Nicaragua, 1938
    norway: 0.26, // 19_data.xls Norway, 1938
    panama: 0.22, // 19_data.xls Panama, 1938
    paraguay: 1.95, // 19_data.xls Paraguay, 1938
    peru: 0.28, // 19_data.xls Peru, 1938
    portugal: 0.32, // 19_data.xls Portugal, 1938
    "south-africa": 0.62, // 19_data.xls SouthAfrica, 1938
    sweden: 0.19, // 19_data.xls Sweden, 1938
    switzerland: 0.31, // 19_data.xls Switzerland, 1938
    thailand: 0.06, // 20_data.xls Thailand, 1938
    turkey: 0.28, // 20_data.xls Turkey, 1938
    uk: 1.46, // 20_data.xls UK, 1938, net
    uruguay: 0.35, // 20_data.xls Uruguay, 1938
    usa: 0.43, // 20_data.xls US, 1938
    venezuela: 0, // 20_data.xls Venezuela, 1938
  },
  "1950": {
    argentina: 0.2, // 7_data.xls Argentina, 1949
    australia: 1.26, // 7_data.xls Australia, 1949
    austria: 0.26, // 7_data.xls Austria, 1949
    belgium: 0.78, // 7_data.xls Belgium, 1949
    bolivia: 0.49, // 7_data.xls Bolivia, 1949
    brazil: 0.1, // 7_data.xls Brazil, 1949
    canada: 1.24, // 7_data.xls Canada, 1949
    chile: 0.08, // 7_data.xls Chile, 1949
    colombia: 0.08, // 7_data.xls Colombia, 1949
    "costa-rica": 0.74, // 7_data.xls CostaRica, 1949
    denmark: 0.51, // 7_data.xls Denmark, 1949
    "dominican-republic": 0.07, // 7_data.xls DominicanRepublic, 1949
    ecuador: 0.23, // 7_data.xls Ecuador, 1949
    "el-salvador": 0.04, // 7_data.xls ElSalvador, 1949
    finland: 0.27, // 18_data.xls Finland, 1949
    france: 0.29, // 18_data.xls France, 1949
    honduras: 0.03, // 18_data.xls Honduras, 1949
    iceland: 0.13, // 18_data.xls Iceland, 1949, general government
    india: 0.33, // 18_data.xls India, 1949
    ireland: 0.28, // 18_data.xls Ireland, 1949
    italy: 0.32, // 18_data.xls Italy, 1949, general government
    mexico: 0.07, // 18_data.xls Mexico, 1949
    netherlands: 1.62, // 19_data.xls Netherlands, 1949, general government
    "new-zealand": 1.12, // 19_data.xls NewZealand, 1949, general government
    norway: 0.46, // 19_data.xls Norway, 1949
    panama: 0.17, // 19_data.xls Panama, 1949
    paraguay: 1.58, // 19_data.xls Paraguay, 1947
    peru: 0.14, // 19_data.xls Peru, 1949
    philippines: 0.09, // 19_data.xls Philippines, 1949
    portugal: 0.19, // 19_data.xls Portugal, 1949
    "south-africa": 0.64, // 19_data.xls SouthAfrica, 1949
    spain: 0.54, // 19_data.xls Spain, 1949
    sweden: 0.39, // 19_data.xls Sweden, 1949
    switzerland: 0.42, // 19_data.xls Switzerland, 1949
    thailand: 0.05, // 20_data.xls Thailand, 1949
    turkey: 0.26, // 20_data.xls Turkey, 1949
    usa: 0.95, // 20_data.xls US, 1949
    venezuela: 0, // 20_data.xls Venezuela, 1949
  },
  "1964": {
    argentina: 0.23, // 7_data.xls Argentina, 1963
    australia: 0.48, // 7_data.xls Australia, 1963
    austria: 0.12, // 7_data.xls Austria, 1963
    belgium: 0.64, // 7_data.xls Belgium, 1963
    brazil: 0.2, // 7_data.xls Brazil, 1963
    canada: 0.5, // 7_data.xls Canada, 1963
    ceylon: 0.47, // 19_data.xls SriLanka, 1963
    chile: 0.09, // 7_data.xls Chile, 1963
    colombia: 0.12, // 7_data.xls Colombia, 1963
    "costa-rica": 0.22, // 7_data.xls CostaRica, 1963
    denmark: 0.14, // 7_data.xls Denmark, 1963
    "dominican-republic": 0.04, // 7_data.xls DominicanRepublic, 1962
    ecuador: 0.17, // 7_data.xls Ecuador, 1963
    "el-salvador": 0.02, // 7_data.xls ElSalvador, 1963
    finland: 0.13, // 18_data.xls Finland, 1963
    france: 0.2, // 18_data.xls France, 1963
    ghana: 0.58, // 18_data.xls Ghana, 1963
    greece: 0.19, // 18_data.xls Greece, 1963
    honduras: 0.09, // 18_data.xls Honduras, 1963
    iceland: 0.08, // 18_data.xls Iceland, 1963, general government
    india: 0.35, // 18_data.xls India, 1963
    ireland: 0.75, // 18_data.xls Ireland, 1963
    italy: 0.29, // 18_data.xls Italy, 1963, general government
    japan: 0.05, // 18_data.xls Japan, 1963
    kenya: 0.13, // 18_data.xls Kenya, 1963
    mexico: 0.04, // 18_data.xls Mexico, 1963
    netherlands: 0.63, // 19_data.xls Netherlands, 1963, general government
    "new-zealand": 0.59, // 19_data.xls NewZealand, 1963, general government
    norway: 0.23, // 19_data.xls Norway, 1963
    panama: 0.25, // 19_data.xls Panama, 1963
    peru: 0.14, // 19_data.xls Peru, 1963
    philippines: 0.14, // 19_data.xls Philippines, 1963
    portugal: 0.16, // 19_data.xls Portugal, 1963
    "south-africa": 0.45, // 19_data.xls SouthAfrica, 1963
    spain: 0.22, // 19_data.xls Spain, 1963
    sweden: 0.2, // 19_data.xls Sweden, 1963
    switzerland: 0.11, // 19_data.xls Switzerland, 1963
    thailand: 0.13, // 20_data.xls Thailand, 1963
    turkey: 0.26, // 20_data.xls Turkey, 1963
    uk: 0.98, // 20_data.xls UK, 1963, net
    usa: 0.5, // 20_data.xls US, 1963
    venezuela: 0.06, // 20_data.xls Venezuela, 1963
    "west-germany": 0.08, // 18_data.xls Germany, 1963
  },
};
