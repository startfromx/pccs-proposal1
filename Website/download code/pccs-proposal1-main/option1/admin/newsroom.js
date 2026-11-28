(function () {
  'use strict';
  const client = window.supabase.createClient(window.PCCS_SUPABASE_URL, window.PCCS_SUPABASE_ANON_KEY);
  const state = { articles:[], current:null, language:'en', search:'', status:'all' };
  const $ = (selector) => document.querySelector(selector);
  const categoryLabels = { company:'Company', people:'People', community:'Community', training:'Safety & Training', letters:'Letters', notice:'Notice' };
  function showStatus(message, target = $('#status')) { target.textContent=message; clearTimeout(target._timer); target._timer=setTimeout(() => { target.textContent=''; }, 5500); }
  function blank() { return { id:null, slug:'', status:'draft', category:'company', published_at:new Date().toISOString(), featured:false, cover_image_url:'', cover_alt_en:'', cover_alt_zh:'', title_en:'', title_zh:'', excerpt_en:'', excerpt_zh:'', body_en:[], body_zh:[], seo_title_en:'', seo_title_zh:'', seo_description_en:'', seo_description_zh:'', source_filename:'' }; }
  function slugify(value) { return String(value || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90); }
  function localDateTime(value) { if (!value) return ''; const date=new Date(value); const offset=date.getTimezoneOffset(); return new Date(date.getTime() - offset*60000).toISOString().slice(0,16); }
  function toIso(value) { return value ? new Date(value).toISOString() : null; }
  function titleFor(row) { return row.title_en || row.title_zh || 'Untitled article'; }
  function escapeText(value) { return String(value ?? ''); }

  async function load() {
    const { data, error } = await client.from('pccs_news_articles').select('*').order('published_at', { ascending:false, nullsFirst:false }).order('created_at', { ascending:false });
    if (error) { showStatus('Newsroom table is not ready. Run content/supabase-pccs-newsroom.sql in Supabase first.'); state.articles=[]; renderList(); return; }
    state.articles=(data || []).map((row) => ({ ...blank(), ...row, body_en:Array.isArray(row.body_en) ? row.body_en : [], body_zh:Array.isArray(row.body_zh) ? row.body_zh : [] })); renderList();
  }
  function renderList() {
    const list=$('#article-list'); list.replaceChildren();
    const needle=state.search.toLowerCase();
    const rows=state.articles.filter((row) => (state.status === 'all' || row.status === state.status) && (!needle || (row.title_en + ' ' + row.title_zh).toLowerCase().includes(needle)));
    if (!rows.length) { const empty=document.createElement('p'); empty.className='empty-state'; empty.textContent=state.articles.length ? 'No articles match these filters.' : 'No articles yet. Create the first article above.'; list.appendChild(empty); return; }
    rows.forEach((row) => {
      const item=document.createElement('article'); item.className='newsroom-admin-row'; item.tabIndex=0;
      const image=document.createElement('img'); image.className='newsroom-admin-thumb'; image.alt=''; if (row.cover_image_url) image.src=row.cover_image_url;
      const copy=document.createElement('div'); copy.className='newsroom-admin-copy'; const strong=document.createElement('strong'); strong.textContent=titleFor(row); const secondary=document.createElement('span'); secondary.textContent=row.title_en && row.title_zh ? 'English + 中文' : row.title_zh ? '中文 only' : 'English only'; copy.append(strong,secondary);
      const meta=document.createElement('div'); meta.className='newsroom-admin-meta'; meta.textContent=categoryLabels[row.category] || row.category;
      const status=document.createElement('span'); status.className='newsroom-status'; status.dataset.status=row.status; status.textContent=row.status;
      const arrow=document.createElement('span'); arrow.textContent='→';
      item.append(image,copy,meta,status,arrow); const open=() => openEditor(row); item.addEventListener('click',open); item.addEventListener('keydown',(event) => { if (event.key === 'Enter') open(); }); list.appendChild(item);
    });
  }
  function openEditor(article) {
    state.current=structuredClone(article || blank()); state.language='en';
    $('#newsroom-list-view').hidden=true; $('#newsroom-editor-view').hidden=false; $('#breadcrumb-label').textContent=article?.id ? 'Edit article' : 'New article';
    document.querySelectorAll('[data-language]').forEach((button) => button.classList.toggle('is-active',button.dataset.language==='en'));
    renderEditor(); window.scrollTo({ top:0, behavior:'smooth' });
  }
  function closeEditor() { state.current=null; $('#newsroom-editor-view').hidden=true; $('#newsroom-list-view').hidden=false; $('#breadcrumb-label').textContent='Newsroom'; renderList(); }
  function updateSharedFromFields() {
    const row=state.current; if (!row) return;
    row.status=$('#article-status').value; row.category=$('#article-category').value; row.published_at=toIso($('#article-date').value); row.slug=slugify($('#article-slug').value); row.featured=$('#article-featured').checked; row.cover_image_url=$('#article-cover-url').value.trim(); row.source_filename=$('#article-source').value.trim();
  }
  function updateLanguageFromFields() {
    const row=state.current; if (!row) return; const language=state.language;
    row['title_' + language]=$('#article-title').value.trim(); row['excerpt_' + language]=$('#article-excerpt').value.trim(); row['cover_alt_' + language]=$('#article-cover-alt').value.trim(); row['seo_title_' + language]=$('#article-seo-title').value.trim(); row['seo_description_' + language]=$('#article-seo-description').value.trim();
  }
  function renderEditor() {
    const row=state.current; if (!row) return; const language=state.language;
    $('#editor-heading').textContent=titleFor(row); $('#article-status').value=row.status; $('#article-category').value=row.category; $('#article-date').value=localDateTime(row.published_at); $('#article-slug').value=row.slug; $('#article-featured').checked=Boolean(row.featured); $('#article-cover-url').value=row.cover_image_url || ''; $('#article-source').value=row.source_filename || '';
    const preview=$('#article-cover-preview'); preview.src=row.cover_image_url || ''; preview.hidden=!row.cover_image_url;
    $('#article-title-label').textContent=language === 'zh' ? '中文标题' : 'English title'; $('#article-excerpt-label').textContent=language === 'zh' ? '中文简介' : 'English introduction'; $('#article-cover-alt-label').textContent=language === 'zh' ? '中文封面图片说明' : 'English cover-image description'; $('#article-body-label').textContent=language === 'zh' ? '中文文章内容' : 'ENGLISH ARTICLE CONTENT';
    $('#article-title').value=row['title_' + language] || ''; $('#article-excerpt').value=row['excerpt_' + language] || ''; $('#article-cover-alt').value=row['cover_alt_' + language] || ''; $('#article-seo-title').value=row['seo_title_' + language] || ''; $('#article-seo-description').value=row['seo_description_' + language] || ''; renderBlocks();
  }
  function blockButton(label,title,className='') { const button=document.createElement('button'); button.type='button'; button.textContent=label; button.title=title; button.className=className; return button; }
  function renderBlocks() {
    const list=$('#article-blocks'); list.replaceChildren(); const blocks=state.current['body_' + state.language];
    if (!blocks.length) { const empty=document.createElement('p'); empty.className='empty-state'; empty.textContent='Add a paragraph, heading, image or quote to begin.'; list.appendChild(empty); return; }
    blocks.forEach((block,index) => {
      const item=document.createElement('article'); item.className='newsroom-block'; const type=document.createElement('div'); type.className='newsroom-block-type'; type.textContent=block.type;
      const main=document.createElement('div'); main.className='newsroom-block-main';
      if (block.type === 'image') {
        const imageWrap=document.createElement('div'); imageWrap.className='newsroom-block-image'; const image=document.createElement('img'); image.alt=''; if (block.url) image.src=block.url;
        const fields=document.createElement('div'); fields.className='newsroom-block-main'; const file=document.createElement('input'); file.type='file'; file.accept='image/*'; const url=document.createElement('input'); url.type='url'; url.placeholder='Image URL'; url.value=escapeText(block.url); const alt=document.createElement('input'); alt.placeholder='Image description'; alt.value=escapeText(block.alt); const caption=document.createElement('input'); caption.placeholder='Caption (optional)'; caption.value=escapeText(block.caption);
        file.addEventListener('change',async () => { if (!file.files[0]) return; try { block.url=await uploadWebp(file.files[0],state.current.slug || slugify(titleFor(state.current)) || 'article'); renderBlocks(); showStatus('Image uploaded. Save the article to keep this block.'); } catch(error) { showStatus('Image upload failed: ' + error.message); } });
        url.addEventListener('input',() => { block.url=url.value.trim(); }); alt.addEventListener('input',() => { block.alt=alt.value; }); caption.addEventListener('input',() => { block.caption=caption.value; }); fields.append(file,url,alt,caption); imageWrap.append(image,fields); main.appendChild(imageWrap);
      } else {
        const textarea=document.createElement('textarea'); textarea.rows=block.type === 'heading' ? 2 : 5; textarea.placeholder=block.type === 'quote' ? 'Quotation' : block.type === 'heading' ? 'Section heading' : 'Article paragraph'; textarea.value=escapeText(block.content); textarea.addEventListener('input',() => { block.content=textarea.value; }); main.appendChild(textarea);
      }
      const actions=document.createElement('div'); actions.className='newsroom-block-actions'; const up=blockButton('↑','Move up'); const down=blockButton('↓','Move down'); const duplicate=blockButton('⧉','Duplicate'); const remove=blockButton('×','Remove','delete'); up.disabled=index===0; down.disabled=index===blocks.length-1;
      up.addEventListener('click',() => moveBlock(index,-1)); down.addEventListener('click',() => moveBlock(index,1)); duplicate.addEventListener('click',() => { blocks.splice(index+1,0,structuredClone(block)); renderBlocks(); }); remove.addEventListener('click',() => { blocks.splice(index,1); renderBlocks(); }); actions.append(up,down,duplicate,remove); item.append(type,main,actions); list.appendChild(item);
    });
  }
  function moveBlock(index,delta) { const blocks=state.current['body_' + state.language]; const target=index+delta; if (target < 0 || target >= blocks.length) return; [blocks[index],blocks[target]]=[blocks[target],blocks[index]]; renderBlocks(); }
  function addBlock(type) { const block=type === 'image' ? { type:'image',url:'',alt:'',caption:'' } : { type,content:'' }; state.current['body_' + state.language].push(block); renderBlocks(); }
  async function uploadWebp(file,slug) {
    const bitmap=await createImageBitmap(file); const scale=Math.min(1,2200/bitmap.width); const canvas=document.createElement('canvas'); canvas.width=Math.round(bitmap.width*scale); canvas.height=Math.round(bitmap.height*scale); canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height); const blob=await new Promise((resolve) => canvas.toBlob(resolve,'image/webp',.86));
    const path='newsroom/' + (slug || 'article') + '/' + Date.now() + '.webp'; const result=await client.storage.from('pccs-media').upload(path,blob,{ contentType:'image/webp', upsert:false }); if (result.error) throw result.error; return client.storage.from('pccs-media').getPublicUrl(path).data.publicUrl;
  }
  function validate(row) {
    if (!row.title_en && !row.title_zh) return 'Add at least one article title.';
    if (!row.slug) return 'Add an English title or URL slug.';
    if (row.status === 'published' && !row.published_at) return 'Published articles require a publication date.';
    if (row.status === 'published' && !row.cover_image_url) return 'Published articles require a cover image.';
    if (row.status === 'published' && !(row.body_en.length || row.body_zh.length)) return 'Published articles require article content.';
    return '';
  }
  async function save() {
    updateLanguageFromFields(); updateSharedFromFields(); const row=state.current;
    if (!row.slug) { row.slug=slugify(row.title_en) || 'article-' + Date.now(); $('#article-slug').value=row.slug; }
    const issue=validate(row); if (issue) { showStatus(issue); return false; }
    const payload={ slug:row.slug,status:row.status,category:row.category,published_at:row.published_at,featured:Boolean(row.featured),cover_image_url:row.cover_image_url || null,cover_alt_en:row.cover_alt_en || '',cover_alt_zh:row.cover_alt_zh || '',title_en:row.title_en || '',title_zh:row.title_zh || '',excerpt_en:row.excerpt_en || '',excerpt_zh:row.excerpt_zh || '',body_en:row.body_en || [],body_zh:row.body_zh || [],seo_title_en:row.seo_title_en || '',seo_title_zh:row.seo_title_zh || '',seo_description_en:row.seo_description_en || '',seo_description_zh:row.seo_description_zh || '',source_filename:row.source_filename || null,updated_at:new Date().toISOString() }; if (row.id) payload.id=row.id;
    const button=$('#save-article-button'); button.disabled=true; button.textContent='Saving…'; const result=await client.from('pccs_news_articles').upsert(payload).select().single(); button.disabled=false; button.textContent='Save article'; if (result.error) { showStatus('Save failed: ' + result.error.message); return false; }
    state.current={ ...blank(), ...result.data, body_en:Array.isArray(result.data.body_en) ? result.data.body_en : [], body_zh:Array.isArray(result.data.body_zh) ? result.data.body_zh : [] }; const index=state.articles.findIndex((item) => item.id === state.current.id); if (index >= 0) state.articles[index]=structuredClone(state.current); else state.articles.unshift(structuredClone(state.current)); renderEditor(); showStatus('Article saved to Supabase.'); return true;
  }
  async function preview() { const saved=await save(); if (!saved) return; const page=state.language === 'zh' ? '../pages/article-cn.html' : '../pages/article.html'; window.open(page + '?slug=' + encodeURIComponent(state.current.slug) + '&preview=1','_blank','noopener'); }
  async function archive() { if (!state.current) return; state.current.status='archived'; $('#article-status').value='archived'; await save(); }

  function showAdmin(user) { $('#auth-screen').hidden=true; $('#auth-screen').style.display='none'; $('#admin-app').hidden=false; $('#admin-app').style.display='flex'; $('#user-email').textContent=user.email || 'Admin'; load(); }
  $('#login-form').addEventListener('submit',async (event) => { event.preventDefault(); const result=await client.auth.signInWithPassword({ email:$('#login-email').value,password:$('#login-password').value }); if (result.error) showStatus(result.error.message,$('#login-status')); else showAdmin(result.data.user); });
  $('#logout-button').addEventListener('click',async () => { await client.auth.signOut(); location.reload(); });
  $('#new-article-button').addEventListener('click',() => openEditor(blank())); $('#reload-button').addEventListener('click',load); $('#back-button').addEventListener('click',closeEditor);
  $('#article-search').addEventListener('input',(event) => { state.search=event.target.value.trim(); renderList(); }); $('#article-status-filter').addEventListener('change',(event) => { state.status=event.target.value; renderList(); });
  document.querySelectorAll('[data-language]').forEach((button) => button.addEventListener('click',() => { updateLanguageFromFields(); updateSharedFromFields(); state.language=button.dataset.language; document.querySelectorAll('[data-language]').forEach((item) => item.classList.toggle('is-active',item===button)); renderEditor(); }));
  document.querySelectorAll('[data-add-block]').forEach((button) => button.addEventListener('click',() => addBlock(button.dataset.addBlock)));
  $('#article-title').addEventListener('input',() => { if (!state.current.id && state.language === 'en' && !$('#article-slug').value) $('#article-slug').value=slugify($('#article-title').value); });
  $('#article-cover-url').addEventListener('input',() => { const value=$('#article-cover-url').value.trim(); $('#article-cover-preview').src=value; $('#article-cover-preview').hidden=!value; });
  $('#article-cover-file').addEventListener('change',async () => { const file=$('#article-cover-file').files[0]; if (!file) return; try { updateLanguageFromFields(); updateSharedFromFields(); const url=await uploadWebp(file,state.current.slug || slugify(titleFor(state.current)) || 'article'); state.current.cover_image_url=url; $('#article-cover-url').value=url; $('#article-cover-preview').src=url; $('#article-cover-preview').hidden=false; showStatus('Cover uploaded. Save the article to keep it.'); } catch(error) { showStatus('Cover upload failed: ' + error.message); } });
  $('#save-article-button').addEventListener('click',save); $('#save-article-button-bottom').addEventListener('click',save); $('#preview-button').addEventListener('click',preview); $('#preview-button-bottom').addEventListener('click',preview); $('#archive-button').addEventListener('click',archive);
  client.auth.getSession().then(({ data }) => { if (data.session) showAdmin(data.session.user); });
}());
