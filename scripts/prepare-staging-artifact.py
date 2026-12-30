#!/usr/bin/env python3
"""Apply staging-only protections to an untrusted static build artifact."""

import argparse
import json
import re
import stat
from pathlib import Path


def prepare(root: Path, pr: int, sha: str, run_id: str) -> None:
    if not root.is_dir() or not (root / "index.html").is_file() or not (root / "_shell.html").is_file():
        raise SystemExit("missing staging build output (index.html or _shell.html)")
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise SystemExit("source SHA must be a full Git commit SHA")
    if pr < 0:
        raise SystemExit("invalid PR number")

    # An artifact came from a job that executed PR code. Never follow links or
    # allow special files when the privileged publisher copies it.
    for path in root.rglob("*"):
        mode = path.lstat().st_mode
        if not (stat.S_ISREG(mode) or stat.S_ISDIR(mode)):
            raise SystemExit(f"unexpected artifact entry: {path}")

    (root / "404.html").write_bytes((root / "_shell.html").read_bytes())
    (root / "sitemap.xml").unlink(missing_ok=True)
    (root / "llms.txt").unlink(missing_ok=True)

    pages = list(root.rglob("*.html"))
    if not pages:
        raise SystemExit("no HTML pages in staging artifact")
    robots = '<meta name="robots" content="noindex, nofollow"/>'
    for path in pages:
        html = path.read_text(encoding="utf-8")
        # The production GTM bootstrap is gated by hostname, but its noscript
        # fallback is not. Remove both from staging HTML, including on 404s.
        html = re.sub(
            r"<script\b[^>]*>[^<]*googletagmanager\.com[^<]*</script>",
            "",
            html,
            flags=re.I | re.S,
        )
        html = re.sub(
            r"<noscript\b[^>]*>\s*<iframe\b[^>]*googletagmanager\.com[^>]*>\s*</iframe>\s*</noscript>",
            "",
            html,
            flags=re.I | re.S,
        )
        if not re.search(r'<meta\s+name=["\']robots["\']\s+content=["\']noindex,\s*nofollow["\']', html, re.I):
            html, count = re.subn(r"<head(?:\s[^>]*)?>", lambda m: m.group(0) + robots, html, count=1, flags=re.I)
            if count != 1:
                raise SystemExit(f"missing <head> in {path}")
        if re.search(r"<(?:script|iframe)\b[^>]*(?:googletagmanager\.com|google-analytics\.com|connect\.facebook\.net)", html, re.I):
            raise SystemExit(f"production analytics tag remains in {path}")
        path.write_text(html, encoding="utf-8")

    (root / "CNAME").write_text("staging.beemahealth.com\n", encoding="utf-8")
    (root / ".nojekyll").touch()
    marker = {"pr_number": pr, "source_sha": sha, "workflow_run_id": run_id}
    (root / "staging-deployment.json").write_text(json.dumps(marker, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Prepared {len(pages)} noindex staging pages for PR #{pr} at {sha}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("directory", type=Path)
    parser.add_argument("--pr", type=int, required=True)
    parser.add_argument("--sha", required=True)
    parser.add_argument("--run-id", required=True)
    args = parser.parse_args()
    prepare(args.directory, args.pr, args.sha, args.run_id)
