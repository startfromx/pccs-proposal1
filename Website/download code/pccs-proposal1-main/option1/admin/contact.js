(function () {
  'use strict';
  const client = window.supabase.createClient(window.PCCS_SUPABASE_URL, window.PCCS_SUPABASE_ANON_KEY);
  const defaults = { info_email: 'info@pccsgroup.net', investors_email: 'investors@pccsgroup.net', careers_email: 'careers@pccsgroup.net', phone: '+60 7-456 8981', address: 'Lot 1376, GM 127, Mukim Simpang Kanan, Jalan Kluang, 83000 Batu Pahat, Johor, Malaysia' };
  const state = { language: 'en', content: { en: { ...defaults }, zh: { ...defaults } }, dirty: false };
  const $ = (selector) => document.querySelector(selector);
  const status = (message) => { const target = $('#status'); target.textContent = message; clearTimeout(target._timer); target._timer = setTimeout(() => { target.textContent = ''; }, 4500); };
  const fields = [['info_email', '#info-email'], ['investors_email', '#investors-email'], ['careers_email', '#careers-email'], ['phone', '#phone'], ['address', '#address']];
  function markDirty() { state.dirty = true; $('#save-button').textContent = 'Save *'; }
  function render() { const content = state.content[state.language]; $('#language-heading').textContent = state.language === 'zh' ? '中文联系方式' : 'English contact details'; fields.forEach(([key, selector]) => { $(selector).value = content[key] || ''; }); }
  async function load() {
    const { data, error } = await client.from('pccs_contact').select('language, content');
    if (!error && data?.length) data.forEach((row) => { if (row.language === 'en' || row.language === 'zh') state.content[row.language] = { ...defaults, ...(row.content || {}) }; });
    render(); state.dirty = false; $('#save-button').textContent = 'Save';
    status(error ? 'Contact table is not ready. Run 20261228_add_contact.sql, then save.' : 'Contact details loaded from Supabase.');
  }
  async function save() {
    const content = state.content[state.language];
    fields.forEach(([key, selector]) => { content[key] = $(selector).value.trim(); });
    const { error } = await client.from('pccs_contact').upsert({ language: state.language, content, updated_at: new Date().toISOString() }, { onConflict: 'language' });
    if (error) { status('Save failed: ' + error.message); throw error; }
    state.dirty = false; $('#save-button').textContent = 'Save'; status('Contact details saved to Supabase. Publish to update the website.');
  }
  function showAdmin(user) { $('#auth-screen').hidden = true; $('#auth-screen').style.display = 'none'; $('#admin-app').hidden = false; $('#admin-app').style.display = 'flex'; $('#user-email').textContent = user.email || 'Admin'; load(); }
  function showLogin() { $('#auth-screen').hidden = false; $('#auth-screen').style.display = 'grid'; $('#admin-app').hidden = true; $('#admin-app').style.display = 'none'; }
  $('#login-form').addEventListener('submit', async (event) => { event.preventDefault(); const button = $('#login-form button[type="submit"]'); button.disabled = true; try { const result = await client.auth.signInWithPassword({ email: $('#login-email').value, password: $('#login-password').value }); if (result.error) status(result.error.message); else showAdmin(result.data.user); } finally { button.disabled = false; } });
  $('#logout-button').addEventListener('click', async () => { await client.auth.signOut(); showLogin(); });
  document.querySelectorAll('[data-language]').forEach((tab) => tab.addEventListener('click', () => { fields.forEach(([key, selector]) => { state.content[state.language][key] = $(selector).value; }); state.language = tab.dataset.language; document.querySelectorAll('[data-language]').forEach((item) => item.classList.toggle('is-active', item === tab)); render(); }));
  fields.forEach(([, selector]) => $(selector).addEventListener('input', markDirty));
  $('#save-button').addEventListener('click', () => save().catch(() => {})); $('#reset-button').addEventListener('click', () => load().catch((error) => status('Reset failed: ' + error.message)));
  window.PCCS_ADMIN_SAVE = save;
  client.auth.getSession().then(({ data }) => data.session ? showAdmin(data.session.user) : showLogin()).catch(() => showLogin());
}());
