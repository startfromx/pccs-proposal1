(function () {
  'use strict';

  const nav = document.querySelector('.sidebar-nav');
  if (!nav) return;
  const stateKey = 'pccs-admin-nav-sections';
  let savedState = {};
  try {
    savedState = JSON.parse(window.localStorage.getItem(stateKey) || '{}') || {};
  } catch (error) {
    savedState = {};
  }

  const saveState = () => {
    try { window.localStorage.setItem(stateKey, JSON.stringify(savedState)); } catch (error) { /* ignore */ }
  };

  const matchesCurrentPage = (link) => {
    try {
      const target = new URL(link.href, window.location.href);
      return target.pathname === window.location.pathname && target.search === window.location.search;
    } catch (error) {
      return false;
    }
  };

  const sections = [
    { key: 'group', label: 'Our Group', href: 'group.html' },
    { key: 'careers', label: 'Careers', href: 'careers.html' },
    { key: 'investors', label: 'Investors', href: 'investors.html' }
  ];

  sections.forEach((section) => {
    const parent = [...nav.querySelectorAll('.nav-item')].find((item) => item.getAttribute('href')?.startsWith(section.href));
    if (!parent || parent.parentElement.classList.contains('nav-section')) return;
    const subitems = parent.nextElementSibling && parent.nextElementSibling.classList.contains('nav-subitems')
      ? parent.nextElementSibling
      : null;
    if (!subitems) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'nav-section';
    parent.classList.add('nav-parent');
    parent.parentNode.insertBefore(wrapper, parent);
    wrapper.appendChild(parent);
    wrapper.appendChild(subitems);
    const childLinks = [...subitems.querySelectorAll('.nav-subitem')];
    childLinks.forEach((link) => {
      link.classList.toggle('is-active', link.classList.contains('is-active') || matchesCurrentPage(link));
    });
    const hasActiveChild = childLinks.some((link) => link.classList.contains('is-active'));
    const initiallyOpen = hasActiveChild || savedState[section.key] === true;
    subitems.hidden = !initiallyOpen;
    wrapper.classList.toggle('is-collapsed', !initiallyOpen);
    subitems.id = 'nav-section-' + section.key;
    parent.setAttribute('aria-haspopup', 'true');
    parent.setAttribute('aria-controls', subitems.id);
    parent.setAttribute('aria-expanded', initiallyOpen ? 'true' : 'false');
    const toggleSection = () => {
      const isOpen = parent.getAttribute('aria-expanded') === 'true';
      parent.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
      subitems.hidden = isOpen;
      wrapper.classList.toggle('is-collapsed', isOpen);
      savedState[section.key] = !isOpen;
      saveState();
    };
    parent.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleSection();
    });
    childLinks.forEach((link) => {
      link.addEventListener('click', (event) => event.stopPropagation());
    });
    wrapper.addEventListener('click', (event) => {
      if (event.target.closest('.nav-subitems') || event.target.closest('.nav-parent')) return;
      toggleSection();
    });
  });
})();
