(function () {
  'use strict';
  const heroImg = document.querySelector('.sub-hero-media img');
  const main = document.querySelector('.sub-main');
  if (!heroImg && !main) return;

  const source = new URL('../../content/global-footprint.json', document.currentScript.src).href;
  const language = (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Normalize both the current page path and a stored primary_link to the
  // shape `shows/<country>/<page>.html` so detail pages can be matched
  // regardless of host or relative prefix.
  function normalizePath(value) {
    if (!value) return '';
    let s = String(value).trim();
    // strip querystring/hash
    s = s.split('?')[0].split('#')[0];
    // drop leading ./ ../ ../../ chains
    s = s.replace(/^(\.\.?\/)+/, '');
    // match the trailing shows/<a>/<b>.html
    const m = s.match(/shows\/[^/]+\/[^/]+$/);
    return m ? m[0].toLowerCase() : s.toLowerCase();
  }

  function matchCompany(companies) {
    const current = normalizePath(location.pathname);
    if (!current) return null;
    for (const company of companies) {
      const en = normalizePath(company.primary_link_en);
      const zh = normalizePath(company.primary_link_zh);
      if ((en && en === current) || (zh && zh === current)) return company;
    }
    return null;
  }

  function applyHero(company) {
    if (!heroImg || !company.hero_image_url) return;
    heroImg.setAttribute('src', company.hero_image_url);
    if (company.company_name) heroImg.setAttribute('alt', company.company_name);
  }

  function pickDocLabel(doc) {
    const primary = language === 'zh' ? doc.label_zh : doc.label_en;
    const fallback = language === 'zh' ? doc.label_en : doc.label_zh;
    return primary || fallback || 'Document';
  }

  function findDocumentsSection() {
    if (!main) return null;
    const sections = main.querySelectorAll('section.sub-sec');
    for (const section of sections) {
      const h2 = section.querySelector('h2');
      if (h2 && /^\s*documents?\s*$/i.test(h2.textContent || '')) return section;
      if (section.querySelector('.sub-files')) return section;
    }
    return null;
  }

  function buildDocumentsSection(docs) {
    const section = document.createElement('section');
    section.className = 'sub-sec';
    section.setAttribute('data-subsidiary-documents', '');
    const heading = language === 'zh' ? '文件' : 'Documents';
    const links = docs.map((doc) => {
      if (!doc || !doc.url) return '';
      return '<a class="sub-file-link" href="' + esc(doc.url) + '" target="_blank" rel="noopener noreferrer">' + esc(pickDocLabel(doc)) + '</a>';
    }).filter(Boolean).join('');
    section.innerHTML = '<h2>' + esc(heading) + '</h2><div class="sub-files">' + links + '</div>';
    return section;
  }

  function applyDocuments(company) {
    if (!main) return;
    const docs = Array.isArray(company.documents) ? company.documents.filter((d) => d && d.url) : [];
    const existing = findDocumentsSection();

    if (!docs.length) {
      if (existing) existing.style.display = 'none';
      return;
    }

    if (existing) {
      const files = existing.querySelector('.sub-files');
      if (files) {
        files.replaceChildren();
        docs.forEach((doc) => {
          const a = document.createElement('a');
          a.className = 'sub-file-link';
          a.href = doc.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = pickDocLabel(doc);
          files.appendChild(a);
        });
      }
      existing.style.display = '';
      return;
    }

    // Inject new section after Contact section if present, else before the
    // back link, else at end of .sub-main.
    const section = buildDocumentsSection(docs);
    const sections = main.querySelectorAll('section.sub-sec');
    let contactSection = null;
    for (const s of sections) {
      const h2 = s.querySelector('h2');
      if (h2 && /contact|联系|聯絡/i.test(h2.textContent || '')) { contactSection = s; break; }
    }
    if (contactSection && contactSection.parentNode === main) {
      contactSection.insertAdjacentElement('afterend', section);
      return;
    }
    const back = main.querySelector('.sub-back');
    if (back) {
      main.insertBefore(section, back);
      return;
    }
    main.appendChild(section);
  }

  fetch(source)
    .then((response) => { if (!response.ok) throw new Error('global-footprint JSON request failed'); return response.json(); })
    .then((data) => {
      if (!data || !Array.isArray(data.companies)) return;
      const company = matchCompany(data.companies);
      if (!company) return;
      applyHero(company);
      applyDocuments(company);
    })
    .catch((err) => { console.error('subsidiary-media:', err); });
}());
