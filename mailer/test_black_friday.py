"""Black Friday campaigns, personal sender settings, and per-send saving."""

from __future__ import annotations

import shutil
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest import mock

from mailer.testing_support import make_patient

from mailer import emailing
from mailer.campaigns import (
    CAMPAIGNS_DIR,
    campaign_payload,
    load_campaigns,
    normalize_campaign,
    save_campaign,
)
from mailer.crypto import data_key_from_secret
from mailer.engine import send_campaign
from mailer.store import DENVER, CampaignState, load_patients, load_send_log, save_patients

KEY = data_key_from_secret("unit-test-key")
NOW = datetime(2026, 11, 27, 9, 0, tzinfo=DENVER)
CID = "black-friday-weight-loss"
IDS = [f"black-friday-{s}" for s in ("weight-loss", "sildenafil", "tadalafil", "nad")]


def build(campaign):
    return emailing.build_message(
        make_patient(),
        campaign.steps[0],
        "alex@example.com",
        campaign.cta_url,
        from_header="support@beemahealth.com",
        year=2026,
        show_header=campaign.show_header,
        show_footer=campaign.show_footer,
        compact_footer=campaign.compact_footer,
        from_name=campaign.from_name,
        reply_to=campaign.reply_to,
    )


class CampaignFileTests(unittest.TestCase):
    def test_files_are_valid_unscheduled_and_have_neutral_subjects(self):
        campaigns = load_campaigns()
        for cid in IDS:
            campaign = campaigns[cid]
            normalize_campaign(campaign_payload(campaign))
            self.assertIsNone(campaign.schedule)
            self.assertEqual([s.id for s in campaign.steps], ["offer"])
            self.assertEqual(campaign.steps[0].subject, "Before December 1")

    def test_message_is_from_matt_with_opt_out_and_no_street_address(self):
        message = build(load_campaigns()[CID])
        self.assertIn("Matt Aertker, Beema Health", message["From"])
        self.assertEqual(message["Reply-To"], "matt.aertker@beemahealth.com")
        for kind in ("plain", "html"):
            text = message.get_body(preferencelist=(kind,)).get_content()
            self.assertNotIn(emailing.BUSINESS_ADDRESS, text)
            self.assertIn("unsubscribe", text)
            self.assertIn("Prescribing is not guaranteed", text)
        self.assertNotIn("cid:", message.as_string())

    def test_rejects_unsafe_sender_settings(self):
        payload = campaign_payload(load_campaigns()[CID])
        for field, bad in (
            ("from_name", "Matt"),
            ("from_name", "Beema Health\r\nBcc: x@evil.com"),
            ("from_name", "Beema Health <x@evil.com>"),
            ("reply_to", "x@evil.com"),
            ("reply_to", "a@beemahealth.com\r\nBcc: x@evil.com"),
        ):
            with self.assertRaises(ValueError):
                normalize_campaign({**payload, field: bad})

    def test_dashboard_save_keeps_sender_settings(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            shutil.copy(CAMPAIGNS_DIR / f"{CID}.json", folder)
            payload = campaign_payload(load_campaigns(folder)[CID])
            for name in ("from_name", "reply_to", "compact_footer"):
                payload.pop(name)
            saved = save_campaign(payload, folder)
        self.assertEqual(saved.from_name, "Matt Aertker, Beema Health")
        self.assertEqual(saved.reply_to, "matt.aertker@beemahealth.com")
        self.assertTrue(saved.compact_footer)


class PartialFailureTests(unittest.TestCase):
    def test_people_already_emailed_stay_recorded_when_a_send_fails(self):
        campaign = load_campaigns()[CID]
        people = [
            make_patient(
                id=f"p{i}",
                email=f"p{i}@example.com",
                campaigns={CID: CampaignState(enrolled=True, enrolled_at=NOW)},
            )
            for i in range(3)
        ]

        def fail_on_third(messages, settings, on_sent=None):
            on_sent(0)
            on_sent(1)
            raise OSError("connection dropped")

        with tempfile.TemporaryDirectory() as tmp:
            store = Path(tmp) / "patients.json"
            save_patients(store, people, KEY, sends=[])
            with mock.patch("mailer.engine.send_messages", side_effect=fail_on_third), \
                 mock.patch("mailer.engine.smtp_settings",
                            return_value={"from_header": "support@beemahealth.com"}):
                with self.assertRaises(OSError):
                    send_campaign(people, campaign, NOW, key=KEY, patient_ids=None,
                                  force_to="", dry_run=False, path=store, mode="dev")
            states = {p.id: p.campaigns[CID].last_step for p in load_patients(store, KEY)}
            self.assertEqual(states, {"p0": "offer", "p1": "offer", "p2": None})
            self.assertEqual(len(load_send_log(store, KEY)), 2)


if __name__ == "__main__":
    unittest.main()
