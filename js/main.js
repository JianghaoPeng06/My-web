/* =============================================================
   JasperPeng — main.js

   页头页脚现在是静态 HTML（由 build.ps1 从 partials/ 同步），
   所以这里只负责「行为」，不负责「结构」。
   即使这个文件加载失败，页面依然是可导航的完整站点。

   01 工具    02 页头滚动   03 下拉面板   04 移动导航
   05 搜索    06 入场动画   07 星体（史莱姆）  08 文章页（08b 插图放大）
   09 分类页  10 角色页（10b 漫画地图 10c 条漫阅读 10d 留言板）  11 语言  12 跳转过渡
   ============================================================= */
(function () {
  'use strict';

  var D = window.JP || { SECTIONS: [], ARTICLES: [], CHARACTERS: [] };
  var SECTIONS = D.SECTIONS, ARTICLES = D.ARTICLES, CHARACTERS = D.CHARACTERS || [];

  /* ---------- 01 工具 ---------- */
  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 性能分三档（2026-10-14 改；10-05 第一版只有「轻量 = 全停」）：
     · 完整：电脑。
     · 减配 .is-mid：手机 / 平板（触屏为主），或 CPU ≤ 4 核、内存 ≤ 4GB 的设备。动效都保留，换成更省的做法：
       史莱姆球彩光 5 → 3 团、去掉混合模式和颗粒层；顶栏模糊半径调小；漫画页光尘减半、网格 1.5 倍分辨率。
     · 静止 .is-lite：开了省流量，或内存 ≤ 2GB（只有 Chrome 系报这个数）。一直在动的装饰全部停下，画面停在静止的样子。
     第一版用「≤ 4 核或 ≤ 4GB」直接判成全停 —— 手机几乎全中（iPhone 的 Safari 报的核数还不准），用户发现手机上动效全没了。
     所以「静止」不再看核数，只看省流量和真正的小内存。拖动、点击、史莱姆球的按拖在哪一档都照常。样式见 style.css 22 */
  var MEM = navigator.deviceMemory || 8, CORES = navigator.hardwareConcurrency || 8;
  var LITE = !!(navigator.connection && navigator.connection.saveData) || MEM <= 2;
  var MID = !LITE && (matchMedia('(pointer: coarse)').matches || CORES <= 4 || MEM <= 4);
  if (LITE) document.documentElement.classList.add('is-lite');
  if (MID)  document.documentElement.classList.add('is-mid');
  var isDesktop = function () { return matchMedia('(min-width: 901px)').matches; };
  var BODY = document.body;
  var BASE = BODY.getAttribute('data-base') || '';
  var PAGE = BODY.getAttribute('data-page') || 'home';
  var FILE = location.protocol === 'file:';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function url(p) { return BASE + p; }

  /* ---------- 图片格式 ----------
     data.js 里只写 slug，真实扩展名来自 build.ps1 生成的 js/assets.js。
     占位图就是真实的 <slug>.png —— 换图 = 用自己的图盖掉同名文件，
     什么都不用删、连构建都不用跑，刷新页面就是新图。

     想换成别的格式（.jpg / .webp）也行：丢进同一个目录，
     再双击根目录的「刷新图片.cmd」让清单重排一次序。

     兜底：图片加载失败时按 IMG_EXT 顺序换扩展名重试 ——
     清单过期（换了格式还没刷新）时救场。
     以前那套「主动探测同名真图」（AUTO_FIND_IMAGES）连同它的一堆 404 一起删了：
     占位图现在就叫 <slug>.png，盖掉就生效，没有可探的东西了。 */
  var IMG_EXT = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.svg'];

  function baseOf(src) {
    return String(src).replace(/[?#].*$/, '').replace(/\.[a-z0-9]+$/i, '');
  }
  /* 换扩展名重试 */
  function fixImg(img) {
    var src = img.getAttribute('src') || '';
    if (src.indexOf('assets/images/') < 0) return;
    var base = baseOf(src), n = +(img.getAttribute('data-ext') || 0);
    while (n < IMG_EXT.length && base + IMG_EXT[n] === src) n++;   /* 跳过当前这个 */
    if (n >= IMG_EXT.length) { img.removeAttribute('data-ext'); return; }
    img.setAttribute('data-ext', n + 1);
    img.setAttribute('src', base + IMG_EXT[n]);
  }
  /* img 的 error 不冒泡，只能在捕获阶段接 */
  document.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG') fixImg(e.target);
  }, true);
  /* 透明底图片（2026-10-16，用户：PNG 的透明底被垫成了灰底，要能透过它看到背景）。
     图框的 Oat 底色只在「图还没出来 / 加载失败」时垫着；图一加载好，就给图片加 is-loaded、给图框加 has-img，
     CSS 把底色去掉（style.css「透明底图片」）。load 也不冒泡，同样在捕获阶段接；
     main.js 跑起来之前就已经加载好的图，启动时补一遍（见文件末尾） */
  function markImg(img) {
    if (!img.naturalWidth) return;
    img.classList.add('is-loaded');
    if (img.parentNode && img.parentNode.classList) img.parentNode.classList.add('has-img');
  }
  document.addEventListener('load', function (e) {
    if (e.target && e.target.tagName === 'IMG') markImg(e.target);
  }, true);

  /* 每篇文章有自己的页面 articles/<slug>/（build.ps1 生成）。
     旧的 article.html?a=<slug> 还在，但只是个跳转页。 */
  function artUrl(slug) { return url('articles/' + encodeURIComponent(slug) + '/' + (FILE ? 'index.html' : '')); }
  /* 分类链接。带 to: 的分类不生成自己的页面，直接指向别处
     —— 角色板块的「原创角色」就指向那个固定深色的选角色页。 */
  function catUrl(sec, slug) {
    var c = catOf(sec, slug);
    var p = (c && c.to) ? c.to : (sec.dir + '/' + slug + '/');
    if (FILE) {
      if (/\/$/.test(p))       p += 'index.html';
      else if (/\/\?/.test(p)) p = p.replace('/?', '/index.html?');
    }
    return url(p);
  }
  function secOf(k) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].key === k) return SECTIONS[i]; return null; }
  function catOf(sec, s) { if (!sec || !sec.cats) return null;
    for (var i = 0; i < sec.cats.length; i++) if (sec.cats[i].slug === s) return sec.cats[i]; return null; }
  function artOf(s) { for (var i = 0; i < ARTICLES.length; i++) if (ARTICLES[i].slug === s) return ARTICLES[i]; return null; }
  function newestFirst(a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }
  /* 分类里的文章，新的在前。pinFirst 为真时，data.js 里标了 pin: true 的
     排到最前（置顶的几篇之间也按新旧排）—— 只有分类页这么用。 */
  function byCat(k, c, pinFirst) {
    return ARTICLES.filter(function (a) { return a.section === k && a.cat === c; })
                   .sort(function (a, b) {
                     if (pinFirst && a.pin !== b.pin) return a.pin ? -1 : 1;
                     return newestFirst(a, b);
                   });
  }

  /* ---------- 继续阅读的推荐 ----------
     每篇文章在 data.js 里有一个 weight（1–5，读者看不到）。
     候选是同一板块的其他文章，得分 = 权重 × 相关度：
       同分类 ×3，同板块不同分类 ×1；每多一个相同标签再 ×1.25
     然后按得分做「加权随机抽样」挑 n 篇 —— 分高的更常出现，
     但分低的也有机会，每次打开推荐会有些变化，不会永远是同样三篇。
     同板块凑不够 n 篇时，才从其他板块按权重补。 */
  function tagKeys(a) {
    return (a.tags || []).map(function (x) { return typeof x === 'string' ? x : (x['zh-Hans'] || ''); });
  }
  function recommend(a, n) {
    var mine = tagKeys(a);
    function score(x) {
      var s = x.weight || 3;
      if (x.cat === a.cat) s *= 3;
      tagKeys(x).forEach(function (k) { if (mine.indexOf(k) > -1) s *= 1.25; });
      return s;
    }
    /* Efraimidis–Spirakis：key = rand^(1/score)，取 key 最大的 n 个 */
    function pick(list, k) {
      return list.map(function (x) { return { x: x, k: Math.pow(Math.random(), 1 / score(x)) }; })
                 .sort(function (p, q) { return q.k - p.k; })
                 .slice(0, k).map(function (p) { return p.x; });
    }
    var same = ARTICLES.filter(function (x) { return x.slug !== a.slug && x.section === a.section; });
    var out = pick(same, n);
    if (out.length < n) {
      var rest = ARTICLES.filter(function (x) { return x.slug !== a.slug && x.section !== a.section; });
      out = out.concat(pick(rest, n - out.length));
    }
    return out;
  }

  /* 本地 file:// 打开时补全目录索引名（服务器上保持整洁地址） */
  function patchDirLinks() {
    if (!FILE) return;
    /* file:// 下浏览器不会把目录地址解析成 index.html，要自己补。
       带查询串的目录链接（characters/?c=xxx）同样得补，否则一样打不开。 */
    $$('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (!h || /^(https?:|mailto:|tel:|data:|#)/.test(h)) return;
      if (/\/$/.test(h))        a.setAttribute('href', h + 'index.html');
      else if (/\/\?/.test(h))  a.setAttribute('href', h.replace('/?', '/index.html?'));
    });
  }

  /* ---------- 11 语言（简 / 繁 / 英 / 日）----------
     只翻译界面文案，文章正文保持原语言 */
  var LANGS = [
    { code: 'zh-Hans', label: '简体中文 中国大陆',     html: 'zh-CN' },
    { code: 'zh-Hant', label: '繁體中文 台灣',         html: 'zh-TW' },
    { code: 'en',      label: 'English United States', html: 'en' },
    { code: 'ja',      label: '日本語 日本',            html: 'ja' }
  ];
  var I18N = {
    'zh-Hans': { skip:'跳到主要内容', archive:'档案', archiveTitle:'最近更新', posterCap:'认识我们的新朋友，nijiehon Serif。', home:'主页', toHome:'回到首页', more:'查看更多', reading:'继续阅读', otherIn:'的其他文章',
      count:' 篇内容', soon:'暂未开放', search:'搜索文章、作品、角色…', noResult:'没有找到相关内容',
      bodyOriginal:'正文保持写作时的原文，未作翻译。', notFound:'没有找到这篇文章', notFoundDesc:'链接可能已经失效，或者这篇内容还没有发布。',
      charsReading:'角色相关文章', emptyTitle:'这个分类还没有内容', emptyDesc:'先去看看其他板块，或者回到首页。',
      category:'分类', viewRes:'查看资源', all:'全部', year:'年份', version:'版本', region:'地图',
      pinned:'置顶', zoomClose:'关闭', toc:'本文目录', zoomHint:'双击或滚轮放大 · 拖动查看细节', searchTip:'可搜标题、标签、分类、正文；空格分隔多个关键词',
      nfTitle:'这个页面不存在', nfDesc:'链接可能已经失效，或者地址输错了。', nfSearch:'搜索', share:'分享', copied:'链接已复制', author:'作者',
      comicsHint:'拖动浏览，点开章节开始阅读', comicsRead:'开始阅读', comicsBack:'回到章节地图', comicsNext:'下一话', comicsEnd:'本话完', comicsEmpty:'这一话的页面还没有上传。', comicsMissing:'没有找到这一话',
      msgTitle:'留言板', msgLede:'想说什么都可以，在这里留下你的话。', msgSoon:'留言板即将开放', msgSoonDesc:'后台还在搭建中。想说什么，可以先发邮件给我。', msgMail:'发邮件', msgFail:'留言板暂时连不上', msgFailDesc:'可能是网络问题，稍后再试；着急的话可以先发邮件给我。',
      msgNote:'注意：使用 QQ 邮箱时可显示对应头像',
      boardLimited:'（限时）' },
    'zh-Hant': { skip:'跳到主要內容', archive:'檔案', archiveTitle:'最近更新', posterCap:'認識我們的新朋友，nijiehon Serif。', home:'首頁', toHome:'回到首頁', more:'查看更多', reading:'繼續閱讀', otherIn:'的其他文章',
      count:' 篇內容', soon:'尚未開放', search:'搜尋文章、作品、角色…', noResult:'找不到相關內容',
      bodyOriginal:'正文保持寫作時的原文，未作翻譯。', notFound:'找不到這篇文章', notFoundDesc:'連結可能已失效，或這篇內容尚未發布。',
      charsReading:'角色相關文章', emptyTitle:'這個分類還沒有內容', emptyDesc:'先看看其他版塊，或回到首頁。',
      category:'分類', viewRes:'檢視資源', all:'全部', year:'年份', version:'版本', region:'地圖',
      pinned:'置頂', zoomClose:'關閉', toc:'本文目錄', zoomHint:'雙擊或滾輪放大 · 拖動查看細節', searchTip:'可搜尋標題、標籤、分類、正文；以空格分隔多個關鍵字',
      nfTitle:'這個頁面不存在', nfDesc:'連結可能已經失效，或者網址輸入錯誤。', nfSearch:'搜尋', share:'分享', copied:'連結已複製', author:'作者',
      comicsHint:'拖動瀏覽，點開章節開始閱讀', comicsRead:'開始閱讀', comicsBack:'回到章節地圖', comicsNext:'下一話', comicsEnd:'本話完', comicsEmpty:'這一話的頁面還沒有上傳。', comicsMissing:'找不到這一話',
      msgTitle:'留言板', msgLede:'想說什麼都可以，在這裡留下你的話。', msgSoon:'留言板即將開放', msgSoonDesc:'後台還在搭建中。想說什麼，可以先寄信給我。', msgMail:'寄信', msgFail:'留言板暫時連不上', msgFailDesc:'可能是網路問題，稍後再試；著急的話可以先寄信給我。',
      msgNote:'注意：使用 QQ 信箱時可顯示對應頭像',
      boardLimited:'（限時）' },
    en: { skip:'Skip to content', archive:'Archive', archiveTitle:'Recently published', posterCap:'Meet our new friend, nijiehon Serif.', home:'Home', toHome:'Back to home', more:'View more', reading:'Keep reading', otherIn:' — more',
      count:' items', soon:'Coming soon', search:'Search articles, works, characters…', noResult:'No results found',
      bodyOriginal:'The article text is kept in the language it was written in, untranslated.', notFound:'Article not found', notFoundDesc:'The link may have expired, or this piece is not published yet.',
      charsReading:'Reading on the characters', emptyTitle:'Nothing here yet', emptyDesc:'Try another section, or head back home.',
      category:'Category', viewRes:'View resources', all:'All', year:'Year', version:'Version', region:'Region',
      pinned:'Pinned', zoomClose:'Close', toc:'On this page', zoomHint:'Double-click or scroll to zoom · drag to pan', searchTip:'Search titles, tags, categories and text; separate keywords with spaces',
      nfTitle:'This page doesn’t exist', nfDesc:'The link may have expired, or the address was mistyped.', nfSearch:'Search', share:'Share', copied:'Link copied', author:'Author',
      comicsHint:'Drag to explore · open a chapter to start reading', comicsRead:'Start reading', comicsBack:'Back to the chapter map', comicsNext:'Next', comicsEnd:'End of chapter', comicsEmpty:'The pages for this chapter haven’t been uploaded yet.', comicsMissing:'Chapter not found',
      msgTitle:'Message Board', msgLede:'Say anything you like — leave a message here.', msgSoon:'The message board is opening soon', msgSoonDesc:'It’s still being set up. In the meantime, feel free to send me an email.', msgMail:'Send an email', msgFail:'Can’t reach the message board right now', msgFailDesc:'It may be a network issue — please try again later, or send me an email.',
      msgNote:'Note: comment with a QQ Mail address and your QQ avatar will be shown',
      boardLimited:' (limited)' },
    ja: { skip:'本文へスキップ', archive:'アーカイブ', archiveTitle:'最近の更新', posterCap:'新しい友だち、nijiehon Serif をご紹介します。', home:'ホーム', toHome:'ホームへ戻る', more:'もっと見る', reading:'続けて読む', otherIn:'の他の記事',
      count:' 件', soon:'準備中', search:'記事・作品・キャラクターを検索…', noResult:'該当する内容が見つかりません',
      bodyOriginal:'本文は執筆時の言語のまま、翻訳していません。', notFound:'記事が見つかりません', notFoundDesc:'リンクが無効か、まだ公開されていない可能性があります。',
      charsReading:'キャラクター関連の記事', emptyTitle:'まだコンテンツがありません', emptyDesc:'他のセクションを見るか、ホームへ戻ってください。',
      category:'カテゴリ', viewRes:'リソースを見る', all:'すべて', year:'年', version:'版', region:'地域',
      pinned:'固定', zoomClose:'閉じる', toc:'目次', zoomHint:'ダブルクリック・ホイールで拡大 · ドラッグで移動', searchTip:'タイトル・タグ・カテゴリ・本文を検索。スペースで複数キーワード',
      nfTitle:'このページは存在しません', nfDesc:'リンクが無効になったか、アドレスが間違っている可能性があります。', nfSearch:'検索', share:'共有', copied:'リンクをコピーしました', author:'著者',
      comicsHint:'ドラッグで移動、章を開いて読む', comicsRead:'読む', comicsBack:'チャプターマップへ', comicsNext:'次の話', comicsEnd:'この話はここまで', comicsEmpty:'この話のページはまだアップロードされていません。', comicsMissing:'この話が見つかりません',
      msgTitle:'メッセージボード', msgLede:'なんでも気軽に、ここにメッセージを残してください。', msgSoon:'メッセージボードはまもなく公開', msgSoonDesc:'ただいま準備中です。それまではメールでどうぞ。', msgMail:'メールを送る', msgFail:'メッセージボードに接続できません', msgFailDesc:'ネットワークの問題かもしれません。時間をおいて再度お試しいただくか、メールでどうぞ。',
      msgNote:'ご注意：QQ メールを使うと、QQ のアイコンが表示されます',
      boardLimited:'（期間限定）' }
  };
  /* 没手动选过语言的访客，跟随浏览器 / 系统的语言设置（2026-10-15，用户要求「首先跟随用户，其次用户还能在右下角改」）。
     按访客偏好的语言顺序，找第一个网站有的：繁体看 Hant 标记或地区（台湾、香港、澳门），其余中文是简体；
     四种都不是的（比如法语、韩语）显示英文 —— 比中文更可能看得懂。
     在右下角手动选过的存在 localStorage 'jp-lang'，以手动选的为准。扉页 index.html 里有同样一段，两处要一起改。 */
  function browserLang() {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i]).toLowerCase();
      if (/^zh-(hant|tw|hk|mo)\b/.test(l)) return 'zh-Hant';
      if (/^zh\b/.test(l)) return 'zh-Hans';
      if (/^ja\b/.test(l)) return 'ja';
      if (/^en\b/.test(l)) return 'en';
    }
    return 'en';
  }
  var LANG = '';
  try { LANG = localStorage.getItem('jp-lang') || ''; } catch (e) {}
  if (!I18N[LANG]) LANG = browserLang();
  function t(k) { return (I18N[LANG] && I18N[LANG][k]) || I18N['zh-Hans'][k] || k; }

  /* ---------- 多语言字段取值 ----------
     data.js 里的四语字段：{ 'zh-Hans':…, 'zh-Hant':…, en:…, ja:… }
     专有名词用 P() 生成，四语同形，天然不翻译。 */
  function T(field) {
    if (field == null) return '';
    if (typeof field === 'string') return field;      /* 兼容纯字符串 */
    return field[LANG] || field['zh-Hans'] || '';
  }

  /* 日期按语言本地化，不在数据里写死 */
  var DATE_LOCALE = { 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW', en: 'en-US', ja: 'ja-JP' };
  function fmtDate(iso) {
    try {
      return new Intl.DateTimeFormat(DATE_LOCALE[LANG] || 'zh-CN',
        { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso + 'T00:00:00'));
    } catch (e) { return iso; }
  }
  /* 阅读时长：数字 + 各语言量词 */
  var READ_FMT = { 'zh-Hans': '# 分钟阅读', 'zh-Hant': '# 分鐘閱讀', en: '# min read', ja: '約 # 分' };
  function fmtRead(min) {
    if (!min) return '';
    return (READ_FMT[LANG] || READ_FMT['zh-Hans']).replace('#', min);
  }

  /* ---------- 解析静态 HTML 上的 data-t 路径 ----------
     页头页脚是 build.ps1 生成的静态标签（没有 JS 也能导航），
     但标签上带 data-t="s.works.label" 这样的路径，
     切换语言时由这里把文案换掉。 */
  function resolvePath(path) {
    var p = path.split('.');
    var kind = p[0];
    if (kind === 'ui') return t(p[1]);
    /* 顶栏精选栏里的文章（data.js 文章上的 menu：true 用标题，L(...) 用短名） */
    if (kind === 'm') { var ma = artOf(p[1]); return ma && ma.menu ? T(ma.menu === true ? ma.title : ma.menu) : null; }
    var sec = secOf(p[1]);
    if (!sec) return null;
    if (kind === 's') return T(sec[p[2]]);
    if (kind === 'c') {
      var c = catOf(sec, p[2]);
      return c ? T(c[p[3]]) : null;
    }
    var idx = parseInt(p[2], 10);
    if (kind === 'f') return sec.feature && sec.feature[idx] ? T(sec.feature[idx].label) : null;
    if (kind === 'l') return sec.links && sec.links[idx] ? T(sec.links[idx].label) : null;
    if (kind === 'n') return sec.notes && sec.notes[idx] ? T(sec.notes[idx][p[3]]) : null;
    return null;
  }

  /* ---------- 02 页头滚动状态（单一 rAF 节流）---------- */
  (function headerScroll() {
    var hdr = $('[data-header]'), toTop = $('[data-totop]');
    var ticking = false;
    function update() {
      var y = scrollY;
      if (hdr) hdr.classList.toggle('is-scrolled', y > 8);
      if (toTop) toTop.classList.toggle('is-on', y > 640);
      ticking = false;
    }
    addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
    if (toTop) toTop.addEventListener('click', function () {
      scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  })();

  /* 展开面板的内容左边缘对齐顶栏第一个导航项（Figma 的排布）。
     不写死 761px —— 中英日文标签宽度不同，量出来才对得上。
     换语言、改窗宽都要重量一次。 */
  /* 面板换了语言 / 换了窗宽，内容高度也会变，共用背景要跟着重量一次。
     真正的实现挂在下面的 dropdowns 里，这里先留个空壳，免得调用顺序出错。 */
  var remeasureMenu = function () {};
  function alignMenus() {
    var hdr = $('[data-header]'), first = $('.nav .nav__link');
    if (!hdr || !first) return;
    if (!isDesktop()) { hdr.style.removeProperty('--menu-left'); return; }
    var l = first.getBoundingClientRect().left;
    hdr.style.setProperty('--menu-left', Math.max(0, Math.round(l)) + 'px');
    remeasureMenu();
  }
  addEventListener('resize', alignMenus);

  /* ---------- 03 下拉面板 ----------
     六块面板装在同一个舞台 .menu-stage 里，舞台自己就是那块白底。三种情形：

       从无到有   舞台高度 0 → h（这就是帘幕），内容自上而下淡入
       面板横移   高度 h₁ → h₂ 连续补间，两块内容按指针方向横向交接；
                  帘幕一步都不播 —— 指针没离开顶栏，这块白底就一直在
       彻底收起   高度 → 0

     之前是「先 hide 再 show」，横移时先收起又展开，中间必然塌一下。
     现在 show() 里不再调 hide()，让位的那块走 leave()，两件事同时发生。 */
  (function dropdowns() {
    var triggers = $$('[data-menu]');
    var scrim = $('[data-scrim]'), hdr = $('[data-header]'), bg = $('[data-menu-stage]');
    if (!triggers.length) return;
    /* pinned 记的是「点过哪一项」，不是一个笼统的开关。
       以前是布尔值：点 A 固定住之后，碰一下 B（触屏上 mouseenter / focus
       会先把 B 展开），紧接着的那次 click 看到「已展开 + 已固定」就把舞台收了 ——
       用户得再点一次 B 才能打开。现在只有「再点同一项」才收起。 */
    var open = null, closeT = null, pinned = null;

    function panelOf(trg) { return $('#' + trg.getAttribute('aria-controls')); }
    /* 面板本身没有内外边距，高度就是内容块的高度 */
    function heightOf(p) { return Math.ceil(p.getBoundingClientRect().height); }

    function setBg(h, swap) {
      if (!bg) return;
      bg.classList.toggle('is-swap', !!swap);
      bg.style.setProperty('--menu-h', h + 'px');
      bg.classList.add('is-on');
    }
    /* 让位：留在原地把内容淡出，动画放完再摘类。
       计时器挂在元素上 —— 连着扫过三四个面板时，各自的清理互不干扰。 */
    function leave(p, dx) {
      p.classList.remove('is-open', 'is-swap-in');
      p.style.setProperty('--dx', dx + 'px');
      p.classList.add('is-leaving');
      p.setAttribute('aria-hidden', 'true');
      clearTimeout(p._leaveT);
      p._leaveT = setTimeout(function () { p.classList.remove('is-leaving'); }, 240);
    }

    function show(trg) {
      if (open === trg) return;
      var p = panelOf(trg);
      if (!p) return;
      var prev = open, swap = !!prev, dx = 0;

      if (prev) {
        dx = triggers.indexOf(trg) > triggers.indexOf(prev) ? 18 : -18;
        prev.setAttribute('aria-expanded', 'false');
        var pp = panelOf(prev);
        if (pp) leave(pp, dx);
      }
      /* 可能正巧是刚让出去、还在淡出的那一块，先把它救回来 */
      clearTimeout(p._leaveT);
      p.classList.remove('is-leaving');

      if (swap) { p.style.setProperty('--dx', dx + 'px'); p.classList.add('is-swap-in'); }
      else       { p.classList.remove('is-swap-in'); }
      p.classList.add('is-open');
      p.setAttribute('aria-hidden', 'false');
      trg.setAttribute('aria-expanded', 'true');
      setBg(heightOf(p), swap);
      if (scrim) scrim.classList.add('is-on');
      if (hdr) hdr.classList.add('is-menu-open');
      open = trg;
      /* 横移动画放完就把 is-swap-in 摘掉，恢复常态（收起时才有帘幕可播） */
      if (swap) {
        clearTimeout(p._swapT);
        p._swapT = setTimeout(function () { p.classList.remove('is-swap-in'); }, 360);
      }
    }

    function close() {
      if (!open) return;
      var p = panelOf(open);
      if (p) {
        clearTimeout(p._swapT);
        /* 横移动画还没放完就收起：先摘 is-swap-in（它关掉了 transition、
           而且 animation-fill-mode 会把内容按住在终态），强制回流让状态落定，
           再摘 is-open，淡出才有得播。 */
        if (p.classList.contains('is-swap-in')) { p.classList.remove('is-swap-in'); void p.offsetWidth; }
        p.classList.remove('is-open');
        p.setAttribute('aria-hidden', 'true');
      }
      open.setAttribute('aria-expanded', 'false');
      if (bg) { bg.classList.remove('is-on', 'is-swap'); bg.style.removeProperty('--menu-h'); }
      if (scrim) scrim.classList.remove('is-on');
      if (hdr) hdr.classList.remove('is-menu-open');
      open = null; pinned = null;
    }

    /* 换语言 / 改窗宽之后内容高度变了，背景要重新贴合（alignMenus 里调） */
    remeasureMenu = function () {
      if (!open || !bg) return;
      var p = panelOf(open);
      if (p) bg.style.setProperty('--menu-h', heightOf(p) + 'px');
    };

    /* 悬停预览只给真鼠标。触屏上点一下也会补发 mouseenter，
       那一下不能算「悬停」，交给下面的 click 处理。 */
    var isMouse = function (e) { return !e.pointerType || e.pointerType === 'mouse'; };

    triggers.forEach(function (trg) {
      trg.addEventListener('pointerenter', function (e) {
        if (isDesktop() && isMouse(e)) { clearTimeout(closeT); show(trg); }
      });
      /* 只有键盘 Tab 过来才算「聚焦即展开」；点击带来的聚焦交给 click */
      trg.addEventListener('focus', function () {
        var kb = true;
        try { kb = trg.matches(':focus-visible'); } catch (e) {}
        if (isDesktop() && kb) show(trg);
      });
      /* hover 已经展开时，点击是「固定住」而不是关闭 ——
         否则鼠标移上去自动展开、再一点就收起，用户会以为点了没反应。
         固定的就是这一项时再点才收起；点别的项是直接切过去。 */
      trg.addEventListener('click', function (e) {
        e.preventDefault();
        clearTimeout(closeT);
        if (open !== trg)        { show(trg); pinned = trg; }
        else if (pinned !== trg) { pinned = trg; }
        else                     { close(); }
      });
    });

    /* 收起只看「指针有没有离开顶栏」。面板是 <header> 的子节点，
       所以导航项之间、导航项和面板之间怎么走都不会触发 mouseleave ——
       用户要的「没离开导航栏就别收起」由 DOM 结构本身保证，不靠计时器赌。
       留 120ms 宽限，是给擦着边缘走位留的余量。 */
    if (hdr) {
      hdr.addEventListener('pointerleave', function (e) { if (isMouse(e) && !pinned) closeT = setTimeout(close, 120); });
      hdr.addEventListener('pointerenter', function () { clearTimeout(closeT); });
    }
    /* 点到或划到舞台以外的任何地方就收起 —— 触屏上用户点了 / 划了空白处，
       就是要离开这个选择界面。按下的那一刻就判，所以「划一下」也算，
       不用等抬手（划动不会产生 click，以前只靠 scrim 的 click 收不起来）。
       导航项本身除外：点导航项是切换，交给上面的 click。 */
    document.addEventListener('pointerdown', function (e) {
      if (!open) return;
      var el = e.target;
      if (el && el.closest && (el.closest('[data-menu-stage]') || el.closest('[data-menu]'))) return;
      close();
    }, true);
    if (scrim) scrim.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    addEventListener('resize', function () { if (!isDesktop()) close(); });
  })();

  /* ---------- 04 移动导航 ---------- */
  (function mobileNav() {
    var burger = $('[data-burger]'), drawer = $('[data-mnav]');
    if (!burger || !drawer) return;

    function setOpen(on) {
      burger.setAttribute('aria-expanded', String(on));
      burger.setAttribute('aria-label', on ? '关闭菜单' : '打开菜单');
      document.documentElement.classList.toggle('is-locked', on);
      if (on) { drawer.hidden = false; requestAnimationFrame(function () { drawer.classList.add('is-on'); }); }
      else {
        drawer.classList.remove('is-on');
        setTimeout(function () { if (burger.getAttribute('aria-expanded') === 'false') drawer.hidden = true; }, 320);
      }
    }
    burger.addEventListener('click', function () { setOpen(burger.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') setOpen(false);
    });
    addEventListener('resize', function () { if (isDesktop() && burger.getAttribute('aria-expanded') === 'true') setOpen(false); });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    /* 点菜单下面的空白处也收起（用户 2026-10-05：点空白没法返回）。
       菜单铺满整屏，列表下面那片空白就是抽屉本身（或者 nav / ul 的空余部分），点到的不是任何一项就收起 */
    drawer.addEventListener('click', function (e) {
      if (!e.target.closest('a, button, .mnav__panel, .menu__soon')) setOpen(false);
    });

    $$('[data-acc]', drawer).forEach(function (h) {
      var panel = h.nextElementSibling;
      h.addEventListener('click', function () {
        var on = h.getAttribute('aria-expanded') === 'true';
        $$('[data-acc]', drawer).forEach(function (o) {
          if (o !== h) { o.setAttribute('aria-expanded', 'false'); o.nextElementSibling.style.height = '0px'; }
        });
        h.setAttribute('aria-expanded', String(!on));
        panel.style.height = on ? '0px' : panel.scrollHeight + 'px';
      });
    });
  })();

  /* ---------- 04b 页脚折叠（手机竖屏）----------
     ≤640 时页脚每一栏只露出标题（浏览研究 / 浏览作品 / … / 联系），点一下展开那一栏的链接，
     再点收起；几栏可以同时展开（apple.com 的页脚就是这样）。
     更宽的屏幕上 CSS 让标题不可点、链接一直展开，这里只把 aria-expanded 标成 true 给读屏软件看。
     从手机宽度拉到宽屏再拉回来，各栏回到收起状态。 */
  (function footerAccordion() {
    var toggles = $$('[data-ftr-acc]');
    if (!toggles.length) return;
    var phone = matchMedia('(max-width: 640px)');
    function set(btn, on) {
      btn.setAttribute('aria-expanded', String(on));
      btn.closest('.ftr__col').classList.toggle('is-open', on);
    }
    function sync() { toggles.forEach(function (b) { set(b, !phone.matches); }); }
    toggles.forEach(function (b) {
      b.addEventListener('click', function () {
        if (!phone.matches) return;
        set(b, b.getAttribute('aria-expanded') !== 'true');
      });
    });
    if (phone.addEventListener) phone.addEventListener('change', sync); else phone.addListener(sync);
    sync();
  })();

  /* ---------- 05 搜索（⌘K / Ctrl+K）---------- */
  (function search() {
    var overlay = $('[data-search]'), input = $('[data-search-input]'), out = $('[data-search-results]');
    if (!overlay || !input || !out) return;

    /* 搜索范围：文章的标题、标签、分类 / 板块名、导语、正文，外加分类页和角色。
       · 标题、标签、分类名四种语言都收进索引 —— 用哪种语言搜都找得到
       · 空格分隔多个关键词，每个词都要在某处命中（「京都 摄影」= 两个都要有）
       · 命中位置决定排名：标题 > 标签 > 分类 > 导语 > 正文，同分时 weight 高的在前
       · 命中的标签以小胶囊列在结果里；只在正文里命中的，附一句上下文
       打开搜索时先给一排常用标签，点一下就按那个标签搜。 */
    var INDEX = [], TAGS = [];
    function allLangs(field) {
      if (!field) return '';
      if (typeof field === 'string') return field;
      return LANGS.map(function (l) { return field[l.code] || ''; }).join(' ');
    }
    function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' '); }
    function bodyText(a) {
      var b = a.body;
      if (typeof b === 'string') return stripTags(b);
      return (b || []).map(function (x) {
        if (typeof x === 'string') return x;
        var v = x.v;
        if (Array.isArray(v)) v = v.join(' ');
        return stripTags(v) + ' ' + (x.cap || '');
      }).join(' ').replace(/\s+/g, ' ');
    }
    function buildIndex() {
      var tagSeen = {};
      TAGS = [];
      INDEX = ARTICLES.map(function (a) {
        var s = secOf(a.section), c = catOf(s, a.cat);
        (a.tags || []).forEach(function (g) {
          var k = typeof g === 'string' ? g : g['zh-Hans'];
          if (!tagSeen[k]) { tagSeen[k] = { label: T(g), n: 0 }; TAGS.push(tagSeen[k]); }
          tagSeen[k].n++;
        });
        return { t: T(a.title), c: T(s ? s.label : '') + ' · ' + T(c ? c.label : ''), u: artUrl(a.slug),
                 img: url(a.cover), w: a.weight || 3, date: a.date,
                 title: allLangs(a.title).toLowerCase(),
                 tags: (a.tags || []).map(function (g) { return { show: T(g), k: allLangs(g).toLowerCase() }; }),
                 cat: (allLangs(c ? c.label : '') + ' ' + allLangs(s ? s.label : '')).toLowerCase(),
                 lede: allLangs(a.lede).toLowerCase(),
                 body: bodyText(a) };
      });
      SECTIONS.forEach(function (s) {
        (s.cats || []).forEach(function (c) {
          INDEX.push({ t: T(c.label), c: T(s.label) + ' · ' + t('category'), u: catUrl(s, c.slug), img: '', w: 2,
                       title: allLangs(c.label).toLowerCase(), tags: [], cat: allLangs(s.label).toLowerCase(),
                       lede: allLangs(c.desc).toLowerCase(), body: '' });
        });
      });
      CHARACTERS.forEach(function (c) {
        INDEX.push({ t: T(c.name), c: T(secOf('characters').label) + ' · ' + T(c.role),
                     u: url('characters/' + (FILE ? 'index.html' : '') + '?c=' + c.slug),
                     img: charArt(c), w: 3,
                     title: allLangs(c.name).toLowerCase(), tags: [],
                     cat: (allLangs(secOf('characters').label) + ' ' + allLangs(c.region)).toLowerCase(),
                     lede: allLangs(c.role).toLowerCase(), body: T(c.bio) + ' ' + allLangs(c.quote) });
      });
      TAGS.sort(function (a, b) { return b.n - a.n; });
    }
    buildIndex();
    window.__rebuildSearch = buildIndex;

    function terms(q) {
      return q.toLowerCase().split(/[\s,，、]+/).filter(Boolean);
    }
    /* 每个词单独打分，一个词哪儿都没命中，整条就不要 */
    function match(i, words) {
      var score = 0, tags = [], inBody = false;
      for (var n = 0; n < words.length; n++) {
        var w = words[n], best = 0;
        if (i.title.indexOf(w) > -1) best = 10;
        i.tags.forEach(function (g) {
          if (g.k.indexOf(w) < 0) return;
          if (tags.indexOf(g.show) < 0) tags.push(g.show);
          var exact = (' ' + g.k + ' ').indexOf(' ' + w + ' ') > -1;
          best = Math.max(best, exact ? 9 : 7);
        });
        if (!best && i.cat.indexOf(w) > -1)  best = 5;
        if (!best && i.lede.indexOf(w) > -1) best = 3;
        if (!best && i.body.toLowerCase().indexOf(w) > -1) { best = 1; inBody = true; }
        if (!best) return null;
        score += best;
      }
      return { i: i, score: score + i.w * 0.1, tags: tags, inBody: inBody };
    }

    function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    /* 高亮：先切再转义，<mark> 不会被转义掉，原文里的 < > 也不会漏成标签 */
    function mark(text, words) {
      if (!words.length) return esc(text);
      var re = new RegExp('(' + words.map(reEsc).join('|') + ')', 'ig');
      return String(text).split(re).map(function (part, n) {
        return n % 2 ? '<mark>' + esc(part) + '</mark>' : esc(part);
      }).join('');
    }
    function snippet(body, words) {
      var low = body.toLowerCase(), at = -1;
      for (var n = 0; n < words.length && at < 0; n++) at = low.indexOf(words[n]);
      if (at < 0) return '';
      var from = Math.max(0, at - 18), to = Math.min(body.length, at + 42);
      return (from > 0 ? '…' : '') + body.slice(from, to).trim() + (to < body.length ? '…' : '');
    }

    var sel = 0;
    function itemHTML(r, n, words) {
      var i = r.i;
      return '<a class="sr' + (n === 0 ? ' is-sel' : '') + '" href="' + i.u + '">' +
        (i.img ? '<img class="sr__thumb" src="' + i.img + '" alt="" loading="lazy">'
               : '<span class="sr__thumb"></span>') +
        '<span class="sr__text"><span class="sr__t">' + mark(i.t, words) + '</span>' +
        '<span class="sr__c">' + esc(i.c) +
          r.tags.map(function (g) { return '<span class="sr__tag">#' + mark(g, words) + '</span>'; }).join('') +
        '</span>' +
        (r.inBody ? '<span class="sr__snip">' + mark(snippet(i.body, words), words) + '</span>' : '') +
        '</span></a>';
    }
    function render(q) {
      sel = 0;
      var words = terms(q);
      if (!words.length) {
        /* 还没输入：提示 + 常用标签 + 最近的文章 */
        var recent = INDEX.filter(function (i) { return i.date; })
                          .sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 5);
        out.innerHTML =
          '<p class="sr__tip">' + esc(t('searchTip')) + '</p>' +
          '<div class="sr__tags">' + TAGS.slice(0, 18).map(function (g) {
            return '<button type="button" class="sr__chip" data-q="' + esc(g.label) + '">#' + esc(g.label) + '</button>';
          }).join('') + '</div>' +
          recent.map(function (i, n) { return itemHTML({ i: i, tags: [], inBody: false }, n, []); }).join('');
        return;
      }
      var list = INDEX.map(function (i) { return match(i, words); }).filter(Boolean)
                      .sort(function (a, b) { return b.score - a.score; });
      if (!list.length) { out.innerHTML = '<p class="sr__empty">' + t('noResult') + ' — “' + esc(q) + '”</p>'; return; }
      out.innerHTML = list.slice(0, 12).map(function (r, n) { return itemHTML(r, n, words); }).join('');
    }
    out.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-q]');
      if (!chip) return;
      input.value = chip.getAttribute('data-q');
      render(input.value);
      input.focus();
    });
    function setOpen(on, q) {
      if (on) {
        overlay.hidden = false; input.value = q || ''; render(input.value.trim());
        requestAnimationFrame(function () { overlay.classList.add('is-on'); input.focus(); });
        document.documentElement.classList.add('is-locked');
      } else {
        overlay.classList.remove('is-on'); document.documentElement.classList.remove('is-locked'); input.value = '';
        setTimeout(function () { overlay.hidden = true; }, 320);
      }
    }
    /* 文章页的标签胶囊点了直接按这个标签搜 */
    window.__openSearch = function (q) { setOpen(true, q); };
    $$('[data-search-open]').forEach(function (b) { b.addEventListener('click', function () { setOpen(true); }); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) setOpen(false); });
    input.addEventListener('input', function () { render(input.value.trim()); });
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(overlay.hidden); return; }
      if (overlay.hidden) return;
      if (e.key === 'Escape') { setOpen(false); return; }
      var items = $$('.sr', out);
      if (!items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (it, n) { it.classList.toggle('is-sel', n === sel); });
        items[sel].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') { e.preventDefault(); items[sel].click(); }
    });
  })();

  /* ---------- 06 入场动画 ---------- */
  var io = null;
  function reveal(root) {
    var els = $$('.reveal:not(.is-in)', root || document);
    if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)) {
      els.forEach(function (e) { e.classList.add('is-in'); }); return;
    }
    $$('.grid, .list', root || document).forEach(function (g) {
      $$('.reveal', g).forEach(function (e, i) { e.style.setProperty('--delay', Math.min(i * 70, 350) + 'ms'); });
    });
    /* 首屏之内的直接就位，既不交给 IntersectionObserver，也不做入场动画。
       两件事分开说：
       · 不交给 IO —— 它的回调要等第一帧画完之后才跑，等它来加 is-in，
         用户先看到的是一片空白再淡进来，观感就是「闪一下」。
       · 不做动画 —— 首屏内容每次换页都淡上来一次（.9s），在手机上就是
         「跳一下」。所以这里先把 transition 关掉再加 is-in，等画过一帧
         再把 transition 还回去；往下滚出现的那些照旧有入场动画。 */
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var boot = [];
    els = els.filter(function (e) {
      if (e.getBoundingClientRect().top >= vh) return true;
      e.style.setProperty('--delay', '0ms');
      e.style.transition = 'none';
      e.classList.add('is-in');
      boot.push(e);
      return false;
    });
    if (boot.length) {
      /* 两层 rAF：确保「transition:none + is-in」这一版样式真的被画出去过一帧，
         再解开 transition，否则解开的瞬间又会从 opacity 0 补一次过渡。 */
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          boot.forEach(function (e) { e.style.transition = ''; });
        });
      });
    }
    if (!els.length) return;
    if (!io) io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -60px 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- 07 星体：史莱姆 ----------
     球是一团有弹性的果冻，用一个很小的弹簧模型驱动（每帧积分，不用库）：
       位置   弹簧拉回原点，阻尼偏小 → 松手后会冲过头再回来
       形变   沿某个方向「拉长 / 压扁」，同样是弹簧 → 松手后会抖几下才停
     交互：
       · 按下   按到哪儿，就从哪个方向往里凹一下
       · 拖动   球跟着走，但越拖越沉（有拉力上限），拉不动的那部分变成朝指针方向的拉长
       · 松手   弹回原位、过冲、抖动几下停住
       · 悬停   （仅鼠标）轻微被指针牵引，移动快时顺着速度方向拉长一点
     形变写成 rotate(a) scale(1+s, 1−0.75s) rotate(−a)：s>0 沿 a 拉长、s<0 沿 a 压扁，
     垂直方向反着补一点，看起来体积守恒，才像软的东西而不是在缩放。
     变换挂在 .star（外层）上，呼吸浮动在 .star__body / .star__glow 上，互不顶掉
     （CSS 动画优先级高于内联 style，写在同一个元素上牵引会被吃掉）。
     高光 .star__gloss 用独立的 translate 属性反向错开一点 —— 内部有惯性，更像一团液体。 */
  (function star() {
    var host = $('[data-star]');
    if (!host || reduce) return;
    var orb = $('.star', host), gloss = $('.star__gloss', host);
    if (!orb) return;
    var finePtr = matchMedia('(hover: hover) and (pointer: fine)').matches;
    orb.classList.add('is-slime');

    var x = 0, y = 0, vx = 0, vy = 0;       /* 位置 / 速度（px, px/帧） */
    var st = 0, sv = 0, ax = 0;             /* 形变量 / 形变速度 / 形变方向（弧度） */
    var hx = 0, hy = 0;                     /* 悬停牵引目标 */
    var drag = null, raf = 0, last = 0;
    /* 2026-10-04 用户觉得「有点卡、效果减弱一点点」：
       · 所有幅度收一档：拉出去最远 0.55R → 0.42R，拉长上限 0.32 → 0.22，按下 / 戳一下的回弹也小一点
       · 阻尼加大一点，松手后抖的次数少、停得更快
       · 半径不再每帧读 offsetWidth（每帧读布局会逼浏览器同步重排），按下时和窗口变化时量一次
       · 拖动 / 回弹期间加 is-active（css 里把层级提到最上面），停稳后摘掉
       · 球滚出屏幕就给 .star 加 is-paused，暂停那些一直在跑的 CSS 循环动画 */
    var R = 200;
    function measure() { R = orb.offsetWidth / 2 || 200; }
    measure();
    addEventListener('resize', measure);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        orb.classList.toggle('is-paused', !es[0].isIntersecting);
      }).observe(host);
    }
    function center() {
      var r = orb.getBoundingClientRect();     /* 含当前位移，减掉它拿到「原位」中心 */
      return { x: r.left + r.width / 2 - x, y: r.top + r.height / 2 - y };
    }

    function frame(now) {
      var dt = Math.min(2.5, (now - (last || now)) / 16.667 || 1);
      last = now;
      var tx = hx, ty = hy, sTarget = 0;

      if (drag) {
        /* 拉力：球最多跟出去 0.42R，再往外拖就拖不动了（tanh 渐近），
           拖不动的那段距离变成朝指针方向的拉长 */
        var dx = drag.px - drag.sx, dy = drag.py - drag.sy, dist = Math.hypot(dx, dy);
        if (dist > 0.5) {
          var reach = R * 0.42 * Math.tanh(dist / (R * 0.9));
          tx = dx / dist * reach; ty = dy / dist * reach;
          sTarget = Math.min(0.22, (dist - reach) / R * 0.32);
          ax = Math.atan2(dy, dx);
        }
      }
      /* 位置弹簧：拖动时更紧（跟手），松开后更软（过冲） */
      var k = drag ? 0.22 : 0.08, damp = drag ? 0.62 : 0.86;
      vx = (vx + (tx - x) * k * dt) * Math.pow(damp, dt);
      vy = (vy + (ty - y) * k * dt) * Math.pow(damp, dt);
      x += vx * dt; y += vy * dt;

      /* 没在拖的时候，速度本身会把球甩长：顺着速度方向 */
      var speed = Math.hypot(vx, vy);
      if (!drag && speed > 0.4) {
        sTarget = Math.min(0.14, speed * 0.014);
        ax = Math.atan2(vy, vx);
      }
      /* 形变弹簧：阻尼小，松手后会在拉长和压扁之间来回抖几下 */
      sv = (sv + (sTarget - st) * 0.2 * dt) * Math.pow(0.88, dt);
      st += sv * dt;
      st = Math.max(-0.2, Math.min(0.3, st));

      var deg = ax * 180 / Math.PI;
      orb.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) rotate(' + deg.toFixed(2) +
        'deg) scale(' + (1 + st).toFixed(4) + ',' + (1 - st * 0.75).toFixed(4) + ') rotate(' + (-deg).toFixed(2) + 'deg)';
      if (gloss) gloss.style.translate = (-vx * 1.6).toFixed(2) + 'px ' + (-vy * 1.6).toFixed(2) + 'px';

      var settled = !drag && Math.abs(x - hx) < 0.05 && Math.abs(y - hy) < 0.05 &&
                    Math.abs(vx) + Math.abs(vy) < 0.02 && Math.abs(st) < 0.001 && Math.abs(sv) < 0.001;
      if (settled) { raf = 0; last = 0; orb.classList.remove('is-active'); return; }
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

    /* 只有球本身（圆形区域）接指针 —— 见 css 的 .star.is-slime。
       触屏上在球上按下就是在玩球，不会顺带滚动页面；球外面照常滚。 */
    orb.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      e.preventDefault();
      /* 捕获挂在被按到的那层圆上（.star 自己 pointer-events:none），事件照样冒泡到这里 */
      try { e.target.setPointerCapture(e.pointerId); } catch (err) {}
      measure();
      var c = center();
      /* 按下：从按的那一侧往里凹 */
      ax = Math.atan2(e.clientY - c.y, e.clientX - c.x);
      sv -= 0.05;
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, px: e.clientX, py: e.clientY, moved: 0 };
      orb.classList.add('is-grabbing', 'is-active');
      kick();
    });
    orb.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag.px = e.clientX; drag.py = e.clientY;
      drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy));
      kick();
    });
    function release(e) {
      if (!drag || e.pointerId !== drag.id) return;
      /* 点一下没怎么拖：额外弹一下，像戳了一下果冻 */
      if (drag.moved < 6) sv += 0.08;
      drag = null;
      orb.classList.remove('is-grabbing');
      kick();
    }
    orb.addEventListener('pointerup', release);
    orb.addEventListener('pointercancel', release);
    orb.addEventListener('lostpointercapture', release);

    if (finePtr) {
      /* 宿主的位置在指针进来时量一次，不在每次 mousemove 里读布局 */
      var hostRect = null;
      host.addEventListener('pointerenter', function () { hostRect = host.getBoundingClientRect(); });
      addEventListener('scroll', function () { hostRect = null; }, { passive: true });
      host.addEventListener('pointermove', function (e) {
        if (drag || e.pointerType !== 'mouse') return;
        var r = hostRect || (hostRect = host.getBoundingClientRect());
        hx = ((e.clientX - r.left) / r.width - .5) * 18;
        hy = ((e.clientY - r.top) / r.height - .5) * 18;
        kick();
      });
      host.addEventListener('pointerleave', function () { hx = 0; hy = 0; kick(); });
    }
  })();

  /* ---------- 07a 首页海报是视频时：滚到眼前播一次，播完停在最后一帧 ----------
     2026-10-16 用户要求「像 anthropic.com 那样，首页动画放完了就静止」。
     assets/images 里放了 poster.mp4，build.ps1 就把海报换成 <video>（见 build.ps1「首页海报」）；
     <video> 上的 poster 属性是那张静止图（poster.png，最好就是视频的最后一帧）。
     · 平时：一打开就开始缓冲；海报露出一半时播放，只播一次（不循环），停在最后一帧。
       开播前把静止图拿掉，否则观众会先看到完成的画面、再跳回空白从头画。
     · 没有 JS、「减少动态效果」、静止档（省流量 / 小内存）：不下载视频，一直显示静止图。
     · 浏览器不让自动播放（比如 iPhone 低电量模式）或视频加载失败：换回静止图。 */
  // nijiehon Serif · 只在首次进入视野时播放，结束后恢复高清静帧。
  (function nijiehonPoster() {
    var img = $('[data-nijiehon] .poster__frame img[src="assets/images/poster.webp"]');
    if (!img) return;
    var narrow = matchMedia('(max-width: 640px)');
    var desktop = img.src;
    function still() {
      img.removeEventListener('error', still);
      img.removeEventListener('load', loaded);
      img.src = narrow.matches ? 'assets/images/nijiehon-mobile.webp' : desktop;
    }
    function loaded() {
      img.removeEventListener('load', loaded);
      setTimeout(still, 4400);
    }
    if (narrow.matches) still();
    if (narrow.addEventListener) narrow.addEventListener('change', still);
    if (reduce || LITE || !window.IntersectionObserver) return;
    var observer = new IntersectionObserver(function (entries) {
      if (!entries.some(function (e) { return e.intersectionRatio >= 0.35; })) return;
      observer.disconnect();
      img.addEventListener('error', still);
      img.addEventListener('load', loaded);
      img.src = narrow.matches ? 'assets/images/nijiehon-mobile-once.webp' : 'assets/images/nijiehon-once.webp';
    }, { threshold: 0.35 });
    observer.observe(img);
  })();

  (function posterVideo() {
    var v = $('[data-poster-video]');
    if (!v || reduce || LITE) return;
    var still = v.getAttribute('poster');
    function showStill() { if (still) v.setAttribute('poster', still); }
    v.removeAttribute('poster');
    v.muted = true;                       /* iOS 要求静音才能自动播放，属性和 attribute 都要有 */
    v.preload = 'auto';
    v.load();
    v.addEventListener('loadeddata', function () { v.parentNode.classList.add('has-img'); });
    v.addEventListener('error', showStill);
    function play() {
      var p = v.play();
      if (p && p.catch) p.catch(showStill);
    }
    if (!('IntersectionObserver' in window)) return play();
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      play();
    }, { threshold: 0.5 });
    io.observe(v);
  })();

  /* ---------- 07b 首页海报：滚动放大铺满 ----------
     照 anthropic.com 首页那张大图实测的节奏（1280×800 下）：
       区块顶部在视口约 30% 处开始，滚到接近顶栏时铺满，前快后慢（ease-out）；圆角比宽度先收完。
     这里：进度按海报区块（.poster）的顶部算 —— 它在页面里的位置不会因为海报变大而变，算出来稳定。
       结束点 = 顶栏高度 + 往上长的那段（铺满时海报顶边正好贴着顶栏底边），开始点再往下 27% 屏高。
     样式在 css 第 11 节；每次滚动只在 rAF 里读一次位置、写几个变量。往回滚按原路收回成卡片。
     「减少动态效果」打开时不启用（一直是卡片）。 */
  (function posterBleed() {
    var sec = $('.poster'), frame = $('.poster__frame'), hdr = $('[data-header]');
    if (!sec || !frame || reduce || LITE) return;   /* 轻量模式也不启用：滚动时每帧改 margin、重新排版，很吃力 */
    var ticking = false, up = 0, headH = 72, padTop = 0;
    var SAFE = 56;   /* 往上长时和上方内容至少隔这么多（原 40，用户要求加大，给不同浏览器的渲染差异留余量） */
    function update() {
      ticking = false;
      var t = sec.getBoundingClientRect().top;
      /* 区块顶部有一段 padding，海报本身在它下面：铺满时让海报（不是区块）的顶边贴着顶栏底边 */
      var end = headH + up - padTop, start = end + innerHeight * 0.27;
      var x = Math.max(0, Math.min(1, (start - t) / (start - end)));
      var p = 1 - Math.pow(1 - x, 1.6);                         /* 前快后慢 */
      var pr = 1 - Math.pow(1 - Math.min(1, x / 0.75), 1.6);    /* 圆角在 3/4 处就收完 */
      sec.style.setProperty('--p', p.toFixed(4));
      sec.style.setProperty('--pr', pr.toFixed(4));
    }
    function measure() {
      var vw = document.documentElement.clientWidth;          /* 不含滚动条，铺满时不会多出横向滚动 */
      var w = sec.getBoundingClientRect().width;
      var r = frame.getBoundingClientRect();
      var ratio = (r.width && r.height) ? r.height / r.width : 9 / 16;   /* 框当前的高宽比（16:9 / 手机 4:3） */
      headH = hdr ? hdr.getBoundingClientRect().height : 72;
      padTop = parseFloat(getComputedStyle(sec).paddingTop) || 0;
      /* 框的比例不变 → 铺满后多出来的高度 = 多出来的宽度 × 高宽比；理想是其中 45% 往上长 */
      up = Math.round(Math.max(0, vw - w) * ratio * 0.45);
      /* 但往上不能碰到上面的内容：量出海报顶边到上一块内容底边（hero 的标题、导语和按钮，
         不算它的底部留白）的距离，最多往上长到「这段距离 − SAFE 安全距离」，剩下的全往下长。
         以前没有这一步，宽屏上（1920 宽理想值约 170px，而留白只有约 96px）海报会盖住上面的内容（用户反馈）。 */
      var prev = sec.previousElementSibling;
      if (prev) {
        var pr = prev.getBoundingClientRect();
        var contentBottom = pr.bottom - (parseFloat(getComputedStyle(prev).paddingBottom) || 0);
        var room = sec.getBoundingClientRect().top + padTop - contentBottom - SAFE;   /* 海报顶边 = 区块顶 + padding */
        up = Math.max(0, Math.min(up, Math.floor(room)));
      }
      sec.style.setProperty('--bleed', Math.max(0, (vw - w) / 2) + 'px');
      sec.style.setProperty('--up', up + 'px');
      update();
    }
    addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    addEventListener('resize', measure);
    measure();
    sec.classList.add('is-bleed');
  })();

  /* ---------- 07c 首页宣言：钉住 + 墨迹显影 ----------
     设计规范 07「一出完整的戏」的做法（2026-10-15 加，用户要求照规范来）：
     先把这句宣言钉在屏幕中间，再跟着滚动逐词显影；往回滚倒着走。
     第二版（同日，用户：第一版「像加深颜色，不像晕染的墨水聚拢成文字」）：
       没显出来的词是一团字形的墨晕 —— 字本身透明，只剩一圈宽的、略微偏开的墨色光晕（text-shadow）；
       显影时墨晕向字心收拢、变浓，字从中间凝出来；显完就是干净的字，什么效果都不留。
       墨晕半径 22px（手机 14px）超过规范「模糊最多 4px」—— 美观例外，而且 text-shadow 比 filter 省，手机上也开着。
     只用在首页「Design Philosophy」这句上 —— 首页可以炫技，文章正文一律不用，保证可读性（用户定的）。
     · 没有 JS、开了「减少动态效果」、静止档：不钉住、不显影，文字原样可见（规范：内容先在，动效后到）。
     · 减配档（手机、平板）：墨晕小一号；钉住的长度缩到 1.5 屏（规范：手机上减配）。样式在 css 第 13b 节。
     进度：区块顶边贴到顶栏底下时开始（钉住），区块底边到屏幕底时结束（松开）；
     所有词在 80% 处显完，最后 20% 让整句停在那里，读完再走。 */
  (function inkStatement() {
    var sec = $('#philosophy'), el = $('#philosophy .h2'), hdr = $('[data-header]');
    if (!sec || !el || reduce || LITE) return;
    var parts = el.textContent.trim().split(/\s+/), words = [];
    el.textContent = '';
    parts.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'ink-w';
      s.textContent = w;
      el.appendChild(s);
      if (i < parts.length - 1) el.appendChild(document.createTextNode(' '));
      words.push(s);
    });
    el.classList.add('is-in');            /* 整句的入场淡入交给墨迹，不再叠一层 */
    sec.classList.add('is-pinned');       /* 加上这个类，区块才变高、里面才钉住（css 13b） */
    var ticking = false, last = -1;
    var n = words.length, W = .2;         /* 每个词用 20% 的进度，前后几个词同时在收拢，像墨一路洇过去 */
    var FROM = .04, TO = .8;              /* 第一个词从 4% 开始，最后一个词在 80% 显完 */
    var R = MID ? 14 : 22;                /* 墨晕最大半径（px） */
    /* 每个词的墨晕往一个固定的方向偏一点（-4…4px），另一层往反方向偏，收拢时都回到字上 ——
       真的墨不会均匀地晕开，一团墨总是这边浓一点、那边淡一点 */
    var drift = words.map(function (_, i) {
      return [Math.sin(i * 12.9898) * 4, Math.cos(i * 78.233) * 3];
    });
    var ink = [20, 20, 19];               /* 墨色 = 当前文字色（深色模式下是浅色），从样式里读，换主题时重读 */
    var tea = [143, 151, 85];             /* 晕开的那层是掺了茶芽的淡墨（深色下用茶芽 300），越收越回到纯墨 —— 品牌色藏在动效里 */
    function readInk() {
      var m = getComputedStyle(el).color.match(/[\d.]+/g);
      if (m) ink = [+m[0], +m[1], +m[2]];
      tea = inkTea();
      last = -1;
    }
    function rgba(a) { return 'rgba(' + ink[0] + ',' + ink[1] + ',' + ink[2] + ',' + a.toFixed(3) + ')'; }
    /* 茶芽 → 墨：k = 0 是茶芽淡墨，k = 1 是纯墨 */
    function wash(a, k) {
      return 'rgba(' + [0, 1, 2].map(function (j) { return Math.round(tea[j] + (ink[j] - tea[j]) * k); }).join(',') + ',' + a.toFixed(3) + ')';
    }
    function clamp(x) { return Math.max(0, Math.min(1, x)); }
    function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    function headH() { return hdr ? hdr.getBoundingClientRect().height : 72; }
    function progress() {
      var r = sec.getBoundingClientRect(), h = headH();
      var dist = r.height - innerHeight + h;          /* 钉住期间一共滚过的距离 */
      return dist > 0 ? clamp((h - r.top) / dist) : 1;
    }
    function render(p) {
      words.forEach(function (w, i) {
        var a = FROM + (n > 1 ? i / (n - 1) : 0) * (TO - W - FROM);
        var t = ease(clamp((p - a) / W));
        if (t >= 1) { w.style.color = ''; w.style.textShadow = ''; return; }
        var u = 1 - t;
        /* 字芯：后半程才凝出来（t² 让它晚一点、快一点）。
           墨晕三层：一开始只有两团宽而淡、往不同方向洇开的墨，看不清字形；
           收拢时第三层（窄而浓的字心）在半程最浓，墨往字上聚，随后字芯接手、墨晕退尽 */
        var core = Math.pow(t, 2);
        var halo = .3 * Math.pow(u, .6);
        var dx = drift[i][0] * u, dy = drift[i][1] * u;
        w.style.color = rgba(core);
        w.style.textShadow =
          /* 外圈：最宽最淡，往一边洇 */
          dx.toFixed(2) + 'px ' + dy.toFixed(2) + 'px ' + (R * u + 1).toFixed(1) + 'px ' + wash(halo * 1.15, t * .8) + ', ' +
          /* 另一团：往反方向 —— 两团叠出不均匀的墨迹 */
          (-dx * .6).toFixed(2) + 'px ' + (-dy * .8).toFixed(2) + 'px ' + (R * .8 * u + 1).toFixed(1) + 'px ' + wash(halo * .9, t) + ', ' +
          /* 字心：一开始没有，收拢到一半时最浓（4t(1−t)），字凝出来后退掉 */
          '0 0 ' + (R * .25 * u + .5).toFixed(1) + 'px ' + rgba(.7 * 4 * t * u);
      });
    }
    readInk();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { readInk(); onScroll(); });
    function update() {
      ticking = false;
      var p = Math.round(progress() * 1000) / 1000;
      if (p !== last) { last = p; render(p); }
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    /* 只在区块出现在屏幕上时才听滚动；离开时按当前位置定格一次（滚过头 = 全显，没到 = 淡墨） */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) addEventListener('scroll', onScroll, { passive: true });
        else removeEventListener('scroll', onScroll);
        update();
      }).observe(sec);
    } else addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', function () { last = -1; onScroll(); });
    /* 首屏的「Design Philosophy」按钮会跳到这里：直接停在区块顶部的话整句还是淡墨。
       改成滚到「显完」的位置（85%），滚动途中刚好把显影播一遍。 */
    $$('a[href="#philosophy"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var r = sec.getBoundingClientRect(), h = headH(), dist = r.height - innerHeight + h;
        scrollTo({ top: scrollY + r.top - h + dist * .85, behavior: 'smooth' });
      });
    });
    update();
  })();

  /* ---------- 07d 墨迹入场：首屏大标题（每次打开网站一次）· 首页区块标题 ----------
     2026-10-15，用户：「动效在现在的基础上做得更华丽一点，让读者惊叹」。
     和宣言（07c）同一种墨：字先是一团掺了茶芽的淡墨，墨向字心收拢、变浓，字凝出来，最后什么效果都不留。
     07c 跟着滚动；这里是按时间播一遍（Web Animations，1.4s 左右），只播一次。
     · 首屏「Design. Think. Create.」：每个浏览器会话第一次进首页时播 —— 换页回来不再重播
       （首屏内容平时刻意不做入场，免得每次换页「跳一下」，见 06 的说明）。导语和按钮随后像纸一样落定。
     · 「最近更新」「Let's Create…」：滚到时播一次。
     · 只在首页；文章正文一律不用。减少动态效果、静止档：都不做。 */
  function inkTea() {
    return matchMedia('(prefers-color-scheme: dark)').matches ? [190, 196, 135] : [143, 151, 85];
  }
  /* 把一段文字拆成「词」：拉丁字母按单词，汉字一字一个，空格原样保留。返回包好的 span */
  function inkSplit(el) {
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 1) { walk(c); return; }
        if (c.nodeType !== 3 || !c.nodeValue.trim()) return;
        var frag = document.createDocumentFragment();
        c.nodeValue.match(/\s+|[　-〿㐀-鿿＀-￯]|[^\s　-〿㐀-鿿＀-￯]+/g).forEach(function (tok) {
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); return; }
          var s = document.createElement('span');
          s.className = 'ink-w';
          s.textContent = tok;
          frag.appendChild(s);
          out.push(s);
        });
        c.parentNode.replaceChild(frag, c);
      });
    })(el);
    return out;
  }
  /* 一个词的三段关键帧：茶芽淡墨晕开 → 墨往字心聚（字心最浓）→ 干净的字。三层影子数量不变，补间才顺 */
  function inkFrames(el, i, R) {
    var m = getComputedStyle(el).color.match(/[\d.]+/g) || [20, 20, 19];
    var ink = [+m[0], +m[1], +m[2]], tea = inkTea();
    var c = function (rgb, a) { return 'rgba(' + rgb.join(',') + ',' + a + ')'; };
    var mid = [0, 1, 2].map(function (j) { return Math.round((tea[j] + ink[j]) / 2); });
    var dx = Math.sin(i * 12.9898) * 4, dy = Math.cos(i * 78.233) * 3;
    return [
      { color: c(ink, 0), textShadow: dx + 'px ' + dy + 'px ' + R + 'px ' + c(tea, .4) + ', ' + (-dx * .6) + 'px ' + (-dy * .8) + 'px ' + (R * .8) + 'px ' + c(tea, .3) + ', 0 0 ' + (R * .25) + 'px ' + c(ink, 0) },
      { offset: .5, color: c(ink, .3), textShadow: (dx * .4) + 'px ' + (dy * .4) + 'px ' + (R * .45) + 'px ' + c(mid, .22) + ', ' + (-dx * .25) + 'px ' + (-dy * .3) + 'px ' + (R * .35) + 'px ' + c(mid, .18) + ', 0 0 ' + (R * .12) + 'px ' + c(ink, .55) },
      { color: c(ink, 1), textShadow: '0 0 0 ' + c(ink, 0) + ', 0 0 0 ' + c(ink, 0) + ', 0 0 0 ' + c(ink, 0) }
    ];
  }
  function inkPlay(words, step, dur, delay0) {
    var R = MID ? 14 : 22;
    words.forEach(function (w, i) {
      w.animate(inkFrames(w, i, R), { duration: dur, delay: (delay0 || 0) + i * step, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
  }
  function inkOK() { return PAGE === 'home' && !reduce && !LITE && !!document.body.animate; }

  /* 首屏大标题：每个会话第一次进首页、而且在页面顶部时 */
  function heroInk() {
    var title = $('.hero__title');
    if (!title || !inkOK() || scrollY > 40) return;
    try { if (sessionStorage.getItem('jp-hero-ink')) return; sessionStorage.setItem('jp-hero-ink', '1'); } catch (e) { return; }
    var lines = $$('span', title);
    if (!lines.length) return;
    /* 从扉页点 Explore 进来时，前 1 秒是「按钮变窗、放大铺满」的转场（home.html 的 pagereveal）。
       墨迹再同时开演，两段重活抢同一段时间，看起来一顿一顿的（2026-10-16 用户：动画不流畅）。
       所以这种情况整体晚 0.45 秒：窗快铺满时字才开始凝。 */
    var late = 0;
    try { var cr = JSON.parse(sessionStorage.getItem('jp-cover-reveal')); if (cr && Date.now() - cr.t < 8000) late = 450; } catch (e) {}
    inkPlay(lines, 220, 1500, 120 + late);   /* 一行一行凝出来 */
    /* 导语、两颗按钮、留言板胶囊随后依次落定（规范「纸页落定」：位移 + 一点前倾）。
       每个元素只挂一段动画：以前是给整组 .hero__actions 挂一段、胶囊自己再挂一段，
       胶囊挪进按钮组以后（10-16）两段叠在一起、时间又错开，胶囊就晃。 */
    var fall = [$('.hero__lede')].concat($$('.hero__actions > *'));
    fall.forEach(function (el, i) {
      if (!el) return;
      el.animate([
        { opacity: 0, transform: 'perspective(900px) translateY(' + (MID ? 10 : 18) + 'px) rotateX(' + (MID ? 3 : 6) + 'deg)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 1000, delay: 760 + late + (i ? 140 + (i - 1) * 70 : 0), easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
  }

  /* 首页区块标题：滚到时凝一次 */
  function inkTitles() {
    if (!inkOK() || !('IntersectionObserver' in window)) return;
    $$('#recent-title, #cta-title').forEach(function (el) {
      el.classList.add('is-in');                 /* 整块的淡入交给墨迹 */
      var words = inkSplit(el);
      if (!words.length) return;
      var step = /[㐀-鿿]/.test(el.textContent) ? 120 : 90;
      /* 滚到之前先停在「淡墨」那一帧，免得先看见清楚的字再晕开 */
      var hold = words.map(function (w, i) { return w.animate(inkFrames(w, i, MID ? 14 : 22).slice(0, 1).concat(inkFrames(w, i, MID ? 14 : 22).slice(0, 1)), { duration: 1, fill: 'forwards' }); });
      var io2 = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io2.disconnect();
        hold.forEach(function (a) { a.cancel(); });
        inkPlay(words, step, 1400, 0);
      }, { threshold: .6 });
      io2.observe(el);
    });
  }

  /* ---------- 卡片与面包屑构件 ---------- */
  /* showPin：只有分类页传 true —— 置顶是「在自己分类里」的事，
     首页、继续阅读里出现时不带这个小标。 */
  function pinHTML(a, showPin) {
    return (showPin && a.pin) ? '<span class="pin-badge">' + esc(t('pinned')) + '</span>' : '';
  }
  function cardHTML(a, showPin) {
    var s = secOf(a.section), c = catOf(s, a.cat), title = T(a.title);
    return '<article class="card reveal"><a class="card__link" href="' + artUrl(a.slug) + '">' +
      '<span class="card__media"><img src="' + url(a.cover) + '" alt="' + esc(title) + '" loading="lazy" width="800" height="800"></span>' +
      '<div class="card__body"><h3 class="card__title" title="' + esc(title) + '">' + esc(title) + '</h3>' +
      '<p class="card__meta">' + pinHTML(a, showPin) + '<span>' + esc(T(c ? c.label : (s ? s.label : ''))) + '</span>' +
      '<span>' + esc(fmtDate(a.date)) + '</span><span>' + esc(fmtRead(a.read)) + '</span></p>' +
      '</div></a></article>';
  }
  function listHTML(a, showPin) {
    var s = secOf(a.section), c = catOf(s, a.cat), title = T(a.title);
    return '<article class="list__item reveal"><a class="list__link" href="' + artUrl(a.slug) + '">' +
      '<span class="list__media"><img src="' + url(a.cover) + '" alt="' + esc(title) + '" loading="lazy" width="360" height="360"></span>' +
      '<div><h3 class="list__title" title="' + esc(title) + '">' + esc(title) + '</h3>' +
      '<p class="list__meta">' + pinHTML(a, showPin) + '<span>' + esc(T(c ? c.label : '')) + '</span><span>' + esc(fmtRead(a.read)) + '</span></p>' +
      '</div></a></article>';
  }
  function charArt(c) { return url(c.art || 'assets/images/characters/' + c.slug + '.png'); }
  function crumbHTML(parts) {
    var s = '<a href="' + url('home.html') + '">JasperPeng</a>';
    parts.forEach(function (p, i) {
      var last = i === parts.length - 1;
      s += '<i class="crumb__sep" aria-hidden="true"></i>';
      s += (p.href && !last) ? '<a href="' + p.href + '">' + esc(p.label) + '</a>'
                             : '<span' + (last ? ' aria-current="page"' : '') + '>' + esc(p.label) + '</span>';
    });
    return s;
  }
  function paintCrumbs(html) { $$('[data-crumb]').forEach(function (n) { n.innerHTML = html; }); }

  /* ---------- 08b 正文插图放大查看 ----------
     只给文章正文里的图用（封面、卡片、立绘都不接）。
     点开后图片完整显示（正文里是 3:2 裁切，这里不裁），然后：
       · 滚轮 / 触控板捏合 / 双指捏合  放大缩小，以指针所在处为中心
       · 双击 / 双击屏幕               在 1× 和 2.5× 之间切换
       · 放大后拖动                   平移看细节
       · Esc / 点空白处 / 右上角 ×     关闭；没放大时在手机上往下一划也能关
     放大倍数 1–6×。图片平移不让完全拖出视口。 */
  var zoomer = (function () {
    var box = null, img, cap, hint, closeBtn, lastFocus = null;
    var s = 1, tx = 0, ty = 0;              /* 当前缩放与平移 */
    var ptrs = {}, gesture = null, moved = false, lastTap = 0;
    var MIN = 1, MAX = 6;

    function build() {
      box = document.createElement('div');
      box.className = 'zoom';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.hidden = true;
      box.innerHTML =
        '<button class="zoom__close icon-btn" type="button" data-zoom-close>' +
          '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
        '<div class="zoom__stage" data-zoom-stage><img class="zoom__img" alt="" draggable="false"></div>' +
        '<div class="zoom__foot"><p class="zoom__cap"></p><p class="zoom__hint"></p></div>';
      BODY.appendChild(box);
      img = $('.zoom__img', box); cap = $('.zoom__cap', box); hint = $('.zoom__hint', box);
      closeBtn = $('[data-zoom-close]', box);
      closeBtn.addEventListener('click', close);
      var stage = $('[data-zoom-stage]', box);
      stage.addEventListener('pointerdown', down);
      stage.addEventListener('pointermove', move);
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('wheel', wheel, { passive: false });
      document.addEventListener('keydown', function (e) {
        if (box.hidden) return;
        if (e.key === 'Escape') close();
        else if (e.key === '+' || e.key === '=') zoomAt(s * 1.4, innerWidth / 2, innerHeight / 2, true);
        else if (e.key === '-') zoomAt(s / 1.4, innerWidth / 2, innerHeight / 2, true);
      });
    }

    function apply(animate) {
      img.style.transition = animate ? 'transform .32s cubic-bezier(.16,1,.3,1)' : 'none';
      img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
      box.classList.toggle('is-zoomed', s > 1.01);
    }
    /* 平移边界：放大后图片边缘最多拖到视口边缘，不留大片空白 */
    function clampPan() {
      var w = img.offsetWidth * s, h = img.offsetHeight * s;
      var mx = Math.max(0, (w - innerWidth) / 2 + 24), my = Math.max(0, (h - innerHeight) / 2 + 24);
      tx = Math.max(-mx, Math.min(mx, tx));
      ty = Math.max(-my, Math.min(my, ty));
    }
    /* 以屏幕上 (px,py) 为不动点缩放到 ns。
       图片以自身中心为 transform-origin：屏幕点 = 中心 + t + s·u，
       u 不变 → t' = P − 中心 − s'·u */
    function zoomAt(ns, px, py, animate) {
      ns = Math.max(MIN, Math.min(MAX, ns));
      var cx = innerWidth / 2, cy = innerHeight / 2;
      var ux = (px - cx - tx) / s, uy = (py - cy - ty) / s;
      s = ns; tx = px - cx - s * ux; ty = py - cy - s * uy;
      if (s <= 1.001) { s = 1; tx = 0; ty = 0; }
      clampPan(); apply(animate);
    }

    function wheel(e) {
      e.preventDefault();
      /* 触控板捏合在浏览器里是 ctrl + wheel，幅度小，系数放大一点 */
      var k = e.ctrlKey ? 0.01 : 0.0018;
      zoomAt(s * Math.exp(-e.deltaY * k), e.clientX, e.clientY, false);
    }

    function down(e) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      moved = false;
      if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        gesture = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: s,
                    mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, tx: tx, ty: ty };
      } else {
        gesture = { kind: 'pan', x: e.clientX, y: e.clientY, tx: tx, ty: ty, onImg: e.target === img };
      }
    }
    function move(e) {
      if (!ptrs[e.pointerId] || !gesture) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (gesture.kind === 'pinch' && ids.length >= 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        /* 先回到捏合开始时的状态，再按比例缩放，再跟着两指中点平移 */
        s = gesture.s; tx = gesture.tx; ty = gesture.ty;
        zoomAt(gesture.s * d / gesture.d, gesture.mx, gesture.my, false);
        tx += mx - gesture.mx; ty += my - gesture.my;
        clampPan(); apply(false);
        moved = true;
      } else if (gesture.kind === 'pan') {
        var dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
        if (s > 1) {
          tx = gesture.tx + dx; ty = gesture.ty + dy;
          apply(false);
        } else if (e.pointerType !== 'mouse') {
          /* 没放大时手指往下拖：图跟着走、背景变淡，松手超过阈值就关 */
          ty = Math.max(0, dy);
          img.style.transition = 'none';
          img.style.transform = 'translate(0,' + ty + 'px) scale(' + (1 - Math.min(ty, 300) / 1500) + ')';
          box.style.setProperty('--fade', String(1 - Math.min(ty, 300) / 400));
        }
      }
    }
    function up(e) {
      if (!ptrs[e.pointerId]) return;
      delete ptrs[e.pointerId];
      var left = Object.keys(ptrs).length;
      if (gesture && gesture.kind === 'pinch') {
        if (left === 1) {               /* 两指松开一指：剩下那根接着拖 */
          var id = Object.keys(ptrs)[0];
          gesture = { kind: 'pan', x: ptrs[id].x, y: ptrs[id].y, tx: tx, ty: ty };
          return;
        }
        gesture = null; clampPan(); apply(true); return;
      }
      if (left) return;
      var g = gesture; gesture = null;
      if (!g) return;
      if (s <= 1 && ty > 110) { close(); return; }
      if (s <= 1 && ty) { ty = 0; box.style.removeProperty('--fade'); apply(true); return; }
      if (moved) { clampPan(); apply(true); return; }
      /* 没拖动 = 一次点击：双击切换缩放；单击空白处关闭 */
      var now = Date.now();
      if (now - lastTap < 300) {
        lastTap = 0;
        zoomAt(s > 1.01 ? 1 : 2.5, e.clientX, e.clientY, true);
        return;
      }
      lastTap = now;
      if (!g.onImg && s <= 1.01) {
        setTimeout(function () { if (lastTap === now) close(); }, 300);
      }
    }

    function open(src, alt, caption) {
      if (!box) build();
      lastFocus = document.activeElement;
      s = 1; tx = 0; ty = 0; ptrs = {}; gesture = null;
      box.style.removeProperty('--fade');
      img.src = src; img.alt = alt || '';
      cap.textContent = caption || '';
      cap.hidden = !caption;
      hint.textContent = t('zoomHint');
      closeBtn.setAttribute('aria-label', t('zoomClose'));
      box.setAttribute('aria-label', alt || caption || t('zoomClose'));
      apply(false);
      box.hidden = false;
      document.documentElement.classList.add('is-locked');
      requestAnimationFrame(function () { box.classList.add('is-on'); closeBtn.focus(); });
    }
    function close() {
      if (!box || box.hidden) return;
      box.classList.remove('is-on', 'is-zoomed');
      document.documentElement.classList.remove('is-locked');
      setTimeout(function () { box.hidden = true; img.removeAttribute('src'); }, 260);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    return { open: open };
  })();

  /* 让 root 里的图片都能点开放大。包在链接里的图不接（点它应该跟链接走）。 */
  function zoomable(root) {
    if (!root) return;
    $$('img', root).forEach(function (im) {
      if (im.closest('a')) return;
      var fig = im.closest('figure');
      var capEl = fig ? $('figcaption', fig) : null;
      im.classList.add('is-zoomable');
      im.setAttribute('tabindex', '0');
      im.setAttribute('role', 'button');
      function go() { zoomer.open(im.currentSrc || im.src, im.alt, capEl ? capEl.textContent : ''); }
      im.addEventListener('click', go);
      im.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
      });
    });
  }

  /* ---------- 08 文章页 ----------
     正文块。data.js 里 body 可以写成两种：
       1) 直接一段 HTML 字符串   body: '<p>…</p><h2>…</h2>'
       2) 块数组（下面这些 t 值）
            { t:'p',      v:'段落' }
            { t:'h2',     v:'小标题' }   { t:'h3', v:'更小的标题' }
            { t:'quote',  v:'引用' }
            { t:'ul',     v:['一','二'] }  { t:'ol', v:[…] }
            { t:'hr' }
            { t:'img',    src:'assets/images/works/foo.png', cap:'图注', alt:'…' }
            { t:'figure', cap:'图注' }                 // 不给 src 就用封面
            { t:'html',   v:'<div class="…">随便写</div>' }   // 原样输出，不转义
     除了 html / 字符串两种，其余都会转义，写中文标点和 < > 都不会出事。
     排版想自己控就用 html 块 —— 那一段可以写任何标签和 class。 */
  /* 文字块可选的颜色 c、字体 f（2026-10-16，后台「正文」里选）：只认设计规范里的几种，别的值忽略。
       c: 'ink' 墨色（标题色） | 'body' 正文灰 | 'muted' 说明灰 | 'tea' 茶芽（强调文字色） | 'dusk' 暮蓝
          | 'wisteria' 藤紫 | 'jam' 莓红 —— 这两个不够小字的对比度，只给小标题（h2 / h3）和装饰大字（f: 'deco'）
       f: 'sans' Google Sans | 'serif' nijiehon Serif | 'mono' 等宽 | 'deco' 装饰衬线 Kawoszeh（只给段落、引用，自动放大到宣言字号）
     例：{ t:'p', v:'…', c:'tea', f:'sans' }。样式在 style.css 的 .tc-* / .tf-* */
  var TC = { ink: 1, body: 1, muted: 1, tea: 1, dusk: 1, wisteria: 2, jam: 2 }, TF = { sans: 1, serif: 1, mono: 1, deco: 1 };
  function blockCls(b) {
    var c = [], decoOK = b.t === 'p' || b.t === 'quote';
    var big = b.t === 'h2' || b.t === 'h3' || (b.f === 'deco' && decoOK);
    if (TC[b.c] === 1 || (TC[b.c] === 2 && big)) c.push('tc-' + b.c);
    if (TF[b.f] && (b.f !== 'deco' || decoOK)) c.push('tf-' + b.f);
    return c.length ? ' class="' + c.join(' ') + '"' : '';
  }
  function bodyHTML(a, title) {
    var body = a.body;
    if (typeof body === 'string') return body;          /* 整篇直接写 HTML */
    if (!body || !body.length) return '';
    return body.map(function (b) {
      if (typeof b === 'string') return '<p>' + esc(b) + '</p>';
      var k = blockCls(b);
      switch (b.t) {
        case 'p':     return '<p' + k + '>' + esc(b.v) + '</p>';
        case 'h2':    return '<h2' + k + '>' + esc(b.v) + '</h2>';
        case 'h3':    return '<h3' + k + '>' + esc(b.v) + '</h3>';
        case 'quote': return '<blockquote' + k + '>' + esc(b.v) + '</blockquote>';
        case 'hr':    return '<hr>';
        case 'html':  return b.v || '';                 /* 原样，不转义 */
        case 'ul': case 'ol': {
          var tag = b.t;
          return '<' + tag + k + '>' + (b.v || []).map(function (x) {
            return '<li>' + esc(x) + '</li>';
          }).join('') + '</' + tag + '>';
        }
        case 'img': case 'figure': {
          var src = b.src ? url(b.src) : url(a.cover);
          var alt = b.alt || b.cap || title;
          return '<figure class="fig"><span class="fig__media"><img src="' + src +
                 '" alt="' + esc(alt) + '" loading="lazy"></span>' +
                 (b.cap ? '<figcaption>' + esc(b.cap) + '</figcaption>' : '') + '</figure>';
        }
      }
      return '';
    }).join('');
  }

  /* ---------- 08 文章页 ---------- */
  /* ---------- 11c 正文里的交互演示（.sx-*，2026-10-16，文章「JasperPeng 设计规范文档」）----------
     结构写在文章的 html 块里，这里只接上动作。内容先在、动效后到：HTML 本身就是最终画面，
     JS 只在看得到的时候「倒回去再演一遍」；开了减少动态效果、静止模式（is-lite）时不自动播，跟随滚动的那一出戏也不钉住。
       data-sx-copy="#HEX"   点一下复制色值
       data-sx-auto          进入视野时播一次（加 is-play）；data-sx-play 按钮重播所在的 [data-sx-box]
       data-sx-slow          切换慢放 ×5（曲线那块）
       data-sx-type          打字，同一块里的 [data-sx-type-out] 跟着变
       data-sx-range="h|p"   滑块，写进所在 [data-sx-rbox] 的 --h / --p，[data-sx-out] 显示算出来的数
       .sx-ladder            字号阶梯，output 里写此刻的实际像素
       data-sx-scene         跟随滚动：逐词显影 → 裁纸展开 → 描线 */
  var sxOff = [];                         /* 换语言会重画文章：先撤掉上一次挂在 window 上的监听 */
  function specDemos(root) {
    sxOff.forEach(function (f) { f(); }); sxOff = [];
    if (!root || !$('.sx', root)) return;
    var still = reduce || LITE;
    function on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); sxOff.push(function () { t.removeEventListener(ev, fn, opt); }); }
    function play(el) { el.classList.remove('is-play'); void el.offsetWidth; el.classList.add('is-play'); }
    function copy(v, done) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(v).then(done, function () {});
      var ta = document.createElement('textarea');
      ta.value = v; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      ta.remove();
    }

    $$('[data-sx-copy]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        copy(b.getAttribute('data-sx-copy'), function () {
          b.classList.remove('is-copied'); void b.offsetWidth; b.classList.add('is-copied');
          clearTimeout(b._t); b._t = setTimeout(function () { b.classList.remove('is-copied'); }, 1400);
        });
      });
    });

    $$('[data-sx-type]', root).forEach(function (inp) {
      var outs = $$('[data-sx-type-out]', inp.closest('.sx'));
      inp.addEventListener('input', function () {
        var v = inp.value.trim() ? inp.value : inp.getAttribute('placeholder');
        outs.forEach(function (o) { o.textContent = v; });
      });
    });

    $$('[data-sx-range]', root).forEach(function (r) {
      var box = r.closest('[data-sx-rbox]'), key = r.getAttribute('data-sx-range');
      function paint() {
        var v = +r.value;
        box.style.setProperty('--' + key, v);
        $$('[data-sx-out]', box).forEach(function (o) {
          var f = o.getAttribute('data-sx-out');
          o.textContent = f === 'q' ? v / 4 : f === 'c' ? 24 - v : v;
        });
      }
      r.addEventListener('input', paint); paint();
    });

    var ladder = $$('.sx-ladder > div', root);
    function paintPx() {
      ladder.forEach(function (row) {
        var s = $('strong', row), o = $('output', row);
        if (s && o) o.textContent = Math.round(parseFloat(getComputedStyle(s).fontSize)) + 'px';
      });
    }
    if (ladder.length) { paintPx(); var pxT; on(window, 'resize', function () { cancelAnimationFrame(pxT); pxT = requestAnimationFrame(paintPx); }); }

    $$('[data-sx-play]', root).forEach(function (b) {
      b.addEventListener('click', function () { play(b.closest('[data-sx-box]')); });
    });
    $$('[data-sx-slow]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var box = b.closest('[data-sx-box]'), slow = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(slow));
        box.style.setProperty('--slow', slow ? 5 : 1);
        play(box);
      });
    });

    var autos = $$('[data-sx-auto]', root);
    if (!still && autos.length && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { play(e.target); io.unobserve(e.target); } });
      }, { threshold: .3 });
      autos.forEach(function (el) { io.observe(el); });
      sxOff.push(function () { io.disconnect(); });
    }

    /* 一出完整的戏：区块钉在屏幕上，滚动进度 0→1 依次推进三个动作，往回滚就倒着走 */
    $$('[data-sx-scene]', root).forEach(function (sc) {
      if (still) return;
      sc.classList.add('is-live');
      var words = $$('.sx-scene__say span', sc), pic = $('.sx-scene__pic', sc), path = $('[data-sx-draw]', sc);
      var bar = $('.sx-scene__bar i', sc), steps = $$('.sx-scene__steps span', sc), raf = 0, vis = false;
      var blur = !MID;                                     /* 手机上不做模糊 */
      function seg(v, a, b) { return Math.min(1, Math.max(0, (v - a) / (b - a))); }
      function out3(t) { return 1 - Math.pow(1 - t, 3); }
      function frame() {
        raf = 0;
        var r = sc.getBoundingClientRect(), span = r.height - innerHeight * .8;
        var p = seg(-r.top + innerHeight * .1, 0, span);
        var a = seg(p, .02, .5), q = out3(seg(p, .42, .78)), d = seg(p, .72, .98);
        words.forEach(function (w, i) {
          var k = seg(a, i / words.length, (i + 1) / words.length);
          w.style.opacity = (.15 + .85 * k).toFixed(3);
          w.style.filter = blur && k < 1 ? 'blur(' + (3 * (1 - k)).toFixed(2) + 'px)' : '';
        });
        pic.style.setProperty('--cut', (12 * (1 - q)).toFixed(2) + '%');
        pic.style.setProperty('--zoom', (1 + .12 * (1 - q)).toFixed(4));
        path.style.strokeDashoffset = (1 - d).toFixed(4);
        bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
        [a > 0 && a < 1 || (a >= 1 && q === 0), q > 0 && q < 1 || (q >= 1 && d === 0), d > 0].forEach(function (x, i) { if (steps[i]) steps[i].classList.toggle('is-on', !!x); });
      }
      function req() { if (!raf) raf = requestAnimationFrame(frame); }
      path.style.strokeDasharray = '1';
      var sio = new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) req(); });
      sio.observe(sc);
      sxOff.push(function () { sio.disconnect(); cancelAnimationFrame(raf); });
      on(window, 'scroll', function () { if (vis) req(); }, { passive: true });
      on(window, 'resize', req);
      frame();
    });
  }

  /* ---------- 11d 文章目录导航条（2026-10-17，学 ChatGPT 长对话的那列短横线，放在左边）----------
     按正文里的小标题自动生成（只认 .article__body 直接下面的 h2 / h3，交互演示里的不算），少于 2 个就不出。
       平时  屏幕左边一列短横线：h2 长一点、h3 短一点，读到的那一节变茶芽色
       展开  鼠标移上去（或键盘 Tab 进来）展开标题列表；触屏上点一下展开，点空白处收起
       跳转  点标题平滑滚到那一节（停的位置让开顶栏，靠 html 的 scroll-padding-top）
     读完正文（底板、继续阅读）就淡出。 */
  var tocOff = [];
  function articleToc(body) {
    tocOff.forEach(function (f) { f(); }); tocOff = [];
    var old = $('.toc'); if (old) old.remove();
    if (!body) return;
    var hs = $$(':scope > h2, :scope > h3', body);
    if (hs.length < 2) return;
    hs.forEach(function (h, i) { if (!h.id) h.id = 'sec-' + (i + 1); h.setAttribute('tabindex', '-1'); });

    var nav = document.createElement('nav');
    nav.className = 'toc';
    nav.setAttribute('aria-label', t('toc'));
    nav.innerHTML =
      '<button class="toc__rail" type="button" aria-expanded="false" aria-controls="toc-panel" aria-label="' + esc(t('toc')) + '">' +
        hs.map(function (h) { return '<i class="toc__tick toc__tick--' + h.tagName.toLowerCase() + '"></i>'; }).join('') +
      '</button>' +
      '<div class="toc__panel" id="toc-panel"><p class="toc__title">' + esc(t('toc')) + '</p><ol>' +
        hs.map(function (h) {
          return '<li class="toc__item--' + h.tagName.toLowerCase() + '"><a href="#' + h.id + '">' + esc(h.textContent) + '</a></li>';
        }).join('') +
      '</ol></div>';
    BODY.appendChild(nav);

    var rail = $('.toc__rail', nav), panel = $('.toc__panel', nav);
    var ticks = $$('.toc__tick', nav), links = $$('.toc__panel a', nav);
    var fine = matchMedia('(hover: hover) and (pointer: fine)').matches, shut = 0, cur = -1, raf = 0;
    function on(tg, ev, fn, opt) { tg.addEventListener(ev, fn, opt); tocOff.push(function () { tg.removeEventListener(ev, fn, opt); }); }
    function open(v) {
      clearTimeout(shut);
      nav.classList.toggle('is-open', v);
      rail.setAttribute('aria-expanded', String(v));
      if (v && links[cur]) {                         /* 列表很长时，把当前这一节滚到看得见的地方 */
        var li = links[cur], fits = li.offsetTop + li.offsetHeight + 8 <= panel.clientHeight;
        panel.scrollTop = fits ? 0 : li.offsetTop - panel.clientHeight / 2 + li.offsetHeight / 2;
      }
    }

    if (fine) {
      nav.addEventListener('mouseenter', function () { open(true); });
      nav.addEventListener('mouseleave', function () { shut = setTimeout(function () { open(false); }, 160); });
    }
    rail.addEventListener('click', function () { open(!nav.classList.contains('is-open')); });
    nav.addEventListener('focusin', function () { open(true); });
    nav.addEventListener('focusout', function (e) { if (!nav.contains(e.relatedTarget)) open(false); });
    on(document, 'keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { open(false); rail.focus(); }
    });
    on(document, 'pointerdown', function (e) { if (!nav.contains(e.target)) open(false); });
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        hs[i].scrollIntoView({ block: 'start' });      /* 平滑与否跟 html 的 scroll-behavior（减少动态效果时直接到） */
        hs[i].focus({ preventScroll: true });
        open(false);
      });
    });

    /* 当前读到哪一节：最后一个越过屏幕上方 30% 那条线的标题 */
    function frame() {
      raf = 0;
      var line = innerHeight * .3, k = -1;
      for (var i = 0; i < hs.length; i++) { if (hs[i].getBoundingClientRect().top <= line) k = i; else break; }
      if (k !== cur) {
        if (ticks[cur]) { ticks[cur].classList.remove('is-on'); links[cur].removeAttribute('aria-current'); }
        cur = k;
        if (ticks[cur]) { ticks[cur].classList.add('is-on'); links[cur].setAttribute('aria-current', 'true'); }
      }
      var r = body.getBoundingClientRect();
      nav.classList.toggle('is-away', r.bottom < innerHeight * .4 || r.top > innerHeight);
    }
    function req() { if (!raf) raf = requestAnimationFrame(frame); }
    on(window, 'scroll', req, { passive: true });
    on(window, 'resize', req);
    tocOff.push(function () { cancelAnimationFrame(raf); clearTimeout(shut); });
    frame();
  }

  function renderArticle() {
    var host = $('[data-article]');
    if (!host) return;
    /* 生成的文章页在 <body data-slug> 上写着自己是哪篇；?a= 是兼容旧写法 */
    var slug = BODY.getAttribute('data-slug') || new URLSearchParams(location.search).get('a');
    var a = slug ? artOf(slug) : null;

    if (!a) {
      document.title = t('notFound') + ' — JasperPeng';
      host.innerHTML = '<div class="wrap empty" style="margin-top:48px">' +
        '<p class="h3">' + t('notFound') + '</p><p class="lede">' + t('notFoundDesc') + '</p>' +
        '<a class="btn btn--soft" href="' + url('home.html') + '">' + t('toHome') + '<i class="arr"></i></a></div>';
      paintCrumbs(crumbHTML([{ label: t('notFound') }]));
      return;
    }
    var s = secOf(a.section), c = catOf(s, a.cat);
    var title = T(a.title), lede = T(a.lede);
    document.title = title + ' — JasperPeng';
    var m = $('meta[name="description"]'); if (m) m.setAttribute('content', lede || title);

    /* 正文保持写作时的原文，不做翻译 —— openai.com 同样如此。
       界面（导航/分类/标题/导语/日期）才随语言切换。
       界面语言和正文语言对不上时，先说明一句，免得读者以为翻译坏了。
       繁体读者能直接读简体正文，所以不提示。 */
    var note = (a.bodyLang && a.bodyLang !== LANG && !(a.bodyLang === 'zh-Hans' && LANG === 'zh-Hant'))
      ? '<p class="note-lang">' + esc(t('bodyOriginal')) + '</p>' : '';
    host.innerHTML =
      /* 版式对标 openai.com 的文章页（2026-10-04 用户确认）：
           标题上方   日期 + 分类（分类可点，回到分类页）
           导语下方   阅读时长 + 分享
           正文之后   一块圆角底板：标签胶囊（点了按标签搜索）+「作者」
         以前标签和作者在标题上方的深色标签栏里（Figma 批注的写法），用户改成了这样。 */
      '<header class="article__head read">' +
        '<p class="article__kicker"><time datetime="' + esc(a.date) + '">' + esc(fmtDate(a.date)) + '</time>' +
          (c ? '<a href="' + catUrl(s, c.slug) + '">' + esc(T(c.label)) + '</a>' : '') + '</p>' +
        '<h1 class="article__title">' + esc(title) + '</h1>' +
        (lede ? '<p class="article__lede">' + esc(lede) + '</p>' : '') +
        '<p class="article__meta"><span>' + esc(fmtRead(a.read)) + '</span>' +
          '<button class="article__share" type="button" data-share>' +
            '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/></svg>' +
            '<span data-share-label>' + esc(t('share')) + '</span></button></p>' +
      '</header>' +
      /* 标题下面不放封面大图 —— openai.com 的文章页就没有（2026-10-04 实测 4 篇）。
         封面只用在卡片、列表和分享卡片（og:image）上；正文想放图就在 body 里写 figure / img。 */
      '<div class="article__body read">' + note + bodyHTML(a, title) + '</div>' +
      '<aside class="article__foot wrap"><div class="read">' +
        ((a.tags || []).length ? '<div class="article__tags">' + a.tags.map(function (x) {
          return '<button type="button" class="article__tag" data-tag="' + esc(T(x)) + '">' + esc(T(x)) + '</button>';
        }).join('') + '</div>' : '') +
        '<p class="article__foot-label">' + esc(t('author')) + '</p>' +
        '<p class="article__author">' + esc(a.author) + '</p>' +
      '</div></aside>';

    /* 分享：手机（触屏）上调系统分享面板（微信、信息…）；电脑上直接复制链接并提示一下。
       链接用 canonical 里的正式地址（https://jasperpeng.uk/articles/<slug>/），没有就用当前地址。
       不接任何第三方分享服务。 */
    var shareBtn = $('[data-share]', host);
    if (shareBtn) shareBtn.addEventListener('click', function () {
      var canon = $('link[rel="canonical"]');
      var link = (canon && /^https?:/.test(canon.getAttribute('href'))) ? canon.getAttribute('href') : location.href;
      var label = $('[data-share-label]', shareBtn);
      function done() {
        label.textContent = t('copied');
        shareBtn.classList.add('is-done');
        clearTimeout(shareBtn._t);
        shareBtn._t = setTimeout(function () { label.textContent = t('share'); shareBtn.classList.remove('is-done'); }, 2000);
      }
      function copy() {
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(link).then(done, legacy);
        } else legacy();
      }
      function legacy() {            /* http:// 或老浏览器：用隐藏文本框复制 */
        var ta = document.createElement('textarea');
        ta.value = link; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        ta.remove();
      }
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        navigator.share({ title: document.title, url: link }).catch(function () {});
      } else copy();
    });

    $$('[data-tag]', host).forEach(function (b) {
      b.addEventListener('click', function () {
        if (window.__openSearch) window.__openSearch(b.getAttribute('data-tag'));
      });
    });
    /* 正文里的插图都能点开放大（顶部那张封面不算，它不在 .article__body 里） */
    zoomable($('.article__body', host));
    specDemos($('.article__body', host));      /* 正文里有 .sx 交互演示才会接上（11c） */
    if (a.slug === 'one-letter' && !document.getElementById('nj-script')) {
      var lab = document.createElement('script');
      lab.id = 'nj-script';
      lab.src = url('assets/nijiehon/letter.js?v=e93e2544');
      document.head.appendChild(lab);
    }
    articleToc($('.article__body', host));     /* 小标题够多才出左边的目录导航条（11d） */

    paintCrumbs(crumbHTML([
      { label: T(s.label), href: c ? catUrl(s, c.slug) : url('home.html') },
      { label: T(c ? c.label : ''), href: c ? catUrl(s, c.slug) : url('home.html') },
      { label: title }
    ]));

    /* 继续阅读：按 weight 加权推荐，同分类优先（见上面的 recommend） */
    var pool = recommend(a, 3);
    var wrap = $('[data-related]');
    if (pool.length && wrap) {
      $('[data-related-grid]').innerHTML = pool.map(function (x) { return cardHTML(x); }).join('');
      var rt = $('[data-related-title]');
      rt.setAttribute('data-name-key', s.key + (c ? '.' + c.slug : ''));
      rt.textContent = T(c ? c.label : s.label) + t('otherIn');
      $('[data-related-more]').setAttribute('href', c ? catUrl(s, c.slug) : url('home.html'));
      wrap.hidden = false;
    }
    i18n(); reveal(document); patchDirLinks();
  }

  /* ---------- 09 分类页 ---------- */
  function renderCategory() {
    var grid = $('[data-cat-grid]');
    if (!grid) return;
    var s = secOf(BODY.getAttribute('data-section')), slug = BODY.getAttribute('data-cat');
    var c = catOf(s, slug);
    if (!s || !c) return;

    document.title = T(c.label) + ' — ' + T(s.label) + ' — JasperPeng';
    /* 分类页的标题 / 描述 / eyebrow 也随语言变 */
    var el;
    if ((el = $('[data-cat-title]'))) el.textContent = T(c.label);
    if ((el = $('[data-cat-desc]')))  el.textContent = T(c.desc);
    if ((el = $('[data-cat-eyebrow]'))) el.textContent = T(s.kicker);
    if ((el = $('meta[name="description"]'))) el.setAttribute('content', T(c.desc));
    var list = byCat(s.key, slug, true);          /* 置顶的排最前 */
    var n = $('[data-cat-count]');
    if (n && list.length) { n.setAttribute('data-n', list.length); n.textContent = list.length + t('count'); }

    var lw = $('[data-cat-list-wrap]');
    if (list.length) {
      /* Figma 通用版式：前 3 篇走 3 列大卡，其余走 2 列小块。
         置顶的文章在这里带一个「置顶」小标（只在它自己的分类页里显示） */
      grid.innerHTML = list.slice(0, 3).map(function (a) { return cardHTML(a, true); }).join('');
      var rest = list.slice(3);
      if (rest.length && lw) { $('[data-cat-list]').innerHTML = rest.map(function (a) { return listHTML(a, true); }).join(''); lw.hidden = false; }
    } else {
      grid.hidden = true;
      var e = $('[data-cat-empty]'); if (e) e.hidden = false;
    }

    /* 同级分类：可在 Artifacts / Design / … 之间横跳，当前项高亮 */
    var sib = $('[data-siblings]');
    if (sib) {
      sib.innerHTML = s.cats.map(function (x) {
        return '<a class="cats__link" href="' + catUrl(s, x.slug) + '"' +
               (x.slug === slug ? ' aria-current="page"' : '') + '>' + esc(T(x.label)) + '</a>';
      }).join('');
      var act = $('[aria-current="page"]', sib);
      if (act) sib.scrollLeft = Math.max(0, act.offsetLeft - 20);
    }
    paintCrumbs(crumbHTML([{ label: T(s.label), href: url('home.html#' + s.key) }, { label: T(c.label) }]));
    i18n(); reveal(document); patchDirLinks();
  }

  /* ---------- 10 角色页 ----------
     原地切换 + 地址同步：单个角色的链接能直接分享；
     切角色不产生浏览器历史，返回键一次就离开角色页（见 select）。 */
  /* 筛选状态和「事件已经绑过了」的标记放在函数外面：
     换语言时 rerender() 会再调一次 renderCharacters()，
     状态留在函数里的话，筛选会被重置，监听器还会一层层叠上去
     —— 叠两层之后点取值胶囊等于点了两下，选中立刻被自己取消，看起来就是筛选失灵。 */
  var charMode = 'all', charPick = null, charsBound = false;

  function renderCharacters() {
    var strip = $('[data-char-strip]');
    if (!strip || !CHARACTERS.length) return;
    var stage = $('[data-char-stage]');
    var filters = $$('[data-char-filter]');
    var values = $('[data-char-values]');

    /* 两级筛选：先选维度（年份 / 版本 / 地图），再选具体值。
       只做排序的话，数据本来就按年份排列，点了看起来毫无反应。 */
    /* 取值不一定是字符串：year / version 是字符串，region 是四语对象。
       所以显示走 T()，比较走一个跟语言无关的稳定键（四语对象取简体那一支）。
       以前直接把取值当字符串用，「地图」这一维就渲染成了 [object Object]，
       而且所有角色都并成了同一个键，筛出来永远只剩一个。 */
    function valKey(v) { return (v && typeof v === 'object') ? (v['zh-Hans'] || '') : String(v); }
    function distinct(key) {
      var seen = {}, out = [];
      CHARACTERS.forEach(function (c) {
        var v = c[key];
        if (!v) return;
        var k = valKey(v);
        if (k && !seen[k]) { seen[k] = 1; out.push({ k: k, v: v }); }
      });
      return out.sort(function (a, b) { return T(a.v).localeCompare(T(b.v), 'zh'); });
    }
    function paintValues() {
      if (!values) return;
      filters.forEach(function (o) {
        o.setAttribute('aria-pressed', String(o.getAttribute('data-char-filter') === charMode));
      });
      if (charMode === 'all') { values.innerHTML = ''; values.hidden = true; return; }
      values.hidden = false;
      values.innerHTML = distinct(charMode).map(function (o) {
        var n = CHARACTERS.filter(function (c) { return valKey(c[charMode]) === o.k; }).length;
        return '<button class="chars__value" type="button" data-char-value="' + esc(o.k) + '"' +
               (o.k === charPick ? ' aria-pressed="true"' : ' aria-pressed="false"') +
               '>' + esc(T(o.v)) + '<em>' + n + '</em></button>';
      }).join('');
    }
    function pool() {
      if (charMode === 'all' || !charPick) return CHARACTERS.slice();
      return CHARACTERS.filter(function (c) { return valKey(c[charMode]) === charPick; });
    }
    function charOf(s) {
      for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].slug === s) return CHARACTERS[i];
      return CHARACTERS[0];
    }
    function paintStrip(cur) {
      var list = pool();
      strip.innerHTML = list.length ? list.map(function (c) {
        return '<button class="chars__thumb" type="button" data-char="' + c.slug + '"' +
               (c.slug === cur ? ' aria-current="true"' : '') + ' aria-label="' + esc(T(c.name)) + '">' +
               '<img src="' + charArt(c) + '" alt="" loading="lazy" width="180" height="300"></button>';
      }).join('') : '<p class="chars__none">' + t('noResult') + '</p>';
      /* 筛选之后当前角色可能被推到可视区外，把它带回来 */
      var act = $('[data-char][aria-current="true"]', strip);
      if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    function paintStage(c) {
      var name = T(c.name);
      stage.innerHTML =
        '<div class="chars__art"><img src="' + charArt(c) +
          '" alt="' + esc(name) + '" width="800" height="800"></div>' +
        '<div><h1 class="chars__name">' + esc(name) + '</h1>' +
        '<p class="chars__role">' + esc(T(c.role)) + ' · ' + esc(T(c.age)) + ' ' + esc(T(c.sex)) + '</p>' +
        '<p class="chars__quote">' + esc(T(c.quote)) + '</p>' +
        '<p class="chars__bio">' + esc(T(c.bio)) + '</p>' +
        '<div class="chars__cta"><a class="btn btn--primary" href="' +
          catUrl(secOf('about'), c.res) + '">' + esc(t('viewRes')) + '<i class="arr"></i></a></div></div>';
      document.title = name + ' — ' + T(secOf('characters').label) + ' — JasperPeng';
    }
    function select(slug, push) {
      var c = charOf(slug);
      paintStrip(c.slug); paintStage(c); i18n(); patchDirLinks();
      paintCrumbs(crumbHTML([
        { label: T(secOf('characters').label), href: url('home.html#characters') },
        { label: T(c.name) }
      ]));
      /* 地址栏跟着换成 ?c=<slug>（链接可以直接分享到某个角色），
         但用 replaceState 而不是 pushState —— 切角色不往浏览器历史里堆记录。
         以前每点一个缩略图都 push 一条，切了 5 个角色就得按 5 次返回才能离开角色页（用户反馈）。
         现在按一次返回就回到进角色页之前的那一页。 */
      if (push) history.replaceState({ c: c.slug }, '', '?c=' + c.slug);
    }

    function currentSlug() {
      var el = $('[data-char][aria-current="true"]', strip);
      return el ? el.getAttribute('data-char') : (new URLSearchParams(location.search).get('c') || CHARACTERS[0].slug);
    }

    /* 事件只绑一次 —— 换语言会再进这个函数，再绑一遍就是叠加 */
    if (!charsBound) {
      charsBound = true;
      strip.addEventListener('click', function (e) {
        var b = e.target.closest('[data-char]');
        if (b) select(b.getAttribute('data-char'), true);
      });
      filters.forEach(function (f) {
        f.addEventListener('click', function () {
          charMode = f.getAttribute('data-char-filter');
          charPick = null;                 /* 换维度时清掉旧的取值 */
          paintValues();
          paintStrip(currentSlug());
        });
      });
      if (values) values.addEventListener('click', function (e) {
        var b = e.target.closest('[data-char-value]');
        if (!b) return;
        var v = b.getAttribute('data-char-value');
        charPick = (charPick === v) ? null : v;   /* 再点一次取消 */
        paintValues();
        paintStrip(currentSlug());
      });
    }

    /* 角色板块下的文章。「原创角色」分类已经改成跳到本页，
       它那两篇文章原本的列表页没了 —— 收在这里，保证站内走得到。 */
    (function reading() {
      var wrap = $('[data-char-reading]'), host = $('[data-char-reading-list]');
      if (!wrap || !host) return;
      var list = ARTICLES.filter(function (a) { return a.section === 'characters'; });
      if (!list.length) return;
      host.innerHTML = list.map(function (a) { return listHTML(a); }).join('');
      wrap.hidden = false;
    })();

    paintValues();                 /* 换语言时地图名要跟着翻译，筛选状态保持不变 */
    select(new URLSearchParams(location.search).get('c') || CHARACTERS[0].slug, false);
  }

  /* ---------- 10b 漫画：章节地图（comics/）----------
     Figma「漫画」「选中某一章节」+ 两条说明，审美和逻辑参考 Phigros 的章节图：
     · 整张图可以自由拖动，但有边界 —— 拖出去会被拉住、松手弹回，免得找不回章节
     · 点一个章节：放大并居中，格子里变暗、露出章节名和 ▶；再点格子或 ▶ 进入阅读；点空白处 / Esc 关闭
     · 和 Phigros 一样，一切都长在一张三角网格上：六边形 = 网格上的 6 个三角，
       平行四边形的斜边也是 60°；引导线只走网格线（水平 + 60° 斜线），拐点落在网格交点上。
       网格和章节在同一层，一起拖动（用户 2026-10-05：引导线要根据三角形背景来，不然突兀）
     · 氛围：当前章节封面虚化铺底、远处一层淡淡的穹顶网格（半速视差，给纵深）、
       随机点亮的浅色三角、往上飘的光尘、连线上流过的光点、格子上扫过的流光、扫描线
     data.js 的 x, y 是大致位置（Figma 画板像素），这里吸附到最近的网格位置；窄屏整体等比缩小。 */
  var COMICS = D.COMICS || [];
  /* 网格三角边长。Figma 六边形高 191、斜边正好 60°（高 95.5 斜出 54）→ 一行高 95.26、边长 110 */
  var CM_S = 110, CM_TH = CM_S * Math.sqrt(3) / 2;
  /* 六边形 3 个边长宽；番外平行四边形「3×2」：上边 3 个边长、2 行高，带上斜出的一格共 4 个边长宽（用户 2026-10-05） */
  var CM_SIZE  = { chapter: [CM_S * 3, CM_TH * 2], side: [CM_S * 4, CM_TH * 2] };
  var CM_LABEL = 50;                                          /* 格子下方「Chapter 1」那一行占的高度 */
  var CM_O = { x: 0, y: 0 };                                  /* 网格原点（第一章左顶点所在的交点） */
  var cmBound = false, cmRelayout = function () {};

  function comicOf(s) { for (var i = 0; i < COMICS.length; i++) if (COMICS[i].slug === s) return COMICS[i]; return null; }
  /* 地图 ↔ 阅读页的浏览器历史（用户 2026-10-05 报的 bug：看完漫画点「回到章节地图」，再按返回又回到了漫画里）。
     规矩：从地图进阅读页只占一条历史；「下一话」原地替换；「回到章节地图」真的退回去，不新开一页。
     这里在这个标签页的 sessionStorage 里记两件事：
       jp-cmap-via   阅读页是不是从地图点进来的（是 → 回地图用 history.back()）
       jp-cmap-last  最后读的是哪一话（回到地图时就停在那一话上，读了「下一话」也对得上） */
  function cmStore(k, v) {
    try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); }
    catch (e) { return null; }
  }
  function readUrl(slug) { return url('comics/read/' + (FILE ? 'index.html' : '') + '?c=' + encodeURIComponent(slug)); }
  function cmShape(kind) {
    var S = CM_S, H = CM_TH, f = function (a) { return a.map(function (v) { return v.toFixed(2); }).join(','); };
    return (kind === 'side'
      ? [[0, 2 * H], [S, 0], [4 * S, 0], [3 * S, 2 * H]]                                   /* 平行四边形：上边 3 格、两行高、斜边 60° */
      : [[S / 2, 0], [2.5 * S, 0], [3 * S, H], [2.5 * S, 2 * H], [S / 2, 2 * H], [0, H]]  /* 六边形：网格上的 6 个三角 */
    ).map(f).join(' ');
  }
  /* 网格交点：第 r 行的点在 x = 原点 + (k + r 是奇数 ? 0.5 : 0) × 边长 */
  function cmPar(r) { return ((r % 2) + 2) % 2 / 2; }
  /* 把 data.js 里的大致位置吸附到网格上：六边形的左顶点、平行四边形的左下角都要落在交点上 */
  function cmSnap() {
    if (!COMICS.length) return;
    var c0 = COMICS[0];
    CM_O.x = c0.x - (CM_SIZE[c0.kind] || CM_SIZE.chapter)[0] / 2; CM_O.y = c0.y;
    COMICS.forEach(function (c) {
      var half = (CM_SIZE[c.kind] || CM_SIZE.chapter)[0] / 2;            /* 中心到左顶点（左下角）的水平距离 */
      var r = Math.round((c.y - CM_O.y) / CM_TH), lead = c.kind === 'side' ? cmPar(r + 1) : cmPar(r);
      var k = Math.round((c.x - half - CM_O.x) / CM_S - lead);
      c.gx = CM_O.x + (k + lead) * CM_S + half; c.gy = CM_O.y + r * CM_TH;
    });
  }
  /* 格子的几个关键交点（相对中心）。平行四边形左右两边是斜的，L / R 取斜边中点，也是网格交点 */
  var CM_ANCHOR = {
    chapter: { L: [-1.5, 0], R: [1.5, 0], TL: [-1, -1], TR: [1, -1], BL: [-1, 1], BR: [1, 1] },
    side:    { L: [-1.5, 0], R: [1.5, 0], TL: [-1, -1], TR: [2, -1], BL: [-2, 1], BR: [1, 1] }
  };
  function cmAnchor(c, which) {
    var a = (CM_ANCHOR[c.kind] || CM_ANCHOR.chapter)[which];
    return [c.gx + a[0] * CM_S, c.gy + a[1] * CM_TH];
  }
  /* 文字摆在格子「视觉上的中线」上，而不是外框中心：
     平行四边形是斜的，底边中点比外框中心偏左半格；格子里那行章节名在 87% 高处，那一高度的中点偏左 0.37 格 */
  var CM_TEXT = { chapter: { label: 0, sub: 0 }, side: { label: -.5, sub: -.37 } };
  /* 引导线（照 Figma 的走法，但只走网格线）：从上一章朝向这一章那一侧的顶点出发 →
     沿水平网格线走 → 拐上 60° 斜网格线 → 落在这一章朝上一章那一侧的上角。
     起点、拐点、终点都是网格交点，所以线和背景三角严丝合缝。
     这一章在上一章上面时（目前没有），斜线往上走，落到它的下角。 */
  function cmLink(p, c) {
    var dir = c.gx < p.gx ? -1 : 1, down = c.gy >= p.gy;
    var A = cmAnchor(p, dir < 0 ? 'L' : 'R');
    var T = cmAnchor(c, down ? (dir < 0 ? 'TL' : 'TR') : (dir < 0 ? 'BL' : 'BR'));
    var rows = Math.round(Math.abs(T[1] - A[1]) / CM_TH);
    /* 斜段朝着前进方向斜：每走一行，x 往前进方向挪半个边长 */
    var bx = T[0] - dir * rows * CM_S / 2;
    if ((bx - A[0]) * dir >= -.5) return [A, [bx, A[1]], T];
    /* 水平段放不下（这一章离得太近）：先斜着走到那一行，再水平走过去 */
    var cx = A[0] + dir * rows * CM_S / 2;
    return [A, [cx, T[1]], T];
  }

  /* 背景网格，两层：
     · 近处：和章节同一套坐标的三角网格（跟着拖动 1:1 移动，章节和引导线都长在它上面），
       按格子编号做个伪随机，点亮少数几块浅色三角（Phigros 背景里那种）
     · 远处：更大、更淡的一层，按「从球面内侧看」往外弯（桶形畸变），只跟半速 —— 给纵深，不和近处的线打架
     两层都是中间亮、四周淡。只在平移、尺寸变化时重画，不是每帧都画。 */
  function cmGrid(cv) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, R3 = Math.sqrt(3);
    function hash(i, j, k) { var h = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return h - Math.floor(h); }
    /* 远处那层：画一张平的三角网，再做桶形畸变 */
    function far(ox, oy) {
      var S = 170, TH = S * R3 / 2, K = .12;
      function warp(x, y) {
        /* 离中心越远收得越多，但最多收到 0.72 —— 不封底的话屏幕外很远的点系数会变成负数，
           线被翻折穿过画面中心，聚成一簇放射线（踩过） */
        var nx = (x - W / 2) / (W / 2), ny = (y - H / 2) / (H / 2), f = Math.max(.72, 1 - K * (nx * nx * .55 + ny * ny));
        return [W / 2 + nx * f * W / 2, H / 2 + ny * f * H / 2];
      }
      function seg(x0, y0, x1, y1) {
        var n = 16, p = warp(x0, y0); ctx.moveTo(p[0], p[1]);
        for (var k = 1; k <= n; k++) { p = warp(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n); ctx.lineTo(p[0], p[1]); }
      }
      var gx = ((ox % S) + S) % S, gy = ((oy % (TH * 2)) + TH * 2) % (TH * 2);
      var top = gy - TH * 4, bottom = H + TH * 4, left = gx - S * 4, right = W + S * 4, span = (bottom - top) / R3;
      ctx.beginPath();
      for (var y = top; y <= bottom; y += TH) seg(left, y, right, y);
      for (var x = left - span; x <= right + span; x += S) { seg(x, top, x + span, bottom); seg(x + span, top, x, bottom); }
      ctx.strokeStyle = 'rgba(170,195,255,.10)'; ctx.lineWidth = 1; ctx.stroke();
    }
    /* 近处那层：世界坐标里的网格，换算到屏幕 = 世界 × s + 平移 */
    function near(px, py, s) {
      var S = CM_S * s, TH = CM_TH * s, X0 = CM_O.x * s + px, Y0 = CM_O.y * s + py;
      var r0 = Math.floor(-Y0 / TH) - 1, r1 = Math.ceil((H - Y0) / TH) + 1, r, k;
      /* 浅色三角块：第 r 行和第 r+1 行之间，每格一个朝下、一个朝上的三角 */
      var k0 = Math.floor(-X0 / S) - 2, k1 = Math.ceil((W - X0) / S) + 2;
      for (r = r0; r < r1; r++) {
        var ya = Y0 + r * TH, yb = ya + TH, pa = cmPar(r), pb = cmPar(r + 1);
        for (k = k0; k < k1; k++) {
          for (var up = 0; up < 2; up++) {
            var hv = hash(k, r, up);
            if (hv > .07) continue;
            var x1, x3, y1, y3;
            if (!up) { x1 = X0 + (k + pa) * S; y1 = ya; y3 = yb; }
            else     { x1 = X0 + (k + pb) * S; y1 = yb; y3 = ya; }
            x3 = x1 + S / 2;
            ctx.fillStyle = 'rgba(185,212,255,' + (.03 + hv * 1.15).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + S, y1); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
          }
        }
      }
      /* 线：每一行一条水平线，再加穿过第 0 行每个交点的两组 60° 斜线，延长到画布上下边 */
      ctx.beginPath();
      for (r = r0; r <= r1; r++) { var y = Y0 + r * TH; ctx.moveTo(0, y); ctx.lineTo(W, y); }
      var dTop = (0 - Y0) / R3, dBot = (H - Y0) / R3;
      var ka = Math.floor((-X0 - Math.abs(dTop) - Math.abs(dBot)) / S) - 1, kb = Math.ceil((W - X0 + Math.abs(dTop) + Math.abs(dBot)) / S) + 1;
      for (k = ka; k <= kb; k++) {
        var xr = X0 + k * S;
        ctx.moveTo(xr + dTop, 0); ctx.lineTo(xr + dBot, H);
        ctx.moveTo(xr - dTop, 0); ctx.lineTo(xr - dBot, H);
      }
      ctx.strokeStyle = 'rgba(205,225,255,.26)'; ctx.lineWidth = 1; ctx.stroke();
    }
    return {
      size: function (w, h) {
        dpr = LITE ? 1 : Math.min(MID ? 1.5 : 2, devicePixelRatio || 1); W = w; H = h;   /* 静止档 1 倍、减配档最多 1.5 倍分辨率，拖动时重画更轻 */
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        cv.style.width = w + 'px'; cv.style.height = h + 'px';
      },
      draw: function (px, py, s) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        far(px * .45, py * .45);
        near(px, py, s);
        /* 四周淡出：只留中间一圈亮的，像 Phigros 那样往远处隐去 */
        ctx.globalCompositeOperation = 'destination-in';
        var g = ctx.createRadialGradient(W / 2, H * .52, Math.min(W, H) * .12, W / 2, H * .52, Math.max(W, H) * .7);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
      }
    };
  }

  /* 光尘：一层慢慢往上飘、忽明忽暗的小光点和小三角。地图滚出屏幕 / 标签页切走时暂停 */
  function cmDust(cv, stage) {
    /* 省资源（2026-10-05）：以前每颗光点都用 canvas 的 shadowBlur 现画辉光（很贵）、2 倍分辨率、最多 90 颗、每秒 60 帧，
       现在预先画好一颗带辉光的点（sprite）反复贴、1 倍分辨率、最多 48 颗、每秒 30 帧 */
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, ps = [], raf = 0, on = false, last = 0, drawn = 0;
    var dot = document.createElement('canvas'); dot.width = dot.height = 24;
    (function () {
      var g = dot.getContext('2d'), rg = g.createRadialGradient(12, 12, 0, 12, 12, 12);
      rg.addColorStop(0, 'rgba(235,245,255,1)'); rg.addColorStop(.18, 'rgba(210,235,255,.95)');
      rg.addColorStop(.42, 'rgba(140,200,255,.35)'); rg.addColorStop(1, 'rgba(140,200,255,0)');
      g.fillStyle = rg; g.fillRect(0, 0, 24, 24);
    })();
    var still = reduce || LITE;
    function spawn(p, anywhere) {
      p.x = Math.random() * W; p.y = anywhere ? Math.random() * H : H + 10;
      p.r = .6 + Math.random() * 1.8; p.v = 6 + Math.random() * 18;        /* 每秒往上几像素 */
      p.drift = (Math.random() - .5) * 8; p.ph = Math.random() * 6.28; p.tw = .6 + Math.random() * 1.6;
      p.tri = Math.random() < .18; p.rot = Math.random() * 6.28; p.vr = (Math.random() - .5) * .6;
      return p;
    }
    function frame(t) {
      if (!still && t - drawn < 32) { raf = requestAnimationFrame(frame); return; }   /* 每秒最多画 30 帧 */
      drawn = t;
      var dt = Math.min(.08, (t - last) / 1000 || 0); last = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        p.y -= p.v * dt; p.x += p.drift * dt; p.rot += p.vr * dt;
        if (p.y < -10) spawn(p, false);
        var a = (.35 + .65 * Math.abs(Math.sin(t / 1000 * p.tw + p.ph))) * Math.min(1, p.y / (H * .25));
        if (p.tri) {
          var s = p.r * 3.2;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.strokeStyle = 'rgba(200,225,255,' + (a * .5).toFixed(3) + ')'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * .87, s * .5); ctx.lineTo(-s * .87, s * .5); ctx.closePath(); ctx.stroke();
          ctx.restore();
        } else {
          var d = p.r * 7;
          ctx.globalAlpha = a * .9;
          ctx.drawImage(dot, p.x - d / 2, p.y - d / 2, d, d);
          ctx.globalAlpha = 1;
        }
      }
      raf = requestAnimationFrame(frame);
    }
    function run(v) {
      if (v === on || still) return;
      on = v; cancelAnimationFrame(raf);
      if (on) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    var vis = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; run(vis && !document.hidden); }).observe(stage);
    document.addEventListener('visibilitychange', function () { run(vis && !document.hidden); });
    return {
      size: function (w, h) {
        dpr = 1; W = w; H = h;                  /* 光点本来就是糊的，1 倍分辨率看不出差别 */
        cv.width = Math.round(w); cv.height = Math.round(h);
        cv.style.width = w + 'px'; cv.style.height = h + 'px';
        var n = Math.round(Math.min(MID ? 24 : 48, w * h / (MID ? 36000 : 24000)));   /* 减配档光尘减半 */
        ps = []; for (var i = 0; i < n; i++) ps.push(spawn({}, true));
        if (still) { frame(performance.now()); cancelAnimationFrame(raf); }   /* 减少动态效果 / 轻量模式：只画一帧静止的 */
        else run(vis && !document.hidden);
      }
    };
  }

  function renderComics() {
    var stage = $('[data-cmap]');
    if (!stage || !COMICS.length) return;
    var world = $('[data-cmap-world]', stage), links = $('[data-cmap-links]', stage), art = $('[data-cmap-art]', stage);
    /* 页面结构对不上：浏览器按返回键时会直接拿缓存里的旧版页面（不重新下载），旧页面配新脚本，
       地图画不出来，只剩一片深蓝（用户 2026-10-05 报的「蓝屏」）。这时自动刷新一次拿新页面；
       同一个地址只刷一次，万一还是不对就算了，不会一直刷 */
    if (!world || !links || !art || !$('[data-cmap-grid]', stage) || !$('[data-cmap-dust]', stage)) {
      if (cmStore('jp-cmap-reload') !== location.href) { cmStore('jp-cmap-reload', location.href); location.reload(); }
      return;
    }
    cmStore('jp-cmap-reload', null);

    /* 面包屑：作品 > 漫画 */
    var works = secOf('works'), cat = catOf(works, 'comics');
    paintCrumbs(crumbHTML([{ label: T(works.label), href: url('home.html#works') }, { label: T(cat ? cat.label : '') }]));
    document.title = 'Comics — JasperPeng';
    var cnt = $('[data-cmap-count]', stage);
    if (cnt) {
      var nc = COMICS.filter(function (c) { return c.kind !== 'side'; }).length, ns = COMICS.length - nc;
      cnt.textContent = nc + (nc > 1 ? ' Chapters' : ' Chapter') + (ns ? ' · ' + ns + (ns > 1 ? ' Side Stories' : ' Side Story') : '');
    }

    /* ---- 背景：每一章的封面都虚化好放着，选中哪章就淡入哪章（Phigros 换章节时背景跟着换）---- */
    art.innerHTML = COMICS.map(function (c, i) {
      return '<img src="' + esc(url(c.cover)) + '" alt="" data-art="' + esc(c.slug) + '"' + (i === 0 ? ' class="is-on"' : '') + ' decoding="async">';
    }).join('');

    /* ---- 节点（先吸附到网格上）---- */
    cmSnap();
    $$('.cnode', world).forEach(function (n) { n.remove(); });
    COMICS.forEach(function (c, idx) {
      var sz = CM_SIZE[c.kind] || CM_SIZE.chapter, pts = cmShape(c.kind);
      var poly = pts.split(' ').map(function (xy) { var a = xy.split(','); return (a[0] / sz[0] * 100).toFixed(2) + '% ' + (a[1] / sz[1] * 100).toFixed(2) + '%'; }).join(', ');
      var n = document.createElement('div');
      n.className = 'cnode cnode--' + (c.kind === 'side' ? 'side' : 'chapter');
      n.setAttribute('data-comic', c.slug);
      n.style.left = c.gx + 'px'; n.style.top = c.gy + 'px';
      n.style.setProperty('--w', sz[0] + 'px'); n.style.setProperty('--h', sz[1] + 'px');
      var tx = CM_TEXT[c.kind] || CM_TEXT.chapter;
      n.style.setProperty('--lx', (tx.label * CM_S).toFixed(1) + 'px'); n.style.setProperty('--sx', (tx.sub * CM_S).toFixed(1) + 'px');
      n.style.setProperty('--d', (idx * 1.7).toFixed(1) + 's');                /* 每个格子的流光错开 */
      n.innerHTML =
        '<div class="cnode__body">' +
          '<button class="cnode__tile" type="button" aria-expanded="false" aria-label="' + esc(T(c.label) + ' · ' + T(c.title)) + '">' +
            '<span class="cnode__clip" style="clip-path:polygon(' + poly + ')">' +
              '<img src="' + esc(url(c.cover)) + '" alt="" draggable="false" decoding="async">' +
              '<span class="cnode__shade"></span>' +
              '<span class="cnode__sheen"></span>' +
              '<span class="cnode__sub">' + esc(T(c.title)) + '</span>' +
            '</span>' +
            '<svg class="cnode__edge" viewBox="0 0 ' + sz[0] + ' ' + sz[1] + '" aria-hidden="true"><polygon points="' + pts + '"/></svg>' +
          '</button>' +
          '<a class="cnode__play" href="' + esc(readUrl(c.slug)) + '" tabindex="-1" aria-label="' + esc(t('comicsRead') + ' · ' + T(c.label)) + '">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6c0-1.2 1.3-1.9 2.3-1.3l11 7.4c.9.6.9 2 0 2.6l-11 7.4c-1 .6-2.3-.1-2.3-1.3z"/></svg></a>' +
        '</div>' +
        /* 章节号不跟着格子放大（Figma「选中」画板里它还是原来的字号），只跟着往下让位 */
        '<p class="cnode__label">' + esc(T(c.label)) + '</p>';
      world.appendChild(n);
    });

    /* ---- 连线：一条发光的底线 + 一段沿线流过去的光（流光）+ 拐点上的小菱形 ---- */
    links.innerHTML = COMICS.filter(function (c) { return c.from && comicOf(c.from); }).map(function (c, i) {
      var pts = cmLink(comicOf(c.from), c), len = 0;
      for (var k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      var p = pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '), key = esc(c.from) + ' ' + esc(c.slug);
      return '<g data-link="' + key + '" style="--len:' + len.toFixed(0) + ';--ld:' + (i * .9).toFixed(1) + 's">' +
               '<polyline class="cmap__halo" points="' + p + '"/><polyline class="cmap__halo" points="' + p + '"/>' +
               '<polyline class="cmap__line" points="' + p + '"/>' +
               '<polyline class="cmap__flow" points="' + p + '"/>' +
               '<rect class="cmap__knot" x="' + (pts[1][0] - 4).toFixed(1) + '" y="' + (pts[1][1] - 4).toFixed(1) + '" width="8" height="8" transform="rotate(45 ' + pts[1][0].toFixed(1) + ' ' + pts[1][1].toFixed(1) + ')"/>' +
             '</g>';
    }).join('');
    patchDirLinks();

    if (cmBound) { cmRelayout(); return; }
    cmBound = true;

    var grid = cmGrid($('[data-cmap-grid]', stage)), dust = cmDust($('[data-cmap-dust]', stage), stage);

    /* ---- 视图状态：平移 (px, py) + 整体缩放 s ---- */
    var st = { px: 0, py: 0, s: 1, sel: null, W: 0, H: 0, box: null, vx: 0, vy: 0, raf: 0, gq: 0 };
    function contentBox() {
      var b = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity };
      COMICS.forEach(function (c) {
        var sz = CM_SIZE[c.kind] || CM_SIZE.chapter;
        b.l = Math.min(b.l, c.gx - sz[0] / 2); b.r = Math.max(b.r, c.gx + sz[0] / 2);
        b.t = Math.min(b.t, c.gy - sz[1] / 2); b.b = Math.max(b.b, c.gy + sz[1] / 2 + CM_LABEL);
      });
      return b;
    }
    /* 边界（Figma 说明 2：不是无边无际的）：
       章节图比视窗小 → 只能在视窗中间 60% 的范围里挪，永远整个看得见；
       章节图比视窗大 → 能一直拖到最左 / 最右（最上 / 最下）那一章，再多留 20% 就拉不动了。 */
    function span(size, lo, hi) {
      var a = size * .8 - hi, b = size * .2 - lo;
      return a < b ? [a, b] : [b, a];
    }
    function range() {
      var b = st.box, s = st.s, x = span(st.W, b.l * s, b.r * s), y = span(st.H, b.t * s, b.b * s);
      return { x0: x[0], x1: x[1], y0: y[0], y1: y[1] };
    }
    function clampTo(v, lo, hi) { return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)); }
    /* 拖出边界时阻力越来越大（橡皮筋），松手再弹回 */
    function rubber(v, lo, hi) {
      if (lo > hi) lo = hi = (lo + hi) / 2;
      if (v < lo) return lo - Math.pow(lo - v, .7) * 1.6;
      if (v > hi) return hi + Math.pow(v - hi, .7) * 1.6;
      return v;
    }
    function apply() {
      world.style.transform = 'translate3d(' + st.px.toFixed(1) + 'px,' + st.py.toFixed(1) + 'px,0) scale(' + st.s + ')';
      /* 背景网格跟着重画（近处那层 1:1，远处那层半速）。同一帧里只重画一次 */
      if (!st.gq) st.gq = requestAnimationFrame(function () { st.gq = 0; grid.draw(st.px, st.py, st.s); });
    }
    /* 选中 / 关闭时滑到目标位置：逐帧补间（背景网格要跟着同步重画） */
    function animateTo(px, py) {
      cancelAnimationFrame(st.raf);
      if (reduce) { st.px = px; st.py = py; apply(); return; }
      var x0 = st.px, y0 = st.py, t0 = performance.now(), dur = 620;
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
        st.px = x0 + (px - x0) * e; st.py = y0 + (py - y0) * e; apply();
        if (k < 1) st.raf = requestAnimationFrame(step);
      })(t0);
    }
    /* 窗口尺寸一变就重新摆：全部章节居中（选中了就让选中的那章居中）。
       以前试过「保持原来的视野中心」，窗口被临时压得很小再恢复时，边界一夹，视野就慢慢漂走了。 */
    function layout() {
      var r = stage.getBoundingClientRect();
      st.W = r.width; st.H = r.height; st.box = contentBox();
      grid.size(st.W, st.H); dust.size(st.W, st.H);
      var bw = st.box.r - st.box.l, bh = st.box.b - st.box.t;
      /* 宽屏 1:1（和 Figma 一样大）；放不下就整体缩小，留一圈呼吸（上面让出标题的位置） */
      st.s = Math.min(1, (st.W - 48) / bw, (st.H - 200) / bh);
      cancelAnimationFrame(st.raf);
      if (st.sel) { focusOn(st.sel, false); return; }
      st.px = st.W / 2 - (st.box.l + st.box.r) / 2 * st.s;
      st.py = st.H * .54 - (st.box.t + st.box.b) / 2 * st.s;
      apply();
    }

    /* ---- 选中 / 关闭 ---- */
    function nodeOf(slug) { return $('.cnode[data-comic="' + slug + '"]', world); }
    function showArt(slug) { $$('[data-art]', art).forEach(function (im) { im.classList.toggle('is-on', im.getAttribute('data-art') === slug); }); }
    function focusOn(slug, anim) {
      var c = comicOf(slug), n = nodeOf(slug);
      if (!c || !n) return;
      var sz = CM_SIZE[c.kind] || CM_SIZE.chapter;
      /* 放大到 Figma「选中」画板的大小（约 1.85 倍），窄屏上以放得下为准 */
      var k = Math.max(1, Math.min(1.85, (st.W * .86) / (sz[0] * st.s), (st.H * .5) / (sz[1] * st.s)));
      n.style.setProperty('--k', k);
      var px = st.W / 2 - c.gx * st.s, py = st.H * .5 - c.gy * st.s;
      if (anim) animateTo(px, py); else { cancelAnimationFrame(st.raf); st.px = px; st.py = py; apply(); }
    }
    function select(slug, still) {
      if (st.sel === slug) return;
      if (st.sel) unmark(st.sel);
      st.sel = slug;
      var n = nodeOf(slug);
      n.classList.add('is-sel'); stage.classList.add('is-focus');
      $('.cnode__tile', n).setAttribute('aria-expanded', 'true');
      $('.cnode__play', n).removeAttribute('tabindex');
      $$('[data-link]', links).forEach(function (l) { l.classList.toggle('is-on', (' ' + l.getAttribute('data-link') + ' ').indexOf(' ' + slug + ' ') > -1); });
      showArt(slug);
      focusOn(slug, !still);
      /* 地址跟着变（能直接分享某一章），但不堆浏览器历史 —— 和角色页同一个做法 */
      history.replaceState(null, '', '?c=' + slug);
    }
    function unmark(slug) {
      var n = nodeOf(slug);
      if (!n) return;
      n.classList.remove('is-sel');
      $('.cnode__tile', n).setAttribute('aria-expanded', 'false');
      $('.cnode__play', n).setAttribute('tabindex', '-1');
    }
    function close(still) {
      if (!st.sel) return;
      unmark(st.sel); st.sel = null;
      stage.classList.remove('is-focus');
      $$('[data-link]', links).forEach(function (l) { l.classList.remove('is-on'); });
      cancelAnimationFrame(st.raf);
      var g = range();
      if (!still) animateTo(clampTo(st.px, g.x0, g.x1), clampTo(st.py, g.y0, g.y1));
      history.replaceState(null, '', location.pathname);
    }

    /* ---- 拖动（鼠标、触屏同一套 pointer 事件）+ 惯性 ---- */
    var drag = null, moved = false, hint = $('[data-cmap-hint]', stage);
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      cancelAnimationFrame(st.raf);
      drag = { x: e.clientX, y: e.clientY, px: st.px, py: st.py, t: performance.now(), id: e.pointerId };
      moved = false; st.vx = st.vy = 0;
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved) {
        if (Math.abs(dx) + Math.abs(dy) < 6) return;        /* 6px 以内算点击，不算拖 */
        moved = true;
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
        stage.classList.add('is-drag');
        if (hint) hint.classList.add('is-gone');             /* 会拖了，提示就收起来 */
        if (st.sel) close(true);                             /* 拖动就是在看别处，先收起选中 */
        drag.x = e.clientX; drag.y = e.clientY; drag.px = st.px; drag.py = st.py; dx = dy = 0;
      }
      var now = performance.now(), g = range();
      var nx = rubber(drag.px + dx, g.x0, g.x1), ny = rubber(drag.py + dy, g.y0, g.y1);
      /* 松手后的惯性速度（每帧多少像素）。两次事件挨得太近时算出来会大得离谱，
         所以 dt 至少按 8ms 算，再封顶 40 —— 不然轻轻一拖就甩到边界上（实测踩过） */
      var dt = Math.max(8, now - drag.t), cap = function (v) { return Math.max(-40, Math.min(40, v)); };
      st.vx = cap(.8 * (nx - st.px) / dt * 16 + .2 * st.vx); st.vy = cap(.8 * (ny - st.py) / dt * 16 + .2 * st.vy);
      drag.t = now; st.px = nx; st.py = ny; apply();
    });
    function endDrag() {
      if (!drag) return;
      var idle = performance.now() - drag.t;
      drag = null;
      stage.classList.remove('is-drag');
      if (!moved) return;
      if (idle > 80) st.vx = st.vy = 0;                      /* 停住了再松手：不甩 */
      /* 惯性滑行；越界的部分用弹簧拉回 */
      (function glide() {
        var g = range();
        st.vx *= .92; st.vy *= .92;
        st.px += st.vx; st.py += st.vy;
        var tx = clampTo(st.px, g.x0, g.x1), ty = clampTo(st.py, g.y0, g.y1);
        if (tx !== st.px) { st.vx *= .5; st.px += (tx - st.px) * .18; }
        if (ty !== st.py) { st.vy *= .5; st.py += (ty - st.py) * .18; }
        apply();
        if (Math.abs(st.vx) > .1 || Math.abs(st.vy) > .1 || Math.abs(tx - st.px) > .5 || Math.abs(ty - st.py) > .5) st.raf = requestAnimationFrame(glide);
        else { st.px = tx; st.py = ty; apply(); }
      })();
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    /* ---- 点击：点格子 = 选中（已选中再点 = 开始阅读）；点空白 = 关闭 ---- */
    stage.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; return; }
      var play = e.target.closest('.cnode__play');
      if (play) { cmStore('jp-cmap-via', '1'); return; }     /* ▶ 是普通链接，照常跳转 */
      var tile = e.target.closest('.cnode__tile');
      if (tile) {
        var slug = tile.closest('.cnode').getAttribute('data-comic');
        if (st.sel === slug) { cmStore('jp-cmap-via', '1'); location.href = readUrl(slug); return; }
        select(slug); return;
      }
      close();
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    /* 图片别被浏览器当成可拖走的东西 */
    stage.addEventListener('dragstart', function (e) { e.preventDefault(); });


    var rt;
    addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 120); });

    layout();
    cmRelayout = layout;
    function stayOn(slug) {
      if (!slug || !comicOf(slug) || st.sel === slug) return;
      stage.classList.add('no-anim');
      select(slug, true);
      requestAnimationFrame(function () { requestAnimationFrame(function () { stage.classList.remove('no-anim'); }); });
    }
    /* 从阅读页回来（返回键或「回到章节地图」）、或者分享出来的 ?c= 链接：直接停在那一章，不做动画。
       刚读过的那一话优先 —— 读了「下一话」再回来，停的是后读的那一话 */
    function arrive() {
      /* 只有「从地图进了阅读页、现在退回来」才用刚读的那一话；之后从菜单再点进漫画，就是干净的总览 */
      var last = cmStore('jp-cmap-via') === '1' ? cmStore('jp-cmap-last') : null;
      cmStore('jp-cmap-via', null); cmStore('jp-cmap-last', null);
      stayOn(last && comicOf(last) ? last : new URLSearchParams(location.search).get('c'));
    }
    arrive();
    /* 浏览器按返回键时可能直接把整页从缓存里恢复（不重新跑脚本），这时也要对一遍 */
    addEventListener('pageshow', function (e) { if (e.persisted) { arrive(); layout(); } });
  }

  /* ---------- 10d 留言板（messages/）----------
     留言的收发和保存交给 Twikoo（部署在站长自己的 Cloudflare 上）。后台地址在 data.js 的 BOARD.env：
     · 空着 → 显示「即将开放」+ 发邮件按钮，不加载任何外部脚本
     · 填了 → 加载 Twikoo 的前端脚本，把留言区画进 #tcomment；连不上就显示「暂时连不上」
     界面语言跟着网站当前语言走（Twikoo 自己的按钮、提示也会切换） */
  var TWIKOO_JS = 'https://cdn.jsdelivr.net/npm/twikoo@2.0.12/dist/twikoo.min.js';
  var TWIKOO_LANG = { 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW', en: 'en', ja: 'ja-JP' };   /* 网站语言 → Twikoo 的语言代码 */
  var BOARD = D.BOARD || {};
  function renderMessages() {
    var board = $('[data-msg-board]');
    if (!board) return;
    var closed = $('[data-msg-closed]', board), box = $('[data-msg-twikoo]', board);
    var env = BOARD.env || '';
    document.title = t('msgTitle') + ' — JasperPeng';
    paintCrumbs(crumbHTML([{ label: T(secOf('contact').label) }, { label: t('msgTitle') }]));
    /* 换掉那块提示的文案。改的是 data-i18n 的键而不是直接写字 ——
       直接写字的话，紧接着跑的 i18n() 会按原来的键把它改回「即将开放」 */
    function say(titleKey, descKey) {
      var a = $('[data-msg-closed-title]', closed), b = $('[data-msg-closed-desc]', closed);
      a.setAttribute('data-i18n', titleKey); a.textContent = t(titleKey);
      b.setAttribute('data-i18n', descKey);  b.textContent = t(descKey);
    }
    function fail() { box.hidden = true; closed.hidden = false; say('msgFail', 'msgFailDesc'); }
    if (!env) { closed.hidden = false; return; }
    if (box.getAttribute('data-ready')) return;          /* 换语言时 rerender() 会再进来一次，别重复加载 */
    box.setAttribute('data-ready', '1');
    box.hidden = false;
    var sc = document.createElement('script');
    sc.src = TWIKOO_JS; sc.async = true;
    sc.onload = function () {
      try {
        var p = window.twikoo.init({ envId: env, el: '#tcomment', lang: TWIKOO_LANG[LANG] || 'zh-CN' });
        if (p && p.catch) p.catch(fail);
      } catch (e) { fail(); }
    };
    sc.onerror = fail;
    document.head.appendChild(sc);
  }

  /* ---------- 10c 条漫阅读（comics/read/?c=<slug>）----------
     Figma「条漫屏幕大小 / 条漫实际大小」：黑底，中间一栏 520 宽，图一张接一张竖着排。
     没有顶栏页脚（沉浸阅读）。页面来自 assets/comics/<slug>/，由 build.ps1 写进 js/assets.js。 */
  function renderReader() {
    var strip = $('[data-reader-strip]');
    if (!strip) return;
    var head = $('[data-reader-head]'), end = $('[data-reader-end]');
    var slug = new URLSearchParams(location.search).get('c');
    var c = comicOf(slug), mapUrl = url('comics/' + (FILE ? 'index.html' : ''));
    if (!c) {
      head.innerHTML = '<p class="reader__kicker"><a href="' + esc(mapUrl) + '">' + esc(T(catOf(secOf('works'), 'comics').label)) + '</a></p>' +
                       '<h1 class="reader__title">' + esc(t('comicsMissing')) + '</h1>';
      end.innerHTML = '<a class="reader__btn" href="' + esc(mapUrl) + '">' + esc(t('comicsBack')) + '</a>';
      return;
    }
    document.title = T(c.label) + ' · ' + T(c.title) + ' — JasperPeng';
    cmStore('jp-cmap-last', c.slug);
    head.innerHTML = '<p class="reader__kicker"><a href="' + esc(mapUrl + '?c=' + encodeURIComponent(c.slug)) + '" data-to-map>' + esc(T(catOf(secOf('works'), 'comics').label)) + '</a>' +
                     '<span aria-hidden="true">/</span>' + esc(T(c.label)) + '</p>' +
                     '<h1 class="reader__title">' + esc(T(c.title)) + '</h1>';
    strip.innerHTML = c.pages.length
      ? c.pages.map(function (p, i) {
          /* 前两张立刻加载，后面的滚到附近再加载 */
          return '<img src="' + esc(url(p)) + '" alt="' + esc(T(c.label) + ' — ' + (i + 1)) + '"' + (i > 1 ? ' loading="lazy"' : '') + ' decoding="async">';
        }).join('')
      : '<p class="reader__note">' + esc(t('comicsEmpty')) + '</p>';
    var i = COMICS.indexOf(c), next = COMICS[i + 1];
    end.innerHTML = '<p class="reader__fin">' + esc(t('comicsEnd')) + '</p>' +
      (next ? '<a class="reader__btn reader__btn--next" href="' + esc(readUrl(next.slug)) + '" data-next><span>' + esc(t('comicsNext')) + '</span>' +
              esc(T(next.label) + ' · ' + T(next.title)) + '</a>' : '') +
      '<a class="reader__btn" href="' + esc(mapUrl + '?c=' + encodeURIComponent(c.slug)) + '" data-to-map>' + esc(t('comicsBack')) + '</a>';

    /* 换一话：替换当前这条历史，不往后堆 —— 读到第几话，按一次返回都是回地图 */
    $$('[data-next]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;   /* 新标签页打开之类的照常 */
        e.preventDefault(); location.replace(a.href);
      });
    });
    /* 回地图：从地图点进来的就真的退回去（地图那页还在历史里，退回去不会多出一条）；
       从分享链接直接打开的，没有地图可退，就把阅读页原地换成地图 */
    $$('[data-to-map]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault();
        if (cmStore('jp-cmap-via') === '1' && history.length > 1) history.back();
        else location.replace(a.href);
      });
    });
  }



  function i18n() {
    /* 纯 UI 词 */
    $$('[data-i18n]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (el.tagName === 'INPUT') el.setAttribute('placeholder', v); else el.textContent = v;
    });
    /* 静态页头页脚里的板块 / 分类名 */
    $$('[data-t]').forEach(function (el) {
      var v = resolvePath(el.getAttribute('data-t'));
      if (v == null) return;
      /* 只换文本节点，保留同级的箭头等图标元素 */
      var done = false;
      for (var i = 0; i < el.childNodes.length; i++) {
        if (el.childNodes[i].nodeType === 3) { el.childNodes[i].nodeValue = v; done = true; break; }
      }
      if (!done) el.insertBefore(document.createTextNode(v), el.firstChild);
    });
    var meta = LANGS.filter(function (l) { return l.code === LANG; })[0];
    document.documentElement.lang = meta ? meta.html : 'zh-CN';
    alignMenus();                 /* 标签换了语言，宽度就变了，重新对齐一次 */

    /* 重刷由 JS 拼出、不带标记的动态文案 */
    var n = $('[data-cat-count]');
    if (n && n.getAttribute('data-n')) n.textContent = n.getAttribute('data-n') + t('count');
    var rt = $('[data-related-title]');
    if (rt && rt.getAttribute('data-name-key')) {
      var parts = rt.getAttribute('data-name-key').split('.');
      var sec = secOf(parts[0]), c = parts[1] ? catOf(sec, parts[1]) : null;
      rt.textContent = T(c ? c.label : (sec ? sec.label : '')) + t('otherIn');
    }
  }

  /* 语言变更后，重新渲染当前页由数据生成的内容 */
  function rerender() {
    if (PAGE === 'article')          renderArticle();
    else if (PAGE === 'category')    renderCategory();
    else if (PAGE === 'characters')  renderCharacters();
    else if (PAGE === 'comics')      renderComics();
    else if (PAGE === 'comic-read')  renderReader();
    else if (PAGE === 'messages')    renderMessages();
    else                             rerenderStaticCards();
    i18n();
  }

  /* ---------- 首页「最近更新」 ----------
     规则和 build.ps1 的 3d 一样：date 新的在前，同一天 weight 高的在前，再相同按 data.js 书写顺序。
     build.ps1 已经把这 9 篇写进了 home.html（首屏就是对的、没有 JS 也看得到）；
     这里打开页面时再按 data.js 核对一遍顺序 —— 改了日期忘了跑构建，首页照样是对的。
     顺序一致就什么都不动（不重画，图片也不会闪）。 */
  function recentArticles(n) {
    return ARTICLES.map(function (a, i) { return { a: a, i: i }; })
      .sort(function (p, q) {
        if (p.a.date !== q.a.date) return p.a.date < q.a.date ? 1 : -1;
        if (p.a.weight !== q.a.weight) return q.a.weight - p.a.weight;
        return p.i - q.i;
      }).slice(0, n).map(function (x) { return x.a; });
  }
  function renderRecent() {
    var grid = $('[data-recent-grid]'), list = $('[data-recent-list]');
    if (!grid || !list) return;
    var want = recentArticles(9);
    var have = $$('[data-slug]', grid).concat($$('[data-slug]', list)).map(function (el) { return el.getAttribute('data-slug'); });
    if (want.map(function (a) { return a.slug; }).join() === have.join()) return;
    /* data-slug 留着，后面 rerenderStaticCards 按语言重写文案时认得出来 */
    function tag(html, slug) { return html.replace(/^<article class="([^"]+)"/, '<article class="$1" data-slug="' + slug + '"'); }
    grid.innerHTML = want.slice(0, 3).map(function (a) { return tag(cardHTML(a), a.slug); }).join('');
    list.innerHTML = want.slice(3).map(function (a) { return tag(listHTML(a), a.slug); }).join('');
  }

  /* 首页的卡片是静态 HTML，用 data-slug 认领对应文章后重写文案 */
  function rerenderStaticCards() {
    $$('[data-slug]').forEach(function (el) {
      var a = artOf(el.getAttribute('data-slug'));
      if (!a) return;
      var sec = secOf(a.section), c = catOf(sec, a.cat);
      var ttl = $('.card__title, .list__title', el);
      if (ttl) ttl.textContent = T(a.title);
      var meta = $('.card__meta, .list__meta', el);
      if (meta) {
        var bits = [T(c ? c.label : sec.label)];
        if (meta.classList.contains('card__meta')) bits.push(fmtDate(a.date));
        bits.push(fmtRead(a.read));
        meta.innerHTML = bits.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('');
      }
      var img = $('img', el);
      if (img) img.setAttribute('alt', T(a.title));
    });
  }

  (function langPicker() {
    var box = $('[data-lang]');
    if (!box) return;
    var btn = $('[data-lang-btn]', box), label = $('[data-lang-label]', box), menu = $('[data-lang-menu]', box);
    menu.innerHTML = LANGS.map(function (l) {
      return '<li><button type="button" role="option" data-code="' + l.code + '" aria-selected="' +
             (l.code === LANG) + '">' + esc(l.label) + '</button></li>';
    }).join('');
    function paint() {
      var m = LANGS.filter(function (l) { return l.code === LANG; })[0] || LANGS[0];
      if (label) label.textContent = m.label;
      $$('[data-code]', menu).forEach(function (o) { o.setAttribute('aria-selected', String(o.getAttribute('data-code') === LANG)); });
    }
    paint();
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      btn.setAttribute('aria-expanded', String(box.classList.toggle('is-open')));
    });
    $$('[data-code]', menu).forEach(function (o) {
      o.addEventListener('click', function () {
        var code = o.getAttribute('data-code');
        box.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false');
        if (code === LANG) return;
        /* 换语言后整页重载（用户要求）。
           就地重画曾经会漏：各页的渲染函数被第二次调用时，有些块（相关阅读、角色筛选器）
           会消失，非得手动刷新才回来 —— 根子在「渲染函数不是幂等的」，
           一处一处补容易再漏。重载最省事也最可靠：语言存在 localStorage 里，
           查询串（?a= / ?c=）由 reload 原样保留，滚动位置浏览器自己恢复。 */
        var saved = false;
        try { localStorage.setItem('jp-lang', code); saved = true; } catch (e) {}
        if (saved) { location.reload(); return; }
        /* localStorage 被禁（无痕模式等）：存不住就不能重载，退回就地重画 */
        LANG = code;
        paint();
        if (window.__rebuildSearch) window.__rebuildSearch();  /* 搜索索引跟着换语言 */
        rerender();                                            /* 重画本页由数据生成的内容 */
      });
    });
    document.addEventListener('click', function () { box.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); });
    box.addEventListener('click', function (e) { e.stopPropagation(); });
  })();

  /* ---------- 12 跳转过渡 ----------
     整套删掉了。以前这里会先给 body 加 is-exiting 淡出，等 240ms 再真正跳转 ——
     不支持 View Transitions 的浏览器（比如用户的手机）每点一次链接就白等四分之一秒，
     观感就是「卡」；支持的那一半走 CSS 的 @view-transition，又会在新页面 JS 还没渲染完
     的那一帧被换上去，闪一下空白再跳成有内容。两条路都不划算，现在点了立刻走。
     css/style.css 第 20 节那段同源注释里记了要加回来该改哪两处。 */

  /* ---------- 启动 ---------- */
  if (PAGE === 'article')          renderArticle();
  else if (PAGE === 'category')    renderCategory();
  else if (PAGE === 'characters')  renderCharacters();
  else if (PAGE === 'comics')      renderComics();
  else if (PAGE === 'comic-read')  renderReader();
  else if (PAGE === 'messages')    renderMessages();
  else                             { renderRecent(); rerenderStaticCards(); }
  /* 首页那几张卡是手写在 home.html 里的静态 HTML，元信息（分类名 / 阅读时长）
     以前只在「换语言」时才由 rerenderStaticCards() 重写 —— 于是首次打开
     简体首页会看到「News · 2026年8月18日 · 8 min read」这种中英混排。
     启动时也走一遍，静态文案就永远跟当前语言一致了。 */

  /* 页脚版本号：构建时已经写进静态 HTML，这里按 data.js 再对一遍 ——
     改了版本号忘了跑构建，页面上照样是新的。 */
  if (D.VERSION) $$('[data-version]').forEach(function (n) { n.textContent = D.VERSION; });

  i18n();
  alignMenus();
  reveal(document);
  /* 墨迹入场（07d）：要在 i18n() 之后 —— 换语言会重写标题文字，先拆字就白拆了 */
  heroInk();
  inkTitles();
  patchDirLinks();
  /* main.js 是 defer，静态 HTML 里的图可能在它跑起来之前就已经失败过一次，
     那时捕获监听还没挂上 —— 这里补一遍。 */
  $$('img').forEach(function (im) {
    if (!im.complete) return;
    if (im.naturalWidth === 0) fixImg(im); else markImg(im);
  });
  document.documentElement.classList.add('js-on');
})();
