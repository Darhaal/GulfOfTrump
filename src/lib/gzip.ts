/** Text gzipped, as a save file (saveFile.ts) and a long game in the cloud (cloudPack.ts) carry it: base64 is what both hold. */

async function through(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}

export const gzip = (bytes: Uint8Array<ArrayBuffer>) => through(bytes, new CompressionStream("gzip"));

/** The text in gzipped bytes; rejects where a byte of them was changed (gzip carries a sum of its own) or they are not gzip. */
export const gunzipText = async (bytes: Uint8Array<ArrayBuffer>) => new TextDecoder().decode(await through(bytes, new DecompressionStream("gzip")));

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
