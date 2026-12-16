/**
 * Known crawlers, matched against the User-Agent. `ai` agents are served
 * Markdown. `search` and `ads` crawlers are only counted: they must see the
 * same HTML as people (search cloaking rules, ad landing-page review).
 */
export type BotType = "ai" | "search" | "ads";
export type Bot = { name: string; type: BotType };

const BOTS: readonly Bot[] = [
  ...[
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-User",
    "Claude-SearchBot",
    "PerplexityBot",
    "Perplexity-User",
    "meta-externalagent",
    "Amazonbot",
    "CCBot",
    "Bytespider",
    "DuckAssistBot",
    "MistralAI-User",
    "cohere-ai",
  ].map((name): Bot => ({ name, type: "ai" })),
  ...["Googlebot", "Bingbot", "Applebot", "DuckDuckBot"].map(
    (name): Bot => ({ name, type: "search" }),
  ),
  ...["AdsBot-Google", "OAI-AdsBot", "facebookexternalhit"].map(
    (name): Bot => ({ name, type: "ads" }),
  ),
];

export function identifyBot(userAgent: string): Bot | undefined {
  const ua = userAgent.toLowerCase();
  return BOTS.find((bot) => ua.includes(bot.name.toLowerCase()));
}
