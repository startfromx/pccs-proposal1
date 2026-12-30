(function () {
  'use strict';

  const grid = document.querySelector('[data-faq-grid]');
  if (!grid) return;

  const lang = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
  const source = 'content/home-faq.json';

  function render(items) {
    const fragment = document.createDocumentFragment();

    items.forEach((item) => {
      const details = document.createElement('details');
      details.className = 'faq-item';

      const summary = document.createElement('summary');
      summary.textContent = item.question;

      const answer = document.createElement('div');
      answer.className = 'faq-answer';
      answer.appendChild(document.createTextNode(item.answer));

      if (item.email) {
        answer.textContent = '';
        answer.appendChild(document.createTextNode(item.answer.replace(item.email, '')));
        const link = document.createElement('a');
        link.href = 'mailto:' + item.email;
        link.textContent = item.email;
        answer.appendChild(link);
        answer.appendChild(document.createTextNode('。'));
      }

      details.append(summary, answer);
      fragment.appendChild(details);
    });

    grid.replaceChildren(fragment);
  }

  const faqUrl = source;
  const contactUrl = 'content/contact-content.json';

  Promise.all([
    fetch(faqUrl).then((r) => (r.ok ? r.json() : null)),
    fetch(contactUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]).then(([faqData, contact]) => {
    if (!faqData) return;
    const items = faqData[lang] || faqData.en || [];
    const contactEmail =
      contact && ((contact[lang] && contact[lang].info_email) || (contact.en && contact.en.info_email));
    if (contactEmail) {
      items.forEach((item) => { if (item.email) item.email = contactEmail; });
    }
    render(items);
  }).catch(() => {
    // Keep the server-rendered FAQ in HTML as a graceful fallback if the JSON is missing.
  });
})();
