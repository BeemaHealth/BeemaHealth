# Chief of Staff integration (PROPOSAL, nothing applied)

Findings: the existing Chief of Staff is the `beema-signal-chief-of-staff` plugin. It stores state only in two Slack Lists (Founder Priorities `F0BTUSGP2KZ`, Kenneth Requests `F0BV4FY83DE`), and names Charlie Beebout as primary approval authority. No separate "Chief of Staff" Slack channel exists. Its skill forbids creating new Lists and limits auto mode to a single DM briefing.

Proposed minimal integration (needs approval, since it touches an existing automation):
- Add one Founder List item per decision or handoff the agent raises, titled with prefix "Affiliate:", linking the sheet row. No new List.
- Add to the Chief of Staff audit sources: the sheet tabs Approval Requests, Outstanding Business Decisions, Performance Dashboard (matt.aertker@beemahealth.com already owner).
- Daily report destination: Charlie's or Matt's DM, per Matt's choice (open question below).

Open question: the brief names Matt as approval authority, the Chief of Staff skill names Charlie. Confirm who may approve affiliate requests.
