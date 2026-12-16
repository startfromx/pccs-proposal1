(function () {
  'use strict';
  const grid = document.querySelector('.footprint-grid');
  if (!grid) return;
  const source = new URL('../../content/global-footprint.json', document.currentScript.src).href;
  const language = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function pickLang(row, field) {
    const primary = row[`${field}_${language}`];
    const fallback = row[`${field}_${language === 'zh' ? 'en' : 'zh'}`];
    return primary || fallback || '';
  }
  function detailsListLabel(hasWebsite) {
    return hasWebsite
      ? 'Available contact details and direct website link'
      : 'Details available after opening';
  }

  function renderHeader(header) {
    if (!header) return;
    const kicker = document.querySelector('.footprint-kicker');
    const h2 = document.querySelector('.footprint-h2');
    const desc = document.querySelector('.footprint-desc');
    if (kicker) kicker.textContent = pickLang(header, 'kicker');
    if (h2) {
      const text = pickLang(header, 'headline');
      h2.replaceChildren();
      String(text).split(/\n+/).forEach((segment, index, arr) => {
        h2.appendChild(document.createTextNode(segment));
        if (index < arr.length - 1) h2.appendChild(document.createElement('br'));
      });
    }
    if (desc) desc.textContent = pickLang(header, 'description');
  }

  function buildDetailsCluster(company, hasWebsite) {
    const parts = [];
    if (company.show_detail_address) {
      parts.push('<span class="footprint-detail-icon" role="listitem" aria-label="Address available" title="Address available"><svg aria-hidden="true" focusable="false"><use href="#fp-icon-address"></use></svg></span>');
    }
    if (company.show_detail_phone) {
      parts.push('<span class="footprint-detail-icon" role="listitem" aria-label="Phone available" title="Phone available"><svg aria-hidden="true" focusable="false"><use href="#fp-icon-phone"></use></svg></span>');
    }
    if (company.show_detail_email) {
      parts.push('<span class="footprint-detail-icon" role="listitem" aria-label="Email available" title="Email available"><svg aria-hidden="true" focusable="false"><use href="#fp-icon-email"></use></svg></span>');
    }
    if (hasWebsite) {
      parts.push('<span class="footprint-website-item" role="listitem"><a class="footprint-detail-icon footprint-website-link" href="' + esc(company.website_url) + '" target="_blank" rel="noopener noreferrer" aria-label="Visit ' + esc(company.company_name) + ' website (opens in a new tab)" title="Open company website"><svg aria-hidden="true" focusable="false"><use href="#fp-icon-website"></use></svg></a></span>');
    }
    if (!parts.length) return '';
    return '<div class="footprint-company-details" role="list" aria-label="' + esc(detailsListLabel(hasWebsite)) + '">' + parts.join('') + '</div>';
  }

  function buildCompanyMarkup(company) {
    const name = company.company_name || '';
    const alt = company.logo_alt || name;
    const addressText = pickLang(company, 'address');
    const logoClass = 'footprint-logo' + (company.logo_variant === 'wide' ? ' footprint-logo--wide' : '') + (company.logo_variant === 'thirty-three' ? ' footprint-logo--thirty-three' : '');
    const mark = '<div class="footprint-company-mark"><img class="' + logoClass + '" src="' + esc(company.logo_image_url) + '" alt="' + esc(alt) + '"></div>';
    const copyAddress = addressText ? '<address class="footprint-company-address">' + esc(addressText) + '</address>' : '';
    const hasWebsite = !!company.website_url;
    const detailsCluster = buildDetailsCluster(company, hasWebsite);
    const copy = '<div class="footprint-company-copy"><div class="footprint-company-name">' + esc(name) + '</div>' + copyAddress + detailsCluster + '</div>';
    const primaryLink = (language === 'zh' ? company.primary_link_zh : company.primary_link_en) || '';
    const isExternal = /^https?:/i.test(primaryLink);
    const linkAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';

    if (primaryLink && !hasWebsite) {
      return '<a class="footprint-company" href="' + esc(primaryLink) + '"' + linkAttrs + '>' + mark + copy + '</a>';
    }
    if (primaryLink && hasWebsite) {
      return '<div class="footprint-company footprint-company--url">' +
        '<a class="footprint-company-primary" href="' + esc(primaryLink) + '"' + linkAttrs + ' aria-label="View ' + esc(name) + ' details"></a>' +
        mark + copy +
        '</div>';
    }
    if (!primaryLink && hasWebsite) {
      return '<div class="footprint-company footprint-company--url">' +
        '<a class="footprint-company-primary" href="' + esc(company.website_url) + '" target="_blank" rel="noopener noreferrer" aria-label="Visit ' + esc(name) + '."></a>' +
        mark + copy +
        '</div>';
    }
    return '<div class="footprint-company">' + mark + copy + '</div>';
  }

  function buildCardMarkup(country, companies, delaySec) {
    const modifier = country.modifier_class ? ' ' + esc(country.modifier_class) : '';
    const locationText = pickLang(country, 'location');
    const roleText = pickLang(country, 'role');

    // Group companies by unit label (in the active language). Empty label
    // means "no unit cluster — render inline under the role".
    const unitKey = (c) => (language === 'zh' ? c.unit_label_zh : c.unit_label_en) || '';
    const units = [];
    companies.forEach((company) => {
      const key = unitKey(company);
      let bucket = units.find((u) => u.label === key);
      if (!bucket) { bucket = { label: key, items: [] }; units.push(bucket); }
      bucket.items.push(company);
    });

    const allUnlabelled = units.every((u) => !u.label);
    let body;
    if (allUnlabelled) {
      const list = companies.map(buildCompanyMarkup).join('');
      body = (roleText ? '<div class="footprint-role">' + esc(roleText) + '</div>' : '') +
        '<div class="footprint-logos">' + list + '</div>';
    } else {
      body = units.map((u) => {
        const list = u.items.map(buildCompanyMarkup).join('');
        if (u.label) {
          return '<div class="footprint-unit"><div class="footprint-unit-label">' + esc(u.label) + '</div><div class="footprint-logos">' + list + '</div></div>';
        }
        return '<div class="footprint-logos">' + list + '</div>';
      }).join('');
    }

    // Intentionally no `rv-g` class on hydrated cards: the page's inline
    // IntersectionObserver captures `.rv-g` elements at DOMContentLoaded,
    // and dynamically-inserted nodes are never added to its observed set,
    // so they would stay at opacity 0. Drop the reveal class here and let
    // the cards show immediately.
    return '<div class="footprint-card' + modifier + '">' +
      '<div class="footprint-num">' + esc(country.card_number || '') + '</div>' +
      '<div class="footprint-location">' + esc(locationText) + '</div>' +
      body +
    '</div>';
  }

  function render(data) {
    if (!data || typeof data !== 'object') return;
    renderHeader(data.header);
    const countries = Array.isArray(data.countries) ? [...data.countries].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)) : [];
    const companies = Array.isArray(data.companies) ? [...data.companies].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)) : [];
    if (!countries.length) return;
    const chunks = countries.map((country, index) => {
      const delaySec = 0.05 + index * 0.05;
      const forCountry = companies.filter((c) => c.country_slug === country.slug);
      return buildCardMarkup(country, forCountry, delaySec);
    });
    grid.innerHTML = chunks.join('');
  }

  fetch(source)
    .then((response) => { if (!response.ok) throw new Error('Global footprint JSON request failed'); return response.json(); })
    .then(render)
    .catch((err) => { console.error('global-footprint:', err); });
}());
