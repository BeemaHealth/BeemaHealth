"""Create one Gmail draft per CSV row in the support inbox. Sends nothing.

    python3 -m mailer.draft_emails "/path/to/patients.csv"

Same PII rule as import_csv: prints counts, row numbers, and fixed labels only.
Safe to run again: an address that already has this draft, or was already sent
this subject, is skipped (--include-sent ignores the Sent check, for testing).
"""

from __future__ import annotations

import argparse
import imaplib
import re
import sys
import time
from collections import Counter
from datetime import datetime
from email.message import EmailMessage
from email.utils import formatdate
from pathlib import Path
from typing import Sequence

from mailer.campaigns import Campaign, load_campaigns
from mailer.crypto import ConfigError, default_env_path, load_dotenv
from mailer.emailing import build_message, smtp_settings
from mailer.import_csv import CAMPAIGN_PREFIX, Row, parse_rows, read_text
from mailer.store import DEFAULT_CTA, DENVER, Patient

IMAP_HOST = "imap.gmail.com"
# Bulk-mail headers that do not belong on a hand-sent email.
BULK_HEADERS = ("List-ID", "List-Unsubscribe", "BIMI-Selector", "Organization")


def draft_message(row: Row, campaign: Campaign, from_header: str) -> EmailMessage:
    patient = Patient(
        id="draft",
        first_name=row.first_name,
        email=row.email,
        interest=row.product,
        product=row.product,
        status="abandoned",
        abandoned_at=None,
        cta_url=DEFAULT_CTA,
    )
    message = build_message(
        patient,
        campaign.steps[0],
        row.email,
        campaign.cta_url,
        from_header=from_header,
        year=datetime.now(tz=DENVER).year,
        extras=campaign.extras,
        show_header=campaign.show_header,
        show_footer=campaign.show_footer,
        compact_footer=campaign.compact_footer,
        from_name=campaign.from_name,
        reply_to=campaign.reply_to,
    )
    for header in BULK_HEADERS:
        del message[header]
    message["Date"] = formatdate(localtime=True)
    return message


def special_folder(client, flag: str) -> str:
    """Gmail's folder carrying `flag` (names differ by account language)."""
    _status, lines = client.list()
    for line in lines:
        text = line.decode("utf-8", errors="replace")
        match = re.search(r'"([^"]*)"\s*$', text)
        if match and flag in text.split(")", 1)[0]:
            return f'"{match.group(1)}"'
    raise ConfigError(f"Could not find the Gmail {flag} folder.")


def has_message(client, folder: str, address: str, subject: str) -> bool:
    status, _ = client.select(folder, readonly=True)
    if status != "OK":
        raise ConfigError("Could not open a Gmail folder.")
    # `address` passed valid_email, so it cannot contain quotes or newlines.
    status, data = client.search(None, "TO", f'"{address}"', "SUBJECT", f'"{subject}"')
    if status != "OK":
        raise ConfigError("Gmail search failed.")
    return bool(data and data[0].split())


def create_drafts(
    client,
    rows: Sequence[Row],
    campaigns,
    from_header: str,
    *,
    include_sent: bool = False,
) -> tuple[Counter, list[tuple[int, str]]]:
    if {CAMPAIGN_PREFIX + row.product for row in rows} - set(campaigns):
        raise ConfigError("A Black Friday campaign file is missing from campaigns/.")
    drafts = special_folder(client, "\\Drafts")
    sent = special_folder(client, "\\Sent")
    created: Counter = Counter()
    skipped: list[tuple[int, str]] = []
    seen: set[str] = set()
    for row in rows:
        if row.email in seen:
            skipped.append((row.number, "same email as an earlier row"))
            continue
        seen.add(row.email)
        campaign = campaigns[CAMPAIGN_PREFIX + row.product]
        message = draft_message(row, campaign, from_header)
        subject = str(message["Subject"])
        if has_message(client, drafts, row.email, subject):
            skipped.append((row.number, "draft already exists"))
            continue
        if not include_sent and has_message(client, sent, row.email, subject):
            skipped.append((row.number, "already sent"))
            continue
        status, _ = client.append(
            drafts, "(\\Draft)", imaplib.Time2Internaldate(time.time()), message.as_bytes()
        )
        if status != "OK":
            raise ConfigError(f"Gmail rejected the draft for row {row.number}.")
        created[row.product] += 1
    return created, skipped


def run(args: argparse.Namespace) -> str:
    load_dotenv(args.env or default_env_path())
    rows, problems = parse_rows(read_text(args.csv_file.expanduser()))
    settings = smtp_settings()
    client = imaplib.IMAP4_SSL(IMAP_HOST, timeout=30)
    try:
        client.login(settings["user"], settings["password"])
        created, skipped = create_drafts(
            client,
            rows,
            load_campaigns(),
            settings["from_header"],
            include_sent=args.include_sent,
        )
    finally:
        try:
            client.logout()
        except (OSError, imaplib.IMAP4.error):
            pass
    lines = [f"Drafts created: {sum(created.values())}. Nothing was sent."]
    lines.extend(f"  {product}: {count}" for product, count in sorted(created.items()))
    skipped = sorted([*problems, *skipped])
    lines.append(f"Skipped: {len(skipped)}")
    lines.extend(f"  row {number}: {reason}" for number, reason in skipped)
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Create Gmail drafts from a CSV")
    parser.add_argument("csv_file", type=Path)
    parser.add_argument("--include-sent", action="store_true")
    parser.add_argument("--env", type=Path, default=None)
    args = parser.parse_args(argv)
    try:
        print(run(args))
    except ConfigError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    except Exception as exc:  # noqa: BLE001 - messages can quote addresses
        print(
            f"Draft creation failed ({type(exc).__name__}). Some drafts may exist; "
            "running again skips them.",
            file=sys.stderr,
        )
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
