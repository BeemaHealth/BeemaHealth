import { BlogRichText } from "@/components/blog/BlogRichText";
import type { BlogBlock } from "@/content/blog/types";

/**
 * Semantic comparison table (Google developer style guide: caption, th,
 * scope; responsive). The scroll wrapper is a labelled, focusable region so
 * keyboard users can scroll it on narrow screens without the page itself
 * scrolling sideways.
 */
export function BlogTable({
  block,
}: {
  block: Extract<BlogBlock, { type: "table" }>;
}) {
  return (
    <div
      role="region"
      aria-label={block.caption}
      tabIndex={0}
      className="overflow-x-auto rounded-2xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm leading-relaxed md:text-base">
        <caption className="border-b border-border bg-muted/50 px-4 py-3 text-left text-sm font-semibold text-foreground md:px-5">
          {block.caption}
        </caption>
        <thead>
          <tr className="border-b border-border">
            {block.headers.map((header, headerIndex) => (
              <th
                key={headerIndex}
                scope="col"
                className="px-4 py-3 font-semibold text-foreground md:px-5"
              >
                <BlogRichText inlines={header} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className="border-b border-border last:border-b-0"
            >
              {row.map((cell, cellIndex) =>
                cellIndex === 0 ? (
                  <th
                    key={cellIndex}
                    scope="row"
                    className="px-4 py-3 align-top font-semibold text-foreground md:px-5"
                  >
                    <BlogRichText inlines={cell} />
                  </th>
                ) : (
                  <td
                    key={cellIndex}
                    className="px-4 py-3 align-top text-foreground/80 md:px-5"
                  >
                    <BlogRichText inlines={cell} />
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
