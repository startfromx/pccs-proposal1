(function () {
  'use strict';
  const source = new URL('../../content/contact-content.json', document.currentScript.src).href;
  const language = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
  const fallback = { en: {}, zh: {} };
  const keys = ['info_email', 'investors_email', 'careers_email', 'phone', 'address'];

  function setDynamicValue(element, value) {
    if (element.tagName === 'A') {
      if (element.dataset.dynamic === 'contact.info_email' || element.dataset.dynamic === 'contact.investors_email' || element.dataset.dynamic === 'contact.careers_email') element.href = 'mailto:' + value;
      if (element.dataset.dynamic === 'contact.phone') element.href = 'tel:' + String(value).replace(/[^+\d]/g, '');
      [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).forEach((node) => node.remove());
      element.appendChild(document.createTextNode(value));
    } else {
      element.textContent = value;
    }
  }

  function render(data) {
    const content = data && data[language] ? data[language] : fallback[language];
    keys.forEach((key) => {
      const value = content[key];
      if (!value) return;
      document.querySelectorAll('[data-dynamic="contact.' + key + '"]').forEach((element) => setDynamicValue(element, String(value)));
    });
  }

  fetch(source)
    .then((response) => { if (!response.ok) throw new Error('Contact content JSON request failed'); return response.json(); })
    .then(render)
    .catch(() => { /* Static HTML remains the fallback if the snapshot is unavailable. */ });
}());
