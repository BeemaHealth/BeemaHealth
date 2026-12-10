"""Build the "can I get semaglutide prescribed online" organic short from the blog article (education only).

    shorts/pde5-explainer/.venv/bin/python shorts/engine/tools/sema_online_blog.py [--version N] [--stills 0,3.5,...] [--full]

One continuous 3D world (world_rx.tsx). No price, no outcome claims, no brand drug names. Never publishes, never posts to Slack.
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from beema_engine import compose, lint, render, storyboard as sb      # noqa: E402
from beema_engine.common import OUT, jsave                              # noqa: E402

PRODUCT = "semaglutide"
URL = "beemahealth.com/blogs"
BLOG_URL = "https://beemahealth.com/blogs/can-i-get-semaglutide-prescribed-online/"
TAGS = ["#GLP1", "#Telehealth", "#WeightManagement"]
WORLD = {"type": "world3d", "world": "rxpath", "bg": "ink"}
HOOK_TEXT = "Can you really get semaglutide prescribed online?"
BEATS = [
    ("Yes, but a real service puts you through three checkpoints.", 0.5),
    ("First, a health questionnaire about your history and your medicines.", 0.5),
    ("Second, a licensed provider reviews your answers, and that provider can say no.", 0.6),
    ("Third, if you're prescribed, a licensed pharmacy fills it.", 0.8),
    ("A site that skips the prescription, or says yes before anyone reviews you? Walk away.", 1.3),
]
TEXTS = ["Semaglutide", "1. Health questionnaire", "2. Licensed provider", "3. Licensed pharmacy", "History and medicines", "Can say no",
         "Only if prescribed", "No prescription needed?", "Yes before any review?", "Walk away"]
CTA_TEXT = "On the Beema Health blog, you can read the full guide."
CTA_SCREEN = "Read the full guide"
BODY = ("Semaglutide can be prescribed online. A real service has you complete a health questionnaire, has a licensed provider who can say no, "
        "and sends any prescription to a licensed pharmacy.")
CLAIMS = ["process", "compounded_not_approved", "online_rx_warning_signs"]
REVIEW = [
    "blog_not_live: the article is not deployed yet; the end card and caption link to a page that 404s until Matt deploys it. Do not post before then",
    "compounding_legal_basis: the article flags the current legal basis for compounded semaglutide as unresolved; confirm with counsel and the pharmacy before posting",
    "article_needs_clinical_review: the article still needs clinical and compliance review",
    "spoken_names: confirm by ear 'semaglutide', the brand name and the URL",
    "illustrative_metaphor: the road, checkpoints, provider, pharmacy and falling red path are illustrations",
]


def build(version):
    hook = {"id": "SGO-H1", "product": PRODUCT, "angle": "education", "kind": "question", "text": HOOK_TEXT, "visual": dict(WORLD, texts=TEXTS), "price_dependent": False, "review": None}
    beats = [{"text": t, "visual": dict(WORLD, hold_s=h), "screen": None, "emph": []} for t, h in BEATS]
    meat = {"id": "SGO-M1", "product": PRODUCT, "title": "Semaglutide prescribed online", "style": "world3d_story", "beats": beats, "caption_bodies": [BODY],
            "claims": CLAIMS, "review_flags": REVIEW, "notes": "Education from the blog article. No price, no outcome claims.", "price_dependent": False}
    cta = {"id": "SGO-C1", "product": PRODUCT, "title": "Read the full guide", "text": CTA_TEXT, "screen": CTA_SCREEN, "goal": "blog_visit", "price": None, "claims": [], "no_url": False}
    pkg = compose.build_package(PRODUCT, hook["id"], meat["id"], cta["id"], parts=(hook, meat, cta), version=version)
    ec = pkg["endcard"]; ec["lines"] = [CTA_SCREEN, URL]; ec["photo"] = None
    pkg["onscreen_text"] = [t for t in pkg["onscreen_text"] if "beemahealth.com/semaglutide" not in t] + TEXTS + [URL]
    rx = "Compounded semaglutide is not FDA-approved. Rx only. Prescribing is never guaranteed."
    ig = "\n\n".join([HOOK_TEXT, BODY, f"Full guide: {BLOG_URL}", rx, " ".join(TAGS)])
    x = f"{HOOK_TEXT} Three checkpoints a real service uses. {rx} {BLOG_URL}"
    tt = "\n".join([HOOK_TEXT, BODY, rx, " ".join(TAGS + ["#BeemaHealth"])])
    ytt = "Semaglutide prescribed online? | Beema Health"
    pkg["captions"] = {"instagram_facebook_threads": ig, "x": x, "tiktok": tt,
                       "youtube": {"title": ytt, "description": f"{BODY}\n\nFull guide: {BLOG_URL}\n\n{rx}\n\n{' '.join(TAGS)}", "tags": ["glp1", "telehealth", "beemahealth"]},
                       "_lengths": {"instagram_facebook_threads": len(ig), "x": len(x.replace(BLOG_URL, "x" * 23)), "tiktok": len(tt), "youtube_title": len(ytt)}}
    pkg["landing_url"] = BLOG_URL
    pkg["compliance"] = lint.lint_package(pkg)
    return pkg


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--version", type=int, default=1); ap.add_argument("--stills", default="0")
    ap.add_argument("--full", action="store_true"); ap.add_argument("--no-video", action="store_true"); a = ap.parse_args()
    pkg = build(a.version)
    print(pkg["id"]); print("  compliance:", pkg["compliance"]["status"], pkg["compliance"]["counts"])
    for f in pkg["compliance"]["findings"]: print(f"   [{f['level']}] {f['rule']}: {f['msg'][:170]}")
    if pkg["compliance"]["status"] == "BLOCKED": print("BLOCKED: fix the copy."); return 2
    pkg = compose.synthesize(pkg); print(f"  voice: {pkg['duration']}s")
    d = OUT / pkg["id"]; d.mkdir(parents=True, exist_ok=True)
    if a.stills:
        for o in render.stills(pkg, [float(x) for x in a.stills.split(",") if x]): print("  still", o)
    if not a.no_video:
        out = render.render(pkg, preview=not a.full); print(f"  video: {out}")
    jsave(d / "package.json", pkg)
    (d / "compliance.json").write_text(json.dumps(pkg["compliance"], indent=2))
    print("  words:", " ".join(f"{w['w']}@{w['t0']:.1f}" for w in pkg["words"]))
    print("  out:", d)
    return 0


if __name__ == "__main__":
    sys.exit(main())
