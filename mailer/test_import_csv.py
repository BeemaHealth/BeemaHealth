"""Tests for the PII-safe CSV importer. All data here is made up."""

from __future__ import annotations

import contextlib
import io
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest import mock

from mailer.testing_support import make_patient

from mailer import import_csv
from mailer.campaigns import load_campaigns
from mailer.crypto import ConfigError, data_key_from_secret
from mailer.store import DENVER, load_patients, plan_sends

KEY = data_key_from_secret("unit-test-key")
NOW = datetime(2026, 11, 27, 9, 0, tzinfo=DENVER)
HEADER = "Name,Email,Phone Number,Questionnaire ID\n"
SAMPLE = HEADER + (
    "zelda quux,Zelda@Example.com,555-0100,Tadalafil\n"
    "Orin McFake,orin@example.com,555-0101,Weight Loss\n"
    "Pia Nobody,pia@example.com,555-0102,NAD+\n"
    "Quill Test,not-an-email,555-0103,Sildenafil\n"
    "Rune Test,rune@example.com,555-0104,SECRETVALUE\n"
    "Zelda Again,zelda@example.com,555-0105,Sildenafil\n"
)
PII = ("zelda", "quux", "orin", "mcfake", "pia@", "rune", "555-0", "@example", "secretvalue")


def plan_for(text: str, patients=(), **kwargs):
    rows, problems = import_csv.parse_rows(text)
    plan = import_csv.plan_import(
        list(patients), rows, key=KEY, now=NOW, campaigns=load_campaigns(), **kwargs
    )
    return plan, problems, len(rows) + len(problems)


class ParseTests(unittest.TestCase):
    def test_maps_products_and_flags_bad_rows(self):
        rows, problems = import_csv.parse_rows(SAMPLE)
        self.assertEqual(
            [r.product for r in rows], ["tadalafil", "weight-loss", "nad", "sildenafil"]
        )
        self.assertEqual([n for n, _ in problems], [5, 6])

    def test_first_names(self):
        for raw, expected in (
            ("zelda quux", "Zelda"),
            ("ZELDA QUUX", "Zelda"),
            ("DeShawn Fake", "DeShawn"),
            ("AJ Fake", "AJ"),
            ("  ", "there"),
        ):
            self.assertEqual(import_csv.first_name_from(raw), expected)

    def test_hostile_cells_are_not_accepted_as_email_or_product(self):
        for bad in (
            "' OR 1=1 --",
            "<script>x</script>",
            "../../etc/passwd",
            "a;rm -rf /",
            "x" * 5000,
        ):
            rows, problems = import_csv.parse_rows(HEADER + f'A,"{bad}",1,"{bad}"\n')
            self.assertEqual((rows, len(problems)), ([], 1))

    def test_missing_header_error_does_not_echo_the_first_row(self):
        with self.assertRaises(ConfigError) as caught:
            import_csv.parse_rows("Zelda Quux,zelda@example.com\nOrin,orin@example.com\n")
        self.assertNotIn("zelda", str(caught.exception).lower())

    def test_column_override(self):
        rows, _ = import_csv.parse_rows(
            "a,b,c\nZelda,zelda@example.com,Tadalafil\n",
            {"name": 1, "email": 2, "product": 3},
        )
        self.assertEqual(rows[0].product, "tadalafil")


class PlanTests(unittest.TestCase):
    def test_new_people_get_only_the_matching_campaign(self):
        plan, _, _ = plan_for(SAMPLE)
        self.assertEqual(sum(plan.added.values()), 3)
        for patient in plan.patients:
            enrolled = [c for c, s in patient.campaigns.items() if s.enrolled]
            self.assertEqual(enrolled, [f"black-friday-{patient.product}"])

    def test_each_email_is_due_right_away(self):
        plan, _, _ = plan_for(SAMPLE)
        campaigns = load_campaigns()
        for patient in plan.patients:
            campaign = campaigns[f"black-friday-{patient.product}"]
            self.assertEqual(len(plan_sends([patient], campaign, NOW)), 1)

    def test_running_twice_enrolls_nobody_twice(self):
        first, _, _ = plan_for(SAMPLE)
        second, _, _ = plan_for(SAMPLE, first.patients)
        self.assertEqual(sum(second.added.values()), 0)
        self.assertEqual(sum(second.enrolled_existing.values()), 0)
        self.assertEqual(len(second.patients), 3)

    def test_existing_active_and_paused_are_excluded(self):
        for status in ("active", "paused"):
            person = make_patient(email="orin@example.com", status=status)
            plan, _, _ = plan_for(HEADER + "Orin,orin@example.com,1,Weight Loss\n", [person])
            self.assertEqual(sum(plan.enrolled_existing.values()), 0)
            self.assertEqual(plan.patients, [person])

    def test_drip_is_reported_and_only_stopped_when_asked(self):
        person = make_patient(email="orin@example.com")
        line = HEADER + "Orin,orin@example.com,1,Weight Loss\n"
        kept, _, _ = plan_for(line, [person])
        self.assertEqual((kept.in_drip, kept.drip_stopped), (1, 0))
        self.assertTrue(kept.patients[0].campaigns["abandoned"].enrolled)
        stopped, _, _ = plan_for(line, [person], stop_drip=True)
        self.assertFalse(stopped.patients[0].campaigns["abandoned"].enrolled)

    def test_report_contains_no_pii(self):
        plan, problems, total = plan_for(SAMPLE)
        text = import_csv.report(plan, problems, total).lower()
        for secret in PII:
            self.assertNotIn(secret, text)


class CliTests(unittest.TestCase):
    def run_cli(self, folder: Path, *extra: str) -> tuple[int, str]:
        csv_file = folder / "fake.csv"
        csv_file.write_text(SAMPLE, encoding="utf-8")
        out = io.StringIO()
        with (
            mock.patch.object(
                import_csv, "patients_path", return_value=folder / "patients.json"
            ),
            mock.patch.object(import_csv, "load_dotenv"),
            mock.patch.object(import_csv, "try_pii_key", return_value=KEY),
            mock.patch("mailer.store.LEGACY_PATH", folder / "none.json"),
            contextlib.redirect_stdout(out),
            contextlib.redirect_stderr(out),
        ):
            code = import_csv.main([str(csv_file), "--mode", "dev", *extra])
        return code, out.getvalue()

    def test_dry_run_saves_nothing_then_commit_saves_encrypted(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            code, output = self.run_cli(folder)
            self.assertEqual(code, 0)
            self.assertFalse((folder / "patients.json").exists())
            code, committed = self.run_cli(folder, "--commit")
            self.assertEqual(code, 0)
            stored = (folder / "patients.json").read_text(encoding="utf-8").lower()
            for secret in PII:
                self.assertNotIn(secret, (output + committed).lower())
            self.assertNotIn("zelda", stored)
            self.assertEqual(len(load_patients(folder / "patients.json", KEY)), 3)
            self.run_cli(folder, "--commit")
            self.assertTrue(list(folder.glob("patients.backup-*.json")))

    def test_unexpected_errors_hide_their_message(self):
        with tempfile.TemporaryDirectory() as tmp:
            with mock.patch.object(
                import_csv, "parse_rows", side_effect=ValueError("zelda@example.com")
            ):
                code, output = self.run_cli(Path(tmp))
        self.assertEqual(code, 1)
        self.assertNotIn("zelda", output)


if __name__ == "__main__":
    unittest.main()
