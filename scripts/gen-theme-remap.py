#!/usr/bin/env python3
"""Generates app/theme-remap.css (Ivory palette).

Remaps Tailwind colour utilities that are hard-coded across the app
(bg-white, text-gray-700, bg-red-50, border-green-200, ...) to the ivory
(أبيض سكري) theme. Everything is scoped to screens and skipped on pages that
contain a `.paper` element (printable pages such as invoices).
"""
import sys

HUES = {
    "red": (239, 68, 68), "orange": (249, 115, 22), "amber": (245, 158, 11),
    "yellow": (234, 179, 8), "lime": (132, 204, 22), "green": (34, 197, 94),
    "emerald": (16, 185, 129), "teal": (20, 184, 166), "cyan": (6, 182, 212),
    "sky": (14, 165, 233), "blue": (59, 130, 246), "indigo": (99, 102, 241),
    "violet": (139, 92, 246), "purple": (168, 85, 247), "fuchsia": (217, 70, 239),
    "pink": (236, 72, 153), "rose": (244, 63, 94),
}
NEUTRALS = ["gray", "slate"]
OPAC = ["", "/5", "/10", "/20", "/30", "/40", "/50", "/60", "/70", "/80", "/90", "/95"]
OPAC_MIN = ["", "/30", "/50", "/70"]  # opacity variants kept for tints
SCOPE = "html:not(:has(.paper))"


def esc(cls):
    return cls.replace("/", "\\/").replace(":", "\\:")


def mix(rgb, t):
    return tuple(round(c + (255 - c) * t) for c in rgb)


def hexs(rgb):
    return "#%02x%02x%02x" % rgb


import os
import re

# Only emit rules for utility classes that actually appear in the source.
USED = set()
for root in ("app", "components"):
    for dp, _, files in os.walk(root):
        for f in files:
            if f.endswith((".tsx", ".ts", ".jsx", ".js")):
                try:
                    txt = open(os.path.join(dp, f), encoding="utf-8").read()
                except Exception:
                    continue
                USED.update(re.findall(r"[A-Za-z0-9_:\-/.\[\]%#]+", txt))
FIRST_CLASS = re.compile(r"^\.((?:\\.|[^\\\s:.,>{])+)")

out = []


def rule(sel, decl):
    m = FIRST_CLASS.match(sel)
    if m:
        token = re.sub(r"\\(.)", r"\1", m.group(1))
        # selectors like .hover\:bg-x:hover -> token "hover:bg-x"
        if not (token in USED or token.split(":")[-1] in USED and ":" not in token):
            m2 = re.match(r"^\.((?:\\.|[^\\\s,>{])+?)(?::hover)?(?:>|$|\s)", sel)
            tok2 = re.sub(r"\\(.)", r"\1", m2.group(1)) if m2 else token
            if tok2 not in USED:
                return
    out.append(f"{SCOPE} {sel}{{{decl}}}")


# ---------- surfaces / white ----------
PAPER = (255, 253, 248)
for o in OPAC:
    a = {"": 1, "/5": .05, "/10": .1, "/20": .2, "/30": .3, "/40": .4, "/50": .5,
         "/60": .6, "/70": .7, "/80": .8, "/90": .9, "/95": .95}[o]
    rule(f".bg-white{esc(o)}", f"background-color:rgba(255,253,248,{a})")
    rule(f".from-white{esc(o)}", f"--tw-gradient-from:rgba(255,253,248,{a})")
    rule(f".via-white{esc(o)}", f"--tw-gradient-via:rgba(255,253,248,{a})")
    rule(f".to-white{esc(o)}", f"--tw-gradient-to:rgba(255,253,248,{a})")

# ---------- neutrals ----------
NB = {"50": (250, 246, 236), "100": (243, 234, 212), "200": (232, 223, 201), "300": (221, 210, 182)}
NT = {"400": "#8a857a", "500": "#6b675e", "600": "#5a564e", "700": "#3d3a36",
      "800": "#2a282b", "900": "#1c1b1f", "950": "#1c1b1f"}
NBR = {"100": "#efe7d3", "200": "#e8dfc9", "300": "#ddd2b6", "400": "#cdbf9b"}
for n in NEUTRALS:
    for sh, (r, g, b) in NB.items():
        for o in OPAC_MIN:
            al = 1 if not o else int(o[1:]) / 100
            rule(f".bg-{n}-{sh}{esc(o)}", f"background-color:rgba({r},{g},{b},{al})")
            for p in ("from", "via", "to"):
                rule(f".{p}-{n}-{sh}{esc(o)}", f"--tw-gradient-{p}:rgba({r},{g},{b},{al})")
        hr, hg, hb = NB[{"50": "100", "100": "200", "200": "300", "300": "300"}[sh]]
        rule(f".hover\\:bg-{n}-{sh}:hover", f"background-color:rgb({hr},{hg},{hb})")
    for sh, col in NT.items():
        rule(f".text-{n}-{sh}", f"color:{col}")
        rule(f".hover\\:text-{n}-{sh}:hover", f"color:{col}")
    for sh, col in NBR.items():
        rule(f".border-{n}-{sh}", f"border-color:{col}")
        rule(f".divide-{n}-{sh}>:not(:last-child)", f"border-color:{col}")
rule(".text-black", "color:#1c1b1f")
rule(".border-white", "border-color:#e8dfc9")
rule(".border-white\\/20", "border-color:rgba(255,255,255,.35)")

# ---------- hues -> flag palette ----------
# cool/decorative hues -> ink (fills) / gold-dark (text); warm -> gold;
# greens/teal -> flag green; reds -> flag red.
COOL = ["blue", "sky", "cyan", "indigo", "violet", "purple", "fuchsia", "pink"]
WARM = ["amber", "yellow", "orange"]
GREENS = ["green", "emerald", "lime", "teal"]
REDS = ["red", "rose"]
RGB = {"cool": (185, 138, 43), "warm": (185, 138, 43), "green": (10, 125, 65), "red": (200, 16, 46)}
INKRGB = (28, 27, 31)
TINT = {"50": .08, "100": .13, "200": .22, "300": .32}
SC = {
    "cool": ({"400": "#3d3a36", "500": "#2b2a30", "600": "#1c1b1f", "700": "#1c1b1f", "800": "#141316", "900": "#0b0b0d"},
             {"400": "#2b2a30", "500": "#1c1b1f", "600": "#141316", "700": "#0b0b0d", "800": "#0b0b0d", "900": "#000000"}),
    "warm": ({"400": "#b98a2b", "500": "#a87a1e", "600": "#96701f", "700": "#8a6410", "800": "#745210", "900": "#5c410c"},
             {"400": "#a87a1e", "500": "#96701f", "600": "#8a6410", "700": "#745210", "800": "#5c410c", "900": "#4a3409"}),
    "green": ({"400": "#2f9a62", "500": "#0a7d41", "600": "#0a7d41", "700": "#086a37", "800": "#06572d", "900": "#054523"},
              {"400": "#0a7d41", "500": "#086a37", "600": "#086a37", "700": "#06572d", "800": "#054523", "900": "#03381c"}),
    "red": ({"400": "#d9344d", "500": "#c8102e", "600": "#c8102e", "700": "#a30d25", "800": "#8a0b20", "900": "#6e091a"},
            {"400": "#c8102e", "500": "#a30d25", "600": "#a30d25", "700": "#8a0b20", "800": "#6e091a", "900": "#560715"}),
}
TEXT = {"cool": "#8a6410", "warm": "#8a6410", "green": "#0a7d41", "red": "#c8102e"}
SAT = ["400", "500", "600", "700", "800", "900"]
ALPHA_OP = {"/5": .05, "/10": .10, "/20": .20, "/30": .30, "/40": .40, "/50": .50, "/80": .80, "/90": .90}


def group(h):
    return "cool" if h in COOL else "warm" if h in WARM else "green" if h in GREENS else "red"


for h in COOL + WARM + GREENS + REDS:
    grp = group(h)
    r, g, b = RGB[grp]
    for sh, a in TINT.items():
        for o in OPAC_MIN:
            rule(f".bg-{h}-{sh}{esc(o)}", f"background-color:rgba({r},{g},{b},{a})")
            for pfx in ("from", "via", "to"):
                rule(f".{pfx}-{h}-{sh}{esc(o)}", f"--tw-gradient-{pfx}:rgba({r},{g},{b},{a})")
        rule(f".hover\\:bg-{h}-{sh}:hover", f"background-color:rgba({r},{g},{b},{min(a+.06,.4)})")
    for sh in ("100", "200", "300", "400", "500", "600"):
        for o in ["", "/10", "/20", "/30", "/40", "/50", "/60"]:
            al = .30 if sh in ("100", "200", "300") else .45
            if o:
                al = int(o[1:]) / 100 * (1.0 if int(o[1:]) >= 40 else 1.2)
            rule(f".border-{h}-{sh}{esc(o)}", f"border-color:rgba({r},{g},{b},{min(al,.55):.2f})")
    shades = ("300", "400", "500", "600", "700", "800", "900") if grp in ("cool", "warm") else ("500", "600", "700", "800", "900")
    for sh in shades:
        rule(f".text-{h}-{sh}", f"color:{TEXT[grp]}")
        rule(f".hover\\:text-{h}-{sh}:hover", f"color:{TEXT[grp]}")
    scale, hov = SC[grp]
    ar, ag, ab = INKRGB if grp == "cool" else RGB[grp]
    for sh in SAT:
        rule(f".bg-{h}-{sh}", f"background-color:{scale[sh]}")
        rule(f".hover\\:bg-{h}-{sh}:hover", f"background-color:{hov[sh]}")
        for pfx in ("from", "via", "to"):
            rule(f".{pfx}-{h}-{sh}", f"--tw-gradient-{pfx}:{scale[sh]}")
            rule(f".hover\\:{pfx}-{h}-{sh}:hover", f"--tw-gradient-{pfx}:{hov[sh]}")
        for o, al in ALPHA_OP.items():
            rule(f".bg-{h}-{sh}{esc(o)}", f"background-color:rgba({ar},{ag},{ab},{al})")
            for pfx in ("from", "via", "to"):
                rule(f".{pfx}-{h}-{sh}{esc(o)}", f"--tw-gradient-{pfx}:rgba({ar},{ag},{ab},{al})")

css = """/* GENERATED by scripts/gen-theme-remap.py - do not edit by hand.
 * Maps hard-coded Tailwind colours to the Ivory (أبيض سكري) flag palette.
 * Unlayered on purpose: it must win over Tailwind's layered utilities.
 * Screen only; pages containing a .paper element (e.g. invoices) and print
 * output keep the original light colours. */
@media screen {
""" + "\n".join(out) + "\n}\n"
open(sys.argv[1] if len(sys.argv) > 1 else "app/theme-remap.css", "w", encoding="utf-8").write(css)
print(len(out), "rules,", len(css) // 1024, "KB")
