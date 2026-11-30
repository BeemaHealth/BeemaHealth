"""Gmail draft creation, with a fake IMAP server. All data is made up."""

from __future__ import annotations

import unittest

from mailer.testing_support import make_patient  # noqa: F401 - sets the test key

from mailer.campaigns import load_campaigns
from mailer.draft_emails import BULK_HEADERS, create_drafts
from mailer.import_csv import Row

ROWS = [
    Row(2, "Orin", "orin@example.com", "weight-loss"),
    Row(3, "Pia", "pia@example.com", "tadalafil"),
    Row(4, "Pia", "pia@example.com", "sildenafil"),
]


class FakeImap:
    def __init__(self, existing=()):
        self.existing = set(existing)  # (folder, address)
        self.appended = []
        self.folder = ""

    def list(self):
        return "OK", [
            b'(\\HasNoChildren \\Drafts) "/" "[Gmail]/Drafts"',
            b'(\\HasNoChildren \\Sent) "/" "[Gmail]/Sent Mail"',
        ]

    def select(self, folder, readonly=False):
        self.folder = folder
        return "OK", [b"1"]

    def search(self, _charset, _to, address, *_rest):
        hit = (self.folder, address.strip('"')) in self.existing
        return "OK", [b"1" if hit else b""]

    def append(self, folder, flags, _date, raw):
        self.appended.append((folder, flags, raw))
        return "OK", [b""]


class DraftTests(unittest.TestCase):
    def run_drafts(self, client, **kwargs):
        return create_drafts(
            client, ROWS, load_campaigns(), "support@beemahealth.com", **kwargs
        )

    def test_one_draft_per_person_without_bulk_headers(self):
        client = FakeImap()
        created, skipped = self.run_drafts(client)
        self.assertEqual(sum(created.values()), 2)
        self.assertEqual(skipped, [(4, "same email as an earlier row")])
        for folder, flags, raw in client.appended:
            self.assertEqual((folder, flags), ('"[Gmail]/Drafts"', "(\\Draft)"))
            for header in BULK_HEADERS:
                self.assertNotIn(f"\n{header}:".encode(), raw)

    def test_skips_existing_drafts_and_sent_mail(self):
        client = FakeImap(
            {
                ('"[Gmail]/Drafts"', "orin@example.com"),
                ('"[Gmail]/Sent Mail"', "pia@example.com"),
            }
        )
        created, _ = self.run_drafts(client)
        self.assertEqual(sum(created.values()), 0)
        created, _ = self.run_drafts(client, include_sent=True)
        self.assertEqual(dict(created), {"tadalafil": 1})


if __name__ == "__main__":
    unittest.main()
