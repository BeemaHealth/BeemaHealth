import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BlogTable } from "@/components/blog/BlogTable";
import { table } from "@/content/blog/build";

describe("blog table block", () => {
  const block = table(
    "Two things compared",
    ["Feature", "A", "B"],
    [
      ["Speed", "Fast", "Slow"],
      ["Cost", "**Low**", "Plain text"],
    ],
  );

  it("builds a table with headers and rows", () => {
    expect(block.type).toBe("table");
    if (block.type !== "table") return;
    expect(block.headers).toHaveLength(3);
    expect(block.rows).toHaveLength(2);
  });

  it("rejects malformed tables", () => {
    expect(() => table("c", ["only"], [["x"]])).toThrow(/2\+ columns/);
    expect(() => table("c", ["a", "b"], [])).toThrow(/at least one row/);
    expect(() => table("c", ["a", "b"], [["x"]])).toThrow(/expected 2/);
    expect(() => table("c", ["a", "b"], [["x", " "]])).toThrow(/Empty/);
    expect(() => table(" ", ["a", "b"], [["x", "y"]])).toThrow(/Empty/);
  });

  it("renders semantic, accessible HTML", () => {
    if (block.type !== "table") throw new Error("not a table");
    const html = renderToStaticMarkup(createElement(BlogTable, { block }));
    expect(html).toContain("<caption");
    expect(html).toContain("Two things compared");
    expect(html).toContain("<thead>");
    expect(html.match(/scope="col"/g)).toHaveLength(3);
    expect(html.match(/scope="row"/g)).toHaveLength(2);
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Two things compared"');
    expect(html).toContain("overflow-x-auto");
    expect(html).toContain("<strong");
  });
});
