# Sheet schema (target; NOT yet applied)

The sheet is currently empty (single blank "Sheet1"). The Drive connector reports canEdit=false on it (file was not created via the connector), so tabs could not be added from here.

Tabs and headers (row 1):
- Creator Pipeline: creator_id, ig_username, name, profile_url, dm_url, discovery_source, category, variant, state, state_entered_at, initial_outreach_at, last_inbound_at, last_outbound_at, last_msg_fingerprint, followup_count, followup_dates, next_followup_at, next_action, responsible, approval_required, matt_notified, cos_notified, contract_status, attribution_status, origin_verified (TRUE required), last_updated
- Conversation Memory: creator_id, summary, verified_commitments, key_excerpts, open_questions, comp_expectations, contract_info_collected, contract_info_missing, updated_at
- Affiliate Compensation Rules: program, product, commission_usd, customer_discount_usd, status (PROPOSED/APPROVED), approved_by, approved_at, source_link, conflicts_with_site_promo
- Outreach Experiments: campaign, variant, sent, replies, positive, qualified, agreed, contract_ready, signed, activated, purchases, revenue, cost
- Approval Requests: approval_id, creator_id, type, terms, status, requested_at, slack_permalink, approver, decided_at
- Performance Dashboard: daily and weekly rollups
- Execution Logs: run_id, started, ended, actions, errors, dry_run
- Agent Configuration: outreach_enabled (FALSE), active_cap (30), run_lock, cutoff_date (2026-12-06), timezone
- Outstanding Business Decisions: decision_id, question, owner, status
- Message Log: sent_at, creator_id, ig_username, direction (OUT), exact_text, thread_url, variant, state_before, state_after, reason_for_wording, source_content_or_message_referenced, rule_applied, fingerprint, matt_feedback (blank column for Matt's notes)
