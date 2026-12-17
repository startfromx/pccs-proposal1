(function () {
  'use strict';
  const client = window.supabase.createClient(window.PCCS_SUPABASE_URL, window.PCCS_SUPABASE_ANON_KEY);
  const state = {
    language: 'en',
    section: new URLSearchParams(location.search).get('section') || 'header',
    header: blankHeader(),
    countries: [],
    companies: []
  };
  const $ = (selector) => document.querySelector(selector);
  const authScreen = $('#auth-screen');
  const adminApp = $('#admin-app');
  const loginForm = $('#login-form');
  const status = $('#status');

  function blankHeader() {
    return { kicker_en: 'Global Footprint', kicker_zh: '全球布局', headline_en: '', headline_zh: '', description_en: '', description_zh: '', published: true };
  }
  function blankCountry() {
    return { slug: '', modifier_class: '', card_number: '', sort_order: 0, location_en: '', location_zh: '', role_en: '', role_zh: '', published: true, _new: true };
  }
  function blankCompany() {
    return { id: null, country_slug: '', sort_order: 0, unit_label_en: '', unit_label_zh: '', company_name: '', address_en: '', address_zh: '', logo_image_url: '', logo_alt: '', logo_variant: '', primary_link_en: '', primary_link_zh: '', website_url: '', show_detail_address: false, show_detail_phone: false, show_detail_email: false, published: true, hero_image_url: '', documents: [] };
  }
  function blankDocument() {
    return { label_en: '', label_zh: '', url: '', uploaded_at: null };
  }

  function showStatus(message, target = status) {
    target.textContent = message;
    clearTimeout(target._timer);
    target._timer = setTimeout(() => { target.textContent = ''; }, 4500);
  }

  function setSection(section) {
    state.section = section;
    $('#header-editor').hidden = section !== 'header';
    $('#countries-editor').hidden = section !== 'countries';
    $('#companies-editor').hidden = section !== 'companies';
    document.querySelectorAll('.group-tab').forEach((tab) => tab.classList.toggle('is-active', tab.dataset.section === section));
    $('#breadcrumb-section').textContent = section === 'header' ? 'Header' : section === 'countries' ? 'Countries' : 'Companies';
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
      return normalized;
    });
    render();
    const total = state.countries.length + state.companies.length;
    showStatus(total ? `Loaded ${state.countries.length} countries and ${state.companies.length} companies from Supabase.` : 'Tables are empty. Add content and save to create the first rows.');
  }

  function render() {
    renderHeader();
    renderCountries();
    renderCompanies();
  }

  function renderHeader() {
    const lang = state.language;
    $('#header-kicker').value = state.header[`kicker_${lang}`] || '';
    $('#header-headline').value = state.header[`headline_${lang}`] || '';
    $('#header-description').value = state.header[`description_${lang}`] || '';
  }

  function renderCountries() {
    const list = $('#country-list');
    list.replaceChildren();
    const lang = state.language;
    state.countries.forEach((country, index) => {
      const row = document.createElement('div');
      row.className = 'milestone-row';
      row.style.gridTemplateColumns = 'minmax(0,1fr) auto';
      row.innerHTML =
        '<div style="display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr));">' +
          '<label>Slug<input data-field="slug"></label>' +
          '<label>Card number<input data-field="card_number"></label>' +
          '<label>Modifier class<input data-field="modifier_class"></label>' +
          '<label>Sort order<input data-field="sort_order" type="number"></label>' +
          '<label>Location (' + (lang === 'zh' ? '中文' : 'English') + ')<input data-field="location_lang"></label>' +
          '<label>Role (' + (lang === 'zh' ? '中文' : 'English') + ')<input data-field="role_lang"></label>' +
        '</div>' +
        '<button class="row-remove" type="button" aria-label="Remove country"><span aria-hidden="true">×</span></button>';
      const slugInput = row.querySelector('[data-field=slug]');
      slugInput.value = country.slug || '';
      slugInput.disabled = !country._new;
      row.querySelector('[data-field=card_number]').value = country.card_number || '';
      row.querySelector('[data-field=modifier_class]').value = country.modifier_class || '';
      row.querySelector('[data-field=sort_order]').value = country.sort_order ?? 0;
      row.querySelector('[data-field=location_lang]').value = country[`location_${lang}`] || '';
      row.querySelector('[data-field=role_lang]').value = country[`role_${lang}`] || '';
      slugInput.addEventListener('input', (event) => { country.slug = event.target.value.trim(); });
      row.querySelector('[data-field=card_number]').addEventListener('input', (event) => { country.card_number = event.target.value; });
      row.querySelector('[data-field=modifier_class]').addEventListener('input', (event) => { country.modifier_class = event.target.value.trim(); });
      row.querySelector('[data-field=sort_order]').addEventListener('input', (event) => { country.sort_order = Number(event.target.value) || 0; });
      row.querySelector('[data-field=location_lang]').addEventListener('input', (event) => { country[`location_${lang}`] = event.target.value; });
      row.querySelector('[data-field=role_lang]').addEventListener('input', (event) => { country[`role_${lang}`] = event.target.value; });
      row.querySelector('.row-remove').addEventListener('click', () => { state.countries.splice(index, 1); render(); });
      list.appendChild(row);
    });
  }

  function renderCompanies() {
    const list = $('#company-list');
    list.replaceChildren();
    const lang = state.language;
    const countryOptions = state.countries.map((c) => `<option value="${escapeAttr(c.slug)}">${escapeHtml(c.slug || '(unset)')}</option>`).join('');
    state.companies.forEach((company, index) => {
      const row = document.createElement('div');
      row.className = 'leader-row leader-row-combined';
      row.innerHTML =
        '<div class="leader-profile-fields">' +
          '<div class="leader-shared-fields">' +
            '<label>Country<select data-field="country_slug"><option value="">(select)</option>' + countryOptions + '</select></label>' +
            '<label>Sort order<input data-field="sort_order" type="number"></label>' +
            '<label>Company name<input data-field="company_name"></label>' +
            '<label>Logo variant<select data-field="logo_variant"><option value="">(default)</option><option value="wide">wide</option><option value="thirty-three">thirty-three</option></select></label>' +
            '<label>Logo alt text<input data-field="logo_alt"></label>' +
            '<label>Website URL<input data-field="website_url"></label>' +
          '</div>' +
          '<div class="leader-bilingual-fields">' +
            '<section class="leader-language-panel">' +
              '<h3>' + (lang === 'zh' ? '中文' : 'English') + '</h3>' +
              '<label>Unit label<input data-field="unit_label_lang"></label>' +
              '<label>Address<textarea data-field="address_lang" rows="3"></textarea></label>' +
              '<label>Primary link<input data-field="primary_link_lang"></label>' +
            '</section>' +
            '<section class="leader-language-panel">' +
              '<h3>Detail icons</h3>' +
              '<label><input type="checkbox" data-field="show_detail_address"> Address available</label>' +
              '<label><input type="checkbox" data-field="show_detail_phone"> Phone available</label>' +
              '<label><input type="checkbox" data-field="show_detail_email"> Email available</label>' +
              '<label>Published<input type="checkbox" data-field="published"></label>' +
            '</section>' +
          '</div>' +
          '<section class="leader-language-panel subsidiary-media-panel">' +
            '<h3>Subsidiary detail page — hero image</h3>' +
            '<label>Hero image<input type="file" data-media="hero-file" accept="image/*"></label>' +
            '<div class="leader-image-preview" data-media="hero-preview"></div>' +
            '<label style="font-size:11px;color:#71717a;">Current URL<textarea data-field="hero_image_url" rows="2"></textarea></label>' +
          '</section>' +
          '<section class="leader-language-panel subsidiary-media-panel">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;"><h3 style="margin:0;">Subsidiary detail page — documents (PDF)</h3><button type="button" class="button button-add" data-media="add-doc">+ Add document</button></div>' +
            '<div class="subsidiary-docs-list" data-media="docs-list"></div>' +
          '</section>' +
        '</div>' +
        '<div class="leader-media-panel">' +
          '<label>Logo image<input type="file" accept="image/*"></label>' +
          '<div class="leader-image-preview"></div>' +
          '<label style="font-size:11px;color:#71717a;">Current URL<textarea data-field="logo_image_url" rows="3"></textarea></label>' +
          '<button class="row-remove" type="button" aria-label="Remove company"><span aria-hidden="true">×</span> Remove company</button>' +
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
      bind('[data-field=logo_variant]', 'logo_variant');
      bind('[data-field=logo_alt]', 'logo_alt');
      bind('[data-field=website_url]', 'website_url');
      bind('[data-field=unit_label_lang]', `unit_label_${lang}`);
      bind('[data-field=address_lang]', `address_${lang}`);
      bind('[data-field=primary_link_lang]', `primary_link_${lang}`);
      bind('[data-field=show_detail_address]', 'show_detail_address');
      bind('[data-field=show_detail_phone]', 'show_detail_phone');
      bind('[data-field=show_detail_email]', 'show_detail_email');
      bind('[data-field=published]', 'published');
      bind('[data-field=logo_image_url]', 'logo_image_url');
      bind('[data-field=hero_image_url]', 'hero_image_url');

      const heroPreview = row.querySelector('[data-media="hero-preview"]');
      if (company.hero_image_url) {
        const image = document.createElement('img');
        image.src = company.hero_image_url;
        image.alt = company.company_name || 'Hero preview';
        heroPreview.appendChild(image);
        const span = document.createElement('span');
        span.textContent = company.hero_image_url;
        heroPreview.appendChild(span);
      } else {
        heroPreview.textContent = 'No hero image uploaded';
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
          docRow.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr)) auto;gap:10px;padding:10px;border:1px solid var(--line);border-radius:8px;margin-bottom:8px;background:#fff;';
          docRow.innerHTML =
            '<label>Label (EN)<input data-doc-field="label_en"></label>' +
            '<label>Label (中文)<input data-doc-field="label_zh"></label>' +
            '<button type="button" class="row-remove" aria-label="Remove document" style="align-self:end;">×</button>' +
            '<label style="grid-column:1/-1;">File (PDF)<input type="file" accept="application/pdf,.pdf" data-doc-file></label>' +
            '<div data-doc-preview style="grid-column:1/-1;font-size:11px;color:#71717a;word-break:break-all;"></div>' +
            '<label style="grid-column:1/-1;font-size:11px;color:#71717a;">Current URL<textarea data-doc-field="url" rows="2"></textarea></label>';
          docRow.querySelector('[data-doc-field=label_en]').value = doc.label_en || '';
          docRow.querySelector('[data-doc-field=label_zh]').value = doc.label_zh || '';
          docRow.querySelector('[data-doc-field=url]').value = doc.url || '';
          docRow.querySelector('[data-doc-preview]').textContent = doc.url ? doc.url : 'No file uploaded';
          const bindDoc = (sel, prop) => {
            const el = docRow.querySelector(sel);
            el.addEventListener('input', (ev) => { doc[prop] = ev.target.value; });
          };
          bindDoc('[data-doc-field=label_en]', 'label_en');
          bindDoc('[data-doc-field=label_zh]', 'label_zh');
          bindDoc('[data-doc-field=url]', 'url');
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

      const imagePreview = row.querySelector('.leader-media-panel .leader-image-preview');
      if (company.logo_image_url) {
        const image = document.createElement('img');
        image.src = company.logo_image_url;
        image.alt = company.logo_alt || company.company_name || 'Logo preview';
        imagePreview.appendChild(image);
      } else {
        imagePreview.textContent = 'No logo uploaded';
      }

      row.querySelector('.leader-media-panel input[type=file]').addEventListener('change', async (event) => {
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
      row.querySelector('.leader-media-panel .row-remove').addEventListener('click', () => { state.companies.splice(index, 1); render(); });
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
      if (!country.slug) throw new Error('Every country needs a slug.');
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
          : []
      }));
      const { error: insertErr } = await client.from('pccs_global_footprint_companies').insert(rows);
      if (insertErr) throw insertErr;
    }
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
  $('#add-country').addEventListener('click', () => { state.countries.push(blankCountry()); render(); });
  $('#add-company').addEventListener('click', () => { state.companies.push(blankCompany()); render(); });
  $('#save-button').addEventListener('click', () => {
    updateHeaderFromForm();
    save().catch((error) => showStatus('Save failed: ' + error.message));
  });
  $('#reset-button').addEventListener('click', () => load().catch((error) => showStatus('Reset failed: ' + error.message)));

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
