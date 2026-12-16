#!/usr/bin/env python3
"""Wire the Global Footprint company blocks on pages/group.html and group-cn.html.

For each company we know about, we:
  - Convert the opening `<div class="footprint-company">` to `<a class="footprint-company" href="...">`
    (plus target=_blank for externals).
  - Rewrite its matching closing `</div>` to `</a>`.

We also append scoped CSS (a[class~="footprint-company"] hover/focus) to both files
so the newly clickable rows look interactive.

Companies without a legacy detail page (Vietnam, Dong Du, PCCS Group Berhad HQ) are
left as divs.
"""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path("/Users/a2021/orca/workspaces/pccs-proposal/threadfin/Website/download code/pccs-proposal1-main/option1/pages")

EN_PAGE = ROOT / "group.html"
CN_PAGE = ROOT / "group-cn.html"

# Each entry: (name-string used to scope the block, href, external?)
EN_WIRES = [
    ("PCCS Garments (Suzhou) Ltd.", "../shows/51/18.html", False),
    ("PCCS Garments (Shandong) Ltd.", "../shows/51/17.html", False),
    ("Thirty Three (Shanghai) Ltd.", "http://www.thirtythree33.net/", True),
    ("Wan He Da Manufacturing Co. Ltd.", "../shows/52/19.html", False),
    ("Thirty Three Apparels (Cambodia) Co. Ltd.", "../shows/52/23.html", False),
    ("Beauty Silk Screen Ltd.", "https://www.beautysilkscreen.com/", True),
    ("Perfect Seamless Garment (Cambodia) Ltd.", "https://perfectseamlessgc.com.kh/", True),
    ("La Prima Medtech Sdn. Bhd.", "https://www.laprimamedical.com/", True),
    ("Southern Auto Capital Sdn. Bhd.", "../shows/58/14.html", False),
    ("PCCS (Hong Kong) Ltd.", "../shows/51/15.html", False),
    ("La Prima Medicare Pte. Ltd.", "https://www.laprimamedical.com/", True),
]

# Mirrors EN but with CN URLs. Each name-string here is what appears on group-cn.html.
CN_WIRES = [
    ("PCCS Garments (Suzhou) Ltd.", "../shows/52/18.html", False),
    ("PCCS Garments (Shandong) Ltd.", "../shows/52/17.html", False),
    ("Thirty Three (Shanghai) Ltd.", "http://www.thirtythree33.net/", True),
    ("Wan He Da Manufacturing Co. Ltd.", "../shows/53/19.html", False),
    ("Thirty Three Apparels (Cambodia) Co. Ltd.", "../shows/53/20.html", False),
    ("Beauty Silk Screen Ltd.", "https://www.beautysilkscreen.com/", True),
    ("Perfect Seamless Garment (Cambodia) Ltd.", "https://perfectseamlessgc.com.kh/", True),
    ("La Prima Medtech Sdn. Bhd.", "https://www.laprimamedical.com/", True),
    ("Southern Auto Capital Sdn. Bhd.", "../shows/58/14.html", False),
    ("PCCS (Hong Kong) Ltd.", "../shows/52/15.html", False),
    ("La Prima Medicare Pte. Ltd.", "https://www.laprimamedical.com/", True),
]

# CSS to append. Scoped via `a.footprint-company` so non-wrapped divs are unaffected.
CSS_PATCH = """\n    /* Added: wire subsidiary cards to detail pages (internal) or company sites (external) */
    a.footprint-company {
      text-decoration: none;
      color: inherit;
      cursor: pointer;
      position: relative;
      border-radius: 10px;
      padding: 2px 4px;
      margin: -2px -4px;
      transition: background .22s ease, transform .22s ease;
    }
    a.footprint-company:hover {
      background: rgba(0,100,80,.045);
    }
    a.footprint-company:hover .footprint-company-name {
      color: var(--green);
    }
    a.footprint-company:focus-visible {
      outline: 2px solid var(--green);
      outline-offset: 2px;
    }
    a.footprint-company .footprint-company-name {
      transition: color .2s ease;
    }
"""


def wire_file(path: Path, wires: list[tuple[str, str, bool]]):
    text = path.read_text(encoding="utf-8")
    hits = 0
    for name, href, external in wires:
        # Find the single-line footprint-company block whose name matches.
        # Pattern: <div class="footprint-company"> ... <div class="footprint-company-name">NAME</div> ... </address></div></div>
        # We bind the closing structure uniquely: the `</address></div></div>` right after this name.
        name_esc = re.escape(name)
        # Tempered dot on the OUTER .*? so it cannot span past another
        # <div class="footprint-company"> opener, which would wrap several
        # siblings in one <a>. The inner .*? (name → address) can stay plain
        # because nothing nested re-opens a company inside a single block.
        pattern = re.compile(
            r'<div class="footprint-company">'
            r'(?P<inner>(?:(?!<div class="footprint-company">).)*?'
            r'<div class="footprint-company-name">'
            + name_esc
            + r'</div>.*?</address>)'
            r'</div></div>',
            re.DOTALL,
        )

        attrs = f' href="{href}"'
        if external:
            attrs += ' target="_blank" rel="noopener noreferrer"'
        replacement = (
            f'<a class="footprint-company"{attrs}>'
            r'\g<inner></div></a>'
        )
        new_text, n = pattern.subn(replacement, text, count=1)
        if n == 0:
            raise SystemExit(f"[ERROR] no match for company: {name} in {path.name}")
        if n > 1:
            raise SystemExit(f"[ERROR] multiple matches for company: {name} in {path.name}")
        text = new_text
        hits += n

    # Append CSS inside the first <style> block if not already present.
    # Anchor the patch right after .footprint-card:hover, which is the existing
    # hover rule that lives in the same block as the subsidiary-card styles.
    if "a.footprint-company" not in text:
        anchor = "    .footprint-card:hover { background: #f9f9f8; }"
        if anchor in text:
            text = text.replace(anchor, anchor + CSS_PATCH, 1)
        else:
            raise SystemExit(f"[ERROR] css anchor not found in {path.name}")

    path.write_text(text, encoding="utf-8")
    print(f"  wired {hits} cards in {path.name}")


def main():
    wire_file(EN_PAGE, EN_WIRES)
    wire_file(CN_PAGE, CN_WIRES)


if __name__ == "__main__":
    main()
