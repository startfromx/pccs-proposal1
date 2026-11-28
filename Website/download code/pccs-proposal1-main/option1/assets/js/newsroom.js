(function () {
  'use strict';
  if (!window.supabase || !window.PCCS_SUPABASE_URL) return;
  const client = window.PCCS_SUPABASE_CLIENT || (window.PCCS_SUPABASE_CLIENT = window.supabase.createClient(window.PCCS_SUPABASE_URL, window.PCCS_SUPABASE_ANON_KEY));
  const language = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
  const params = new URLSearchParams(window.location.search);
  const demoMode = params.get('demo') === '1';
  const categoryLabels = {
    en: { all:'All', company:'Company', people:'People', community:'Community', training:'Safety & Training', letters:'Letters', notice:'Notices' },
    zh: { all:'全部', company:'集团动态', people:'人物', community:'公益与社会责任', training:'安全与培训', letters:'公开信', notice:'特别公告' }
  };
  const demoArticles = [
    {
      slug:'founder-humanitarian-service-award', category:'people', published_at:'2026-07-20T00:00:00+08:00', featured:true,
      cover_image_url:'../images/group/manifesto.webp',
      title_en:'A lifetime of service, recognised.', title_zh:'喜报：集团创始人获国际扶轮人道服务卓越奖',
      excerpt_en:'A preview article demonstrating how PCCS people stories can live in the new editorial feed.', excerpt_zh:'以新闻流形式呈现 PCCS 人物故事的版面预览。',
      body_en:[{type:'paragraph',content:'This preview demonstrates the rhythm of a PCCS Newsroom article. Final copy will come from the approved source document.'},{type:'image',url:'../images/group/manifesto.webp',alt:'PCCS team at work',caption:''},{type:'paragraph',content:'Historical articles will be imported as drafts for editorial review before publication.'}],
      body_zh:[{type:'paragraph',content:'此预览用于展示 PCCS 新闻文章的阅读节奏。最终内容将以审核通过的源文件为准。'},{type:'image',url:'../images/group/manifesto.webp',alt:'PCCS 团队工作场景',caption:''},{type:'paragraph',content:'历史文章将先导入为草稿，经审核后再发布。'}]
    },
    {
      slug:'ai-pm-spring-workshop', category:'training', published_at:'2026-03-16T00:00:00+08:00', featured:false,
      cover_image_url:'../images/careers-development.webp',
      title_en:'Learning what comes next.', title_zh:'智启新程：PCCS 春季营 AI + PM 工作坊',
      excerpt_en:'Training, practical learning and the people building capability across the Group.', excerpt_zh:'记录集团团队通过培训与实践持续提升能力。', body_en:[], body_zh:[]
    },
    {
      slug:'community-care-kirirom-school', category:'community', published_at:'2025-09-16T00:00:00+08:00', featured:false,
      cover_image_url:'../images/community/community-youth-concept.webp',
      title_en:'Lighting the way for a school community.', title_zh:'PCCS 柬埔寨慈善活动：为 Kirirom 小学点亮未来',
      excerpt_en:'A community story from the teams and places around PCCS.', excerpt_zh:'来自 PCCS 团队与所在社区的公益故事。', body_en:[], body_zh:[]
    },
    {
      slug:'environmental-responsibility-in-action', category:'community', published_at:'2024-11-27T00:00:00+08:00', featured:false,
      cover_image_url:'../images/sustainability/sustainability-recycling-volunteers.webp',
      title_en:'Responsibility, put into action.', title_zh:'PCCS 柬埔寨在行动：用行动诠释环保责任',
      excerpt_en:'Practical environmental action across the communities where PCCS operates.', excerpt_zh:'记录 PCCS 运营所在地社区的环保实践。', body_en:[], body_zh:[]
    }
  ];

  function local(row, field) { return String(row[field + '_' + language] || row[field + '_en'] || row[field + '_zh'] || '').trim(); }
  function labels() { return categoryLabels[language]; }
  function formatDate(value) {
    if (!value) return '';
    return new Intl.DateTimeFormat(language === 'zh' ? 'zh-CN' : 'en-GB', { day:'2-digit', month:language === 'zh' ? '2-digit' : 'short', year:'numeric' }).format(new Date(value));
  }
  function articleHref(slug) { return (language === 'zh' ? 'article-cn.html' : 'article.html') + '?slug=' + encodeURIComponent(slug) + (demoMode ? '&demo=1' : ''); }
  function updateLanguageLinks(slug) {
    const suffix = slug ? '?slug=' + encodeURIComponent(slug) + (demoMode ? '&demo=1' : '') : (demoMode ? '?demo=1' : '');
    document.querySelectorAll('.lang-btn[data-lang="en"]').forEach((link) => { if (/article|newsroom/.test(location.pathname)) link.href = (slug ? 'article.html' : 'newsroom.html') + suffix; });
    document.querySelectorAll('.lang-btn[data-lang="cn"]').forEach((link) => { if (/article|newsroom/.test(location.pathname)) link.href = (slug ? 'article-cn.html' : 'newsroom-cn.html') + suffix; });
  }
  function element(name, className, text) { const node = document.createElement(name); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }

  async function loadArticles() {
    if (demoMode) return demoArticles;
    const { data, error } = await client.from('pccs_news_articles').select('*').eq('status','published').lte('published_at', new Date().toISOString()).order('featured', { ascending:false }).order('published_at', { ascending:false });
    if (error) return [];
    return (data || []).filter((row) => local(row, 'title'));
  }

  async function initArchive() {
    const feed = document.querySelector('[data-newsroom-feed]');
    if (!feed) return;
    updateLanguageLinks('');
    const allArticles = await loadArticles();
    let storedView = 'list';
    try { storedView = localStorage.getItem('pccs-newsroom-view') === 'grid' ? 'grid' : 'list'; } catch (error) { storedView = 'list'; }
    const state = { category:'all', year:'all', search:'', visible:8, view:storedView };
    const years = [...new Set(allArticles.map((row) => row.published_at && new Date(row.published_at).getFullYear()).filter(Boolean))].sort((a,b) => b-a);
    const yearSelect = document.querySelector('[data-newsroom-year]');
    years.forEach((year) => { const option = document.createElement('option'); option.value=String(year); option.textContent=String(year); yearSelect?.appendChild(option); });
    function filtered() {
      const needle = state.search.toLocaleLowerCase();
      return allArticles.filter((row) => (state.category === 'all' || row.category === state.category) && (state.year === 'all' || String(new Date(row.published_at).getFullYear()) === state.year) && (!needle || (local(row,'title') + ' ' + local(row,'excerpt')).toLocaleLowerCase().includes(needle)));
    }
    function applyView() {
      feed.classList.toggle('is-grid', state.view === 'grid');
      document.querySelectorAll('[data-newsroom-view]').forEach((button) => {
        const active = button.dataset.newsroomView === state.view;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed',String(active));
      });
    }
    function render() {
      const rows = filtered(); feed.replaceChildren();
      rows.slice(0,state.visible).forEach((row,index) => {
        const article = element('article','newsroom-entry');
        const copy = element('div','newsroom-entry-copy');
        const meta = element('div','newsroom-entry-meta'); meta.append(element('span','newsroom-entry-category',labels()[row.category] || row.category), element('span','newsroom-entry-separator','·'), element('time','',formatDate(row.published_at)));
        const title = element('h2','newsroom-entry-title'); const titleLink = element('a','',local(row,'title')); titleLink.href=articleHref(row.slug); title.appendChild(titleLink);
        const excerpt = element('p','newsroom-entry-excerpt',local(row,'excerpt'));
        const read = element('a','newsroom-entry-link',language === 'zh' ? '阅读全文 ↗' : 'Read story ↗'); read.href=articleHref(row.slug);
        copy.append(meta,title); article.appendChild(copy);
        if (row.cover_image_url) { const media=element('a','newsroom-entry-media'); media.href=articleHref(row.slug); const image=element('img'); image.src=row.cover_image_url; image.alt=local(row,'cover_alt') || local(row,'title'); image.loading=index < 2 ? 'eager' : 'lazy'; media.appendChild(image); article.appendChild(media); }
        if (excerpt.textContent) article.appendChild(excerpt);
        article.appendChild(read);
        feed.appendChild(article);
      });
      const empty = document.querySelector('[data-newsroom-empty]'); if (empty) empty.hidden = rows.length > 0;
      const more = document.querySelector('[data-newsroom-more]'); if (more) more.hidden = state.visible >= rows.length;
    }
    document.querySelectorAll('[data-newsroom-category]').forEach((button) => button.addEventListener('click', () => { state.category=button.dataset.newsroomCategory; state.visible=8; document.querySelectorAll('[data-newsroom-category]').forEach((item) => item.classList.toggle('is-active', item === button)); render(); }));
    document.querySelector('[data-newsroom-search]')?.addEventListener('input', (event) => { state.search=event.target.value.trim(); state.visible=8; render(); });
    yearSelect?.addEventListener('change', (event) => { state.year=event.target.value; state.visible=8; render(); });
    document.querySelector('[data-newsroom-more]')?.addEventListener('click', () => { state.visible += 8; render(); });
    document.querySelectorAll('[data-newsroom-view]').forEach((button) => button.addEventListener('click', () => {
      state.view=button.dataset.newsroomView === 'grid' ? 'grid' : 'list';
      try { localStorage.setItem('pccs-newsroom-view',state.view); } catch (error) { /* Continue without persistence. */ }
      applyView();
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
      let query = client.from('pccs_news_articles').select('*').eq('slug',slug);
      if (params.get('preview') !== '1') query = query.eq('status','published').lte('published_at',new Date().toISOString());
      const result = await query.maybeSingle(); if (!result.error) row=result.data;
    }
    if (!row || !local(row,'title')) { document.querySelector('[data-article-content]').hidden=true; document.querySelector('[data-article-error]').hidden=false; return; }
    document.querySelector('[data-article-category]').textContent=labels()[row.category] || row.category;
    document.querySelector('[data-article-date]').textContent=formatDate(row.published_at);
    document.querySelector('[data-article-title]').textContent=local(row,'title');
    const excerpt=local(row,'excerpt'); const excerptNode=document.querySelector('[data-article-excerpt]'); excerptNode.textContent=excerpt; excerptNode.hidden=!excerpt;
    const cover=document.querySelector('[data-article-cover]'); if (row.cover_image_url) { cover.src=row.cover_image_url; cover.alt=local(row,'cover_alt') || local(row,'title'); } else cover.parentElement.hidden=true;
    const blocks=Array.isArray(row['body_' + language]) ? row['body_' + language] : [];
    body.replaceChildren(...blocks.map(renderBlock).filter(Boolean));
    const title=local(row,'seo_title') || local(row,'title') + ' — PCCS Group'; document.title=title;
    const description=local(row,'seo_description') || excerpt; if (description) document.querySelector('meta[name="description"]')?.setAttribute('content',description);
  }
  initArchive(); initArticle();
}());
