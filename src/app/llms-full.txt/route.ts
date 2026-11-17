import { isDemo } from "@/constants/app";
import { llmsFull } from "@/lib/llms";

/** The demo site's text in every language for language models (lib/llms.ts), built with the site. */
export const dynamic = "force-static";

export function GET() {
  if (!isDemo()) return new Response("Not found", { status: 404 });
  return new Response(llmsFull(), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
