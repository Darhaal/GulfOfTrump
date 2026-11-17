/**
 * Tells Bing, Yandex and the other IndexNow engines that the demo site's
 * pages changed, right after a release is live (docs/seo.md):
 *
 *   npm run indexnow            send every address in the live sitemap
 *   npm run indexnow -- --dry   list them and send nothing
 *
 * IndexNow takes the site's word through a key file it serves at its root:
 * public/<KEY>.txt holds the key and nothing else. The key is public by
 * design – it only proves the list comes from whoever controls the site.
 * Google does not take IndexNow; its sitemap is resubmitted in Search Console.
 */
// tests/infoPages.test.ts checks both against src/constants/app.ts and the key file.
const SITE = "https://thegulfoftrump.com";
const KEY = "fd68616b631db6fae93586a5dc88e8e6";

const ENDPOINT = "https://api.indexnow.org/indexnow";

async function main() {
  const dry = process.argv.includes("--dry");
  const sitemap = await fetch(`${SITE}/sitemap.xml`).then((r) => {
    if (!r.ok) throw new Error(`sitemap.xml: HTTP ${r.status}`);
    return r.text();
  });
  const urls = [...new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()))].filter((u) => u.startsWith(SITE));
  if (!urls.length) throw new Error("sitemap.xml lists no address of the site");

  // The key file must be live first, or the engines refuse the list.
  const key = await fetch(`${SITE}/${KEY}.txt`).then((r) => (r.ok ? r.text() : ""));
  if (key.trim() !== KEY) throw new Error(`${SITE}/${KEY}.txt does not serve the key: deploy public/${KEY}.txt first`);

  console.log(`${urls.length} addresses${dry ? " (dry run, nothing sent)" : ""}`);
  if (dry) {
    for (const u of urls) console.log(u);
    return;
  }
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
  });
  // 200: taken; 202: taken, the key still to be checked.
  console.log(`IndexNow: HTTP ${res.status}${res.ok ? "" : ` ${await res.text()}`}`);
  if (!res.ok) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
