"""Draft sending, with fake IMAP and SMTP. All data is made up."""

from __future__ import annotations

import unittest
from email.message import EmailMessage

from mailer.testing_support import make_patient  # noqa: F401 - sets the test key

from mailer.send_drafts import SUBJECT, check_drafts, send_queued


def raw(to: str, subject: str = SUBJECT, cc: str = "") -> bytes:
    message = EmailMessage()
    message["To"], message["Subject"] = to, subject
    if cc:
        message["Cc"] = cc
    message.set_content("hi")
    return message.as_bytes()


class FakeImap:
    def __init__(self, drafts, sent=(), unsubscribed=()):
        self.drafts, self.sent, self.unsubscribed = dict(drafts), set(sent), set(unsubscribed)
        self.deleted, self.folder = [], ""

    def list(self):
        return "OK", [
            b'(\\Drafts) "/" "D"', b'(\\Sent) "/" "S"', b'(\\All) "/" "A"',
        ]

    def select(self, folder, readonly=False):
        self.folder = folder
        return "OK", [b"1"]

    def uid(self, command, *args):
        if command == "SEARCH":
            return "OK", [b" ".join(self.drafts)]
        if command == "FETCH":
            return "OK", [(b"x", self.drafts[args[0]])]
        if command == "EXPUNGE":
            self.deleted.append(args[0])
        return "OK", [b""]

    def search(self, _charset, key, address, *_rest):
        pool = self.sent if key == "TO" else self.unsubscribed
        return "OK", [b"1" if address.strip('"') in pool else b""]


class FakeSmtp:
    def __init__(self, fail_after=99):
        self.fail_after, self.sent = fail_after, []

    def send_message(self, message):
        if len(self.sent) >= self.fail_after:
            raise OSError("zelda@example.com")
        self.sent.append(str(message["To"]))


WANTED = {f"p{i}@example.com" for i in range(6)}
DRAFTS = {
    b"1": raw("p0@example.com"),
    b"2": raw("p1@example.com"),
    b"3": raw("p2@example.com"),
    b"4": raw("p3@example.com"),
    b"5": raw("outsider@example.com"),
    b"6": raw("p4@example.com", subject="Re: " + SUBJECT),
    b"7": raw("p5@example.com", cc="x@example.com"),
    b"8": raw("p0@example.com"),
}


class SendDraftTests(unittest.TestCase):
    def test_only_clean_csv_drafts_are_ready(self):
        client = FakeImap(DRAFTS, sent={"p2@example.com"}, unsubscribed={"p3@example.com"})
        check, _ = check_drafts(client, WANTED)
        self.assertEqual([q.address for q in check.ready], ["p0@example.com", "p1@example.com"])
        self.assertEqual((check.already_sent, check.unsubscribed, check.duplicate), (1, 1, 1))

    def test_stops_on_failure_and_keeps_unsent_drafts(self):
        client = FakeImap(DRAFTS)
        check, drafts = check_drafts(client, WANTED)
        count, error = send_queued(client, drafts, check.ready, FakeSmtp(fail_after=2), pause=0)
        self.assertEqual((count, error), (2, "OSError"))
        self.assertEqual(client.deleted, [b"1", b"2"])


if __name__ == "__main__":
    unittest.main()
