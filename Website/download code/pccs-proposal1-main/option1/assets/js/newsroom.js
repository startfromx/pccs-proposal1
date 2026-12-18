(function () {
  'use strict';
  const source = new URL('../../content/news-articles.json', document.currentScript.src).href;
  const settingsSource = new URL('../../content/newsroom-settings.json', document.currentScript.src).href;
  let cachedArticlesPromise = null;
  let cachedSettingsPromise = null;
  function fetchArticles() {
    if (!cachedArticlesPromise) {
      cachedArticlesPromise = fetch(source)
        .then((response) => { if (!response.ok) throw new Error('news-articles.json request failed'); return response.json(); })
        .catch((err) => { console.error('newsroom:', err); return []; });
    }
    return cachedArticlesPromise;
  }
  function fetchSettings() {
    if (!cachedSettingsPromise) {
      cachedSettingsPromise = fetch(settingsSource)
        .then((response) => response.ok ? response.json() : null)
        .catch(() => null);
    }
    return cachedSettingsPromise;
  }
  const language = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
  const params = new URLSearchParams(window.location.search);
  const demoMode = params.get('demo') === '1';
  const categoryLabels = {
    en: { all:'All', company:'Company News', people:'People', community:'Community & Sustainability', training:'Safety & Training', letters:'Letters & Reports', notice:'Special Announcements' },
    zh: { all:'全部', company:'集团动态', people:'人物故事', community:'公益与可持续发展', training:'安全与培训', letters:'公开信与报告', notice:'特别公告' }
  };
  const knownCategories = [
    { name:'Company News', value:'company' },
    { name:'People', value:'people' },
    { name:'Community & Sustainability', value:'community' },
    { name:'Safety & Training', value:'training' },
    { name:'Letters & Reports', value:'letters' },
    { name:'Special Announcements', value:'notice' }
  ];
  const regionCodes='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
  const legacyCountryCodes={ group:'GROUP', malaysia:'MY', cambodia:'KH', china:'CN', vietnam:'VN' };
  const regionNames=typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames([language === 'zh' ? 'zh-CN' : 'en'],{ type:'region' }) : null;
  const demoArticles = [
    {
      slug:'founder-humanitarian-service-award', category:'people', country:'MY', event_date:'2026-07-20', published_at:'2026-07-22T00:00:00+08:00', featured:true,
      cover_image_url:'../images/group/manifesto.webp',
      title_en:'A lifetime of service, recognised.', title_zh:'喜报：集团创始人获国际扶轮人道服务卓越奖',
      excerpt_en:'A preview article demonstrating how PCCS people stories can live in the new editorial feed.', excerpt_zh:'以新闻流形式呈现 PCCS 人物故事的版面预览。',
      body_en:[{type:'paragraph',content:'This preview demonstrates the rhythm of a PCCS Newsroom article. Final copy will come from the approved source document.'},{type:'image',url:'../images/group/manifesto.webp',alt:'PCCS team at work',caption:''},{type:'paragraph',content:'Historical articles will be imported as drafts for editorial review before publication.'}],
      body_zh:[{type:'paragraph',content:'此预览用于展示 PCCS 新闻文章的阅读节奏。最终内容将以审核通过的源文件为准。'},{type:'image',url:'../images/group/manifesto.webp',alt:'PCCS 团队工作场景',caption:''},{type:'paragraph',content:'历史文章将先导入为草稿，经审核后再发布。'}]
    },
    {
      slug:'ai-pm-spring-workshop', category:'training', country:'GROUP', event_date:'2026-03-16', published_at:'2026-03-18T00:00:00+08:00', featured:false,
      cover_image_url:'../images/careers-development.webp',
      title_en:'Learning what comes next.', title_zh:'智启新程：PCCS 春季营 AI + PM 工作坊',
      excerpt_en:'Training, practical learning and the people building capability across the Group.', excerpt_zh:'记录集团团队通过培训与实践持续提升能力。', body_en:[], body_zh:[]
    },
    {
      slug:'community-care-kirirom-school', category:'community', country:'KH', event_date:'2025-09-16', published_at:'2025-09-18T00:00:00+08:00', featured:false,
      cover_image_url:'../images/community/community-youth-concept.webp',
      title_en:'Lighting the way for a school community.', title_zh:'PCCS 柬埔寨慈善活动：为 Kirirom 小学点亮未来',
      excerpt_en:'A community story from the teams and places around PCCS.', excerpt_zh:'来自 PCCS 团队与所在社区的公益故事。', body_en:[], body_zh:[]
    },
    {
      slug:'environmental-responsibility-in-action', category:'community', country:'KH', event_date:'2024-11-27', published_at:'2024-11-29T00:00:00+08:00', featured:false,
      cover_image_url:'../images/sustainability/sustainability-recycling-volunteers.webp',
      title_en:'Responsibility, put into action.', title_zh:'PCCS 柬埔寨在行动：用行动诠释环保责任',
      excerpt_en:'Practical environmental action across the communities where PCCS operates.', excerpt_zh:'记录 PCCS 运营所在地社区的环保实践。', body_en:[], body_zh:[]
    }
  ];
  const sustainabilityFallbackArticles = [
    {
      slug:'archive-2026-09-30-1et0g2u', category:'community', country:'KH', event_date:'2026-09-30', published_at:'2026-09-29T16:00:00+00:00',
      cover_image_url:'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/newsroom/archive-2026-09-30-1et0g2u/1795887215724.webp',
      title_en:'Community Care｜BSSL 走访 Koun Kok Primary School，共筑教育微光', title_zh:'Community Care｜BSSL 走访 Koun Kok Primary School，共筑教育微光', excerpt_en:'', excerpt_zh:''
    },
    {
      slug:'archive-2025-11-14-15jevnv', category:'community', country:'KH', event_date:'2025-11-14', published_at:'2025-11-13T16:00:00+00:00',
      cover_image_url:'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/newsroom/archive-2025-11-14-15jevnv/1795886896430.webp',
      title_en:'传递微笑，播种希望 | PCCS集团柬埔寨金边公益手术行动刷新46个新微笑', title_zh:'传递微笑，播种希望 | PCCS集团柬埔寨金边公益手术行动刷新46个新微笑', excerpt_en:'', excerpt_zh:''
    },
    {
      slug:'archive-2025-09-16-zxw9ev', category:'community', country:'KH', event_date:'2025-09-16', published_at:'2025-09-15T16:00:00+00:00',
      cover_image_url:'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/newsroom/archive-2025-09-16-zxw9ev/1795887232262.webp',
      title_en:'PCCS集团柬埔寨慈善活动纪实——BSSL团队为柬埔寨Kirirom小学点亮未来', title_zh:'PCCS集团柬埔寨慈善活动纪实——BSSL团队为柬埔寨Kirirom小学点亮未来', excerpt_en:'', excerpt_zh:''
    }
  ];

  function local(row, field) { return String(row[field + '_' + language] || row[field + '_en'] || row[field + '_zh'] || '').trim(); }
  function labels() { return categoryLabels[language]; }
  function normalizeCountry(value) { const text=String(value || '').trim(); return legacyCountryCodes[text.toLowerCase()] || (/^[a-z]{2}$/i.test(text) ? text.toUpperCase() : 'GROUP'); }
  function countryLabel(row) { const code=normalizeCountry(row.country); return code === 'GROUP' ? (language === 'zh' ? '全集团' : 'Group-wide') : (regionNames?.of(code) || code); }
  function newsroomDate(row) { return row.event_date || row.published_at || ''; }
  function populateCountryFilter(select, articles) {
    if (!select) return;
    const codes=[...new Set((articles || []).map((row) => normalizeCountry(row.country)))].filter(Boolean);
    const groupLabel=language === 'zh' ? '全集团' : 'Group-wide';
    const entries=codes.map((code) => ({ code, label:code === 'GROUP' ? groupLabel : (regionNames?.of(code) || code) }));
    entries.sort((a,b) => {
      if (a.code === 'GROUP') return -1;
      if (b.code === 'GROUP') return 1;
      return a.label.localeCompare(b.label, language === 'zh' ? 'zh-CN' : 'en');
    });
    const fragment=document.createDocumentFragment();
    entries.forEach(({ code,label }) => { const option=document.createElement('option'); option.value=code; option.textContent=label; fragment.appendChild(option); });
    select.appendChild(fragment);
  }
  function formatDate(value) {
    if (!value) return '';
    const dateOnly=/^\d{4}-\d{2}-\d{2}$/.test(value); const date=new Date(dateOnly ? value + 'T12:00:00Z' : value);
    if (isNaN(date.getTime())) return '';
    const opts={ year:'numeric', month:'long', day:'numeric', timeZone:dateOnly ? 'UTC' : undefined };
    return new Intl.DateTimeFormat(language === 'zh' ? 'zh-CN' : 'en-US', opts).format(date);
  }
  function excerptFromBody(row) {
    const body=row['body_' + language] || row.body_en || row.body_zh;
    if (!Array.isArray(body)) return '';
    const first=body.find((block) => block && block.type === 'paragraph' && String(block.content || '').trim());
    if (!first) return '';
    const text=String(first.content).replace(/\s+/g,' ').trim();
    const limit=language === 'zh' ? 60 : 160;
    return text.length > limit ? text.slice(0, limit).replace(/[,，。.;；:：\s]+$/, '') + '…' : text;
  }
  function entryExcerpt(row) {
    const raw=local(row, 'excerpt');
    return raw || excerptFromBody(row);
  }
  function isSafeSlug(slug) { return typeof slug === 'string' && /^[a-z0-9][a-z0-9-]*$/i.test(slug); }
  function articleHref(slug) {
    // Prerendered per-article pages exist at pages/article-<slug>-<lang>.html.
    // Fall back to the legacy query-string renderer for unexpected slug shapes,
    // and keep the ?demo=1 query so demoMode previews still work.
    if (isSafeSlug(slug) && !demoMode) {
      return 'article-' + slug + '-' + (language === 'zh' ? 'cn' : 'en') + '.html';
    }
    return (language === 'zh' ? 'article-cn.html' : 'article.html') + '?slug=' + encodeURIComponent(slug) + (demoMode ? '&demo=1' : '');
  }
  function updateLanguageLinks(slug) {
    const suffix = slug ? '?slug=' + encodeURIComponent(slug) + (demoMode ? '&demo=1' : '') : (demoMode ? '?demo=1' : '');
    document.querySelectorAll('.lang-btn[data-lang="en"]').forEach((link) => { if (/article|newsroom/.test(location.pathname)) link.href = (slug ? 'article.html' : 'newsroom.html') + suffix; });
    document.querySelectorAll('.lang-btn[data-lang="cn"]').forEach((link) => { if (/article|newsroom/.test(location.pathname)) link.href = (slug ? 'article-cn.html' : 'newsroom-cn.html') + suffix; });
  }
  function element(name, className, text) { const node = document.createElement(name); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }

  async function loadArticles() {
    if (demoMode) return demoArticles;
    const rows = await fetchArticles();
    return (rows || []).filter((row) => local(row, 'title'));
  }

  async function initArchive() {
    const feed = document.querySelector('[data-newsroom-feed]');
    if (!feed) return;
    const tools = document.querySelector('.newsroom-tools');
    updateLanguageLinks('');
    const [loadedArticles,settings] = await Promise.all([loadArticles(),fetchSettings()]);
    const configuredNames=Array.isArray(settings?.newsroom_visible_categories) ? settings.newsroom_visible_categories : [];
    const configuredCategories=configuredNames.map((name) => knownCategories.find((category) => category.name === name)).filter(Boolean);
    const visibleCategories=configuredCategories.length ? configuredCategories : knownCategories;
    const visibleValues=new Set(visibleCategories.map((category) => category.value));
    const allArticles=loadedArticles.filter((row) => visibleValues.has(row.category));
    const filterRow=document.querySelector('.newsroom-filter-row');
    visibleCategories.forEach((category) => {
      const button=element('button','newsroom-filter',labels()[category.value] || category.name);
      button.type='button'; button.dataset.newsroomCategory=category.value; filterRow?.appendChild(button);
    });
    const countrySelect=document.querySelector('[data-newsroom-country]'); populateCountryFilter(countrySelect, allArticles);
    let storedView = 'list';
    try { storedView = localStorage.getItem('pccs-newsroom-view') === 'grid' ? 'grid' : 'list'; } catch (error) { storedView = 'list'; }
    const state = { category:'all', country:'all', year:'all', search:'', visible:storedView === 'grid' ? 9 : 8, view:storedView };
    function pageSize() { return state.view === 'grid' ? 9 : 8; }
    const years = [...new Set(allArticles.map((row) => { const value=newsroomDate(row); return value && Number(String(value).slice(0,4)); }).filter(Boolean))].sort((a,b) => b-a);
    const yearSelect = document.querySelector('[data-newsroom-year]');
    years.forEach((year) => { const option = document.createElement('option'); option.value=String(year); option.textContent=String(year); yearSelect?.appendChild(option); });
    function filtered() {
      const needle = state.search.toLocaleLowerCase();
      return allArticles.filter((row) => (state.category === 'all' || row.category === state.category) && (state.country === 'all' || normalizeCountry(row.country) === state.country) && (state.year === 'all' || String(newsroomDate(row)).slice(0,4) === state.year) && (!needle || (local(row,'title') + ' ' + local(row,'excerpt')).toLocaleLowerCase().includes(needle)));
    }
    function applyView() {
      feed.classList.toggle('is-grid', state.view === 'grid');
      tools?.classList.toggle('is-grid', state.view === 'grid');
      document.querySelectorAll('[data-newsroom-view]').forEach((button) => {
        const active = button.dataset.newsroomView === state.view;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed',String(active));
      });
    }
    function render() {
      const rows = filtered(); feed.replaceChildren();
      rows.slice(0,state.visible).forEach((row,index) => {
        const hasCover=Boolean(row.cover_image_url); const article = element('article','newsroom-entry ' + (hasCover ? 'newsroom-entry--has-media' : 'newsroom-entry--no-media'));
        const copy = element('div','newsroom-entry-copy');
        const meta = element('div','newsroom-entry-meta');
        if (index === 0) meta.appendChild(element('span','newsroom-entry-badge', language === 'zh' ? '最新' : 'NEW'));
        meta.append(element('span','newsroom-entry-category',labels()[row.category] || row.category), element('span','newsroom-entry-separator','·'), element('span','newsroom-entry-country',countryLabel(row)), element('span','newsroom-entry-separator','·'), element('time','',formatDate(newsroomDate(row))));
        const title = element('h2','newsroom-entry-title'); const titleLink = element('a','',local(row,'title')); titleLink.href=articleHref(row.slug); title.appendChild(titleLink);
        const excerptText = entryExcerpt(row);
        const excerpt = element('p','newsroom-entry-excerpt', excerptText);
        const read = element('a','newsroom-entry-link',language === 'zh' ? '阅读全文 →' : 'Read story →'); read.href=articleHref(row.slug);
        copy.append(meta,title); article.appendChild(copy);
        if (hasCover) { const media=element('a','newsroom-entry-media'); media.href=articleHref(row.slug); media.setAttribute('tabindex','-1'); media.setAttribute('aria-hidden','true'); const image=element('img'); image.src=row.cover_image_url; image.alt=local(row,'cover_alt') || local(row,'title'); image.loading=index < 2 ? 'eager' : 'lazy'; media.appendChild(image); article.appendChild(media); }
        if (excerpt.textContent) article.appendChild(excerpt);
        article.appendChild(read);
        feed.appendChild(article);
      });
      const empty = document.querySelector('[data-newsroom-empty]'); if (empty) empty.hidden = rows.length > 0;
      const more = document.querySelector('[data-newsroom-more]'); if (more) more.hidden = state.visible >= rows.length;
    }
    document.querySelectorAll('[data-newsroom-category]').forEach((button) => button.addEventListener('click', () => { state.category=button.dataset.newsroomCategory; state.visible=pageSize(); document.querySelectorAll('[data-newsroom-category]').forEach((item) => item.classList.toggle('is-active', item === button)); render(); }));
    document.querySelector('[data-newsroom-country]')?.addEventListener('change', (event) => { state.country=event.target.value; state.visible=pageSize(); render(); });
    document.querySelector('[data-newsroom-search]')?.addEventListener('input', (event) => { state.search=event.target.value.trim(); state.visible=pageSize(); render(); });
    yearSelect?.addEventListener('change', (event) => { state.year=event.target.value; state.visible=pageSize(); render(); });
    document.querySelector('[data-newsroom-more]')?.addEventListener('click', () => { state.visible += pageSize(); render(); });
    document.querySelectorAll('[data-newsroom-view]').forEach((button) => button.addEventListener('click', () => {
      const loadedPages=Math.max(1,Math.ceil(state.visible / pageSize()));
      state.view=button.dataset.newsroomView === 'grid' ? 'grid' : 'list';
      state.visible=loadedPages * pageSize();
      try { localStorage.setItem('pccs-newsroom-view',state.view); } catch (error) { /* Continue without persistence. */ }
      applyView();
      render();
    }));
    applyView();
    render();
  }

  function renderBlock(block) {
    if (!block || !block.type) return null;
    if (block.type === 'image' && block.url) { const figure=element('figure','article-block article-block--image'); const image=element('img'); image.src=block.url; image.alt=block.alt || ''; image.loading='lazy'; figure.appendChild(image); if (block.caption) figure.appendChild(element('figcaption','article-caption',block.caption)); return figure; }
    if (block.type === 'heading') return element('h2','article-block article-block--heading',block.content || '');
    if (block.type === 'quote') return element('blockquote','article-block article-block--quote',block.content || '');
    if (block.type === 'paragraph') return element('p','article-block article-block--paragraph',block.content || '');
    return null;
  }
  async function initArticle() {
    const body = document.querySelector('[data-article-body]'); if (!body) return;
    const slug = params.get('slug') || '';
    updateLanguageLinks(slug);
    let row = demoMode ? demoArticles.find((item) => item.slug === slug) || demoArticles[0] : null;
    if (!row && slug) {
      const rows = await fetchArticles();
      row = (rows || []).find((item) => item.slug === slug) || null;
    }
    if (!row || !local(row,'title')) { document.querySelector('[data-article-content]').hidden=true; document.querySelector('[data-article-error]').hidden=false; return; }
    document.querySelector('[data-article-category]').textContent=(labels()[row.category] || row.category) + ' · ' + countryLabel(row);
    document.querySelector('[data-article-date]').textContent=formatDate(newsroomDate(row));
    document.querySelector('[data-article-title]').textContent=local(row,'title');
    const excerpt=local(row,'excerpt'); const excerptNode=document.querySelector('[data-article-excerpt]'); excerptNode.textContent=excerpt; excerptNode.hidden=!excerpt;
    const cover=document.querySelector('[data-article-cover]'); if (row.cover_image_url) { cover.src=row.cover_image_url; cover.alt=local(row,'cover_alt') || local(row,'title'); } else cover.parentElement.hidden=true;
    const blocks=Array.isArray(row['body_' + language]) ? row['body_' + language] : [];
    body.replaceChildren(...blocks.map(renderBlock).filter(Boolean));
    const title=local(row,'seo_title') || local(row,'title') + ' — PCCS Group'; document.title=title;
    const description=local(row,'seo_description') || excerpt; if (description) document.querySelector('meta[name="description"]')?.setAttribute('content',description);
  }
  async function initSustainabilityStories() {
    const feed=document.querySelector('[data-sustainability-newsroom]'); const section=document.querySelector('[data-sustainability-section]');
    if (!feed || !section) return;
    document.querySelector('.sustainability-community-slider-section')?.remove();
    const givingBack=document.querySelector('.sustainability-community'); if (givingBack?.parentNode) givingBack.parentNode.insertBefore(section,givingBack);
    const publishedRows=(await loadArticles()).filter((row) => row.category === 'community').slice(0,3);
    const rows=publishedRows.length ? publishedRows : sustainabilityFallbackArticles;
    feed.replaceChildren();
    if (!publishedRows.length) {
      const empty=element('p','sustainability-newsroom-empty');
      const link=element('a','',language === 'zh' ? '暂无更新，查看新闻中心 →' : 'No updates yet. Visit the Newsroom →');
      link.href=language === 'zh' ? 'newsroom-cn.html' : 'newsroom.html';
      empty.appendChild(link); feed.appendChild(empty);
    }
    rows.forEach((row,index) => {
      const card=element('article','sustainability-newsroom-card' + (row.cover_image_url ? '' : ' sustainability-newsroom-card--no-media'));
      if (row.cover_image_url) { const media=element('a','sustainability-newsroom-media'); media.href=articleHref(row.slug); const image=element('img'); image.src=row.cover_image_url; image.alt=local(row,'cover_alt') || local(row,'title'); image.loading=index < 3 ? 'eager' : 'lazy'; media.appendChild(image); card.appendChild(media); }
      const copy=element('div','sustainability-newsroom-copy'); const meta=element('div','sustainability-newsroom-meta'); meta.append(element('span','',labels().community),element('span','','·'),element('span','',countryLabel(row)),element('span','','·'),element('time','',formatDate(newsroomDate(row))));
      const heading=element('h3'); const titleLink=element('a','',local(row,'title')); titleLink.href=articleHref(row.slug); heading.appendChild(titleLink); copy.append(meta,heading);
      const excerpt=local(row,'excerpt'); if (excerpt) copy.appendChild(element('p','',excerpt));
      const read=element('a','sustainability-newsroom-read',language === 'zh' ? '阅读全文 ↗' : 'Read story ↗'); read.href=articleHref(row.slug); copy.appendChild(read); card.appendChild(copy); feed.appendChild(card);
    });
  }
  initArchive(); initArticle(); initSustainabilityStories();
}());
