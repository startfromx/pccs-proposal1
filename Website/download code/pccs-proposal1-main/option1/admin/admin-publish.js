(function () {
  'use strict';

  if (!window.supabase || !window.PCCS_SUPABASE_URL || !window.PCCS_SUPABASE_ANON_KEY) return;

  const client = window.supabase.createClient(window.PCCS_SUPABASE_URL, window.PCCS_SUPABASE_ANON_KEY);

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

  async function onPublish(ev) {
    const button = ev.currentTarget;
    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = 'Publishing…';
    try {
      const { data, error } = await client
        .from('pccs_settings')
        .select('value')
        .eq('key', 'github_dispatch_token')
        .maybeSingle();
      if (error) throw new Error('Cannot read pccs_settings: ' + error.message);
      if (!data || !data.value) throw new Error('No publish token set in pccs_settings.');

      const response = await fetch('https://api.github.com/repos/startfromx/pccs-proposal1/dispatches', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + data.value,
          'Accept': 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28'
        },
        body: JSON.stringify({ event_type: 'publish' })
      });
      if (!response.ok) {
        const text = await response.text();
        throw new Error('GitHub dispatch ' + response.status + ': ' + text);
      }

      await client.from('pccs_settings').upsert({
        key: 'last_published_at',
        value: new Date().toISOString(),
        description: 'Timestamp of last Publish click (admin UI)'
      });

      button.textContent = 'Triggered!';
      await updateLabel();
      window.setTimeout(() => {
        button.disabled = false;
        button.textContent = originalLabel;
      }, 1600);
    } catch (err) {
      button.disabled = false;
      button.textContent = originalLabel;
      window.alert('Publish failed: ' + err.message);
    }
  }

  function inject() {
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;
    if (sidebar.querySelector('.publish-widget')) return;

    const widget = document.createElement('div');
    widget.className = 'publish-widget';
    widget.innerHTML =
      '<button type="button" class="publish-widget-button" id="global-publish-button">Publish to website</button>' +
      '<p class="publish-widget-status">Last published: <span id="global-last-published">—</span></p>' +
      '<p class="publish-widget-hint">Click after saving to update the live site (~1–2 min).</p>';

    const footer = sidebar.querySelector('.sidebar-footer');
    if (footer) sidebar.insertBefore(widget, footer);
    else sidebar.appendChild(widget);

    document.getElementById('global-publish-button').addEventListener('click', onPublish);
    updateLabel();
    window.setInterval(updateLabel, 30000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();
