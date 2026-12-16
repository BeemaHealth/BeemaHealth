# Approval workflow

Ids: `AFF-APPROVAL-0001`, incrementing, from the sheet tab Approval Requests.

Request contents: creator and handle, profile link, DM link, summary, category, decision requested, proposed terms, why needed, concerns, open info, recommendation.

Valid approval: an explicit written yes or no in Slack, from an authorized approver's user id (Matt `U0BFM2835QE`; Charlie `U0BLKRAJSPN` pending confirmation), in the thread of that request id, naming or replying to the exact terms. Emoji-only reactions, silence, other people, or edits to terms are not approval. Terms changed after the request require a new request. Record approver, Slack permalink, and timestamp in the sheet.

KNOWN PROBLEM: the connected Slack session is logged in as Matt (U0BFM2835QE). Messages the agent posts therefore appear to come from Matt, so the agent's posts cannot be told apart from Matt's replies by user id. Fix needed: post as a bot or the support account, or require approvals to include the literal request id plus "APPROVE" typed by a human, and ignore anything the agent itself posted (track posted message timestamps in the sheet).

Reminders: one reminder per request after 24 hours, then daily at most.
