(function () {
  'use strict';
  const client = window.supabase.createClient(window.PCCS_SUPABASE_URL, window.PCCS_SUPABASE_ANON_KEY);
  const state = {
    language: 'en',
    section: (() => {
      const s = new URLSearchParams(location.search).get('section');
      // Header tab has been merged into Countries; preserve old URLs.
      return s === 'companies' ? 'companies' : 'countries';
    })(),
    header: blankHeader(),
    countries: [],
    companies: [],
    activeCountrySlug: null
  };
  const $ = (selector) => document.querySelector(selector);
  const authScreen = $('#auth-screen');
  const adminApp = $('#admin-app');
  const loginForm = $('#login-form');
  const status = $('#status');
  const LOGO_ALT_HELP_TEXT = 'Logo alt text is a short description of the logo for screen readers and accessibility. Example: WHD company logo.';

  function closeLogoAltHelp() {
    document.querySelectorAll('.gf-id-help.is-open').forEach((help) => {
      help.classList.remove('is-open');
      help.setAttribute('aria-expanded', 'false');
      const tooltip = help.querySelector('[role="tooltip"]');
      if (tooltip) tooltip.hidden = true;
    });
  }

  function setLogoAltHelp(help, open) {
    if (!open) {
      help.classList.remove('is-open');
      help.setAttribute('aria-expanded', 'false');
    } else {
      closeLogoAltHelp();
      help.classList.add('is-open');
      help.setAttribute('aria-expanded', 'true');
    }
    const tooltip = help.querySelector('[role="tooltip"]');
    if (tooltip) tooltip.hidden = !open;
  }

  document.addEventListener('click', (event) => {
    const help = event.target.closest('.gf-id-help');
    if (help) {
      event.preventDefault();
      event.stopPropagation();
      setLogoAltHelp(help, !help.classList.contains('is-open'));
      return;
    }
    if (!event.target.closest('.gf-id-help')) closeLogoAltHelp();
  });
  document.addEventListener('focusin', (event) => {
    const help = event.target.closest('.gf-id-help');
    if (help) setLogoAltHelp(help, true);
  });
  document.addEventListener('mouseover', (event) => {
    const help = event.target.closest('.gf-id-help');
    if (help) setLogoAltHelp(help, true);
  });
  document.addEventListener('mouseout', (event) => {
    const help = event.target.closest('.gf-id-help');
    if (help && !help.matches(':focus') && !help.contains(event.relatedTarget)) setLogoAltHelp(help, false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeLogoAltHelp();
  });

  function blankHeader() {
    return { kicker_en: 'Global Footprint', kicker_zh: '全球布局', headline_en: '', headline_zh: '', description_en: '', description_zh: '', published: true };
  }
  function blankCountry() {
    return { slug: '', modifier_class: '', card_number: '', sort_order: 0, location_en: '', location_zh: '', role_en: '', role_zh: '', published: true, _new: true };
  }
  function blankCompany() {
    return { id: null, country_slug: '', sort_order: 0, unit_label_en: '', unit_label_zh: '', company_name: '', address_en: '', address_zh: '', logo_image_url: '', logo_alt: '', logo_variant: '', primary_link_en: '', primary_link_zh: '', website_url: '', show_detail_address: false, show_detail_phone: false, show_detail_email: false, published: true, hero_image_url: '', documents: [], telephone: '', fax: '', general_email: '', key_contacts: [] };
  }
  function blankDocument() {
    return { label_en: '', label_zh: '', url: '', uploaded_at: null };
  }
  function blankKeyContact() {
    return { department_en: '', department_zh: '', contact_name_en: '', contact_name_zh: '', email: '', phone: '', mobile: '' };
  }

  // Session-scoped set of company identifiers that the user has expanded.
  // Fresh page load -> empty -> every card starts collapsed.
  const EXPANDED_KEY = 'pccs-gf-expanded-companies';
  function loadExpandedSet() {
    try {
      const raw = sessionStorage.getItem(EXPANDED_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return new Set(Array.isArray(arr) ? arr.map(String) : []);
    } catch { return new Set(); }
  }
  function saveExpandedSet(set) {
    try { sessionStorage.setItem(EXPANDED_KEY, JSON.stringify([...set])); } catch { /* ignore */ }
  }
  const expanded = loadExpandedSet();
  function companyKey(company, fallbackIndex) {
    if (company.id) return 'id:' + company.id;
    if (company._localKey) return company._localKey;
    company._localKey = 'new:' + fallbackIndex + ':' + Math.random().toString(36).slice(2, 8);
    return company._localKey;
  }

  function showStatus(message, target = status) {
    target.textContent = message;
    clearTimeout(target._timer);
    target._timer = setTimeout(() => { target.textContent = ''; }, 4500);
  }

  function setSection(section) {
    state.section = section;
    // Countries tab now owns the Section header editor too — show both.
    $('#header-editor').hidden = section !== 'countries';
    $('#countries-editor').hidden = section !== 'countries';
    $('#companies-editor').hidden = section !== 'companies';
    const chipRow = $('#country-filter-list');
    if (chipRow) chipRow.hidden = section !== 'companies';
    document.querySelectorAll('.group-tab').forEach((tab) => tab.classList.toggle('is-active', tab.dataset.section === section));
    $('#breadcrumb-section').textContent = section === 'companies' ? 'Companies' : 'Countries';
    render();
  }

  function setLanguage(language) {
    state.language = language;
    document.querySelectorAll('[data-language]').forEach((tab) => tab.classList.toggle('is-active', tab.dataset.language === language));
    render();
  }

  async function load() {
    const [headerResult, countriesResult, companiesResult] = await Promise.all([
      client.from('pccs_global_footprint_header').select('*').limit(1),
      client.from('pccs_global_footprint_countries').select('*').order('sort_order'),
      client.from('pccs_global_footprint_companies').select('*').order('country_slug').order('sort_order')
    ]);
    if (headerResult.error || countriesResult.error || companiesResult.error) {
      showStatus('Global Footprint tables are not ready. Run supabase-pccs-global-footprint.sql first.');
      return;
    }
    state.header = (headerResult.data && headerResult.data[0]) ? { ...blankHeader(), ...headerResult.data[0] } : blankHeader();
    state.countries = (countriesResult.data || []).map((row) => ({ ...blankCountry(), ...row, _new: false }));
    state.companies = (companiesResult.data || []).map((row) => {
      const normalized = { ...blankCompany(), ...row };
      if (typeof normalized.documents === 'string') {
        try { normalized.documents = JSON.parse(normalized.documents); } catch { normalized.documents = []; }
      }
      if (!Array.isArray(normalized.documents)) normalized.documents = [];
      normalized.documents = normalized.documents.map((doc) => ({ ...blankDocument(), ...(doc || {}) }));
      if (typeof normalized.key_contacts === 'string') {
        try { normalized.key_contacts = JSON.parse(normalized.key_contacts); } catch { normalized.key_contacts = []; }
      }
      if (!Array.isArray(normalized.key_contacts)) normalized.key_contacts = [];
      normalized.key_contacts = normalized.key_contacts.map((kc) => ({ ...blankKeyContact(), ...(kc || {}) }));
      return normalized;
    });
    render();
    const total = state.countries.length + state.companies.length;
    showStatus(total ? `Loaded ${state.countries.length} countries and ${state.companies.length} companies from Supabase.` : 'Tables are empty. Add content and save to create the first rows.');
  }

  function render() {
    // Only reset the active filter if the country itself no longer exists
    // in either the Countries table or any company row (orphan slug case).
    // An existing country with zero companies is still a valid filter.
    if (state.activeCountrySlug
        && !state.countries.some((c) => c.slug === state.activeCountrySlug)
        && !state.companies.some((c) => c.country_slug === state.activeCountrySlug)) {
      state.activeCountrySlug = null;
    }
    renderHeader();
    renderCountries();
    renderCountryFilter();
    renderCompanies();
  }

  function countryDisplayName(country) {
    const lang = state.language;
    return country[`location_${lang}`] || country[`location_${lang === 'zh' ? 'en' : 'zh'}`] || country.slug || '';
  }

  function renderCountryFilter() {
    const list = document.querySelector('#country-filter-list');
    if (!list) return;
    list.replaceChildren();

    const countsBySlug = new Map();
    state.companies.forEach((company) => {
      if (!company.country_slug) return;
      countsBySlug.set(company.country_slug, (countsBySlug.get(company.country_slug) || 0) + 1);
    });

    // Show every country from the Countries table, even those with zero companies,
    // so owner can preselect a brand-new country when adding its first subsidiary.
    const chipCountries = state.countries
      .filter((c) => c.slug)
      .map((c) => ({ slug: c.slug, name: countryDisplayName(c), count: countsBySlug.get(c.slug) || 0 }));

    // Include any company country_slug values that do not match an existing country row.
    const knownSlugs = new Set(chipCountries.map((c) => c.slug));
    countsBySlug.forEach((count, slug) => {
      if (!knownSlugs.has(slug)) {
        chipCountries.push({ slug, name: slug, count });
      }
    });

    chipCountries.sort((a, b) => a.name.localeCompare(b.name, state.language === 'zh' ? 'zh' : 'en', { sensitivity: 'base' }));

    const totalCount = state.companies.length;
    const allLabel = state.language === 'zh' ? '所有国家' : 'All countries';
    const activeSlug = state.activeCountrySlug;

    const makeItem = (slug, label, count, isActive) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gf-country-sidebar-item' + (isActive ? ' is-active' : '');
      btn.dataset.countrySlug = slug == null ? '' : slug;
      btn.innerHTML =
        '<span class="gf-country-sidebar-name"></span>' +
        '<span class="gf-country-sidebar-count"></span>';
      btn.querySelector('.gf-country-sidebar-name').textContent = label;
      btn.querySelector('.gf-country-sidebar-count').textContent = String(count);
      btn.addEventListener('click', () => {
        state.activeCountrySlug = slug;
        render();
      });
      return btn;
    };

    list.appendChild(makeItem(null, allLabel, totalCount, activeSlug == null));
    chipCountries.forEach((c) => {
      list.appendChild(makeItem(c.slug, c.name || c.slug, c.count, activeSlug === c.slug));
    });
  }

  function renderHeader() {
    const lang = state.language;
    $('#header-kicker').value = state.header[`kicker_${lang}`] || '';
    $('#header-headline').value = state.header[`headline_${lang}`] || '';
    $('#header-description').value = state.header[`description_${lang}`] || '';
  }

  function toSlug(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function autoFillCountryTechnicalFields(country) {
    if (!country.slug) {
      country.slug = toSlug(country.location_en);
    }
    if (!country.card_number) {
      const highest = state.countries
        .map((c) => parseInt(c.card_number, 10))
        .filter((n) => Number.isFinite(n))
        .reduce((max, n) => Math.max(max, n), 0);
      country.card_number = String(highest + 1).padStart(2, '0');
    }
    if (!country.modifier_class) {
      country.modifier_class = country.slug ? 'footprint-card--' + country.slug : '';
    }
    if (!country.sort_order || Number(country.sort_order) === 0) {
      const highest = state.countries
        .map((c) => Number(c.sort_order) || 0)
        .reduce((max, n) => Math.max(max, n), 0);
      country.sort_order = highest + 1;
    }
  }

  function moveCountry(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= state.countries.length) return;
    const arr = state.countries;
    [arr[index], arr[target]] = [arr[target], arr[index]];
    // Keep the position / card_number sequence dense (01, 02, 03, ...).
    arr.forEach((c, i) => {
      c.sort_order = i + 1;
      c.card_number = String(i + 1).padStart(2, '0');
    });
    render();
  }

  function openCompanyInView(company) {
    const idx = state.companies.indexOf(company);
    const key = companyKey(company, idx < 0 ? 0 : idx);
    state.activeCountrySlug = company.country_slug || null;
    expanded.add(key);
    saveExpandedSet(expanded);
    setSection('companies');
    // setSection ran render() synchronously; scroll + flash after paint.
    requestAnimationFrame(() => {
      const target = Array.from(document.querySelectorAll('.gf-card'))
        .find((el) => el.dataset.companyKey === key);
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.add('is-flash');
      setTimeout(() => target.classList.remove('is-flash'), 1200);
    });
  }

  function renderCountries() {
    const list = $('#country-list');
    list.replaceChildren();
    const total = state.countries.length;
    state.countries.forEach((country, index) => {
      const row = document.createElement('div');
      row.className = 'milestone-row gf-country-row';
      row.style.gridTemplateColumns = 'minmax(0,1fr) auto';
      const advancedOpen = country._advancedOpen ? ' open' : '';
      const subsidiaries = country.slug
        ? state.companies
            .filter((c) => c.country_slug === country.slug)
            .slice()
            .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0))
        : [];
      const subsBlockHtml = subsidiaries.length
        ? '<div class="gf-country-subs">' +
            '<div class="gf-country-subs-label">Subsidiaries (' + subsidiaries.length + ')</div>' +
            '<div class="gf-country-subs-tags" data-country-subs></div>' +
          '</div>'
        : '';
      row.innerHTML =
        '<div class="gf-country-fields">' +
          '<div class="gf-country-name-display" data-country-name></div>' +
          '<div class="gf-country-grid">' +
            '<div class="gf-country-col">' +
              '<label>Location (English)<input data-field="location_en" placeholder="e.g. Thailand" required></label>' +
              '<label>Short description (English)<input data-field="role_en" placeholder="e.g. Design centre"></label>' +
            '</div>' +
            '<div class="gf-country-col">' +
              '<label>Location (中文)<input data-field="location_zh" placeholder="例如 泰国" required></label>' +
              '<label>简短描述 (中文)<input data-field="role_zh" placeholder="例如 设计中心"></label>' +
            '</div>' +
            '<details class="gf-country-advanced"' + advancedOpen + '><summary>Advanced</summary>' +
              '<div class="gf-country-advanced-grid">' +
                '<label>Slug<input data-field="slug"></label>' +
              '</div>' +
            '</details>' +
          '</div>' +
          subsBlockHtml +
        '</div>' +
        '<div class="gf-country-actions">' +
          '<button class="row-move row-move-up" type="button" aria-label="Move country up"' + (index === 0 ? ' disabled' : '') + '><span aria-hidden="true">▲</span></button>' +
          '<button class="row-move row-move-down" type="button" aria-label="Move country down"' + (index === total - 1 ? ' disabled' : '') + '><span aria-hidden="true">▼</span></button>' +
          '<button class="row-remove" type="button" aria-label="Remove country"><span aria-hidden="true">×</span></button>' +
        '</div>';

      const nameDisplay = row.querySelector('[data-country-name]');
      const updateNameDisplay = () => {
        const lang = state.language;
        const label = country[`location_${lang}`]
          || country[`location_${lang === 'zh' ? 'en' : 'zh'}`]
          || country.slug
          || 'New country';
        const prefix = Number.isFinite(Number(country.sort_order)) && Number(country.sort_order) > 0
          ? Number(country.sort_order) + '. '
          : '';
        nameDisplay.textContent = prefix + label;
      };
      updateNameDisplay();

      const slugInput = row.querySelector('[data-field=slug]');
      slugInput.value = country.slug || '';
      slugInput.disabled = !country._new;
      row.querySelector('[data-field=location_en]').value = country.location_en || '';
      row.querySelector('[data-field=location_zh]').value = country.location_zh || '';
      row.querySelector('[data-field=role_en]').value = country.role_en || '';
      row.querySelector('[data-field=role_zh]').value = country.role_zh || '';

      // Live-update slug from English Location while the slug is still blank
      // or still equal to the value we last auto-generated (i.e. user has not
      // manually edited the slug away from the derived form).
      row.querySelector('[data-field=location_en]').addEventListener('input', (event) => {
        country.location_en = event.target.value;
        if (country._new && !slugInput.disabled) {
          const autoSlug = toSlug(country.location_en);
          if (!country.slug || country.slug === country._lastAutoSlug) {
            country.slug = autoSlug;
            country._lastAutoSlug = autoSlug;
            slugInput.value = autoSlug;
          }
        }
        updateNameDisplay();
      });
      row.querySelector('[data-field=location_zh]').addEventListener('input', (event) => {
        country.location_zh = event.target.value;
        updateNameDisplay();
      });
      slugInput.addEventListener('input', (event) => {
        country.slug = event.target.value.trim();
        country._lastAutoSlug = undefined;
        updateNameDisplay();
      });
      row.querySelector('[data-field=role_en]').addEventListener('input', (event) => { country.role_en = event.target.value; });
      row.querySelector('[data-field=role_zh]').addEventListener('input', (event) => { country.role_zh = event.target.value; });

      // Remember whether the Advanced disclosure was open across re-renders.
      const advancedEl = row.querySelector('.gf-country-advanced');
      advancedEl.addEventListener('toggle', () => { country._advancedOpen = advancedEl.open; });

      row.querySelector('.row-move-up').addEventListener('click', () => moveCountry(index, -1));
      row.querySelector('.row-move-down').addEventListener('click', () => moveCountry(index, 1));

      const subsContainer = row.querySelector('[data-country-subs]');
      if (subsContainer) {
        subsidiaries.forEach((company) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'gf-country-subs-tag';
          btn.textContent = company.company_name || '(unnamed company)';
          btn.title = company.company_name || '';
          btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            openCompanyInView(company);
          });
          subsContainer.appendChild(btn);
        });
      }

      row.querySelector('.row-remove').addEventListener('click', () => {
        const attachedCount = country.slug
          ? state.companies.filter((c) => c.country_slug === country.slug).length
          : 0;
        const message = 'Delete this country? This will also remove the ' + attachedCount + ' ' + (attachedCount === 1 ? 'company' : 'companies') + ' attached to it.';
        if (!window.confirm(message)) return;
        if (country.slug) {
          state.companies = state.companies.filter((c) => c.country_slug !== country.slug);
        }
        state.countries.splice(index, 1);
        // Keep sort_order / card_number dense after a removal.
        state.countries.forEach((c, i) => {
          c.sort_order = i + 1;
          c.card_number = String(i + 1).padStart(2, '0');
        });
        render();
      });
      list.appendChild(row);
    });
  }

  const DETAIL_ICON_SVG = {
    address: '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>',
    phone: '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.28-1.28a2 2 0 0 1 2.11-.45c.9.33 1.84.56 2.8.69A2 2 0 0 1 22 16.92Z"></path></svg>',
    email: '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m3 7 9 6 9-6"></path></svg>',
    website: '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"></path></svg>',
    eye: '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle></svg>'
  };

  function detailIconRow(icon, field, labelText) {
    return '<label class="gf-detail-row">' +
      '<span class="gf-detail-icon" aria-hidden="true">' + icon + '</span>' +
      '<input type="checkbox" data-field="' + field + '">' +
      '<span class="gf-detail-label">' + escapeHtml(labelText) + '</span>' +
    '</label>';
  }

  function visibilityChipRow(icon, field, labelText) {
    return '<label class="gf-visibility-chip">' +
      '<input type="checkbox" data-field="' + field + '">' +
      '<span class="gf-visibility-icon" aria-hidden="true">' + icon + '</span>' +
      '<span class="gf-visibility-text">' + escapeHtml(labelText) + '</span>' +
    '</label>';
  }

  function renderCompanies() {
    const list = $('#company-list');
    list.replaceChildren();
    const countryOptions = state.countries.map((c) => `<option value="${escapeAttr(c.slug)}">${escapeHtml(c.slug || '(unset)')}</option>`).join('');
    const activeSlug = state.activeCountrySlug;
    const headerEl = document.querySelector('#company-active-country-header');
    if (headerEl) {
      if (activeSlug) {
        const country = state.countries.find((c) => c.slug === activeSlug);
        const name = country ? countryDisplayName(country) : activeSlug;
        headerEl.textContent = name;
        headerEl.hidden = false;
      } else {
        headerEl.textContent = '';
        headerEl.hidden = true;
      }
    }
    state.companies.forEach((company, index) => {
      if (activeSlug && company.country_slug !== activeSlug) return;
      const key = companyKey(company, index);
      const isExpanded = expanded.has(key);
      const row = document.createElement('div');
      row.className = 'leader-row leader-row-combined gf-card' + (isExpanded ? ' is-expanded' : ' is-collapsed') + (activeSlug ? ' is-country-hidden' : '');
      row.dataset.companyKey = key;

      const summaryLogo = company.logo_image_url
        ? '<img class="gf-card-logo" src="' + escapeAttr(company.logo_image_url) + '" alt="' + escapeAttr(company.logo_alt || company.company_name || '') + '">'
        : '<span class="gf-card-logo gf-card-logo--empty" aria-hidden="true">△</span>';
      const summaryName = escapeHtml(company.company_name || '(unnamed company)');
      const summaryCountry = escapeHtml(company.country_slug || '—');
      const countryBadgeHtml = activeSlug
        ? ''
        : '<span class="gf-card-country" title="Country">' + summaryCountry + '</span>';

      row.innerHTML =
        '<header class="gf-card-header" data-gf-toggle>' +
          countryBadgeHtml +
          summaryLogo +
          '<span class="gf-card-name">' + summaryName + '</span>' +
          visibilityChipRow(DETAIL_ICON_SVG.eye, 'published', 'Published') +
          '<button type="button" class="gf-card-toggle" aria-expanded="' + (isExpanded ? 'true' : 'false') + '" aria-label="' + (isExpanded ? 'Collapse company' : 'Expand company') + '"><span class="gf-card-chevron" aria-hidden="true">▾</span></button>' +
        '</header>' +
        '<div class="gf-card-body">' +
          '<div class="gf-section-identity">' +
            '<label class="gf-id-field gf-id-country">Country<select data-field="country_slug"><option value="">(select)</option>' + countryOptions + '</select></label>' +
            '<label class="gf-id-field gf-id-sort">Sort order<input data-field="sort_order" type="number"></label>' +
            '<label class="gf-id-field gf-id-name">Company name<input data-field="company_name"></label>' +
            '<label class="gf-id-field gf-id-url">Website URL<input data-field="website_url"></label>' +
            '<label class="gf-id-field gf-id-logo">' +
              '<span class="gf-id-label-row">Logo image<a class="gf-id-icon-link" data-media="logo-url" href="#" target="_blank" rel="noopener" title="Open logo image in new tab" aria-label="Open logo image in new tab" hidden><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"></path><path d="M20 4L10 14"></path><path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5"></path></svg></a></span>' +
              '<span class="gf-id-logo-controls">' +
                '<span class="gf-logo-thumb leader-image-preview" data-media="logo-preview"></span>' +
                '<input type="file" data-media="logo-file" accept="image/*">' +
              '</span>' +
            '</label>' +
            '<label class="gf-id-field gf-id-alt">' +
              '<span class="gf-id-label-row">Logo alt text<span class="gf-id-help" tabindex="0" role="button" aria-label="Show logo alt text help" aria-expanded="false" aria-describedby="logo-alt-help-text-' + index + '">?<span class="gf-id-tooltip" id="logo-alt-help-text-' + index + '" role="tooltip" hidden>' + LOGO_ALT_HELP_TEXT + '</span></span></span>' +
              '<input data-field="logo_alt">' +
            '</label>' +
            (company.logo_variant
              ? '<label class="gf-id-field gf-id-variant">Logo variant<select data-field="logo_variant"><option value="">(default)</option><option value="wide">wide</option><option value="thirty-three">thirty-three</option></select></label>'
              : '') +
          '</div>' +
          '<div class="gf-section-bilingual">' +
            '<section class="gf-bilingual-col">' +
              '<h4>English</h4>' +
              '<label>Unit label<input data-field="unit_label_en"></label>' +
              '<label>Address<textarea data-field="address_en" rows="3"></textarea></label>' +
              '<label><span class="gf-id-label-row">Primary link<span class="gf-id-help gf-primary-link-help" tabindex="0" role="button" aria-label="Show English Primary link help" aria-expanded="false" aria-describedby="primary-link-help-text-en-' + index + '">?<span class="gf-id-tooltip" id="primary-link-help-text-en-' + index + '" role="tooltip" hidden>This field stores the URL/path string for the English page. Example: pccsgroup.net/shows/52/18. If empty, the company card will not be clickable.</span></span></span><input data-field="primary_link_en"></label>' +
            '</section>' +
            '<section class="gf-bilingual-col">' +
              '<h4>中文</h4>' +
              '<label>Unit label<input data-field="unit_label_zh"></label>' +
              '<label>Address<textarea data-field="address_zh" rows="3"></textarea></label>' +
              '<label><span class="gf-id-label-row">Primary link<span class="gf-id-help gf-primary-link-help" tabindex="0" role="button" aria-label="显示中文主要链接帮助" aria-expanded="false" aria-describedby="primary-link-help-text-zh-' + index + '">?<span class="gf-id-tooltip" id="primary-link-help-text-zh-' + index + '" role="tooltip" hidden>此字段存储中文页面的网址或路径字符串。示例：pccsgroup.net/shows/53/18。如果留空，公司卡片将无法点击。</span></span></span><input data-field="primary_link_zh"></label>' +
            '</section>' +
          '</div>' +
          '<div class="gf-section-visibility">' +
            visibilityChipRow(DETAIL_ICON_SVG.address, 'show_detail_address', 'Show Address Icon') +
            visibilityChipRow(DETAIL_ICON_SVG.phone, 'show_detail_phone', 'Show Phone Icon') +
            visibilityChipRow(DETAIL_ICON_SVG.email, 'show_detail_email', 'Show Email Icon') +
          '</div>' +
          '<div class="gf-section-hero">' +
            '<div class="gf-hero-thumb leader-image-preview" data-media="hero-preview"></div>' +
            '<label class="gf-doc-upload gf-hero-upload"><span class="gf-id-label-row">Hero image<a class="gf-id-icon-link" data-media="hero-url" href="#" target="_blank" rel="noopener" title="Open hero image in new tab" aria-label="Open hero image in new tab" hidden><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"></path><path d="M20 4L10 14"></path><path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5"></path></svg></a></span><span class="gf-doc-upload-actions"><span class="gf-doc-upload-copy" data-media="hero-upload-copy"></span><span class="gf-doc-upload-status" data-media="hero-upload-status"></span></span><input type="file" data-media="hero-file" accept="image/*"></label>' +
          '</div>' +
          '<section class="gf-section-docs">' +
            '<div class="gf-section-head"><h3>Documents (PDF)</h3><button type="button" class="button button-add" data-media="add-doc">+ Add document</button></div>' +
            '<div class="subsidiary-docs-list" data-media="docs-list"></div>' +
          '</section>' +
          '<section class="gf-section-contacts">' +
            '<div class="gf-section-head"><h3>Contacts</h3></div>' +
            '<div class="gf-contact-fields">' +
              '<label>Telephone<input data-field="telephone" placeholder="+86 – 053 0209 5588"></label>' +
              '<label>Fax<input data-field="fax" placeholder="+86 – 053 0209 0688"></label>' +
              '<label>General email<input data-field="general_email" placeholder="info@example.com" type="email"></label>' +
            '</div>' +
            '<div class="gf-section-head gf-section-subhead"><strong>Key contacts</strong><button type="button" class="button button-add" data-contacts="add">+ Add department</button></div>' +
            '<div class="gf-contacts-list" data-contacts="list"></div>' +
          '</section>' +
          '<div class="gf-section-danger">' +
            '<button class="gf-remove-company" type="button" data-action="remove-company"><span aria-hidden="true">×</span> Remove company</button>' +
          '</div>' +
        '</div>';

      const bind = (selector, prop, transform) => {
        const input = row.querySelector(selector);
        if (!input) return input;
        const val = company[prop];
        if (input.type === 'checkbox') input.checked = !!val;
        else input.value = val == null ? '' : val;
        input.addEventListener('input', (event) => {
          const next = input.type === 'checkbox' ? event.target.checked : (transform ? transform(event.target.value) : event.target.value);
          company[prop] = next;
        });
        input.addEventListener('change', (event) => {
          const next = input.type === 'checkbox' ? event.target.checked : (transform ? transform(event.target.value) : event.target.value);
          company[prop] = next;
        });
        return input;
      };

      bind('[data-field=country_slug]', 'country_slug');
      bind('[data-field=sort_order]', 'sort_order', (v) => Number(v) || 0);
      bind('[data-field=company_name]', 'company_name');

      // Keep the collapsed-card header in sync as the user types.
      const headerCountry = row.querySelector('.gf-card-country');
      const headerName = row.querySelector('.gf-card-name');
      row.querySelector('[data-field=country_slug]').addEventListener('change', () => {
        if (headerCountry) headerCountry.textContent = company.country_slug || '—';
        // If filtered to a country, changing the country_slug may move the row
        // out of the current view; re-render keeps the list and sidebar counts in sync.
        if (state.activeCountrySlug) render();
        else renderCountryFilter();
      });
      row.querySelector('[data-field=company_name]').addEventListener('input', () => { headerName.textContent = company.company_name || '(unnamed company)'; });
      bind('[data-field=logo_variant]', 'logo_variant');
      bind('[data-field=logo_alt]', 'logo_alt');
      bind('[data-field=website_url]', 'website_url');
      // Bilingual fields render both EN and 中文 side-by-side in Section C,
      // so bind each explicitly rather than keying off the top-level toggle.
      bind('[data-field=unit_label_en]', 'unit_label_en');
      bind('[data-field=unit_label_zh]', 'unit_label_zh');
      bind('[data-field=address_en]', 'address_en');
      bind('[data-field=address_zh]', 'address_zh');
      bind('[data-field=primary_link_en]', 'primary_link_en');
      bind('[data-field=primary_link_zh]', 'primary_link_zh');
      bind('[data-field=show_detail_address]', 'show_detail_address');
      bind('[data-field=show_detail_phone]', 'show_detail_phone');
      bind('[data-field=show_detail_email]', 'show_detail_email');
      bind('[data-field=published]', 'published');
      // logo_image_url / hero_image_url no longer have an editable textarea;
      // the URL is populated on upload and shown as a muted anchor below.
      bind('[data-field=telephone]', 'telephone');
      bind('[data-field=fax]', 'fax');
      bind('[data-field=general_email]', 'general_email');

      // Key contacts repeater
      const contactsList = row.querySelector('[data-contacts="list"]');
      function renderContacts() {
        contactsList.replaceChildren();
        company.key_contacts.forEach((contact, contactIndex) => {
          const cr = document.createElement('div');
          cr.className = 'gf-contact-row';
          cr.innerHTML =
            '<label>Department (EN)<input data-contact="department_en"></label>' +
            '<label>Department (中文)<input data-contact="department_zh"></label>' +
            '<label>Contact name (EN)<input data-contact="contact_name_en"></label>' +
            '<label>Contact name (中文)<input data-contact="contact_name_zh"></label>' +
            '<label>Email<input data-contact="email" type="email"></label>' +
            '<label>Phone<input data-contact="phone"></label>' +
            '<label>Mobile<input data-contact="mobile"></label>' +
            '<button type="button" class="row-remove" aria-label="Remove contact"><span aria-hidden="true">×</span></button>';
          ['department_en','department_zh','contact_name_en','contact_name_zh','email','phone','mobile'].forEach((prop) => {
            const el = cr.querySelector('[data-contact=' + prop + ']');
            el.value = contact[prop] || '';
            el.addEventListener('input', (ev) => { contact[prop] = ev.target.value; });
          });
          cr.querySelector('.row-remove').addEventListener('click', () => {
            if (!window.confirm('Remove this contact row?')) return;
            company.key_contacts.splice(contactIndex, 1);
            renderContacts();
          });
          contactsList.appendChild(cr);
        });
        if (!company.key_contacts.length) {
          const empty = document.createElement('div');
          empty.style.cssText = 'font-size:12px;color:#71717a;padding:6px 0;';
          empty.textContent = 'No key contacts yet. Click “+ Add department” to add one.';
          contactsList.appendChild(empty);
        }
      }
      renderContacts();
      row.querySelector('[data-contacts="add"]').addEventListener('click', () => {
        company.key_contacts.push(blankKeyContact());
        renderContacts();
      });

      const heroPreview = row.querySelector('[data-media="hero-preview"]');
      const heroUrlLink = row.querySelector('[data-media="hero-url"]');
      const heroUploadCopy = row.querySelector('[data-media="hero-upload-copy"]');
      const heroUploadStatus = row.querySelector('[data-media="hero-upload-status"]');
      const hasHeroImage = !!company.hero_image_url;
      heroUploadCopy.textContent = hasHeroImage ? 'Replace image' : 'Upload image';
      heroUploadStatus.textContent = hasHeroImage ? '✓ Image uploaded' : 'No image uploaded';
      heroUploadStatus.classList.toggle('is-uploaded', hasHeroImage);
      if (company.hero_image_url) {
        const image = document.createElement('img');
        image.src = company.hero_image_url;
        image.alt = company.company_name || 'Hero preview';
        heroPreview.appendChild(image);
        if (heroUrlLink) {
          heroUrlLink.href = company.hero_image_url;
          heroUrlLink.title = company.hero_image_url;
          heroUrlLink.hidden = false;
        }
      } else {
        heroPreview.textContent = 'No hero image';
        if (heroUrlLink) heroUrlLink.hidden = true;
      }
      row.querySelector('input[data-media="hero-file"]').addEventListener('change', async (event) => {
        if (!event.target.files[0]) return;
        try {
          const url = await uploadWebp(event.target.files[0], (company.company_name || company.country_slug || 'subsidiary') + '-hero');
          company.hero_image_url = url;
          showStatus('Hero image uploaded. Save to store the new URL.');
          render();
        } catch (error) {
          showStatus('Hero image upload failed: ' + error.message);
        }
      });

      const docsList = row.querySelector('[data-media="docs-list"]');
      function renderDocs() {
        docsList.replaceChildren();
        company.documents.forEach((doc, docIndex) => {
          const docRow = document.createElement('div');
          docRow.className = 'subsidiary-doc-row';
          docRow.innerHTML =
            '<label class="gf-doc-upload"><span class="gf-id-label-row">File (PDF)<a class="gf-id-icon-link gf-doc-url-link" data-doc-url href="#" target="_blank" rel="noopener" title="Open PDF in new tab" aria-label="Open PDF in new tab" hidden><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"></path><path d="M20 4L10 14"></path><path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5"></path></svg></a></span><span class="gf-doc-upload-actions"><span class="gf-doc-upload-copy" data-doc-upload-copy></span><span class="gf-doc-upload-status" data-doc-upload-status></span></span><input type="file" accept="application/pdf,.pdf" data-doc-file></label>' +
            '<label>Label (EN)<input data-doc-field="label_en"></label>' +
            '<label>Label (中文)<input data-doc-field="label_zh"></label>' +
            '<button type="button" class="row-remove" aria-label="Remove document">×</button>';
          docRow.querySelector('[data-doc-field=label_en]').value = doc.label_en || '';
          docRow.querySelector('[data-doc-field=label_zh]').value = doc.label_zh || '';
          const docUrlLink = docRow.querySelector('[data-doc-url]');
          const hasPdf = !!doc.url;
          docRow.querySelector('[data-doc-upload-copy]').textContent = hasPdf ? 'Replace PDF' : 'Upload PDF';
          const docStatus = docRow.querySelector('[data-doc-upload-status]');
          docStatus.textContent = hasPdf ? '✓ PDF uploaded' : 'No PDF uploaded';
          docStatus.classList.toggle('is-uploaded', hasPdf);
          if (doc.url) {
            docUrlLink.href = doc.url;
            docUrlLink.hidden = false;
          }
          const bindDoc = (sel, prop) => {
            const el = docRow.querySelector(sel);
            el.addEventListener('input', (ev) => { doc[prop] = ev.target.value; });
          };
          bindDoc('[data-doc-field=label_en]', 'label_en');
          bindDoc('[data-doc-field=label_zh]', 'label_zh');
          docRow.querySelector('[data-doc-file]').addEventListener('change', async (event) => {
            const file = event.target.files && event.target.files[0];
            if (!file) return;
            try {
              const url = await uploadDocument(file, company.company_name || company.country_slug || 'subsidiary');
              doc.url = url;
              doc.uploaded_at = new Date().toISOString();
              showStatus('Document uploaded. Save to store the new URL.');
              renderDocs();
            } catch (error) {
              showStatus('Document upload failed: ' + error.message);
            }
          });
          docRow.querySelector('.row-remove').addEventListener('click', () => {
            company.documents.splice(docIndex, 1);
            renderDocs();
          });
          docsList.appendChild(docRow);
        });
        if (!company.documents.length) {
          const empty = document.createElement('div');
          empty.style.cssText = 'font-size:12px;color:#71717a;padding:8px 0;';
          empty.textContent = 'No documents yet. Click “+ Add document” to add a PDF.';
          docsList.appendChild(empty);
        }
      }
      renderDocs();
      row.querySelector('[data-media="add-doc"]').addEventListener('click', () => {
        company.documents.push(blankDocument());
        renderDocs();
      });

      const imagePreview = row.querySelector('[data-media="logo-preview"]');
      const logoUrlLink = row.querySelector('[data-media="logo-url"]');
      if (company.logo_image_url) {
        const image = document.createElement('img');
        image.src = company.logo_image_url;
        image.alt = company.logo_alt || company.company_name || 'Logo preview';
        imagePreview.appendChild(image);
        if (logoUrlLink) {
          logoUrlLink.href = company.logo_image_url;
          logoUrlLink.title = company.logo_image_url;
          logoUrlLink.hidden = false;
        }
      } else {
        imagePreview.textContent = '—';
        if (logoUrlLink) logoUrlLink.hidden = true;
      }

      row.querySelector('input[data-media="logo-file"]').addEventListener('change', async (event) => {
        if (!event.target.files[0]) return;
        try {
          const url = await uploadWebp(event.target.files[0], company.company_name || company.country_slug || 'logo');
          company.logo_image_url = url;
          showStatus('Logo uploaded. Save to store the new URL.');
          render();
        } catch (error) {
          showStatus('Logo upload failed: ' + error.message);
        }
      });
      row.querySelector('[data-action="remove-company"]').addEventListener('click', () => {
        const name = company.company_name || company.country_slug || 'this company';
        if (!window.confirm('Remove ' + name + ' permanently?')) return;
        expanded.delete(key);
        saveExpandedSet(expanded);
        state.companies.splice(index, 1);
        render();
      });

      // Collapsed-by-default toggle. Click anywhere on the header area (except
      // on interactive elements the browser already handles) to toggle.
      const header = row.querySelector('.gf-card-header');
      const toggleButton = row.querySelector('.gf-card-toggle');
      function setExpanded(next) {
        row.classList.toggle('is-expanded', next);
        row.classList.toggle('is-collapsed', !next);
        toggleButton.setAttribute('aria-expanded', next ? 'true' : 'false');
        toggleButton.setAttribute('aria-label', next ? 'Collapse company' : 'Expand company');
        if (next) expanded.add(key); else expanded.delete(key);
        saveExpandedSet(expanded);
      }
      header.addEventListener('click', (ev) => {
        // Avoid toggling on accidental clicks inside future header controls.
        const interactive = ev.target.closest('a, input, select, textarea, label, button');
        if (interactive) return;
        setExpanded(!row.classList.contains('is-expanded'));
      });

      list.appendChild(row);
    });
  }

  function updateHeaderFromForm() {
    const lang = state.language;
    state.header[`kicker_${lang}`] = $('#header-kicker').value;
    state.header[`headline_${lang}`] = $('#header-headline').value;
    state.header[`description_${lang}`] = $('#header-description').value;
  }

  async function save() {
    updateHeaderFromForm();
    const headerPayload = {
      kicker_en: state.header.kicker_en,
      kicker_zh: state.header.kicker_zh,
      headline_en: state.header.headline_en,
      headline_zh: state.header.headline_zh,
      description_en: state.header.description_en,
      description_zh: state.header.description_zh,
      published: state.header.published !== false
    };
    if (state.header.id) headerPayload.id = state.header.id;
    const { data: headerSaved, error: headerErr } = await client.from('pccs_global_footprint_header').upsert(headerPayload).select().single();
    if (headerErr) throw headerErr;
    if (headerSaved) state.header = { ...state.header, ...headerSaved };

    for (const country of state.countries) {
      autoFillCountryTechnicalFields(country);
      if (!country.slug) {
        throw new Error('Each country needs an English Location so a slug can be generated.');
      }
      const payload = {
        slug: country.slug,
        modifier_class: country.modifier_class || '',
        card_number: country.card_number || '',
        sort_order: country.sort_order || 0,
        location_en: country.location_en || '',
        location_zh: country.location_zh || '',
        role_en: country.role_en || '',
        role_zh: country.role_zh || '',
        published: country.published !== false
      };
      const { error } = await client.from('pccs_global_footprint_countries').upsert(payload, { onConflict: 'slug' });
      if (error) throw error;
      country._new = false;
    }

    // Remove any country rows the owner deleted in this session. Mirrors the
    // companies cleanup below: run a single DELETE after the upserts so the
    // kept rows are safe before anything is wiped.
    const keptSlugs = state.countries.map((c) => c.slug).filter(Boolean);
    const countryDeleteBuilder = keptSlugs.length
      ? client.from('pccs_global_footprint_countries').delete().not('slug', 'in', '(' + keptSlugs.join(',') + ')')
      : client.from('pccs_global_footprint_countries').delete().neq('slug', '__pccs_never_matches__');
    const { error: countryDeleteErr } = await countryDeleteBuilder;
    if (countryDeleteErr) throw countryDeleteErr;

    const { error: deleteErr } = await client.from('pccs_global_footprint_companies').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (deleteErr) throw deleteErr;

    if (state.companies.length) {
      const rows = state.companies.map((company) => ({
        country_slug: company.country_slug,
        sort_order: company.sort_order || 0,
        unit_label_en: company.unit_label_en || '',
        unit_label_zh: company.unit_label_zh || '',
        company_name: company.company_name || '',
        address_en: company.address_en || '',
        address_zh: company.address_zh || '',
        logo_image_url: company.logo_image_url || '',
        logo_alt: company.logo_alt || '',
        logo_variant: company.logo_variant || '',
        primary_link_en: company.primary_link_en || '',
        primary_link_zh: company.primary_link_zh || '',
        website_url: company.website_url || '',
        show_detail_address: !!company.show_detail_address,
        show_detail_phone: !!company.show_detail_phone,
        show_detail_email: !!company.show_detail_email,
        published: company.published !== false,
        hero_image_url: company.hero_image_url || '',
        documents: Array.isArray(company.documents)
          ? company.documents
              .filter((doc) => doc && (doc.url || doc.label_en || doc.label_zh))
              .map((doc) => ({
                label_en: doc.label_en || '',
                label_zh: doc.label_zh || '',
                url: doc.url || '',
                uploaded_at: doc.uploaded_at || null
              }))
          : [],
        telephone: company.telephone || null,
        fax: company.fax || null,
        general_email: company.general_email || null,
        key_contacts: Array.isArray(company.key_contacts)
          ? company.key_contacts
              .filter((kc) => kc && (kc.department_en || kc.department_zh || kc.contact_name_en || kc.contact_name_zh || kc.email || kc.phone || kc.mobile))
              .map((kc) => ({
                department_en: kc.department_en || '',
                department_zh: kc.department_zh || '',
                contact_name_en: kc.contact_name_en || '',
                contact_name_zh: kc.contact_name_zh || '',
                email: kc.email || '',
                phone: kc.phone || '',
                mobile: kc.mobile || ''
              }))
          : []
      }));
      const { error: insertErr } = await client.from('pccs_global_footprint_companies').insert(rows);
      if (insertErr) throw insertErr;
    }
    // Re-render so the Advanced disclosure reflects auto-filled slug / card
    // number / modifier class / sort order after save.
    render();
    showStatus('Global Footprint content saved to Supabase.');
  }

  async function uploadDocument(file, nameHint) {
    const safeFolder = String(nameHint || 'subsidiary').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'subsidiary';
    const originalName = String(file.name || 'document');
    const extMatch = originalName.match(/\.([a-z0-9]+)$/i);
    const ext = (extMatch ? extMatch[1] : 'pdf').toLowerCase();
    const baseName = originalName.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'file';
    const path = `global-footprint/${safeFolder}/documents/${Date.now()}-${baseName}.${ext}`;
    const contentType = file.type || (ext === 'pdf' ? 'application/pdf' : 'application/octet-stream');
    const { error } = await client.storage.from('pccs-media').upload(path, file, { contentType, upsert: true });
    if (error) throw error;
    return client.storage.from('pccs-media').getPublicUrl(path).data.publicUrl;
  }

  async function uploadWebp(file, nameHint) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
    const safe = String(nameHint || 'logo').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'logo';
    const path = `global-footprint/${safe}/${Date.now()}.webp`;
    const { error } = await client.storage.from('pccs-media').upload(path, blob, { contentType: 'image/webp', upsert: true });
    if (error) throw error;
    return client.storage.from('pccs-media').getPublicUrl(path).data.publicUrl;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function escapeAttr(value) { return escapeHtml(value); }

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('#login-form button[type="submit"]');
    button.disabled = true;
    button.textContent = 'Signing in…';
    showStatus('Signing in…', $('#login-status'));
    try {
      const result = await Promise.race([
        client.auth.signInWithPassword({ email: $('#login-email').value, password: $('#login-password').value }),
        new Promise((_, reject) => window.setTimeout(() => reject(new Error('Supabase did not respond. Check your internet connection and project URL.')), 12000))
      ]);
      if (result.error) { showStatus(result.error.message, $('#login-status')); return; }
      showAdmin(result.data.user);
    } catch (error) {
      showStatus(error.message || 'Unable to sign in. Check the Supabase connection.', $('#login-status'));
    } finally {
      button.disabled = false;
      button.textContent = 'Sign in';
    }
  });

  function showAdmin(user) {
    authScreen.hidden = true;
    adminApp.hidden = false;
    authScreen.style.display = 'none';
    adminApp.style.display = 'flex';
    $('#user-email').textContent = user.email || 'Admin';
    setSection(state.section);
    load();
  }
  function showLogin() {
    authScreen.hidden = false;
    adminApp.hidden = true;
    authScreen.style.display = 'grid';
    adminApp.style.display = 'none';
  }
  $('#logout-button').addEventListener('click', async () => { await client.auth.signOut(); showLogin(); });
  document.querySelectorAll('[data-language]').forEach((tab) => tab.addEventListener('click', () => setLanguage(tab.dataset.language)));
  document.querySelectorAll('.group-tab').forEach((tab) => tab.addEventListener('click', () => setSection(tab.dataset.section)));
  $('#add-country').addEventListener('click', () => {
    const country = blankCountry();
    const highestSort = state.countries.reduce((max, c) => Math.max(max, Number(c.sort_order) || 0), 0);
    const highestCard = state.countries.reduce((max, c) => {
      const n = parseInt(c.card_number, 10);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 0);
    country.sort_order = highestSort + 1;
    country.card_number = String(highestCard + 1).padStart(2, '0');
    country._advancedOpen = false;
    state.countries.push(country);
    render();
  });
  $('#add-company').addEventListener('click', () => {
    const company = blankCompany();
    if (state.activeCountrySlug) company.country_slug = state.activeCountrySlug;
    state.companies.push(company);
    render();
  });
  $('#save-button').addEventListener('click', () => {
    updateHeaderFromForm();
    save().catch((error) => showStatus('Save failed: ' + error.message));
  });
  $('#reset-button').addEventListener('click', () => load().catch((error) => showStatus('Reset failed: ' + error.message)));
  window.PCCS_ADMIN_SAVE = save;

  let sessionShown = false;
  function restoreSession(session) {
    if (session && !sessionShown) { sessionShown = true; showAdmin(session.user); }
  }
  client.auth.onAuthStateChange((_event, session) => restoreSession(session));
  client.auth.getSession().then(({ data }) => {
    if (data.session) restoreSession(data.session);
    else showLogin();
  }).catch((error) => showStatus(error.message || 'Unable to check the Supabase session.', $('#login-status')));
})();
