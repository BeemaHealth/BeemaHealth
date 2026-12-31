import test from "node:test";
import assert from "node:assert/strict";
import {
  blogPhaseLabel,
  blogTone,
  latestBlogWait,
  nextQuarterHour,
  parseLaunchctlList,
  parseStagingMarker,
  publicBlogState,
  redactText,
  tailLines,
} from "./collect.ts";

test("blog phase labels stay in plain language", () => {
  assert.equal(
    blogPhaseLabel("staging_verify"),
    "Waiting for staging to serve this exact blog revision",
  );
  assert.equal(blogPhaseLabel(null), "No active blog");
});

test("blocked blog state is a bad tone", () => {
  assert.equal(blogTone("staging_verify", null), "wait");
  assert.equal(blogTone("blocked", "Upstream main advanced"), "bad");
  assert.equal(blogTone("complete", null), "ok");
});

test("next quarter hour aligns to :00 :15 :30 :45", () => {
  const at = new Date("2026-12-30T17:46:10-07:00");
  assert.equal(
    nextQuarterHour(at).toISOString(),
    new Date("2026-12-30T18:00:00-07:00").toISOString(),
  );
  const exact = new Date("2026-12-30T17:45:00-07:00");
  assert.equal(nextQuarterHour(exact).toISOString(), exact.toISOString());
});

test("launchctl parser keeps Beema jobs only", () => {
  const jobs = parseLaunchctlList(`
PID	Status	Label
-	0	com.beema.weekly-blog
123	0	com.beema.discussion-replies
-	0	com.apple.something
`);
  assert.equal(jobs.get("com.beema.weekly-blog")?.pid, null);
  assert.equal(jobs.get("com.beema.discussion-replies")?.pid, 123);
  assert.equal(jobs.has("com.apple.something"), false);
});

test("staging marker parser reads combined members", () => {
  const marker = parseStagingMarker({
    schema: 2,
    base: "abc",
    source_sha: "def",
    workflow_run_id: "52870136260",
    members: { "pr/1": "7745a305f44967977dbea4459cc5eb4cadcc0a21" },
    pages: { "blogs/index.html": "hash" },
  });
  assert.equal(
    marker?.members["pr/1"],
    "7745a305f44967977dbea4459cc5eb4cadcc0a21",
  );
  assert.equal(marker?.pageCount, 1);
  assert.equal(marker?.workflowRunId, "52870136260");
});

test("public blog state never returns interview answers", () => {
  const published = publicBlogState({
    active: {
      id: "2027-01-03",
      phase: "staging_verify",
      revision: 4,
      topic: {
        title: "Why New Year's Weight Loss Resolutions Fail",
        slug: "new-years-weight-loss-resolutions",
      },
      answers: {
        "1": { answer: "private founder medical history" },
      },
      review_anchor: null,
      approval: null,
      staging_input_sha: "f9d8cfbfed850f355fe052c75b9980ab092ecbbd",
    },
  });
  assert.equal(published.slug, "new-years-weight-loss-resolutions");
  assert.equal(
    JSON.stringify(published).includes("private founder medical history"),
    false,
  );
  assert.equal("answers" in published, false);
});

test("retry deferred events surface the wait reason", () => {
  const wait = latestBlogWait([
    { event: "command", time: "2026-12-30T17:45:05-07:00" },
    {
      event: "retry_deferred",
      time: "2026-12-30T17:45:06-07:00",
      reason: "Combined staging marker does not yet attest exact blog source",
      retry_at: 1798678800,
    },
  ]);
  assert.equal(
    wait.waitReason,
    "Combined staging marker does not yet attest exact blog source",
  );
  assert.equal(wait.lastEvent, "retry_deferred");
  assert.ok(wait.retryAt);
});

test("secret-looking log lines are redacted", () => {
  assert.equal(redactText("Authorization: Bearer abc"), "[redacted]");
  assert.deepEqual(tailLines("ok\npassword=hunter2\n", 5), [
    "ok",
    "[redacted]",
  ]);
});
