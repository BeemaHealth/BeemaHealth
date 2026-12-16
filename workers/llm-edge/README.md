# Markdown for AI agents

1. `npm run build` writes `index.md` beside every sitemap page
   (`scripts/llm-pages/`). The normal frontend deploy publishes them.
2. This Worker serves those files to AI agents and counts bot visits in GA4.
   Until it is deployed, the files are public but nothing is switched over.

## Deploy (once, then after Worker changes)

1. In GA4, create a property (recommended: "Beema Health - Bots") with a web
   stream. Put its measurement ID in `wrangler.toml`, and create a Measurement
   Protocol API secret for the stream.
2. `npx wrangler login`, then `npx wrangler secret put GA4_API_SECRET`.
3. `npx wrangler deploy`.
4. In Cloudflare, set the route's request limit failure mode to "fail open", so
   the site keeps working if the daily Worker quota runs out.
5. In GA4, add event-scoped custom dimensions: `bot_name`, `bot_type`,
   `page_path`, `served_format`, `status_code`.

Check: `curl -A GPTBot https://beemahealth.com/tadalafil/` returns Markdown.

Undo: `npx wrangler delete`. User-Agents can be faked, so treat counts as
estimates.
