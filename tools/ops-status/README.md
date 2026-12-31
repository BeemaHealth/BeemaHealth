# Beema ops status

Local-only dashboard for automation and site health. It does not deploy, tick
LaunchAgents, or change Slack. It is not part of the marketing site build.

## Start

From the repository root:

```bash
npm run ops
```

Open [http://127.0.0.1:8790](http://127.0.0.1:8790).

The page refreshes every 10 seconds and shows:

- Production and staging homepage health
- Combined staging marker (`/staging-deployment.json`)
- Weekly blog phase, wait reason, and whether this week's article is live
- Discussion replies, ads report, affiliate agent, and daily video scheduler
- Open GitHub PRs and recent Combined staging workflow runs

Founder interview answers are never returned by `/api/status`.

## Tests

```bash
npm run ops:test
```
