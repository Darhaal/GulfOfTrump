/**
 * Long work in steps. A generator yields between small pieces of it; run at once (finish) it is the plain function, run in
 * slices (inSlices) it hands the main thread back whenever a slice has used its time, so no task of the page runs long and
 * a tap is answered in between. The map's first picture is worked out this way ahead of its render (WorldMap's prepareMap).
 */
export type Steps<T> = Generator<void, T, void>;

/** A slice's time on the main thread, ms: under the 50 ms a task may take before it delays input. */
const SLICE_MS = 35;

/** The steps run through without a pause. */
export function finish<T>(steps: { next(): IteratorResult<void, T> }): T {
  let r = steps.next();
  while (!r.done) r = steps.next();
  return r.value;
}

/** Back to the event loop: scheduler.yield where the browser has it (the rest then runs ahead of other tasks), else a message. */
export function yieldToMain(): Promise<void> {
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (typeof scheduler?.yield === "function") return scheduler.yield();
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      resolve();
    };
    channel.port2.postMessage(null);
  });
}

/**
 * After the next frame is painted: a message posted from its animation frame runs once that frame is on screen. A hidden
 * page paints nothing, and without a window there are no frames: both go on at once.
 */
export function afterPaint(): Promise<void> {
  if (typeof requestAnimationFrame !== "function" || typeof document === "undefined" || document.hidden) return Promise.resolve();
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        resolve();
      };
      channel.port2.postMessage(null);
    });
  });
}

/**
 * Runs the steps a slice at a time, `next` giving the step to take (the same generator may be finished by someone else in
 * between; then `next` returns the result). Resolves with the result, or null once `alive` turns false.
 */
export async function inSlices<T>(next: () => IteratorResult<void, T>, alive: () => boolean = () => true): Promise<T | null> {
  for (;;) {
    const end = performance.now() + SLICE_MS;
    let r: IteratorResult<void, T>;
    do r = next();
    while (!r.done && performance.now() < end);
    if (r.done) return r.value;
    await yieldToMain();
    if (!alive()) return null;
  }
}
