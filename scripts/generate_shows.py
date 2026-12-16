#!/usr/bin/env python3
"""Generate 12 subsidiary detail pages (6 EN + 6 CN) under option1/shows/.

Content comes from extractions in research/pccsgroup-current-site/extract/, which
were parsed directly from the live legacy pages (research/.../raw/). Images are
served locally from option1/images/subsidiaries/<slug>/<filename>.

The HTML output mirrors the approved subsidiary-detail layout, with a restrained
two-column opening, facts strip, MVV, overview, services, strength, contact, and
files. Only content images that belong inside a section are retained.
"""
from __future__ import annotations

import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path("/Users/a2021/orca/workspaces/pccs-proposal/threadfin/Website/download code/pccs-proposal1-main/option1")
EXTRACT = Path("/Users/a2021/orca/workspaces/pccs-proposal/threadfin/research/pccsgroup-current-site/extract")
INVENTORIES = {
    "en": Path("/Users/a2021/orca/workspaces/pccs-proposal/threadfin/research/pccsgroup-current-site/subsidiary-link-inventory.json"),
    "cn": Path("/Users/a2021/orca/workspaces/pccs-proposal/threadfin/research/pccsgroup-current-site/subsidiary-link-inventory-cn.json"),
}
SHOWS = ROOT / "shows"
IMG_DIR = ROOT / "images" / "subsidiaries"

SLUG = {
    ("51","15"): "hk", ("52","15"): "hk",
    ("51","17"): "shandong", ("52","17"): "shandong",
    ("51","18"): "suzhou", ("52","18"): "suzhou",
    ("52","19"): "whd", ("53","19"): "whd",
    ("52","23"): "thirty-three-cambodia", ("53","20"): "thirty-three-cambodia",
    ("58","14"): "sac",
}

# Known 404s on the live sites. Map the dead URL to a local fallback filename
# that we did download. Verified the fallback image belongs to the same subsidiary.
FALLBACK_LOCAL = {
    # CN HK hero: 404 on pccsgroup.cn; reuse EN HK hero (same company, same photo quality tier).
    "/cn/public/uploads/images/20240726/3c6edd151cac436ac7a47fb6d3d97ba6.jpg":
        "ffcb1fe29186a30b6f857a1194a6c514.png",
}

PAGES = [
    # (lang, extract_file, cat, cid, pair_href_from_this_page_to_the_other_lang)
    ("en", "en-51-15", "51", "15", "../52/15.html"),
    ("en", "en-51-17", "51", "17", "../52/17.html"),
    ("en", "en-51-18", "51", "18", "../52/18.html"),
    ("en", "en-52-19", "52", "19", "../53/19.html"),
    ("en", "en-52-23", "52", "23", "../53/20.html"),
    ("en", "en-58-14", "58", "14", "14-cn.html"),
    ("cn", "cn-52-15", "52", "15", "../51/15.html"),
    ("cn", "cn-52-17", "52", "17", "../51/17.html"),
    ("cn", "cn-52-18", "52", "18", "../51/18.html"),
    ("cn", "cn-53-19", "53", "19", "../52/19.html"),
    ("cn", "cn-53-20", "53", "20", "../52/23.html"),
    ("cn", "cn-58-14", "58", "14", "14.html"),  # CN SAC output filename is 58/14-cn.html; EN pair sits in same dir
]

# Contact-people override: owner decisions from inventories overrule legacy text.
# WHD EN: keep legacy text with KL Png / shared phone (owner choice, do NOT fix).
# SAC CN: do NOT include Privacy Policy PDF (owner choice).
# These are enforced below.

L = {
    "en": {
        "lang_attr": "en",
        "home": "../../index.html",
        "nav": [
            ("Story", "../../index.html"),
            ("What We Do", "../../pages/engineering.html"),
            ("Our Group", "../../pages/group.html"),
            ("Sustainability", "../../pages/sustainability.html"),
            ("Newsroom", "../../pages/newsroom.html"),
            ("Investors", "../../pages/investors.html"),
            ("Careers", "../../pages/careers.html"),
        ],
        "contact_nav_label": "Contact",
        "contact_nav_href": "../../pages/contact.html",
        "menu_label": "Menu",
        "belief": "Engineering Future",
        "copyright": "© 2026 PCCS Group Berhad (Bursa: 6068). All rights reserved.",
        "proposal": "Proposal by Startfrom X Sdn Bhd. Design mockup — for internal review only.",
        "back": "Back to Our Group",
        "back_href": "../../pages/group.html#footprint",
        "label_facts_k": "At a glance",
        "label_mvv_k": "Mission, vision & values",
        "label_overview_k": "Introduction",
        "label_services_k": "Our service",
        "label_strength_k": "Our strength",
        "label_contact_k": "Contact",
        "label_files_k": "Documents",
        "label_address": "Address",
        "label_tel": "Telephone",
        "label_fax": "Fax",
        "label_people": "Key contacts",
        "website_label": "Website",
        "website_link_label": "Visit {domain} (opens in a new tab)",
    },
    "cn": {
        "lang_attr": "zh-CN",
        "home": "../../index-cn.html",
        "nav": [
            ("品牌故事", "../../index-cn.html"),
            ("我们所做", "../../pages/engineering-cn.html"),
            ("我们的集团", "../../pages/group-cn.html"),
            ("可持续发展", "../../pages/sustainability-cn.html"),
            ("新闻中心", "../../pages/newsroom-cn.html"),
            ("投资者", "../../pages/investors-cn.html"),
            ("职业", "../../pages/careers-cn.html"),
        ],
        "contact_nav_label": "联系我们",
        "contact_nav_href": "../../pages/contact-cn.html",
        "menu_label": "菜单",
        "belief": "Engineering Future",
        "copyright": "© 2026 成工业集团有限公司 (Bursa: 6068)。保留所有权利。",
        "proposal": "由 Startfrom X Sdn Bhd 提议。设计稿 — 仅供内部评审。",
        "back": "返回「我们的集团」",
        "back_href": "../../pages/group-cn.html#footprint",
        "label_facts_k": "关键数据",
        "label_mvv_k": "使命、愿景与核心价值观",
        "label_overview_k": "公司简介",
        "label_services_k": "我们的服务",
        "label_strength_k": "我们的优势",
        "label_contact_k": "联系方式",
        "label_files_k": "下载文件",
        "label_address": "地址",
        "label_tel": "电话",
        "label_fax": "传真",
        "label_people": "主要联系人",
        "website_label": "网站",
        "website_link_label": "访问 {domain}（在新标签页中打开）",
    },
}

# Country eyebrow + address per (cat, cid). Addresses verbatim from inventories.
META = {
    ("51","15"): {"country_en":"Hong Kong, China","country_cn":"中国 · 香港",
                  "address":"Office 828, Unit 01-06, 8/Floor, Tower 1, Silvercord, Tsim Sha Tsui, Kowloon, Hong Kong, China",
                  "address_cn":"中国香港九龍尖沙咀廣東道30號新港中心第一座八樓01-06室828號房",
                  "group_en":"Manufacturing — China","group_cn":"制造 — 中国"},
    ("52","15"): {"country_en":"Hong Kong, China","country_cn":"中国 · 香港",
                  "address":"Office 828, Unit 01-06, 8/Floor, Tower 1, Silvercord, Tsim Sha Tsui, Kowloon, Hong Kong, China",
                  "address_cn":"中国香港九龍尖沙咀廣東道30號新港中心第一座八樓01-06室828號房",
                  "group_en":"Manufacturing — China","group_cn":"制造 — 中国"},
    ("51","17"): {"country_en":"Shandong, China","country_cn":"中国 · 山东",
                  "address":"East of Nanfan Road Extension to Nanhuan Road, Shan Xian Economic Development Zone, Shandong Province, China",
                  "address_cn":"山东省菏泽市单县经济开发区南环路168号",
                  "group_en":"Manufacturing — China","group_cn":"制造 — 中国"},
    ("52","17"): {"country_en":"Shandong, China","country_cn":"中国 · 山东",
                  "address":"East of Nanfan Road Extension to Nanhuan Road, Shan Xian Economic Development Zone, Shandong Province, China",
                  "address_cn":"山东省菏泽市单县经济开发区南环路168号",
                  "group_en":"Manufacturing — China","group_cn":"制造 — 中国"},
    ("51","18"): {"country_en":"Suzhou, China","country_cn":"中国 · 苏州",
                  "address":"No. 2188 Ditang Rd, Zhenze Town, Wujiang District, Suzhou, Jiangsu, China",
                  "address_cn":"江苏省苏州市吴江区震泽镇頔塘路2188号",
                  "group_en":"Manufacturing — China","group_cn":"制造 — 中国"},
    ("52","18"): {"country_en":"Suzhou, China","country_cn":"中国 · 苏州",
                  "address":"No. 2188 Ditang Rd, Zhenze Town, Wujiang District, Suzhou, Jiangsu, China",
                  "address_cn":"江苏省苏州市吴江区震泽镇頔塘路2188号",
                  "group_en":"Manufacturing — China","group_cn":"制造 — 中国"},
    ("52","19"): {"country_en":"Phnom Penh, Cambodia","country_cn":"柬埔寨 · 金边",
                  "address":"National Road No. 4, Phum Ang, Sangkat Chom Chao, Khan Porsenchey, Phnom Penh, Cambodia",
                  "address_cn":"National Road No. 4, Phum Ang, Sangkat Chom Chao, Khan Posenchey, Phnom Penh, Cambodia",
                  "group_en":"Manufacturing — Cambodia","group_cn":"制造 — 柬埔寨"},
    ("53","19"): {"country_en":"Phnom Penh, Cambodia","country_cn":"柬埔寨 · 金边",
                  "address":"National Road No. 4, Phum Ang, Sangkat Chom Chao, Khan Porsenchey, Phnom Penh, Cambodia",
                  "address_cn":"National Road No. 4, Phum Ang, Sangkat Chom Chao, Khan Posenchey, Phnom Penh, Cambodia",
                  "group_en":"Manufacturing — Cambodia","group_cn":"制造 — 柬埔寨"},
    ("52","23"): {"country_en":"Phnom Penh, Cambodia","country_cn":"柬埔寨 · 金边",
                  "address":"Plot P2-067 and P2-068, Royal Group Phnom Penh Special Economic Zone, National Road No. 4, Phnom Penh, Cambodia",
                  "address_cn":"Plot P2-067 and P2-068, Royal Group Phnom Penh Special Economic Zone, National Road No. 4, Phnom Penh, Cambodia",
                  "group_en":"Manufacturing — Cambodia","group_cn":"制造 — 柬埔寨"},
    ("53","20"): {"country_en":"Phnom Penh, Cambodia","country_cn":"柬埔寨 · 金边",
                  "address":"Plot P2-067 and P2-068, Royal Group Phnom Penh Special Economic Zone, National Road No. 4, Phnom Penh, Cambodia",
                  "address_cn":"Plot P2-067 and P2-068, Royal Group Phnom Penh Special Economic Zone, National Road No. 4, Phnom Penh, Cambodia",
                  "group_en":"Manufacturing — Cambodia","group_cn":"制造 — 柬埔寨"},
    ("58","14"): {"country_en":"Johor, Malaysia","country_cn":"马来西亚 · 柔佛州",
                  "address":"28A (Upstairs), Jalan Kencana 1A/21, Taman Pura Kencana, 83300 Batu Pahat, Johor, Malaysia",
                  "address_cn":"28A (Upstairs), Jalan Kencana 1A/21, Taman Pura Kencana, 83300 Batu Pahat, Johor, Malaysia",
                  "group_en":"Financing & Insurance — Malaysia","group_cn":"融资与保险 — 马来西亚"},
}

# PDFs per legacy source (downloaded or externally referenced). SAC CN explicitly skipped.
FILES = {
    ("52","19"): [{"label":"SBTi Validated Targets (PDF)","url":"https://www.pccsgroup.net/uploads/files/20260318/716dbb10c42564d1430cbd169014feef.pdf"}],
    ("53","19"): [{"label":"SBTi 核准目标文件 (PDF)","url":"https://www.pccsgroup.cn/uploads/files/20260318/716dbb10c42564d1430cbd169014feef.pdf"}],
    ("58","14"): [{"label":"Privacy Policy (PDF)","url":"https://www.pccsgroup.net/uploads/files/20240711/f27422fe73c4f7758696a39e1e2531a7.pdf"}],
}

CSS_INLINE = """
/* Subsidiary detail page — scoped overrides. Reuses pccs.css tokens and nav/footer styles. */
body.sub-page{background:#fff;color:var(--ink);margin:0;}
.sub-hero{position:relative;margin:0 clamp(12px,2vw,28px);padding:clamp(124px,12vw,170px) clamp(20px,4vw,64px) clamp(40px,5vw,72px);background:var(--deep,#083a2f);color:#fff;border-radius:0 0 28px 28px;overflow:hidden;}
.sub-hero-inner{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(320px,.95fr);align-items:center;gap:clamp(36px,6vw,96px);width:min(100%,1320px);margin:0 auto;}
.sub-hero-copy{min-width:0;}
.sub-eyebrow{color:var(--mint);font-size:12px;font-weight:700;letter-spacing:.19em;text-transform:uppercase;margin-bottom:18px;}
.sub-hero h1{font-family:'Inter','Noto Sans SC',system-ui,sans-serif;font-weight:300;font-size:clamp(38px,4.8vw,72px);line-height:1;letter-spacing:-.045em;margin:0 0 22px;max-width:13em;color:#fff;}
.sub-hero-addr{color:rgba(255,255,255,.72);font-size:clamp(14px,1.15vw,19px);line-height:1.55;max-width:48em;margin:0;}
.sub-hero-media{width:100%;max-width:600px;justify-self:end;border-radius:20px;overflow:hidden;background:#082d25;box-shadow:0 24px 60px rgba(0,0,0,.2);aspect-ratio:4/3;}
.sub-hero-media img{display:block;width:100%;height:100%;object-fit:cover;}
.sub-website{display:flex;align-items:baseline;flex-wrap:wrap;gap:8px 18px;width:min(calc(100% - clamp(40px,8vw,128px)),1320px);margin:0 auto;padding:24px 0;border-bottom:1px solid var(--line);}
.sub-website-label{color:var(--green);font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;}
.sub-website a{display:inline-flex;align-items:baseline;min-width:0;gap:8px;color:var(--ink);font-size:15px;font-weight:500;line-height:1.5;text-decoration:none;overflow-wrap:anywhere;word-break:break-word;border-bottom:1px solid var(--line);transition:color .2s,border-color .2s;}
.sub-website a:hover{color:var(--green);border-color:var(--green);}
.sub-website-arrow{flex:none;font-size:.85em;}

.sub-main{width:min(100%,1480px);margin:0 auto;padding:clamp(60px,8vw,120px) clamp(20px,3.6vw,60px) 80px;}
.sub-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:28px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:34px 0;margin-bottom:72px;}
.sub-fact-k{color:var(--green);font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;margin-bottom:10px;}
.sub-fact-v{font-size:clamp(18px,1.6vw,26px);font-weight:300;letter-spacing:-.02em;line-height:1.3;color:var(--ink);}

.sub-sec{margin:0 0 72px;}
.sub-sec-k{color:var(--green);font-size:12px;font-weight:700;letter-spacing:.17em;text-transform:uppercase;margin-bottom:16px;}
.sub-sec h2{font-family:'Inter','Noto Sans SC',system-ui,sans-serif;font-weight:300;font-size:clamp(30px,3.6vw,56px);letter-spacing:-.035em;line-height:1.05;margin:0 0 26px;color:var(--ink);}
.sub-body{font-size:clamp(16px,1.25vw,20px);line-height:1.65;color:var(--ink);max-width:48em;}
.sub-body p{margin:0 0 1.1em;}
.sub-body p:last-child{margin-bottom:0;}
.sub-body hr{border:0;border-top:1px solid var(--line);margin:1.4em 0;}

.sub-contact{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:48px;padding-top:30px;border-top:1px solid var(--line);}
.sub-contact-card{margin:0;}
.sub-contact-card dt{color:var(--green);font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;margin-bottom:8px;}
.sub-contact-card dd{margin:0 0 22px;font-size:15px;line-height:1.6;color:var(--ink);}
.sub-contact-card a{color:var(--ink);text-decoration:none;border-bottom:1px solid var(--line);transition:border-color .2s,color .2s;}
.sub-contact-card a:hover{color:var(--green);border-color:var(--green);}

.sub-people{display:flex;flex-direction:column;gap:18px;margin:0;}
.sub-person{white-space:pre-line;}
.sub-person-role{color:var(--green);font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;margin-bottom:4px;}
.sub-person-name{font-weight:600;margin-bottom:2px;}
.sub-person-meta{color:var(--muted);font-size:14px;line-height:1.5;}
.sub-person-meta a{color:var(--muted);border-color:transparent;}

.sub-mvv{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:28px;}
.sub-mvv-card{border-top:1px solid var(--line);padding-top:22px;}
.sub-mvv-k{color:var(--green);font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;margin-bottom:10px;}
.sub-mvv-v{font-size:clamp(17px,1.4vw,22px);font-weight:300;letter-spacing:-.015em;line-height:1.4;color:var(--ink);}

.sub-inline-img{margin:36px 0;border-radius:16px;overflow:hidden;background:#f3f3f1;}
.sub-inline-img img{display:block;width:100%;height:auto;}

.sub-files{display:flex;flex-direction:column;gap:12px;max-width:560px;}
.sub-file-link{display:inline-flex;align-items:center;gap:12px;padding:16px 22px;border:1px solid var(--line);border-radius:14px;color:var(--ink);text-decoration:none;font-size:15px;line-height:1.3;transition:border-color .2s,background .2s,transform .2s;}
.sub-file-link:hover{border-color:var(--green);background:rgba(0,100,80,.04);transform:translateY(-1px);}
.sub-file-link::before{content:"PDF";display:inline-block;padding:4px 8px;font-size:10px;font-weight:700;letter-spacing:.08em;color:#fff;background:var(--green);border-radius:4px;flex:none;}

.sub-back{display:inline-flex;align-items:center;gap:10px;margin-top:40px;color:var(--green);font-weight:600;font-size:14px;text-decoration:none;}
.sub-back:hover .arrow{transform:translateX(-4px);}
.sub-back .arrow{display:inline-block;transition:transform .2s;}

/* Footer */
.foot-sub{background:#0f0f0e;color:#aaa;padding:clamp(64px,7vw,96px) clamp(20px,3.6vw,60px) 40px;margin-top:40px;}
.foot-sub-wrap{width:min(100%,1480px);margin:0 auto;}
.foot-sub-top{display:flex;flex-wrap:wrap;gap:40px;justify-content:space-between;align-items:center;padding-bottom:40px;border-bottom:1px solid rgba(255,255,255,.1);}
.foot-sub-logo img{height:34px;filter:brightness(0) invert(1);}
.foot-sub-belief{font-size:12px;letter-spacing:.17em;text-transform:uppercase;color:var(--mint);margin-top:8px;}
.foot-sub-nav{display:flex;flex-wrap:wrap;gap:22px 28px;}
.foot-sub-nav a{color:#ddd;text-decoration:none;font-size:13.5px;font-weight:500;transition:color .2s;}
.foot-sub-nav a:hover{color:var(--mint);}
.foot-sub-bottom{display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;padding-top:34px;font-size:11.5px;letter-spacing:.09em;color:#888;}

@media (max-width:900px){
  .sub-hero{padding:112px 20px 28px;margin:0 12px;border-radius:0 0 20px 20px;}
  .sub-hero-inner{grid-template-columns:1fr;gap:32px;}
  .sub-hero-media{max-width:none;justify-self:stretch;border-radius:15px;}
  .sub-website{width:calc(100% - 40px);padding:20px 0;gap:6px 14px;}
  .sub-main{padding:60px 20px 56px;}
  .sub-facts{padding:26px 0;gap:22px;margin-bottom:56px;}
  .sub-sec{margin-bottom:56px;}
  .sub-contact{gap:34px;}
}
"""

SCRIPT_INLINE = """
(function(){
  var nav = document.getElementById('siteNav');
  var menuToggle = document.getElementById('menuToggle');
  var mobileMenu = document.getElementById('mobileMenu');
  if (!nav) return;
  setTimeout(function(){ nav.classList.add('nav-visible'); }, 200);
  function setMenu(open){
    nav.classList.toggle('menu-open', open);
    mobileMenu.classList.toggle('open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    mobileMenu.toggleAttribute('inert', !open);
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  }
  menuToggle.addEventListener('click', function(){ setMenu(!nav.classList.contains('menu-open')); });
  mobileMenu.addEventListener('click', function(e){ if (e.target === mobileMenu || e.target.tagName === 'A') setMenu(false); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && nav.classList.contains('menu-open')) setMenu(false); });
  var lastY = 0;
  window.addEventListener('scroll', function(){
    var y = window.scrollY;
    if (y > 80) nav.classList.add('nav-scrolled'); else if (y < 40) nav.classList.remove('nav-scrolled');
    if (y > 160 && y > lastY) nav.classList.add('nav-hidden'); else nav.classList.remove('nav-hidden');
    lastY = y;
  }, { passive: true });
})();
"""


def e(s):
    if s is None: return ""
    return (s.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;"))


def ea(s):
    """Escape a value for a double-quoted HTML attribute."""
    return e(s).replace('"', "&quot;").replace("'", "&#39;")


def website_for_page(lang, cat, cid):
    """Return an explicitly curated HTTPS company website and display domain."""
    inventory = json.loads(INVENTORIES[lang].read_text(encoding="utf-8"))
    for company in inventory.get("companies", []):
        click_url = (company.get("click") or {}).get("url", "")
        match = re.search(r"/shows/(\d+)/(\d+)\.html$", urlsplit(click_url).path)
        if not match or match.groups() != (cat, cid):
            continue
        website_url = company.get("website_url")
        if not website_url:
            return None
        parsed = urlsplit(website_url)
        if parsed.scheme != "https" or not parsed.hostname:
            raise ValueError(
                f"website_url for {company.get('name', cat + '/' + cid)} must be an absolute HTTPS URL"
            )
        display_domain = parsed.hostname.removeprefix("www.")
        return website_url, display_domain
    return None


def nl2br_paras(text):
    """Split plain text with blank-line paragraph breaks; keep single newlines as <br>."""
    if not text: return ""
    out = []
    for para in re.split(r'\n{2,}', text):
        para = para.strip()
        if not para: continue
        out.append("<p>" + e(para).replace("\n", "<br>") + "</p>")
    return "\n".join(out)


def local_from_src(src, slug):
    """Resolve a legacy src to the local image path we downloaded, or None."""
    if not src:
        return None
    if src in FALLBACK_LOCAL:
        return f"../../images/subsidiaries/{slug}/{FALLBACK_LOCAL[src]}"
    base = os.path.basename(src.split("?")[0])
    local = IMG_DIR / slug / base
    if local.exists():
        return f"../../images/subsidiaries/{slug}/{base}"
    return None


def tel_link(tel):
    if not tel: return ""
    raw = re.sub(r"[^\d+]", "", tel)
    return f'<a href="tel:{raw}">{e(tel)}</a>'


def parse_contact(section_paras, lang):
    """Parse the legacy Contact section (list of paragraphs) into structured parts."""
    labels = L[lang]
    tel = ""
    fax = ""
    address = ""
    people = []
    i = 0
    # Headers used on legacy pages
    address_keys = {"Address","地址"}
    tel_keys = {"TEL / FAX","TEL / FAX","电话","电话/传真","TEL/FAX","TEL","Telephone"}
    def looks_like_person(s):
        return any(k in s for k in ("@", "Mobile", "Tel:", "Tel：", "Email", "邮箱", "手机", "电话", "Phone", "ext"))
    while i < len(section_paras):
        p = section_paras[i].strip()
        if p in address_keys and i+1 < len(section_paras):
            address = section_paras[i+1].strip()
            i += 2
            continue
        if any(k in p for k in tel_keys) and i+1 < len(section_paras):
            raw = section_paras[i+1]
            parts = re.split(r'\s*/\s*', raw, maxsplit=1)
            tel = parts[0].strip()
            if len(parts) > 1:
                fax = parts[1].strip()
            i += 2
            continue
        # A paragraph that already contains contact details is a standalone person entry.
        if looks_like_person(p):
            people.append({"role": "", "detail": p})
            i += 1
            continue
        # Otherwise: treat as a role header if the next para is a person detail block.
        if i+1 < len(section_paras) and looks_like_person(section_paras[i+1]):
            people.append({"role": p, "detail": section_paras[i+1]})
            i += 2
            continue
        i += 1
    return address, tel, fax, people


def render_section_body(section):
    """Render a (service/strength) section's paragraphs as prose + optional images."""
    out = []
    for p in section.get("paragraphs", []):
        out.append(f"<p>{e(p)}</p>")
    for img_src in section.get("images", []):
        # legacy src → local
        base = os.path.basename(img_src.split("?")[0])
        # The image's slug depends on page; we store it under img_src2 mapping already in extract.
        # Here we pass the slug from the caller via closure; this helper only knows the src.
        # For simplicity, caller supplies slug when resolving.
        pass
    return "\n".join(out)


def render_strength_body(section, slug):
    """Strength section keeps its legacy flow + inline SBTi image if present."""
    chunks = []
    paragraphs = section.get("paragraphs", [])
    images = section.get("images", [])
    for p in paragraphs:
        chunks.append(f"<p>{e(p)}</p>")
    for img_src in images:
        local = local_from_src(img_src, slug)
        if local:
            chunks.append(f'<div class="sub-inline-img"><img src="{local}" alt="" loading="lazy"></div>')
    return "\n".join(chunks)


def render_contact_block(d, lang):
    labels = L[lang]
    contact_section = next((s for s in d.get("sections", []) if s.get("heading") in ("Contact","联系我们","联系")), None)
    address = ""
    tel = ""
    fax = ""
    people = []
    if contact_section:
        address, tel, fax, people = parse_contact(contact_section["paragraphs"], lang)

    fax_html = f'<dt>{e(labels["label_fax"])}</dt><dd>{e(fax)}</dd>' if fax else ""
    tel_html = tel_link(tel) if tel else ""
    people_html_bits = []
    for p in people:
        role = p.get("role","").strip()
        detail = p.get("detail","").strip()
        # Linkify mailto and tel inside detail
        detail_html = e(detail)
        detail_html = re.sub(r'([\w.+-]+@[\w.-]+\.\w+)', r'<a href="mailto:\1">\1</a>', detail_html)
        detail_html = detail_html.replace("\n", "<br>")
        people_html_bits.append(
            f'<div class="sub-person">'
            f'<div class="sub-person-role">{e(role)}</div>'
            f'<div class="sub-person-meta">{detail_html}</div>'
            f'</div>'
        )
    people_html = "\n            ".join(people_html_bits) or "—"

    return f'''<section class="sub-sec">
      <h2>{e(labels["label_contact_k"])}</h2>
      <div class="sub-contact">
        <dl class="sub-contact-card">
          <dt>{e(labels["label_address"])}</dt><dd>{e(address)}</dd>
          <dt>{e(labels["label_tel"])}</dt><dd>{tel_html}</dd>
          {fax_html}
        </dl>
        <dl class="sub-contact-card">
          <dt>{e(labels["label_people"])}</dt>
          <dd class="sub-people">
            {people_html}
          </dd>
        </dl>
      </div>
    </section>'''


def render_page(lang, fname, cat, cid, pair_href):
    labels = L[lang]
    d = json.loads((EXTRACT / f"{fname}.json").read_text(encoding="utf-8"))
    slug = SLUG[(cat, cid)]
    meta = META[(cat, cid)]
    name = d["name_h1"]
    address = meta["address_cn"] if lang == "cn" else meta["address"]
    country = meta["country_cn"] if lang == "cn" else meta["country_en"]

    # Primary image (hero_image), paired with the opening copy on desktop.
    hero_local = local_from_src(d.get("hero_image"), slug)
    hero_media_html = ""
    if hero_local:
        hero_media_html = f'<figure class="sub-hero-media"><img src="{hero_local}" alt="{e(name)}" loading="eager"></figure>'

    website_html = ""
    website = website_for_page(lang, cat, cid)
    if website:
        website_url, display_domain = website
        link_label = labels["website_link_label"].format(domain=display_domain)
        website_html = f'''<p class="sub-website">
    <span class="sub-website-label">{e(labels["website_label"])}</span>
    <a href="{ea(website_url)}" target="_blank" rel="noopener noreferrer" aria-label="{ea(link_label)}"><span>{e(display_domain)}</span><span class="sub-website-arrow" aria-hidden="true">↗</span></a>
  </p>'''

    # Facts strip (from legacy extraction)
    fact_cells = []
    for f in d.get("facts", []):
        fact_cells.append(
            f'<div><div class="sub-fact-k">{e(f["label"])}</div><div class="sub-fact-v">{e(f["value"])}</div></div>'
        )
    facts_html = ""
    if fact_cells:
        facts_html = f'<div class="sub-facts">\n      ' + "\n      ".join(fact_cells) + "\n    </div>"

    # Mission/Vision/Values
    mvv_html = ""
    if d.get("mvv"):
        cards = [
            f'<div class="sub-mvv-card"><div class="sub-mvv-k">{e(m["label"])}</div><div class="sub-mvv-v">{e(m["text"])}</div></div>'
            for m in d["mvv"]
        ]
        mvv_html = f'''<section class="sub-sec">
      <h2>{e(labels["label_mvv_k"])}</h2>
      <div class="sub-mvv">
        ''' + "\n        ".join(cards) + '''
      </div>
    </section>'''

    # Overview — full summary paragraphs
    overview_html = ""
    if d.get("summary_paras"):
        paras = "\n      ".join(f"<p>{e(p)}</p>" for p in d["summary_paras"])
        overview_html = f'''<section class="sub-sec">
      <h2>{e(labels["label_overview_k"])}</h2>
      <div class="sub-body">
        {paras}
      </div>
    </section>'''

    # Services section (if exists)
    services_html = ""
    svc = next((s for s in d.get("sections", []) if s.get("heading") in ("Our service","我们的服务")), None)
    if svc and svc.get("paragraphs"):
        paras = "\n      ".join(f"<p>{e(p)}</p>" for p in svc["paragraphs"])
        services_html = f'''<section class="sub-sec">
      <h2>{e(labels["label_services_k"])}</h2>
      <div class="sub-body">
        {paras}
      </div>
    </section>'''

    # Strength section (if exists) — includes inline images (SBTi for WHD)
    strength_html = ""
    strg = next((s for s in d.get("sections", []) if s.get("heading") in ("Our strength","我们的优势")), None)
    if strg and (strg.get("paragraphs") or strg.get("images")):
        strength_html = f'''<section class="sub-sec">
      <h2>{e(labels["label_strength_k"])}</h2>
      <div class="sub-body">
        {render_strength_body(strg, slug)}
      </div>
    </section>'''

    # Contact section
    contact_html = render_contact_block(d, lang)

    # Files section (PDFs, honour owner decision to skip SAC CN)
    files = []
    if (cat, cid) in FILES:
        files = FILES[(cat, cid)]
    # SAC CN at (58,14) lang=cn: NO files per owner
    if (cat, cid) == ("58", "14") and lang == "cn":
        files = []

    files_html = ""
    if files:
        rows = "\n        ".join(
            f'<a class="sub-file-link" href="{f["url"]}" target="_blank" rel="noopener noreferrer">{e(f["label"])}</a>'
            for f in files
        )
        files_html = f'''<section class="sub-sec">
      <h2>{e(labels["label_files_k"])}</h2>
      <div class="sub-files">
        {rows}
      </div>
    </section>'''

    # Nav + footer
    nav_links = "\n      ".join(
        f'<a href="{href}">{e(label)}</a>' for label, href in labels["nav"]
    )
    nav = f'''<nav id="siteNav"><div class="nav-in">
  <a class="nav-logo" href="{labels["home"]}"><img src="../../images/PCCS_logo.svg" alt="PCCS Group"></a>
  <div class="nav-links">
      {nav_links}
      <span class="lang"><a class="lang-btn{" active" if lang=="en" else ""}" data-lang="en" href="{"#" if lang=="en" else pair_href}">EN</a>&nbsp;·&nbsp;<a class="lang-btn{" active" if lang=="cn" else ""}" data-lang="cn" href="{"#" if lang=="cn" else pair_href}">中文</a></span>
      <a class="nav-cta" href="{labels["contact_nav_href"]}">{e(labels["contact_nav_label"])}</a>
  </div>
  <button class="nav-menu-toggle" id="menuToggle" type="button" aria-expanded="false" aria-controls="mobileMenu">
    <span>{e(labels["menu_label"])}</span><span class="menu-symbol" aria-hidden="true">+</span>
  </button>
</div></nav>
<div class="mobile-menu" id="mobileMenu" aria-hidden="true" inert><div class="mobile-menu-inner">
  <div class="mobile-menu-links">
      {nav_links}
      <a href="{labels["contact_nav_href"]}">{e(labels["contact_nav_label"])}</a>
  </div>
  <div class="mobile-menu-foot">
    <span>{e(labels["belief"])}</span>
    <span>
      <a class="lang-btn{" active" if lang=="en" else ""}" data-lang="en" href="{"#" if lang=="en" else pair_href}">EN</a> ·
      <a class="lang-btn{" active" if lang=="cn" else ""}" data-lang="cn" href="{"#" if lang=="cn" else pair_href}">中文</a>
    </span>
  </div>
</div></div>'''

    foot_nav = "\n        ".join(
        f'<a href="{href}">{e(label)}</a>' for label, href in labels["nav"]
    )
    footer = f'''<footer class="foot-sub">
  <div class="foot-sub-wrap">
    <div class="foot-sub-top">
      <div>
        <div class="foot-sub-logo"><img src="../../images/PCCS_logo.svg" alt="PCCS Group"></div>
        <div class="foot-sub-belief">{e(labels["belief"])}</div>
      </div>
      <div class="foot-sub-nav">
        {foot_nav}
        <a href="{labels["contact_nav_href"]}">{e(labels["contact_nav_label"])}</a>
      </div>
    </div>
    <div class="foot-sub-bottom">
      <span>{e(labels["copyright"])}</span>
      <span>{e(labels["proposal"])}</span>
    </div>
  </div>
</footer>'''

    title = f'{name} · PCCS Group'
    desc = (d.get("summary_paras") or [name])[0][:200]

    page = f'''<!DOCTYPE html>
<html lang="{labels["lang_attr"]}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="icon" type="image/svg+xml" href="../../images/PCCS_logo.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+SC:wght@300;400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../assets/css/pccs.css?v=20261209-6">
<link rel="stylesheet" href="../../assets/css/pccs-pages.css?v=20261126-1">
<style>{CSS_INLINE}</style>
</head>
<body class="sub-page">
{nav}

<main>
  <section class="sub-hero">
    <div class="sub-hero-inner">
      <div class="sub-hero-copy">
        <div class="sub-eyebrow">{e(country)}</div>
        <h1>{e(name)}</h1>
        <p class="sub-hero-addr">{e(address)}</p>
      </div>
      {hero_media_html}
    </div>
  </section>

  {website_html}

  <div class="sub-main">
    {facts_html}

    {mvv_html}

    {overview_html}

    {services_html}

    {strength_html}

    {contact_html}

    {files_html}

    <a class="sub-back" href="{labels["back_href"]}"><span class="arrow">←</span> {e(labels["back"])}</a>
  </div>
</main>

{footer}

<script>{SCRIPT_INLINE}</script>
</body>
</html>
'''
    page = re.sub(r"(?m)^[ \t]+$", "", page)
    page = re.sub(r"\n{3,}", "\n\n", page)
    return page


def main():
    SHOWS.mkdir(parents=True, exist_ok=True)
    written = []
    for lang, fname, cat, cid, pair in PAGES:
        filename = f"{cid}-cn.html" if (lang == "cn" and (cat, cid) == ("58", "14")) else f"{cid}.html"
        out = SHOWS / cat / filename
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(render_page(lang, fname, cat, cid, pair), encoding="utf-8")
        written.append(out.relative_to(ROOT))
        print(f"  wrote {out.relative_to(ROOT)}")
    print(f"total: {len(written)}")


if __name__ == "__main__":
    main()
