import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "../../..");
const RETIRED_ASSET_MARKERS = [
  "ed-mints-dissolvable-tablet",
  "ed-mints-tadalafil-sildenafil-rdt",
  "beema-health-ed-mints-dissolvable-tablet",
  "blue four-part scored",
] as const;

function walk(directory: string): string[] {
  const entries = readdirSync(directory);
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(directory, entry);
    const stats = statSync(path);
    if (stats.isDirectory()) {
      files.push(...walk(path));
      continue;
    }
    files.push(path);
  }
  return files;
}

describe("retired ED Mints assets stay off the marketing site", () => {
  it("does not keep the blue tablet or RDT bottle in site assets", () => {
    expect(
      existsSync(
        resolve(ROOT, "src/assets/treatments/ed-mints-dissolvable-tablet.webp"),
      ),
    ).toBe(false);
    expect(
      existsSync(
        resolve(
          ROOT,
          "src/assets/treatments/ed-mints-tadalafil-sildenafil-rdt.webp",
        ),
      ),
    ).toBe(false);
    expect(
      existsSync(
        resolve(
          ROOT,
          "public/images/share-your-story/beema-health-ed-mints-dissolvable-tablet.webp",
        ),
      ),
    ).toBe(false);
  });

  it("does not reference the retired photos from marketing source or public files", () => {
    const roots = [resolve(ROOT, "src"), resolve(ROOT, "public")];
    const offenders: string[] = [];
    for (const directory of roots) {
      for (const file of walk(directory)) {
        if (file.includes("/__tests__/")) continue;
        if (!/\.(ts|tsx|txt|xml|html|json|css|md)$/.test(file)) continue;
        const text = readFileSync(file, "utf8");
        for (const marker of RETIRED_ASSET_MARKERS) {
          if (text.includes(marker)) {
            offenders.push(`${file.replace(`${ROOT}/`, "")}: ${marker}`);
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("keeps user-facing marketing copy free of the retired RDT product", () => {
    const offenders: string[] = [];
    const roots = [resolve(ROOT, "src"), resolve(ROOT, "public")];
    for (const directory of roots) {
      for (const file of walk(directory)) {
        if (file.includes("/__tests__/")) continue;
        if (
          file.endsWith("/src/lib/simple-treatment-pricing.ts") ||
          file.endsWith("/src/lib/cta-ids.ts")
        ) {
          continue;
        }
        if (!/\.(ts|tsx|txt|xml|html|json)$/.test(file)) continue;
        const text = readFileSync(file, "utf8");
        if (
          /\bRDT\b/.test(text) ||
          /two dissolve-under-the-tongue/i.test(text)
        ) {
          offenders.push(file.replace(`${ROOT}/`, ""));
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
