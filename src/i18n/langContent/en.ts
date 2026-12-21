import { DATE_ORDERS_EN } from "../dateOrders/en";
import { GLOSSARY_EN } from "../glossary/en";
import { HISTORY_EN } from "../history/en";
import type { Content } from "./types";

/** The English content. Leaders need none: the scenario's English line is the name. */
export const content: Content = { leaders: {}, glossary: GLOSSARY_EN, dateOrders: DATE_ORDERS_EN, history: HISTORY_EN };
