import "server-only";

/**
 * The `data:` payloads of a server-sent event stream, one per event, as they arrive. Events are separated by a blank
 * line; a payload over several `data:` lines is joined with newlines; comments and other fields are skipped.
 */
export async function* sseData(body: ReadableStream<Uint8Array<ArrayBuffer>> | ReadableStream): AsyncGenerator<string> {
  const reader = (body as ReadableStream<BufferSource>).pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let boundary: number;
      while ((boundary = buffer.search(/\r?\n\r?\n/)) >= 0) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary).replace(/^\r?\n\r?\n/, "");
        const data = block
          .split(/\r?\n/)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .join("\n");
        if (data) yield data;
      }
    }
    const rest = buffer
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");
    if (rest) yield rest;
  } finally {
    reader.cancel().catch(() => undefined);
  }
}
