(function () {
  'use strict';
  if (!document.querySelector('[data-leadership-component]')) return;
  const source = new URL('../../content/group-content.json', document.currentScript.src).href;
  const language = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
  const hasStory = Boolean(document.querySelector('.story-sec'));
  function renderLeadershipHeadline(element, headline) {
    const text = String(headline || '').trim();
    const sentenceBreak = language === 'en' ? text.indexOf('. ') : -1;
    if (sentenceBreak < 0) { element.textContent = text; return; }
    element.replaceChildren(
      document.createTextNode(text.slice(0, sentenceBreak + 1)),
      document.createElement('br'),
      document.createTextNode(text.slice(sentenceBreak + 2))
    );
  }
  fetch(source)
    .then((response) => { if (!response.ok) throw new Error('Group content JSON request failed'); return response.json(); })
    .then((data) => {
      const bundle = data && data[language] ? data[language] : (data && data.en) || null;
      if (!bundle) return;
      const story = bundle.story || null;
      const leaders = Array.isArray(bundle.leaders) ? bundle.leaders : [];
      if (story) {
        if (hasStory) {
          const kicker = document.querySelector('.story-kicker');
          if (kicker) kicker.textContent = story.kicker;
          const headers = document.querySelectorAll('.timeline thead th');
          if (headers[0]) headers[0].textContent = story.year_label;
          if (headers[1]) headers[1].textContent = story.milestone_label;
          const body = document.querySelector('.timeline tbody');
          if (body && Array.isArray(story.milestones)) {
            body.replaceChildren(...story.milestones.map((item, index) => {
              const row = document.createElement('tr');
              if (index === story.milestones.length - 1) row.className = 'tl-today';
              const year = document.createElement('td'); year.textContent = item.year || '';
              const milestone = document.createElement('td'); milestone.className = 'tl-en'; milestone.textContent = item.text || '';
              row.append(year, milestone); return row;
            }));
          }
        }
        const leadershipKicker = document.querySelector('.leadership-kicker');
        const leadershipHeadline = document.querySelector('.leadership-h2');
        const leadershipIntro = document.querySelector('.leadership-intro');
        if (story.leadership_kicker && leadershipKicker) leadershipKicker.textContent = story.leadership_kicker;
        if (hasStory && story.leadership_headline && leadershipHeadline) renderLeadershipHeadline(leadershipHeadline, story.leadership_headline);
        if (story.leadership_intro && leadershipIntro) leadershipIntro.textContent = story.leadership_intro;
      }
      const visibleLeaders = leaders.filter((leader) => {
        const name = String(leader.name || '').trim();
        const role = String(leader.role || '').trim();
        return name && role && name.toLocaleLowerCase() !== role.toLocaleLowerCase();
      });
      if (!visibleLeaders.length) return;
      const grid = document.querySelector('.leaders-grid');
      let cards = [...document.querySelectorAll('.leader-card')];
      cards.slice(visibleLeaders.length).forEach((card) => card.remove());
      if (grid) {
        visibleLeaders.slice(cards.length).forEach(() => {
          const card = document.createElement('button');
          card.className = 'leader-card'; card.type = 'button'; card.setAttribute('role', 'listitem');
          card.innerHTML = '<span class="leader-photo"><img alt=""></span><span class="leader-card-body"><span class="leader-card-group"></span><span class="leader-card-name"></span><span class="leader-card-role"></span></span>';
          grid.appendChild(card); cards.push(card);
        });
      }
      cards.forEach((card, index) => {
        const leader = visibleLeaders[index]; if (!leader) return;
        const displayName = language === 'zh' ? (leader.name_zh || leader.name) : leader.name;
        card.dataset.leaderName = leader.name; card.dataset.leaderNameZh = leader.name_zh || ''; card.dataset.leaderNameDisplay = displayName; card.dataset.leaderRole = leader.role; card.dataset.leaderBio = leader.bio;
        if (leader.image_path) card.dataset.leaderImage = leader.image_path;
        const name = card.querySelector('.leader-card-name'); const role = card.querySelector('.leader-card-role'); const image = card.querySelector('img');
        if (name) name.textContent = displayName; if (role) role.textContent = leader.role; if (image) { image.alt = displayName; if (leader.image_path) image.src = leader.image_path; }
        let groupLabel = card.querySelector('.leader-card-group');
        if (!groupLabel) { groupLabel = document.createElement('span'); groupLabel.className = 'leader-card-group'; card.querySelector('.leader-card-body')?.prepend(groupLabel); }
        card.dataset.leaderClassification = leader.classification || '';
        const group = window.PCCS_LEADER_GROUP ? window.PCCS_LEADER_GROUP(leader.name, leader.role, language, leader.classification) : ((leader.classification === 'management' || (!leader.classification && (leader.name === 'Tang Lai Huat' || /Corporate Controller|企业财务总监/i.test(leader.role || '')))) ? (language === 'zh' ? '管理层' : 'Management') : (language === 'zh' ? '董事会' : 'Board of Directors'));
        card.dataset.leaderGroup = group; if (groupLabel) groupLabel.textContent = group;
      });
      if (grid) {
        grid.querySelectorAll('.leaders-section-label').forEach((node) => node.remove());
        const isManagement = (card) => (card.dataset.leaderClassification || '').toLowerCase() === 'management';
        const boardCards = cards.filter((card) => !isManagement(card));
        const mgmtCards = cards.filter(isManagement);
        const labelFor = (kind) => {
          const node = document.createElement('div');
          node.className = 'leaders-section-label'; node.setAttribute('role', 'presentation');
          node.textContent = kind === 'management' ? (language === 'zh' ? '管理层' : 'Management') : (language === 'zh' ? '董事会' : 'Board');
          return node;
        };
        grid.replaceChildren();
        if (boardCards.length) { grid.appendChild(labelFor('board')); boardCards.forEach((card) => grid.appendChild(card)); }
        if (mgmtCards.length) { grid.appendChild(labelFor('management')); mgmtCards.forEach((card) => grid.appendChild(card)); }
        const boardCount = boardCards.length, mgmtCount = mgmtCards.length;
        const countEl = document.querySelector('.leaders-count');
        if (countEl) {
          if (mgmtCount && boardCount) countEl.textContent = language === 'zh' ? boardCount + ' 位董事 · ' + mgmtCount + ' 位管理层' : boardCount + (boardCount === 1 ? ' director · ' : ' directors · ') + mgmtCount + ' management';
          else if (boardCount) countEl.textContent = boardCount + (language === 'zh' ? ' 位董事' : (boardCount === 1 ? ' director' : ' directors'));
          else if (mgmtCount) countEl.textContent = mgmtCount + (language === 'zh' ? ' 位管理层' : ' management');
        }
      }
      const modal = document.querySelector('[data-leader-modal]');
      const modalImage = modal?.querySelector('[data-leader-modal-image]');
      const modalName = modal?.querySelector('[data-leader-modal-name]');
      const modalRole = modal?.querySelector('[data-leader-modal-role]');
      const modalBio = modal?.querySelector('[data-leader-modal-bio]');
      const modalClose = modal?.querySelector('[data-leader-close]');
      cards.slice(8).forEach((card) => card.addEventListener('click', () => {
        if (!modal) return;
        const displayName = card.dataset.leaderNameDisplay || card.dataset.leaderName || '';
        modalImage.src = card.dataset.leaderImage || ''; modalImage.alt = displayName;
        modalName.textContent = displayName; modalRole.textContent = card.dataset.leaderRole || ''; modalBio.textContent = card.dataset.leaderBio || '';
        modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false'); document.documentElement.classList.add('leader-modal-open'); modalClose?.focus();
      }));
    })
    .catch(() => { /* Static HTML in the page remains the fallback. */ });
}());
