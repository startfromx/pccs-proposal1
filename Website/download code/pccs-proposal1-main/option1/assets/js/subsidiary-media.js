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

  // Stored asset URLs (hero_image_url, document url) are written by the
  // snapshot as paths relative to /pages/ (where the Group + Contact pages
  // live). Detail pages are one level deeper at /shows/<country>/*.html, so
  // '../assets/...' resolves wrong. Resolve against the JSON file's URL —
  // same base used by group/contact — to get a correct absolute URL that
  // works from any page depth.
  function resolveAsset(url) {
    if (!url) return url;
    try {
      return new URL(url, source).href;
    } catch (e) {
      return url;
    }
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
    heroImg.setAttribute('src', resolveAsset(company.hero_image_url));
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
      return '<a class="sub-file-link" href="' + esc(resolveAsset(doc.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(pickDocLabel(doc)) + '</a>';
    }).filter(Boolean).join('');
    section.innerHTML = '<h2>' + esc(heading) + '</h2><div class="sub-files">' + links + '</div>';
    return section;
  }

  // ---------- Contact section ----------
  const CONTACT_LABELS = {
    en: { address:'Address', telephone:'Telephone', fax:'Fax', email:'Email', keyContacts:'Key contacts', contact:'Contact', phone:'Tel', mobile:'Mobile Phone' },
    zh: { address:'地址', telephone:'电话', fax:'传真', email:'电邮', keyContacts:'主要联系人', contact:'联系人', phone:'电话', mobile:'手机' }
  };

  function telHref(value) {
    const digits = String(value || '').replace(/[^+\d]/g, '');
    return digits ? 'tel:' + digits : '';
  }

  function hasContactsPayload(company) {
    const hasKC = Array.isArray(company.key_contacts) && company.key_contacts.length > 0;
    return !!(company.telephone || company.fax || company.general_email || hasKC);
  }

  function findContactSection() {
    if (!main) return null;
    const sections = main.querySelectorAll('section.sub-sec');
    for (const section of sections) {
      const h2 = section.querySelector('h2');
      if (h2 && /contact|联系|聯絡/i.test(h2.textContent || '')) return section;
    }
    return null;
  }

  function buildContactSection(company) {
    const L = CONTACT_LABELS[language] || CONTACT_LABELS.en;
    const parts = [];
    const address = language === 'zh' ? (company.address_zh || company.address_en) : (company.address_en || company.address_zh);

    // Primary card: address, telephone, fax, general email
    const primaryRows = [];
    if (address) primaryRows.push('<dt>' + esc(L.address) + '</dt><dd>' + esc(address) + '</dd>');
    if (company.telephone) {
      const href = telHref(company.telephone);
      const inner = href ? '<a href="' + esc(href) + '">' + esc(company.telephone) + '</a>' : esc(company.telephone);
      primaryRows.push('<dt>' + esc(L.telephone) + '</dt><dd>' + inner + '</dd>');
    }
    if (company.fax) primaryRows.push('<dt>' + esc(L.fax) + '</dt><dd>' + esc(company.fax) + '</dd>');
    if (company.general_email) {
      primaryRows.push('<dt>' + esc(L.email) + '</dt><dd><a href="mailto:' + esc(company.general_email) + '">' + esc(company.general_email) + '</a></dd>');
    }
    if (primaryRows.length) parts.push('<dl class="sub-contact-card">' + primaryRows.join('') + '</dl>');

    // Key contacts
    const kcs = Array.isArray(company.key_contacts) ? company.key_contacts : [];
    if (kcs.length) {
      const people = kcs.map((kc) => {
        const role = language === 'zh' ? (kc.department_zh || kc.department_en) : (kc.department_en || kc.department_zh);
        const name = language === 'zh' ? (kc.contact_name_zh || kc.contact_name_en) : (kc.contact_name_en || kc.contact_name_zh);
        const metaBits = [];
        if (name) metaBits.push(esc(L.contact) + '： ' + esc(name));
        if (kc.email) metaBits.push(esc(L.email) + '： <a href="mailto:' + esc(kc.email) + '">' + esc(kc.email) + '</a>');
        if (kc.phone) {
          const href = telHref(kc.phone);
          metaBits.push(esc(L.phone) + '：' + (href ? '<a href="' + esc(href) + '">' + esc(kc.phone) + '</a>' : esc(kc.phone)));
        }
        if (kc.mobile) {
          const href = telHref(kc.mobile);
          metaBits.push(esc(L.mobile) + '： ' + (href ? '<a href="' + esc(href) + '">' + esc(kc.mobile) + '</a>' : esc(kc.mobile)));
        }
        const roleHtml = role ? '<div class="sub-person-role">' + esc(role) + '</div>' : '';
        const metaHtml = metaBits.length ? '<div class="sub-person-meta">' + metaBits.join(' <br>') + '</div>' : '';
        return '<div class="sub-person">' + roleHtml + metaHtml + '</div>';
      }).join('');
      parts.push('<dl class="sub-contact-card"><dt>' + esc(L.keyContacts) + '</dt><dd class="sub-people">' + people + '</dd></dl>');
    }

    if (!parts.length) return null;
    return '<div class="sub-contact">' + parts.join('') + '</div>';
  }

  function applyContacts(company) {
    if (!main) return;
    if (!hasContactsPayload(company)) return; // fallback: leave hand-coded content
    const section = findContactSection();
    if (!section) return;
    const rendered = buildContactSection(company);
    if (!rendered) return;
    // Preserve the <h2> and the <section> wrapper; replace everything else.
    const h2 = section.querySelector('h2');
    section.setAttribute('data-subsidiary-contacts', '');
    section.replaceChildren();
    if (h2) section.appendChild(h2);
    const container = document.createElement('div');
    container.innerHTML = rendered;
    while (container.firstChild) section.appendChild(container.firstChild);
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
          a.href = resolveAsset(doc.url);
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
      applyContacts(company);
      applyDocuments(company);
    })
    .catch((err) => { console.error('subsidiary-media:', err); });
}());
