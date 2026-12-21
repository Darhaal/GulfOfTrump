import { connectionStatus } from "@/server/chatgpt/oauth";
import { planUsage } from "@/server/chatgpt/usage";
import { rejectNonLocal } from "@/server/guard";
import { isMockEnabled } from "@/server/mock";
import { activeProvider } from "@/server/providers/keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rejected = rejectNonLocal(request);
  if (rejected) return rejected;
  if (isMockEnabled()) {
    return Response.json({ provider: "mock", status: "connected", sharing: true });
  }
  // A connection that stands is not a plan that answers: the last word that the plan's allowance for apps is used up goes with
  // the status until it resets or an answer comes (server/chatgpt/usage.ts keeps it), so the panel says so before a turn fails.
  // A service the player has a key for and chose plays instead of ChatGPT: which one and its model, never the key.
  const [status, usage, api] = await Promise.all([connectionStatus(), planUsage(), activeProvider().catch(() => null)]);
  return Response.json(
    { ...status, ...(usage.limit ? { limit: usage.limit } : {}), ...(api ? { api: { id: api.id, model: api.model } } : {}) },
    { headers: { "cache-control": "no-store" } },
  );
}
