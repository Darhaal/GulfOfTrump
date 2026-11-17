import { isDemo } from "@/constants/app";
import { llmsIndex } from "@/lib/llms";

/** The demo site's llms.txt (lib/llms.ts), built with the site; a game on someone's own computer has none, as it has no sitemap. */
export const dynamic = "force-static";

export function GET() {
  if (!isDemo()) return new Response("Not found", { status: 404 });
  return new Response(llmsIndex(), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
