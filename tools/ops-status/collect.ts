/**
 * Read-only collectors for the local ops dashboard.
 * Never ticks automations, never deploys, never returns founder interview answers.
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import {
  SITE_URL,
  STAGING_DEPLOYMENT_PATH,
  STAGING_URL,
} from "../../src/lib/site-urls.ts";

const execFileAsync = promisify(execFile);

export const GITHUB_REPO = "BeemaHealth/BeemaHealth";
export const HOME = os.homedir();
export const BLOG_DIR = path.join(
  HOME,
  "Library/Application Support/BeemaWeeklyBlog",
);
export const DISCUSSION_DIR = path.join(
  HOME,
  "Library/Application Support/BeemaDiscussionReplies",
);
export const ADS_DIR = path.join(HOME, "meta-ads-reports");
export const AFFILIATE_DIR = path.join(HOME, "affiliate-agent-runs");
export const LAUNCH_AGENTS_DIR = path.join(HOME, "Library/LaunchAgents");

export type Tone = "ok" | "wait" | "bad" | "idle" | "info";

export type Probe = {
  url: string;
  ok: boolean;
  status: number | null;
  ms: number | null;
  error: string | null;
  lastModified: string | null;
};

export type LaunchdJob = {
  label: string;
  loaded: boolean;
  running: boolean;
  pid: number | null;
  lastExit: number | null;
  plistPresent: boolean;
};

export type StagingMarker = {
  schema: number | null;
  base: string | null;
  sourceSha: string | null;
  workflowRunId: string | null;
  members: Record<string, string>;
  pageCount: number;
  pages: string[];
};

export type BlogStatus = {
  present: boolean;
  weekId: string | null;
  phase: string | null;
  phaseLabel: string;
  tone: Tone;
  topic: string | null;
  slug: string | null;
  revision: number | null;
  blockReason: string | null;
  stagingUrl: string | null;
  stagingInputSha: string | null;
  reviewSent: boolean;
  approved: boolean;
  lastEvent: string | null;
  lastEventAt: string | null;
  waitReason: string | null;
  retryAt: string | null;
  logTail: string[];
};

export type SimpleJobStatus = {
  id: string;
  name: string;
  schedule: string;
  tone: Tone;
  summary: string;
  detail: string | null;
  lastRunAt: string | null;
  launchd: LaunchdJob;
};

export type GithubPr = {
  number: number;
  title: string;
  branch: string;
  url: string;
  isDraft: boolean;
};

export type GithubRun = {
  id: string;
  name: string;
  status: string;
  conclusion: string | null;
  url: string;
  createdAt: string;
  headSha: string | null;
};

export type SiteCard = {
  id: "production" | "staging";
  name: string;
  url: string;
  probe: Probe;
  marker: StagingMarker | null;
  markerError: string | null;
  blogLive: boolean | null;
  blogUrl: string | null;
};

export type OpsSnapshot = {
  generatedAt: string;
  timezone: "America/Denver";
  nextQuarterHour: string;
  attention: string[];
  sites: SiteCard[];
  blog: BlogStatus;
  jobs: SimpleJobStatus[];
  github: {
    ok: boolean;
    error: string | null;
    prs: GithubPr[];
    combinedRuns: GithubRun[];
  };
};

export const BLOG_PHASE_LABELS: Record<string, string> = {
  topic_pending: "Choosing this week's topic",
  interview_ready: "Sending founder interview questions",
  sending: "Sending a Slack message",
  awaiting_answers: "Waiting on founder interview answers",
  research_ready: "Researching the article",
  implement_ready: "Implementing the article in code",
  revision_research: "Researching a requested revision",
  revise_implementation: "Applying a requested revision",
  test_ready: "Running automated tests",
  repair_ready: "Repairing test or lint failures",
  repair_wait: "Waiting to retry automated repair",
  staging_ready: "Registering the tested blog for combined staging",
  staging_inflight: "Combined staging build in progress",
  staging_verify: "Waiting for staging to serve this exact blog revision",
  review_ready: "Sending the staging review to Slack",
  awaiting_review: "Waiting on founder staging approval",
  production_ready: "Publishing the approved blog to production",
  production_verify: "Verifying the production blog page",
  published_notice: "Sending the production publication notice",
  complete: "This week's blog is complete",
  blocked: "Blocked",
  social_awaiting_review: "Waiting on social and video approval",
};

const SECRETISH =
  /(token|secret|password|authorization|bearer\s+[a-z0-9._-]+|xox[baprs]-)/i;

export function blogPhaseLabel(phase: string | null | undefined): string {
  if (!phase) return "No active blog";
  return BLOG_PHASE_LABELS[phase] ?? phase.replaceAll("_", " ");
}

export function blogTone(
  phase: string | null,
  blockReason: string | null,
): Tone {
  if (blockReason || phase === "blocked") return "bad";
  if (!phase) return "idle";
  if (
    phase === "awaiting_answers" ||
    phase === "awaiting_review" ||
    phase === "staging_verify" ||
    phase === "repair_wait" ||
    phase === "social_awaiting_review"
  ) {
    return "wait";
  }
  if (phase === "complete") return "ok";
  return "info";
}

export function nextQuarterHour(now: Date): Date {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Denver",
      hourCycle: "h23",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  const minute = Number(parts.minute);
  const second = Number(parts.second);
  const ms = now.getMilliseconds();
  const mod = minute % 15;
  if (mod === 0 && second === 0 && ms === 0) return new Date(now.getTime());
  const minutesToAdd = mod === 0 ? 15 : 15 - mod;
  return new Date(now.getTime() + minutesToAdd * 60_000 - second * 1000 - ms);
}

export function parseLaunchctlList(
  stdout: string,
): Map<string, { pid: number | null; lastExit: number | null }> {
  const jobs = new Map<
    string,
    { pid: number | null; lastExit: number | null }
  >();
  for (const line of stdout.split("\n")) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 3) continue;
    const [pidRaw, statusRaw, label] = parts;
    if (!label?.startsWith("com.beema")) continue;
    const pid = pidRaw === "-" ? null : Number(pidRaw);
    const lastExit = statusRaw === "-" ? null : Number(statusRaw);
    jobs.set(label, {
      pid: Number.isFinite(pid) ? pid : null,
      lastExit: Number.isFinite(lastExit) ? lastExit : null,
    });
  }
  return jobs;
}

export function parseStagingMarker(raw: unknown): StagingMarker | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const members: Record<string, string> = {};
  if (data.members && typeof data.members === "object") {
    for (const [key, value] of Object.entries(
      data.members as Record<string, unknown>,
    )) {
      if (typeof value === "string") members[key] = value;
    }
  }
  const pages =
    data.pages && typeof data.pages === "object"
      ? Object.keys(data.pages as Record<string, unknown>)
      : [];
  return {
    schema: typeof data.schema === "number" ? data.schema : null,
    base: typeof data.base === "string" ? data.base : null,
    sourceSha: typeof data.source_sha === "string" ? data.source_sha : null,
    workflowRunId:
      typeof data.workflow_run_id === "string" ||
      typeof data.workflow_run_id === "number"
        ? String(data.workflow_run_id)
        : null,
    members,
    pageCount: pages.length,
    pages,
  };
}

export function redactText(value: string): string {
  return SECRETISH.test(value) ? "[redacted]" : value;
}

export function tailLines(text: string, count: number): string[] {
  return text
    .split("\n")
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .slice(-count)
    .map(redactText);
}

export function parseJsonlTail(
  text: string,
  count: number,
): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    try {
      const parsed = JSON.parse(line) as unknown;
      if (parsed && typeof parsed === "object") {
        rows.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Skip malformed audit lines rather than failing the dashboard.
    }
  }
  return rows.slice(-count);
}

export function publicBlogState(raw: unknown): {
  weekId: string | null;
  phase: string | null;
  topic: string | null;
  slug: string | null;
  revision: number | null;
  blockReason: string | null;
  stagingUrl: string | null;
  stagingInputSha: string | null;
  reviewSent: boolean;
  approved: boolean;
} {
  const empty = {
    weekId: null,
    phase: null,
    topic: null,
    slug: null,
    revision: null,
    blockReason: null,
    stagingUrl: null,
    stagingInputSha: null,
    reviewSent: false,
    approved: false,
  };
  if (!raw || typeof raw !== "object") return empty;
  const state = raw as Record<string, unknown>;
  const active =
    state.active && typeof state.active === "object"
      ? (state.active as Record<string, unknown>)
      : null;
  if (!active) return empty;
  const topic =
    active.topic && typeof active.topic === "object"
      ? (active.topic as Record<string, unknown>)
      : null;
  return {
    weekId: typeof active.id === "string" ? active.id : null,
    phase: typeof active.phase === "string" ? active.phase : null,
    topic: typeof topic?.title === "string" ? topic.title : null,
    slug: typeof topic?.slug === "string" ? topic.slug : null,
    revision: typeof active.revision === "number" ? active.revision : null,
    blockReason:
      typeof active.block_reason === "string" ? active.block_reason : null,
    stagingUrl:
      typeof active.staging_url === "string" ? active.staging_url : null,
    stagingInputSha:
      typeof active.staging_input_sha === "string"
        ? active.staging_input_sha
        : null,
    reviewSent: Boolean(active.review_anchor),
    approved: Boolean(active.approval),
  };
}

export function latestBlogWait(events: Record<string, unknown>[]): {
  lastEvent: string | null;
  lastEventAt: string | null;
  waitReason: string | null;
  retryAt: string | null;
} {
  const last = events.at(-1);
  let waitReason: string | null = null;
  let retryAt: string | null = null;
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i];
    if (event.event === "retry_deferred") {
      waitReason =
        typeof event.reason === "string" ? event.reason : "Retry deferred";
      if (typeof event.retry_at === "number") {
        retryAt = new Date(event.retry_at * 1000).toISOString();
      }
      break;
    }
  }
  return {
    lastEvent: typeof last?.event === "string" ? last.event : null,
    lastEventAt: typeof last?.time === "string" ? last.time : null,
    waitReason,
    retryAt,
  };
}

export function newestFile(
  dir: string,
  pattern: RegExp,
): { name: string; mtime: Date } | null {
  if (!fs.existsSync(dir)) return null;
  let best: { name: string; mtime: Date } | null = null;
  for (const name of fs.readdirSync(dir)) {
    if (!pattern.test(name)) continue;
    const stat = fs.statSync(path.join(dir, name));
    if (!best || stat.mtime > best.mtime) best = { name, mtime: stat.mtime };
  }
  return best;
}

export function readTextIfPresent(file: string): string | null {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

export function readJsonIfPresent(file: string): unknown {
  const text = readTextIfPresent(file);
  if (text == null) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function launchdJob(
  label: string,
  listed: Map<string, { pid: number | null; lastExit: number | null }>,
): LaunchdJob {
  const row = listed.get(label);
  return {
    label,
    loaded: Boolean(row),
    running: Boolean(row?.pid),
    pid: row?.pid ?? null,
    lastExit: row?.lastExit ?? null,
    plistPresent: fs.existsSync(path.join(LAUNCH_AGENTS_DIR, `${label}.plist`)),
  };
}

async function run(
  command: string,
  args: string[],
  timeoutMs: number,
): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execFileAsync(command, args, {
      timeout: timeoutMs,
      maxBuffer: 2_000_000,
    });
    return { ok: true, stdout: String(stdout), stderr: String(stderr) };
  } catch (error) {
    const err = error as {
      stdout?: string;
      stderr?: string;
      message?: string;
    };
    return {
      ok: false,
      stdout: String(err.stdout ?? ""),
      stderr: String(err.stderr ?? err.message ?? "command failed"),
    };
  }
}

export async function probeUrl(url: string, timeoutMs = 8000): Promise<Probe> {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": "BeemaOpsStatus/1.0" },
    });
    return {
      url,
      ok: response.ok,
      status: response.status,
      ms: Date.now() - started,
      error: response.ok ? null : `HTTP ${response.status}`,
      lastModified: response.headers.get("last-modified"),
    };
  } catch (error) {
    return {
      url,
      ok: false,
      status: null,
      ms: Date.now() - started,
      error: error instanceof Error ? error.message : "request failed",
      lastModified: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(
  url: string,
): Promise<{ data: unknown; error: string | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "BeemaOpsStatus/1.0" },
    });
    if (!response.ok) {
      return { data: null, error: `HTTP ${response.status}` };
    }
    return { data: (await response.json()) as unknown, error: null };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : "request failed",
    };
  } finally {
    clearTimeout(timer);
  }
}

function adsStatus(launchd: LaunchdJob): SimpleJobStatus {
  const report = newestFile(ADS_DIR, /^\d{4}-\d{2}-\d{2}\.md$/);
  const runLog = newestFile(ADS_DIR, /^run-\d{4}-\d{2}-\d{2}\.log$/);
  const logText = runLog
    ? readTextIfPresent(path.join(ADS_DIR, runLog.name))
    : null;
  const failed = Boolean(logText && /exit=1|limit|error/i.test(logText));
  let tone: Tone = "ok";
  let summary = report
    ? `Last report ${report.name.replace(/\.md$/, "")}`
    : "No ads report on disk yet";
  if (!launchd.loaded) {
    tone = "bad";
    summary = "LaunchAgent is not loaded";
  } else if (failed) {
    tone = "bad";
    summary = `Last run failed${runLog ? ` (${runLog.name})` : ""}`;
  } else if (!report) {
    tone = "wait";
  }
  return {
    id: "ads-report",
    name: "Daily ads report",
    schedule: "Daily at 11:00 AM Mountain",
    tone,
    summary,
    detail: logText ? tailLines(logText, 3).join(" | ") : null,
    lastRunAt: (runLog ?? report)?.mtime.toISOString() ?? null,
    launchd,
  };
}

function affiliateStatus(launchd: LaunchdJob): SimpleJobStatus {
  const runLog = newestFile(AFFILIATE_DIR, /^run-\d{4}-\d{2}-\d{2}\.log$/);
  const logText = runLog
    ? readTextIfPresent(path.join(AFFILIATE_DIR, runLog.name))
    : null;
  const expired = Boolean(logText && /expired/i.test(logText));
  let tone: Tone = launchd.loaded ? "ok" : "bad";
  let summary = logText?.trim() || "No affiliate run log yet";
  if (!launchd.loaded) summary = "LaunchAgent is not loaded";
  else if (expired) tone = "wait";
  return {
    id: "affiliate-agent",
    name: "Affiliate agent",
    schedule: "Daily at 12:00 PM Mountain",
    tone,
    summary,
    detail: null,
    lastRunAt: runLog?.mtime.toISOString() ?? null,
    launchd,
  };
}

function discussionStatus(launchd: LaunchdJob): SimpleJobStatus {
  const state = readJsonIfPresent(path.join(DISCUSSION_DIR, "state.json"));
  const events = parseJsonlTail(
    readTextIfPresent(path.join(DISCUSSION_DIR, "events.jsonl")) ?? "",
    8,
  );
  const last = events.at(-1);
  let summary = "No discussion-reply state yet";
  let tone: Tone = launchd.loaded ? "idle" : "bad";
  const lastRunAt: string | null =
    typeof last?.time === "string" ? last.time : null;
  if (state && typeof state === "object") {
    const days = Object.entries(state as Record<string, unknown>).sort(
      ([a], [b]) => a.localeCompare(b),
    );
    const latest = days.at(-1);
    if (latest) {
      const [day, value] = latest;
      const status =
        value && typeof value === "object" && "status" in value
          ? String((value as { status: unknown }).status)
          : "unknown";
      summary = `${day}: ${status}`;
      tone = status === "sent" ? "ok" : "wait";
    }
  }
  if (!launchd.loaded) {
    tone = "bad";
    summary = "LaunchAgent is not loaded";
  }
  return {
    id: "discussion-replies",
    name: "Discussion replies",
    schedule: "Every 15 minutes",
    tone,
    summary,
    detail:
      typeof last?.event === "string"
        ? `Last event: ${last.event}`
        : tailLines(
            readTextIfPresent(path.join(DISCUSSION_DIR, "launchd.log")) ?? "",
            2,
          ).join(" | ") || null,
    lastRunAt,
    launchd,
  };
}

function videoStatus(): SimpleJobStatus {
  const label = "com.beemahealth.daily-video";
  const launchd: LaunchdJob = {
    label,
    loaded: false,
    running: false,
    pid: null,
    lastExit: null,
    plistPresent: fs.existsSync(path.join(LAUNCH_AGENTS_DIR, `${label}.plist`)),
  };
  return {
    id: "daily-video",
    name: "Daily video",
    schedule: "Not installed (plist exists in repo, not in LaunchAgents)",
    tone: "idle",
    summary: launchd.plistPresent
      ? "LaunchAgent plist is present"
      : "Scheduler is not installed",
    detail: "shorts/engine/scheduler is in the repo but not loaded on this Mac",
    lastRunAt: null,
    launchd,
  };
}

async function githubStatus(): Promise<OpsSnapshot["github"]> {
  const [prs, runs] = await Promise.all([
    run(
      "gh",
      [
        "pr",
        "list",
        "--repo",
        GITHUB_REPO,
        "--state",
        "open",
        "--limit",
        "20",
        "--json",
        "number,title,headRefName,url,isDraft",
      ],
      12000,
    ),
    run(
      "gh",
      [
        "run",
        "list",
        "--repo",
        GITHUB_REPO,
        "--workflow",
        "Combined staging",
        "--limit",
        "5",
        "--json",
        "databaseId,name,status,conclusion,url,createdAt,headSha",
      ],
      12000,
    ),
  ]);
  if (!prs.ok && !runs.ok) {
    return {
      ok: false,
      error: prs.stderr || runs.stderr || "gh unavailable",
      prs: [],
      combinedRuns: [],
    };
  }
  let parsedPrs: GithubPr[] = [];
  let parsedRuns: GithubRun[] = [];
  try {
    parsedPrs = prs.ok
      ? (
          JSON.parse(prs.stdout) as Array<{
            number: number;
            title: string;
            headRefName: string;
            url: string;
            isDraft: boolean;
          }>
        ).map((pr) => ({
          number: pr.number,
          title: pr.title,
          branch: pr.headRefName,
          url: pr.url,
          isDraft: pr.isDraft,
        }))
      : [];
  } catch {
    parsedPrs = [];
  }
  try {
    parsedRuns = runs.ok
      ? (
          JSON.parse(runs.stdout) as Array<{
            databaseId: number;
            name: string;
            status: string;
            conclusion: string | null;
            url: string;
            createdAt: string;
            headSha: string;
          }>
        ).map((item) => ({
          id: String(item.databaseId),
          name: item.name,
          status: item.status,
          conclusion: item.conclusion,
          url: item.url,
          createdAt: item.createdAt,
          headSha: item.headSha ?? null,
        }))
      : [];
  } catch {
    parsedRuns = [];
  }
  return {
    ok: prs.ok || runs.ok,
    error: prs.ok && runs.ok ? null : prs.stderr || runs.stderr || null,
    prs: parsedPrs,
    combinedRuns: parsedRuns,
  };
}

function blogStatus(
  listed: Map<string, { pid: number | null; lastExit: number | null }>,
): {
  blog: BlogStatus;
  launchd: LaunchdJob;
} {
  const launchd = launchdJob("com.beema.weekly-blog", listed);
  const state = publicBlogState(
    readJsonIfPresent(path.join(BLOG_DIR, "state.json")),
  );
  const events = parseJsonlTail(
    readTextIfPresent(path.join(BLOG_DIR, "events.jsonl")) ?? "",
    30,
  );
  const wait = latestBlogWait(events);
  const logTail = tailLines(
    readTextIfPresent(path.join(BLOG_DIR, "launchd.log")) ?? "",
    8,
  );
  const present = fs.existsSync(path.join(BLOG_DIR, "state.json"));
  return {
    launchd,
    blog: {
      present,
      ...state,
      phaseLabel: blogPhaseLabel(state.phase),
      tone: !launchd.loaded ? "bad" : blogTone(state.phase, state.blockReason),
      lastEvent: wait.lastEvent,
      lastEventAt: wait.lastEventAt,
      waitReason: wait.waitReason,
      retryAt: wait.retryAt,
      logTail,
    },
  };
}

export async function collectStatus(now = new Date()): Promise<OpsSnapshot> {
  const listedResult = await run("launchctl", ["list"], 5000);
  const listed = parseLaunchctlList(listedResult.stdout);
  const { blog } = blogStatus(listed);

  const blogPath = blog.slug ? `/blogs/${blog.slug}/` : null;
  const [production, staging, markerFetch, prodBlog, stagingBlog, github] =
    await Promise.all([
      probeUrl(`${SITE_URL}/`),
      probeUrl(`${STAGING_URL}/`),
      fetchJson(`${STAGING_URL}${STAGING_DEPLOYMENT_PATH}`),
      blogPath ? probeUrl(`${SITE_URL}${blogPath}`) : Promise.resolve(null),
      blogPath ? probeUrl(`${STAGING_URL}${blogPath}`) : Promise.resolve(null),
      githubStatus(),
    ]);

  const marker = parseStagingMarker(markerFetch.data);
  const blogMember = blog.stagingInputSha
    ? Object.values(marker?.members ?? {}).includes(blog.stagingInputSha)
    : false;

  const sites: SiteCard[] = [
    {
      id: "production",
      name: "Production",
      url: `${SITE_URL}/`,
      probe: production,
      marker: null,
      markerError: null,
      blogLive: prodBlog ? prodBlog.ok : null,
      blogUrl: blogPath ? `${SITE_URL}${blogPath}` : null,
    },
    {
      id: "staging",
      name: "Staging",
      url: `${STAGING_URL}/`,
      probe: staging,
      marker,
      markerError: markerFetch.error,
      blogLive: stagingBlog ? stagingBlog.ok : null,
      blogUrl: blogPath ? `${STAGING_URL}${blogPath}` : null,
    },
  ];

  const jobs = [
    discussionStatus(launchdJob("com.beema.discussion-replies", listed)),
    adsStatus(launchdJob("com.beema.ads-report", listed)),
    affiliateStatus(launchdJob("com.beema.affiliate-agent", listed)),
    videoStatus(),
  ];

  const attention: string[] = [];
  if (!production.ok) attention.push("Production homepage is not healthy");
  if (!staging.ok) attention.push("Staging homepage is not healthy");
  if (
    blog.phase === "staging_verify" &&
    blog.slug &&
    stagingBlog &&
    !stagingBlog.ok
  ) {
    attention.push(
      `Staging does not yet serve /blogs/${blog.slug}/ (HTTP ${stagingBlog.status ?? "error"})`,
    );
  }
  if (blog.stagingInputSha && marker && !blogMember) {
    attention.push(
      "Combined staging marker does not yet include the registered blog source",
    );
  }
  if (blog.blockReason)
    attention.push(`Blog automation blocked: ${blog.blockReason}`);
  if (!blog.present) attention.push("Weekly blog state file is missing");
  for (const job of jobs) {
    if (job.tone === "bad") attention.push(`${job.name}: ${job.summary}`);
  }
  if (!listedResult.ok) attention.push("Could not read launchctl job list");

  return {
    generatedAt: now.toISOString(),
    timezone: "America/Denver",
    nextQuarterHour: nextQuarterHour(now).toISOString(),
    attention,
    sites,
    blog,
    jobs,
    github,
  };
}
