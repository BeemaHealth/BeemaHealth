import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  NO_CHARGE_MOTTO,
  NO_CHARGE_POLICY_SENTENCE,
  NO_CHARGE_SENTENCE,
} from "@/lib/refund-policy";

/** Paraphrases of payment timing that compete with the motto. */
const CONFLICTING_COPY = [
  /charged only (if|when)/i,
  /only (charged|billed|pay) (if|when|once)/i,
  /no charge unless/i,
  /nothing is charged unless/i,
  /pay at checkout/i,
  /won['’]t be charged/i,
  /(not|n['’]t) prescribed[^.]{0,30}(not charged|don['’]t pay|pay nothing|full refund)/i,
];

function shippedFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === "__tests__" ? [] : shippedFiles(path);
    }
    return /\.(tsx?|json)$/.test(entry.name) && !/\.test\./.test(entry.name)
      ? [path]
      : [];
  });
}

/** Undo JSX entities and line wrapping so split phrases still match. */
const normalize = (source: string) =>
  source
    .replace(/&apos;|&rsquo;/g, "'")
    .replace(/\{" "\}/g, " ")
    .replace(/\s+/g, " ");

describe("payment motto", () => {
  it("is worded exactly as approved", () => {
    expect(NO_CHARGE_MOTTO).toBe("No prescription, no charge");
    expect(NO_CHARGE_SENTENCE).toBe(`${NO_CHARGE_MOTTO}.`);
  });

  it("leads the legal policy and keeps the refund right", () => {
    expect(NO_CHARGE_POLICY_SENTENCE.startsWith(NO_CHARGE_SENTENCE)).toBe(true);
    expect(NO_CHARGE_POLICY_SENTENCE).toContain("refunded in full");
  });

  it("is the only description of payment timing in shipped copy", () => {
    const hits = [...shippedFiles("src"), "public/llms.txt"].flatMap((path) => {
      const text = normalize(readFileSync(path, "utf8"));
      return CONFLICTING_COPY.flatMap((pattern) => {
        const match = pattern.exec(text);
        return match ? [`${path}: ${match[0]}`] : [];
      });
    });
    expect(hits).toEqual([]);
  });

  it("is what llms.txt tells AI agents", () => {
    expect(readFileSync("public/llms.txt", "utf8")).toContain(
      NO_CHARGE_SENTENCE,
    );
  });
});
