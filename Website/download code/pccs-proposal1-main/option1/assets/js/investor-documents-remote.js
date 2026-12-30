(function () {
  'use strict';
  const root = document.querySelector('[data-investor-library]');
  if (!root) return;
  const source = new URL('../../content/investor-documents.json', document.currentScript.src).href;
  const DEFAULT_ANNOUNCEMENTS_URL = 'https://my.bursamalaysia.com/market/market-updates/company-announcements';
  const language = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
  const labels = language === 'zh' ? { annual: '年度财务报告', quarterly: '季度财务报告', governance: '企业管治', agm: '股东大会（AGM/EGM）' } : { annual: 'Annual Financial Report', quarterly: 'Quarterly Financial Report', governance: 'Corporate Governance', agm: 'AGM/EGM' };
  const descriptions = language === 'zh' ? { annual: '年度报告、声明、管治报告及股东大会相关文件。', quarterly: '按报告期间整理的季度财务报告。', governance: '政策、章程及委员会职权范围。', agm: '股东大会会议记录、摘要及股东问询回复。' } : { annual: 'Annual reports, statements, governance reports and supporting AGM documents.', quarterly: 'Quarterly financial reports arranged by reporting period.', governance: 'Policies, charters and committee terms of reference.', agm: 'AGM minutes, summaries and responses to shareholder queries.' };
  const legacyPages = { annual: '10.html', quarterly: '14.html', agm: '27.html', governance: '48.html' };
  const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const yearOf = (title) => { const text = String(title || ''); const match = text.match(/[12][0-9]{3}/); if (match) return match[0]; if (/Notice of the 32nd AGM/i.test(text)) return '2026'; if (/Notice of the 31st AGM/i.test(text)) return '2025'; if (/Notice of the 30th AGM/i.test(text)) return '2024'; if (/Notice of the 29th AGM/i.test(text)) return '2023'; if (/^(Administrative Guide|Requisite Form for the Circular|Requisition Form)$/i.test(text)) return '2022'; return ''; };
  function formatYearHeading(label) { return /^\d{4}$/.test(String(label || '').trim()) ? 'FY' + String(label).trim() : label; }
  function render(rows) {
    const byCategory = { annual: [], quarterly: [], governance: [], agm: [] };
    rows.forEach((row) => { if (byCategory[row.category]) byCategory[row.category].push(row); });
    const categories = Object.keys(byCategory).map((id) => ({ id, label: labels[id] }));
    categories.push({ id: 'announcements', label: language === 'zh' ? '公司公告' : 'Company Announcements', href: DEFAULT_ANNOUNCEMENTS_URL, external: true });
    const nav = root.querySelector('[data-investor-categories]'); const select = root.querySelector('[data-investor-select]'); const panel = root.querySelector('[data-investor-documents]');
    nav.replaceChildren(); if (select) select.replaceChildren();
    const requested = new URLSearchParams(window.location.search).get('category');
    const legacyMatch = window.location.pathname.match(/\/lists\/(10|14|27|48)\.html$/);
    const legacyCategory = legacyMatch ? ({ '10': 'annual', '14': 'quarterly', '27': 'agm', '48': 'governance' })[legacyMatch[1]] : '';
    let active = Object.prototype.hasOwnProperty.call(byCategory, requested) ? requested : (legacyCategory || 'annual');
    function showLegacyUrl(type) {
      if (!window.history || !window.history.pushState) return;
      const siteRoot = window.location.pathname.replace(/\/(?:pages|lists)\/[^/]*$/, '');
      window.history.pushState({ investorCategory: type }, '', siteRoot + '/lists/' + legacyPages[type]);
    }
    function renderCategory(type, updateUrl) {
      const list = byCategory[type].slice().sort((a, b) => Number(b.year || yearOf(b.title_en || b.title_zh)) - Number(a.year || yearOf(a.title_en || a.title_zh)) || (a.sort_order || 0) - (b.sort_order || 0));
      const groups = {};
      list.forEach((row) => { const key = type === 'governance' ? (language === 'zh' ? '政策与企业管治文件' : 'Policies and governance documents') : String(row.year || yearOf(row.title_en || row.title_zh)); (groups[key] || (groups[key] = [])).push(row); });
      const keys = Object.keys(groups).sort((a, b) => { if (!a) return 1; if (!b) return -1; return b.localeCompare(a, undefined, { numeric: true }); });
      panel.innerHTML = '<div class="investor-doc-head"><div><div class="page-card-kicker">' + (language === 'zh' ? '文件库' : 'Document library') + '</div><h2>' + labels[type] + '</h2><p>' + descriptions[type] + '</p></div></div>' + keys.map((key) => '<section class="investor-doc-group investor-doc-group-open"><h3 class="investor-year-heading">' + (key ? escapeHtml(formatYearHeading(key)) : '') + '</h3><div class="investor-doc-list">' + groups[key].map((row) => '<a class="investor-doc-row" href="' + escapeHtml(row.file_url) + '" target="_blank" rel="noopener"><span class="investor-doc-title">' + escapeHtml(language === 'zh' ? (row.title_zh || row.title_en) : (row.title_en || row.title_zh)) + '</span><span class="investor-doc-meta">PDF <span aria-hidden="true">↗</span></span></a>').join('') + '</div></section>').join('');
      nav.querySelectorAll('[data-investor-category]').forEach((button) => button.classList.toggle('active', button.dataset.investorCategory === type)); if (select) select.value = type; active = type;
      if (updateUrl) showLegacyUrl(type);
    }
    categories.forEach((category) => { const button = document.createElement(category.href ? 'a' : 'button'); if (!category.href) { button.type = 'button'; button.dataset.investorCategory = category.id; button.addEventListener('click', () => renderCategory(category.id, true)); } else { button.href = category.href; button.target = '_blank'; button.rel = 'noopener'; button.dataset.dynamic = 'investors.bursa_announcements_url'; } button.className = 'investor-category'; button.textContent = category.label; nav.appendChild(button); if (select && !category.href) { const option = document.createElement('option'); option.value = category.id; option.textContent = category.label; select.appendChild(option); } });
    if (select) select.onchange = () => renderCategory(select.value, true);
    renderCategory(active);
    window.addEventListener('popstate', () => {
      const match = window.location.pathname.match(/\/lists\/(10|14|27|48)\.html$/);
      const type = match ? ({ '10': 'annual', '14': 'quarterly', '27': 'agm', '48': 'governance' })[match[1]] : 'annual';
      renderCategory(type);
    });
  }
  fetch(source)
    .then((response) => { if (!response.ok) throw new Error('Investor documents JSON request failed'); return response.json(); })
    .then((rows) => { if (Array.isArray(rows) && rows.length) render(rows); })
    .catch((err) => { console.error('investor-documents-remote:', err); });
}());
