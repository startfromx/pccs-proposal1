(function () {
  'use strict';
  const client = window.supabase.createClient(window.PCCS_SUPABASE_URL, window.PCCS_SUPABASE_ANON_KEY);
  const state = { articles:[], current:null, language:'en', search:'', year:'all', status:'all', importDraft:null };
  const $ = (selector) => document.querySelector(selector);
  const categoryLabels = { company:'Company News', people:'People', community:'Community & Sustainability', training:'Safety & Training', letters:'Letters & Reports', notice:'Special Announcements' };
  /** TODO: source the complete category list from DB if categories become user-defined. */
  const publicCategoryNames = ['Company News','People','Community & Sustainability','Safety & Training','Letters & Reports','Special Announcements'];
  const regionCodes='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
  const legacyCountryCodes={ group:'GROUP', malaysia:'MY', cambodia:'KH', china:'CN', vietnam:'VN' };
  const regionNames=typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'],{ type:'region' }) : null;
  function normalizeCountry(value) { const text=String(value || '').trim(); return legacyCountryCodes[text.toLowerCase()] || (/^[a-z]{2}$/i.test(text) ? text.toUpperCase() : 'GROUP'); }
  function countryName(value) { const code=normalizeCountry(value); return code === 'GROUP' ? 'Group-wide' : (regionNames?.of(code) || code); }
  function populateCountrySelect() {
    const select=$('#article-country'); if (!select) return; const current=normalizeCountry(select.value); const fragment=document.createDocumentFragment();
    regionCodes.map((code) => ({ code,label:countryName(code) })).sort((a,b) => a.label.localeCompare(b.label,'en')).forEach(({ code,label }) => { const option=document.createElement('option'); option.value=code; option.textContent=label; fragment.appendChild(option); });
    select.appendChild(fragment); select.value=current;
  }
  function showStatus(message, target = $('#status'), tone = 'info') { target.textContent=message; target.dataset.tone=tone; target.hidden=false; clearTimeout(target._timer); target._timer=setTimeout(() => { target.textContent=''; target.hidden=true; delete target.dataset.tone; }, tone === 'error' ? 9000 : 5500); }
  function blank() { return { id:null, slug:'', status:'draft', category:'company', country:'GROUP', event_date:new Date().toISOString().slice(0,10), published_at:new Date().toISOString(), featured:false, cover_image_url:'', cover_alt_en:'', cover_alt_zh:'', title_en:'', title_zh:'', excerpt_en:'', excerpt_zh:'', body_en:[], body_zh:[], seo_title_en:'', seo_title_zh:'', seo_description_en:'', seo_description_zh:'', source_filename:'' }; }
  function slugify(value) { return String(value || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90); }
  function localDateTime(value) { if (!value) return ''; const date=new Date(value); const offset=date.getTimezoneOffset(); return new Date(date.getTime() - offset*60000).toISOString().slice(0,16); }
  function toIso(value) { return value ? new Date(value).toISOString() : null; }
  function titleFor(row) { return row.title_en || row.title_zh || 'Untitled article'; }
  function listingDate(row) { return row.event_date || row.published_at || row.created_at || ''; }
  function eventYear(row) { const match=String(row.event_date || '').match(/^(\d{4})-/); return match ? match[1] : ''; }
  function listingTimestamp(row) { const value=listingDate(row); if (!value) return 0; const dateOnly=/^\d{4}-\d{2}-\d{2}$/.test(value); const timestamp=new Date(dateOnly ? value + 'T12:00:00Z' : value).getTime(); return Number.isNaN(timestamp) ? 0 : timestamp; }
  function formatListingDate(value) { if (!value) return 'Event date not set'; const dateOnly=/^\d{4}-\d{2}-\d{2}$/.test(value); const date=new Date(dateOnly ? value + 'T12:00:00Z' : value); return Number.isNaN(date.getTime()) ? 'Event date not set' : new Intl.DateTimeFormat('en-GB',{ day:'2-digit',month:'short',year:'numeric',timeZone:dateOnly ? 'UTC' : undefined }).format(date); }
  function escapeText(value) { return String(value ?? ''); }
  function grow(textarea) { if (!textarea) return; textarea.style.height='auto'; textarea.style.height=Math.max(textarea.scrollHeight,44) + 'px'; }
  function updateVisualMeta() {
    const category=$('#article-category'); const country=$('#article-country'); const eventDate=$('#article-event-date'); const date=$('#article-date'); const status=$('#article-status');
    const categoryPreview=document.querySelector('[data-editor-category]'); const datePreview=document.querySelector('[data-editor-date]'); const statusPreview=document.querySelector('[data-editor-status]');
    if (categoryPreview) categoryPreview.textContent=(category?.selectedOptions[0]?.textContent || 'Category') + ' · ' + (country?.selectedOptions[0]?.textContent || 'Group-wide');
    if (datePreview) { const value=eventDate?.value ? new Date(eventDate.value + 'T12:00:00Z') : (date?.value ? new Date(date.value) : null); datePreview.textContent=value && !Number.isNaN(value.getTime()) ? new Intl.DateTimeFormat('en-GB',{ day:'2-digit',month:'short',year:'numeric',timeZone:eventDate?.value ? 'UTC' : undefined }).format(value) : 'Event date'; }
    if (statusPreview) { statusPreview.textContent=status?.selectedOptions[0]?.textContent || 'Draft'; statusPreview.dataset.status=status?.value || 'draft'; }
  }
  function updateCoverDimensions() {
    const preview=$('#article-cover-preview'); const output=$('#article-cover-dimensions');
    if (!preview || !output || preview.hidden || !preview.currentSrc || !preview.naturalWidth || !preview.naturalHeight) { if (output) { output.hidden=true; output.textContent=''; delete output.dataset.quality; } return; }
    const width=preview.naturalWidth; const height=preview.naturalHeight; const ratio=width/height; const warnings=[];
    if (width < 1600 || height < 900) warnings.push('below the recommended 1600 × 900 px');
    if (ratio < 1.45 || ratio > 2) warnings.push('grid cards will crop this shape more');
    output.textContent='Current image: ' + width + ' × ' + height + ' px' + (warnings.length ? ' · ' + warnings.join(' · ') : ' · good size and shape');
    output.dataset.quality=warnings.length ? 'warning' : 'good'; output.hidden=false;
  }
  function updateImporterLanguage() { const button=$('#article-docx-apply'); if (button && !button.dataset.busy) button.textContent='Insert into ' + (state.language === 'zh' ? 'Chinese' : 'English') + ' draft'; }
  function cleanDocxText(node) { return String(node?.textContent || '').replace(/\u00a0/g,' ').replace(/[ \t]+\n/g,'\n').replace(/\n[ \t]+/g,'\n').replace(/[ \t]{2,}/g,' ').trim(); }
  function docxBlocksFromHtml(html) {
    const documentNode=new DOMParser().parseFromString(html,'text/html'); const blocks=[]; let title=''; let tableCount=0;
    function imageBlock(image) { if (!image?.src) return; blocks.push({ type:'image', url:'', alt:image.alt || '', caption:'', _dataUri:image.src }); }
    function visit(element) {
      const tag=element.tagName?.toLowerCase(); if (!tag) return;
      if (/^h[1-6]$/.test(tag)) { const text=cleanDocxText(element); if (!text) return; if (tag === 'h1' && !title) title=text; else blocks.push({ type:'heading', content:text }); return; }
      if (tag === 'blockquote') { const text=cleanDocxText(element); if (text) blocks.push({ type:'quote', content:text }); element.querySelectorAll('img').forEach(imageBlock); return; }
      if (tag === 'p') { const text=cleanDocxText(element); if (text) blocks.push({ type:'paragraph', content:text }); element.querySelectorAll('img').forEach(imageBlock); return; }
      if (tag === 'ul' || tag === 'ol') { [...element.children].filter((child) => child.tagName.toLowerCase() === 'li').forEach((item,index) => { const text=cleanDocxText(item); if (text) blocks.push({ type:'paragraph', content:(tag === 'ol' ? (index + 1) + '. ' : '• ') + text }); item.querySelectorAll('img').forEach(imageBlock); }); return; }
      if (tag === 'table') { tableCount+=1; [...element.querySelectorAll('tr')].forEach((row) => { const cells=[...row.querySelectorAll('th,td')].map(cleanDocxText).filter(Boolean); if (cells.length) blocks.push({ type:'paragraph', content:cells.join(' | ') }); }); element.querySelectorAll('img').forEach(imageBlock); return; }
      if (tag === 'img') { imageBlock(element); return; }
      [...element.children].forEach(visit);
    }
    [...documentNode.body.children].forEach(visit); return { title, blocks, tableCount };
  }
  function showImportSummary(file,parsed,messages) {
    const box=$('#article-docx-summary'); box.replaceChildren(); box.hidden=false; box.dataset.state='ready';
    const name=document.createElement('strong'); name.textContent=file.name; const details=document.createElement('span'); const images=parsed.blocks.filter((block) => block.type === 'image').length; details.textContent=parsed.blocks.length + ' content blocks · ' + images + ' embedded image' + (images === 1 ? '' : 's'); box.append(name,details);
    const warnings=(messages || []).map((message) => message.message).filter(Boolean); if (parsed.tableCount) warnings.push(parsed.tableCount + ' table' + (parsed.tableCount === 1 ? ' was' : 's were') + ' converted to editable text rows.');
    if (warnings.length) { const list=document.createElement('ul'); warnings.slice(0,4).forEach((warning) => { const item=document.createElement('li'); item.textContent=warning; list.appendChild(item); }); box.appendChild(list); }
  }
  function resetImporter() { state.importDraft=null; const file=$('#article-docx-file'); const box=$('#article-docx-summary'); const apply=$('#article-docx-apply'); if (file) file.value=''; if (box) { box.hidden=true; box.replaceChildren(); delete box.dataset.state; } if (apply) { apply.disabled=true; delete apply.dataset.busy; updateImporterLanguage(); } }
  async function prepareDocx(file) {
    const box=$('#article-docx-summary'); const apply=$('#article-docx-apply'); state.importDraft=null; apply.disabled=true; box.hidden=false; box.dataset.state='loading'; box.textContent='Reading Word document…';
    try {
      if (!window.mammoth) throw new Error('The Word importer could not load. Refresh the page and try again.');
      if (!/\.docx$/i.test(file.name)) throw new Error('Choose a .docx Word document. Older .doc files are not supported.');
      if (file.size > 25 * 1024 * 1024) throw new Error('This document is larger than 25 MB. Reduce its image sizes and try again.');
      const result=await window.mammoth.convertToHtml({ arrayBuffer:await file.arrayBuffer() },{ convertImage:window.mammoth.images.dataUri, styleMap:["p[style-name='Title'] => h1:fresh"] });
      const parsed=docxBlocksFromHtml(result.value); if (!parsed.title && !parsed.blocks.length) throw new Error('No usable article content was found in this document.');
      state.importDraft={ file, ...parsed, messages:result.messages || [] }; showImportSummary(file,parsed,result.messages); apply.disabled=false; updateImporterLanguage();
    } catch(error) { box.dataset.state='error'; box.textContent=error.message || 'The Word document could not be read.'; }
  }
  async function applyDocxDraft() {
    if (!state.current || !state.importDraft) return; const apply=$('#article-docx-apply'); apply.disabled=true; apply.dataset.busy='true'; apply.textContent='Preparing images…';
    try {
      updateLanguageFromFields(); updateSharedFromFields(); const imported=[]; const slug=state.current.slug || slugify(titleFor(state.current)) || 'imported-article';
      for (const block of state.importDraft.blocks) {
        if (block.type !== 'image') { imported.push({ type:block.type, content:block.content || '' }); continue; }
        const response=await fetch(block._dataUri); const blob=await response.blob(); const url=await uploadWebp(blob,slug); imported.push({ type:'image', url, alt:block.alt || '', caption:block.caption || '' });
      }
      const language=state.language; if (!state.current['title_' + language] && state.importDraft.title) state.current['title_' + language]=state.importDraft.title;
      state.current['body_' + language].push(...imported); state.current.source_filename=state.importDraft.file.name; state.current.status='draft'; state.importDraft=null; $('#article-docx-file').value='';
      renderEditor(); const box=$('#article-docx-summary'); box.hidden=false; box.dataset.state='ready'; box.textContent='Imported into the editable draft. Review the article below, then save when ready.'; showStatus('Word content imported as an unsaved draft. Review it before saving.');
    } catch(error) { const box=$('#article-docx-summary'); box.hidden=false; box.dataset.state='error'; box.textContent='Import failed: ' + (error.message || 'Unable to prepare the document.'); showStatus('Word import failed. Nothing was added to the article.'); }
    finally { apply.disabled=true; delete apply.dataset.busy; updateImporterLanguage(); }
  }
  function archiveCategory(file) {
    const path=String(file.webkitRelativePath || file.name);
    if (/创始人.*荣获|专访/.test(file.name)) return 'people';
    if (/公益慈善与社会责任/.test(path)) return 'community';
    if (/公开信与季度报告/.test(path)) return 'letters';
    if (/安全与培训/.test(path)) return 'training';
    if (/特别公告/.test(path)) return 'notice';
    return 'company';
  }
  function archiveCountry(text) {
    if (/柬埔寨|Kirirom|Koun Kok|Phnom Penh|Wan He Da|\bWHD\b|\bBSSL\b/i.test(text)) return 'KH';
    if (/山东|苏州|震泽|\bSGL\b/i.test(text)) return 'CN';
    if (/马来西亚|BP Mall|Batu Pahat/i.test(text)) return 'MY';
    return 'GROUP';
  }
  function archiveEventDate(file) { const match=file.name.match(/^(\d{4}-\d{2}-\d{2})_/); return match ? match[1] : null; }
  function archiveFallbackTitle(file) { return file.name.replace(/\.docx$/i,'').replace(/^\d{4}-\d{2}-\d{2}_/,'').replace(/_/g,' ').replace(/\s+/g,' ').trim(); }
  function archiveSlug(file,eventDate) { let hash=2166136261; for (const character of file.name) { hash^=character.charCodeAt(0); hash=Math.imul(hash,16777619); } return 'archive-' + (eventDate || 'undated') + '-' + (hash >>> 0).toString(36); }
  async function importArchive() {
    const input=$('#archive-docx-folder'); const button=$('#archive-docx-import'); const progress=$('#archive-docx-progress');
    const files=[...input.files].filter((file) => /\.docx$/i.test(file.name) && !/山东成益诚聘熟练机修/.test(file.name));
    if (!files.length) return;
    if (!window.confirm('Create up to ' + files.length + ' unpublished Chinese drafts?\n\nExisting source filenames will be skipped. Nothing will be published automatically.')) return;
    button.disabled=true; button.textContent='Importing…'; input.disabled=true; progress.hidden=false; progress.dataset.state='working';
    const existing=new Set(state.articles.map((row) => row.source_filename).filter(Boolean)); let imported=0; let skipped=0; const failures=[];
    for (let index=0; index < files.length; index+=1) {
      const file=files[index]; progress.textContent='Processing ' + (index + 1) + ' of ' + files.length + '\n' + file.name + '\n' + imported + ' drafts created · ' + skipped + ' skipped';
      if (existing.has(file.name)) { skipped+=1; continue; }
      try {
        if (file.size > 25 * 1024 * 1024) throw new Error('larger than 25 MB');
        const converted=await window.mammoth.convertToHtml({ arrayBuffer:await file.arrayBuffer() },{ convertImage:window.mammoth.images.dataUri, styleMap:["p[style-name='Title'] => h1:fresh"] });
        const parsed=docxBlocksFromHtml(converted.value); let title=parsed.title || archiveFallbackTitle(file); const blocks=[]; const eventDate=archiveEventDate(file); const slug=archiveSlug(file,eventDate);
        for (const block of parsed.blocks) {
          if (block.type === 'paragraph' && /原文链接|mp\.weixin\.qq\.com/i.test(block.content || '')) continue;
          if (block.type !== 'image') { blocks.push({ type:block.type, content:block.content || '' }); continue; }
          try { const response=await fetch(block._dataUri); const url=await uploadWebp(await response.blob(),slug); blocks.push({ type:'image',url,alt:block.alt || '',caption:block.caption || '' }); }
          catch(error) { failures.push(file.name + ': one embedded image could not be uploaded'); }
        }
        if (!parsed.title && blocks[0] && blocks[0].type !== 'image' && blocks[0].content === title) blocks.shift();
        const searchable=title + ' ' + blocks.filter((block) => block.type !== 'image').map((block) => block.content).join(' ');
        const payload={ slug,status:'draft',category:archiveCategory(file),country:archiveCountry(searchable),event_date:eventDate,published_at:eventDate ? eventDate + 'T00:00:00+08:00' : new Date().toISOString(),featured:false,cover_image_url:null,cover_alt_en:'',cover_alt_zh:'',title_en:'',title_zh:title,excerpt_en:'',excerpt_zh:'',body_en:[],body_zh:blocks,seo_title_en:'',seo_title_zh:'',seo_description_en:'',seo_description_zh:'',source_filename:file.name,updated_at:new Date().toISOString() };
        const result=await client.from('pccs_news_articles').insert(payload).select().single(); if (result.error) throw result.error;
        state.articles.push({ ...blank(), ...result.data, country:normalizeCountry(result.data.country), body_en:[], body_zh:Array.isArray(result.data.body_zh) ? result.data.body_zh : [] }); existing.add(file.name); imported+=1;
      } catch(error) { failures.push(file.name + ': ' + (error.message || 'import failed')); }
    }
    input.disabled=false; input.value=''; button.textContent='Import drafts'; button.disabled=true; progress.dataset.state=failures.length ? 'error' : 'ready'; progress.textContent=imported + ' Chinese drafts created · ' + skipped + ' existing files skipped' + (failures.length ? '\n' + failures.slice(0,8).join('\n') + (failures.length > 8 ? '\n+' + (failures.length - 8) + ' more warnings' : '') : '\nReady for editorial review.'); updateYearFilter(); renderList(); showStatus(imported + ' archive drafts created. Nothing was published.');
  }

  async function load() {
    let result=await client.from('pccs_news_articles').select('*').order('event_date', { ascending:false, nullsFirst:false }).order('published_at', { ascending:false, nullsFirst:false }).order('created_at', { ascending:false });
    if (result.error && /event_date/i.test(result.error.message || '')) result=await client.from('pccs_news_articles').select('*').order('published_at', { ascending:false, nullsFirst:false }).order('created_at', { ascending:false });
    const { data, error }=result;
    if (error) { showStatus('Newsroom table is not ready. Run content/supabase-pccs-newsroom.sql in Supabase first.'); state.articles=[]; updateYearFilter(); renderList(); return; }
    state.articles=(data || []).map((row) => ({ ...blank(), ...row, country:normalizeCountry(row.country), body_en:Array.isArray(row.body_en) ? row.body_en : [], body_zh:Array.isArray(row.body_zh) ? row.body_zh : [] })); updateYearFilter(); renderList();
  }
  async function loadVisibleCategories() {
    const result=await client.from('pccs_settings').select('value').eq('key','newsroom_visible_categories').maybeSingle();
    let selected=publicCategoryNames;
    if (!result.error && result.data?.value) {
      try { const parsed=JSON.parse(result.data.value); if (Array.isArray(parsed) && parsed.length) selected=parsed; } catch { /* Invalid or empty settings safely show every category. */ }
    }
    document.querySelectorAll('#newsroom-visible-categories input[type="checkbox"]').forEach((input) => { input.checked=selected.includes(input.value); });
    if (result.error) showStatus('Category visibility could not be loaded: ' + result.error.message,$('#status'),'error');
  }
  async function saveVisibleCategories() {
    const button=$('#save-visible-categories');
    const selected=[...document.querySelectorAll('#newsroom-visible-categories input[type="checkbox"]:checked')].map((input) => input.value);
    button.disabled=true; button.textContent='Saving…';
    const result=await client.from('pccs_settings').upsert({ key:'newsroom_visible_categories',value:JSON.stringify(selected),description:'Ordered category list shown on the public Newsroom',updated_at:new Date().toISOString() });
    button.disabled=false; button.textContent='Save categories';
    if (result.error) { showStatus('Category visibility save failed: ' + result.error.message,$('#status'),'error'); return false; }
    showStatus(selected.length ? 'Public newsroom categories saved. Publish to update the website.' : 'Empty selection saved. The public safety fallback will show all categories.');
    return true;
  }
  function updateYearFilter() {
    const select=$('#article-year-filter'); if (!select) return;
    const years=[...new Set(state.articles.map(eventYear).filter(Boolean))].sort((a,b) => Number(b)-Number(a));
    if (state.year !== 'all' && !years.includes(state.year)) state.year='all';
    select.replaceChildren(); const all=document.createElement('option'); all.value='all'; all.textContent='All years'; select.appendChild(all);
    years.forEach((year) => { const option=document.createElement('option'); option.value=year; option.textContent=year; select.appendChild(option); }); select.value=state.year;
  }
  function renderList() {
    const list=$('#article-list'); list.replaceChildren();
    const needle=state.search.toLowerCase();
    const rows=state.articles.filter((row) => (state.year === 'all' || eventYear(row) === state.year) && (state.status === 'all' || row.status === state.status) && (!needle || (row.title_en + ' ' + row.title_zh).toLowerCase().includes(needle))).sort((a,b) => listingTimestamp(b)-listingTimestamp(a) || String(b.published_at || '').localeCompare(String(a.published_at || '')) || String(b.created_at || '').localeCompare(String(a.created_at || '')));
    if (!rows.length) { const empty=document.createElement('p'); empty.className='empty-state'; empty.textContent=state.articles.length ? 'No articles match these filters.' : 'No articles yet. Create the first article above.'; list.appendChild(empty); return; }
    rows.forEach((row) => {
      const item=document.createElement('article'); item.className='newsroom-admin-row'; item.tabIndex=0;
      const image=document.createElement('img'); image.className='newsroom-admin-thumb'; image.alt=''; if (row.cover_image_url) image.src=row.cover_image_url;
      const copy=document.createElement('div'); copy.className='newsroom-admin-copy'; const strong=document.createElement('strong'); strong.textContent=titleFor(row); const secondary=document.createElement('span'); secondary.textContent=row.title_en && row.title_zh ? 'English + 中文' : row.title_zh ? '中文 only' : 'English only'; const mobileDate=document.createElement('span'); mobileDate.className='newsroom-admin-mobile-date'; mobileDate.textContent='Event · ' + formatListingDate(row.event_date); copy.append(strong,secondary,mobileDate);
      const meta=document.createElement('div'); meta.className='newsroom-admin-meta'; const classification=document.createElement('span'); classification.textContent=(categoryLabels[row.category] || row.category) + ' · ' + countryName(row.country); const eventDate=document.createElement('time'); eventDate.className='newsroom-admin-event-date'; eventDate.dateTime=row.event_date || ''; eventDate.textContent='Event · ' + formatListingDate(row.event_date); meta.append(classification,eventDate);
      const status=document.createElement('span'); status.className='newsroom-status'; status.dataset.status=row.status; status.textContent=row.status;
      const arrow=document.createElement('span'); arrow.textContent='→';
      item.append(image,copy,meta,status,arrow); const open=() => openEditor(row); item.addEventListener('click',open); item.addEventListener('keydown',(event) => { if (event.key === 'Enter') open(); }); list.appendChild(item);
    });
  }
  function openEditor(article) {
    state.current=structuredClone(article || blank()); state.language='en'; resetImporter();
    $('#newsroom-list-view').hidden=true; $('#newsroom-editor-view').hidden=false; $('#breadcrumb-label').textContent=article?.id ? 'Edit article' : 'New article';
    document.querySelectorAll('[data-language]').forEach((button) => button.classList.toggle('is-active',button.dataset.language==='en'));
    renderEditor(); window.scrollTo({ top:0, behavior:'smooth' });
  }
  function closeEditor() { state.current=null; resetImporter(); $('#newsroom-editor-view').hidden=true; $('#newsroom-list-view').hidden=false; $('#breadcrumb-label').textContent='Newsroom'; renderList(); }
  function updateSharedFromFields() {
    const row=state.current; if (!row) return;
    row.status=$('#article-status').value; row.category=$('#article-category').value; row.country=normalizeCountry($('#article-country').value); row.event_date=$('#article-event-date').value || null; row.published_at=toIso($('#article-date').value); row.slug=slugify($('#article-slug').value); row.featured=$('#article-featured').checked; row.cover_image_url=$('#article-cover-url').value.trim(); row.source_filename=$('#article-source').value.trim();
  }
  function updateLanguageFromFields() {
    const row=state.current; if (!row) return; const language=state.language;
    row['title_' + language]=$('#article-title').value.trim(); row['excerpt_' + language]=$('#article-excerpt').value.trim(); row['cover_alt_' + language]=$('#article-cover-alt').value.trim(); row['seo_title_' + language]=$('#article-seo-title').value.trim(); row['seo_description_' + language]=$('#article-seo-description').value.trim();
  }
  function languageName(language) { return language === 'zh' ? '中文' : 'English'; }
  function hasLanguageContent(row,language) {
    return Boolean(row && (row['title_' + language] || row['excerpt_' + language] || row['cover_alt_' + language] || row['seo_title_' + language] || row['seo_description_' + language] || row['body_' + language]?.length));
  }
  function updateDuplicateLanguageButton() {
    const button=$('#duplicate-language-button'); if (!button) return; const source=state.language; const target=source === 'en' ? 'zh' : 'en';
    button.textContent='Copy ' + languageName(source) + ' → ' + languageName(target); button.disabled=!hasLanguageContent(state.current,source);
  }
  function duplicateLanguage() {
    const row=state.current; if (!row) return; updateLanguageFromFields(); updateSharedFromFields();
    const source=state.language; const target=source === 'en' ? 'zh' : 'en';
    if (!hasLanguageContent(row,source)) { showStatus('Add content before copying this language.',$('#status'),'error'); updateDuplicateLanguageButton(); return; }
    if (hasLanguageContent(row,target) && !window.confirm('Replace the existing ' + languageName(target) + ' version with the current ' + languageName(source) + ' content?')) return;
    ['title','excerpt','cover_alt','seo_title','seo_description'].forEach((field) => { row[field + '_' + target]=row[field + '_' + source] || ''; });
    row['body_' + target]=structuredClone(row['body_' + source] || []); state.language=target;
    document.querySelectorAll('[data-language]').forEach((button) => button.classList.toggle('is-active',button.dataset.language===target));
    renderEditor(); showStatus(languageName(source) + ' copied to ' + languageName(target) + '. Review the copy, then save the article.');
  }
  function renderEditor() {
    const row=state.current; if (!row) return; const language=state.language;
    $('#editor-heading').textContent=titleFor(row); $('#article-status').value=row.status; $('#article-category').value=row.category; $('#article-country').value=normalizeCountry(row.country); $('#article-event-date').value=row.event_date || ''; $('#article-date').value=localDateTime(row.published_at); $('#article-slug').value=row.slug; $('#article-featured').checked=Boolean(row.featured); $('#article-cover-url').value=row.cover_image_url || ''; $('#article-source').value=row.source_filename || '';
    const deleteButton=$('#delete-article-button'); deleteButton.hidden=!row.id; deleteButton.disabled=false; deleteButton.textContent='Delete permanently';
    const preview=$('#article-cover-preview'); preview.src=row.cover_image_url || ''; preview.hidden=!row.cover_image_url; updateCoverDimensions();
    $('#article-title-label').textContent=language === 'zh' ? '中文标题' : 'English title'; $('#article-excerpt-label').textContent=language === 'zh' ? '中文简介' : 'English introduction'; $('#article-cover-alt-label').textContent=language === 'zh' ? '中文无障碍图片说明（替代文字）' : 'English accessibility description (alt text)'; $('#article-body-label').textContent=language === 'zh' ? '中文文章内容' : 'ENGLISH ARTICLE CONTENT';
    $('#article-title').value=row['title_' + language] || ''; $('#article-excerpt').value=row['excerpt_' + language] || ''; $('#article-cover-alt').value=row['cover_alt_' + language] || ''; $('#article-seo-title').value=row['seo_title_' + language] || ''; $('#article-seo-description').value=row['seo_description_' + language] || ''; updateVisualMeta(); updateImporterLanguage(); updateDuplicateLanguageButton(); grow($('#article-title')); grow($('#article-excerpt')); renderBlocks();
  }
  function blockButton(label,title,className='') { const button=document.createElement('button'); button.type='button'; button.textContent=label; button.title=title; button.className=className; return button; }
  function renderBlocks() {
    const list=$('#article-blocks'); list.replaceChildren(); const blocks=state.current['body_' + state.language];
    if (!blocks.length) { const empty=document.createElement('p'); empty.className='empty-state'; empty.textContent='Add a paragraph, heading, image or quote to begin.'; list.appendChild(empty); return; }
    blocks.forEach((block,index) => {
      const item=document.createElement('article'); item.className='newsroom-block newsroom-block--' + block.type; const type=document.createElement('div'); type.className='newsroom-block-type'; type.textContent=block.type === 'heading' ? 'Section heading' : block.type;
      const main=document.createElement('div'); main.className='newsroom-block-main';
      if (block.type === 'image') {
        const imageWrap=document.createElement('div'); imageWrap.className='newsroom-block-image'; const image=document.createElement('img'); image.alt=''; if (block.url) image.src=block.url;
        const fields=document.createElement('div'); fields.className='newsroom-block-main'; const file=document.createElement('input'); file.type='file'; file.accept='image/*'; const url=document.createElement('input'); url.type='url'; url.placeholder='Image URL'; url.value=escapeText(block.url); const alt=document.createElement('input'); alt.placeholder='Image description'; alt.value=escapeText(block.alt); const caption=document.createElement('input'); caption.placeholder='Caption (optional)'; caption.value=escapeText(block.caption);
        file.addEventListener('change',async () => { if (!file.files[0]) return; try { block.url=await uploadWebp(file.files[0],state.current.slug || slugify(titleFor(state.current)) || 'article'); renderBlocks(); showStatus('Image uploaded. Save the article to keep this block.'); } catch(error) { showStatus('Image upload failed: ' + error.message); } });
        url.addEventListener('input',() => { block.url=url.value.trim(); }); alt.addEventListener('input',() => { block.alt=alt.value; }); caption.addEventListener('input',() => { block.caption=caption.value; }); fields.append(file,url,alt,caption); imageWrap.append(image,fields); main.appendChild(imageWrap);
      } else {
        const textarea=document.createElement('textarea'); textarea.rows=block.type === 'heading' ? 2 : 5; textarea.placeholder=block.type === 'quote' ? 'Type the quotation as readers will see it' : block.type === 'heading' ? 'Add a section heading' : 'Write the article paragraph'; textarea.value=escapeText(block.content); textarea.addEventListener('input',() => { block.content=textarea.value; grow(textarea); }); main.appendChild(textarea); requestAnimationFrame(() => grow(textarea));
      }
      const actions=document.createElement('div'); actions.className='newsroom-block-actions'; const up=blockButton('↑','Move up'); const down=blockButton('↓','Move down'); const duplicate=blockButton('⧉','Duplicate'); const remove=blockButton('×','Remove','delete'); up.disabled=index===0; down.disabled=index===blocks.length-1;
      up.addEventListener('click',() => moveBlock(index,-1)); down.addEventListener('click',() => moveBlock(index,1)); duplicate.addEventListener('click',() => { blocks.splice(index+1,0,structuredClone(block)); renderBlocks(); }); remove.addEventListener('click',() => { blocks.splice(index,1); renderBlocks(); }); actions.append(up,down,duplicate,remove); item.append(type,main,actions); list.appendChild(item);
    });
  }
  function moveBlock(index,delta) { const blocks=state.current['body_' + state.language]; const target=index+delta; if (target < 0 || target >= blocks.length) return; [blocks[index],blocks[target]]=[blocks[target],blocks[index]]; renderBlocks(); }
  function addBlock(type) { const block=type === 'image' ? { type:'image',url:'',alt:'',caption:'' } : { type,content:'' }; state.current['body_' + state.language].push(block); renderBlocks(); }
  async function uploadWebp(file,slug) {
    const bitmap=await createImageBitmap(file); const scale=Math.min(1,2200/bitmap.width); const canvas=document.createElement('canvas'); canvas.width=Math.round(bitmap.width*scale); canvas.height=Math.round(bitmap.height*scale); canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height); bitmap.close?.(); const blob=await new Promise((resolve) => canvas.toBlob(resolve,'image/webp',.86));
    const path='newsroom/' + (slug || 'article') + '/' + Date.now() + '.webp'; const result=await client.storage.from('pccs-media').upload(path,blob,{ contentType:'image/webp', upsert:false }); if (result.error) throw result.error; return client.storage.from('pccs-media').getPublicUrl(path).data.publicUrl;
  }
  function validate(row) {
    if (!row.title_en && !row.title_zh) return 'Add at least one article title.';
    if (!row.slug) return 'Add an English title or URL slug.';
    if (row.status === 'published' && !row.event_date) return 'Published articles require an event date.';
    if (row.status === 'published' && !row.published_at) return 'Published articles require a publication date.';
    if (row.status === 'published' && !(row.body_en.length || row.body_zh.length)) return 'Published articles require article content.';
    return '';
  }
  async function save() {
    updateLanguageFromFields(); updateSharedFromFields(); const row=state.current;
    if (!row.slug) { row.slug=slugify(row.title_en) || 'article-' + Date.now(); $('#article-slug').value=row.slug; }
    const issue=validate(row); if (issue) { showStatus(issue,$('#status'),'error'); return false; }
    const payload={ slug:row.slug,status:row.status,category:row.category,country:normalizeCountry(row.country),event_date:row.event_date || null,published_at:row.published_at,featured:Boolean(row.featured),cover_image_url:row.cover_image_url || null,cover_alt_en:row.cover_alt_en || '',cover_alt_zh:row.cover_alt_zh || '',title_en:row.title_en || '',title_zh:row.title_zh || '',excerpt_en:row.excerpt_en || '',excerpt_zh:row.excerpt_zh || '',body_en:row.body_en || [],body_zh:row.body_zh || [],seo_title_en:row.seo_title_en || '',seo_title_zh:row.seo_title_zh || '',seo_description_en:row.seo_description_en || '',seo_description_zh:row.seo_description_zh || '',source_filename:row.source_filename || null,updated_at:new Date().toISOString() }; if (row.id) payload.id=row.id;
    const button=$('#save-article-button'); button.disabled=true; button.textContent='Saving…'; const result=await client.from('pccs_news_articles').upsert(payload).select().single(); button.disabled=false; button.textContent='Save article'; if (result.error) { showStatus('Save failed: ' + result.error.message,$('#status'),'error'); return false; }
    state.current={ ...blank(), ...result.data, body_en:Array.isArray(result.data.body_en) ? result.data.body_en : [], body_zh:Array.isArray(result.data.body_zh) ? result.data.body_zh : [] }; const index=state.articles.findIndex((item) => item.id === state.current.id); if (index >= 0) state.articles[index]=structuredClone(state.current); else state.articles.unshift(structuredClone(state.current)); updateYearFilter(); renderEditor(); showStatus('Article saved to Supabase.'); return true;
  }
  async function preview() { const saved=await save(); if (!saved) return; const page=state.language === 'zh' ? '../pages/article-cn.html' : '../pages/article.html'; window.open(page + '?slug=' + encodeURIComponent(state.current.slug) + '&preview=1','_blank','noopener'); }
  async function archive() { if (!state.current) return; state.current.status='archived'; $('#article-status').value='archived'; await save(); }
  async function deleteArticle() {
    const row=state.current; if (!row?.id) return;
    const confirmed=window.confirm('Permanently delete “' + titleFor(row) + '”?\n\nThis removes the newsroom listing and cannot be undone. Uploaded images will be kept.');
    if (!confirmed) return;
    const button=$('#delete-article-button'); button.disabled=true; button.textContent='Deleting…';
    const result=await client.from('pccs_news_articles').delete().eq('id',row.id);
    if (result.error) { button.disabled=false; button.textContent='Delete permanently'; showStatus('Delete failed: ' + result.error.message,$('#status'),'error'); return; }
    state.articles=state.articles.filter((article) => article.id !== row.id); updateYearFilter(); closeEditor(); showStatus('Article listing deleted. Uploaded images were kept.');
  }

  function showAdmin(user) { $('#auth-screen').hidden=true; $('#auth-screen').style.display='none'; $('#admin-app').hidden=false; $('#admin-app').style.display=''; $('#user-email').textContent=user.email || 'Admin'; load(); loadVisibleCategories(); }
  populateCountrySelect();
  $('#login-form').addEventListener('submit',async (event) => { event.preventDefault(); const result=await client.auth.signInWithPassword({ email:$('#login-email').value,password:$('#login-password').value }); if (result.error) showStatus(result.error.message,$('#login-status')); else showAdmin(result.data.user); });
  $('#logout-button').addEventListener('click',async () => { await client.auth.signOut(); location.reload(); });
  $('#new-article-button').addEventListener('click',() => openEditor(blank())); $('#reload-button').addEventListener('click',load); $('#back-button').addEventListener('click',closeEditor);
  $('#save-visible-categories').addEventListener('click',saveVisibleCategories);
  $('#archive-docx-folder').addEventListener('change',() => { const files=[...$('#archive-docx-folder').files].filter((file) => /\.docx$/i.test(file.name)); const skipped=files.filter((file) => /山东成益诚聘熟练机修/.test(file.name)).length; const button=$('#archive-docx-import'); button.disabled=!files.length; button.textContent=files.length ? 'Import ' + (files.length - skipped) + ' drafts' : 'Import drafts'; const progress=$('#archive-docx-progress'); progress.hidden=!files.length; if (files.length) { progress.dataset.state='ready'; progress.textContent=files.length + ' Word files selected' + (skipped ? ' · ' + skipped + ' vacancy will be skipped' : ''); } });
  $('#archive-docx-import').addEventListener('click',importArchive);
  $('#article-search').addEventListener('input',(event) => { state.search=event.target.value.trim(); renderList(); }); $('#article-year-filter').addEventListener('change',(event) => { state.year=event.target.value; renderList(); }); $('#article-status-filter').addEventListener('change',(event) => { state.status=event.target.value; renderList(); });
  document.querySelectorAll('[data-language]').forEach((button) => button.addEventListener('click',() => { updateLanguageFromFields(); updateSharedFromFields(); state.language=button.dataset.language; document.querySelectorAll('[data-language]').forEach((item) => item.classList.toggle('is-active',item===button)); renderEditor(); }));
  $('#duplicate-language-button').addEventListener('click',duplicateLanguage);
  document.querySelectorAll('[data-add-block]').forEach((button) => button.addEventListener('click',() => addBlock(button.dataset.addBlock)));
  $('#article-title').addEventListener('input',() => { grow($('#article-title')); updateLanguageFromFields(); updateDuplicateLanguageButton(); if (!state.current.id && state.language === 'en' && !$('#article-slug').value) $('#article-slug').value=slugify($('#article-title').value); });
  $('#article-excerpt').addEventListener('input',() => { grow($('#article-excerpt')); updateLanguageFromFields(); updateDuplicateLanguageButton(); });
  window.addEventListener('resize',() => { grow($('#article-title')); grow($('#article-excerpt')); document.querySelectorAll('.newsroom-block textarea').forEach(grow); });
  $('#article-category').addEventListener('change',updateVisualMeta); $('#article-country').addEventListener('change',updateVisualMeta); $('#article-event-date').addEventListener('input',updateVisualMeta); $('#article-date').addEventListener('input',updateVisualMeta); $('#article-status').addEventListener('change',updateVisualMeta);
  $('#article-docx-file').addEventListener('change',() => { const file=$('#article-docx-file').files[0]; if (file) prepareDocx(file); }); $('#article-docx-apply').addEventListener('click',applyDocxDraft);
  $('#article-cover-preview').addEventListener('load',updateCoverDimensions); $('#article-cover-preview').addEventListener('error',updateCoverDimensions);
  $('#article-cover-url').addEventListener('input',() => { const value=$('#article-cover-url').value.trim(); const preview=$('#article-cover-preview'); preview.src=value; preview.hidden=!value; updateCoverDimensions(); });
  $('#article-cover-file').addEventListener('change',async () => { const file=$('#article-cover-file').files[0]; if (!file) return; try { updateLanguageFromFields(); updateSharedFromFields(); const url=await uploadWebp(file,state.current.slug || slugify(titleFor(state.current)) || 'article'); state.current.cover_image_url=url; $('#article-cover-url').value=url; $('#article-cover-preview').src=url; $('#article-cover-preview').hidden=false; showStatus('Cover uploaded. Save the article to keep it.'); } catch(error) { showStatus('Cover upload failed: ' + error.message); } });
  $('#save-article-button').addEventListener('click',save); $('#save-article-button-bottom').addEventListener('click',save); $('#preview-button').addEventListener('click',preview); $('#preview-button-bottom').addEventListener('click',preview); $('#archive-button').addEventListener('click',archive); $('#delete-article-button').addEventListener('click',deleteArticle);
  window.PCCS_ADMIN_SAVE = async () => {
    if (!$('#newsroom-editor-view').hidden && state.current) return save();
    return saveVisibleCategories();
  };
  client.auth.getSession().then(({ data }) => { if (data.session) showAdmin(data.session.user); });
}());
