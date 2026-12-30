  /* ============ SEO FOUNDATION ============
     Shared metadata and entity signals for the public site.
     Replace the temporary GitHub Pages base with the production domain at launch.
  ============================================== */
  (function(){
    /* Keep a single shared footer even when this script is re-run by a local
       preview or restored from the browser's back-forward cache. */
    document.querySelectorAll('footer.foot').forEach(function(existingFooter){
      existingFooter.remove();
    });

    /* Prerendered article pages bake their own title/description/canonical
       at build time (for Baidu). Skip the generic overrides below so JS
       crawlers (e.g. Google) also see the per-article metadata. */
    if (document.documentElement.dataset.pccsPrerendered === 'true') return;

    var path = window.location.pathname;
    var file = path.split('/').pop() || 'index.html';
    var englishFile = file.replace(/-cn\.html$/, '.html');
    var cn = /-cn\.html$/.test(file);
    var sub = path.indexOf('/pages/') !== -1;
    var isCn = /-cn\.html$/.test(file) || /index-cn\.html$/.test(file);
    var base = isCn ? 'https://www.pccsgroup.cn' : 'https://www.pccsgroup.net';
    var showsMatch = path.match(/^(.*\/shows\/[^/]+)\/[^/]+$/);
    var pagePath = function(name){
      return name === 'index.html' ? '/' : (sub ? '/pages/' + name : (showsMatch ? showsMatch[1] + '/' + name : '/' + name));
    };
    var url = base + pagePath(file);
    var descriptions = {
      'index.html': ['PCCS Group Berhad designs, develops and manufactures technical sportswear and performance apparel through an engineering-led global supply chain.', '成工业集团以工程为核心，设计、开发并制造技术运动服装及高性能服饰，服务全球供应链。'],
      'group.html': ['Learn about PCCS Group Berhad, its history, leadership, structure, and engineering-led approach to technical sportswear manufacturing.', '了解成工业集团的历史、领导团队、集团结构，以及以工程为核心的技术运动服装制造能力。'],
      'engineering.html': ['Explore PCCS technical sportswear engineering capabilities, from materials and development through manufacturing, testing, and delivery.', '探索成工业从材料与开发到制造、测试及交付的技术运动服装工程能力。'],
      'sustainability.html': ['Read about PCCS Group sustainability priorities, operating practices, and progress across its manufacturing network.', '了解成工业集团在制造网络中的可持续发展重点、运营实践与进展。'],
      'investors.html': ['Find official PCCS Group Berhad investor relations information, annual reports, governance documents, AGM materials, and disclosures.', '查阅成工业集团官方投资者关系资料、年报、治理文件、股东大会资料及公告。'],
      'careers.html': ['Explore current careers and job openings at PCCS Group, including roles, locations, teams, requirements, and application details.', '探索成工业集团当前职位与职业机会，包括职位、地点、团队、资格要求及申请资料。'],
      'newsroom.html': ['Read company, people, community, training, and sustainability stories from across PCCS Group.', '阅读 PCCS 集团的企业动态、人物故事、公益行动、安全培训及可持续发展资讯。'],
      'article.html': ['Read the latest company and community story from PCCS Group.', '阅读 PCCS 集团的最新企业与社区故事。'],
      'contact.html': ['Contact PCCS Group Berhad for corporate, manufacturing, investor, partnership, and career enquiries.', '联系成工业集团，咨询企业、制造、投资者、合作伙伴及职业机会事项。']
    };
    var titles = {
      'index.html': ['PCCS Group Berhad — Technical Sportswear Manufacturing', '成工业集团 — 技术运动服装制造'],
      'group.html': ['Our Group — PCCS Group Berhad', '我们的集团 — 成工业集团'],
      'engineering.html': ['Technical Sportswear Engineering — PCCS Group', '技术运动服装工程 — 成工业集团'],
      'sustainability.html': ['Sustainability — PCCS Group Berhad', '可持续发展 — 成工业集团'],
      'investors.html': ['Investor Relations — PCCS Group Berhad 6068', '投资者关系 — 成工业集团 6068'],
      'careers.html': ['Careers at PCCS Group — Open Positions', '成工业集团职业机会 — 招聘职位'],
      'newsroom.html': ['Newsroom — PCCS Group Berhad', '新闻中心 — PCCS 集团有限公司'],
      'article.html': ['Newsroom article — PCCS Group Berhad', '新闻文章 — PCCS 集团有限公司'],
      'contact.html': ['Contact PCCS Group Berhad', '联系成工业集团']
    };
    var description = (descriptions[englishFile] || descriptions['index.html'])[cn ? 1 : 0];
    var title = (titles[englishFile] || titles['index.html'])[cn ? 1 : 0];
    document.title = title;
    var setMeta = function(name, content, property){ var selector = property ? 'meta[property="' + name + '"]' : 'meta[name="' + name + '"]'; var el = document.head.querySelector(selector) || document.createElement('meta'); if (property) el.setAttribute('property', name); else el.setAttribute('name', name); el.setAttribute('content', content); if (!el.parentNode) document.head.appendChild(el); };
    setMeta('description', description);
    setMeta('og:title', title, true); setMeta('og:description', description, true); setMeta('og:type', 'website', true); setMeta('og:url', url, true);
    var canonical = document.head.querySelector('link[rel="canonical"]') || document.createElement('link'); canonical.rel = 'canonical'; canonical.href = url; if (!canonical.parentNode) document.head.appendChild(canonical);
    var alternate = function(lang, href){ var link = document.head.querySelector('link[rel="alternate"][hreflang="' + lang + '"]') || document.createElement('link'); link.rel='alternate'; link.hreflang=lang; link.href=href; if (!link.parentNode) document.head.appendChild(link); };
    var enUrl = 'https://www.pccsgroup.net' + pagePath(englishFile); var cnUrl = 'https://www.pccsgroup.cn' + pagePath(englishFile.replace(/\.html$/, '-cn.html'));
    alternate('en', enUrl); alternate('zh-CN', cnUrl); alternate('x-default', enUrl);
    var graph = [{
      '@type': 'Organization',
      '@id': 'https://www.pccsgroup.net/#organization',
      name: 'PCCS Group Berhad',
      alternateName: '成工业集团有限公司',
      legalName: 'PCCS Group Berhad',
      url: 'https://www.pccsgroup.net/',
      logo: 'https://www.pccsgroup.net/images/PCCS_logo.svg',
      foundingDate: '1973',
      email: 'info@pccsgroup.net',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Lot 1376, GM 127, Mukim Simpang Kanan, Jalan Kluang',
        addressLocality: 'Batu Pahat',
        addressRegion: 'Johor',
        postalCode: '83000',
        addressCountry: 'MY'
      },
      sameAs: [
        'https://www.linkedin.com/company/pccs-group-berhad-my'
      ],
      areaServed: [
        { '@type': 'Country', name: 'Malaysia' },
        { '@type': 'Country', name: 'Cambodia' },
        { '@type': 'Country', name: 'China' },
        { '@type': 'Country', name: 'Vietnam' },
        { '@type': 'Country', name: 'Hong Kong' },
        { '@type': 'Country', name: 'Singapore' }
      ],
      knowsAbout: [
        'Technical Sportswear Manufacturing',
        'Performance Apparel OEM',
        'Football Jersey Manufacturing',
        'Sports Jersey OEM',
        'Performance Base Layer Apparel',
        'Seamless Garment Construction',
        'Sublimation Printing',
        'Screen Printing on Apparel',
        'Embroidery Services',
        'Specialty Craft on Apparel',
        'Yoga Apparel Manufacturing',
        "Women's Activewear OEM",
        'Sports Bra Manufacturing',
        'Training and Fitness Apparel',
        'Cycling Jersey Manufacturing',
        'Pro Cycling Team Kit OEM',
        'Badminton Apparel Manufacturing',
        'Table Tennis Apparel Manufacturing',
        'Indoor Court Sports Apparel'
      ],
      numberOfEmployees: { '@type': 'QuantitativeValue', minValue: 13000 },
      hasCredential: [
        { '@type': 'EducationalOccupationalCredential', name: 'Global Recycled Standard (GRS)' },
        { '@type': 'EducationalOccupationalCredential', name: 'Recycled Claim Standard (RCS)' },
        { '@type': 'EducationalOccupationalCredential', name: 'ZDHC Supplier to Zero' },
        { '@type': 'EducationalOccupationalCredential', name: 'OEKO-TEX' },
        { '@type': 'EducationalOccupationalCredential', name: 'ILO Better Factories Cambodia' },
        { '@type': 'EducationalOccupationalCredential', name: 'Higgs FEM Verification' },
        { '@type': 'EducationalOccupationalCredential', name: 'Science Based Targets initiative (SBTi)' }
      ],
      identifier: {
        '@type': 'PropertyValue',
        propertyID: 'BURSA_MALAYSIA',
        value: '6068'
      }
    }, { '@type':'WebSite', '@id':base + '/#website', name:'PCCS Group Berhad', url:base + '/', publisher:{ '@id':'https://www.pccsgroup.net/#organization' }, inLanguage:cn ? 'zh-CN' : 'en' }];
    if (sub || showsMatch) graph.push({ '@type':'BreadcrumbList', itemListElement:[{ '@type':'ListItem', position:1, name:cn ? '首页' : 'Home', item:base + '/' }, { '@type':'ListItem', position:2, name:title, item:url }] });
    var schema = document.head.querySelector('script[data-pccs-seo]') || document.createElement('script'); schema.type='application/ld+json'; schema.dataset.pccsSeo='true'; schema.textContent=JSON.stringify({ '@context':'https://schema.org', '@graph':graph }); if (!schema.parentNode) document.head.appendChild(schema);
  })();

  /* ============ GLOBAL NAV INJECTION ============
     Single source of truth for nav + mobile menu.
     Auto-detects root (index.html) vs pages/ subpages.
     To add/change a nav item, edit only this block.
  ============================================== */
  (function(){
    var loc  = window.location.pathname;
    var file = loc.split('/').pop() || 'index.html';
    var englishFile = file.replace(/-cn\.html$/, '.html');
    var sub  = loc.indexOf('/pages/') !== -1;
    var r    = sub ? '../' : '';          // prefix to reach site root
    var p    = sub ? '' : 'pages/';      // prefix to reach pages/
    var isCnPage = /-cn\.html$/.test(file);
    var home = r + (isCnPage ? 'index-cn.html' : 'index.html');
    var langEn = sub ? englishFile : 'index.html';
    var langCn = sub ? englishFile.replace(/\.html$/, '-cn.html') : 'index-cn.html';
    /* Prerendered article pages (article-<slug>-{en,cn}.html) advertise the
       correct other-language filename via data attributes on <html>. */
    var htmlDs = document.documentElement.dataset;
    if (htmlDs.pccsArticleEn) langEn = htmlDs.pccsArticleEn;
    if (htmlDs.pccsArticleCn) langCn = htmlDs.pccsArticleCn;
    var story   = home;
    var page = function(name) { return p + (isCnPage ? name.replace(/\.html$/, '-cn.html') : name); };
    var contact = page('contact.html');
    var storyCurrent = (!sub && (file === 'index.html' || file === 'index-cn.html')) ? ' aria-current="page"' : '';

    function lnk(href, key, match) {
      return '<a href="' + href + '" data-t="' + key + '"' +
             (match && englishFile === match ? ' aria-current="page"' : '') + '></a>';
    }

    var nav =
      '<nav id="siteNav"><div class="nav-in">' +
        '<a class="nav-logo" href="' + home + '"><img src="' + r + 'images/PCCS_logo.svg" alt="PCCS Group"></a>' +
        '<div class="nav-links">' +
          '<a href="' + story + '" data-t="nav.story"' + storyCurrent + '></a>' +
          lnk(page('engineering.html'),   'nav.whatwedo',      'engineering.html') +
          lnk(page('group.html'),         'nav.ourgroup',      'group.html') +
          lnk(page('sustainability.html'),'nav.sustainability', 'sustainability.html') +
          lnk(page('newsroom.html'),      'nav.newsroom',      'newsroom.html') +
          lnk(page('investors.html'),     'nav.investors',     'investors.html') +
          lnk(page('careers.html'),       'nav.careers',       'careers.html') +
          '<span class="lang">' +
            '<a class="lang-btn" data-lang="en" href="' + langEn + '">EN</a>&nbsp;·&nbsp;' +
            '<a class="lang-btn" data-lang="cn" href="' + langCn + '">中文</a>' +
          '</span>' +
          '<a class="nav-cta" href="' + contact + '" data-t="nav.contact"></a>' +
        '</div>' +
        '<button class="nav-menu-toggle" id="menuToggle" type="button" aria-expanded="false" aria-controls="mobileMenu">' +
          '<span data-t="nav.menu"></span><span class="menu-symbol" aria-hidden="true">+</span>' +
        '</button>' +
      '</div></nav>' +
      '<div class="mobile-menu" id="mobileMenu" aria-hidden="true"><div class="mobile-menu-inner">' +
        '<div class="mobile-menu-links">' +
          '<a href="' + story + '" data-t="nav.story"' + storyCurrent + '></a>' +
          lnk(page('engineering.html'), 'nav.whatwedo', 'engineering.html') +
          lnk(page('group.html'), 'nav.ourgroup', 'group.html') +
          lnk(page('sustainability.html'), 'nav.sustainability', 'sustainability.html') +
          lnk(page('newsroom.html'), 'nav.newsroom', 'newsroom.html') +
          lnk(page('investors.html'), 'nav.investors', 'investors.html') +
          lnk(page('careers.html'), 'nav.careers', 'careers.html') +
          '<a href="' + contact + '" data-t="nav.contact"></a>' +
        '</div>' +
        '<div class="mobile-menu-foot">' +
          '<span data-t="foot.belief">Engineering Future</span>' +
          '<span>' +
            '<a class="lang-btn" data-lang="en" href="' + langEn + '">EN</a> · ' +
            '<a class="lang-btn" data-lang="cn" href="' + langCn + '">中文</a>' +
          '</span>' +
        '</div>' +
      '</div></div>';

    document.body.insertAdjacentHTML('afterbegin', nav);
  })();

  /* ============ HOME ENTRY POSITION ============
     The browser can restore the last scroll position when a page is opened
     again. A logo click is a Home-page entry, so Home must always begin at
     the hero. Deliberate subsection links keep their intended anchor position.
  ============================================== */
  (function(){
    var path = window.location.pathname;
    var isHome = /(?:^|\/)index(?:-cn)?\.html$/.test(path) || /\/$/.test(path);
    if (!isHome) return;

    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

    function resetHomePosition(){
      if (!window.location.hash) window.scrollTo(0, 0);
    }

    window.addEventListener('pageshow', resetHomePosition);
    window.addEventListener('load', resetHomePosition);
  })();

  /* ============ GLOBAL FOOTER INJECTION ============
     The Home footer is the single footer template for every page.
  ============================================== */
  (function(){
    var communityStories = document.querySelector('.sustainability-newsroom-section');
    if (communityStories && !communityStories.id) communityStories.id = 'community-stories';
    if (communityStories && window.location.hash === '#community-stories') {
      requestAnimationFrame(function(){ communityStories.scrollIntoView(); });
    }

    var sub = window.location.pathname.indexOf('/pages/') !== -1;
    var r = sub ? '../' : '';
    var p = sub ? '' : 'pages/';
    var file = window.location.pathname.split('/').pop() || 'index.html';
    var isCnPage = /-cn\.html$/.test(file);
    var englishFile = file.replace(/-cn\.html$/, '.html');
    var home = r + (isCnPage ? 'index-cn.html' : 'index.html');
    var page = function(name) { return p + (isCnPage ? name.replace(/\.html$/, '-cn.html') : name); };
    var story = home;
    var contact = page('contact.html');
    var footer =
      '<footer class="foot" id="contact" data-footer-version="20261129-5">' +
        '<div class="foot-wrap">' +
          '<div class="foot-top"><div><div class="foot-logo"><img src="' + r + 'images/PCCS_logo.svg" alt="PCCS Group"></div><div class="foot-belief" data-t="foot.belief">Engineering Future</div></div>' +
          '<div class="foot-nav">' +
            '<a href="' + story + '" data-t="foot.nav.story">Story</a>' +
            '<a href="' + page('engineering.html') + '" data-t="foot.nav.whatwedo">What We Do</a>' +
            '<a href="' + page('group.html') + '" data-t="foot.nav.ourgroup">Our Group</a>' +
            '<a href="' + page('sustainability.html') + '" data-t="foot.nav.sustainability">Sustainability</a>' +
            '<a href="' + page('newsroom.html') + '" data-t="foot.nav.newsroom">Newsroom</a>' +
            '<a href="' + page('investors.html') + '" data-t="foot.nav.investors">Investors <span class="ar">↗</span></a>' +
            '<a href="' + page('careers.html') + '" data-t="foot.nav.careers">Careers</a>' +
            '<a href="' + contact + '" data-t="foot.nav.contact">Contact</a>' +
          '</div></div>' +
          '<div class="foot-lower"><div><div class="foot-desc" data-t="foot.desc">The trusted hand behind the world’s top brands. For fifty years we’ve designed, decorated and delivered the marks worth wearing with pride.</div><div class="foot-social"><span data-contact-email="info">✉  info@pccsgroup.net</span><a href="https://www.linkedin.com/company/pccs-group-berhad-my/home/" target="_blank" rel="noopener noreferrer">in  linkedin.com/company/pccs-group-berhad-my</a></div></div>' +
          '<div class="foot-lower-right"><div class="foot-col"><h4 data-t="nav.story">Story</h4><a href="' + story + '" data-t="foot.link.overview">Overview</a><a href="' + home + '#ourwork" data-t="foot.link.mark">Specialty Craft</a><a href="' + home + '#faq" data-t="foot.link.faq">FAQ</a></div>' +
          '<div class="foot-col"><h4 data-t="nav.whatwedo">What We Do</h4><a href="' + page('engineering.html') + '" data-t="foot.link.overview">Overview</a><a href="' + page('engineering.html') + '#development" data-t="foot.link.development">Development</a><a href="' + page('engineering.html') + '#material-making" data-t="foot.link.material">Material &amp; Making</a><a href="' + page('engineering.html') + '#the-mark" data-t="foot.link.specialcraft">Specialty Craft</a><a href="' + page('engineering.html') + '#quality-delivery" data-t="foot.link.quality">Quality &amp; Delivery</a><a href="' + page('engineering.html') + '#finish-deliver" data-t="foot.link.delivery">Finish &amp; Deliver</a></div>' +
          '<div class="foot-col"><h4 data-t="nav.ourgroup">Our Group</h4><a href="' + page('group.html') + '" data-t="foot.link.overview">Overview</a><a href="' + page('group.html') + '#one-system" data-t="foot.link.onesystem">One System</a><a href="' + page('group.html') + '#group-story" data-t="foot.link.groupstory">Our Story</a><a href="' + page('group.html') + '#footprint" data-t="foot.link.footprint">Global Footprint</a><a href="' + page('group.html') + '#leadership" data-t="foot.link.groupleadership">Leadership</a><a href="' + page('group.html') + '#values" data-t="foot.link.values">Values</a></div>' +
          '<div class="foot-col"><h4 data-t="nav.sustainability">Sustainability</h4><a href="' + page('sustainability.html') + '" data-t="foot.link.overview">Overview</a><a href="' + page('sustainability.html') + '#metrics" data-t="foot.link.metrics">Reported Metrics</a><a href="' + page('sustainability.html') + '#sustainability" data-t="foot.link.focusareas">Focus Areas</a><a href="' + page('sustainability.html') + '#community-stories" data-t="foot.link.community">Community Stories</a></div>' +
          '<div class="foot-col"><h4 data-t="nav.newsroom">Newsroom</h4><a href="' + page('newsroom.html') + '#articles" data-t="foot.link.allarticles">All Articles</a><a href="' + page('newsroom.html') + '#newsroom-filters" data-t="foot.link.browsecategory">Browse by Category</a></div>' +
          '<div class="foot-col"><h4 data-t="nav.investors">Investors</h4><a href="' + page('investors.html') + '#equity-story" data-t="foot.link.equitystory">Equity Story</a><a href="' + page('investors.html') + '#leadership" data-t="foot.link.leadership">Leadership</a><a href="' + page('investors.html') + '#documents" data-t="foot.link.documents">Reports &amp; Documents</a><a href="' + page('investors.html') + '#governance" data-t="foot.link.governance">Governance</a><a href="' + page('investors.html') + '#ir-contact" data-t="foot.link.ircontact">Investor Contact</a></div>' +
          '<div class="foot-col"><h4 data-t="nav.careers">Careers</h4><a href="' + page('careers.html') + '" data-t="foot.link.overview">Overview</a><a href="' + page('careers.html') + '#open-positions" data-t="foot.link.positions">Open Positions</a></div>' +
          '<div class="foot-col"><h4 data-t="nav.contact">Contact</h4><a href="' + contact + '" data-t="foot.link.overview">Overview</a><a href="' + contact + '#contact-location-title" data-t="foot.link.hq">Kuala Lumpur HQ</a><a data-contact-email="info" href="mailto:info@pccsgroup.net">info@pccsgroup.net</a><span class="foot-lang"><a class="lang-btn" data-lang="en" href="' + (sub ? englishFile : 'index.html') + '">EN</a> · <a class="lang-btn" data-lang="cn" href="' + (sub ? englishFile.replace(/\.html$/, '-cn.html') : 'index-cn.html') + '">中文</a></span></div></div></div>' +
          '<div class="foot-bottom"><span data-t="foot.copyright">© 2027 PCCS Group Berhad (Bursa: 6068). All rights reserved.</span></div>' +
        '</div>' +
      '</footer>';
    document.body.insertAdjacentHTML('beforeend', footer);
  })();

  /* ============ MANIFESTO + PURPOSE INJECTION ============
     Finds <div data-component="manifesto-purpose"></div> on any host page
     and replaces it with the Manifesto + Purpose sections in the correct lang.
     Runs synchronously so the page-local rv-g IntersectionObserver (inline
     <script> at end of <body>) finds .rv-g elements already in the DOM.
  ============================================== */
  (function(){
    var placeholder = document.querySelector('[data-component="manifesto-purpose"]');
    if (!placeholder) return;
    var file = window.location.pathname.split('/').pop() || 'index.html';
    var isCn = /-cn\.html$/.test(file);
    var sub = window.location.pathname.indexOf('/pages/') !== -1;
    var r = sub ? '../' : '';
    var imgSrc = r + 'images/group/manifesto.webp';

    var manifesto = isCn
      ? '<section class="manifesto-sec" id="manifesto" aria-labelledby="manifesto-h2"><div class="manifesto-wrap"><div class="manifesto-left"><div class="rv-g"><div class="manifesto-kicker">企业宣言</div><h2 class="manifesto-h2" id="manifesto-h2">有些企业追逐未来。<br><span class=\"nowrap-desktop\">我们，用工程把它造出来。</span></h2></div><div class="rv-g" style="--d:.1s"><div class="manifesto-body"><p>别人看到一件衣服、一件器械、一门生意——而在我们眼中，那是需要被精准破解的工程课题。</p><p>不是时尚，不是运气——靠的是工程。严谨度量、实力验证、历久弥坚。如今，我们的业务早已跨越传统服装制造的边界——延伸至医疗健康，融入人们的生活，去满足未来不断涌现的新需求。</p><p>一套准则，无限未来。</p></div><div class="manifesto-sign">成工业。智造未来。</div></div></div><div class="manifesto-right rv-g" style="--d:.18s"><div class="manifesto-imgwrap"><img src="' + imgSrc + '" alt="成工业精工——品牌背后的匠心"><div class="manifesto-img-overlay" aria-hidden="true"></div><div class="manifesto-img-caption" aria-hidden="true"><div class="manifesto-img-caption-q">&ldquo;全球最大的品牌，不会把这份重托交给任何人。五十年来，他们把它交给了我们。&rdquo;</div></div></div></div></div></section>'
      : '<section class="manifesto-sec" id="manifesto" aria-labelledby="manifesto-h2"><div class="manifesto-wrap"><div class="manifesto-left"><div class="rv-g"><div class="manifesto-kicker">The Manifesto</div><h2 class="manifesto-h2" id="manifesto-h2">Some companies<br>chase the future.<br><span class=\"nowrap-desktop\">We engineer it.</span></h2></div><div class="rv-g" style="--d:.1s"><div class="manifesto-body"><p>Where others see a garment, a device, a business &mdash; we see a problem to be solved, precisely.</p><p>Not fashion. Not luck. Engineering. Measured, proven, built to last. And it reaches further than cloth now &mdash; into health, into how people live, into whatever the next fifty years demand.</p><p>One discipline. Many futures.</p></div><div class="manifesto-sign">PCCS. Engineering Future.</div></div></div><div class="manifesto-right rv-g" style="--d:.18s"><div class="manifesto-imgwrap"><img src="' + imgSrc + '" alt="PCCS craftsmanship &mdash; the mark behind the marks"><div class="manifesto-img-overlay" aria-hidden="true"></div><div class="manifesto-img-caption" aria-hidden="true"><div class="manifesto-img-caption-q">&ldquo;The world&rsquo;s biggest brands don&rsquo;t hand that to just anyone. For fifty years, they&rsquo;ve handed it to us.&rdquo;</div></div></div></div></div></section>';

    var purpose = '<section class="pur-sec" id="purpose"><div class="pur-wrap"><div class="pur-eyebrow" data-t="pur.eyebrow">Purpose</div><div class="pur-cols"><div class="pur-col rv-g" style="--d:0s"><div class="pur-col-label" data-t="pur.mission.label">Mission</div><div class="pur-col-h" data-t="pur.mission.h">Invest for a better world</div><p class="pur-col-sub" data-t="pur.mission.body">&ldquo;Invest&rdquo; is where we put our resources. &ldquo;A better world&rdquo; is a sustainable future for the next generation.</p></div><div class="pur-div" aria-hidden="true"></div><div class="pur-col rv-g" style="--d:.15s"><div class="pur-col-label" data-t="pur.vision.label">Vision</div><div class="pur-col-h" data-t="pur.vision.h">A Group of Sustainable Companies with Happy Stakeholders</div></div><div class="pur-div" aria-hidden="true"></div><div class="pur-col rv-g" style="--d:.3s"><div class="pur-col-label" data-t="pur.cv.label">Core Value</div><div class="pur-col-h" data-t="pur.cv.h">People first. A sustainable legacy.</div><ul class="pur-pillars"><li class="pur-pillar"><span class="pur-pillar-t" data-t="pur.cv.passion.t">Passion</span><span class="pur-sep" aria-hidden="true">｜</span><span class="pur-pillar-sub" data-t="pur.cv.passion.sub">Passion for work, people &amp; life</span></li><li class="pur-pillar"><span class="pur-pillar-t" data-t="pur.cv.care.t">Care</span><span class="pur-sep" aria-hidden="true">｜</span><span class="pur-pillar-sub" data-t="pur.cv.care.sub">Care for people &amp; community</span></li><li class="pur-pillar"><span class="pur-pillar-t" data-t="pur.cv.commit.t">Commitment</span><span class="pur-sep" aria-hidden="true">｜</span><span class="pur-pillar-sub" data-t="pur.cv.commit.sub">Commitment to people, product &amp; community</span></li><li class="pur-pillar"><span class="pur-pillar-t" data-t="pur.cv.sustain.t">Sustainability</span><span class="pur-sep" aria-hidden="true">｜</span><span class="pur-pillar-sub" data-t="pur.cv.sustain.sub">Sustainable talent, product &amp; company</span></li></ul></div></div></div></section>';

    placeholder.outerHTML = manifesto + purpose;
  })();

  /* Re-apply deep links after the shared navigation and footer have been
     inserted, so section links land correctly on every page. */
  (function(){
    if (!window.location.hash) return;
    function scrollToCurrentSection(){
      var id = decodeURIComponent(window.location.hash.slice(1));
      var target = id && document.getElementById(id);
      if (target) target.scrollIntoView({block:'start'});
    }
    requestAnimationFrame(function(){ requestAnimationFrame(scrollToCurrentSection); });
    window.addEventListener('load', scrollToCurrentSection, {once:true});
  })();

  /* ============ i18n ============ */
  const DEFAULT_LANG = 'en';

  const T = {
    en: {
      'nav.story': 'Story',
      'nav.whatwedo': 'What We Do',
      'nav.ourwork': 'Our Work',
      'nav.ourgroup': 'Our Group',
      'nav.sustainability': 'Sustainability',
      'nav.newsroom': 'Newsroom',
      'nav.investors': 'Investors',
      'nav.careers': 'Careers',
      'nav.contact': 'Contact',
      'nav.menu': 'Menu',

      'hero.eyebrow': 'PCCS Group',
      'hero.line1': 'Engineering',
      'hero.line2': '<span class="g">Future.</span>',
      'hero.subline': 'The world wears our work.',
      'news.tag': 'What We Do',
      'news.headline': 'Your concept. Our engineering.',
      'hero.foot1': 'PCCS Group  ·  Est. 1973  ·  Bursa 6068',
      'hero.foot2': 'Design  ·  Craft  ·  Delivery',

      'belief.body': 'Behind the brands people wear is a chain of ideas, details and delivery. From the kit on the pitch to the label inside the collar, we help turn concepts into products people can trust.',
      'belief.btn': 'The Engineering <span>→</span>',

      'pur.eyebrow': 'Purpose',
      'pur.mission.label': 'Mission',
      'pur.mission.h': 'Invest for a better world',
      'pur.mission.body': '&ldquo;Invest&rdquo; is where we put our resources. &ldquo;A better world&rdquo; is a sustainable future for the next generation.',
      'pur.vision.label': 'Vision',
      'pur.vision.h': 'A Group of Sustainable Companies with Happy Stakeholders',
      'pur.cv.label': 'Core Value',
      'pur.cv.h': 'People first. A sustainable legacy.',
      'pur.cv.passion.t': 'Passion',
      'pur.cv.passion.sub': 'Passion for work, people &amp; life',
      'pur.cv.care.t': 'Care',
      'pur.cv.care.sub': 'Care for people &amp; community',
      'pur.cv.commit.t': 'Commitment',
      'pur.cv.commit.sub': 'Commitment to people, product &amp; community',
      'pur.cv.sustain.t': 'Sustainability',
      'pur.cv.sustain.sub': 'Sustainable talent, product &amp; company',

      'badge.eyebrow': 'Specialty Craft',
      'badge.h2': 'You own the badge.<br>We make it worthy of it.',
      'badge.quote': '<span class="w">&ldquo;We don&rsquo;t make the badge to be seen.</span> <span class="g">We make it to be worn with pride.&rdquo;</span>',
      'badge.cite': 'Engineering, not decoration.',
      'badge.body1': 'A logo has to wear as long as the garment — clean edges, true colour, year after year.',
      'badge.body2': 'The official crest is entrusted to makers who meet the brand’s standard. Engineered for purpose. Trusted by renowned brands.',

      'wtd.eyebrow': 'The Engineering',
      'wtd.h2': 'You bring the concept.<br>We engineer everything after it.',
      'wtd.btn': 'The full Engineering <span>→</span>',
      'wtd1.title': 'Development',
      'wtd1.body': 'An idea isn’t a product until it’s engineered. We turn your brief, sketch, or reference into a technical package a factory can build and samples you can approve.',
      'wtd2.title': 'Material & Making',
      'wtd2.body': 'Performance starts at the yarn. Stretch, wicking, weight, durability — every property is decided in the fabric, before a panel is cut.',
      'wtd3.title': 'Quality & Delivery',
      'wtd3.body': 'Quality isn’t a final inspection — it’s built in from the cut. We check inline, during production, and before shipment.',

      'nums.eyebrow': 'The Engineering — a preview',
      'nums.h2': 'Measured. Proven.<br>Built to last.',
      'nums.stat1': 'patents',
      'nums.stat2': 'R&amp;D staff',
      'nums.stat3': 'styles / yr',
      'nums.stat4': 'samples / yr',

      'sus.eyebrow': 'Sustainability',
      'sus.h2': '<span class="line">Made responsibly.</span><span class="line g">Measured honestly.</span>',
      'sus.heroH1': '<span class="line">Made responsibly.</span><span class="line g">Measured honestly.</span>',
      'sus.body': 'Since FY2018, to Bursa Malaysia’s standard. The figures on this site come from our published sustainability statements.',
      'sus.stat1': 'tCO₂e GHG',
      'sus.stat2': 'GJ energy',
      'sus.stat3': 'kWh renewable solar',
      'sus.focus': 'Focus areas',
      'sus.focus1': 'Ethical Business',
      'sus.focus2': 'Environmental Sustainability',
      'sus.focus3': 'Social Stability',
      'sus.focus4': 'Reporting & Metrics',
      'sus.cert': 'Frameworks & certifications: GRS · RCS · OEKO-TEX · ZDHC · Higg FEM · WRAP Gold 2025 · Cambodia Green Industry Awards 2025 (Silver).',
      'sus.note': '',

      'grp.eyebrow': 'One system — “Engineering Future”',
      'grp.h2': 'One discipline.<br>Many futures.',
      'grp1.tag': 'Engineering Apparel',
      'grp1.title': 'Technical sportswear',
      'grp1.body': 'From fabric to specialty craft — engineered, developed, prototyped, crafted, verified, manufactured, and delivered.',
      'grp2.tag': 'Engineering Health',
      'grp2.title': 'La Prima Medical',
      'grp2.body': 'Medical devices and healthcare technologies, developed for better care across Asia-Pacific.',
      'grp3.tag': 'Finance',
      'grp3.title': 'EZFY',
      'grp3.body': 'A simpler way to access auto, personal and medical equipment financing, with insurance support.',

      'inv.eyebrow': 'Investors',
      'inv.h2': 'We own more of the chain.<br><span class="g">Built as a platform.</span>',
      'inv.body': 'PCCS manufactures technical sportswear for leading global brands and increasingly owns the higher-value parts of the chain: development, specialty craft and now fabric.',
      'inv.btn': 'Investor Relations <span>→</span>',
      'snap.title': 'Bursa Malaysia · 6068',
      'snap.tick': 'PCCS Group Berhad <b>6068</b>',
      'snap.lab1': 'Day’s High',
      'snap.lab2': 'Day’s Low',
      'snap.lab3': 'Day’s Volume',
      'snap.lab4': 'Last Updated',

      'career.eyebrow': 'Careers',
      'career.h2': 'Come engineer what<br>the world wears.',
      'career.body': 'The world’s biggest sports brands are made here — by the people who cut, knit, print, sew, test and ship them. That’s not factory work. That’s engineering, at the scale of millions.',
      'career.btn': 'Explore Careers <span>→</span>',

      'foot.belief': 'Engineering Future',
      'foot.nav.story': 'Story',
      'foot.nav.whatwedo': 'What We Do',
      'foot.nav.ourwork': 'Our Work',
      'foot.nav.ourgroup': 'Our Group',
      'foot.nav.sustainability': 'Sustainability',
      'foot.nav.newsroom': 'Newsroom',
      'foot.nav.investors': 'Investors <span class="ar">↗</span>',
      'foot.nav.careers': 'Careers',
      'foot.nav.contact': 'Contact',
      'foot.desc': 'The trusted hand behind the world’s top brands. For fifty years we’ve designed, decorated and delivered the marks worth wearing with pride.',
      'foot.h4.company': 'Company',
      'foot.h4.stakeholders': 'Stakeholders',
      'foot.h4.contact': 'Contact',
      'foot.h4.engineering': 'Engineering',
      'foot.h4.group': 'Group',
      'foot.h4.responsibility': 'Responsibility',
      'foot.h4.investors': 'Investors',
      'foot.h4.connect': 'Connect',
      'foot.link.story': 'Story',
      'foot.link.whatwedo': 'What We Do',
      'foot.link.ourwork': 'Our Work',
      'foot.link.ourgroup': 'Our Group',
      'foot.link.footprint': 'Global Footprint',
      'foot.link.investors': 'Investors',
      'foot.link.careers': 'Careers',
      'foot.link.sustainability': 'Sustainability',
      'foot.link.newsroom': 'Newsroom',
      'foot.link.hq': 'Kuala Lumpur HQ',
      'foot.link.overview': 'Overview',
      'foot.link.development': 'Development',
      'foot.link.material': 'Material & Making',
      'foot.link.mark': 'Specialty Craft',
      'foot.link.specialcraft': 'Specialty Craft',
      'foot.link.quality': 'Quality & Delivery',
      'foot.link.delivery': 'Finish & Deliver',
      'foot.link.onesystem': 'One System',
      'foot.link.groupstory': 'Our Story',
      'foot.link.groupleadership': 'Leadership',
      'foot.link.leadership': 'Leadership',
      'foot.link.values': 'Values',
      'foot.link.metrics': 'Reported Metrics',
      'foot.link.focusareas': 'Focus Areas',
      'foot.link.community': 'Community Stories',
      'foot.link.equitystory': 'Equity Story',
      'foot.link.documents': 'Reports & Documents',
      'foot.link.governance': 'Governance',
      'foot.link.ircontact': 'Investor Contact',
      'foot.link.positions': 'Open Positions',
      'foot.link.faq': 'FAQ',
      'foot.link.allarticles': 'All Articles',
      'foot.link.browsecategory': 'Browse by Category',
      'foot.copyright': '© 2027 PCCS Group Berhad (Bursa: 6068). All rights reserved.',
    }
  };

  // CN — full Simplified Chinese copy (2026-07-09). Untranslated keys fall back to T.en.
  T.cn = Object.assign({}, T.en, {
    'nav.story': '品牌故事',
    'nav.whatwedo': '核心业务',
    'nav.ourwork': '合作案例',
    'nav.ourgroup': '集团架构',
    'nav.sustainability': '永续未来',
    'nav.newsroom': '新闻中心',
    'nav.investors': '投资者关系',
    'nav.careers': '加入我们',
    'nav.contact': '联系我们',
    'nav.menu': '菜单',

    'hero.eyebrow': '成工业集团',
    'hero.line1': '智造<span class="g">未来<span class="hp">。</span></span>',
    'hero.line2': '',
    'hero.subline': '世界穿着我们的作品。',
    'news.tag': '我们做什么',
    'news.headline': '您的概念，我们的工程能力。',
    'hero.foot1': '成工业集团 · 创立于1973年 · 马来西亚交易所代码 6068',
    'hero.foot2': '设计 · 精工 · 交付',

    'belief.body': '在每一个品牌背后，都是创意、细节与交付的紧密串联。从赛场装备、日常成衣，到领口的一枚微小标签，我们将客户的构思，化作值得信赖的产品。',
    'belief.btn': '工程能力 <span>→</span>',
    'pur.eyebrow': '我们的理念',
    'pur.mission.label': '使命',
    'pur.mission.h': '为更美好的世界而投资',
    'pur.mission.body': '「投资」是指我们投入资源的去向，「更美好的世界」是指为下一代打造可持续的未来。',
    'pur.vision.label': '愿景',
    'pur.vision.h': '打造可持续发展、各方共荣的企业集团',
    'pur.cv.label': '核心价値观',
    'pur.cv.h': '以人为本 传承永续',
    'pur.cv.passion.t': '热忱',
    'pur.cv.passion.sub': '热爱工作、关爱他人、热爱生活',
    'pur.cv.care.t': '关怀',
    'pur.cv.care.sub': '关爱他人、关爱社区',
    'pur.cv.commit.t': '担当',
    'pur.cv.commit.sub': '对人负责、对产品负责、对社区负责',
    'pur.cv.sustain.t': '永续',
    'pur.cv.sustain.sub': '育才永续、产品永续、企业永续',

    'badge.eyebrow': '特殊工艺',
    'badge.h2': '您赋予徽章意义，<br>我们赋予它品质。',
    'badge.quote': '<span class="w">我们铸就的每一枚徽章，</span><span class="g">不只为被看见，更为承载荣耀。</span>',
    'badge.cite': '精工于质，而非流于形式。',
    'badge.body1': '一枚标识，必须像成衣一样耐穿——轮廓清晰，色彩恒久，历久弥新。',
    'badge.body2': '官方徽章，只托付给达到品牌严苛标准的制造方。因需而研，精工致用，被国际知名品牌信赖。',

    'wtd.eyebrow': '工程能力',
    'wtd.h2': '您负责构想，<br>技术实现交给我们。',
    'wtd.btn': '完整工程能力 <span>→</span>',
    'wtd1.title': '产品研发',
    'wtd1.body': '好点子，只有变成可量产的技术方案，才算真正的好产品。我们将需求、草图或参考转化为工厂可投产的技术流程，以及供您审定的实物样品。',
    'wtd2.title': '材料统筹',
    'wtd2.body': '性能，始于纱线。弹力、吸湿、克重、耐用——每项性能都在面料中定型，早于第一片衣片的裁剪。',
    'wtd3.title': '品控与交付',
    'wtd3.body': '质量并非最后一道检验，而是从裁剪起就融入每一道工序。我们于产线在线检验、生产途中抽检、出货之前终检。',

    'nums.eyebrow': '工程能力预览',
    'nums.h2': '量过，证过，<br>经得起时间。',
    'nums.stat1': '项专利',
    'nums.stat2': '名研发人员',
    'nums.stat3': '每年开版（款）',
    'nums.stat4': '每年样品（万件）',

    'sus.eyebrow': '永续未来',
    'sus.h2': '<span class="line">说到做到，</span><br><span class="line g">数字为证<span class="hp">。</span></span>',
    'sus.heroH1': '<span class="line">说到做到<span class="hp">。</span></span><span class="line g">数字为证<span class="hp">。</span></span>',
    'sus.body': '自 2018 财年起，按马来西亚交易所标准报告。本网站数据均取自已公布的可持续发展声明。',
    'sus.stat1': '吨 CO₂e 温室气体',
    'sus.stat2': '吉焦能源',
    'sus.stat3': '千瓦时可再生太阳能',
    'sus.focus': '四大焦点',
    'sus.focus1': '商业道德',
    'sus.focus2': '环境可持续',
    'sus.focus3': '社会稳定',
    'sus.focus4': '报告与指标',
    'sus.cert': '框架与认证：GRS · RCS · OEKO-TEX · ZDHC · Higg FEM · 柬埔寨 Better Factories · WRAP 金奖 2025 · 柬埔寨绿色工业奖 2025（银奖）。',
    'sus.note': '',

    'grp.eyebrow': '一套体系 ——「智造未来」',
    'grp.h2': '一门专业，<br>多种未来。',
    'grp1.tag': '智造成衣',
    'grp1.title': '科技运动服',
    'grp1.body': '从面料到特殊工艺，全链自持。',
    'grp2.tag': '以专业，护生命',
    'grp2.title': 'La Prima 医疗',
    'grp2.body': '专注医疗器械与健康科技，为亚太地区带来更好的医疗方案。',
    'grp3.tag': '金融',
    'grp3.title': 'EZFY',
    'grp3.body': '让信贷更简单，提供汽车、个人及医疗设备融资与保险服务。',

    'inv.eyebrow': '投资者',
    'inv.h2': '掌握更多环节。<br><span class="g">以平台创造价值。</span>',
    'inv.body': '成工业集团为全球领先品牌制造专业技术运动服，并持续掌握价值链中更高价值的环节：研发、特殊工艺，以及如今的协同面料开发。',
    'inv.btn': '投资者关系 <span>→</span>',
    'snap.title': '马来西亚交易所 · 6068',
    'snap.lab1': '当前股价',
    'snap.lab2': '财务数据',
    'snap.lab3': '实时数据接入',
    'snap.lab4': '发布审批',

    'career.eyebrow': '人才招聘',
    'career.h2': '来吧，让世界<br>穿上您的作品。',
    'career.body': '全球最大的运动品牌，就在这里铸就出来——由那些裁剪、织造、印花、缝制、测试和发货的人。那不是工厂活，那是工程，以百万计的规模。',
    'career.btn': '探索职业机会 <span>→</span>',

    'foot.belief': '智造未来',
    'foot.nav.story': '品牌故事',
    'foot.nav.whatwedo': '核心业务',
    'foot.nav.ourwork': '合作案例',
    'foot.nav.ourgroup': '集团架构',
    'foot.nav.sustainability': '永续未来',
    'foot.nav.newsroom': '新闻中心',
    'foot.nav.investors': '投资者关系 <span class="ar">↗</span>',
    'foot.nav.careers': '加入我们',
    'foot.nav.contact': '联系我们',
    'foot.desc': '全球顶级品牌信赖的幕后之手。五十多年来，我们设计、装饰、交付那些值得被骄傲穿上的标志。',
    'foot.h4.company': '公司',
    'foot.h4.stakeholders': '利益相关方',
    'foot.h4.contact': '联系方式',
    'foot.h4.engineering': '工程能力',
    'foot.h4.group': '集团',
    'foot.h4.responsibility': '责任与永续',
    'foot.h4.investors': '投资者',
    'foot.h4.connect': '联系',
    'foot.link.story': '品牌故事',
    'foot.link.whatwedo': '核心业务',
    'foot.link.ourwork': '合作案例',
    'foot.link.ourgroup': '集团架构',
    'foot.link.footprint': '全球布局',
    'foot.link.investors': '投资者关系',
    'foot.link.careers': '加入我们',
    'foot.link.sustainability': '可持续发展',
    'foot.link.newsroom': '新闻中心',
    'foot.link.hq': '这里是工作的起点。',
    'foot.link.overview': '概览',
    'foot.link.development': '产品研发',
    'foot.link.material': '材料统筹',
    'foot.link.mark': '特殊工艺',
    'foot.link.specialcraft': '特殊工艺',
    'foot.link.quality': '品控与交付',
    'foot.link.delivery': '后整与交付',
    'foot.link.onesystem': '集团业务',
    'foot.link.groupstory': '我们的故事',
    'foot.link.groupleadership': '领导层',
    'foot.link.leadership': '领导团队',
    'foot.link.values': '我们的价值观',
    'foot.link.metrics': '基础',
    'foot.link.focusareas': '重点领域',
    'foot.link.community': '公益与可持续发展',
    'foot.link.equitystory': '股权故事',
    'foot.link.documents': '报告与披露',
    'foot.link.governance': '管治标准',
    'foot.link.ircontact': '投资者关系',
    'foot.link.positions': '招聘职位',
    'foot.link.faq': '常见问题',
    'foot.link.allarticles': '全部文章',
    'foot.link.browsecategory': '按类别浏览',
    'foot.copyright': '© 2027 PCCS Group Berhad（马来西亚交易所代码：6068）。保留所有权利。',
  });

  function setLang(lang) {
    var dict = T[lang] || T.en;
    document.querySelectorAll('[data-t]').forEach(function(el) {
      var key = el.getAttribute('data-t');
      if (dict[key] !== undefined) {
        el.innerHTML = dict[key];
      }
    });
    document.querySelectorAll('.lang-btn').forEach(function(btn) {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
    });
    try { localStorage.setItem('pccs-lang', lang); } catch(e) {}
    document.documentElement.lang = lang === 'cn' ? 'zh-CN' : 'en';
  }

  // init language
  (function(){
    var stored = null;
    try { stored = localStorage.getItem('pccs-lang'); } catch(e) {}
    var currentFile = window.location.pathname.split('/').pop() || 'index.html';
    var pageLang = document.documentElement.getAttribute('data-lang') || (/-cn\.html$/.test(currentFile) ? 'cn' : 'en');
    setLang(pageLang || stored || DEFAULT_LANG);

    document.addEventListener('click', function(e) {
      var btn = e.target.closest('.lang-btn');
      if (btn) {
        if (!btn.getAttribute('href')) {
          e.preventDefault();
          setLang(btn.getAttribute('data-lang'));
        }
      }
    });
  })();

  /* ============ CHINESE PAGE COPY ============
     Chinese pages have their own HTML files. This small page layer translates
     the page-specific headings that are not part of the shared dictionary.
  ============================================== */
  (function(){
    function html(sel, value) {
      var el = document.querySelector(sel);
      if (el) el.innerHTML = value;
    }
    function textAll(sel, values) {
      document.querySelectorAll(sel).forEach(function(el, i) {
        if (values[i] !== undefined) el.textContent = values[i];
      });
    }
    if (document.documentElement.getAttribute('lang') === 'en') {
      if (document.querySelector('.ow-hero')) {
        html('.ow-eyebrow', 'Our Work');
        html('.ow-badge-kicker', 'The Badge');
        html('.ow-sectors-kicker', 'Sectors We Serve');
        html('.ow-how-kicker', 'How We Work');
        html('.ow-manifesto-kicker', 'Engineering Future');
        textAll('.ow-stat-l', ['Indoor sports apparel vendor','Countries shipped to','Patents held','Manufacturing countries']);
      }
      if (document.querySelector('.grp-hero')) {
        html('.grp-hero-eyebrow', 'PCCS Group');
        html('.grp-hero-card-label', 'The Group');
        html('.manifesto-kicker', 'The Manifesto');
        html('.onesys-kicker', 'One system');
        html('.story-kicker', 'Our Story');
        html('.footprint-kicker', 'Global Footprint');
        html('.leadership-kicker', 'Leadership');
        html('.values-kicker', 'Our Values');
        html('.values-intro', 'People first. A sustainable legacy.');
        textAll('.values-name', ['Passion','Care','Commitment','Sustainability']);
      }
      if (document.querySelector('.inv-hero')) {
        html('.inv-kicker', 'Equity Story');
        html('.inv-hero-kicker', 'Bursa Malaysia · Stock Code: 6068');
      }
      if (document.querySelector('.careers-page')) document.title = 'Careers at PCCS';
      return;
    }
    if (document.documentElement.getAttribute('lang') !== 'zh-CN') return;
    function htmlAll(sel, values) {
      document.querySelectorAll(sel).forEach(function(el, i) {
        if (values[i] !== undefined) el.innerHTML = values[i];
      });
    }

    var samplesNv = document.querySelector('.nums-grid:not(.sustainability-numbers) .nv[data-to="67000"]');
    if (samplesNv) {
      samplesNv.setAttribute('data-to', '6.7');
      samplesNv.textContent = '6.7';
    }

    if (document.body.classList.contains('engineering-page')) {
      document.title = '工程能力 · 成工业集团';
      html('.eng-hero-kicker', '核心业务');
      html('.eng-hero-h1', '<span class="line">您的概念<span class="hp">。</span></span><span class="line"><span class="accent">我们以工程实现<span class="hp">。</span></span></span>');
      html('.eng-hero-lead', '灵感是起点。难的是把它做成一百万件能上架、能洗五十次的成衣——面料、版型、特殊工艺，一处都不能少。');
      if (document.querySelector('.eng-hero-lead')) document.querySelector('.eng-hero-lead').style.fontSize = 'clamp(15px,1.35vw,22px)';
      html('.eng-chain-header .sec-k', '价值链');
      html('.eng-chain-header .sec-h2', '从创意到量产，<br>成工业的工程能力覆盖全链路。');
      textAll('.chain-card-name', ['灵感与需求','设计与工艺规格','面料协同开发','纸样与打样','特殊工艺','测试与合规','生产与品控','后整与交付']);
      textAll('.chain-card-tag', ['客户提出','自有','协同','自有','自有','自有','自有','自有']);
      textAll('.eng-pill', ['100+ 名研发人员','每年 3,000+ 款样品','每年 340+ 个 3D 纸样','约 1,500 吨面料 / 月','GRS','RCS','OEKO-TEX','ZDHC','Higg FEM','越南面料厂扩建中','50+ 项专利','刺绣','印花','热升华','无缝工艺','官方队徽','在生产一线 50 年','10+ 个生产基地','360+ 条生产线','每月约 470 万件成衣']);
      textAll('.eng-subsec-kicker', ['产品研发','材料统筹','特殊工艺','制造与质量','后整与交付']);
      htmlAll('.eng-subsec-h2', ['创意不经过工程化，<br>终究只是创意。','性能，<br>始于纱线。','超越客户标准，<br><span style="color:var(--mint)">经得起严苛考验。</span>','质量不是最后一道检验，<br>而是融入每一道工序。','开箱即卖，<br>准时交货。']);
      html('.eng-statement-body', '因此，成工业不断深化核心环节的自主把控。我们每多掌控一环，您的品牌就少一分风险。');
      html('.eng-explore-grid .eng-explore-card:nth-child(1) .eng-explore-h3', '永续未来');
      html('.eng-explore-grid .eng-explore-card:nth-child(1) .eng-explore-p', '说到做到，数字为证。自 2018 财年起，按马来西亚交易所上市规则持续进行可持续发展报告。');
      html('.eng-explore-grid .eng-explore-card:nth-child(1) .pill-btn', '查看我们的承诺 <span>&rarr;</span>');
      html('.eng-explore-grid .eng-explore-card:nth-child(2) .eng-explore-h3', '投资者关系');
      html('.eng-explore-grid .eng-explore-card:nth-child(2) .eng-explore-p', '年报、财报与马来西亚交易所公告，均按上市规则如实披露。');
      html('.eng-explore-grid .eng-explore-card:nth-child(2) .pill-btn', '查看投资者关系 <span>&rarr;</span>');
      html('.eng-explore-grid .eng-explore-card:nth-child(3) .eng-explore-h3', '加入我们');
      html('.eng-explore-grid .eng-explore-card:nth-child(3) .eng-explore-p', '参与创造世界所穿的产品。无论身处哪个岗位，您的每个决定都是工程。');
      html('.eng-explore-grid .eng-explore-card:nth-child(3) .pill-btn', '查看职位 <span>&rarr;</span>');
    }

    if (document.body.classList.contains('page-document') && document.querySelector('.ow-hero')) {
      document.title = '我们的作品 · 成工业集团';
      html('.ow-eyebrow', '我们的作品');
      html('.ow-hero-h1', '<span class="line">我们的作品<span class="hp">。</span></span><span class="line g">成就他们的品牌<span class="hp">。</span></span>');
      html('.ow-hero-sub', '五十多年来，成工业为全球顶尖品牌制造专业运动服。他们的名字印在产品上，我们的标准融入产品中。这就是我们的工作。');
      html('.ow-hero-statline', '<span>室内运动服供应商排名前三</span><span class="sep" aria-hidden="true">·</span><span>覆盖 30+ 个国家</span><span class="sep" aria-hidden="true">·</span><span>50+ 项专利</span><span class="sep" aria-hidden="true">·</span><span>四个生产国</span>');
      html('.ow-belief-quote', '每一个伟大品牌的印记，<br><em>背后都有我们的标准。</em>');
      html('.ow-badge-h2', '您赋予徽章意义。<br>我们赋予它品质。');
      html('.ow-badge-glass-quote', '一枚徽章，须经得起长年穿着与五十次洗涤，不开裂、不翘边、不褪色。这是工程，不是装饰。');
      textAll('.ow-badge-item h3', ['这是工程，不是装饰','官方队徽，交给值得信赖的人','把特殊工艺做成一门生意']);
      textAll('.ow-stat-l', ['室内运动服供应商排名前三','出口至 30 多个国家与地区','拥有 50 多项专利','四个生产国']);
      html('.ow-sectors-kicker', '业务领域');
      html('.ow-sectors-h2', '我们的制造，<br>无处不在。');
      html('.ow-how-kicker', '协作方式');
      html('.ow-how-h2', '带着标准规格来，<br>或者带着难题来。');
      html('.ow-how-p', '如果您有完整的工艺单，我们保质保量、准时交付；如果您遇到技术瓶颈或亟待开发的新品，我们同样能以工程实力与您协同攻关。从图纸到量产，我们都能接得住。');
      html('.ow-how .pill-btn', '了解工程能力 <span>&rarr;</span>');
      html('.ow-manifesto-h2', '五十多年的验证。<br>融入每一针每一线。');
      html('.ow-manifesto-sub', '如果您的下一件产品需要规模化的精准制造，我们已经准备了五十多年。欢迎与我们谈谈。');
      html('.ow-manifesto-btns .pill-btn-light', '了解工程能力 <span>&rarr;</span>');
    }

    if (document.body.classList.contains('page-document') && document.querySelector('.grp-hero')) {
      document.title = '成工业集团';
      html('.grp-hero-eyebrow', '成工业集团');
      html('.grp-hero-h1', '<span class="line"><span class="line-inner">一套体系<span class="hp">。</span></span></span><span class="line"><span class="line-inner"><em>创造无限未来<span class="hp">。</span></em></span></span>');
      html('.grp-hero-card-label', '关于集团');
      html('.grp-hero-foot', '<span>成工业集团 · 成立于 1973 年 · 马来西亚交易所 股票代码 6068</span><span>热忱 · 关怀 · 担当 · 永续</span>');
      html('.manifesto-kicker', '企业宣言');
      html('.manifesto-h2', '有些企业追逐未来。<br><span class="nowrap-desktop">我们，用工程把它造出来。</span>');
      html('.onesys-kicker', '集团业务');
      html('.onesys-h2', '智造<br><em>未来。</em>');
      html('.story-kicker', '我们的故事');
      html('.story-h2', '从三台缝纫机，<br>走到世界的球场。');
      html('.footprint-kicker', '全球布局');
      html('.footprint-h2', '业务覆盖马来西亚、<br>中国、柬埔寨、越南等地。');
      html('.leadership-kicker', '领导层');
      html('.leadership-h2', '多元视角，稳健治理。');
      html('.leadership-intro', '董事会汇聚执行、非执行及独立董事，以专业判断与独立监督推动集团长期发展。');
      html('.values-kicker', '我们的价值观');
      html('.values-intro', '以人为本，传承永续。');
      html('.group-cta-h2', '工程能力，<br>远不止于布料。');
      html('.group-cta-sub', '探索成工业背后的业务、数据与机会。');
      textAll('.values-name', ['热忱','关怀','担当','永续']);
      textAll('.onesys-card h3', ['服装工程','医疗工程','金融（EZFY）','酒店 · 餐饮']);
      textAll('.timeline th', ['年份','里程碑','里程碑']);
      document.querySelectorAll('.group-cta-pills .pill-btn').forEach(function(el, i) {
        var labels = ['工程能力','我们的作品','永续未来','投资者关系','加入我们'];
        if (labels[i]) el.innerHTML = labels[i] + ' <span>→</span>';
      });
    }

    if (document.body.classList.contains('page-document') && document.querySelector('.inv-hero')) {
      document.title = '投资者关系 · 成工业集团';
      html('.inv-hero-kicker', '马来西亚交易所 · 股票代码 6068');
      html('.inv-hero-h1', '<span class="line">掌控更多<span class="hp">。</span></span><span class="line"><span class="accent">创造价值<span class="hp">。</span></span></span>');
      html('.inv-hero-sub', '成工业为全球顶尖品牌制造专业运动服饰，涵盖研发、面料协同开发与特殊工艺。');
      if (document.querySelector('.inv-hero-sub')) document.querySelector('.inv-hero-sub').style.fontSize = 'clamp(14px,1.15vw,19px)';
      html('.inv-kicker', '股权故事');
      html('.inv-thesis-pull', '从成衣制造<br>走向<span class="accent">综合平台。</span>');
      textAll('.inv-thesis-body > p:not(.zh-tag)', ['成工业集团起初是一家成衣制造企业。五十多年来，我们持续向价值链上游延伸：从特殊工艺、产品开发，一路拓展至更专业的领域。价值链每完善一环，客户就少一道外包环节。','集团业务已实质转型为掌控设计研发与特殊工艺的综合平台。']);
      html('.inv-contact-intro', '投资者关系垂询：<br><span class="accent">面向投资者、媒体与分析师。</span>');
    }

    if (document.body.classList.contains('sustainability-page')) {
      document.title = '永续未来 · 成工业集团';
      html('.sustainability-hero .eyebrow', '永续未来');
      html('.sustainability-hero h1', '<span class="line">说到做到<span class="hp">。</span></span><span class="line g">数字为证<span class="hp">。</span></span>');
      html('.belief-copy p', '永续发展，不只是衡量成果，更在于持续改善我们的生产方式、关怀员工，并回馈我们所在的社区。');
      textAll('.sec-k', ['报告指标','重点领域','社区案例与里程碑行动','超越生产线']);
      html('.giving-back-heading', '回馈社会。');
    }

    if (document.body.classList.contains('careers-page')) {
      document.title = '加入成工业 · 成工业集团';
    }
  })();

  /* ============ ORIGINAL JS ============ */
  const stage = document.getElementById('heroStage');
  const siteHeroes = Array.prototype.slice.call(document.querySelectorAll('.site-hero:not(#heroStage)'));
  const nav = document.getElementById('siteNav');
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');

  (function initHeroSlider(){
    if (!stage) return;
    const slides=Array.prototype.slice.call(stage.querySelectorAll('[data-hero-slide]'));
    const dots=Array.prototype.slice.call(stage.querySelectorAll('[data-hero-dot]'));
    const controls=stage.querySelector('.hero-slider-controls');
    if (slides.length < 2 || !controls) return;
    const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let current=0; let timer=null; let paused=false;

    function show(index){
      current=(index + slides.length) % slides.length;
      slides.forEach(function(slide,i){ const active=i === current; slide.classList.toggle('is-active',active); slide.setAttribute('aria-hidden',String(!active)); });
      dots.forEach(function(dot,i){ if (i === current) dot.setAttribute('aria-current','true'); else dot.removeAttribute('aria-current'); });
    }
    function stop(){ if (timer) clearTimeout(timer); timer=null; }
    function schedule(){ stop(); if (reducedMotion || paused || document.hidden) return; timer=setTimeout(function(){ show(current + 1); schedule(); },5500); }
    function choose(index){ show(index); schedule(); }

    dots.forEach(function(dot){ dot.addEventListener('click',function(){ choose(Number(dot.dataset.heroDot)); }); });
    controls.addEventListener('mouseenter',function(){ paused=true; stop(); });
    controls.addEventListener('mouseleave',function(){ paused=false; schedule(); });
    controls.addEventListener('focusin',function(){ paused=true; stop(); });
    controls.addEventListener('focusout',function(event){ if (controls.contains(event.relatedTarget)) return; paused=false; schedule(); });
    document.addEventListener('visibilitychange',schedule);
    show(0); schedule();
  })();

  function setMenu(open){
    nav.classList.toggle('menu-open', open);
    mobileMenu.classList.toggle('open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  }

  menuToggle.addEventListener('click', function(){
    setMenu(!nav.classList.contains('menu-open'));
  });
  mobileMenu.addEventListener('click', function(e){
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && nav.classList.contains('menu-open')) setMenu(false);
  });

  // set the nav's full-width start value precisely, so the pill shrink is a smooth px->px transition
  function setNavFull(){
    const padX = innerWidth <= 900 ? 22 : 80;
    document.documentElement.style.setProperty('--nav-full', (innerWidth - padX * 2) + 'px');
  }
  setNavFull();
  addEventListener('resize', function(){
    setNavFull();
    if (innerWidth > 900 && nav.classList.contains('menu-open')) setMenu(false);
  });

  window.addEventListener('load', () => {
    setTimeout(() => {
      if (stage) stage.classList.add('expanded');
      siteHeroes.forEach(hero => hero.classList.add('hero-expanded'));
      setTimeout(() => nav.classList.add('nav-visible'), 550);
    }, 250);
  });

  let lastY = 0;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (y > 80) nav.classList.add('nav-scrolled');
    else if (y < 40) nav.classList.remove('nav-scrolled');

    if (y > 600) {
      if (y > lastY) nav.classList.add('nav-hidden');
      else nav.classList.remove('nav-hidden');
    } else {
      nav.classList.remove('nav-hidden');
    }
    lastY = y;
  }, {passive:true});

  // ---- scroll-driven parallax (zoom + downward drift) on tagged images ----
  (function(){
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const items = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]')).map(function(img){
      const parts = img.dataset.parallax.split(',').map(Number); // base, max, drift%
      const box = img.closest('.badge-image, .hero-frame, .site-hero, .careers-media') || img.parentElement;
      return { img: img, box: box, base: parts[0], max: parts[1], drift: parts[2] };
    });
    if (!items.length) return;
    let ticking = false;

    function update(){
      const vh = innerHeight;
      items.forEach(function(it){
        const r = it.box.getBoundingClientRect();
        let p = (vh - r.top) / (vh + r.height);   // 0 entering -> 1 leaving
        p = Math.max(0, Math.min(1, p));
        const scale = (it.base + p * it.max).toFixed(4);
        const ty = ((p - 0.5) * it.drift).toFixed(2);
        it.img.style.transform = 'translateY(' + ty + '%) scale(' + scale + ')';
      });
      ticking = false;
    }
    function onScroll(){ if (!ticking){ ticking = true; requestAnimationFrame(update); } }
    addEventListener('scroll', onScroll, {passive:true});
    addEventListener('resize', onScroll, {passive:true});
    update();
  })();

  // ---- global fade-up reveal on scroll (all images + text below the hero) ----
  (function(){
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sel = '.belief-copy, .badge-head, .badge-image, .badge-copy-col > p,'
      + '.wtd-head, .wtd-card, .nums-head, .num-cell, .grp-head, .grp-card,'
      + '.inv-head, .inv-copy, .snap, .careers-head, .careers-media,'
      + '.foot-top, .foot-lower, .foot-bottom, .logo-row';
    const els = Array.prototype.slice.call(document.querySelectorAll(sel));
    els.forEach(el => el.classList.add('rv'));
    // stagger children within grids
    document.querySelectorAll('.wtd-grid, .nums-grid, .grp-grid').forEach(grid => {
      Array.prototype.slice.call(grid.children).forEach((c, i) => c.style.setProperty('--d', (i * 0.1) + 's'));
    });
    if (reduce){ els.forEach(el => el.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(el => io.observe(el));
  })();

  // ---- count-up on the stats when scrolled into view ----
  (function(){
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const el = e.target, raw = el.dataset.to, to = +raw;
        const decimals = (raw.split('.')[1] || '').length;
        const dur = 1500, t0 = performance.now();
        (function tick(t){
          const p = Math.min((t - t0) / dur, 1);
          const val = (1 - Math.pow(1 - p, 3)) * to;
          el.textContent = decimals
            ? val.toFixed(decimals)
            : Math.round(val).toLocaleString('en-US');
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('.nv[data-to]').forEach(el => io.observe(el));
  })();

  // ---- sustainability community examples slider ----
  (function(){
    const track = document.querySelector('[data-community-track]');
    const prev = document.querySelector('[data-community-prev]');
    const next = document.querySelector('[data-community-next]');
    const count = document.querySelector('[data-community-count]');
    if (!track || !prev || !next) return;
    const cards = Array.prototype.slice.call(track.children);
    function step(){
      const card = cards[0];
      if (!card) return 0;
      return card.getBoundingClientRect().width + 24;
    }
    function updateCount(){
      if (!count) return;
      const index = Math.min(cards.length - 1, Math.round(track.scrollLeft / Math.max(step(), 1)));
      count.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(cards.length).padStart(2, '0');
    }
    prev.addEventListener('click', function(){ track.scrollBy({left:-step(), behavior:'smooth'}); });
    next.addEventListener('click', function(){ track.scrollBy({left:step(), behavior:'smooth'}); });
    track.addEventListener('scroll', updateCount, {passive:true});
    addEventListener('resize', updateCount, {passive:true});
    updateCount();
  })();

(function hydrateContactEmail(){
  function apply(email){
    if(!email) return;
    document.querySelectorAll("[data-contact-email=\"info\"]").forEach(function(el){
      if(el.tagName === "A"){
        el.href = "mailto:" + email;
        // Preserve existing leading icons/whitespace by replacing only the trailing email text
        el.textContent = email;
      } else {
        // span — keep the ✉ icon and replace just the address
        el.textContent = "✉  " + email;
      }
    });
  }
  function basePath(){
    // pccs-home.js is included from pages one or two levels deep. Derive relative path.
    var scripts = document.getElementsByTagName("script");
    for (var i = 0; i < scripts.length; i++){
      var s = scripts[i].src || "";
      var m = s.match(/^(.*\/)assets\/js\/pccs-home\.js/);
      if(m) return m[1];
    }
    return "";
  }
  var isZh = (document.documentElement.lang || "").toLowerCase().startsWith("zh");
  var url = basePath() + "content/contact-content.json";
  fetch(url).then(function(r){ return r.ok ? r.json() : null; }).then(function(data){
    if(!data) return;
    var lang = isZh ? (data.zh || data.en) : (data.en || data.zh);
    if(lang && lang.info_email) apply(lang.info_email);
  }).catch(function(){});
})();
