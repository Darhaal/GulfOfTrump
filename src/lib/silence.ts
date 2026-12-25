/**
 * A limit on a server's silence, not on the whole answer's time: a slow line that goes on bringing a large answer is let
 * finish, and one gone dead is given up. A limit on the whole would make such an answer impossible to get on a line that
 * needs longer – each try begins from nothing. supabase-js waits for an answer's whole body inside its own call, so the
 * bytes are heard in the fetch it is given (lib/supabase.ts).
 */
const heardBy = new WeakMap<AbortSignal, () => void>();

/** Asks with a signal that aborts once nothing has come for this long: before the answer's first byte, or between two pieces of it. */
export async function whileHeard<T>(silenceMs: number, ask: (signal: AbortSignal) => PromiseLike<T>): Promise<T> {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const heard = () => {
    clearTimeout(timer);
    timer = setTimeout(() => stop.abort(new DOMException("The server went silent.", "TimeoutError")), silenceMs);
  };
  heardBy.set(stop.signal, heard);
  heard();
  try {
    return await ask(stop.signal);
  } finally {
    heardBy.delete(stop.signal);
    clearTimeout(timer);
  }
}

/** fetch, for a request of whileHeard with every piece of its answer noted; any other goes as it is. */
export const heardFetch: typeof fetch = async (input, init) => {
  const heard = init?.signal && heardBy.get(init.signal);
  if (!heard) return fetch(input, init);
  // Tried again by the library after a lost connection, it has the whole wait anew.
  heard();
  const response = await fetch(input, init);
  heard();
  if (!response.body) return response;
  const body = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(piece, out) {
        heard();
        out.enqueue(piece);
      },
    }),
  );
  return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
};
