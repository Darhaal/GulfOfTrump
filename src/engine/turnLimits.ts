/**
 * How many orders one turn may carry. One number for the whole path: the
 * panel that takes them (constants/app.ts MAX_ORDERS), the server that reads
 * the request (server/requests.ts), and the game master's answer, which gives
 * a verdict for each (engine/outcome.ts, engine/stages.ts). A verdict list
 * capped lower than the orders made every turn of more orders unreadable.
 */
export const MAX_TURN_ORDERS = 20;
