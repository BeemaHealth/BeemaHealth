#!/usr/bin/env python3
"""Read and write the "Claude Reach out memory" sheet through the Sheets API.

Auth is keyless: gcloud (signed in as a Beema user) impersonates a service
account that has editor access to this one sheet. Nothing secret is stored here.

Usage:
  sheet.py creators                 one line per creator (status, next step)
  sheet.py get <handle|creator_id>  creator record plus full message history
  sheet.py log rows.json            append messages (list of objects), deduped
  sheet.py upsert creators.json     add or update creator records (list of objects)
  sheet.py status                   rebuild the human-readable Status tab
  sheet.py setup                    create tabs/headers if missing

All values are written RAW, so creator text is never run as a formula.
"""

import hashlib
import json
import subprocess
import sys
import urllib.parse
import urllib.request

SHEET_ID = "1SxG8gdpvaay-cg5gUvVOEwBV9lp9xLpnAOePTZOJUs4"
SERVICE_ACCOUNT = "affiliate-sheets@beema-affiliate-agent.iam.gserviceaccount.com"
SCOPE = "https://www.googleapis.com/auth/spreadsheets"
API = f"https://sheets.googleapis.com/v4/spreadsheets/{SHEET_ID}"

MESSAGES = "Message Log"
CREATORS = "Creators"
STATUS = "Status"
STATUS_COLS = [
    "name", "platform", "handle", "status", "conversation_summary", "last_message",
    "follow_up_scheduled", "not_qualified_reason", "waiting_on_matt_for",
    "slack_sent_at", "last_activity",
]
MESSAGE_COLS = [
    "sent_at", "creator_id", "ig_username", "direction", "exact_text", "thread_url",
    "variant", "state_before", "state_after", "reason_for_wording",
    "source_content_referenced", "rule_applied", "fingerprint", "matt_feedback",
]
CREATOR_COLS = [
    "creator_id", "ig_username", "name", "status", "summary", "last_inbound_at",
    "last_inbound_text", "last_outbound_at", "promised", "next_step",
    "next_step_due", "followup_style", "followup_count", "thread_url", "updated_at",
    "not_qualified_reason", "waiting_on_matt", "slack_sent_at", "platform", "archived",
]

_token = None


def token():
    global _token
    if _token is None:
        _token = subprocess.run(
            ["gcloud", "auth", "print-access-token",
             f"--impersonate-service-account={SERVICE_ACCOUNT}", f"--scopes={SCOPE}"],
            check=True, capture_output=True, text=True,
        ).stdout.strip()
    return _token


def call(method, path, body=None):
    req = urllib.request.Request(
        API + path,
        method=method,
        data=None if body is None else json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {token()}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.load(resp)


def a1(tab, rng=""):
    return urllib.parse.quote(f"'{tab}'" + (f"!{rng}" if rng else ""), safe="")


def read(tab, cols):
    values = call("GET", f"/values/{a1(tab)}").get("values", [])
    return [dict(zip(cols, row + [""] * (len(cols) - len(row)))) for row in values[1:] if any(row)]


def write_all(tab, cols, rows):
    """Rewrite a tab from records, header first."""
    values = [cols] + [[str(r.get(c, "")) for c in cols] for r in rows]
    call("POST", f"/values/{a1(tab)}:clear", {})
    call("PUT", f"/values/{a1(tab, 'A1')}?valueInputOption=RAW", {"values": values})


def pad_time(stamp):
    """'2026-12-16 7:21' -> '2026-12-16 07:21' so text timestamps sort correctly."""
    day, _, clock = stamp.partition(" ")
    hour, colon, rest = clock.partition(":")
    return f"{day} {hour.zfill(2)}:{rest}" if colon else stamp


def fingerprint(row):
    raw = "|".join([row.get("ig_username", ""), row.get("direction", ""), row.get("exact_text", "")])
    return hashlib.sha1(raw.encode()).hexdigest()[:12]


def log(new_rows):
    rows = read(MESSAGES, MESSAGE_COLS)
    for r in rows:
        r["fingerprint"] = r["fingerprint"] or fingerprint(r)
    seen = {r["fingerprint"] for r in rows}
    added = []
    for r in new_rows:
        r["fingerprint"] = fingerprint(r)
        if r["fingerprint"] not in seen:
            seen.add(r["fingerprint"])
            added.append(r)
    for r in rows + added:
        r["sent_at"] = pad_time(r.get("sent_at", ""))
    write_all(MESSAGES, MESSAGE_COLS, sorted(rows + added, key=lambda r: r.get("sent_at", "")))
    return len(added)


def upsert(records):
    rows = {r["ig_username"]: r for r in read(CREATORS, CREATOR_COLS)}
    for rec in records:
        rows.setdefault(rec["ig_username"], {}).update(rec)
    write_all(CREATORS, CREATOR_COLS, sorted(rows.values(), key=lambda r: r.get("creator_id", "")))
    return len(records)


def status_row(c, mine):
    """One human-readable status line, derived so it never goes stale."""
    mine = [m for m in mine if m.get("direction") != "SYSTEM"]
    last = mine[-1] if mine else {}
    state = c.get("status", "")
    due = c.get("next_step_due", "")
    if state in ("DECLINED", "NOT_QUALIFIED", "DO_NOT_CONTACT"):
        label, due = "Not qualified", ""
    elif state == "UNRESPONSIVE":
        label, due = "Closed, no reply", ""
    elif c.get("waiting_on_matt"):
        label = "Waiting on Matt"
    elif state in ("NEEDS_REVIEW", "NEEDS_REPLY"):
        label = "Needs our reply"
    elif last.get("direction") == "IN":
        label = "Needs our reply"
    elif due:
        label = "Follow-up scheduled"
    else:
        label = "Waiting on their reply"
    if c.get("archived"):
        label, due = ("Trash" if c["archived"] == "trash" else "Future partner"), ""
    who = {"IN": "Them", "OUT": "Us"}.get(last.get("direction"), "")
    text = " ".join(last.get("exact_text", "").split())
    return {
        "name": c.get("name", ""), "platform": c.get("platform") or "Instagram",
        "handle": "" if c.get("ig_username", "").startswith("grin-") else "@" + c.get("ig_username", ""), "status": label,
        "conversation_summary": c.get("summary", ""),
        "last_message": f"{who}: {text[:160]}" if who else "",
        "follow_up_scheduled": due, "not_qualified_reason": c.get("not_qualified_reason", ""),
        "waiting_on_matt_for": c.get("waiting_on_matt", ""),
        "slack_sent_at": c.get("slack_sent_at", ""), "last_activity": last.get("sent_at", ""),
    }


def rebuild_status():
    msgs = sorted(read(MESSAGES, MESSAGE_COLS), key=lambda r: pad_time(r["sent_at"]))
    rows = [status_row(c, [m for m in msgs if m["ig_username"] == c["ig_username"]])
            for c in read(CREATORS, CREATOR_COLS)]
    order = ["Waiting on Matt", "Needs our reply", "Follow-up scheduled",
             "Waiting on their reply", "Closed, no reply", "Not qualified",
             "Future partner", "Trash"]
    rows.sort(key=lambda r: r["last_activity"], reverse=True)
    rows.sort(key=lambda r: order.index(r["status"]))
    write_all(STATUS, STATUS_COLS, rows)
    return len(rows)


def setup():
    titles = [s["properties"]["title"] for s in call("GET", "?fields=sheets.properties")["sheets"]]
    if CREATORS not in titles:
        call("POST", ":batchUpdate", {"requests": [{"addSheet": {"properties": {
            "title": CREATORS, "gridProperties": {"frozenRowCount": 1}}}}]})
        write_all(CREATORS, CREATOR_COLS, [])
    if STATUS not in titles:
        call("POST", ":batchUpdate", {"requests": [{"addSheet": {"properties": {
            "title": STATUS, "index": 0, "gridProperties": {"frozenRowCount": 1}}}}]})


def payload(argv):
    """JSON from a file argument (preferred for unattended runs) or stdin."""
    if len(argv) > 2:
        with open(argv[2], encoding="utf-8") as fh:
            return json.load(fh)
    return json.load(sys.stdin)


def main(argv):
    cmd = argv[1] if len(argv) > 1 else ""
    if cmd == "creators":
        for r in read(CREATORS, CREATOR_COLS):
            if r.get("archived"):
                print(f"{r['creator_id']}  @{r['ig_username']}  ARCHIVED ({r['archived']}) - do not read, message or follow up")
                continue
            print(f"{r['creator_id']}  @{r['ig_username']}  {r['status']}  -> {r['next_step']} {r['next_step_due']}".rstrip())
    elif cmd == "get" and len(argv) > 2:
        key = argv[2].lstrip("@").lower()
        match = lambda r: key in (r["ig_username"].lower(), r["creator_id"].lower())
        print(json.dumps({
            "creator": next((r for r in read(CREATORS, CREATOR_COLS) if match(r)), None),
            "messages": [
                {k: r[k] for k in ("sent_at", "direction", "exact_text", "matt_feedback") if r[k]}
                for r in read(MESSAGES, MESSAGE_COLS) if match(r)
            ],
        }, ensure_ascii=False, indent=1))
    elif cmd == "archive" and len(argv) > 3 and argv[3] in ("future", "trash", "off"):
        match = [r for r in read(CREATORS, CREATOR_COLS) if r["creator_id"] == argv[2]]
        if not match:
            print("no such creator_id")
            return 1
        upsert([{"ig_username": match[0]["ig_username"], "archived": "" if argv[3] == "off" else argv[3]}])
        rebuild_status()
        print(f"{argv[2]} archived={argv[3]}")
    elif cmd == "log":
        print(f"added {log(payload(argv))} message(s)")
        rebuild_status()
    elif cmd == "upsert":
        print(f"saved {upsert(payload(argv))} creator(s)")
        rebuild_status()
    elif cmd == "status":
        print(f"rebuilt Status tab: {rebuild_status()} rows")
    elif cmd == "setup":
        setup()
        print("ok")
    else:
        print(__doc__)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
