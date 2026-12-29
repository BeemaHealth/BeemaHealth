#!/usr/bin/env python3
"""Post to #matt-charlie-marketing as the Beema Chief of Staff Slack app.

Usage: python3 slack_post.py <message-file> [thread_ts]
Token: ~/.config/beema/slack-cos-token (placed by Matt; never print it).
"""
import json, sys, urllib.request
from pathlib import Path

URL = "https://slack.com/api/chat.postMessage"
CHANNEL = "C0BUDF3CNAD"
TOKEN_FILE = Path.home() / ".config/beema/slack-cos-token"

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    if not TOKEN_FILE.exists():
        sys.exit("NO_TOKEN: post with the Slack connector instead and say the app token is not set up.")
    body = {"channel": CHANNEL, "text": Path(sys.argv[1]).read_text(encoding="utf-8")}
    if len(sys.argv) > 2:
        body["thread_ts"] = sys.argv[2]
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={
        "Authorization": "Bearer " + TOKEN_FILE.read_text().strip(),
        "Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(req, timeout=60) as res:
        out = json.load(res)
    if not out.get("ok"):
        sys.exit("SLACK_ERROR: " + str(out.get("error")))
    print("posted", out["ts"])

if __name__ == "__main__":
    main()
