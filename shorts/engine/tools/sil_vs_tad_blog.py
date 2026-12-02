"""Build the "sildenafil vs tadalafil" organic short from the blog article as a PREVIEW (education only).

    shorts/pde5-explainer/.venv/bin/python shorts/engine/tools/sil_vs_tad_blog.py [--version N] [--stills 0,3.5,...] [--full]

Hand-written parts through compose.build_package(parts=...) with generic stage3d storyboards (every action fires on a spoken
word; storyboard.validate_beat enforces it). Both products are FDA-approved generics, so the strictest rules used are the
tadalafil product's. No price, no comparison of outcomes, no brand names. The brand appears only on the end card and in the
closing line. Never publishes, never posts to Slack.
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from beema_engine import compose, lint, render, storyboard as sb      # noqa: E402
from beema_engine.common import OUT, jsave                              # noqa: E402

PRODUCT = "tadalafil"
URL = "beemahealth.com/blogs"
BLOG_URL = "https://beemahealth.com/blogs/sildenafil-vs-tadalafil/"
TAGS = ["#EDTreatment", "#MensHealth", "#Telehealth"]

HOOK_TEXT = "Sildenafil or tadalafil? Here's what's actually different."
HOOK_VISUAL = {"type": "stage3d", "bg": "ink", "bg3d": "orbits", "hold_s": 0.2,
               "actors": [{"id": "a", "kind": "pill", "at": [-2.1, 0.3], "size": 0.9, "visible": True, "text": "Sildenafil"},
                          {"id": "b", "kind": "pill", "at": [2.1, 0.3], "size": 0.9, "visible": True, "text": "Tadalafil"}],
               "script": [{"at": "Sildenafil", "do": "glow", "who": "a"}, {"at": "tadalafil", "do": "glow", "who": "b"},
                          {"at": "different", "do": "shake", "who": "a"}, {"at": "different", "do": "shake", "who": "b"}],
               "stages": [], "texts": ["Sildenafil", "Tadalafil"]}

BEATS = [
    {"text": "Both are PDE5 inhibitors, which means they act on the same enzyme. That enzyme breaks down a signal that lets blood vessels relax. "
             "These medicines slow it down. Neither one causes arousal by itself.",
     "bg3d": "honeycomb",
     "actors": [{"id": "e", "kind": "enzyme", "mentions": ["PDE5", "enzyme"], "text": "PDE5", "size": 0.9},
                {"id": "o", "kind": "orb", "mentions": ["signal"], "text": "Signal", "size": 0.85},
                {"id": "v", "kind": "vessel", "mentions": ["blood vessels"]}],
     "script": [{"at": "PDE5", "do": "show", "who": "e"}, {"at": "act", "do": "glow", "who": "e"},
                {"at": "signal", "do": "show", "who": "o"}, {"at": "breaks", "do": "connect", "from": "e", "to": "o"},
                {"at": "blood", "do": "show", "who": "v"}, {"at": "relax", "do": "widen", "who": "v", "to": 0.8},
                {"at": "slow", "do": "close", "who": "e"}, {"at": "down#2", "do": "scale", "who": "e", "to": 0.8},
                {"at": "arousal", "do": "label", "who": "v", "text": "Still needs stimulation"}, {"at": "itself", "do": "glow", "who": "v"}]},
    {"text": "Where they really differ is how long they last in your body. Half-life is how long your body takes to clear half the dose. "
             "For sildenafil, that's about three hours. For tadalafil, it's about eighteen.",
     "bg3d": "grid",
     "actors": [{"id": "o", "kind": "card", "mentions": ["long", "last"], "text": "Half-life", "sub": "Time to clear half the dose", "size": 0.85},
                {"id": "a", "kind": "counter", "mentions": ["sildenafil"], "text": "hours", "size": 0.8},
                {"id": "b", "kind": "counter", "mentions": ["tadalafil"], "text": "hours", "size": 0.8}],
     "script": [{"at": "long", "do": "show", "who": "o"}, {"at": "last", "do": "glow", "who": "o"},
                {"at": "takes", "do": "glow", "who": "o"}, {"at": "clear", "do": "scale", "who": "o", "to": 1.1},
                {"at": "sildenafil", "do": "show", "who": "a"}, {"at": "three", "do": "count", "who": "a", "to": 3},
                {"at": "tadalafil", "do": "show", "who": "b"}, {"at": "eighteen", "do": "count", "who": "b", "to": 18},
                {"at": "about#2", "do": "glow", "who": "b"}]},
    {"text": "Sildenafil is taken as needed. Tadalafil can be taken as needed, or as a lower daily dose. "
             "You choose which to ask about, and a licensed provider reviews your health history to decide if it's appropriate.",
     "bg3d": "bubbles",
     "actors": [{"id": "s", "kind": "card", "mentions": ["sildenafil"], "text": "Sildenafil", "sub": "As needed"},
                {"id": "t", "kind": "card", "mentions": ["tadalafil"], "text": "Tadalafil", "sub": "As needed"},
                {"id": "p", "kind": "person", "mentions": ["licensed", "provider"]}],
     "script": [{"at": "Sildenafil", "do": "show", "who": "s"}, {"at": "needed", "do": "glow", "who": "s"},
                {"at": "Tadalafil", "do": "show", "who": "t"}, {"at": "needed#2", "do": "glow", "who": "t"},
                {"at": "daily", "do": "label", "who": "t", "text": "Or lower daily dose"},
                {"at": "licensed", "do": "show", "who": "p"}, {"at": "reviews", "do": "glow", "who": "p"},
                {"at": "history", "do": "label", "who": "p", "text": "Health history"}]},
]

CTA_TEXT = "Read the full comparison on the Beema Health blog."
CTA_SCREEN = "Read the full comparison"
DISC_SPOKEN = ("Sildenafil and tadalafil are FDA-approved generics. Prescription required. Not for use with nitrates. "
               "Prescribing is never guaranteed, and you won't be charged if you aren't prescribed.")
DISC_LINES = ["Sildenafil and tadalafil: FDA-approved generics", "Prescription required", "Not for use with nitrates",
              "Prescribing is never guaranteed", "You won't be charged if you aren't prescribed"]
SAFETY = ("Do not take with nitrates or riociguat. Seek emergency care for an erection lasting over 4 hours or sudden vision or hearing loss. "
          "Tell your provider your full medical history.")
BODY = ("Sildenafil and tadalafil both work on the same enzyme. The difference is how long they stay in the body and how they are taken. "
        "A licensed provider reviews your history and decides if one is appropriate for you.")
CLAIMS = ["pde5_mechanism", "needs_stimulation", "sil_tad_half_life", "sil_tad_dosing_schedule", "sil_tad_provider_review", "generic_fda_approved", "process"]
REVIEW = [
    "blog_not_live: the article is not deployed yet; the end card and caption link to a page that 404s until Matt deploys it. Do not post before then",
    "article_needs_clinical_review: the half-life figures (sildenafil about 2.6 to 3.7 hours, tadalafil about 17.5 hours; the video says 'about three' and 'about eighteen', rounded) come from the EAU guideline and the generic labels as cited in the article; the article itself still needs clinical and compliance review",
    "spoken_numbers_and_names: confirm by ear 'three hours', 'eighteen', 'sildenafil', 'tadalafil', and the brand name and URL",
    "illustrative_metaphor: the PDE5 enzyme, signal orb and vessel are illustrations; 'Still needs stimulation' label restates the label wording, not an outcome",
    "two_products_one_video: both are FDA-approved generics; the video names no brand drugs and no price",
]


def build(version):
    hook = {"id": "SVT-H1", "product": PRODUCT, "angle": "education", "kind": "question", "text": HOOK_TEXT, "visual": HOOK_VISUAL, "price_dependent": False, "review": None}
    beats, errs = [], []
    for i, b in enumerate(BEATS, 1):
        errs += sb.validate_beat(b, f"b{i}")
        beats.append({"text": b["text"], "visual": sb.to_visual(b, hold_s=0.8 if i < 3 else 1.2), "screen": None, "emph": []})
    if errs:
        raise SystemExit("storyboard errors:\n  " + "\n  ".join(errs))
    meat = {"id": "SVT-M1", "product": PRODUCT, "title": "Sildenafil vs tadalafil", "style": "stage3d_story", "beats": beats, "caption_bodies": [BODY],
            "claims": CLAIMS, "review_flags": REVIEW, "notes": "Education from the blog article. No price, no outcome claims.", "price_dependent": False}
    cta = {"id": "SVT-C1", "product": PRODUCT, "title": "Read the full comparison", "text": CTA_TEXT, "screen": CTA_SCREEN, "goal": "blog_visit", "price": None, "claims": [], "no_url": False}
    pkg = compose.build_package(PRODUCT, hook["id"], meat["id"], cta["id"], parts=(hook, meat, cta), version=version)
    for s in pkg["segments"]:
        if s["id"] == "disc": s["text"] = DISC_SPOKEN
    ec = pkg["endcard"]; ec["lines"] = [CTA_SCREEN, URL]; ec["disclosures"] = DISC_LINES; ec["safety"] = SAFETY; pkg["safety_text"] = SAFETY
    pkg["spoken_display"] = " ".join(s["text"] for s in pkg["segments"])
    skip = {"Prescription required", "Prescribing is never guaranteed", "You won't be charged if you aren't prescribed", CTA_SCREEN}
    pkg["onscreen_text"] = [t for t in pkg["onscreen_text"] if t not in skip and "beemahealth.com/tadalafil" not in t] + [CTA_SCREEN, URL] + DISC_LINES
    ig = "\n\n".join([HOOK_TEXT, BODY, f"Full comparison: {BLOG_URL}", "Rx only. Not for use with nitrates. Prescribing is never guaranteed. You won't be charged if you aren't prescribed.", " ".join(TAGS)])
    x = f"{HOOK_TEXT} Same enzyme, different half-life. Rx only. {BLOG_URL}"
    tt = "\n".join([HOOK_TEXT, BODY, "Rx only. Prescribing is never guaranteed.", " ".join(TAGS + ["#BeemaHealth"])])
    ytt = "Sildenafil vs tadalafil: what's different | Beema Health"
    pkg["captions"] = {"instagram_facebook_threads": ig, "x": x, "tiktok": tt,
                       "youtube": {"title": ytt, "description": f"{BODY}\n\nFull comparison: {BLOG_URL}\n\nRx only. Prescribing is never guaranteed.\n\n{' '.join(TAGS)}", "tags": ["edtreatment", "menshealth", "telehealth", "beemahealth"]},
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
