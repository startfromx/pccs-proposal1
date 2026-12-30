(function () {
  'use strict';

  if (!window.supabase || !window.PCCS_SUPABASE_URL || !window.PCCS_SUPABASE_ANON_KEY) return;

  const REPO = 'startfromx/pccs-proposal1';
  const WORKFLOW_FILE = 'deploy-current-design.yml';
  const EVENT_TYPE = 'publish';
  const LIVE_EVENT_TYPE = 'publish-live';
  const POLL_INTERVAL_MS = 7000;
  const POLL_TIMEOUT_MS = 10 * 60 * 1000;

  const client = window.supabase.createClient(window.PCCS_SUPABASE_URL, window.PCCS_SUPABASE_ANON_KEY);
  const saveSelectors = '#save-button, #save-article-button, #save-article-button-bottom, #save-visible-categories';
  let draftDirty = false;
  let saveInFlight = null;

  function saveButtons() {
    return [...document.querySelectorAll(saveSelectors)].filter((button) => {
      const owner = button.closest('#admin-app');
      return owner && !owner.hidden && button.offsetParent !== null;
    });
  }

  function markDraftDirty(event) {
    if (!event.target.closest('#admin-app')) return;
    draftDirty = true;
    saveButtons().forEach((button) => {
      if (!/\*$/.test(button.textContent.trim())) button.textContent = button.textContent.trim() + ' *';
    });
  }

  document.addEventListener('input', markDraftDirty, true);
  document.addEventListener('change', markDraftDirty, true);

  async function saveDraftBeforePublish() {
    const dirty = draftDirty || saveButtons().some((button) => /\*$/.test(button.textContent.trim()));
    if (!dirty) return;
    if (saveInFlight) return saveInFlight;
    if (typeof window.PCCS_ADMIN_SAVE !== 'function') throw new Error('The active editor cannot save changes.');
    saveInFlight = Promise.resolve().then(() => window.PCCS_ADMIN_SAVE()).then((result) => {
      if (result === false) throw new Error('The active editor reported that saving failed.');
      draftDirty = false;
      saveButtons().forEach((button) => { button.textContent = button.textContent.replace(/\s*\*$/, ''); });
    }).finally(() => { saveInFlight = null; });
    return saveInFlight;
  }

  function formatRelative(ms) {
    if (ms < 60000) return 'just now';
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return mins + ' minute' + (mins === 1 ? '' : 's') + ' ago';
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours + ' hour' + (hours === 1 ? '' : 's') + ' ago';
    const days = Math.floor(hours / 24);
    return days + ' day' + (days === 1 ? '' : 's') + ' ago';
  }

  async function updateLabel() {
    const span = document.getElementById('global-last-published');
    if (!span) return;
    const { data } = await client
      .from('pccs_settings')
      .select('value')
      .eq('key', 'last_published_at')
      .maybeSingle();
    if (!data || !data.value) { span.textContent = 'never'; return; }
    const ts = new Date(data.value).getTime();
    if (Number.isNaN(ts)) { span.textContent = 'never'; return; }
    span.textContent = formatRelative(Date.now() - ts);
  }

  async function getToken() {
    // Ensure the Supabase GoTrue session is fully initialised before the
    // RLS-protected query. Without this, a click immediately after page load
    // can run before the async token-refresh settles, causing the row to be
    // filtered by RLS and returning null ("No publish token set").
    await client.auth.getSession();
    const { data, error } = await client
      .from('pccs_settings')
      .select('value')
      .eq('key', 'github_dispatch_token')
      .maybeSingle();
    if (error) throw new Error('Cannot read pccs_settings: ' + error.message);
    if (!data || !data.value) throw new Error('No publish token set in pccs_settings.');
    return data.value;
  }

  async function githubFetch(path, token, init) {
    const response = await fetch(`https://api.github.com${path}`, Object.assign({
      headers: {
        'Authorization': 'Bearer ' + token,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      }
    }, init || {}));
    return response;
  }

  async function findRunAfter(token, triggeredAtMs) {
    const resp = await githubFetch(`/repos/${REPO}/actions/workflows/${WORKFLOW_FILE}/runs?event=repository_dispatch&per_page=10`, token);
    if (!resp.ok) throw new Error('Cannot list runs: ' + resp.status);
    const body = await resp.json();
    const runs = Array.isArray(body.workflow_runs) ? body.workflow_runs : [];
    return runs.find((r) => new Date(r.created_at).getTime() >= triggeredAtMs - 5000) || null;
  }

  async function getRunStatus(token, runId) {
    const resp = await githubFetch(`/repos/${REPO}/actions/runs/${runId}`, token);
    if (!resp.ok) throw new Error('Cannot read run: ' + resp.status);
    return resp.json();
  }

  function setButtonState(button, loading, label) {
    button.classList.toggle('is-loading', !!loading);
    let labelEl = button.querySelector('.publish-widget-label');
    if (!labelEl) {
      button.textContent = '';
      const spinner = document.createElement('span');
      spinner.className = 'publish-widget-spinner';
      spinner.setAttribute('aria-hidden', 'true');
      labelEl = document.createElement('span');
      labelEl.className = 'publish-widget-label';
      button.appendChild(spinner);
      button.appendChild(labelEl);
    }
    labelEl.textContent = label;
  }

  function setStatusLine(text) {
    const widget = document.querySelector('.publish-widget');
    if (!widget) return;
    let line = widget.querySelector('.publish-widget-progress');
    if (!line) {
      line = document.createElement('p');
      line.className = 'publish-widget-progress';
      const hint = widget.querySelector('.publish-widget-hint');
      if (hint) widget.insertBefore(line, hint);
      else widget.appendChild(line);
    }
    if (!text) { line.remove(); return; }
    line.textContent = text;
  }

  async function pollUntilDone(token, triggeredAtMs, onPhase) {
    const deadline = Date.now() + POLL_TIMEOUT_MS;
    let runId = null;
    let htmlUrl = null;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
      try {
        if (!runId) {
          const run = await findRunAfter(token, triggeredAtMs);
          if (run) {
            runId = run.id;
            htmlUrl = run.html_url;
            onPhase('building', htmlUrl);
          } else {
            onPhase('queued', null);
            continue;
          }
        }
        const run = await getRunStatus(token, runId);
        if (run.status === 'completed') {
          return { conclusion: run.conclusion, htmlUrl: run.html_url };
        }
        onPhase('building', run.html_url);
      } catch (err) {
        console.warn('poll error:', err.message);
      }
    }
    return { conclusion: 'timeout', htmlUrl };
  }

  async function onPublish(ev) {
    const button = ev.currentTarget;
    const originalLabel = (button.querySelector('.publish-widget-label') || button).textContent;
    button.disabled = true;
    setButtonState(button, true, 'Saving…');
    setStatusLine('Saving unsaved changes before publishing…');

    try {
      await saveDraftBeforePublish();
    } catch (err) {
      button.disabled = false;
      setButtonState(button, false, originalLabel);
      setStatusLine('✗ Save failed: ' + err.message);
      return;
    }

    setButtonState(button, true, 'Publishing…');
    setStatusLine('Sending publish signal to GitHub…');

    let token;
    try {
      token = await getToken();
      const dispatchResp = await githubFetch(`/repos/${REPO}/dispatches`, token, {
        method: 'POST',
        body: JSON.stringify({ event_type: EVENT_TYPE })
      });
      if (!dispatchResp.ok) {
        const text = await dispatchResp.text();
        throw new Error('GitHub dispatch ' + dispatchResp.status + ': ' + text);
      }
    } catch (err) {
      button.disabled = false;
      setButtonState(button, false, originalLabel);
      setStatusLine('✗ ' + err.message);
      return;
    }

    const triggeredAtMs = Date.now();
    setButtonState(button, true, 'Building…');
    setStatusLine('Build queued… (usually ~1–2 min)');

    const { conclusion, htmlUrl } = await pollUntilDone(token, triggeredAtMs, (phase, url) => {
      if (phase === 'queued') setStatusLine('Waiting for GitHub to pick it up…');
      else if (phase === 'building') setStatusLine('Build running' + (url ? ' · ' : '…'));
    });

    if (conclusion === 'success') {
      try {
        await client.from('pccs_settings').upsert({
          key: 'last_published_at',
          value: new Date().toISOString(),
          description: 'Timestamp of last successful Publish (admin UI)'
        });
      } catch { /* ignore timestamp write failure */ }
      setButtonState(button, false, '✓ Done!');
      setStatusLine('Site updated.');
      await updateLabel();
      window.setTimeout(() => {
        button.disabled = false;
        setButtonState(button, false, originalLabel);
        setStatusLine('');
      }, 3000);
    } else if (conclusion === 'timeout') {
      button.disabled = false;
      setButtonState(button, false, originalLabel);
      setStatusLine('⚠ Still running after 10 min — check Actions tab' + (htmlUrl ? '.' : '.'));
    } else {
      button.disabled = false;
      setButtonState(button, false, originalLabel);
      setStatusLine('✗ Build ' + conclusion + ' — check Actions tab.');
    }
  }

  function closeLiveModal(modal) {
    if (modal) modal.remove();
  }

  function showLiveModal() {
    return new Promise((resolve) => {
      const modal = document.createElement('div');
      modal.className = 'publish-live-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'publish-live-modal-title');
      modal.innerHTML =
        '<div class="publish-live-modal-card">' +
          '<h2 id="publish-live-modal-title">Publish to live site?</h2>' +
          '<p>This will update <strong>pccsgroup.net</strong> and <strong>pccsgroup.cn</strong> immediately. Visitors will see the new version within seconds. Make sure you have reviewed staging first.</p>' +
          '<div class="publish-live-modal-actions">' +
            '<button type="button" class="button button-secondary" data-live-cancel>Cancel</button>' +
            '<button type="button" class="button publish-live-confirm" data-live-confirm>Publish live</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      const cancel = modal.querySelector('[data-live-cancel]');
      const confirm = modal.querySelector('[data-live-confirm]');
      const finish = (value) => { closeLiveModal(modal); resolve(value); };
      cancel.addEventListener('click', () => finish(false));
      confirm.addEventListener('click', () => finish(true));
      modal.addEventListener('click', (event) => { if (event.target === modal) finish(false); });
      modal.addEventListener('keydown', (event) => { if (event.key === 'Escape') finish(false); });
      cancel.focus();
    });
  }

  async function onPublishLive(ev) {
    const button = ev.currentTarget;
    if (!await showLiveModal()) return;
    const originalLabel = (button.querySelector('.publish-widget-label') || button).textContent;
    button.disabled = true;
    setButtonState(button, true, 'Publishing…');
    setStatusLine('Saving unsaved changes before publishing…');

    try {
      await saveDraftBeforePublish();
      const token = await getToken();
      const dispatchResp = await githubFetch(`/repos/${REPO}/dispatches`, token, {
        method: 'POST',
        body: JSON.stringify({ event_type: LIVE_EVENT_TYPE })
      });
      if (!dispatchResp.ok) {
        const text = await dispatchResp.text();
        throw new Error('GitHub dispatch ' + dispatchResp.status + ': ' + text);
      }
      setButtonState(button, false, 'Publish live');
      setStatusLine('Live publish started. GH Actions is deploying. Check Actions tab on GitHub for progress.');
      window.alert('Live publish started. GH Actions is deploying. Check Actions tab on GitHub for progress.');
    } catch (err) {
      setButtonState(button, false, originalLabel);
      setStatusLine('✗ ' + err.message);
    } finally {
      button.disabled = false;
    }
  }

  function inject() {
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;
    if (sidebar.querySelector('.publish-widget')) return;

    const widget = document.createElement('div');
    widget.className = 'publish-widget';
    widget.innerHTML =
      '<div class="publish-widget-actions">' +
        '<button type="button" class="publish-widget-button" id="global-publish-button">Publish to Staging</button>' +
        '<button type="button" class="publish-widget-button publish-live-button" id="global-publish-live-button">Publish Live</button>' +
      '</div>' +
      '<p class="publish-widget-status">Last published: <span id="global-last-published">—</span></p>' +
      '<p class="publish-widget-hint">Publish to staging for review, then publish live when ready.</p>';

    const footer = sidebar.querySelector('.sidebar-footer');
    if (footer) sidebar.insertBefore(widget, footer);
    else sidebar.appendChild(widget);

    document.getElementById('global-publish-button').addEventListener('click', onPublish);
    document.getElementById('global-publish-live-button').addEventListener('click', onPublishLive);
    updateLabel();
    window.setInterval(updateLabel, 30000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();
