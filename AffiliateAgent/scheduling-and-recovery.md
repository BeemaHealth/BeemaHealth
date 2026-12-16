# Scheduling and recovery

Requirement: hourly 8:00-18:00 America/Denver, 7 days. Cron form: `7 8-18 * * *` with TZ America/Denver (off-minute on purpose).

Status: NOT SCHEDULED. Findings:
- Claude Code CronCreate is session-only (gone when the session ends, auto-expires after 30 days, fires only while the REPL is idle). Not suitable for unattended operation.
- Browser steps need Chrome open and logged in to the beemahealth Instagram with the Claude in Chrome extension connected, and the Mac awake. Verified today: Chrome is logged in to Instagram (inbox readable). NOT verified: unattended run, wake behavior, Google/Slack account used.
- Existing precedent: a user crontab runs `beema-daily-ads-report.sh` daily. macOS launchd cannot read ~/Documents (memory note), so use a Terminal wrapper like the nightly video job.
- Recommended: local scheduler running `claude -p` with this folder, plus `caffeinate`, tested with a dry run before enabling.

Lock: sheet tab Agent Configuration cell `run_lock` = `{run_id, started_at}`. Stale after 45 min. Write, re-read, confirm own run_id before proceeding. Always release.

Crash recovery: before any send, write an intent row (creator, message hash, `PENDING_SEND`). After sending, open the thread, verify the message text appears, mark `SENT` with a fingerprint. On a start-up finding `PENDING_SEND`, inspect the thread first and never resend blindly.

Missed runs: compute due follow-ups from the original outreach date. Send only the latest due step, and mark skipped steps as `SKIPPED_MISSED`.
