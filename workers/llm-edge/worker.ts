/**
 * Cloudflare Worker in front of beemahealth.com (GitHub Pages origin).
 * AI agents, and anything asking for `Accept: text/markdown`, get the page's
 * prebuilt Markdown. Bot visits are reported to GA4 through the Measurement
 * Protocol, because crawlers do not run the site's tag. No IP address or query
 * string is sent.
 */
import { identifyBot, type Bot } from "./bots.ts";

export type Env = { GA4_MEASUREMENT_ID?: string; GA4_API_SECRET?: string };
type Ctx = {
  waitUntil: (p: Promise<unknown>) => void;
  passThroughOnException?: () => void;
};

const BOT_EVENT_NAME = "ai_bot_visit";
const GA4_ENDPOINT = "https://www.google-analytics.com/mp/collect";

/** Pages have no file extension; llms.txt and .md files are read by bots too. */
const isPage = (path: string) => !/\.[a-z0-9]+$/i.test(path);
const isCounted = (path: string) => isPage(path) || /\.(md|txt)$/i.test(path);

function markdownUrl(url: URL): string {
  return new URL(`${url.pathname.replace(/\/?$/, "/")}index.md`, url).href;
}

/** Keeps a Markdown copy out of search results and points at the real page. */
function asMarkdown(res: Response, pageUrl: string): Response {
  const headers = new Headers(res.headers);
  headers.set("content-type", "text/markdown; charset=utf-8");
  headers.set("vary", "Accept, User-Agent");
  headers.set("x-robots-tag", "noindex");
  headers.set("link", `<${pageUrl}>; rel="canonical"`);
  return new Response(res.body, { status: res.status, headers });
}

async function markdownResponse(url: URL): Promise<Response | undefined> {
  const res = await fetch(markdownUrl(url));
  if (!res.ok) return undefined;
  return asMarkdown(res, `${url.origin}${url.pathname}`);
}

async function reportVisit(
  env: Env,
  bot: Bot,
  path: string,
  format: "markdown" | "html" | "file",
  status: number,
): Promise<void> {
  if (!env.GA4_MEASUREMENT_ID || !env.GA4_API_SECRET) return;
  const query = new URLSearchParams({
    measurement_id: env.GA4_MEASUREMENT_ID,
    api_secret: env.GA4_API_SECRET,
  });
  await fetch(`${GA4_ENDPOINT}?${query}`, {
    method: "POST",
    body: JSON.stringify({
      // One "user" per bot, so GA4 user counts mean distinct bots.
      client_id: `bot.${bot.name}`,
      non_personalized_ads: true,
      events: [
        {
          name: BOT_EVENT_NAME,
          params: {
            bot_name: bot.name,
            bot_type: bot.type,
            page_path: path,
            served_format: format,
            status_code: status,
          },
        },
      ],
    }),
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    ctx.passThroughOnException?.();
    const url = new URL(request.url);
    const bot = identifyBot(request.headers.get("user-agent") ?? "");
    const read = request.method === "GET" || request.method === "HEAD";
    const wantsMarkdown =
      bot?.type === "ai" ||
      (request.headers.get("accept") ?? "").includes("text/markdown");

    let response: Response | undefined;
    let format: "markdown" | "html" | "file" = isPage(url.pathname)
      ? "html"
      : "file";
    if (read && wantsMarkdown && isPage(url.pathname)) {
      response = await markdownResponse(url);
      if (response) format = "markdown";
    }
    response ??= await fetch(request);
    // Direct requests for a page's index.md get the same headers.
    if (
      format === "file" &&
      response.ok &&
      url.pathname.endsWith("/index.md")
    ) {
      response = asMarkdown(
        response,
        new URL(url.pathname.slice(0, -"index.md".length), url).href,
      );
    }

    if (bot && read && isCounted(url.pathname)) {
      ctx.waitUntil(
        reportVisit(env, bot, url.pathname, format, response.status).catch(
          () => undefined,
        ),
      );
    }
    return response;
  },
};
