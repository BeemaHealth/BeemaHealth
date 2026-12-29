# Beema creator outreach: how it works

## Daily run (12:00 Mountain, through Dec 23)

```mermaid
flowchart TD
  A[Start: 12:00 LaunchAgent] --> B[Read your Slack notes and approvals]
  B --> C[Check Instagram inbox and GRIN conversations]
  C --> D{New reply?}
  D -- yes --> E{Covered by your rules?}
  E -- yes --> F[Reply]
  E -- no or unsure --> G[Ask you in Slack and wait]
  D -- no --> H{Follow-up due?}
  H -- yes --> I[Send it, max 3]
  H -- no --> J[Log to sheet]
  F --> J
  G --> J
  I --> J
  J --> K[Summary to #matt-charlie-marketing]
```

## A creator's path

```mermaid
flowchart TD
  A[Contacted] --> B{Replies?}
  B -- no --> C[Follow-ups on day 1, 3, 7] --> D[Closed at day 14]
  B -- yes --> E{Affiliate, or uses our product for UGC?}
  E -- no --> F[Polite pass with the reason]
  E -- yes --> G[Negotiate within your limits]
  E -- ED paid skit, actor --> G
  G --> H[Contract]
  H --> I[Video] --> J[Approve video] --> K[Pay]
```

## Contract approval

```mermaid
flowchart TD
  A[Contract drafted] --> B[Dashboard: Waiting on Matt]
  B --> C{You approve?}
  C -- change something --> D[Write it in the note box] --> A
  C -- approve --> E[Posted to Slack]
  E --> F[Next run sends that exact version]
  F --> G{Creator accepts unchanged?}
  G -- yes --> H[Claude approves, this creator only]
  G -- changes a term --> B
```

## Two platforms

```mermaid
flowchart LR
  A[Same creator on Instagram and GRIN] --> B[Instagram is the live channel]
  A --> C[GRIN is closed: history only]
```

## Where things live
- Sheet "Claude Reach out memory": every message and status
- Dashboard: https://claude.ai/artifact/WM4coGLEQpMeY5jXUNwyDn
- Rules: RUNBOOK.md and responses-playbook.md
- Slack: #matt-charlie-marketing
