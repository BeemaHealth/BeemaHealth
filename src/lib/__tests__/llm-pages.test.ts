import { afterEach, describe, expect, it, vi } from "vitest";
import { htmlToMarkdown } from "../../../scripts/llm-pages/html-to-markdown";
import { identifyBot } from "../../../workers/llm-edge/bots";
import worker from "../../../workers/llm-edge/worker";

const HTML = `<html><head><title>Tadalafil</title>
<meta name="description" content="Desc.">
<script type="application/ld+json">{"@type":"FAQPage","mainEntity":[{"name":"Cost?","acceptedAnswer":{"text":"$149, or $119 with code."}}]}</script>
</head><body><header>Menu</header><main><h1>Tadalafil</h1>
<p><s><span>Regular price </span>$149</s> <strong>$119</strong></p>
<ul><li><a href="/safety/">Safety</a></li></ul>
<img alt="x" src="x.png"><button>Copy</button><h3><button>Cost?</button></h3><p>$149, or $119 with code.</p>
</main><footer><p>Prescribing is never guaranteed.</p><a href="/a">Link</a></footer></body></html>`;

describe("htmlToMarkdown", () => {
  const md = htmlToMarkdown(HTML, "https://beemahealth.com/tadalafil/");

  it("keeps copy, prices, links, FAQ answers and disclosures", () => {
    expect(md).toContain("# Tadalafil");
    expect(md).toContain("~~Regular price $149~~ **$119**");
    expect(md).toContain("[Safety](https://beemahealth.com/safety/)");
    expect(md).toContain("### Cost?\n\n$149, or $119 with code.");
    expect(md).toContain("Prescribing is never guaranteed.");
  });

  it("states each FAQ answer once", () => {
    expect(md.split("$149, or $119 with code.")).toHaveLength(2);
  });

  it("drops page chrome and controls", () => {
    expect(md).not.toMatch(
      /Menu|Copy|x\.png|\]\(https:\/\/beemahealth\.com\/a\)/,
    );
  });
});

describe("identifyBot", () => {
  it("separates AI agents from search and ad crawlers", () => {
    expect(identifyBot("Mozilla/5.0 (compatible; GPTBot/1.2)")?.type).toBe(
      "ai",
    );
    expect(identifyBot("Googlebot/2.1")?.type).toBe("search");
    expect(identifyBot("OAI-AdsBot/1.0")?.type).toBe("ads");
    expect(identifyBot("Mozilla/5.0 (iPhone) Safari/604.1")).toBeUndefined();
  });
});

describe("llm edge worker", () => {
  afterEach(() => vi.unstubAllGlobals());

  async function visit(userAgent: string, path = "/tadalafil/") {
    const calls: { url: string; body?: string }[] = [];
    vi.stubGlobal(
      "fetch",
      async (input: string | Request, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.url;
        calls.push({ url, body: init?.body as string | undefined });
        return new Response(url.endsWith(".md") ? "# md" : "<html>");
      },
    );
    const waits: Promise<unknown>[] = [];
    const response = await worker.fetch(
      new Request(`https://beemahealth.com${path}?email=a@b.co`, {
        headers: { "user-agent": userAgent },
      }),
      { GA4_MEASUREMENT_ID: "G-TEST", GA4_API_SECRET: "s" },
      { waitUntil: (p) => void waits.push(p) },
    );
    await Promise.all(waits);
    return {
      body: await response.text(),
      type: response.headers.get("content-type"),
      robots: response.headers.get("x-robots-tag"),
      link: response.headers.get("link"),
      report: calls.find((c) => c.body)?.body,
    };
  }

  it("serves AI agents Markdown and reports the visit without the query", async () => {
    const res = await visit("GPTBot/1.2");
    expect(res.body).toBe("# md");
    expect(res.type).toContain("text/markdown");
    expect(res.report).toContain('"served_format":"markdown"');
    expect(res.report).not.toContain("a@b.co");
  });

  it("gives search crawlers the real page but still counts them", async () => {
    const res = await visit("Googlebot/2.1");
    expect(res.body).toBe("<html>");
    expect(res.report).toContain('"bot_name":"Googlebot"');
  });

  it("leaves people alone and reports nothing", async () => {
    const res = await visit("Mozilla/5.0 Safari/604.1");
    expect(res.body).toBe("<html>");
    expect(res.report).toBeUndefined();
  });

  it("keeps a directly requested index.md out of search results", async () => {
    const res = await visit("Googlebot/2.1", "/tadalafil/index.md");
    expect(res.robots).toBe("noindex");
    expect(res.link).toBe(
      '<https://beemahealth.com/tadalafil/>; rel="canonical"',
    );
  });

  it("does not count asset requests", async () => {
    const res = await visit("GPTBot/1.2", "/assets/app.js");
    expect(res.report).toBeUndefined();
  });
});
