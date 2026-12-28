(function () {
  'use strict';
  const fallback = 'https://my.bursamalaysia.com/market/market-updates/company-announcements';
  const source = new URL('../../content/investor-settings.json', document.currentScript.src).href;
  const apply = (value) => {
    const url = String(value || fallback).trim() || fallback;
    document.querySelectorAll('[data-dynamic="investors.bursa_announcements_url"]').forEach((link) => {
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
    });
  };
  fetch(source).then((response) => { if (!response.ok) throw new Error('Investor settings JSON request failed'); return response.json(); }).then((data) => apply(data.bursa_announcements_url)).catch(() => apply(fallback));
}());
