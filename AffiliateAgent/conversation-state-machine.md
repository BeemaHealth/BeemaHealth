# Conversation state machine

Every state row records: state, entered_at, responsible party, next action, follow-up deadline.

| State | Enter when | Next action | Owner |
|---|---|---|---|
| DISCOVERED | profile found, identity verified | qualify | agent |
| QUALIFIED_FOR_OUTREACH | adult, US, fit, no existing thread, variant assigned | draft DM | agent |
| OUTREACH_QUEUED | draft saved, awaiting send permission | send if enabled | agent |
| CONTACTED / AWAITING_RESPONSE | DM sent and verified in thread | wait, schedule day 1/3/7 | agent |
| FOLLOW_UP_DUE | next follow-up date reached, no reply | send latest due only | agent |
| INTERESTED | positive reply | answer questions from approved rules | agent |
| DISCUSSING_TERMS | asks about money or terms | answer only if APPROVED, else escalate | agent / Matt |
| QUALIFIED_AFFILIATE | fits and wants affiliate | move to agreement | agent |
| AGREED_IN_PRINCIPLE | creator agrees (not a contract) | collect info | agent |
| COLLECTING_CONTRACT_INFORMATION | gathering fields | ask only for missing fields | agent |
| READY_FOR_CONTRACT | all fields collected | Slack handoff | Matt |
| AWAITING_MATT_APPROVAL / AWAITING_CHIEF_OF_STAFF_DECISION | decision needed | check Slack hourly, reminder after 24h | Matt |
| UGC_FALLBACK_REVIEW | creator wants upfront pay | approval request, no offer yet | Matt |
| HANDED_OFF | Slack handoff posted, slot freed | track contract task | Matt |
| CONTRACT_SENT / CONTRACT_SIGNED / ONBOARDED | only on verified evidence from Matt or documents | none | Matt |
| DECLINED / UNRESPONSIVE | decline, or day 14 silence | close, free slot | agent |
| DO_NOT_CONTACT | asked to stop | never message again | terminal |
| BLOCKED | protected thread, restriction, or unverifiable | flag in sheet | Matt |

DECLINED, UNRESPONSIVE, DO_NOT_CONTACT, BLOCKED never restart an outreach sequence without Matt's authorization. A reply stops the unanswered sequence immediately.
