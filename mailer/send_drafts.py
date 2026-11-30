"""Send the Gmail drafts that belong to a CSV, then remove each sent draft.

    python3 -m mailer.send_drafts "/path/to/patients.csv"                  # check only
    python3 -m mailer.send_drafts "/path/to/patients.csv" --send --expect 58

Only drafts with the Black Friday subject and a single To address found in the
CSV (no Cc or Bcc) are sent, exactly as they sit in Gmail. Anyone already sent
the subject, or who has emailed "unsubscribe", is held back. Safe to run again.

Same PII rule as import_csv: prints counts and fixed labels only.
"""

from __future__ import annotations

import argparse
import imaplib
import smtplib
import ssl
import sys
import time
from dataclasses import dataclass, field
from email import message_from_bytes, policy
from email.message import EmailMessage
from email.utils import formatdate, getaddresses
from pathlib import Path
from typing import Collection

from mailer.crypto import ConfigError, default_env_path, load_dotenv
from mailer.draft_emails import IMAP_HOST, has_message, special_folder
from mailer.emailing import smtp_settings
from mailer.import_csv import parse_rows, read_text

SUBJECT = "Before December 1"
PAUSE_SECONDS = 4


@dataclass
class Queued:
    uid: bytes
    address: str
    message: EmailMessage


@dataclass
class Check:
    ready: list[Queued] = field(default_factory=list)
    already_sent: int = 0
    unsubscribed: int = 0
    duplicate: int = 0


def _select(client, folder: str, readonly: bool) -> None:
    status, _ = client.select(folder, readonly=readonly)
    if status != "OK":
        raise ConfigError("Could not open a Gmail folder.")


def matching_drafts(client, drafts: str, wanted: Collection[str]) -> list[Queued]:
    _select(client, drafts, True)
    status, data = client.uid("SEARCH", None, "SUBJECT", f'"{SUBJECT}"')
    if status != "OK":
        raise ConfigError("Gmail search failed.")
    found: list[Queued] = []
    for uid in data[0].split():
        status, parts = client.uid("FETCH", uid, "(BODY.PEEK[])")
        if status != "OK":
            raise ConfigError("Could not read a draft.")
        message = message_from_bytes(parts[0][1], policy=policy.default)
        to = [a.lower() for _n, a in getaddresses(message.get_all("To", [])) if a]
        if str(message["Subject"]).strip() != SUBJECT or len(to) != 1:
            continue
        if message["Cc"] or message["Bcc"] or to[0] not in wanted:
            continue
        found.append(Queued(uid, to[0], message))
    return found


def has_unsubscribe(client, all_mail: str, address: str) -> bool:
    _select(client, all_mail, True)
    status, data = client.search(None, "FROM", f'"{address}"', "TEXT", '"unsubscribe"')
    if status != "OK":
        raise ConfigError("Gmail search failed.")
    return bool(data and data[0].split())


def check_drafts(client, wanted: Collection[str]) -> tuple[Check, str]:
    drafts = special_folder(client, "\\Drafts")
    sent = special_folder(client, "\\Sent")
    all_mail = special_folder(client, "\\All")
    result = Check()
    seen: set[str] = set()
    for item in matching_drafts(client, drafts, wanted):
        if item.address in seen:
            result.duplicate += 1
            continue
        seen.add(item.address)
        if has_message(client, sent, item.address, SUBJECT):
            result.already_sent += 1
        elif has_unsubscribe(client, all_mail, item.address):
            result.unsubscribed += 1
        else:
            result.ready.append(item)
    return result, drafts


def send_queued(client, drafts: str, queue, smtp, pause: float = PAUSE_SECONDS) -> tuple[int, str]:
    """Return (number sent, error type name or ""). Stops at the first failure."""
    sent = 0
    try:
        for item in queue:
            del item.message["Date"]
            item.message["Date"] = formatdate(localtime=True)
            smtp.send_message(item.message)
            sent += 1
            _select(client, drafts, False)
            client.uid("STORE", item.uid, "+FLAGS", "(\\Deleted)")
            client.uid("EXPUNGE", item.uid)
            if sent < len(queue):
                time.sleep(pause)
    except Exception as exc:  # noqa: BLE001 - messages can quote addresses
        return sent, type(exc).__name__
    return sent, ""


def run(args: argparse.Namespace) -> str:
    load_dotenv(args.env or default_env_path())
    rows, problems = parse_rows(read_text(args.csv_file.expanduser()))
    wanted = {row.email for row in rows}
    settings = smtp_settings()
    client = imaplib.IMAP4_SSL(IMAP_HOST, timeout=30)
    client.login(settings["user"], settings["password"])
    check, drafts = check_drafts(client, wanted)
    lines = [
        f"CSV addresses: {len(wanted)} (unusable rows: {len(problems)})",
        f"Drafts ready to send: {len(check.ready)}",
        f"Held, already sent: {check.already_sent}",
        f"Held, wrote 'unsubscribe': {check.unsubscribed}",
        f"Extra duplicate drafts ignored: {check.duplicate}",
    ]
    if not args.send:
        return "\n".join(["CHECK ONLY. Nothing was sent.", *lines])
    if len(check.ready) != args.expect:
        raise ConfigError(
            f"Expected {args.expect} drafts but found {len(check.ready)}. Nothing was sent."
        )
    with smtplib.SMTP(settings["host"], int(settings["port"]), timeout=30) as smtp:
        smtp.starttls(context=ssl.create_default_context())
        smtp.login(settings["user"], settings["password"])
        count, error = send_queued(client, drafts, check.ready, smtp)
    lines.append(f"SENT: {count} of {len(check.ready)}")
    if error:
        lines.append(f"Stopped on {error}. Run the check again before resuming.")
    lines.append(
        f"Matching drafts still in Gmail: {len(matching_drafts(client, drafts, wanted))}"
    )
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Send a CSV's Gmail drafts")
    parser.add_argument("csv_file", type=Path)
    parser.add_argument("--send", action="store_true")
    parser.add_argument("--expect", type=int, default=-1)
    parser.add_argument("--env", type=Path, default=None)
    args = parser.parse_args(argv)
    try:
        print(run(args))
    except ConfigError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    except Exception as exc:  # noqa: BLE001
        print(f"Failed ({type(exc).__name__}). Details hidden to protect PII.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
