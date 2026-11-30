"""Import a CSV of unfinished visits into the mailer, without showing PII.

    python3 -m mailer.import_csv "$HOME/Downloads/Patients Abandoned.csv" --mode prod
    python3 -m mailer.import_csv "$HOME/Downloads/Patients Abandoned.csv" --mode prod --commit

The default is a dry run. Each person is enrolled in the one-email Black Friday
campaign that matches their product. Nothing is sent.

PII rule: this module prints counts, row numbers, and our own fixed labels
only. It never prints a cell value or a header (a file without a header row
would make the "header" a real person), and it never prints a traceback or a
third-party error message, which can quote input. The phone column is never
read.
"""

from __future__ import annotations

import argparse
import csv
import io
import re
import shutil
import sys
import uuid
from collections import Counter
from dataclasses import dataclass, replace
from datetime import datetime
from pathlib import Path
from typing import Mapping, Sequence

from mailer.campaigns import Campaign, load_campaigns
from mailer.crypto import ConfigError, default_env_path, email_hmac, load_dotenv, try_pii_key
from mailer.engine import valid_email
from mailer.mode import patients_path
from mailer.store import (
    DEFAULT_CTA,
    DENVER,
    CampaignState,
    Patient,
    load_patients,
    save_patients,
)

CAMPAIGN_PREFIX = "black-friday-"
DRIP_CAMPAIGN_ID = "abandoned"
# Statuses that must never receive this email.
EXCLUDED_STATUSES = {"active": "marked active (customer)", "paused": "marked paused"}

# Normalized CSV product value -> product slug (campaign id suffix).
PRODUCT_ALIASES = {
    "weight loss": "weight-loss",
    "semaglutide": "weight-loss",
    "tirzepatide": "weight-loss",
    "sildenafil": "sildenafil",
    "tadalafil": "tadalafil",
    "nad": "nad",
}

COLUMN_ALIASES = {
    "name": ("name", "patient name", "full name", "patient", "first name"),
    "email": ("email", "email address", "e mail", "patient email"),
    "product": ("questionnaire id", "product", "product name", "questionnaire"),
}


@dataclass(frozen=True)
class Row:
    number: int  # spreadsheet row number, header is row 1
    first_name: str
    email: str
    product: str


def _normalize(value: str) -> str:
    return " ".join(re.sub(r"[^a-z0-9]+", " ", value.lower()).split())


def first_name_from(full_name: str) -> str:
    parts = full_name.replace(",", " ").split()
    if not parts:
        return "there"
    first = parts[0]
    # Fix only all-lower or all-caps names; leave "McKay" and "AJ" alone.
    if first.islower() or (first.isupper() and len(first) > 2):
        return first.title()
    return first


def read_text(path: Path) -> str:
    if not path.is_file():
        path = path.with_name(path.name + ".csv")
        if not path.is_file():
            raise ConfigError("No file at that path (also tried adding .csv).")
    data = path.read_bytes()
    if data.startswith(b"PK") or b"\x00" in data:
        raise ConfigError(
            "That is a spreadsheet file, not a CSV. Export or save it as CSV first."
        )
    try:
        return data.decode("utf-8-sig")
    except UnicodeDecodeError:
        return data.decode("cp1252", errors="replace")


def parse_rows(
    text: str, columns: Mapping[str, int | None] | None = None
) -> tuple[list[Row], list[tuple[int, str]]]:
    """Return (usable rows, [(row number, reason)]). `columns` are 1-based."""
    first_line = text.split("\n", 1)[0]
    delimiter = "\t" if first_line.count("\t") > first_line.count(",") else ","
    table = list(csv.reader(io.StringIO(text), delimiter=delimiter))
    if len(table) < 2:
        raise ConfigError("The file needs a header row and at least one patient row.")
    headers = [_normalize(cell) for cell in table[0]]
    indexes: dict[str, int] = {}
    for field, aliases in COLUMN_ALIASES.items():
        override = (columns or {}).get(field)
        if override:
            indexes[field] = override - 1
            continue
        found = next((headers.index(a) for a in aliases if a in headers), None)
        if found is None:
            raise ConfigError(
                f"Could not find the {field} column by its header. Pass "
                f"--{field}-column N (1 is the first column)."
            )
        indexes[field] = found

    rows: list[Row] = []
    problems: list[tuple[int, str]] = []
    for number, cells in enumerate(table[1:], 2):
        if not any(cell.strip() for cell in cells):
            continue
        values = {
            field: cells[i].strip() if 0 <= i < len(cells) else ""
            for field, i in indexes.items()
        }
        email = values["email"].lower()
        product = PRODUCT_ALIASES.get(_normalize(values["product"]))
        if not valid_email(email):
            problems.append((number, "missing or invalid email"))
        elif product is None:
            problems.append((number, "unrecognized product"))
        else:
            rows.append(Row(number, first_name_from(values["name"]), email, product))
    return rows, problems


@dataclass
class Plan:
    patients: list[Patient]
    added: Counter
    enrolled_existing: Counter
    skipped: list[tuple[int, str]]
    in_drip: int = 0
    drip_stopped: int = 0


def _drip_pending(patient: Patient, campaigns: Mapping[str, Campaign]) -> bool:
    drip = campaigns.get(DRIP_CAMPAIGN_ID)
    state = patient.campaigns.get(DRIP_CAMPAIGN_ID)
    if drip is None or state is None or not state.enrolled:
        return False
    return drip.next_after(state.last_step) is not None


def plan_import(
    patients: Sequence[Patient],
    rows: Sequence[Row],
    *,
    key: bytes,
    now: datetime,
    campaigns: Mapping[str, Campaign],
    stop_drip: bool = False,
) -> Plan:
    """One Black Friday email per person. Safe to run again: no re-enrolling."""
    if {CAMPAIGN_PREFIX + row.product for row in rows} - set(campaigns):
        raise ConfigError("A Black Friday campaign file is missing from campaigns/.")
    result = list(patients)
    index = {email_hmac(p.email, key): i for i, p in enumerate(result)}
    plan = Plan(result, Counter(), Counter(), [])
    seen: set[str] = set()

    for row in rows:
        digest = email_hmac(row.email, key)
        if digest in seen:
            plan.skipped.append((row.number, "same email as an earlier row"))
            continue
        seen.add(digest)
        campaign_id = CAMPAIGN_PREFIX + row.product
        enrollment = CampaignState(enrolled=True, enrolled_at=now)

        if digest not in index:
            states = {cid: CampaignState() for cid in campaigns}
            states[campaign_id] = enrollment
            result.append(
                Patient(
                    id=uuid.uuid4().hex[:12],
                    first_name=row.first_name,
                    email=row.email,
                    interest=row.product,
                    product=row.product,
                    status="abandoned",
                    abandoned_at=None,
                    cta_url=DEFAULT_CTA,
                    campaigns=states,
                )
            )
            plan.added[row.product] += 1
            continue

        current = result[index[digest]]
        if current.status in EXCLUDED_STATUSES:
            plan.skipped.append((row.number, EXCLUDED_STATUSES[current.status]))
            continue
        if any(
            cid.startswith(CAMPAIGN_PREFIX) and (state.enrolled or state.last_step)
            for cid, state in current.campaigns.items()
        ):
            plan.skipped.append((row.number, "already in a Black Friday campaign"))
            continue
        states = dict(current.campaigns)
        states[campaign_id] = enrollment
        if _drip_pending(current, campaigns):
            plan.in_drip += 1
            if stop_drip:
                states[DRIP_CAMPAIGN_ID] = replace(
                    states[DRIP_CAMPAIGN_ID], enrolled=False
                )
                plan.drip_stopped += 1
        result[index[digest]] = replace(current, campaigns=states)
        plan.enrolled_existing[row.product] += 1
    return plan


def report(plan: Plan, problems: Sequence[tuple[int, str]], total: int) -> str:
    lines = [f"Patient rows in file: {total}"]
    for title, counts in (
        ("New patients", plan.added),
        ("Already on the list, now enrolled", plan.enrolled_existing),
    ):
        lines.append(f"{title}: {sum(counts.values())}")
        lines.extend(f"  {CAMPAIGN_PREFIX}{p}: {n}" for p, n in sorted(counts.items()))
    skipped = sorted([*problems, *plan.skipped])
    lines.append(f"Skipped: {len(skipped)}")
    lines.extend(f"  row {number}: {reason}" for number, reason in skipped)
    if plan.in_drip:
        lines.append(
            f"Still receiving the abandoned-checkout drip: {plan.in_drip} "
            f"(drip stopped for {plan.drip_stopped}; "
            "--stop-abandoned-drip stops it)"
        )
    return "\n".join(lines)


def run(args: argparse.Namespace) -> str:
    load_dotenv(args.env or default_env_path())
    key = try_pii_key()
    if key is None:
        raise ConfigError("Could not unlock the patient key. Check .env.dev or your YubiKey.")
    columns = {field: getattr(args, f"{field}_column") for field in COLUMN_ALIASES}
    rows, problems = parse_rows(read_text(args.csv_file.expanduser()), columns)
    store = patients_path(args.mode)
    plan = plan_import(
        load_patients(store, key),
        rows,
        key=key,
        now=datetime.now(tz=DENVER),
        campaigns=load_campaigns(),
        stop_drip=args.stop_abandoned_drip,
    )
    summary = report(plan, problems, len(rows) + len(problems))
    if not args.commit:
        return f"DRY RUN for {args.mode}. Nothing was saved.\n{summary}"
    if store.is_file():
        stamp = datetime.now(tz=DENVER).strftime("%Y%m%d-%H%M%S")
        shutil.copy2(store, store.with_name(f"patients.backup-{stamp}.json"))
    save_patients(store, plan.patients, key)
    return f"SAVED to {args.mode}. No email was sent.\n{summary}"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="PII-safe mailer CSV import")
    parser.add_argument("csv_file", type=Path)
    parser.add_argument("--mode", choices=["dev", "prod"], required=True)
    parser.add_argument("--commit", action="store_true", help="Save. Default is a dry run.")
    parser.add_argument("--stop-abandoned-drip", action="store_true")
    parser.add_argument("--env", type=Path, default=None)
    for field in COLUMN_ALIASES:
        parser.add_argument(f"--{field}-column", type=int, default=None)
    args = parser.parse_args(argv)
    try:
        print(run(args))
    except ConfigError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    except Exception as exc:  # noqa: BLE001 - messages can quote input rows
        print(
            f"Import failed ({type(exc).__name__}). Details hidden to protect PII.",
            file=sys.stderr,
        )
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
