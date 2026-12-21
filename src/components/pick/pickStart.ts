/**
 * What "Play as" takes: createGame and the turn's rules behind it, the saves' code that holds the game for /play (with the
 * save schema), the start's telemetry (it asks engine/tutorial.ts, which makes games too). One module, so the three share
 * one set of chunks rather than each carrying copies of the engine they have in common; loaded through pickWorld.ts.
 */
export { createGame } from "@/engine/setup";
// A featured country's prerendered start, applied as the model's answer is (engine/prerender.ts).
export { withPrerender } from "@/engine/prerender";
export { holdNewGame } from "@/lib/saves";
export { trackGameStart } from "@/lib/telemetry/game";

/**
 * The game's own code, warmed in idle time once the map has drawn (PickClient), so "Play as" neither waits for it nor
 * compiles it after the click. Asked from here, its chunks leave out what the start's already have.
 */
export const warmGame = () => import("@/components/game/GameClient");
