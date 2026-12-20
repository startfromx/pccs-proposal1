// Generate per-article static HTML pages from the news-articles.json snapshot.
// Runs at build time so Baidu (and other crawlers that don't execute JS reliably)
// can index each article with a real title, description, and body.
//
// Reads:  Website/download code/pccs-proposal1-main/option1/content/news-articles.json
// Writes: Website/download code/pccs-proposal1-main/option1/pages/article-<slug>-{en,cn}.html
// Also rewrites the <!-- articles:begin -->...<!-- articles:end --> block in sitemap.xml.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const SITE_ROOT = 'Website/download code/pccs-proposal1-main/option1';
const INPUT_JSON = `${SITE_ROOT}/content/news-articles.json`;
const PAGES_DIR = `${SITE_ROOT}/pages`;
const SITEMAP_PATH = `${SITE_ROOT}/sitemap.xml`;
const SITE_BASE_EN = (process.env.SITE_BASE_EN || 'https://www.pccsgroup.net').replace(/\/$/, '');
const SITE_BASE_CN = (process.env.SITE_BASE_CN || 'https://www.pccsgroup.cn').replace(/\/$/, '');

const CATEGORY_LABELS = {
  en: { company:'Company News', people:'People', community:'Community & Sustainability', training:'Safety & Training', letters:'Letters & Reports', notice:'Special Announcements' },
  zh: { company:'集团动态', people:'人物故事', community:'公益与可持续发展', training:'安全与培训', letters:'公开信与报告', notice:'特别公告' }
};

const LEGACY_COUNTRY = { group:'GROUP', malaysia:'MY', cambodia:'KH', china:'CN', vietnam:'VN' };

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value) { return escapeHtml(value); }

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80) || 'article';
}

function safeSlug(row, lang) {
  if (row.slug && /^[a-z0-9][a-z0-9-]*$/i.test(row.slug)) return row.slug.toLowerCase();
  return slugify(row['title_' + lang] || row.title_en || row.title_zh || row.id || 'article');
}

function normalizeCountry(value) {
  const text = String(value || '').trim();
  return LEGACY_COUNTRY[text.toLowerCase()] || (/^[a-z]{2}$/i.test(text) ? text.toUpperCase() : 'GROUP');
}

function countryLabel(code, lang) {
  if (code === 'GROUP') return lang === 'zh' ? '全集团' : 'Group-wide';
  try {
    const dn = new Intl.DisplayNames([lang === 'zh' ? 'zh-CN' : 'en'], { type: 'region' });
    return dn.of(code) || code;
  } catch { return code; }
}

function formatDate(value, lang) {
  if (!value) return { iso: '', display: '' };
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? value + 'T12:00:00Z' : value);
  if (isNaN(date.getTime())) return { iso: '', display: '' };
  const iso = dateOnly ? value : date.toISOString();
  const opts = { year: 'numeric', month: 'long', day: 'numeric', timeZone: dateOnly ? 'UTC' : undefined };
  const display = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', opts).format(date);
  return { iso, display };
}

function textOfParagraph(block) {
  if (!block || typeof block !== 'object') return '';
  if (block.type !== 'paragraph') return '';
  return String(block.content || '').replace(/\s+/g, ' ').trim();
}

function firstBodyText(body) {
  if (!Array.isArray(body)) return '';
  for (const block of body) {
    const text = textOfParagraph(block);
    if (text) return text;
  }
  return '';
}

function truncateDescription(text, max = 155) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > max * 0.6 ? slice.slice(0, lastSpace) : slice;
  return cut.replace(/[,，。.;；:：\s]+$/, '') + '…';
}

function truncateTitle(text, max = 70) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

function absoluteUrl(maybeRelative, basePath, baseUrl) {
  const SITE_BASE_URL = baseUrl || SITE_BASE_EN;
  if (!maybeRelative) return '';
  if (/^https?:\/\//i.test(maybeRelative)) return maybeRelative;
  if (maybeRelative.startsWith('../')) {
    return SITE_BASE_URL + '/' + maybeRelative.replace(/^\.\.\//, '');
  }
  if (maybeRelative.startsWith('/')) return SITE_BASE_URL + maybeRelative;
  return SITE_BASE_URL + '/' + basePath + '/' + maybeRelative;
}

function renderBlock(block) {
  if (!block || !block.type) return '';
  if (block.type === 'paragraph') return `<p class="article-block article-block--paragraph">${escapeHtml(block.content || '')}</p>`;
  if (block.type === 'heading') return `<h2 class="article-block article-block--heading">${escapeHtml(block.content || '')}</h2>`;
  if (block.type === 'quote') return `<blockquote class="article-block article-block--quote">${escapeHtml(block.content || '')}</blockquote>`;
  if (block.type === 'image' && block.url) {
    const caption = block.caption ? `<figcaption class="article-caption">${escapeHtml(block.caption)}</figcaption>` : '';
    return `<figure class="article-block article-block--image"><img src="${escapeAttr(block.url)}" alt="${escapeAttr(block.alt || '')}" loading="lazy">${caption}</figure>`;
  }
  return '';
}

function renderBody(body) {
  if (!Array.isArray(body)) return '';
  return body.map(renderBlock).filter(Boolean).join('\n        ');
}

function localizedField(row, field, lang) {
  const primary = String(row[`${field}_${lang}`] || '').trim();
  if (primary) return primary;
  const fallback = lang === 'en' ? row.title_zh : row.title_en;
  return field === 'title' ? String(fallback || '').trim() : '';
}

function pageHtml(row, lang) {
  const slug = safeSlug(row, lang);
  const isZh = lang === 'zh';
  const title = String(row[`title_${lang}`] || row.title_en || row.title_zh || '').trim() || (isZh ? '新闻文章' : 'Newsroom article');
  const seoTitle = String(row[`seo_title_${lang}`] || '').trim() || title;
  const excerpt = String(row[`excerpt_${lang}`] || '').trim();
  const body = row[`body_${lang}`];
  const seoDesc = String(row[`seo_description_${lang}`] || '').trim();
  const fallbackDesc = excerpt || firstBodyText(body) || (isZh ? '来自 PCCS 集团的最新故事。' : 'A story from PCCS Group.');
  const description = truncateDescription(seoDesc || fallbackDesc, 155);
  const suffix = isZh ? 'PCCS 集团有限公司' : 'PCCS Group Berhad';
  const pageTitle = truncateTitle(`${seoTitle} · ${suffix}`, 70);

  const enFile = `article-${slug}-en.html`;
  const cnFile = `article-${slug}-cn.html`;
  const selfBase = isZh ? SITE_BASE_CN : SITE_BASE_EN;
  const selfUrl = `${selfBase}/pages/${isZh ? cnFile : enFile}`;
  const enUrl = `${SITE_BASE_EN}/pages/${enFile}`;
  const cnUrl = `${SITE_BASE_CN}/pages/${cnFile}`;

  const cover = row.cover_image_url || '';
  const ogImage = cover ? absoluteUrl(cover, 'pages', selfBase) : '';
  const coverAlt = String(row[`cover_alt_${lang}`] || '').trim() || title;

  const category = row.category || 'company';
  const catLabel = CATEGORY_LABELS[isZh ? 'zh' : 'en'][category] || category;
  const country = normalizeCountry(row.country);
  const countryName = countryLabel(country, isZh ? 'zh' : 'en');
  const date = formatDate(row.event_date || row.published_at, isZh ? 'zh' : 'en');
  const htmlLang = isZh ? 'zh-CN' : 'en';
  const newsroomHref = isZh ? 'newsroom-cn.html' : 'newsroom.html';
  const backLabel = isZh ? '← 新闻中心' : '← Newsroom';
  const footLabel = isZh ? '← 返回全部文章' : '← Back to all stories';

  const bodyHtml = renderBody(body);
  const coverFigure = cover
    ? `<figure class="article-cover"><img src="${escapeAttr(cover)}" alt="${escapeAttr(coverAlt)}"></figure>`
    : '';
  const excerptHtml = excerpt ? `<p class="article-excerpt">${escapeHtml(excerpt)}</p>` : '';
  const ogImageMeta = ogImage ? `\n  <meta property="og:image" content="${escapeAttr(ogImage)}">` : '';
  const twitterCard = ogImage ? 'summary_large_image' : 'summary';

  return `<!doctype html>
<html lang="${htmlLang}" data-pccs-prerendered="true" data-pccs-article-en="${escapeAttr(enFile)}" data-pccs-article-cn="${escapeAttr(cnFile)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="index, follow">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeAttr(description)}">
  <link rel="canonical" href="${escapeAttr(selfUrl)}">
  <link rel="alternate" hreflang="en" href="${escapeAttr(enUrl)}">
  <link rel="alternate" hreflang="zh-CN" href="${escapeAttr(cnUrl)}">
  <link rel="alternate" hreflang="x-default" href="${escapeAttr(enUrl)}">
  <meta property="og:title" content="${escapeAttr(truncateTitle(title, 90))}">
  <meta property="og:description" content="${escapeAttr(description)}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${escapeAttr(selfUrl)}">${ogImageMeta}
  <meta name="twitter:card" content="${twitterCard}">
  <link rel="icon" type="image/svg+xml" href="../images/PCCS_logo.svg">
  <link rel="stylesheet" href="../assets/css/fonts.css">
  <link rel="stylesheet" href="../assets/css/pccs.css?v=20261217-badge-fix1">
  <link rel="stylesheet" href="../assets/css/pccs-pages.css">
  <link rel="stylesheet" href="../assets/css/newsroom.css?v=13">
</head>
<body class="page-document newsroom-page">
  <main class="article-main">
    <div>
      <header class="article-head">
        <a class="article-back" href="${escapeAttr(newsroomHref)}">${backLabel}</a>
        <div class="article-meta"><span>${escapeHtml(catLabel)} · ${escapeHtml(countryName)}</span> · <time datetime="${escapeAttr(date.iso)}">${escapeHtml(date.display)}</time></div>
        <h1 class="article-title">${escapeHtml(title)}</h1>
        ${excerptHtml}
      </header>
      ${coverFigure}
      <article class="article-body">
        ${bodyHtml}
      </article>
      <div class="article-foot"><a href="${escapeAttr(newsroomHref)}">${footLabel}</a></div>
    </div>
  </main>
  <script src="../assets/js/pccs-home.js?v=20261219-3"></script>
  <script src="../assets/js/newsroom.js?v=20261209-3"></script>
  <script src="../assets/js/icp-footer.js?v=20261218-1"></script>
</body>
</html>
`;
}

async function updateSitemap(articles) {
  let sitemap;
  try {
    sitemap = await readFile(SITEMAP_PATH, 'utf8');
  } catch (err) {
    console.error(`Could not read ${SITEMAP_PATH}: ${err.message}`);
    return;
  }

  const entries = articles.flatMap((row) => {
    const slug = safeSlug(row, 'en');
    const enUrl = `${SITE_BASE_EN}/pages/article-${slug}-en.html`;
    const cnUrl = `${SITE_BASE_CN}/pages/article-${slug}-cn.html`;
    const lastmod = row.updated_at || row.published_at || row.event_date || '';
    const lastmodTag = lastmod ? `<lastmod>${escapeHtml(String(lastmod).slice(0, 10))}</lastmod>` : '';
    const alt = `<xhtml:link rel="alternate" hreflang="en" href="${enUrl}"/><xhtml:link rel="alternate" hreflang="zh-CN" href="${cnUrl}"/><xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}"/>`;
    return [
      `  <url><loc>${enUrl}</loc>${lastmodTag}${alt}</url>`,
      `  <url><loc>${cnUrl}</loc>${lastmodTag}${alt}</url>`
    ];
  }).join('\n');

  const block = `  <!-- articles:begin -->\n${entries}\n  <!-- articles:end -->`;

  let next;
  if (sitemap.includes('<!-- articles:begin -->') && sitemap.includes('<!-- articles:end -->')) {
    next = sitemap.replace(/\s*<!-- articles:begin -->[\s\S]*?<!-- articles:end -->/, '\n' + block);
  } else {
    // Ensure xhtml namespace exists for hreflang alternates.
    let withNs = sitemap;
    if (!/xmlns:xhtml=/.test(withNs)) {
      withNs = withNs.replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    }
    next = withNs.replace('</urlset>', block + '\n</urlset>');
  }

  // Ensure xhtml namespace when markers already exist but ns was missing.
  if (!/xmlns:xhtml=/.test(next)) {
    next = next.replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"');
  }

  await writeFile(SITEMAP_PATH, next);
  console.log(`Updated sitemap with ${articles.length * 2} article URLs -> ${SITEMAP_PATH}`);
}

async function main() {
  let raw;
  try {
    raw = await readFile(INPUT_JSON, 'utf8');
  } catch (err) {
    console.error(`Cannot read ${INPUT_JSON}: ${err.message}`);
    process.exit(1);
  }
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows) || rows.length === 0) {
    console.error(`${INPUT_JSON} has no articles; skipping prerender.`);
    process.exit(0);
  }

  await mkdir(PAGES_DIR, { recursive: true });

  let written = 0;
  const written_slugs = new Set();
  for (const row of rows) {
    for (const lang of ['en', 'zh']) {
      const hasTitle = Boolean(String(row[`title_${lang}`] || '').trim() || String(row.title_en || '').trim() || String(row.title_zh || '').trim());
      if (!hasTitle) continue;
      const slug = safeSlug(row, lang);
      const langTag = lang === 'zh' ? 'cn' : 'en';
      const key = `${slug}-${langTag}`;
      if (written_slugs.has(key)) {
        console.warn(`Skip duplicate: ${key}`);
        continue;
      }
      written_slugs.add(key);
      const outPath = `${PAGES_DIR}/article-${slug}-${langTag}.html`;
      await mkdir(dirname(outPath), { recursive: true });
      await writeFile(outPath, pageHtml(row, lang));
      written += 1;
    }
  }

  console.log(`Generated ${written} per-article HTML pages in ${PAGES_DIR}/`);
  await updateSitemap(rows);
}

main().catch((err) => { console.error(err); process.exit(1); });
