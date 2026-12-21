/* =============================================================
   JasperPeng — data.js
   全站唯一数据源。

   多语言约定
   ----------
   L(简, 繁, En, 日) 生成一个四语字段。main.js 里的 T() 按当前
   语言取值，缺失时回落到简体。

   专有名词不翻译，四语共用同一写法：
     JasperPeng · 嗵嗵仮面 · NooteMetro · DOUDOU
     草莓酱 / 拉 / 祈 / 夏花 / 嗵嗵 / Noote（角色名）
   其余词汇（板块名、分类名、标题、导语、说明）全部提供四语。

   日期不写死，存 ISO 值，由 Intl 按语言格式化。

   加文章：往 ARTICLES 加一条，四语标题/导语都填上。
   加分类：往对应 section 的 cats 加一条，再跑一次 build.ps1。

   文章的隐藏开关（读者看不到，只影响排序、推荐和顶栏精选）
   ----------------------------------------------------
   weight: 1–5   推荐权重。文章页底部「继续阅读」按它挑文章：
                 5 = 最常被推荐，1 = 很少出现。不写就当 3。
   pin: true     在自己所在的分类页里置顶常驻（排在最前，带「置顶」小标）。
                 不置顶就删掉这一项，或写 pin: false。
   两项都写在 add({ … }) 的第一行，read: 后面，例如：
     add({ slug: 'kyoto', section: 'works', cat: 'photos', date: '2026-08-04', read: 4, weight: 3, pin: true,
   改完保存、刷新页面即可，不用跑 build.ps1。
   menu          精选到顶部栏（2026-10-17）：顶栏下拉面板右边那一列「精选栏」，读者看不到这个开关本身。
                 menu: true 用文章标题；menu: L('短名', …) 用这个短名（顶栏里放不下长标题时用）。
                 单独一行，写在 lede（和 author）后面、tags 前面。不精选就删掉这一行。
                 同一板块的精选按日期从新到旧排，同一天权重高的在前。改完要跑 build.ps1（后台保存会自动跑）。
                 每个板块的精选栏最多 5 项（连同板块里手写的 feature，比如角色板块的 4 个角色）。
   ============================================================= */
(function (w) {
  'use strict';

  var MAIL = 'pengjasper@icloud.com';

  /* 网站版本号 —— 显示在每页页脚「JasperPeng©2026」后面。
     由站长自己决定什么时候改、改成多少；改完保存、刷新即可，
     再双击「刷新图片.cmd」把它写进静态页面（忘了也不要紧，页面打开时会自动对上）。 */
  var VERSION = 'v4.6.0';

  /* 留言板（2026-10-05）。入口是首页按钮下面那枚玻璃胶囊「留言板（限时）」和「联系」里的「留言板」（下面 contact.links 最后一项），点进去是 messages/。
     「限时」只是写在胶囊上的字，不会自己消失 —— 站长哪天不想要了，再把胶囊和页面一起删掉。
     env  Twikoo 后台地址（2026-10-06 部署在站长 Cloudflare 上的 Worker「twikoo」+ D1「twikoo」）；
          改成空字符串 '' 就变回「即将开放」，不会出现坏掉的表单。改完保存、刷新就生效。 */
  var BOARD = { env: 'https://comment.jasperpeng.uk' };

  /* 四语字段构造器 */
  function L(zhs, zht, en, ja) { return { 'zh-Hans': zhs, 'zh-Hant': zht, en: en, ja: ja }; }
  /* 专有名词：四语同形 */
  function P(s) { return { 'zh-Hans': s, 'zh-Hant': s, en: s, ja: s }; }

  /* ---------------------------------------------------------
     一级板块 · 顺序即导航顺序
     --------------------------------------------------------- */
  var SECTIONS = [
    {
      key: 'research', dir: 'research',
      label:  L('研究', '研究', 'Research', 'リサーチ'),
      title:  L('值得想清楚的问题', '值得想清楚的問題', 'Ideas worth exploring.', '考える価値のある問い'),
      lede:   L('关于创作、技术、文化与存在的笔记，以及还没想清楚的问题。',
                '關於創作、技術、文化與存在的筆記，以及還沒想清楚的問題。',
                'Notes on creativity, technology, culture and existence — including the questions still unresolved.',
                '創作・技術・文化・存在についてのメモ、そしてまだ答えの出ていない問い。'),
      kicker:     L('浏览研究', '瀏覽研究', 'Explore Research', 'リサーチを見る'),
      cats: [
        { slug: 'news',       label: L('动态', '動態', 'News', 'ニュース'),
          desc: L('关于这个档案馆的更新、上线与阶段性记录。', '關於這個檔案館的更新、上線與階段性紀錄。',
                  'Updates, launches and milestones of this archive.', 'このアーカイブの更新・公開・節目の記録。') },
        { slug: 'philosophy', label: L('思考', '思考', 'Philosophy', '思索'),
          desc: L('关于创作、技术、文化与存在的笔记与个人思考。', '關於創作、技術、文化與存在的筆記與個人思考。',
                  'Notes and personal reflections on creativity, technology, culture and existence.',
                  '創作・技術・文化・存在についてのメモと個人的な考察。') }
      ]
    },
    {
      key: 'works', dir: 'works',
      label:  L('作品', '作品', 'Works', 'ワークス'),
      title:  L('精选作品', '精選作品', 'Selected Works', 'セレクテッドワークス'),
      lede:   L('手作、平面、插画与影像 —— 做出来的东西，以及做的过程。',
                '手作、平面、插畫與影像 —— 做出來的東西，以及做的過程。',
                'Crafts, graphics, illustration and photography — the things made, and the making of them.',
                '手仕事・グラフィック・イラスト・写真 ——「作ったもの」と「作る過程」。'),
      kicker:     L('浏览作品', '瀏覽作品', 'Explore Works', 'ワークスを見る'),
      cats: [
        { slug: 'artifacts',     label: L('手作', '手作', 'Artifacts', '手仕事'),
          desc: L('手作物件与实体造物，以及它们的制作过程。', '手作物件與實體造物，以及它們的製作過程。',
                  'Handmade objects and physical artifacts, and how they were made.', '手作りの物と実体、そしてその制作過程。') },
        { slug: 'design',        label: L('设计', '設計', 'Design', 'デザイン'),
          desc: L('平面、版式与系统设计的实践与规范。', '平面、版式與系統設計的實踐與規範。',
                  'Graphic, layout and system design — practice and guidelines.', 'グラフィック・レイアウト・システム設計の実践と規範。') },
        { slug: 'illustrations', label: L('插画', '插畫', 'Illustrations', 'イラスト'),
          desc: L('插画作品与系列创作。', '插畫作品與系列創作。', 'Illustration works and series.', 'イラスト作品とシリーズ。') },
        /* 「漫画」不再是文章列表，直接进章节地图页 comics/（2026-10-05，Figma「漫画」画板） */
        { slug: 'comics',        label: L('漫画', '漫畫', 'Comics', 'コミック'), to: 'comics/',
          desc: L('短篇漫画与图像叙事实验。', '短篇漫畫與圖像敘事實驗。',
                  'Short comics and experiments in visual narrative.', '短編漫画と視覚的な語りの実験。') },
        { slug: 'art',           label: L('艺术', '藝術', 'Art', 'アート'),
          desc: L('不受媒介限制的自由创作。', '不受媒介限制的自由創作。',
                  'Free work, unbound by medium.', 'メディアに縛られない自由な制作。') },
        { slug: 'photos',        label: L('摄影', '攝影', 'Photos', 'フォト'),
          desc: L('旅途、城市与日常的摄影记录。', '旅途、城市與日常的攝影紀錄。',
                  'Photographs from travel, cities and daily life.', '旅・都市・日常の写真記録。') }
      ]
    },
    {
      key: 'universe', dir: 'universe',
      label:  L('世界观', '世界觀', 'Universe', 'ユニバース'),
      title:  L('一个属于自己的世界', '一個屬於自己的世界', 'A world of my own.', '自分だけの世界'),
      lede:   L('一座不存在的城市，和支撑它成立的地理、交通与建筑。',
                '一座不存在的城市，和支撐它成立的地理、交通與建築。',
                'A city that does not exist, and the geography, transit and architecture that make it hold together.',
                '存在しない都市と、それを成り立たせる地理・交通・建築。'),
      kicker:     L('浏览世界观', '瀏覽世界觀', 'Explore Universe', 'ユニバースを見る'),
      cats: [
        { slug: 'maps',         label: L('地图', '地圖', 'Maps', 'マップ'),
          desc: L('虚构世界的地图与地理体系。', '虛構世界的地圖與地理體系。',
                  'Maps and geography of a fictional world.', '架空世界の地図と地理体系。') },
        { slug: 'terrain',      label: L('地形', '地形', 'Terrain', '地形'),
          desc: L('地形、水系与自然环境设定。', '地形、水系與自然環境設定。',
                  'Terrain, rivers and natural environment.', '地形・水系・自然環境の設定。') },
        { slug: 'metro',        label: L('轨道交通', '軌道交通', 'Metro', 'メトロ'),
          desc: L('轨道交通线网与站点系统。', '軌道交通線網與站點系統。',
                  'Rail network and station systems.', '路線網と駅システム。') },
        { slug: 'architecture', label: L('建筑', '建築', 'Architecture', '建築'),
          desc: L('建筑、空间与城市肌理。', '建築、空間與城市肌理。',
                  'Buildings, spaces and urban texture.', '建築・空間・都市の肌理。') },
        { slug: 'scenery',      label: L('风景', '風景', 'Scenery', '風景'),
          desc: L('风景、光线与场景设定。', '風景、光線與場景設定。',
                  'Landscape, light and scene settings.', '風景・光・シーンの設定。') }
      ]
    },
    {
      key: 'characters', dir: 'characters',
      label:  L('角色', '角色', 'Characters', 'キャラクター'),
      title:  L('人、故事与身份', '人、故事與身分', 'People, stories and identities.', '人物・物語・アイデンティティ'),
      lede:   L('原创角色的设定、关系与他们各自的说话方式。',
                '原創角色的設定、關係與他們各自的說話方式。',
                'Original characters — their settings, relationships, and the way each of them speaks.',
                'オリジナルキャラクターの設定・関係、そしてそれぞれの語り口。'),
      kicker:     L('浏览角色', '瀏覽角色', 'Explore Characters', 'キャラクターを見る'),
      cats: [
        { slug: 'oc',            label: L('原创角色', '原創角色', 'OC', 'オリキャラ'), to: 'characters/',
          desc: L('原创角色设定与三视图。', '原創角色設定與三視圖。',
                  'Original character sheets and turnarounds.', 'オリジナルキャラの設定と三面図。') },
        { slug: 'character',     label: L('角色', '角色', 'Character', 'キャラクター'), to: 'characters/',
          desc: L('角色关系、性格与故事线。', '角色關係、性格與故事線。',
                  'Relationships, personalities and story lines.', '関係性・性格・ストーリーライン。') },
        { slug: 'illustrations', label: L('角色插画', '角色插畫', 'Illustrations', 'キャライラスト'),
          desc: L('角色相关的插画作品。', '角色相關的插畫作品。',
                  'Illustrations featuring the characters.', 'キャラクター関連のイラスト。') },
        { slug: 'guidebook',     label: L('设定集', '設定集', 'Guidebook', '設定資料'),
          desc: L('角色使用规范与设定集。', '角色使用規範與設定集。',
                  'Usage guidelines and character guidebooks.', 'キャラ利用ガイドラインと設定資料。') }
      ],
      feature: [
        { to: 'char:caomeijiang', label: P('草莓酱') },
        { to: 'char:la',          label: P('拉') },
        { to: 'char:qi',          label: P('祈') },
        { to: 'char:xiahua',      label: P('夏花') }
      ]
    },
    {
      key: 'about', dir: 'resources',
      label:  L('关于', '關於', 'About', 'アバウト'),
      title:  L('作品背后的工具', '作品背後的工具', 'Tools behind the work.', '制作を支える道具'),
      lede:   L('可下载的素材、视觉规范，以及一些没处归类的东西。',
                '可下載的素材、視覺規範，以及一些沒處歸類的東西。',
                'Downloadable assets, visual guidelines, and a few things that fit nowhere else.',
                'ダウンロード素材、ビジュアル規範、そしてどこにも入らない諸々。'),
      kicker:     L('关于我', '關於我', 'About me', '私について'),
      cats: [
        { slug: 'resources',  label: L('资源', '資源', 'Resources', 'リソース'),
          desc: L('可下载的素材、字体与图形资源。', '可下載的素材、字體與圖形資源。',
                  'Downloadable assets, typefaces and graphics.', 'ダウンロード可能な素材・書体・グラフィック。') },
        { slug: 'guidelines', label: L('规范', '規範', 'Guidelines', 'ガイドライン'),
          desc: L('字体、标识与视觉识别规范。', '字體、標識與視覺識別規範。',
                  'Typography, logo and visual identity guidelines.', '書体・ロゴ・ビジュアルアイデンティティの規範。') },
        { slug: 'misc',       label: L('杂项', '雜項', 'Miscellaneous', 'その他'),
          desc: L('杂项记录与未归类内容。', '雜項紀錄與未歸類內容。',
                  'Miscellaneous notes and unfiled things.', '雑多な記録と未分類のもの。') }
      ]
    },
    {
      key: 'contact', dir: null,
      label:  L('联系', '聯絡', 'Contact', 'コンタクト'),
      kicker:     L('联系', '聯絡', 'Contact', 'コンタクト'),
      featKicker: L('关于我', '關於我', 'About me', '私について'),
      links: [
        { label: L('邮件', '郵件', 'Mail', 'メール'), href: 'mailto:' + MAIL },
        { label: P('X'),       href: 'https://x.com/jianghaoPeng' },                           /* 2026-10-06 开放 */
        { label: P('Bluesky'), href: 'https://bsky.app/profile/jianghaopeng.bsky.social' },
        { label: P('GitHub'),  href: 'https://github.com/JianghaoPeng06' },
        { label: L('留言板', '留言板', 'Message Board', 'メッセージボード'), to: 'messages/' }   /* 2026-10-16 加，站内页面，同一标签页打开 */
        /* 想先关掉某一项：把 href: '…' 换成 soon: true，就又显示成「暂未开放」 */
      ],
      notes: [
        { kicker: L('关于我', '關於我', 'About me', '私について'),
          text:   L('常驻中国大陆', '常駐中國大陸', 'Based in PRC', '中国本土在住') },
        { kicker: L('赞助', '贊助', 'Donate', 'サポート'),
          text:   L('暂未开放', '尚未開放', 'Coming soon', '準備中'), dim: true }
      ]
    }
  ];

  /* ---------------------------------------------------------
     角色 · 该页固定深色。名字为专有名词，不翻译。
     --------------------------------------------------------- */
  var CHARACTERS = [
    { slug: 'caomeijiang', name: P('草莓酱'), year: '2024', version: 'v3', res: 'resources',
      region: L('中央区', '中央區', 'Central', '中央区'),
      role:   L('Noote 看板娘', 'Noote 看板娘', 'Noote mascot', 'Noote 看板娘'),
      age:    L('19 岁', '19 歲', '19 years old', '19歳'), sex: P('♀'),
      quote:  P('Hello, This is puree strawberry'),
      bio:    L('第一个被完整定稿的角色，也是改得最多的一个。前六版都太好看了，好看到没有性格；第七版把配色压暗两度、加了一点不对称，人才立住。',
                '第一個被完整定稿的角色，也是改得最多的一個。前六版都太好看了，好看到沒有性格；第七版把配色壓暗兩度、加了一點不對稱，人才立住。',
                'The first character to be fully finalised, and the one revised most. The first six versions were too pretty — pretty to the point of having no personality. The seventh dropped the palette two steps and added a little asymmetry, and only then did she hold.',
                '最初に完全に確定したキャラクターであり、最も描き直したキャラクターでもある。最初の六版はきれいすぎた——性格が消えるほどに。七版目で配色を二段暗くし、少し非対称を加えて、ようやく立った。') },

    { slug: 'la', name: P('拉'), year: '2024', version: 'v2', res: 'resources',
      region: L('北岸', '北岸', 'North Shore', '北岸'),
      role:   L('沉默而可靠', '沉默而可靠', 'Silent and reliable', '寡黙で頼れる'),
      age:    L('24 岁', '24 歲', '24 years old', '24歳'), sex: P('♂'),
      quote:  P('……'),
      bio:    L('几乎没有台词。性格全靠站姿、视线方向，以及别人看他的反应来交代。',
                '幾乎沒有台詞。性格全靠站姿、視線方向，以及別人看他的反應來交代。',
                'Almost no lines. His personality is carried entirely by posture, where he looks, and how others react to him.',
                'ほとんど台詞がない。性格は立ち姿、視線の向き、そして他人の反応だけで語られる。') },

    { slug: 'qi', name: P('祈'), year: '2025', version: 'v1', res: 'resources',
      region: L('旧港', '舊港', 'Old Harbour', '旧港'),
      role:   L('话最多的那个', '話最多的那個', 'The talkative one', '一番よく喋る'),
      age:    L('21 岁', '21 歲', '21 years old', '21歳'), sex: P('♂'),
      quote:  L('所以说啊 —— 你听我讲完嘛', '所以說啊 —— 你聽我講完嘛',
                'So anyway — just let me finish', 'だからさ——最後まで聞いてよ'),
      bio:    L('设计难点在于：要让人一眼看出他很吵，但又不能让人觉得烦。答案是把音量放在配色上，而不是表情上。',
                '設計難點在於：要讓人一眼看出他很吵，但又不能讓人覺得煩。答案是把音量放在配色上，而不是表情上。',
                'The design problem: he must read as loud at a glance, without becoming annoying. The answer was to put the volume in the palette rather than the expression.',
                '設計上の難所は、一目で「うるさい」と分かりつつ、鬱陶しくならないこと。答えは、音量を表情ではなく配色に置くことだった。') },

    { slug: 'xiahua', name: P('夏花'), year: '2025', version: 'v2', res: 'resources',
      region: L('西丘', '西丘', 'West Hill', '西丘'),
      role:   L('出场最少', '出場最少', 'Fewest appearances', '出番は最少'),
      age:    L('17 岁', '17 歲', '17 years old', '17歳'), sex: P('♀'),
      quote:  L('我待会儿就走。', '我待會就走。', "I'm leaving in a minute.", 'もう少ししたら帰る。'),
      bio:    L('只在三张图里出现过，但每次都改变了整组画面的重心。存在感和出场次数无关。',
                '只在三張圖裡出現過，但每次都改變了整組畫面的重心。存在感和出場次數無關。',
                'She appears in only three pictures, yet each time she shifts the centre of gravity of the whole set. Presence has nothing to do with screen time.',
                '登場は三枚のみ。しかしそのたびに画面全体の重心が変わる。存在感は出番の多さとは関係がない。') },

    { slug: 'tong', name: P('嗵嗵'), year: '2025', version: 'v1', res: 'guidelines',
      region: L('地下线', '地下線', 'Underground', '地下線'),
      role:   L('面具下的沉默', '面具下的沉默', 'Silence behind a mask', '仮面の下の沈黙'),
      age:    L('年龄不明', '年齡不明', 'Age unknown', '年齢不詳'), sex: P('—'),
      quote:  L('（敲了敲面具）', '（敲了敲面具）', '(taps the mask)', '（仮面を叩く）'),
      bio:    L('从一张手作面具反推出来的角色。先有物件，后有人 —— 这是唯一一个这样诞生的。',
                '從一張手作面具反推出來的角色。先有物件，後有人 —— 這是唯一一個這樣誕生的。',
                'A character reverse-engineered from a handmade mask. The object came first, the person second — the only one born this way.',
                '手作りの仮面から逆算して生まれたキャラクター。物が先、人が後——こうして生まれたのはこの一人だけ。') },

    { slug: 'doudou', name: P('DOUDOU'), year: '2026', version: 'v4', res: 'resources',
      region: L('环线沿途', '環線沿途', 'Along the Loop', '環状線沿い'),
      role:   L('四季的容器', '四季的容器', 'A vessel for four seasons', '四季の器'),
      age:    P('—'), sex: P('—'),
      quote:  L('春天留白，冬天只剩轮廓。', '春天留白，冬天只剩輪廓。',
                'Spring leaves space; winter leaves only outline.', '春は余白を残し、冬は輪郭だけを残す。'),
      bio:    L('同一个角色活过四个季节，四张放在一起看才是完整的一句话。单看任何一张都不算数。',
                '同一個角色活過四個季節，四張放在一起看才是完整的一句話。單看任何一張都不算數。',
                'One character lived through four seasons. Only together do the four images form a complete sentence; any one alone does not count.',
                '同じキャラクターが四つの季節を生きる。四枚そろって初めて一つの文になる。一枚だけでは成立しない。') },

    { slug: 'noote', name: P('Noote'), year: '2026', version: 'v1', res: 'guidelines',
      region: L('全域', '全域', 'Everywhere', '全域'),
      role:   L('世界本身', '世界本身', 'The world itself', '世界そのもの'),
      age:    P('—'), sex: P('—'),
      quote:  L('这里的电车晚上会偏绿。', '這裡的電車晚上會偏綠。',
                'The trains here turn green at night.', 'ここの電車は夜になると緑に寄る。'),
      bio:    L('严格说不是角色，是这座城市的拟人。所有其他人都住在他身体里。',
                '嚴格說不是角色，是這座城市的擬人。所有其他人都住在他身體裡。',
                'Strictly speaking not a character but a personification of the city. Everyone else lives inside him.',
                '厳密にはキャラクターではなく、この都市の擬人化。ほかの全員が彼の中に住んでいる。') }
  ];

  /* ---------------------------------------------------------
     漫画 · 章节地图（comics/，固定深色）
     ---------------------------------------------------------
     每一项是地图上的一个章节，点开 ▶ 进入竖向条漫 comics/read/?c=<slug>。

     kind   'chapter' 正篇 → 六边形；'side' 番外 → 平行四边形
     x, y   在地图上的大致位置（章节中心点，单位是 Figma 画板上的像素）。
            地图背后是一张三角网格（边长 110、一行高约 95），格子会自动吸附到最近的网格位置，
            所以不用算得很准。参考：Chapter 1 在 (640, 356)，Side Story 1 在 (365, 642)
            —— 往左下错开一格半、往下三行，引导线就是「先水平、再斜下」那一折
     from   从哪个章节连线过来（写那个章节的 slug）；第一个章节不写
     label  章节号（地图上格子下方那行字）
     title  章节名（选中放大时，格子里显示的那句）
            这两项固定用英文、不随界面语言翻译（用户 2026-10-05 要求），所以用 P() 写

     封面：assets/images/comics/<slug>.jpg —— 盖掉同名文件即可，和文章封面一样。
     条漫页面：按顺序命名 01、02、03… 放进 assets/comics/<slug>/，
     然后双击「刷新图片.cmd」。每张图宽度建议 1040 像素（显示宽度 520 的两倍，手机上清楚），
     高度随意，竖着拼起来就是整话。
     加新章节 = 这里加一条 + 放封面 + 放页面。
     --------------------------------------------------------- */
  var COMICS = [
    { slug: 'chapter-1', kind: 'chapter', x: 640, y: 356,
      label: P('Chapter 1'),
      title: P('Meet New Friends') },
    { slug: 'side-story-1', kind: 'side', x: 365, y: 642, from: 'chapter-1',
      label: P('Side Story 1'),
      title: P('Edge of the tower') }
  ];

  /* ---------------------------------------------------------
     文章
     title / lede 四语；body 目前只有中文，见文件末尾说明。
     date 存 ISO 值，由 Intl 按语言格式化。
     --------------------------------------------------------- */
  var A = [];
  function add(o) { A.push(o); }

  /* ===== Works · Artifacts ===== */
  add({ slug: 'indian-anklets', section: 'works', cat: 'artifacts', date: '2026-09-02', read: 5, weight: 4,
    title: L('用铃铛和长绳编织一串印度脚铃', '用鈴鐺和長繩編織一串印度腳鈴',
             'Weaving a string of Indian anklets from bells and cord', '鈴と長い紐でインドの足鈴を編む'),
    lede:  L('福禄寿 FloruitShow 乐队作品中常出现的乐器，《玉珍》《兰若度母》等作品重要的乐器之一，声音清脆悦耳。',
             '福祿壽 FloruitShow 樂隊作品中常出現的樂器，《玉珍》《蘭若度母》等作品重要的樂器之一，聲音清脆悅耳。',
             'An instrument that recurs in the music of FloruitShow — central to tracks like Yuzhen and Tara — with a bright, ringing voice.',
             'FloruitShow の楽曲に度々登場する楽器。『玉珍』『蘭若度母』などで重要な役割を担い、澄んだ音色を持つ。'),
    menu: L('印度脚铃', '印度腳鈴', 'Indian anklets', 'インドの足鈴'),
    tags: [L('作品','作品','Works','ワークス'), P('2026'), L('手作','手作','Handmade','手仕事')],
    body: [
      { t: 'p', v: '如果你听过福禄寿 FloruitShow 的歌，应该会发现她们的音乐里经常出现一些很有意思的传统乐器。印度脚铃就是其中让我印象比较深的一种。它看起来特别简单，就是用一根长绳把很多小铃铛串在一起，但真正用起来的时候，声音特别好听。' },
      { t: 'p', v: '这种铃铛最大的特点是会跟着人的动作一起响。走路、跳舞，或者只是轻轻晃动一下，都会发出清脆的声音。所以听起来会有一种很特别的感觉，好像声音不是从某个固定的地方传出来的，而是跟着人一起移动。' },
      { t: 'quote', v: '声音不是从某个固定的地方传出来的，而是跟着人一起移动。' },
      { t: 'p', v: '福禄寿在舞台上使用印度脚铃的时候，也让我觉得这种乐器特别适合她们的音乐。像《玉珍》《兰若度母》这些作品，本身就有很多传统文化的感觉，再加上铃铛的声音，整个作品就变得更加有自己的味道。' },
      { t: 'figure', cap: '夏の晴れ空の下で祈る' },
      { t: 'p', v: '我觉得有意思的是，这种乐器真的很简单。没有什么复杂的结构，就是铃铛和绳子，却可以留下非常明显的声音。小时候我们可能也玩过类似的小铃铛，但到了音乐里，它就突然变成了一种很有氛围感的东西。' }
    ]});

  add({ slug: 'tongtong-mask', section: 'works', cat: 'artifacts', date: '2026-08-16', read: 6, weight: 4,
    title: L('嗵嗵仮面：一张面具的重量分配', '嗵嗵仮面：一張面具的重量分配',
             '嗵嗵仮面: how a mask distributes its weight', '嗵嗵仮面：仮面の重量配分'),
    lede:  L('造型稿画得再好看，戴上十分钟脖子就开始抗议 —— 面具真正的难点在看不见的地方。',
             '造型稿畫得再好看，戴上十分鐘脖子就開始抗議 —— 面具真正的難點在看不見的地方。',
             'However beautiful the concept drawing, ten minutes in and your neck starts complaining. The real difficulty of a mask lies where you cannot see it.',
             'どれほど美しい造形案でも、十分被れば首が抗議を始める。仮面の本当の難所は、見えないところにある。'),
    menu: P('嗵嗵仮面'),
    tags: [L('作品','作品','Works','ワークス'), P('2026'), L('手作','手作','Handmade','手仕事')],
    body: [
      { t: 'p', v: '做面具最容易被低估的一件事是重量。造型稿画得再好看，一旦材料铺满整张脸，重心就会往前掉，戴上十分钟脖子就开始抗议。' },
      { t: 'h2', v: '把重量往后挪' },
      { t: 'p', v: '解决办法其实很朴素：把结构性的部分做薄，把装饰性的部分往两侧和后脑分散，让整体重心尽量落在两耳连线上。这条线是头部转动的轴，重心压在轴上，脖子就不用一直较劲。' },
      { t: 'figure', cap: '内衬结构与配重点' },
      { t: 'p', v: '最后成品比第一版轻了将近四成，戴一个下午也不难受。造型几乎没改，改的全是看不见的地方 —— 这大概是所有可穿戴物件的共同规律。' }
    ]});

  /* ===== Works · Design ===== */
  add({ slug: 'grid-system', section: 'works', cat: 'design', date: '2026-08-12', read: 7, weight: 3,
    title: L('一套够用就好的网格系统', '一套夠用就好的網格系統',
             'A grid system that is just enough', '足りればいいグリッドシステム'),
    lede:  L('不追求覆盖所有情况，只解决这个档案馆自己的排版问题。',
             '不追求涵蓋所有情況，只解決這個檔案館自己的排版問題。',
             'Not built to cover every case — only to solve this archive’s own layout problems.',
             'あらゆるケースを網羅するのではなく、このアーカイブ自身の組版問題だけを解く。'),
    tags: [L('作品','作品','Works','ワークス'), L('设计','設計','Design','デザイン')],
    body: [
      { t: 'p', v: '十二列、1280 最大宽度、二十的间距单位。听起来平平无奇，但正因为平平无奇，它不会在任何一个页面上出意外。' },
      { t: 'h2', v: '断点只留三个' },
      { t: 'p', v: '九百以下收成单列导航，六百四十以下卡片降为两列。中间那些"看起来也需要调一下"的宽度，实际逐一测过之后发现并不需要 —— 加断点的冲动，多数时候来自没把流体单位用够。' },
      { t: 'p', v: '真正管用的是 clamp。字号、间距、圆角全都交给它，断点只负责改变结构（几列、横排还是竖排），不负责改数值。这样一套下来，需要手动照顾的地方少了三分之二。' }
    ]});

  add({ slug: 'one-letter', section: 'research', cat: 'philosophy', date: '2026-12-21', read: 12,
    title: L('从一个字母开始','從一個字母開始','It Started with a Letter','ひとつの文字から'),
    lede: L('做 nijiehon Serif 时，我给小写 e 留了两种写法。','做 nijiehon Serif 時，我給小寫 e 留了兩種寫法。','When I made nijiehon Serif, I kept two versions of the lowercase e.','nijiehon Serif を作るとき、小文字の e を二通り残しました。'),
    tags: [L('字体','字體','Type','書体'),L('设计','設計','Design','デザイン'),L('研究','研究','Research','研究')],
    author: 'JasperPeng，CodeX by OpenAI',
    body: [
      { t: 'html', v: '<link rel="stylesheet" href="../../assets/nijiehon/letter.css?v=e93e2544"><jp-letter class="nj nj-wide" data-scene="dawn"><button class="nj-sky" type="button" aria-label="在斜横和水平横画的 e 之间切换" aria-pressed="false"><div class="nj-row nj-label"><span>nijiehon <i>Serif</i></span><span>DISPLAY  C  /  0.401</span></div><svg viewBox="0 0 3600 3600" aria-hidden="true"><g transform="translate(176 3325) scale(1 -1)"><path d="M1718 -62Q1240 -62 889.0 130.0Q538 322 347.5 672.5Q157 1023 157 1486Q157 1831 282.0 2127.5Q407 2424 632.0 2644.5Q857 2865 1153.0 2989.0Q1449 3113 1791 3113Q2122 3113 2382.0 2977.5Q2642 2842 2816.0 2590.5Q2990 2339 3060 2021L805 1349Q843 1028 996.0 825.0Q1149 622 1372.5 520.0Q1596 418 1881 418Q2551 418 2863 1085L3090 1000Q2995 672 2809.5 432.0Q2624 192 2350.5 65.0Q2077 -62 1718 -62ZM770 1612 2341 2103Q2299 2322 2201.5 2477.5Q2104 2633 1968.0 2726.5Q1832 2820 1678 2820Q1393 2820 1218.0 2718.0Q1043 2616 945.5 2446.5Q848 2277 809.0 2065.0Q770 1853 770 1612Z"/><path d="M1718 -62Q1240 -62 889.0 130.0Q538 322 347.5 672.5Q157 1023 157 1486Q157 1831 282.0 2127.5Q407 2424 632.0 2644.5Q857 2865 1153.0 2989.0Q1449 3113 1791 3113Q2150 3113 2441.5 2949.0Q2733 2785 2895.5 2440.5Q3058 2096 3058 1502H782Q810 1074 979.5 848.0Q1149 622 1372.5 520.0Q1596 418 1881 418Q2551 418 2863 1085L3090 1000Q2995 672 2809.5 432.0Q2624 192 2350.5 65.0Q2077 -62 1718 -62ZM776 1776H2433Q2428 2187 2311.0 2410.0Q2194 2633 2013.5 2726.5Q1833 2820 1678 2820Q1393 2820 1218.0 2718.0Q1043 2616 945.5 2446.5Q848 2277 812.0 2102.0Q776 1927 776 1776Z"/></g></svg><span class="nj-invite">点一下 e ↗</span></button></jp-letter>' },
      { t: 'p', v: '你觉得这个 e 有点歪吗？' },
      { t: 'p', v: '先别往下翻。点一下它，再点一下。' },
      { t: 'p', v: '我两种都留了下来。' },
      { t: 'h2', v: '我喜欢的到底是哪儿' },
      { t: 'p', v: '在上一篇《字体审美的改变》里，我聊了自己怎么慢慢喜欢上衬线体。写到这里，事情有点失控了。我做了一套。' },
      { t: 'p', v: '起因是 Anthropic Serif。我很喜欢它排成一行标题的样子。要我说哪里好看，我大概会说，挺温柔的，很有人文气息。说到这儿也就没了。真要画一个字母，这两个形容词几乎帮不上忙。' },
      { t: 'p', v: '比方说，眼前有一条横线。温柔一点，是往上抬，还是往下压？' },
      { t: 'p', v: '我想从 e 讲起，倒不是因为它画得最早。它有个好处，左右两边都圆，中间偏偏横着这么一笔。你动了哪里，别人一眼就能看出来。' },
      { t: 'html', v: '<jp-letter class="nj " data-scene="compare"><div class="nj-row nj-label"><span>01 &nbsp; / &nbsp; 横画</span><span>e &nbsp;·&nbsp; e.flat</span></div><div class="nj-pair"><div class="nj-type">see</div><div class="nj-type">see</div></div><div class="nj-mix"><svg viewBox="0 0 3600 3600" aria-hidden="true"><g transform="translate(176 3325) scale(1 -1)"><path d="M1718 -62Q1240 -62 889.0 130.0Q538 322 347.5 672.5Q157 1023 157 1486Q157 1831 282.0 2127.5Q407 2424 632.0 2644.5Q857 2865 1153.0 2989.0Q1449 3113 1791 3113Q2122 3113 2382.0 2977.5Q2642 2842 2816.0 2590.5Q2990 2339 3060 2021L805 1349Q843 1028 996.0 825.0Q1149 622 1372.5 520.0Q1596 418 1881 418Q2551 418 2863 1085L3090 1000Q2995 672 2809.5 432.0Q2624 192 2350.5 65.0Q2077 -62 1718 -62ZM770 1612 2341 2103Q2299 2322 2201.5 2477.5Q2104 2633 1968.0 2726.5Q1832 2820 1678 2820Q1393 2820 1218.0 2718.0Q1043 2616 945.5 2446.5Q848 2277 809.0 2065.0Q770 1853 770 1612Z"/><path d="M1718 -62Q1240 -62 889.0 130.0Q538 322 347.5 672.5Q157 1023 157 1486Q157 1831 282.0 2127.5Q407 2424 632.0 2644.5Q857 2865 1153.0 2989.0Q1449 3113 1791 3113Q2150 3113 2441.5 2949.0Q2733 2785 2895.5 2440.5Q3058 2096 3058 1502H782Q810 1074 979.5 848.0Q1149 622 1372.5 520.0Q1596 418 1881 418Q2551 418 2863 1085L3090 1000Q2995 672 2809.5 432.0Q2624 192 2350.5 65.0Q2077 -62 1718 -62ZM776 1776H2433Q2428 2187 2311.0 2410.0Q2194 2633 2013.5 2726.5Q1833 2820 1678 2820Q1393 2820 1218.0 2718.0Q1043 2616 945.5 2446.5Q848 2277 812.0 2102.0Q776 1927 776 1776Z"/></g></svg><span>横画上扬<br>默认</span><span>水平横画<br>ss02</span></div><div class="nj-row"><button type="button" data-act="mix" aria-pressed="false">叠合轮廓</button><button type="button" data-act="word" aria-pressed="false">放回单词</button></div></jp-letter>' },
      { t: 'p', v: '刚才在山坡上，你可能只注意到了横画。把两张图叠起来，再看看右边。横画右端抬高以后，上面那一小块白就被挤了，右肩得跟着往里收。下面倒是一下子敞开了。' },
      { t: 'p', v: '我喜欢它微微仰着头的样子。尤其排在 see 里，两个 e 挨在一块儿，好像在往同一个方向看。平的那个我也舍不得丢。现在打开这套字体的第二组风格替换，整篇文章里的 e 就能一起放平。' },
      { t: 'h2', v: '圆的要多长一点' },
      { t: 'p', v: '有个数字挺好玩的，62。' },
      { t: 'p', v: '在正体 400、光学字号 48 的这一稿里，小写字母主体的高度定在 3051。照理说，画个 o，上头碰到 3051，底下落在 0，正好。可我打开最后那份文件，顶上写着 3113，底下是负的 62。' },
      { t: 'html', v: '<jp-letter class="nj nj-blue" data-scene="overshoot"><div class="nj-row nj-label"><span>02 &nbsp; / &nbsp; 越界</span><span>1 em = 6000</span></div><svg viewBox="0 0 720 414" role="img" aria-label="小写 o 的上下边界各越出参考线 62 个单位"><g class="nj-o" transform="translate(185 358) scale(.1 -.1)"><path d="M1791 3113Q2292 3113 2640.5 2912.5Q2989 2712 3171.5 2361.5Q3354 2011 3354 1565Q3354 1209 3229.0 909.5Q3104 610 2878.0 392.5Q2652 175 2356.0 56.5Q2060 -62 1718 -62Q1240 -62 889.0 130.0Q538 322 347.5 672.5Q157 1023 157 1486Q157 1831 282.0 2127.5Q407 2424 632.0 2644.5Q857 2865 1153.0 2989.0Q1449 3113 1791 3113ZM1678 2820Q1393 2820 1218.0 2718.0Q1043 2616 945.5 2446.5Q848 2277 809.0 2065.0Q770 1853 770 1633Q770 1322 868.0 1062.0Q966 802 1131.0 618.5Q1296 435 1474.5 332.0Q1653 229 1831 229Q2115 229 2289.0 332.0Q2463 435 2563.0 604.5Q2663 774 2702.0 986.0Q2741 1198 2741 1418Q2741 1729 2640.5 1989.0Q2540 2249 2375.0 2432.5Q2210 2616 2032.5 2718.0Q1855 2820 1678 2820Z"/></g><g stroke="currentColor" opacity=".65"><path d="M16 52.9H704M16 358H704"/><path stroke-dasharray="3 4" d="M250 46.7H704M250 364.2H704"/></g><g fill="currentColor" font-family="monospace" font-size="20"><text x="16" y="41">3051</text><text x="16" y="346">0</text><text class="nj-top" x="704" text-anchor="end" y="35">3113</text><text class="nj-bottom" x="704" text-anchor="end" y="391">−62</text></g></svg><div class="nj-row">压回线内<input type="range" aria-label="越界量" min="0" max="62" value="62"><output>+62</output></div></jp-letter>' },
      { t: 'p', v: '上下各多出来 62。换成屏幕上 48 像素的字，差不多各半个像素。' },
      { t: 'p', v: '圆弧在最高处只碰到线上的一点，平头的笔画却能稳稳地沿着线站一截。这点差别缩小了看，人眼会觉得圆的那个矮一些。做字的人管这点越界叫 overshoot。' },
      { t: 'p', v: '我在意的还有里面那块白。喜欢宽圆的字腔，又想让小写字母显得大一点。于是上下伸出去的部分相对短了。单看一个 o 很难说这种比例好不好，排成一行以后，读起来就有点像我想象中的绘本了。' },
      { t: 'html', v: '<jp-letter class="nj nj-poem" data-scene="line"><div class="nj-type">Once upon a time,<br><i>on a little hill…</i></div><div class="nj-row nj-label"><span>Roman &amp; Italic</span><span>400 &nbsp; / &nbsp; 48</span></div></jp-letter>' },
      { t: 'h2', v: '七个 f 和一个 i' },
      { t: 'p', v: '如果你翻到字体包里的测试脚本，会发现它让电脑排了这么一行字。' },
      { t: 'html', v: '<jp-letter class="nj nj-wide nj-ink" data-scene="chain"><div class="nj-row nj-label"><span>03 &nbsp; / &nbsp; 接缝</span><span>mid.py &nbsp; / &nbsp; liga</span></div><div class="nj-type nj-roof">fffffffi</div><div class="nj-row"><button type="button" data-act="coffee">coffee</button><button type="button" data-act="3">3 f</button><button type="button" data-act="7">7 f</button><button type="button" data-act="join" aria-pressed="true">连字</button></div><div class="nj-row">字重<input type="range" aria-label="连续 f 的字重" min="300" max="800" value="400"><output>400</output></div></jp-letter>' },
      { t: 'p', v: '平常哪有这样的单词。三个 f 还勉强能糊弄过去，到了七个，看起来就像一排停车棚。' },
      { t: 'p', v: '问题出在棚顶。打 coffee 的时候，我想让第一个 f 伸过去，自然地搭在第二个上面。两个接好了，再来一个呢？最后碰到 i，那个点往哪儿放？' },
      { t: 'p', v: '最容易漏掉的是中间那几个。一个 f 要接住前面伸过来的笔画，自己还得往后递。细的时候能搭上，换个字重，接缝处可能露出一丝白，也可能多出一块墨。' },
      { t: 'p', v: '所以有了这排停车棚。mid.py 里专门看三个和七个 f 后面跟 i 的轮廓。另一个脚本 verify.py 更不客气，从一个排到二十四个，末尾还轮流接上 h、j、k、b、i、l，或者什么也不接。' },
      { t: 'p', v: '写这篇文章时我又看了一遍。很难想象，最初吸引我做这件事的那行优雅的标题，最后会把我带到这里。' },
      { t: 'h2', v: '请把右边那个字往左挪' },
      { t: 'p', v: '下面换你来。右边的字可以拖。把它推到你觉得舒服的位置，再翻开我的答案。' },
      { t: 'html', v: '<jp-letter class="nj nj-peach" data-scene="kern"><div class="nj-row nj-label"><span>04 &nbsp; / &nbsp; 字偶距</span><span><span class="nj-round">01 / 03</span></span></div><div class="nj-target nj-type"><span>c</span><span>T</span><span aria-hidden="true"></span></div><input type="range" aria-label="右边字母的调整量" min="-1300" max="700" value="280"><div class="nj-row"><output aria-live="polite">左右拖动第二个字母</output><button type="button" data-act="check">揭晓</button></div></jp-letter>' },
      { t: 'p', v: 'cT 是在更新记录里留下名字的一对。同一行还有 fS、gn、Gd。平时读英文，我几乎不会单独盯着这几个组合看。' },
      { t: 'p', v: '一个字母左右各自留了多少空，做完它的时候大致就定了。但 T 的顶横下面空着好大一块，左边恰好来了个小写 c，完全可以往里借一点地方。这个只在两位碰面时才生效的调整，叫字偶距。' },
      { t: 'p', v: '如果你的答案跟我的差了一点，先别改。把视线从中间那道缝移开，看看这一对字合在一起的重心。隔一会儿再看，说不定你会觉得刚才摆的也挺好。我自己就常拿不准。' },
      { t: 'h2', v: '我偏心 400' },
      { t: 'p', v: '做成可变字体以后，我给自己留了一条规矩。无论滑杆拖出去多远，回到 400，光学字号选 48，都得能认出最初确认的那一稿。' },
      { t: 'p', v: '这话听起来有点多余。后来我才知道，想让一个地方保持不动，也得专门写一段程序去看着它。' },
      { t: 'html', v: '<jp-letter class="nj nj-archive" data-scene="archive"><div class="nj-type">400<span> / </span><i>48</i></div><div class="nj-row nj-label"><span>0.399 &nbsp; · &nbsp; Regular</span><span>0.401 &nbsp; · &nbsp; Display Regular</span></div></jp-letter>' },
      { t: 'p', v: '从 0.399 的静态 Regular 往后做，字重一路加到 800。最先让我犯难的，是那些原本就没剩多少白的地方。把 o 的外面撑大一点，里面还能留个洞。e 上半截的白本来就小，再来一笔怎么办？还有 i 上的圆点，跟着竖画等比例变大，很快就显得头重脚轻。' },
      { t: 'p', v: '我把更新记录和今天的字形放在了一起。可以横着翻，看看当时都在忙些什么。' },
      { t: 'html', v: '<jp-letter class="nj nj-wide nj-blue" data-scene="atlas"><div class="nj-row nj-label"><span>05 &nbsp; / &nbsp; 修字簿</span><span><span class="nj-index"></span></span></div><div class="nj-sheet"><svg viewBox="0 0 520 488" aria-hidden="true"></svg><div class="nj-notes"><div class="nj-name"></div><div class="nj-desc" aria-live="polite"></div><button type="button" data-act="dots" aria-pressed="false">查看控制点</button></div></div><div class="nj-row"><button type="button" data-act="prev">← 上一张</button><span>左右滑动 · 0.401 定稿</span><button type="button" data-act="next">下一张 →</button></div></jp-letter>' },
      { t: 'p', v: '到了 Display C，又重画了一个 &。我很喜欢验证脚本给它安排的工作。每隔 5 个字重，从 400 走到 800，跟三对括号一起受检。括号各有一圈轮廓，& 得有三圈。里头两个小洞，一个都不能丢。' },
      { t: 'p', v: '还有一张对照表，排的只有 Paper & Ink 和 nijiehon。左右各一列，分别用 B 稿和 C 稿，从细到粗排六行。今天手里留下的是 C 稿，下面把那六行重新排了一遍。' },
      { t: 'html', v: '<jp-letter class="nj " data-scene="proof"><div class="nj-row nj-label"><span>06 &nbsp; / &nbsp; 校样</span><span>verifyC.py &nbsp; · &nbsp; 48</span></div><div class="nj-sample"><small>300</small><span class="nj-type" style="font-weight:300">Paper &amp; Ink &nbsp; nijiehon</span></div><div class="nj-sample"><small>400</small><span class="nj-type" style="font-weight:400">Paper &amp; Ink &nbsp; nijiehon</span></div><div class="nj-sample"><small>500</small><span class="nj-type" style="font-weight:500">Paper &amp; Ink &nbsp; nijiehon</span></div><div class="nj-sample"><small>600</small><span class="nj-type" style="font-weight:600">Paper &amp; Ink &nbsp; nijiehon</span></div><div class="nj-sample"><small>700</small><span class="nj-type" style="font-weight:700">Paper &amp; Ink &nbsp; nijiehon</span></div><div class="nj-sample"><small>800</small><span class="nj-type" style="font-weight:800">Paper &amp; Ink &nbsp; nijiehon</span></div><div class="nj-row"><button type="button" data-act="ital" aria-pressed="false">正体 / 斜体</button><button type="button" data-act="amp" aria-pressed="false">只看 &amp;</button></div></jp-letter>' },
      { t: 'h2', v: '有些事我很乐意交给 AI' },
      { t: 'p', v: '比如刚才的括号。让我自己盯着八十一个粗细不一样的左括号看，我大概看到中间就要开始怀疑眼睛了。' },
      { t: 'p', v: '这次和 AI 一起做字，最让我费脑筋的是把一句含糊的话说清楚。拿「保留 400」来说，保留的是哪一部分？每个字占的宽度？曲线围出的面积？还是两个字排到一起以后，第二个字从哪里开始？' },
      { t: 'p', v: '后来这些问题在代码里有了各自的位置。校验 0.399 的脚本会看字宽、面积和边界，还会把大小写字母和数字两两排一遍。等到比较 B、C 两稿，脚本干脆去看同一字重下每一条绘图指令的坐标，连光学字号也分了五档。' },
      { t: 'p', v: '可它们都没法替我决定一件很小的事。j 上面那颗星星，该不该自己跳出来？' },
      { t: 'html', v: '<jp-letter class="nj nj-wide" data-scene="star"><button type="button" aria-label="切换星形 j" aria-pressed="false"><span class="nj-type">nijiehon</span><span class="nj-tip">点亮 j &nbsp; ✳</span></button></jp-letter>' },
      { t: 'p', v: '早期的规则里，j 遇到某些上下文会自动换样子。到 0.399，我把这件事关了。星星还在，藏在第一组风格替换里。' },
      { t: 'p', v: '我很喜欢它。但假如我借给你一支笔，你写到自己名字的时候，笔忽然替你画了一颗星星。头一回大概挺有意思。第二回呢？' },
      { t: 'h2', v: '把你的名字排进去' },
      { t: 'p', v: 'nijiehon 的意思是「彩虹绘本」。取了这么个名字，却做了一套只有拉丁字母、数字和符号，没有汉字的字体。这件事还是得在下载之前说清楚。' },
      { t: 'p', v: '我给它想过几个去处。一本绘本的封面，一张写给朋友的卡片，或者一篇很长的文章。真要拿去用，我建议先把你想写的那几个字打进去。想看斜体，可以挑一个带 a 的词。那个 a 我们单独画过，翻过去，楼上那一层就没了。' },
      { t: 'html', v: '<jp-letter class="nj nj-wide" data-scene="studio"><div class="nj-row nj-label"><span>07 &nbsp; / &nbsp; 试排</span><span>nijiehon Serif</span></div><input class="nj-input" aria-label="试排拉丁文字" maxlength="52" placeholder="输入拉丁字母或数字" value="Jasper"><div class="nj-type nj-display">Jasper</div><div class="nj-tools"><button type="button" data-act="italic" aria-pressed="false">斜体</button><button type="button" data-act="ss01" aria-pressed="false">星形 j</button><button type="button" data-act="ss02" aria-pressed="false">平横 e</button><button type="button" data-act="digits" aria-pressed="false">数字校样</button><button type="button" data-act="reset">重置</button></div><div class="nj-row">字重<input type="range" aria-label="试排字重" min="300" max="800" value="400"><output>400</output></div><div class="nj-row">光学字号<input type="range" aria-label="试排光学字号" min="16" max="48" value="48"><output>48</output></div><div class="nj-help" role="status"></div></jp-letter>' },
      { t: 'p', v: '还有一根容易忽略的滑杆，叫光学字号。试试把它从 48 推回 16。这里我特地让屏幕上的字保持一样大，好看清给小字号准备的那一稿，笔画跟笔画之间给彼此让了多少地方。' },
      { t: 'p', v: '写到最后，我还是想把那个 e 放回开头的山坡。天已经黑了。你也可以把刚才输入的名字留在夜空里，我用你选的正体或斜体，以 400 字重给你排一张明信片。' },
      { t: 'html', v: '<jp-letter class="nj nj-wide" data-scene="night"><canvas width="1859" height="846" role="img" aria-label="夜色里，山坡上的人正借灯读书"></canvas><div class="nj-row"><button type="button" data-act="letter">换成试排文字</button><button type="button" data-act="save">保存明信片 ↓</button></div></jp-letter>' },
      { t: 'p', v: '现在再看一眼山坡上那个 e。你还觉得它歪吗？' },
      { t: 'html', v: '<jp-letter class="nj nj-end" data-scene="download"><div class="nj-type">nijiehon <i>Serif</i></div><div>0.401 · Display C　 /　Roman &amp; Italic</div><a href="../../assets/nijiehon/nijiehon-Serif-0.401-Display-C.zip" download>下载完整字体包　↓　3.7 MB</a><div>含可变字体、Office 静态版、试排页、A4 校样和源文件。个人及商业使用免费。请保留 <a href="../../assets/nijiehon/OFL.txt">SIL OFL 1.1 许可</a>，字体本身不得单独出售。</div><details><summary>关于这篇手记和校样</summary>文字依据《设计自述》、CHANGELOG 和 Source/Design 目录里的绘制及测试脚本整理，使用 AI 辅助写作、插画和编程。字形取自 0.401，越界滑杆用纵向缩放演示原理。早期试稿未随包保留，文中没有重建旧稿。字偶距取自正体 400 / 48 的 GPOS 表。<br><a href="../from-sans-to-serif/">阅读上一篇《字体审美的改变》</a></details></jp-letter>' },
    ]});

  add({ slug: 'from-sans-to-serif', section: 'research', cat: 'news', date: '2026-11-15', read: 33, weight: 4, pin: true,
    title: L('字体审美的改变', 'From Sans to Serif.',
             'From Sans to Serif.', 'From Sans to Serif.'),
    lede:  P('From Sans to Serif.'),
    menu: true,
    tags: [L('作品','作品','Works','ワークス'), L('设计','設計','Design','デザイン')],
    body: [
      { t: 'html', v: '<section class="sx-fs-hero">\n  <style>\n    .sx-fs-hero {\n      --paper: #FAF9F5;\n      --ink: #141413;\n      --green: #788C5D;\n      --orange: #D97757;\n      position: relative;\n      overflow: hidden;\n      padding: clamp(100px, 16vw, 180px) 24px 110px;\n      background: var(--paper);\n      color: var(--ink);\n      text-align: center;\n      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;\n    }\n    .sx-fs-hero * { box-sizing: border-box; }\n    .sx-fs-hero__eyebrow {\n      font-size: 10px;\n      letter-spacing: .25em;\n      color: var(--green);\n      animation: sxHeroFade .9s both;\n    }\n    .sx-fs-hero__title {\n      margin: 32px 0 20px;\n      font: 400 clamp(64px, 12vw, 132px)/.94 var(--font-serif);\n      letter-spacing: -.075em;\n      animation: sxHeroRise 1.1s cubic-bezier(.2,.7,.2,1) both;\n    }\n    .sx-fs-hero__title em {\n      color: var(--green);\n      font-weight: 400;\n    }\n    .sx-fs-hero__subtitle {\n      color: #77766F;\n      font-size: 14px;\n      letter-spacing: .08em;\n      animation: sxHeroFade 1.4s both;\n    }\n    .sx-fs-hero__line {\n      width: 0;\n      height: 1px;\n      margin: 36px auto;\n      background: var(--orange);\n      animation: sxHeroLine 1.2s .5s forwards;\n    }\n    .sx-fs-hero__meta {\n      color: #A09E96;\n      font-size: 9px;\n      letter-spacing: .2em;\n      animation: sxHeroFade 1.7s both;\n    }\n    .sx-fs-hero__orb {\n      position: absolute;\n      width: 240px;\n      height: 240px;\n      border: 1px solid rgba(120,140,93,.13);\n      border-radius: 50%;\n      top: 50%;\n      left: 50%;\n      transform: translate(-50%,-50%);\n      pointer-events: none;\n      animation: sxHeroRotate 40s linear infinite;\n    }\n    .sx-fs-hero__orb::before {\n      content: "";\n      position: absolute;\n      width: 7px;\n      height: 7px;\n      border-radius: 50%;\n      background: var(--orange);\n      top: 12%;\n      left: 18%;\n    }\n    @keyframes sxHeroFade {\n      from { opacity: 0; }\n      to { opacity: 1; }\n    }\n    @keyframes sxHeroRise {\n      from { opacity: 0; transform: translateY(35px); }\n      to { opacity: 1; transform: translateY(0); }\n    }\n    @keyframes sxHeroLine {\n      to { width: 46px; }\n    }\n    @keyframes sxHeroRotate {\n      to { transform: translate(-50%,-50%) rotate(360deg); }\n    }\n    @media (prefers-reduced-motion: reduce) {\n      .sx-fs-hero * { animation: none !important; }\n      .sx-fs-hero__line { width: 46px; }\n    }\n  </style>\n\n  <div class="sx-fs-hero__orb"></div>\n  <div class="sx-fs-hero__eyebrow">\n    A PERSONAL HISTORY OF TYPE\n  </div>\n  <h1 class="sx-fs-hero__title">\n    From Sans<br><em>to Serif.</em>\n  </h1>\n  <div class="sx-fs-hero__line"></div>\n  <p class="sx-fs-hero__subtitle">\n    从无衬线到衬线：一段关于字体与审美的私人记录\n  </p>\n  <div class="sx-fs-hero__meta">\n    TYPOGRAPHY · DESIGN · PERSONAL JOURNEY\n  </div>\n</section>' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-2.jpg' },
      { t: 'html', v: '<section class="fx01">\n<style>\n.fx01{--x:50%;--y:50%;background:#171329;color:#f5f1ff;padding:clamp(30px,6vw,76px);border-radius:10px;overflow:hidden;font-family:Arial,sans-serif}\n.fx01 *{box-sizing:border-box}.fx01 .ey{font-size:10px;letter-spacing:.24em;color:#c8f36a}\n.fx01 h2{font-size:clamp(54px,10vw,112px);line-height:.83;letter-spacing:-.09em;margin:35px 0;font-weight:900}\n.fx01 h2 span{color:#c8f36a;text-shadow:4px 5px 0 #8b63e8}\n.fx01 .lead{max-width:620px;font:18px/1.8 var(--font-serif);color:#d2cbe8}\n.fx01 .stage{height:190px;position:relative;margin:38px 0;background:linear-gradient(115deg,#2b2050,#272347 55%,#193e48);overflow:hidden;border:1px solid #ffffff20;touch-action:pan-y}\n.fx01 .track{position:absolute;left:0;right:0;height:1px;background:#c8f36a55;top:50%;transform:rotate(-8deg)}\n.fx01 .track.t2{top:28%;transform:rotate(9deg);background:#9e83f7}\n.fx01 .note{position:absolute;width:13px;height:13px;border-radius:50%;background:#c8f36a;box-shadow:0 0 18px #c8f36a;left:var(--left);top:var(--top);transition:transform .18s;cursor:pointer}\n.fx01 .note:nth-of-type(2n){background:#b59aff;box-shadow:0 0 18px #b59aff;width:9px;height:9px}\n.fx01 .note:hover{transform:scale(2.8)}\n.fx01 .stage:after{content:"";position:absolute;inset:0;background:radial-gradient(130px circle at var(--x) var(--y),#c8f36a30,transparent 75%);pointer-events:none}\n.fx01 .caption{position:absolute;bottom:12px;left:15px;color:#b9b0d5;font-size:9px;letter-spacing:.18em}\n.fx01 .copy{max-width:680px;color:#c5bfd8;font-size:14px;line-height:2}\n.fx01 .pulse{animation:fx01pulse .55s ease-out}\n@keyframes fx01pulse{0%{box-shadow:0 0 0 0 #c8f36a99}100%{box-shadow:0 0 0 35px #c8f36a00}}\n@media(prefers-reduced-motion:reduce){.fx01 *{animation:none!important;transition:none!important}}\n</style>\n<div class="ey">01 / THE FIRST ENCOUNTER</div>\n<h2>It began<br>with <span>Phigros.</span></h2>\n<p class="lead">我最初真正开始留意字体设计，似乎就是从 Phigros 开始的。</p>\n<div class="stage" aria-label="Interactive rhythm field">\n<div class="track"></div><div class="track t2"></div>\n<i class="note" style="--left:12%;--top:28%"></i><i class="note" style="--left:25%;--top:65%"></i><i class="note" style="--left:39%;--top:40%"></i><i class="note" style="--left:52%;--top:72%"></i><i class="note" style="--left:68%;--top:25%"></i><i class="note" style="--left:82%;--top:55%"></i><i class="note" style="--left:93%;--top:34%"></i>\n<div class="caption">MOVE YOUR POINTER · TOUCH THE NOTES</div>\n</div>\n<p class="copy">那时我注意到的不只是游戏本身，还有它的视觉标识、字母结构，以及那些看似微小却很有辨识度的设计细节。尤其是 Pigeon Games Logo 中倾斜的 e，让我第一次意识到，字母也可以成为品牌记忆的一部分。</p>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx01\'),s=r.querySelector(\'.stage\');s.addEventListener(\'pointermove\',e=>{const b=s.getBoundingClientRect();s.style.setProperty(\'--x\',e.clientX-b.left+\'px\');s.style.setProperty(\'--y\',e.clientY-b.top+\'px\')});s.querySelectorAll(\'.note\').forEach(n=>n.addEventListener(\'click\',()=>{n.classList.remove(\'pulse\');void n.offsetWidth;n.classList.add(\'pulse\')}))})();\n</script>\n</section>' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-3.jpg' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-10.jpg' },
      { t: 'html', v: '<section class="fx02">\n<style>\n.fx02{--bloom:0;background:linear-gradient(145deg,#e6f3ff,#e9e1ff 52%,#fbe6ed);color:#30264d;padding:clamp(30px,6vw,76px);border-radius:14px;overflow:hidden;font-family:Arial,sans-serif}\n.fx02 *{box-sizing:border-box}.fx02 .ey{font-size:10px;letter-spacing:.23em;color:#8270ba}\n.fx02 h2{font:400 clamp(52px,9vw,100px)/.9 var(--font-serif);letter-spacing:-.07em;margin:30px 0 12px}\n.fx02 h2 em{color:#8874d5}.fx02 .cn{font-size:12px;letter-spacing:.35em;color:#9a83c9}\n.fx02 .copy{max-width:660px;margin-top:32px;font:15px/2 var(--font-serif);color:#51486c}\n.fx02 .bloomzone{height:300px;display:grid;place-items:center;position:relative;margin:25px 0}\n.fx02 .flower{position:relative;width:170px;height:170px;transform:scale(calc(.65 + var(--bloom)*.35));transition:transform .5s}\n.fx02 .petal{position:absolute;left:61px;top:8px;width:48px;height:86px;border-radius:80% 20% 65% 35%;transform-origin:24px 77px;transform:rotate(var(--rot)) scaleY(calc(.28 + var(--bloom)*.72));background:linear-gradient(150deg,#ffb5d1,#b49aee);box-shadow:inset -5px -5px 12px #7457ad20;transition:transform .7s cubic-bezier(.2,.8,.2,1),filter .5s}\n.fx02 .petal:nth-child(2){--rot:60deg;background:linear-gradient(150deg,#ffc6d9,#d2a9f3)}\n.fx02 .petal:nth-child(3){--rot:120deg;background:linear-gradient(150deg,#ffbfd4,#a99be9)}\n.fx02 .petal:nth-child(4){--rot:180deg;background:linear-gradient(150deg,#f9b9d2,#c1a5f1)}\n.fx02 .petal:nth-child(5){--rot:240deg;background:linear-gradient(150deg,#ffc6d9,#d2a9f3)}\n.fx02 .petal:nth-child(6){--rot:300deg;background:linear-gradient(150deg,#ffb5d1,#b49aee)}\n.fx02 .center{position:absolute;width:37px;height:37px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3ad,#f1a45f 65%,#d98182);left:66px;top:66px;box-shadow:0 0 35px #f3b3b7}\n.fx02 .hint{position:absolute;bottom:3px;font-size:9px;letter-spacing:.17em;color:#8c7bb2}\n.fx02 .quote{padding:24px 28px;background:#ffffff9c;border:1px solid #fff;border-radius:12px;font:italic clamp(22px,4vw,32px) var(--font-serif);color:#7863c2}\n.fx02 .meter{height:3px;background:#ffffff9c;margin-top:22px;overflow:hidden}.fx02 .meter i{display:block;width:calc(var(--bloom)*100%);height:100%;background:#a58be6}\n@media(prefers-reduced-motion:reduce){.fx02 *{transition:none!important}}\n</style>\n<div class="ey">02 / A STORY IN MUSIC</div>\n<h2>Lanota,<br><em>a little universe.</em></h2>\n<div class="cn">调 律 诗 篇</div>\n<div class="bloomzone"><div class="flower"><i class="petal" style="--rot:0deg"></i><i class="petal"></i><i class="petal"></i><i class="petal"></i><i class="petal"></i><i class="petal"></i><i class="center"></i></div><div class="hint">SCROLL TO LET THE FLOWER BLOOM</div></div>\n<p class="copy">在 Phigros 之后，我又通过音游接触到了 Lanota。它让我开始关注游戏中的绘本美学、曲库、音乐、美术与世界观，也让我注意到字体与整个作品气质之间的联系。</p>\n<div class="quote">“调律诗篇（仿宋）”</div>\n<p class="copy">这个玩家之间的调侃让我印象很深。一个字体选择，竟然可以成为大家对作品视觉风格的共同记忆。也是从这里开始，我逐渐意识到，字体不只是文字的外衣，它本身也参与了作品世界观的构建。</p>\n<div class="meter"><i></i></div>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx02\'),flower=r.querySelector(\'.flower\');let ticking=false;const update=()=>{const b=r.getBoundingClientRect(),vh=innerHeight;const p=Math.max(0,Math.min(1,(vh-b.top)/(b.height+vh*.45)));r.style.setProperty(\'--bloom\',p.toFixed(3));ticking=false};addEventListener(\'scroll\',()=>{if(!ticking){requestAnimationFrame(update);ticking=true}},{passive:true});update();flower.addEventListener(\'pointermove\',e=>{const b=flower.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;flower.style.transform=`scale(calc(.65 + var(--bloom)*.35)) rotate(${x*14}deg) translate(${x*7}px,${y*7}px)`});flower.addEventListener(\'pointerleave\',()=>flower.style.transform=\'\')})();\n</script>\n</section>' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-4.jpg' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-5.jpg' },
      { t: 'html', v: '<section class="fx03">\n<style>\n.fx03{background:#d9f5e9;color:#163f36;padding:clamp(30px,6vw,76px);border-radius:12px;overflow:hidden;font-family:Arial,sans-serif}\n.fx03 *{box-sizing:border-box}.fx03 .ey{font-size:10px;letter-spacing:.23em;color:#388a70}\n.fx03 h2{font:400 clamp(52px,9vw,98px)/.9 var(--font-serif);letter-spacing:-.08em;margin:28px 0}\n.fx03 h2 span{color:#e4a52d;font-style:italic}\n.fx03 .copy{max-width:680px;font:15px/2 var(--font-serif);color:#42675c}\n.fx03 canvas{display:block;width:100%;height:270px;margin:35px 0;background:linear-gradient(135deg,#bcebd9,#e8f7c8);border-radius:8px;cursor:crosshair;touch-action:pan-y}\n.fx03 .legend{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:9px;letter-spacing:.15em;color:#568a76}\n.fx03 .note{margin-top:28px;padding:20px;background:#f7fff9;border-left:4px solid #e4a52d;font-size:13px;line-height:1.8}\n@media(prefers-reduced-motion:reduce){.fx03 canvas{cursor:default}}\n</style>\n<div class="ey">03 / DOTS, LINES & MOTION</div>\n<h2>Meet <span>Rizline.</span></h2>\n<p class="copy">在 Lanota 之后，Pigeon Games 又推出了另一款音乐游戏：Rizline。这一次，我看到的是一种全新的界面语言：独立、简约、轻盈，也带来了一款让我印象深刻的字体——Comfortaa。</p>\n<canvas aria-label="Interactive point and line field"></canvas>\n<div class="legend"><span>MOVE POINTER · DISTURB THE NETWORK</span><span>CLICK · SEND A RIPPLE</span></div>\n<p class="copy">它拥有圆润的线条和几何化的结构，其中的字母 O 尤其接近一个规则的圆形，与 Rizline 那种由点与线交织而成的视觉语言形成了很好的呼应。</p>\n<p class="copy">不过，Comfortaa 也是一款相当挑使用场合的字体。它的个性非常鲜明，放在 Rizline 这样的视觉体系里恰到好处；但离开了这种环境，反而不容易找到同样合适的应用场景。</p>\n<div class="note">一款字体本身是否漂亮，与它是否适合某个品牌，其实是两回事。</div>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx03\'),c=r.querySelector(\'canvas\'),ctx=c.getContext(\'2d\');let w,h,dpr=1,pts=[],mouse={x:-999,y:-999},ripples=[],raf;const reduced=matchMedia(\'(prefers-reduced-motion: reduce)\').matches;function resize(){const b=c.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);w=b.width;h=b.height;c.width=w*dpr;c.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);pts=Array.from({length:44},(_,i)=>({x:Math.random()*w,y:Math.random()*h,ox:Math.random()*w,oy:Math.random()*h,r:2+Math.random()*2,phase:Math.random()*6}))}function draw(t){ctx.clearRect(0,0,w,h);const now=t*.001;pts.forEach((p,i)=>{let dx=p.ox-mouse.x,dy=p.oy-mouse.y,dist=Math.hypot(dx,dy),push=Math.max(0,1-dist/130);let x=p.ox+(reduced?0:Math.sin(now+p.phase)*4)+dx/Math.max(1,dist)*push*-25,y=p.oy+(reduced?0:Math.cos(now+p.phase)*4)+dy/Math.max(1,dist)*push*-25;p.x=x;p.y=y});pts.forEach((p,i)=>{for(let j=i+1;j<pts.length;j++){let q=pts[j],dist=Math.hypot(p.x-q.x,p.y-q.y);if(dist<105){ctx.strokeStyle=`rgba(46,125,99,${(1-dist/105)*.4})`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke()}}ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=i%5===0?\'#e4a52d\':\'#398b70\';ctx.fill()});ripples=ripples.filter(a=>a.r<150);ripples.forEach(a=>{ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,Math.PI*2);ctx.strokeStyle=`rgba(228,165,45,${1-a.r/150})`;ctx.lineWidth=2;ctx.stroke();if(!reduced)a.r+=2.5});if(!reduced)raf=requestAnimationFrame(draw)}resize();if(!reduced)raf=requestAnimationFrame(draw);else draw(0);new ResizeObserver(resize).observe(c);c.addEventListener(\'pointermove\',e=>{const b=c.getBoundingClientRect();mouse={x:e.clientX-b.left,y:e.clientY-b.top}});c.addEventListener(\'pointerleave\',()=>mouse={x:-999,y:-999});c.addEventListener(\'click\',e=>{const b=c.getBoundingClientRect();ripples.push({x:e.clientX-b.left,y:e.clientY-b.top,r:2})})})();\n</script>\n</section>' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-6.jpg' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-7.jpg' },
      { t: 'html', v: '<section class="fx04">\n<style>\n.fx04{--progress:0;--mx:0px;--my:0px;background:#10172f;color:#f3f0ff;padding:clamp(30px,6vw,76px);border-radius:12px;overflow:hidden;font-family:Arial,sans-serif}\n.fx04 *{box-sizing:border-box}.fx04 .ey{font-size:10px;letter-spacing:.23em;color:#9cb5f2}\n.fx04 h2{font:400 clamp(52px,9vw,100px)/.92 var(--font-serif);letter-spacing:-.07em;margin:32px 0}\n.fx04 h2 em{color:#d8c6ff}\n.fx04 .quote{font:italic clamp(22px,4vw,38px) var(--font-serif);color:#f0d6ff;margin:30px 0}\n.fx04 .duality{height:300px;position:relative;margin:30px 0;background:radial-gradient(ellipse at 50% 50%,#2a315e,#11172f 70%);border-radius:8px;overflow:hidden}\n.fx04 .light{position:absolute;width:155px;height:155px;top:50%;border-radius:50%;filter:blur(1px);transform:translateY(-50%);transition:left .25s,transform .25s}\n.fx04 .light.a{left:calc(10% + var(--progress)*18%);background:radial-gradient(circle at 40% 40%,#fff,#b7d5ff 20%,#5c8fff 48%,#5c8fff00 72%);box-shadow:0 0 65px #77aaff77}\n.fx04 .light.b{right:calc(10% + var(--progress)*18%);background:radial-gradient(circle at 40% 40%,#fff,#f0c6ff 20%,#a26bda 48%,#a26bda00 72%);box-shadow:0 0 65px #bd82ff77}\n.fx04 .beam{position:absolute;left:10%;right:10%;top:50%;height:1px;background:linear-gradient(90deg,#78a8ff,#ffffffaa,#dca4ff);opacity:.65}\n.fx04 .duality:after{content:"";position:absolute;inset:0;background:radial-gradient(160px circle at calc(50% + var(--mx)) calc(50% + var(--my)),#ffffff19,transparent 80%);pointer-events:none}\n.fx04 .caption{position:absolute;bottom:14px;left:16px;right:16px;display:flex;justify-content:space-between;font-size:9px;letter-spacing:.18em;color:#b7c5e8}\n.fx04 .copy{max-width:690px;font-size:14px;line-height:2;color:#c6c9e0}\n@media(prefers-reduced-motion:reduce){.fx04 *{transition:none!important}}\n</style>\n<div class="ey">04 / LIGHT & CONFLICT</div>\n<h2>Light &<br><em>Conflict.</em></h2>\n<div class="quote">光与对立也太美了吧。</div>\n<div class="duality"><div class="beam"></div><div class="light a"></div><div class="light b"></div><div class="caption"><span>LIGHT</span><span>CONFLICT</span></div></div>\n<p class="copy">Arcaea 也是一款音乐游戏，但最初吸引我的并不是字体，而是它的画风。尤其是曲目《Testify》的曲绘，其中的文字设计让我重新注意到了衬线体。细腻的笔画变化、优雅的字形结构，以及文字与画面之间的关系，让我开始重新审视过去并不怎么喜欢的字体类型。</p>\n<p class="copy">后来我发现，许多奢侈品和高端时尚品牌都喜欢使用衬线字体，例如 ZARA、Tiffany & Co.、Dior 等。当然，这并不意味着高端品牌都偏爱衬线体。Chanel 就是一个很好的反例，它的品牌标识采用的是无衬线风格。</p>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx04\'),stage=r.querySelector(\'.duality\');let busy=false;const update=()=>{const b=r.getBoundingClientRect(),p=Math.max(0,Math.min(1,(innerHeight-b.top)/(b.height+innerHeight*.5)));r.style.setProperty(\'--progress\',p.toFixed(3));busy=false};addEventListener(\'scroll\',()=>{if(!busy){requestAnimationFrame(update);busy=true}},{passive:true});update();stage.addEventListener(\'pointermove\',e=>{const b=stage.getBoundingClientRect();r.style.setProperty(\'--mx\',(e.clientX-b.left-b.width/2)*.3+\'px\');r.style.setProperty(\'--my\',(e.clientY-b.top-b.height/2)*.3+\'px\')});stage.addEventListener(\'pointerleave\',()=>{r.style.setProperty(\'--mx\',\'0px\');r.style.setProperty(\'--my\',\'0px\')})})();\n</script>\n</section>' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-8.jpg' },
      { t: 'html', v: '<section class="fx05">\n<style>\n.fx05{--rx:0deg;--ry:0deg;--move:0px;background:#111;color:#f5f1e9;padding:clamp(30px,6vw,76px);font-family:Arial,sans-serif;position:relative;overflow:hidden;border-radius:8px}\n.fx05 *{box-sizing:border-box}.fx05 .ey{font-size:10px;letter-spacing:.23em;color:#ff4655}\n.fx05 h2{font-size:clamp(55px,11vw,120px);font-weight:1000;line-height:.8;letter-spacing:-.09em;margin:35px 0;text-transform:uppercase}\n.fx05 h2 span{display:block;color:#ff4655;transform:skewX(-8deg);transform-origin:left}\n.fx05 .arena{height:260px;position:relative;margin:38px 0;background:linear-gradient(180deg,#262323,#111);overflow:hidden;border:1px solid #ffffff1a;perspective:500px}\n.fx05 .grid{position:absolute;inset:0;transform:rotateX(62deg) translateY(var(--move)) scale(1.8);transform-origin:50% 0;background-image:linear-gradient(#ff465550 1px,transparent 1px),linear-gradient(90deg,#ff465550 1px,transparent 1px);background-size:36px 36px;transition:transform .15s}\n.fx05 .cross{position:absolute;left:50%;top:50%;width:100px;height:100px;transform:translate(-50%,-50%) rotate(var(--ry));border:1px solid #ff4655;clip-path:polygon(50% 0,100% 100%,50% 75%,0 100%);background:#ff46551a;filter:drop-shadow(0 0 10px #ff4655)}\n.fx05 .arena:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent,#111);pointer-events:none}\n.fx05 .arena small{position:absolute;z-index:2;bottom:14px;left:15px;color:#ff8a91;font-size:9px;letter-spacing:.2em}\n.fx05 .copy{font-size:14px;line-height:2;color:#c2beb7;max-width:700px}\n.fx05 .words{display:flex;flex-wrap:wrap;gap:8px;margin:25px 0}\n.fx05 .words span{padding:10px 14px;background:#ff4655;color:#111;font-weight:900;font-size:10px;transform:skewX(-8deg);transition:.25s}\n.fx05 .words span:hover{background:#f5f1e9;transform:skewX(0) translateY(-5px)}\n.fx05 .last{font:italic clamp(23px,4vw,38px) var(--font-serif);color:#ff4655;margin-top:30px}\n@media(prefers-reduced-motion:reduce){.fx05 *{transition:none!important}}\n</style>\n<div class="ey">05 / HIGH IMPACT VISUAL SYSTEM</div>\n<h2>Typography<br><span>is cool.</span></h2>\n<div class="arena"><div class="grid"></div><div class="cross"></div><small>FORWARD MOMENTUM / MOVE POINTER</small></div>\n<p class="copy">除了音乐游戏，还有一款游戏让我对无衬线字体产生了新的认识，那就是 VALORANT（无畏契约）。它最吸引我的，是一种非常硬朗的视觉气质。</p>\n<p class="copy">它不像 Phigros 那样偏向几何与未来感，也不像 Google 那样圆润、亲和。VALORANT 的视觉文字有着更强烈的力量感，锋利的切角、紧凑的结构，以及充满攻击性的字形，让它呈现出一种非常独特的气质。</p>\n<div class="words"><span>SHARP</span><span>POWER</span><span>IMPACT</span><span>ATTITUDE</span></div>\n<p class="copy">我甚至觉得，这是我第一次想用「帅」这个字来形容一款字体。无衬线字体也可以锋利、冷峻、强硬，甚至带有某种侵略性。</p>\n<div class="last">Not just clean. It\'s character.</div>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx05\'),a=r.querySelector(\'.arena\');a.addEventListener(\'pointermove\',e=>{const b=a.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;r.style.setProperty(\'--ry\',x*50+\'deg\');r.style.setProperty(\'--rx\',y*-8+\'deg\');r.style.setProperty(\'--move\',y*30+\'px\')});a.addEventListener(\'pointerleave\',()=>{r.style.setProperty(\'--ry\',\'0deg\');r.style.setProperty(\'--rx\',\'0deg\');r.style.setProperty(\'--move\',\'0px\')});let busy=false;const scroll=()=>{const b=r.getBoundingClientRect(),p=Math.max(0,Math.min(1,(innerHeight-b.top)/(b.height+innerHeight)));r.style.setProperty(\'--move\',(-p*35)+\'px\');busy=false};addEventListener(\'scroll\',()=>{if(!busy){requestAnimationFrame(scroll);busy=true}},{passive:true})})();\n</script>\n</section>' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-9.jpg' },
      { t: 'html', v: '<section class="fx06">\n<style>\n.fx06{--spin:0deg;background:#c7ff00;color:#111;padding:clamp(28px,6vw,72px);font-family:Arial,sans-serif;border-radius:4px;overflow:hidden}\n.fx06 *{box-sizing:border-box}.fx06 .ey{font-size:10px;letter-spacing:.2em}\n.fx06 h2{font-size:clamp(44px,8vw,88px);line-height:.88;letter-spacing:-.08em;margin:30px 0;font-weight:900}\n.fx06 .disc-area{display:grid;grid-template-columns:minmax(180px,1fr) minmax(180px,1fr);gap:30px;align-items:center;margin:42px 0}\n.fx06 .record{width:min(100%,260px);aspect-ratio:1;border-radius:50%;margin:auto;position:relative;background:repeating-radial-gradient(circle,#171717 0 2px,#262626 3px 4px,#151515 5px 7px);box-shadow:0 14px 25px #1114;transform:rotate(var(--spin));cursor:grab;touch-action:pan-y;transition:box-shadow .3s}\n.fx06 .record:active{cursor:grabbing;box-shadow:0 20px 35px #1115}\n.fx06 .record:before{content:"";position:absolute;inset:25%;border-radius:50%;background:radial-gradient(circle,#c7ff00 0 3%,#9fc900 4% 8%,#c7ff00 9% 100%);border:2px solid #111}\n.fx06 .record:after{content:"";position:absolute;width:6px;height:6px;border-radius:50%;background:#111;left:calc(50% - 3px);top:calc(50% - 3px)}\n.fx06 .record-label{position:absolute;left:0;right:0;top:calc(50% + 40px);text-align:center;color:#182000;font-size:8px;letter-spacing:.14em;transform:rotate(calc(var(--spin)*-1))}\n.fx06 .side{font-size:12px;line-height:1.8;max-width:300px}\n.fx06 .side b{font-size:clamp(28px,4vw,42px);letter-spacing:-.07em;display:block;line-height:1;margin-bottom:15px}\n.fx06 .cover{background:#b9f000;padding:22px;margin-top:30px;transform:rotate(-1deg);box-shadow:7px 8px 0 #111;transition:.3s}\n.fx06 .cover:hover{transform:rotate(1deg) scale(1.015)}\n.fx06 .brat{font-size:clamp(65px,14vw,150px);font-weight:900;line-height:.8;letter-spacing:-.1em;display:block;filter:blur(.45px);transition:.3s}\n.fx06 .cover:hover .brat{filter:blur(0);letter-spacing:-.055em}\n.fx06 .copy{font-size:14px;line-height:2;max-width:720px;margin-top:34px}\n.fx06 .hint{font-size:9px;letter-spacing:.18em;margin-top:15px}\n@media(max-width:560px){.fx06 .disc-area{grid-template-columns:1fr}.fx06 .side{max-width:none}}\n@media(prefers-reduced-motion:reduce){.fx06 *{transition:none!important}}\n</style>\n<div class="ey">06 / ORDINARY, EXTRAORDINARY</div>\n<h2>THE SOUND OF<br>BEING ORDINARY.</h2>\n<div class="disc-area">\n <div class="record" role="slider" aria-label="Interactive vinyl record" tabindex="0"><span class="record-label">BRAT · SIDE A · 2024</span></div>\n <div class="side"><b>SPIN IT.</b>这张唱片不需要播放音乐。试着在唱片上按住鼠标左右拖动，改变它的旋转方向和速度。松开之后，它会慢慢回到自己的节奏。<div class="hint">DRAG TO ROTATE · RELEASE TO REST</div></div>\n</div>\n<div class="cover" tabindex="0"><span class="brat">brat</span></div>\n<p class="copy">Charli XCX 的专辑 Brat，让我重新认识了一款非常普通的字体：Arial。它是一款非常常见的无衬线字体，在日常生活和办公环境中随处可见。它太普通了，以至于很多时候我们甚至不会特别注意它的存在。</p>\n<p class="copy">但 Brat 的专辑封面却让我看到了另一种可能。它没有使用复杂的字形设计，也没有刻意追求精致的排版。相反，它将一个极其普通的字体放在鲜亮的绿色背景上，通过字形比例、位置和低分辨率带来的模糊感，形成了一种极具辨识度的视觉语言。</p>\n<p class="copy">后来我才知道，设计师 Brent David Freaney 曾明确表示，封面字体的基础是 Arial，并通过横向拉伸等处理赋予它个性。</p>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx06\'),d=r.querySelector(\'.record\');let down=false,last=0,angle=0,speed=0,raf;function animate(){if(!down){speed*=.975;angle+=speed;if(Math.abs(speed)<.01)speed=0;d.style.setProperty(\'--spin\',angle+\'deg\')}raf=requestAnimationFrame(animate)}animate();d.addEventListener(\'pointerdown\',e=>{down=true;last=e.clientX;d.setPointerCapture(e.pointerId)});d.addEventListener(\'pointermove\',e=>{if(!down)return;const delta=e.clientX-last;last=e.clientX;speed=delta*1.2;angle+=speed;d.style.setProperty(\'--spin\',angle+\'deg\')});const stop=()=>down=false;d.addEventListener(\'pointerup\',stop);d.addEventListener(\'pointercancel\',stop);d.addEventListener(\'keydown\',e=>{if(e.key===\'ArrowRight\'||e.key===\'ArrowLeft\'){angle+=e.key===\'ArrowRight\'?30:-30;d.style.setProperty(\'--spin\',angle+\'deg\')}});if(matchMedia(\'(prefers-reduced-motion: reduce)\').matches)cancelAnimationFrame(raf)})();\n</script>\n</section>' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-11.jpg' },
      { t: 'html', v: '<section class="fx07">\n<style>\n.fx07{background:#eef1f7;color:#202633;padding:clamp(30px,6vw,76px);border-radius:14px;overflow:hidden;font-family:Arial,sans-serif}\n.fx07 *{box-sizing:border-box}.fx07 .ey{font-size:10px;letter-spacing:.22em;color:#7b8798}\n.fx07 h2{font-size:clamp(43px,8vw,84px);line-height:.95;letter-spacing:-.08em;margin:30px 0}\n.fx07 .intro{font:18px/1.8 var(--font-serif);color:#5c6470;max-width:680px}\n.fx07 .lab{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:38px}\n.fx07 .panel{min-height:280px;padding:clamp(20px,4vw,34px);border-radius:12px;background:#fff;box-shadow:0 12px 40px #27364b10;transition:transform .4s,box-shadow .4s}\n.fx07 .panel:hover{transform:translateY(-6px);box-shadow:0 20px 50px #27364b20}\n.fx07 .panel.google{background:#e1ebfb}\n.fx07 .label{font-size:9px;letter-spacing:.2em;color:#9299a5}\n.fx07 .sample{font-size:clamp(35px,6vw,65px);letter-spacing:-.075em;margin:36px 0 18px;line-height:1.1;transition:letter-spacing .35s,transform .35s;cursor:pointer;user-select:none}\n.fx07 .panel:hover .sample{letter-spacing:-.035em;transform:translateX(4px)}\n.fx07 .google .sample{color:#2867c9}\n.fx07 .desc{font-size:12px;line-height:1.8;color:#68717e}\n.fx07 .switches{display:flex;gap:7px;flex-wrap:wrap;margin-top:18px}\n.fx07 button{border:1px solid #c8d0dc;background:transparent;border-radius:30px;padding:8px 12px;font-size:10px;color:#465266;cursor:pointer;transition:.2s}\n.fx07 button:hover,.fx07 button[aria-pressed=true]{background:#263c62;color:white;border-color:#263c62}\n.fx07 .google button:hover,.fx07 .google button[aria-pressed=true]{background:#2867c9;border-color:#2867c9}\n.fx07 .sample.tight{letter-spacing:-.12em;transform:scaleX(.94)}\n.fx07 .sample.open{letter-spacing:.02em;transform:scaleX(1.02)}\n.fx07 .sample.round{border-radius:18px;background:#e9eff8;padding:8px 12px}\n.fx07 .google .sample.round{background:#cfdef7}\n.fx07 .copy{font-size:13px;line-height:1.9;color:#68717e;margin-top:30px;max-width:720px}\n@media(max-width:600px){.fx07 .lab{grid-template-columns:1fr}}\n@media(prefers-reduced-motion:reduce){.fx07 *{transition:none!important}}\n</style>\n<div class="ey">07 / TYPE AS AN INTERFACE</div>\n<h2>Default is a design choice.</h2>\n<p class="intro">如果说 Arial 让我认识到普通字体的设计潜力，那么 Apple 和 Google 则让我开始理解系统字体与品牌设计之间的关系。</p>\n<div class="lab">\n <div class="panel apple">\n  <div class="label">APPLE / SYSTEM TYPOGRAPHY</div>\n  <div class="sample">Hello, clarity.</div>\n  <p class="desc">SF Pro、苹方（PingFang）等字体通过清晰、克制、协调的字形，为整个系统提供稳定的视觉基础。</p>\n  <div class="switches"><button type="button" data-mode="normal" aria-pressed="true">DEFAULT</button><button type="button" data-mode="tight" aria-pressed="false">COMPACT</button><button type="button" data-mode="open" aria-pressed="false">SPACED</button></div>\n </div>\n <div class="panel google">\n  <div class="label">GOOGLE / BRAND & TYPE ECOSYSTEM</div>\n  <div class="sample">Google Sans</div>\n  <p class="desc">它圆润、规整，却又不会显得过分幼稚。几何感与亲和力之间的平衡，是我非常喜欢的地方。</p>\n  <div class="switches"><button type="button" data-mode="normal" aria-pressed="true">DEFAULT</button><button type="button" data-mode="tight" aria-pressed="false">COMPACT</button><button type="button" data-mode="round" aria-pressed="false">SOFT</button></div>\n </div>\n</div>\n<p class="copy">SF Pro、苹方（PingFang）、Google Sans、Roboto、Noto Sans 等字体构成了我所理解的「默认字体」世界。Google Logo、Product Sans 与后来的 Google Sans 并不是完全相同的概念。Google Logo 的字母 e 倾斜是品牌标识的独特细节。</p>\n<p class="copy">所谓默认，并不是平庸。恰恰相反，它们往往是经过大量设计、测试与长期迭代之后，才成为人们日常使用的基础选择。</p>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx07\');r.querySelectorAll(\'.panel\').forEach(panel=>{const sample=panel.querySelector(\'.sample\');panel.querySelectorAll(\'button\').forEach(btn=>btn.addEventListener(\'click\',()=>{sample.classList.remove(\'tight\',\'open\',\'round\');const mode=btn.dataset.mode;if(mode!==\'normal\')sample.classList.add(mode);panel.querySelectorAll(\'button\').forEach(b=>b.setAttribute(\'aria-pressed\',String(b===btn))) }))})})();\n</script>\n</section>' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-12.jpg' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-13.jpg' },
      { t: 'html', v: '<section class="fx08">\n<style>\n.fx08{background:#f3e6d3;color:#3d3028;padding:clamp(30px,6vw,76px);border-radius:12px;overflow:hidden;font-family:Arial,sans-serif}\n.fx08 *{box-sizing:border-box}.fx08 .ey{font-size:10px;letter-spacing:.22em;color:#a46b48}\n.fx08 h2{font:400 clamp(50px,9vw,96px)/.94 var(--font-serif);letter-spacing:-.07em;margin:28px 0}\n.fx08 h2 em{color:#66834d}\n.fx08 .intro{font:18px/1.8 var(--font-serif);max-width:680px}\n.fx08 .composition{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:38px 0}\n.fx08 .free,.fx08 .order{min-height:260px;position:relative;padding:22px;overflow:hidden}\n.fx08 .free{background:#d4dfb7}.fx08 .order{background:#fff8ed;display:flex;flex-direction:column;justify-content:center}\n.fx08 svg{width:100%;height:170px;overflow:visible}\n.fx08 path{fill:none;stroke:#64844c;stroke-width:3;stroke-linecap:round;stroke-dasharray:500;stroke-dashoffset:500;transition:stroke-dashoffset 2s cubic-bezier(.2,.7,.2,1)}\n.fx08 .drawn path{stroke-dashoffset:0}\n.fx08 .order strong{font-size:clamp(35px,6vw,65px);letter-spacing:-.08em;color:#b87850;line-height:1.1}\n.fx08 .free small,.fx08 .order small{font-size:9px;letter-spacing:.2em;color:#7d7062}\n.fx08 .copy{font-size:14px;line-height:2;color:#65564a;max-width:700px}\n.fx08 .formula{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:32px;padding:20px;background:#fff9ef;border-radius:40px;font:italic 18px var(--font-serif)}\n.fx08 .formula b{color:#91a66b;font:24px Arial}\n@media(max-width:540px){.fx08 .composition{grid-template-columns:1fr}}\n@media(prefers-reduced-motion:reduce){.fx08 *{transition:none!important} .fx08 path{stroke-dashoffset:0}}\n</style>\n<div class="ey">08 / A STUDY IN CONTRAST</div>\n<h2>Order within <em>chaos.</em></h2>\n<p class="intro">Heytea（喜茶）也是我目前非常关注的一个品牌设计案例。</p>\n<div class="composition">\n <div class="free"><svg viewBox="0 0 240 170" aria-hidden="true"><path d="M20 130 C45 20 75 20 95 95 S150 160 170 65 S210 5 225 48"/><path d="M15 55 C55 90 45 145 90 135 S135 35 165 55 S205 120 228 105"/><path d="M50 15 C20 65 80 75 75 120 S115 150 130 110"/></svg><small>FREE / HAND-DRAWN</small></div>\n <div class="order"><strong>Aa<br>Bb Cc</strong><small>ORDER / TYPOGRAPHY</small></div>\n</div>\n<p class="copy">它的品牌视觉更新相当频繁，以至于有时候品牌规范已经发生变化，部分线下门店的装修却还没有完全跟上。这种视觉迭代与实体空间之间的时间差，偶尔也让人觉得有些忍俊不禁。</p>\n<p class="copy">不过，喜茶的字体设计还是很值得品鉴的。我尤其喜欢它的无衬线字体所呈现出的干净感。喜茶的品牌视觉中，经常会出现具有手绘感、自由感的图形元素。这些元素本身可以是随性甚至有些无序的，而与之搭配的无衬线字体却相对规整、清晰。</p>\n<div class="formula"><span>自由的图形</span><b>＋</b><span>理性的字体</span><b>＝</b><span>完整的气质</span></div>\n<p class="copy" style="margin-top:24px">我认为这是一种非常聪明的设计：并不是让所有视觉元素都保持同一种性格，而是让不同的元素相互补充，最终形成完整的品牌气质。</p>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx08\'),svg=r.querySelector(\'.free\');if(!(\'IntersectionObserver\'in window)){svg.classList.add(\'drawn\');return}const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){svg.classList.add(\'drawn\');io.disconnect()}}),{threshold:.35});io.observe(svg);svg.addEventListener(\'pointermove\',e=>{const b=svg.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;svg.style.transform=`rotate(${x*3}deg) translate(${x*5}px,${y*5}px)`});svg.addEventListener(\'pointerleave\',()=>svg.style.transform=\'\')})();\n</script>\n</section>\n' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-14.jpg' },
      { t: 'html', v: '<section class="fx09">\n<style>\n.fx09{--glow:0;background:linear-gradient(135deg,#101c3d,#243e77 55%,#3c3678);color:#f1f5ff;padding:clamp(30px,6vw,76px);font-family:Arial,sans-serif;border-radius:12px;overflow:hidden}\n.fx09 *{box-sizing:border-box}.fx09 .ey{font-size:10px;letter-spacing:.22em;color:#9ed9ff}\n.fx09 h2{font:400 clamp(50px,9vw,96px)/.95 var(--font-serif);letter-spacing:-.07em;margin:30px 0}\n.fx09 h2 em{color:#9ed9ff}\n.fx09 .copy{font-size:14px;line-height:2;color:#c8d7f2;max-width:700px}\n.fx09 canvas{display:block;width:100%;height:310px;margin:35px 0;background:radial-gradient(ellipse at center,#314f91,#17254b 72%);border-radius:9px;cursor:crosshair;touch-action:pan-y}\n.fx09 .caption{font-size:9px;letter-spacing:.18em;color:#a9c8ef;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}\n.fx09 .blossom{display:flex;align-items:center;gap:20px;background:#ffffff12;border:1px solid #ffffff26;padding:22px;border-radius:8px;margin:30px 0}\n.fx09 .flower{font-size:54px;color:#a9dfff;transition:transform .7s,color .7s}\n.fx09 .blossom:hover .flower{transform:rotate(90deg) scale(1.2);color:#f2baff}\n.fx09 .blossom p{font-size:12px;line-height:1.8;color:#c8d7f2;margin:0}\n@media(prefers-reduced-motion:reduce){.fx09 *{transition:none!important}}\n</style>\n<div class="ey">09 / GEOMETRY & IMAGINATION</div>\n<h2>Circle of the <em>universe.</em></h2>\n<p class="copy">与 Google 相似，OpenAI 也拥有一套非常鲜明的品牌视觉体系。在其新版品牌规范中，OpenAI Sans 成为了重要的品牌字体。</p>\n<canvas aria-label="Interactive orbital particle field"></canvas>\n<div class="caption"><span>MOVE POINTER · GRAVITY CHANGES THE ORBITS</span><span>CLICK · RELEASE A WAVE</span></div>\n<p class="copy" style="margin-top:30px">它拥有规整的几何结构，同时又通过圆润的曲线和经过调整的字形细节，保持了足够的亲和力。我尤其喜欢其中的 O。在我的理解里，圆形是世界上最基础、也最富有想象力的几何形态之一。星球、细胞、微观结构，乃至我们对宇宙的许多想象，都能与圆形产生联系。</p>\n<div class="blossom"><div class="flower">✿</div><p>OpenAI 的品牌视觉中还有一个重要元素：Blossom。它与字体共同构成品牌的视觉语言。这里的花形是装饰性演绎，并非官方标识复刻。</p></div>\n<p class="copy">不过，在我个人的审美排序里，除了 O 所代表的圆形意象，OpenAI Sans 的其他部分目前还没有完全超越 Google Sans。当然，这只是我的个人偏好。</p>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx09\'),c=r.querySelector(\'canvas\'),ctx=c.getContext(\'2d\');let w,h,dpr,particles=[],mouse={x:-1000,y:-1000},waves=[],raf=0;const reduced=matchMedia(\'(prefers-reduced-motion: reduce)\').matches;function resize(){const b=c.getBoundingClientRect();w=b.width;h=b.height;dpr=Math.min(devicePixelRatio||1,2);c.width=w*dpr;c.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);particles=Array.from({length:75},(_,i)=>({a:Math.random()*Math.PI*2,rad:25+Math.random()*Math.min(w,h)*.42,speed:(Math.random()*.003+.0007)*(Math.random()>.5?1:-1),size:1+Math.random()*2,phase:Math.random()*6}))}function draw(){ctx.clearRect(0,0,w,h);const cx=w/2,cy=h/2,now=performance.now();ctx.beginPath();ctx.arc(cx,cy,25,0,Math.PI*2);ctx.fillStyle=\'#d9f4ff\';ctx.shadowBlur=35;ctx.shadowColor=\'#8fd5ff\';ctx.fill();ctx.shadowBlur=0;ctx.fillStyle=\'#5d91c9\';ctx.font=\'9px Arial\';ctx.textAlign=\'center\';ctx.fillText(\'O\',cx,cy+48);particles.forEach(p=>{if(!reduced)p.a+=p.speed;const ox=cx+Math.cos(p.a)*p.rad,oy=cy+Math.sin(p.a)*p.rad*.58;const dx=mouse.x-ox,dy=mouse.y-oy,dist=Math.hypot(dx,dy),force=Math.max(0,1-dist/145);const x=ox-dx*force*.65,y=oy-dy*force*.65;ctx.beginPath();ctx.arc(cx,cy,p.rad,0,Math.PI*2);ctx.strokeStyle=\'rgba(160,207,255,.09)\';ctx.lineWidth=.6;ctx.stroke();ctx.beginPath();ctx.arc(x,y,p.size+force*2,0,Math.PI*2);ctx.fillStyle=force>.1?\'#fff0b8\':\'#9ed9ff\';ctx.shadowBlur=force*14+4;ctx.shadowColor=\'#9ed9ff\';ctx.fill();ctx.shadowBlur=0});waves=waves.filter(a=>a.r<Math.max(w,h));waves.forEach(a=>{ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,Math.PI*2);ctx.strokeStyle=`rgba(180,220,255,${1-a.r/Math.max(w,h)})`;ctx.lineWidth=2;ctx.stroke();if(!reduced)a.r+=3});if(!reduced)raf=requestAnimationFrame(draw)}resize();draw();new ResizeObserver(resize).observe(c);c.addEventListener(\'pointermove\',e=>{const b=c.getBoundingClientRect();mouse={x:e.clientX-b.left,y:e.clientY-b.top}});c.addEventListener(\'pointerleave\',()=>mouse={x:-1000,y:-1000});c.addEventListener(\'click\',e=>{const b=c.getBoundingClientRect();waves.push({x:e.clientX-b.left,y:e.clientY-b.top,r:3})});if(reduced)cancelAnimationFrame(raf)})();\n</script>\n</section>\n' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-15.png' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-16.png' },
      { t: 'html', v: '<section class="fx10">\n<style>\n.fx10{--reveal:0;background:#f5e5d9;color:#3b2925;padding:clamp(32px,7vw,85px);font-family:Arial,sans-serif;border-radius:12px;overflow:hidden;position:relative}\n.fx10 *{box-sizing:border-box}.fx10 .ey{font-size:10px;letter-spacing:.23em;color:#b85d46}\n.fx10 h2{font:400 clamp(50px,9vw,100px)/.9 var(--font-serif);letter-spacing:-.075em;margin:35px 0}\n.fx10 h2 span{display:block;color:#bd624c;font-style:italic;margin-left:12%}\n.fx10 .intro{font:clamp(19px,3vw,27px)/1.65 var(--font-serif);max-width:720px;color:#65443b}\n.fx10 .garden{height:190px;position:relative;margin:35px 0 25px;overflow:hidden;background:linear-gradient(180deg,#f9eee6,#e8d3c4);border-radius:5px}\n.fx10 .stem{position:absolute;bottom:0;left:50%;height:calc(30px + var(--reveal)*130px);width:2px;background:#789064;transform:translateX(-50%);transition:height .2s}\n.fx10 .leaf{position:absolute;width:55px;height:27px;background:linear-gradient(135deg,#9aaa79,#667e57);border-radius:100% 0 100% 0;opacity:var(--reveal);transform:scale(var(--reveal)) rotate(var(--angle));transition:opacity .5s,transform .5s;transform-origin:0 100%}\n.fx10 .leaf.l1{left:calc(50% - 4px);bottom:55px;--angle:-32deg}.fx10 .leaf.l2{left:calc(50% - 48px);bottom:92px;--angle:205deg}.fx10 .leaf.l3{left:calc(50% - 4px);bottom:120px;--angle:-35deg}\n.fx10 .flower{position:absolute;left:calc(50% - 15px);top:calc(35px - var(--reveal)*12px);width:30px;height:30px;border-radius:50%;background:radial-gradient(circle,#f7d28a 0 20%,#d98176 23% 100%);transform:scale(var(--reveal));transition:transform .5s}\n.fx10 .specimens{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:35px 0}\n.fx10 .spec{padding:24px;background:#fff8f2;min-height:185px;transition:transform .4s,background .4s}\n.fx10 .spec:nth-child(2){background:#e8c7b5}\n.fx10 .spec:hover{transform:translateY(-6px) rotate(-1deg);background:#f9d9c9}\n.fx10 .spec small{font-size:9px;letter-spacing:.2em;color:#987365}\n.fx10 .spec strong{display:block;font:italic clamp(28px,5vw,48px) var(--font-serif);color:#a64f3e;margin:20px 0}\n.fx10 .spec p{font-size:12px;line-height:1.8;color:#76584d}\n.fx10 .copy{font-size:14px;line-height:2;color:#684d42;max-width:720px}\n.fx10 .quote{margin-top:35px;font:italic clamp(24px,4vw,39px)/1.4 var(--font-serif);color:#b45e49;border-top:1px solid #d7b8a6;padding-top:25px}\n@media(max-width:540px){.fx10 .specimens{grid-template-columns:1fr}}\n@media(prefers-reduced-motion:reduce){.fx10 *{transition:none!important}}\n</style>\n<div class="ey">10 / A DIFFERENT KIND OF TECHNOLOGY</div>\n<h2>From Sans<span>to Serif.</span></h2>\n<p class="intro">真正改变我字体审美的，是 Anthropic，以及它旗下的 Claude。</p>\n<div class="garden"><div class="stem"></div><i class="leaf l1"></i><i class="leaf l2"></i><i class="leaf l3"></i><i class="flower"></i></div>\n<div class="specimens">\n <div class="spec"><small>MODERN TECHNOLOGY</small><strong>Precision.</strong><p>几何、简洁、克制。科技产品中常见的现代视觉表达。</p></div>\n <div class="spec"><small>HUMANISTIC EXPRESSION</small><strong>Warmth.</strong><p>细腻、温暖、富有人文气息。另一种科技品牌的表达方式。</p></div>\n</div>\n<p class="copy">在一个普遍强调科技感、几何感和无衬线字体的 AI 行业里，Anthropic 选择了另一条路线：Anthropic Serif。它没有一味追随科技产品常见的视觉表达，而是通过衬线字体传递出一种更加温暖、细腻、富有人文气息的感觉。</p>\n<p class="quote">科技产品，也可以拥有文学性、温度和人文气质。</p>\n<p class="copy">当然，这并不意味着一个代表科技，另一个代表人文。它们都是科技公司，只是在品牌视觉上选择了不同的表达方式。我也逐渐注意到，近些年品牌字体的审美并不是一条从衬线体走向无衬线体、再也不回头的直线。</p>\n<p class="copy">还有一个让我觉得很有趣的细节：Claude 的 Logo 与 Google 的 Logo 一样，字母 e 都带有倾斜的处理。两个风格截然不同的品牌，却在这个小小的字母上产生了某种微妙的联系。</p>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx10\');let busy=false;const update=()=>{const b=r.getBoundingClientRect(),p=Math.max(0,Math.min(1,(innerHeight-b.top)/(b.height+innerHeight*.55)));r.style.setProperty(\'--reveal\',p.toFixed(3));busy=false};addEventListener(\'scroll\',()=>{if(!busy){requestAnimationFrame(update);busy=true}},{passive:true});update();r.querySelectorAll(\'.spec strong\').forEach(el=>{el.addEventListener(\'pointermove\',e=>{const b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5;el.style.transform=`translateX(${x*9}px) skewX(${x*3}deg)`});el.addEventListener(\'pointerleave\',()=>el.style.transform=\'\')})})();\n</script>\n</section>' },
      { t: 'img', src: 'assets/images/research/from-sans-to-serif-17.jpg' },
      { t: 'html', v: '<section class="fx11">\n<style>\n.fx11{--gather:0;background:#17182e;color:#f8f4f0;padding:clamp(35px,7vw,90px);font-family:Arial,sans-serif;border-radius:12px;overflow:hidden;position:relative}\n.fx11 *{box-sizing:border-box}.fx11 .ey{font-size:10px;letter-spacing:.23em;color:#e5b4a7}\n.fx11 h2{font:400 clamp(50px,9vw,100px)/.95 var(--font-serif);letter-spacing:-.07em;margin:35px 0}\n.fx11 h2 em{color:#f0a58f}\n.fx11 .copy{font:16px/2 var(--font-serif);color:#d8d2df;max-width:700px}\n.fx11 .constellation{height:260px;position:relative;margin:38px 0;background:radial-gradient(ellipse at center,#2d3158,#17182e 75%);border-radius:8px;overflow:hidden}\n.fx11 .constellation i{position:absolute;width:10px;height:10px;border-radius:50%;background:var(--c);left:var(--x);top:var(--y);box-shadow:0 0 18px var(--c);transition:left .8s cubic-bezier(.2,.8,.2,1),top .8s cubic-bezier(.2,.8,.2,1),transform .3s}\n.fx11 .constellation i:nth-child(2n){width:6px;height:6px}\n.fx11 .center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(calc(.4 + var(--gather)*.6));font:italic clamp(30px,6vw,65px) var(--font-serif);color:#f3c3b3;text-shadow:0 0 25px #f3a8ad66;white-space:nowrap;opacity:calc(.3 + var(--gather)*.7)}\n.fx11 .favorites{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:45px 0}\n.fx11 .favorite{padding:clamp(22px,4vw,38px);min-height:220px;display:flex;flex-direction:column;justify-content:space-between;transition:.5s}\n.fx11 .favorite:first-child{background:#e6a18d;color:#34232b}.fx11 .favorite:last-child{background:#a9c9e8;color:#182a43}\n.fx11 .favorite:hover{transform:translateY(-9px) rotate(-1deg);border-radius:24px}\n.fx11 .favorite small{font-size:9px;letter-spacing:.2em}\n.fx11 .favorite strong{font:italic clamp(28px,5vw,48px) var(--font-serif);letter-spacing:-.04em}\n.fx11 .favorite:last-child strong{font-family:Arial,sans-serif;font-style:normal}\n.fx11 .favorite span{font-size:11px;opacity:.75}\n.fx11 .final{margin-top:45px;font:italic clamp(25px,4vw,42px)/1.5 var(--font-serif);color:#f4c2b3;max-width:680px}\n.fx11 .sign{display:flex;justify-content:space-between;gap:15px;margin-top:60px;padding-top:18px;border-top:1px solid #ffffff35;font-size:9px;letter-spacing:.2em;color:#bcb5c8}\n@media(max-width:540px){.fx11 .favorites{grid-template-columns:1fr}}\n@media(prefers-reduced-motion:reduce){.fx11 *{transition:none!important}}\n</style>\n<div class="ey">11 / A PERSONAL CONCLUSION</div>\n<h2>Now, I love <em>both.</em></h2>\n<p class="copy">写到这里，我终于可以回答最初的问题了。我为什么会这么喜欢 Anthropic 的字体？</p>\n<p class="copy">可能是因为它让我发现，字体并不只是用来传递信息的工具。它也可以承载情绪、审美、文化，甚至成为一个人认识世界的方式。</p>\n<div class="constellation" aria-label="A constellation of colors from the essay">\n<i style="--x:8%;--y:20%;--c:#c8f36a"></i><i style="--x:22%;--y:65%;--c:#b49aee"></i><i style="--x:35%;--y:12%;--c:#e4a52d"></i><i style="--x:48%;--y:80%;--c:#d5c5ff"></i><i style="--x:65%;--y:23%;--c:#ff4655"></i><i style="--x:82%;--y:70%;--c:#6a9bcc"></i><i style="--x:93%;--y:35%;--c:#d97757"></i><i style="--x:15%;--y:85%;--c:#91c9e8"></i><i style="--x:74%;--y:90%;--c:#788c5d"></i>\n<div class="center">My own aesthetics.</div>\n</div>\n<p class="copy">我曾经非常喜欢无衬线字体，喜欢它的简洁、规整、几何感与现代性。现在，我依然喜欢这些东西。只是我不再认为衬线体与无衬线体之间存在某种高低之分，也不再觉得衬线体只属于传统、古典或严肃的场合。</p>\n<div class="favorites">\n <div class="favorite"><small>MY FAVOURITE SERIF</small><strong>Anthropic Serif</strong><span>温暖 · 细腻 · 人文</span></div>\n <div class="favorite"><small>MY FAVOURITE SANS SERIF</small><strong>Google Sans</strong><span>圆润 · 几何 · 亲和</span></div>\n</div>\n<p class="copy">从 Phigros 开始，到 Google，再到 Claude。我似乎绕了一大圈，最终又回到了字体本身。</p>\n<div class="final">而这一次，我终于开始喜欢那些曾经没有认真欣赏过的衬线。</div>\n<div class="sign"><span>JASPER PENG</span><span>END OF ESSAY · 001</span></div>\n<script>\n(()=>{const r=document.currentScript.closest(\'.fx11\'),field=r.querySelector(\'.constellation\'),dots=[...field.querySelectorAll(\'i\')];let mouse={x:-1000,y:-1000};const reduced=matchMedia(\'(prefers-reduced-motion: reduce)\').matches;function update(){const b=r.getBoundingClientRect(),p=Math.max(0,Math.min(1,(innerHeight-b.top)/(b.height+innerHeight*.4)));r.style.setProperty(\'--gather\',p.toFixed(3));dots.forEach((d,i)=>{const x=parseFloat(d.style.getPropertyValue(\'--x\')),y=parseFloat(d.style.getPropertyValue(\'--y\'));const tx=50+(x-50)*(1-p*.78),ty=50+(y-50)*(1-p*.78);d.style.left=tx+\'%\';d.style.top=ty+\'%\';d.style.transform=`translate(-50%,-50%) scale(${1-p*.3})`})}let busy=false;addEventListener(\'scroll\',()=>{if(!busy){requestAnimationFrame(()=>{update();busy=false});busy=true}},{passive:true});update();field.addEventListener(\'pointermove\',e=>{const b=field.getBoundingClientRect();mouse={x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height};dots.forEach((d,i)=>{const x=parseFloat(d.style.left)/100,y=parseFloat(d.style.top)/100,dx=x-mouse.x,dy=y-mouse.y,dist=Math.hypot(dx,dy),push=Math.max(0,1-dist/.25);d.style.transform=`translate(${dx*push*35}px,${dy*push*35}px) scale(1.6)`})});field.addEventListener(\'pointerleave\',()=>{mouse={x:-1000,y:-1000};update()});if(reduced){dots.forEach(d=>d.style.transition=\'none\')} })();\n</script>\n</section>' }
    ]});

  /* ===== Works · Illustrations ===== */
  add({ slug: 'doudou-seasons', section: 'works', cat: 'illustrations', date: '2026-09-01', read: 4, weight: 4,
    title: P('DOUDOU 春夏秋冬'),
    lede:  L('那是一首预谋很久的歌，却迟迟未上线录音室版，不过2023巡演以春夏秋冬命名。',
             '那是一首預謀很久的歌，卻遲遲未上線錄音室版，不過 2023 巡演以春夏秋冬命名。',
             'That is a long-planned song, yet the studio version still hasn\'t been released. However, the 2023 tour is named after the four seasons.',
             'それは長年温めてきた曲だが、スタジオ版はいまだにリリースされていない。ただし、2023 年のツアーは春夏秋冬にちなんで名付けられた。'),
    menu: P('DOUDOU'),
    tags: [L('作品','作品','Works','ワークス'), L('插画','插畫','Illustrations','イラスト')],
    body: [
      { t: 'p', v: '这一组的想法很简单：让四个季节里各“活”一次，看看画面会自己长成什么样。' },
      { t: 'quote', v: '春天，就让这繁华都开遍，\n夏天，我想你想了千万遍，\n秋天，当落叶画成一个圈，\n冬天，就在这冰封一瞬间。', c: 'tea' },
      { t: 'figure', cap: '为纪念春夏秋冬巡演创作' },
      { t: 'p', v: '可恶的不良商家给我图盗了拿去商用，气煞我也！不过目前下架了。' }
    ]});

  add({ slug: 'linework', section: 'works', cat: 'illustrations', date: '2026-08-09', read: 4, weight: 2,
    title: L('线稿：什么时候该断笔', '線稿：什麼時候該斷筆',
             'Linework: when to break the stroke', '線画：どこで線を切るか'),
    lede:  L('一条不断的轮廓线会把形体锁死，断开反而更像。',
             '一條不斷的輪廓線會把形體鎖死，斷開反而更像。',
             'An unbroken contour locks the form in place; breaking it actually reads truer.',
             '途切れない輪郭線は形を固めてしまう。切ったほうが、かえって本物に見える。'),
    tags: [L('作品','作品','Works','ワークス'), L('插画','插畫','Illustrations','イラスト')],
    body: [
      { t: 'p', v: '刚开始画的时候总想把轮廓封死，觉得线连不上就是没画完。后来发现，受光那一侧的线断掉，形体反而更透气，也更像有光照在上面。' },
      { t: 'p', v: '规律大致是：背光处线重且连续，受光处线轻甚至断开。这不是省事，是让线条承担明暗的职责。' }
    ]});

  /* ===== Works · Art ===== */
  add({ slug: 'color-notes', section: 'works', cat: 'art', date: '2026-08-08', read: 5, weight: 3,
    title: L('色彩笔记：灰色其实有温度', '色彩筆記：灰色其實有溫度',
             'Colour notes: grey has a temperature', '色のメモ：グレーには温度がある'),
    lede:  L('同一个明度的灰，偏暖半度和偏冷半度，读起来是两种情绪。',
             '同一個明度的灰，偏暖半度和偏冷半度，讀起來是兩種情緒。',
             'Two greys of identical value, one half a step warm and one half a step cool, read as two different moods.',
             '同じ明度のグレーでも、半段暖かいか冷たいかで、まったく別の感情に読める。'),
    tags: [L('作品','作品','Works','ワークス'), L('艺术','藝術','Art','アート')],
    body: [
      { t: 'p', v: '把一整面墙刷成中性灰，再在旁边放一块偏暖半度的灰，人眼立刻能读出差别，但说不出差在哪里。这种"说不出"恰恰是灰色最有用的地方。' },
      { t: 'quote', v: '灰色不是没有颜色，是把颜色藏起来了。' },
      { t: 'p', v: '所以做整体偏灰的画面时，我从来不用纯灰。每一块灰都往某个方向偏一点点，让它们之间产生极弱的冷暖关系 —— 观众感觉得到，但不会分心。' }
    ]});

  add({ slug: 'negative-space', section: 'works', cat: 'art', date: '2026-08-05', read: 4, weight: 2,
    title: L('留白不是空的', '留白不是空的', 'Negative space is not empty', '余白は空ではない'),
    lede:  L('空出来的地方也在参与构图，只是它不说话。',
             '空出來的地方也在參與構圖，只是它不說話。',
             'The empty areas take part in the composition too — they just stay quiet.',
             '空けた場所も構図に参加している。ただ、黙っているだけだ。'),
    tags: [L('作品','作品','Works','ワークス'), L('艺术','藝術','Art','アート')],
    body: [
      { t: 'p', v: '把主体挪一挪，剩下的空白形状也跟着变。如果那个空白的形状本身不好看，整张图就不会好看 —— 哪怕主体画得再准。' },
      { t: 'p', v: '检查方法很土：把画面眯成一片模糊，只看黑白块的分布。这时候留白会变成一个具体的形状，好不好一眼就知道。' }
    ]});

  /* ===== Works · Photos ===== */
  add({ slug: 'osaka', section: 'works', cat: 'photos', date: '2026-08-06', read: 6, weight: 4,
    title: L('大阪：夜行电车的色温', '大阪：夜行電車的色溫',
             'Osaka: the colour temperature of a night train', '大阪：夜行電車の色温度'),
    lede:  L('关西的夜晚是偏绿的，这件事在照片里比在现场明显得多。',
             '關西的夜晚是偏綠的，這件事在照片裡比在現場明顯得多。',
             'Kansai nights lean green — far more obviously in a photograph than in person.',
             '関西の夜は緑に寄る。それは現場よりも写真のほうがはるかに顕著だ。'),
    menu: L('大阪', '大阪', 'Osaka', '大阪'),
    tags: [L('作品','作品','Works','ワークス'), L('摄影','攝影','Photos','フォト'), L('旅行','旅行','Travel','旅')],
    body: [
      { t: 'p', v: '车厢里的荧光灯把所有人的脸都调成同一个色温，只有窗外掠过的招牌在不停打断它。那种打断很有节奏，像呼吸。' },
      { t: 'figure', cap: '环状线 · 车窗' },
      { t: 'p', v: '后期几乎没有调色，因为一旦把绿调回来，那个夜晚就不见了。忠于记忆有时候比忠于白平衡重要。' }
    ]});

  add({ slug: 'kyoto', section: 'works', cat: 'photos', date: '2026-08-04', read: 4, weight: 3, pin: true,
    title: L('京都：把游客拍进去', '京都：把遊客拍進去',
             'Kyoto: put the tourists in the frame', '京都：観光客ごと撮る'),
    lede:  L('与其等一个空无一人的画面，不如承认人也是风景的一部分。',
             '與其等一個空無一人的畫面，不如承認人也是風景的一部分。',
             'Rather than wait for an empty frame, admit that people are part of the scenery too.',
             '無人の画面を待つより、人もまた風景の一部だと認めたほうがいい。'),
    menu: L('京都', '京都', 'Kyoto', '京都'),
    tags: [L('作品','作品','Works','ワークス'), L('摄影','攝影','Photos','フォト'), L('旅行','旅行','Travel','旅')],
    body: [
      { t: 'p', v: '在京都等一个没有人的镜头，往往要站上四十分钟。后来我放弃了，改成等一个"人站得刚好"的镜头，反而快得多，画面也更诚实。' },
      { t: 'p', v: '空景照片有一种假，好像这个地方从来没人来过。可它明明每天有几万人经过 —— 把人拍进去，照片才是那一天的照片。' }
    ]});

  add({ slug: 'nanjing-station', section: 'works', cat: 'photos', date: '2026-08-02', read: 5, weight: 2,
    title: L('南京站：候车厅的几何', '南京站：候車廳的幾何',
             'Nanjing station: the geometry of a waiting hall', '南京駅：待合ホールの幾何'),
    lede:  L('一个每天几十万人经过的空间，结构反而是最冷静的。',
             '一個每天幾十萬人經過的空間，結構反而是最冷靜的。',
             'A space hundreds of thousands pass through daily, yet its structure is the calmest thing in it.',
             '一日に数十万人が通る空間で、いちばん冷静なのは構造のほうだ。'),
    tags: [L('作品','作品','Works','ワークス'), L('摄影','攝影','Photos','フォト')],
    body: [
      { t: 'p', v: '候车厅的屋顶是一组重复的三角桁架，人流再乱，抬头永远是同一个节奏。这种反差本身就值得拍。' },
      { t: 'figure', cap: '南京站 · 屋顶结构' }
    ]});

  /* ===== Research · News ===== */
  add({ slug: 'site-launch', section: 'research', cat: 'news', date: '2026-09-09', read: 3, weight: 5, pin: true,
    title: L('JasperPeng 个人网站正式上线！来自 2026 年的声音。',
             'JasperPeng 個人網站正式上線！來自 2026 年的聲音。',
             'JasperPeng’s personal site is live — a voice from 2026.',
             'JasperPeng の個人サイト公開 —— 2026年からの声。'),
    lede:  L('这个档案馆为什么存在，以及它接下来会长成什么样子。',
             '這個檔案館為什麼存在，以及它接下來會長成什麼樣子。',
             'Why this archive exists, and what it is going to grow into.',
             'このアーカイブがなぜ存在するのか、そしてこれからどう育つのか。'),
    tags: [L('研究','研究','Research','リサーチ'), L('动态','動態','News','ニュース')],
    body: [
      { t: 'p', v: '很长一段时间里，我的东西散落在各个平台：插画在一个地方，设定集在另一个地方，随手写的想法则基本上没有地方。' },
      { t: 'h2', v: '为什么要自己做一个' },
      { t: 'img', src: 'assets/images/research/site-launch-2.jpg', cap: 'V2.0.0加入的首页海报' },
      { t: 'p', v: '平台会改版、会关停、会用推荐算法决定谁看得到什么。而档案需要的恰恰是稳定和可检索 —— 这两件事只能自己做。' },
      { t: 'quote', v: '档案的价值不在于当下有多少人看，而在于十年后它还在不在。' },
      { t: 'p', v: '所以有了这个站点。它不追求流量，只追求把东西放好、放稳、找得到。我想，比起看人脸色，随时封禁的社交媒体，一个真正属于自己的网站才是保存我作品和想法最好的容器，在这里我可以随意发言，而你，我的读者，欢迎访问我的小网站，如果有一天你的网络无法访问了，可以写邮件联系我，或者使用网络代理工具访问，当然，我相信大约是不会有那一天的。' },
      { t: 'img', src: 'assets/images/research/site-launch-3.jpg', cap: 'V4.3.0 Home页面纪念' }
    ]});

  /* ===== Research · Philosophy ===== */
  add({ slug: 'my-philosophy', section: 'research', cat: 'philosophy', date: '2026-10-16', read: 7, weight: 5, pin: true,
    title: L('我的观点', '我的哲學',
             'My Philosophy', '私の哲学'),
    lede:  L('生命对于世界，是一种怎样的关系。',
             '生命對於世界，是一種怎樣的關係。',
             'What kind of relationship does life have with the world?',
             '生命にとって世界とは、どのような関係なのか。'),
    menu: L('我的观点', '我的哲學', 'My Philosophy', '私の哲学'),
    tags: [L('研究','研究','Research','リサーチ'), L('思考','思考','Philosophy','思索'), L('哲学','哲學','philosophy','哲学')],
    body: [
      { t: 'h2', v: '我无法完全确定，自己是否真的醒着。' },
      { t: 'p', v: '从分子，原子再到细胞，血液循环，最后竟然能产生一个能思考，有想法的意识，这简直不可思议。' },
      { t: 'p', v: '我的生命，我的能力是有限的，我不知道我出生之前世界是否存在，我也不知道我死后世界是否存在，我更不知道我正在经历的这一秒，世界是否是真实的，我不能确定现在是不是在一个还未醒来的梦中，毕竟在梦里我也可以完成 [睡醒] 这个行为。' },
      { t: 'p', v: '这并不意味着世界一定是虚假的，也不意味着世界只存在于我的意识之中。它只是揭示了一个难以回避的认识论困境：我可以相信世界独立于我的意识而存在，却很难从自己的意识之外，直接验证这种存在究竟是什么样子。' },
      { t: 'p', v: '即使世界确实存在于我的意识之外，我所能亲自抵达的，也始终只是自己有限的生命。我不知道死亡之后是否还存在一个能够被我认识的世界。我也无法亲自验证，当我不再拥有意识时，世界是否会以我无法理解的方式继续存在。' },
      { t: 'p', v: '“世界随我出生而诞生，随我死亡而湮灭”，未必是一项关于宇宙的客观结论。它也可以是一种关于个体经验边界的描述：对一个人而言，他所经历、感受、理解和爱过的世界，与他的生命密不可分。' },
      { t: 'p', v: '当一个人离开，他未必带走整个宇宙，却带走了一个再也无法以同样方式被经历的世界。' },
      { t: 'h2', v: '生命正因为它的短暂，才显得无比珍贵。' },
      { t: 'p', v: '如果一个人能够永远活着，那么今天与明天之间，还有多么紧迫的区别？如果一首歌永远不会结束，那么它的最后一个音符是否仍然值得我们屏息聆听？如果夏天永远不会离开，我们是否还会在某个黄昏停下脚步，认真看一眼落日？' },
      { t: 'p', v: '我无法证明，短暂是生命获得意义的唯一原因。但我越来越觉得，有限性是我们之所以珍惜某些事物的重要原因之一。因为时间有限，所以相遇不能无限推迟；因为精力有限，所以我们必须在不同的愿望之间作出选择；因为生命有限，所以今天所拥有的体验，无法简单地被未来的某一天完全替代。' },
      { t: 'img', src: 'assets/images/research/my-philosophy-2.jpg', cap: '图片拍摄于2026.3，日本京都' },
      { t: 'p', v: '我可以在明年重新听见一首歌，却无法重新成为今天的自己，再以完全相同的经历和心境听见它。甚至同一个人，在不同的时间与我相遇，也会成为不同的相遇。我们会成长，会遗忘，会改变，会逐渐成为连自己都不曾预料到的样子。' },
      { t: 'h3', v: '我意识到，过去的那一秒钟永远过去了，再也没有办法重新经历，如果你说穿越，本质上对于你的生命来说，穿越回过去的某一秒，也是你原来生命时间的下一秒。', c: 'jam' },
      { t: 'h2', v: '生命没有标准答案，世界没有绝对的对错。' },
      { t: 'p', v: '一个社会所推崇的成功，不一定适合每一个人的性格与愿望；一套制度可以组织庞大的人群，却不一定能够替每个人回答生命的意义；一种生活被多数人认可，也不意味着其他生活就天然低人一等。' },
      { t: 'p', v: '国家、组织、学校、职场，以及各种由人建立的评价体系，都可能对我们的生活产生真实的影响。但它们毕竟不是宇宙本身，更不是判断一个生命是否值得存在的最终裁决者。' },
      { t: 'p', v: '自己的生命，自己的时间，谁也没有权力规训你，但这并不意味着你可以做任何事，虽然地球是每个人的，但强者已经把它们分割占据，如果你没有那么强大的能力，就要清楚自己做的事会带来哪些后果。就像毒品，本身世界允许存在的事物，你有权选择尝试，但在社会中，你得知道自己在哪，若在禁毒的国家尝试，那么你将会被处罚，若你有能力解决这个惩罚，或去往不禁止的国家，那么你可以自由尝试。' },
      { t: 'p', v: '世界本身就没有绝对的对错，长期被国家规训的人，意识形态可能被固化，以至于下意识认为吸毒就是违法。可跳出牢笼，世界上很多国家吸毒并不违法。这里只是举个例子，世界属于我们，也属于你。' },
      { t: 'h3', v: '世界上存在的事物，都是合理的。分子，原子能够组成，那么它就是能够出现的，不能因为对人类有害，就抹去它存在的意义。', c: 'jam' },
      { t: 'img', src: 'assets/images/research/my-philosophy-3.jpg', cap: '夏天的绿色，是比我网站更美的颜色' },
      { t: 'h2', v: '你的生命，独一无二。' },
      { t: 'p', v: 'Nothing But Yourself', c: 'wisteria', f: 'deco' },
      { t: 'p', v: '你有权做任何你想做的事。' },
      { t: 'p', v: '生命的意义，在于你所经历的每一刻，你的欢笑，你的悲伤，这些都是构成你多彩生命的一部分，对于宇宙的结局，我们不需要太过于担心，即使是正在经历宇宙毁灭，那也是对于你们最特别，最独一无二的感受' },
      { t: 'p', v: '我们被赋予了短暂的时间体验人生，就应该按照自己的想法做下一件事，生命中遇见的每一个人都是你体验的一部分，你所拍下的每一张照片，不必因为某个不喜欢的人或事而删除，因为你删除的不仅仅是你所讨厌的，也还有自己的过去，自己拍下照片的那一秒。' },
      { t: 'h2', v: '写在最后' },
      { t: 'p', v: '世界是我们的。' },
      { t: 'p', v: '物质是不灭的。' },
      { t: 'p', v: '组成我们的所有原子，分子，尘埃，最终都会在宇宙中重新再见。' },
      { t: 'p', v: 'In the end, we will turn into dust and meet again.', c: 'wisteria', f: 'deco' }
    ]});

  add({ slug: 'image-read', section: 'research', cat: 'philosophy', date: '2026-08-07', read: 6, weight: 3,
    title: L('关于图像的可读性', '關於圖像的可讀性',
             'On the legibility of images', 'イメージの可読性について'),
    lede:  L('一张图需要被读懂到什么程度，取决于它想要谁看。',
             '一張圖需要被讀懂到什麼程度，取決於它想要誰看。',
             'How legible an image needs to be depends on who it wants to be seen by.',
             '画像がどこまで読み解かれるべきかは、誰に見せたいかで決まる。'),
    menu: L('图像', '圖像', 'Art', 'イメージ'),
    tags: [L('研究','研究','Research','リサーチ'), L('思考','思考','Philosophy','思索')],
    body: [
      { t: 'p', v: '我会等待下一个夏天' },
      { t: 'p', v: '也许是因为夏天的光线太明亮，也许是因为傍晚的风总能让人短暂地忘记白日的闷热，也许是因为这个季节里，有太多事物显得鲜活而具体。' },
      { t: 'p', v: '绿色的树叶，午后远处传来的声音，雨水落在地面上的气味，太阳下山前最后一段明亮的时间。' },
      { t: 'p', v: '夏天似乎总在提醒我，生命并不只是一连串抽象的年月。时间也可以是一个具体的下午，是皮肤感受到的温度，是走在路上时吹过脸颊的风，是某个瞬间忽然出现、却不知道该如何向别人解释的愉悦。' },
      { t: 'p', v: '可是夏天也会结束。' },
      { t: 'p', v: '白昼会逐渐缩短，晚风会慢慢变凉，树叶的颜色会改变。某一天，我才意识到，自己已经很久没有在黄昏时感受到盛夏的温度了。' },
      { t: 'p', v: '那些曾经觉得理所当然的东西，就这样悄悄离开。' },
      { t: 'p', v: '我不能要求夏天一直停留，也无法把某一个黄昏永远保存下来。我甚至可能忘记它具体发生在哪一天，忘记当时的天空究竟有多蓝，忘记那阵风吹过时，我心里正在想着什么。' },
      { t: 'p', v: '但我知道，自己曾经在那里。' },
      { t: 'p', v: '我曾经站在某个地方，看见太阳落下；曾经在某个傍晚听完一首歌；曾经因为一道光、一阵风，或者一片与平常不同的天空，而在心里产生过微小的喜悦。' },
      { t: 'p', v: '那些瞬间没有因为结束就变成从未发生过。' },
      { t: 'p', v: '我想，人生中的许多遗憾大概都是如此。我们并不总能及时意识到某个时刻的珍贵。许多日子在发生的时候显得普通，直到它们成为回忆，我们才发现，原来自己已经走过那么长的距离。' },
      { t: 'p', v: '小时候，我们可能希望快点长大；后来，又会怀念尚未长大的日子。我们以为自己还有很多时间，于是把一些事情留给以后，把一些话留给下次，把一些想去的地方留给将来。' },
      { t: 'p', v: '而时间并不会因为我们尚未准备好，就放慢脚步。' },
      { t: 'p', v: '所以我想试着改变一点。' },
      { t: 'p', v: '当我喜欢一个季节的时候，我希望自己能够坦然地喜欢它，而不是因为它终将结束，就提前为离别感到痛苦。' },
      { t: 'p', v: '当我遇见珍惜的人时，我希望自己能够认真地与他相处，而不是因为担心分离，就在相遇的时候先一步退缩。' },
      { t: 'p', v: '当我拥有一段还算平静的日子时，我希望自己能够感受到它的安稳，而不是因为害怕未来的不确定，就无法享受此刻的平静。' },
      { t: 'p', v: '我不可能永远快乐，也不可能把每个瞬间都过得充实而深刻。有些日子会疲倦，会失落，会对一切都提不起兴趣。生命并不需要被装饰成一首从头到尾都明亮的诗。' },
      { t: 'p', v: '我允许自己有不那么美好的时刻。' },
      { t: 'p', v: '我只是希望，当美好真的到来时，我不要总是忙着错过它。' },
      { t: 'p', v: '然后，我会等待下一个夏天。' },
      { t: 'p', v: '我不知道那时的自己会在哪里，会认识怎样的人，会经历哪些变化。也许我会比现在更成熟，也许会忘记如今的一些烦恼，也许会拥有新的愿望，重新理解今天所珍惜的一切。' },
      { t: 'p', v: '我不能保证下一个夏天一定比这个夏天美好。' },
      { t: 'p', v: '但我希望自己能够再次感受到它。' },
      { t: 'p', v: '我希望有一天，当温暖的风重新吹过来，当傍晚的阳光再次落在街道上，当熟悉的歌声从某个地方响起，我仍然愿意停下脚步，给这个世界一点时间，也给自己一点时间。' },
      { t: 'p', v: '恰恰因为夏天会结束，我才愿意在夏天到来的时候，好好感受它。' },
      { t: 'p', v: '我想，这句话并不只适用于夏天。' },
      { t: 'p', v: '它也适用于生命。' },
      { t: 'p', v: '我无法让时间停下，无法要求所有喜欢的人永远陪在身边，无法保证未来的一切都按照自己的愿望发展。但正是因为我知道这一切都有可能结束，所以我不愿意把全部的生活都留给等待。' },
      { t: 'p', v: '我想在能够相遇的时候相遇，在能够表达的时候表达，在能够看见的时候看见，在能够热爱的时候热爱。' },
      { t: 'p', v: '我想尽可能多地看看世界，也想在某些时候，单纯地待在世界之中。' },
      { t: 'p', v: '如果未来终究会带走现在，那么至少在现在还属于我的时候，我想真正地活过它。' }
    ]});

  /* ===== Universe · Metro ===== */
  add({ slug: 'noote-metro', section: 'universe', cat: 'metro', date: '2026-08-17', read: 9, weight: 5,
    title: L('NooteMetro：线网的第三次修订', 'NooteMetro：線網的第三次修訂',
             'NooteMetro: the third revision of the network', 'NooteMetro：路線網の三度目の改訂'),
    lede:  L('地图、交通系统与虚构的城市环境 —— 这个世界观里被建造得最久的一部分。',
             '地圖、交通系統與虛構的城市環境 —— 這個世界觀裡被建造得最久的一部分。',
             'Maps, transit and a fictional urban environment — the longest-built part of this world.',
             '地図、交通、架空の都市環境 —— この世界観で最も長く作り続けている部分。'),
    menu: P('NooteMetro'),
    tags: [L('世界观','世界觀','Universe','ユニバース'), L('轨道交通','軌道交通','Metro','メトロ')],
    body: [
      { t: 'p', v: '第三版线网最大的改动是承认了一件事：这座城市不需要那么多换乘站。' },
      { t: 'h2', v: '从八条减到六条' },
      { t: 'p', v: '前两版一直在加线，结果中心区挤成一团，外围却什么都没有。这一版反过来，先确定城市边界，再让线路去够它。' },
      { t: 'figure', cap: '第三版线网 · 中心区' },
      { t: 'p', v: '虚构的交通系统一样要讲道理。一旦线网自己说不通 —— 比如两条线在没有理由的地方交汇 —— 整个城市看起来就是假的。' }
    ]});

  add({ slug: 'station-naming', section: 'universe', cat: 'metro', date: '2026-08-01', read: 5, weight: 3,
    title: L('站名是怎么取的', '站名是怎麼取的',
             'How the station names were chosen', '駅名はどう付けたか'),
    lede:  L('一个好站名要同时回答"这是哪"和"这里有什么"。',
             '一個好站名要同時回答「這是哪」和「這裡有什麼」。',
             'A good station name answers both "where is this" and "what is here".',
             'よい駅名は「ここはどこか」と「ここに何があるか」の両方に答える。'),
    tags: [L('世界观','世界觀','Universe','ユニバース'), L('轨道交通','軌道交通','Metro','メトロ')],
    body: [
      { t: 'p', v: '真实城市的站名大多来自地名、单位名或地标。虚构城市的难点在于：这些名字得先有来历，才不会像随口编的。' },
      { t: 'p', v: '我的做法是先写一段简短的地方志，站名从里面挑。哪怕读者永远看不到那段地方志，名字读起来也会不一样。' }
    ]});

  /* ===== Universe · Maps ===== */
  add({ slug: 'maps-geography', section: 'universe', cat: 'maps', date: '2026-07-29', read: 5, weight: 3,
    title: L('先画海岸线', '先畫海岸線', 'Draw the coastline first', 'まず海岸線を引く'),
    lede:  L('一切地理设定都从一条不讲道理的海岸线开始。',
             '一切地理設定都從一條不講道理的海岸線開始。',
             'All geography begins with one unreasonable coastline.',
             'すべての地理設定は、理屈に合わない一本の海岸線から始まる。'),
    tags: [L('世界观','世界觀','Universe','ユニバース'), L('地图','地圖','Maps','マップ')],
    body: [
      { t: 'p', v: '海岸线不能画得太规整，规整的海岸线一看就是人造的。真实的海岸永远比你以为的更碎 —— 有一个尺度上的自相似，放大看还是那么碎。' },
      { t: 'p', v: '所以我画的时候是先随手甩一条，再在每一段上继续甩更小的，重复三轮。得到的结果比刻意设计的好看得多。' }
    ]});

  add({ slug: 'map-legend', section: 'universe', cat: 'maps', date: '2026-07-26', read: 4, weight: 2, pin: true,
    title: L('图例决定了地图的性格', '圖例決定了地圖的性格',
             'The legend decides the map’s personality', '凡例が地図の性格を決める'),
    lede:  L('同一份数据，换一套图例就是另一座城市。',
             '同一份資料，換一套圖例就是另一座城市。',
             'Same data, different legend — a different city entirely.',
             '同じデータでも、凡例を変えれば別の都市になる。'),
    tags: [L('世界观','世界觀','Universe','ユニバース'), L('地图','地圖','Maps','マップ')],
    body: [
      { t: 'p', v: '把绿地画成大块的浅绿，城市就显得宜居；画成细碎的点状，同一片地就显得荒。数据一个字没改。' },
      { t: 'figure', cap: '两套图例 · 同一份底图' }
    ]});

  /* ===== Universe · Terrain ===== */
  add({ slug: 'terrain-contours', section: 'universe', cat: 'terrain', date: '2026-08-03', read: 6, weight: 3,
    title: L('等高线决定了故事', '等高線決定了故事',
             'Contour lines decide the story', '等高線が物語を決める'),
    lede:  L('地形不是背景板。坡度改一点，城市该长在哪里就全变了。',
             '地形不是背景板。坡度改一點，城市該長在哪裡就全變了。',
             'Terrain is not a backdrop. Shift the gradient a little and where the city should grow changes entirely.',
             '地形は背景ではない。勾配を少し変えれば、都市が育つ場所はすっかり変わる。'),
    tags: [L('世界观','世界觀','Universe','ユニバース'), L('地形','地形','Terrain','地形')],
    body: [
      { t: 'p', v: '先画等高线，再放城市，顺序反过来就会出问题 —— 把城建在不该建的地方，之后所有的交通线都要绕。' },
      { t: 'figure', cap: '中部高地 · 等高线草图' },
      { t: 'p', v: '有了地形之后，很多设定会自己冒出来：哪里会缺水、哪里容易被围困、哪条路一定要修隧道。这些都不用编，地形已经替你回答了。' }
    ]});

  add({ slug: 'river-systems', section: 'universe', cat: 'terrain', date: '2026-07-30', read: 5, weight: 2,
    title: L('水系：河从哪来，城就在哪', '水系：河從哪來，城就在哪',
             'Rivers: where the water comes from, the city follows', '水系：川の来るところに街ができる'),
    lede:  L('几乎所有真实城市都能用一条河解释清楚，虚构的也一样。',
             '幾乎所有真實城市都能用一條河解釋清楚，虛構的也一樣。',
             'Almost every real city can be explained by a river. Fictional ones are no different.',
             'ほぼすべての実在の都市は一本の川で説明できる。架空の都市も同じだ。'),
    tags: [L('世界观','世界觀','Universe','ユニバース'), L('地形','地形','Terrain','地形')],
    body: [
      { t: 'p', v: '河流的走向要服从地形，支流要从高处汇入干流。这条规则一破，地图就假了 —— 而且是那种说不出哪里不对的假。' },
      { t: 'quote', v: '先有水，才有路；先有路，才有城。' }
    ]});

  /* ===== Universe · Architecture ===== */
  add({ slug: 'architecture-spaces', section: 'universe', cat: 'architecture', date: '2026-07-27', read: 6, weight: 3,
    title: L('给建筑一个年代', '給建築一個年代',
             'Give a building a decade', '建築に年代を与える'),
    lede:  L('一栋楼属于哪个年代，比它长什么样更能决定它可信不可信。',
             '一棟樓屬於哪個年代，比它長什麼樣更能決定它可信不可信。',
             'Which decade a building belongs to determines its believability more than its appearance does.',
             '建物がどの年代のものかは、見た目よりも説得力を左右する。'),
    tags: [L('世界观','世界觀','Universe','ユニバース'), L('建筑','建築','Architecture','建築')],
    body: [
      { t: 'p', v: '把一栋楼的建成年代定下来，它的材料、层高、窗户比例就都被限制住了 —— 这种限制反而让设计变容易，因为可选项一下子少了九成。' },
      { t: 'p', v: '一条街上如果所有楼都是同一个年代，会显得像影视基地。真实的街道总是几个年代混在一起，彼此别扭地共存。' }
    ]});

  add({ slug: 'facade-rhythm', section: 'universe', cat: 'architecture', date: '2026-07-23', read: 4, weight: 2,
    title: L('立面的节奏', '立面的節奏', 'The rhythm of a façade', 'ファサードのリズム'),
    lede:  L('窗户的排列方式，比楼本身的形状更容易被记住。',
             '窗戶的排列方式，比樓本身的形狀更容易被記住。',
             'How the windows are arranged is remembered more easily than the shape of the building.',
             '窓の並び方は、建物の形そのものよりも記憶に残る。'),
    tags: [L('世界观','世界觀','Universe','ユニバース'), L('建筑','建築','Architecture','建築')],
    body: [
      { t: 'p', v: '人记不住一栋楼的轮廓，但记得住它的窗户是密的还是疏的、是竖长还是横宽。立面的节奏就是建筑的字体。' },
      { t: 'figure', cap: '三种开窗节奏' }
    ]});

  /* ===== Universe · Scenery ===== */
  add({ slug: 'scenery-light', section: 'universe', cat: 'scenery', date: '2026-07-28', read: 4, weight: 3,
    title: L('一天里最短的那种光', '一天裡最短的那種光',
             'The shortest light of the day', '一日でいちばん短い光'),
    lede:  L('日落前的二十分钟，颜色会做一些平时不做的事。',
             '日落前的二十分鐘，顏色會做一些平時不做的事。',
             'In the twenty minutes before sunset, colour does things it otherwise never does.',
             '日没前の二十分、色は普段しないことをする。'),
    tags: [L('世界观','世界觀','Universe','ユニバース'), L('风景','風景','Scenery','風景')],
    body: [
      { t: 'p', v: '那二十分钟里，阴影是蓝的，受光面是橙的，中间几乎没有过渡。画的时候得敢用这种对比，稍微保守一点就不像了。' },
      { t: 'figure', cap: '黄昏 · 色彩取样' }
    ]});

  add({ slug: 'seasons-frame', section: 'universe', cat: 'scenery', date: '2026-07-25', read: 5, weight: 2,
    title: L('四季在同一个取景框里', '四季在同一個取景框裡',
             'Four seasons in one frame', '同じフレームの中の四季'),
    lede:  L('固定机位，只让季节变 —— 这是检验场景设定最快的方法。',
             '固定機位，只讓季節變 —— 這是檢驗場景設定最快的方法。',
             'Fix the camera, let only the season change — the fastest way to test a scene.',
             'カメラを固定し、季節だけを変える —— シーン設定を検証する最速の方法。'),
    tags: [L('世界观','世界觀','Universe','ユニバース'), L('风景','風景','Scenery','風景')],
    body: [
      { t: 'p', v: '同一个角度画四遍，哪些东西该变、哪些不该变，一目了然。不该变的却变了，说明当初就没想清楚。' },
      { t: 'p', v: '这个方法很省事，也很残酷：它会把所有含糊的地方一次性暴露出来。' }
    ]});

  /* ===== Characters · OC ===== */
  add({ slug: 'strawberry-sheet', section: 'characters', cat: 'oc', date: '2026-08-18', read: 5, weight: 4,
    title: P('草莓酱'),
    lede:  L('【彩虹绘本】看板娘',
             '【彩虹绘本】看板娘',
             '【彩虹绘本】mascot',
             '【彩虹绘本】看板娘'),
    tags: [L('角色','角色','Characters','キャラクター'), L('原创角色','原創角色','OC','オリキャラ')],
    body: [
      { t: 'p', v: '这是高三某次语文考试的时候无聊画的，可能受到了《重返未来 1999》的影响，突然间想到一个最简单的设定，后来，我决定将其作为【彩虹绘本】的看板娘啦' },
      { t: 'figure', cap: '创作于2024年，也许该加个立绘了' },
      { t: 'p', v: '第七版把配色压暗了两度，加了一点不对称 —— 左右耳饰不一样，刘海一侧短一截。人立刻就有了脾气。' },
      { t: 'p', v: 'Puree Strawberry', f: 'deco' }
    ]});

  add({ slug: 'design-specification-document', section: 'about', cat: 'guidelines', date: '2026-10-16', read: 9, weight: 5, pin: true,
    title: L('JasperPeng 设计规范文档', '設計規範文檔',
             'Design Specification Document', 'デザイン仕様ドキュメント'),
    lede:  L('一张暖色的纸、一株茶芽，和让它们井井有条的几条规矩。下面的色块、字体和动作都是活的，可以点、可以拖、可以试。',
             '一張暖色的紙、一株茶芽，和讓它們井井有條的幾條規矩。下面的色塊、字體和動作都是活的，可以點、可以拖、可以試。',
             'A warm sheet of paper, a single sprout, and the few rules that keep them in order. Everything below is live — click it, drag it, try it.',
             '温かい色の紙、一本の茶の芽、そしてそれらを整える数本のルール。下の色や書体、動きはすべて触って試せます。'),
    author: 'JasperPeng，Claude by Anthropic',
    menu: L('设计规范文档', '設計規範文檔', 'Design Specification Document', 'デザイン仕様ドキュメント'),
    tags: [L('规范','規範','Guidelines','ガイドライン'), L('字体','字體','Fonts','書体'), L('标识','標識','Logos','ロゴ'), L('资源','資源','Resources','リソース')],
    body: [
      { t: 'html', v: '<div class="sx sx-hero" data-sx-auto><div class="sx-hero__dots" aria-hidden="true"><i style="--c:#FAF9F5;--i:0"></i><i style="--c:#141413;--i:1"></i><i style="--c:#8F9755;--i:2"></i><i style="--c:#8C89CD;--i:3"></i><i style="--c:#CF6872;--i:4"></i><i style="--c:#5E9FC3;--i:5"></i><i style="--c:#70B2B2;--i:6"></i><i style="--c:#D8C0A1;--i:7"></i></div><div class="sx-hero__say">A warm sheet of paper, <em>and a single sprout.</em></div><div class="sx-hero__sub">纸、墨、芽 —— 这个网站的颜色、字体、形状和动作都从这里来。<br>下面的东西都是活的：色块可以点，滑块可以拖，动画可以重播。</div></div>' },
      { t: 'h2', v: '00 五条原则' },
      { t: 'p', v: '整套规范只有五句话。后面所有的颜色、字号、圆角和动作，都是从这五句里推出来的。' },
      { t: 'html', v: '<div class="sx sx-wide sx-rules" data-sx-auto><div class="sx-rule" style="--c:#8F9755;--i:0"><b>1</b><strong>纸在先</strong><span>页面是一张暖色的纸。层次靠纸色深浅和细线，不靠阴影；墨色写字，茶芽是纸上长出的一点光，用得越少越亮。</span></div><div class="sx-rule" style="--c:#3C5387;--i:1"><b>2</b><strong>读的用衬线，点的用无衬线</strong><span>英文正文、导语用 nijiehon Serif，像在读书；标题、导航、按钮用 Google Sans，像在用工具。中文一律黑体。</span></div><div class="sx-rule" style="--c:#8C89CD;--i:2"><b>3</b><strong>形状会说话</strong><span>小圆角的矩形是动作，胶囊是标签。越大越圆，套在里面的圆角和外面同心；尺寸都是 4 的倍数。</span></div><div class="sx-rule" style="--c:#CF6872;--i:3"><b>4</b><strong>安静的版面，华丽的时刻</strong><span>颜色、字体、排版都克制，把舞台留给动效。一屏只演一出戏。</span></div><div class="sx-rule" style="--c:#70B2B2;--i:4"><b>5</b><strong>作品是主角</strong><span>不加滤镜、不加阴影，深色模式下也不调暗。界面退后一步，托住作品。</span></div></div>' },
      { t: 'hr' },
      { t: 'h2', v: '01 颜色：纸、墨和一株芽' },
      { t: 'p', v: '网站上只有三种东西：纸是背景，墨是文字，茶芽是唯一的品牌色。纸分三档深浅，再加一块暖色的燕麦色做卡片和图片底；墨也分三档，标题、正文、说明各用一档。' },
      { t: 'html', v: '<div class="sx sx-wide sx-sw" data-sx-auto><div><span class="sx-k">纸 · 背景　点一下复制色值</span><div class="sx-sw__row"><button class="sx-chip" type="button" data-sx-copy="#FAF9F5" style="--c:#FAF9F5;--on:#141413;--i:0"><b>Ivory light</b><span>页面</span><code>#FAF9F5</code></button><button class="sx-chip" type="button" data-sx-copy="#F0EEE6" style="--c:#F0EEE6;--on:#141413;--i:1"><b>Ivory medium</b><span>次级区块</span><code>#F0EEE6</code></button><button class="sx-chip" type="button" data-sx-copy="#E8E6DC" style="--c:#E8E6DC;--on:#141413;--i:2"><b>Ivory dark</b><span>悬停</span><code>#E8E6DC</code></button><button class="sx-chip" type="button" data-sx-copy="#E3DACC" style="--c:#E3DACC;--on:#141413;--i:3"><b>Oat</b><span>卡片、图片底</span><code>#E3DACC</code></button><button class="sx-chip" type="button" data-sx-copy="#FFFFFF" style="--c:#FFFFFF;--on:#141413;--i:4"><b>White</b><span>浮层、输入框</span><code>#FFFFFF</code></button></div></div><div><span class="sx-k">墨 · 文字</span><div class="sx-sw__row"><button class="sx-chip" type="button" data-sx-copy="#141413" style="--c:#141413;--on:#FAF9F5;--i:5"><em>17.5:1</em><b>Slate dark</b><span>标题、页脚</span><code>#141413</code></button><button class="sx-chip" type="button" data-sx-copy="#3D3D3A" style="--c:#3D3D3A;--on:#FAF9F5;--i:6"><em>10.3:1</em><b>Slate medium</b><span>正文</span><code>#3D3D3A</code></button><button class="sx-chip" type="button" data-sx-copy="#5E5D59" style="--c:#5E5D59;--on:#FAF9F5;--i:7"><em>6.3:1</em><b>Slate light</b><span>说明、日期</span><code>#5E5D59</code></button><button class="sx-chip" type="button" data-sx-copy="#B0AEA5" style="--c:#B0AEA5;--on:#141413;--i:8"><b>Cloud medium</b><span>只做装饰，不放字</span><code>#B0AEA5</code></button></div></div></div>' },
      { t: 'p', v: '三档文字的对比度在浅色下是 17.5、10.3、6.3，深色下是 17.3、10.2、6.1，几乎对称。所以切换深色模式时，层次感一点不变。' },
      { t: 'html', v: '<div class="sx sx-modes"><div class="sx-mode" style="--m-bg:#FAF9F5;--m1:#141413;--m2:#3D3D3A;--m3:#5E5D59"><span>浅色</span><div><span class="m1">标题 Aa</span><em>17.5:1</em></div><div><span class="m2">纸上的正文，像在读书。</span><em>10.3:1</em></div><div><span class="m3">说明 · 2026-10-16</span><em>6.3:1</em></div></div><div class="sx-mode" style="--m-bg:#151515;--m1:#F9F9F7;--m2:#C3C2B7;--m3:#97958D"><span>深色</span><div><span class="m1">标题 Aa</span><em>17.3:1</em></div><div><span class="m2">纸上的正文，像在读书。</span><em>10.2:1</em></div><div><span class="m3">说明 · 2026-10-16</span><em>6.1:1</em></div></div></div>' },
      { t: 'h3', v: '茶芽', c: 'tea' },
      { t: 'p', v: '茶芽的颜色取自 JasperPeng 自己画的嫩芽。十级色阶，浅的一端略偏小麦黄，深的一端略偏苔绿，像茶叶从芽尖到叶脉。点一下色块可以复制色值。' },
      { t: 'html', v: '<div class="sx sx-wide" data-sx-auto><div class="sx-tea" data-sx-auto><button class="sx-tea__step" type="button" data-sx-copy="#FBFCF4" style="--c:#FBFCF4;--on:#141413;--h:34%;--i:0" aria-label="茶芽 50 #FBFCF4"><b>50</b><code>#FBFCF4</code></button><button class="sx-tea__step" type="button" data-sx-copy="#EDF1C8" style="--c:#EDF1C8;--on:#141413;--h:41%;--i:1" aria-label="茶芽 100 #EDF1C8"><b>100</b><code>#EDF1C8</code></button><button class="sx-tea__step" type="button" data-sx-copy="#DCE1AD" style="--c:#DCE1AD;--on:#141413;--h:48%;--i:2" aria-label="茶芽 200 #DCE1AD"><b>200</b><code>#DCE1AD</code></button><button class="sx-tea__step" type="button" data-sx-copy="#BEC487" style="--c:#BEC487;--on:#141413;--h:56%;--i:3" aria-label="茶芽 300 #BEC487"><b>300</b><code>#BEC487</code></button><button class="sx-tea__step is-brand" type="button" data-sx-copy="#8F9755" style="--c:#8F9755;--on:#FFFFFF;--h:64%;--i:4" aria-label="茶芽 400 #8F9755"><b>400</b><code>#8F9755</code></button><button class="sx-tea__step" type="button" data-sx-copy="#7C833D" style="--c:#7C833D;--on:#FFFFFF;--h:71%;--i:5" aria-label="茶芽 500 #7C833D"><b>500</b><code>#7C833D</code></button><button class="sx-tea__step" type="button" data-sx-copy="#6B7044" style="--c:#6B7044;--on:#FFFFFF;--h:78%;--i:6" aria-label="茶芽 600 #6B7044"><b>600</b><code>#6B7044</code></button><button class="sx-tea__step" type="button" data-sx-copy="#545936" style="--c:#545936;--on:#FFFFFF;--h:85%;--i:7" aria-label="茶芽 700 #545936"><b>700</b><code>#545936</code></button><button class="sx-tea__step" type="button" data-sx-copy="#3B4027" style="--c:#3B4027;--on:#FFFFFF;--h:92%;--i:8" aria-label="茶芽 800 #3B4027"><b>800</b><code>#3B4027</code></button><button class="sx-tea__step" type="button" data-sx-copy="#252817" style="--c:#252817;--on:#FFFFFF;--h:100%;--i:9" aria-label="茶芽 900 #252817"><b>900</b><code>#252817</code></button></div><div class="sx-tea__uses"><span><i style="--c:#EDF1C8"></i>100 · 浅底标签</span><span><i style="--c:#8F9755"></i>400 · 品牌色块</span><span><i style="--c:#7C833D"></i>500 · 焦点光圈</span><span><i style="--c:#6B7044"></i>600 · 强调文字、品牌按钮</span><span><i style="--c:#545936"></i>700 · 标签上的字</span></div></div>' },
      { t: 'quote', v: '按钮和链接都是墨色，品牌色不用在它们上面。茶芽只出现在选中、焦点、标签和少量图形里，所以它一出现就很显眼。' },
      { t: 'h3', v: '点缀色和浅底色', c: 'wisteria' },
      { t: 'p', v: '藤紫在色环上和茶芽几乎正好相对，是最出彩的一对；莓红呼应草莓酱的莓果；星蓝是原来的品牌色，退成点缀。六个点缀色都调到和茶芽差不多的柔和度，各配一个浅底色，放在一起没有哪个特别跳。' },
      { t: 'html', v: '<div class="sx sx-wide sx-hue" data-sx-auto><div class="sx-wheel" aria-label="色环：茶芽在 114°，藤紫在 285°，几乎正好相对"><span class="sx-wheel__axis"></span><span class="sx-wheel__dot" style="--c:#8F9755;--a:114.6deg"></span><span class="sx-wheel__dot" style="--c:#8C89CD;--a:285.3deg"></span><span class="sx-wheel__mid"><b>171°</b><span>茶芽 ↔ 藤紫</span></span></div><div class="sx-pairs"><div class="sx-pair" style="--c:#5E9FC3;--soft:#C5DBE9;--i:0"><i></i><div><b>星蓝 · 雾</b><button class="sx-hex" type="button" data-sx-copy="#5E9FC3">#5E9FC3</button><button class="sx-hex" type="button" data-sx-copy="#C5DBE9">#C5DBE9</button><span class="sx-k" style="display:block;color:#5E5D59">原来的品牌色</span></div></div><div class="sx-pair" style="--c:#3C5387;--soft:#C6D1E9;--i:1"><i></i><div><b>暮蓝 · 霭</b><button class="sx-hex" type="button" data-sx-copy="#3C5387">#3C5387</button><button class="sx-hex" type="button" data-sx-copy="#C6D1E9">#C6D1E9</button><span class="sx-k" style="display:block;color:#5E5D59">能写字的那一个</span></div></div><div class="sx-pair" style="--c:#70B2B2;--soft:#B9D9D4;--i:2"><i></i><div><b>潟湖青 · 浪</b><button class="sx-hex" type="button" data-sx-copy="#70B2B2">#70B2B2</button><button class="sx-hex" type="button" data-sx-copy="#B9D9D4">#B9D9D4</button></div></div><div class="sx-pair" style="--c:#8C89CD;--soft:#D5C8DF;--i:3"><i></i><div><b>藤紫 · 丁香</b><button class="sx-hex" type="button" data-sx-copy="#8C89CD">#8C89CD</button><button class="sx-hex" type="button" data-sx-copy="#D5C8DF">#D5C8DF</button><span class="sx-k" style="display:block;color:#5E5D59">茶芽的对面</span></div></div><div class="sx-pair" style="--c:#CF6872;--soft:#EBCCCB;--i:4"><i></i><div><b>莓红 · 腮红</b><button class="sx-hex" type="button" data-sx-copy="#CF6872">#CF6872</button><button class="sx-hex" type="button" data-sx-copy="#EBCCCB">#EBCCCB</button><span class="sx-k" style="display:block;color:#5E5D59">草莓酱的颜色</span></div></div><div class="sx-pair" style="--c:#D8C0A1;--soft:#E6D5BB;--i:5"><i></i><div><b>沙 · 麦</b><button class="sx-hex" type="button" data-sx-copy="#D8C0A1">#D8C0A1</button><button class="sx-hex" type="button" data-sx-copy="#E6D5BB">#E6D5BB</button></div></div></div></div>' },
      { t: 'p', v: '点缀色写字时要看够不够深：暮蓝在纸上有 7.2:1，什么字号都能用；藤紫和莓红只够大字，所以只用在小标题和装饰性的大字上 —— 比如上面那个紫色的小标题。' },
      { t: 'h3', v: '选中的文字' },
      { t: 'p', v: '用鼠标选中这一段试试。选中的底色是茶芽加 50% 透明，文字保持原来的颜色，浅色下对比度 10.7:1，深色下 7.2:1 —— 选中了也照样好读。' },
      { t: 'hr' },
      { t: 'h2', v: '02 字体：读的用衬线，点的用无衬线' },
      { t: 'p', v: '英文正文、导语和引文优先用 nijiehon Serif。遇到缺字或字体无法加载时，依次尝试 Georgia、Gelasio 和 Times New Roman。标题和导航用 Google Sans，装饰性大字用 Kawoszeh，中文用系统黑体。' },
      { t: 'html', v: '<div class="sx sx-wide sx-type"><label class="sx-type__in"><span>在这里打字试试</span><input class="sx-input" type="text" maxlength="48" value="Design. Think. Create." placeholder="Design. Think. Create." data-sx-type></label><div class="sx-type__row"><div><b>Google Sans</b><span>标题 · 导航 · 按钮</span></div><div class="sx-type__out" style="font-family:var(--font);font-weight:700;letter-spacing:-.02em" data-sx-type-out>Design. Think. Create.</div></div><div class="sx-type__row"><div><b>nijiehon Serif</b><span>正文 · 导语 · 引文</span></div><div class="sx-type__out" style="font-family:var(--font-serif)" data-sx-type-out>Design. Think. Create.</div></div><div class="sx-type__row"><div><b>Kawoszeh</b><span>装饰 · 只用大字</span></div><div class="sx-type__out" style="font-family:var(--font-deco);font-variant-numeric:oldstyle-nums;font-size:clamp(30px,4.6vw,52px)" data-sx-type-out>Design. Think. Create.</div></div><div class="sx-type__row"><div><b>等宽</b><span>版本号 · 数据</span></div><div class="sx-type__out" style="font-family:var(--font-mono);font-size:clamp(18px,2.4vw,26px)" data-sx-type-out>Design. Think. Create.</div></div></div>' },
      { t: 'quote', v: '英文正文用 nijiehon Serif，中文正文用黑体。宋体在屏幕上，尤其在 Windows 上，小字号容易发虚。' },
      { t: 'p', v: '数字也分两种：要读的地方用等高的数字，日期、价格一眼就能对齐；装饰的地方反过来，用高高低低的起伏数字，像手写的一样。' },
      { t: 'html', v: '<div class="sx sx-nums"><div><strong style="font-family:var(--font-serif)">2026 · 1234567890</strong><span>要读的地方 · 等高数字</span></div><div><strong style="font-family:var(--font-deco);font-variant-numeric:oldstyle-nums">2026 · 1234567890</strong><span>装饰的地方 · 起伏数字</span></div></div>' },
      { t: 'h3', v: '字号' },
      { t: 'p', v: '十档字号会随屏幕宽度连续缩放，不是到了某个宽度突然跳一下。在电脑上拖动窗口宽度试试，右边是此刻的实际像素。' },
      { t: 'html', v: '<div class="sx sx-ladder"><div><div><b>首屏大标题</b><span>48 → 80</span></div><strong style="font-size:var(--fs-display);font-family:var(--font);font-weight:700">Design.</strong><output>—</output></div><div><div><b>宣言</b><span>32 → 64</span></div><strong style="font-size:var(--fs-statement);font-family:var(--font-serif);font-weight:400">Meaning.</strong><output>—</output></div><div><div><b>文章标题</b><span>32 → 52</span></div><strong style="font-size:var(--fs-h1);font-family:var(--font);font-weight:700">一套够用的规范</strong><output>—</output></div><div><div><b>区块标题</b><span>28 → 36</span></div><strong style="font-size:var(--fs-h2);font-family:var(--font);font-weight:700">纸、墨和一株芽</strong><output>—</output></div><div><div><b>小标题</b><span>23 → 32</span></div><strong style="font-size:var(--fs-h3);font-family:var(--font);font-weight:600">形状会说话</strong><output>—</output></div><div><div><b>卡片标题</b><span>20 → 24</span></div><strong style="font-size:var(--fs-h4);font-family:var(--font);font-weight:600">作品是主角</strong><output>—</output></div><div><div><b>导语</b><span>20 → 24</span></div><strong style="font-size:var(--fs-lead);font-family:var(--font-serif);font-weight:400">一张暖色的纸。</strong><output>—</output></div><div><div><b>正文</b><span>18 → 20</span></div><strong style="font-size:var(--fs-text);font-family:var(--font-serif);font-weight:400">读的用衬线，像在读书。</strong><output>—</output></div><div><div><b>界面</b><span>16</span></div><strong style="font-size:var(--fs-ui);font-family:var(--font);font-weight:500">导航 · 按钮 · 标签</strong><output>—</output></div><div><div><b>小字</b><span>14</span></div><strong style="font-size:var(--fs-small);font-family:var(--font);font-weight:400">日期、图注和说明</strong><output>—</output></div></div>' },
      { t: 'hr' },
      { t: 'h2', v: '03 版面与间距' },
      { t: 'p', v: '页面是 12 栏，最宽 1432px，页边距随屏幕宽度从 32px 长到 80px。上面的东西都对齐到栏上。' },
      { t: 'html', v: '<div class="sx sx-wide sx-page" data-sx-auto aria-label="12 栏网格上排好的一页"><div class="sx-page__cols"><i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i><i style="--i:3"></i><i style="--i:4"></i><i style="--i:5"></i><i style="--i:6"></i><i style="--i:7"></i><i style="--i:8"></i><i style="--i:9"></i><i style="--i:10"></i><i style="--i:11"></i></div><div class="sx-page__body"><div class="a" style="--i:0"></div><div class="b" style="--i:1"></div><div class="c" style="--i:2"></div><div class="d" style="--i:3"></div><div class="e" style="--i:4"></div><div class="f" style="--i:5"></div></div><span class="sx-page__tag" style="left:6%;top:2%">12 栏</span><span class="sx-page__tag" style="right:6%;top:2%">最宽 1432px</span><span class="sx-page__tag" style="left:1%;bottom:3%">页边距 32 → 80</span></div>' },
      { t: 'p', v: '从按钮里的缝隙到区块之间的留白，都从同一把 12 级的尺子上取，全是 4 的倍数。' },
      { t: 'html', v: '<div class="sx sx-space" data-sx-auto><div><b>space-1</b><i style="--v:4;--c:#8F9755;--i:0"></i><span>4px · 图标和字</span></div><div><b>space-2</b><i style="--v:8;--c:#8F9755;--i:1"></i><span>8px</span></div><div><b>space-3</b><i style="--v:12;--c:#8F9755;--i:2"></i><span>12px</span></div><div><b>space-4</b><i style="--v:16;--c:#8F9755;--i:3"></i><span>16px · 按钮内边距</span></div><div><b>space-5</b><i style="--v:24;--c:#8C89CD;--i:4"></i><span>24px · 卡片之间</span></div><div><b>space-6</b><i style="--v:32;--c:#8C89CD;--i:5"></i><span>32px</span></div><div><b>space-7</b><i style="--v:40;--c:#8C89CD;--i:6"></i><span>40px</span></div><div><b>space-8</b><i style="--v:48;--c:#8C89CD;--i:7"></i><span>48px</span></div><div><b>space-9</b><i style="--v:64;--c:#CF6872;--i:8"></i><span>64px</span></div><div><b>space-10</b><i style="--v:80;--c:#CF6872;--i:9"></i><span>80px</span></div><div><b>space-11</b><i style="--v:96;--c:#CF6872;--i:10"></i><span>96px</span></div><div><b>space-12</b><i style="--v:160;--c:#CF6872;--i:11"></i><span>160px · 区块上下</span></div><div style="margin-top:8px"><span></span><span class="sx-k"><span style="color:#8F9755">●</span> 组件里面　<span style="color:#8C89CD">●</span> 组件之间　<span style="color:#CF6872">●</span> 区块之间</span><span></span></div></div>' },
      { t: 'hr' },
      { t: 'h2', v: '04 圆角：控件看高度，面看大小，嵌套看外框' },
      { t: 'p', v: '三条规则就能算出所有圆角：控件的圆角是高度的四分之一；面越大越圆，卡片 18px；套在里面的圆角和外框同心。拖一下滑块看看。' },
      { t: 'html', v: '<div class="sx sx-rad"><div class="sx-panel" data-sx-rbox style="--h:40"><span class="sx-k">控件：圆角 = 高度 ÷ 4</span><div class="sx-rad__stage"><span class="sx-rad__btn">按钮</span></div><input class="sx-range" type="range" min="24" max="64" step="4" value="40" data-sx-range="h" aria-label="控件高度"><span class="sx-read">高 <b data-sx-out="v">40</b>px → 圆角 <b data-sx-out="q">10</b>px</span></div><div class="sx-panel" data-sx-rbox style="--p:8"><span class="sx-k">嵌套：内角 = 外角 − 间距</span><div class="sx-rad__stage"><div class="sx-rad__out"><div class="sx-rad__in">同心</div></div></div><input class="sx-range" type="range" min="4" max="20" step="2" value="8" data-sx-range="p" aria-label="间距"><span class="sx-read">外角 24 − 间距 <b data-sx-out="v">8</b> = 内角 <b data-sx-out="c">16</b>px</span></div></div>' },
      { t: 'html', v: '<div class="sx sx-panel sx-shapes"><div><i style="width:64px;height:24px;border-radius:999px;--c:#EDF1C8"></i>标签<br>胶囊</div><div><i style="width:84px;height:40px;border-radius:10px;--c:#141413"></i>按钮<br>10</div><div><i style="width:96px;height:72px;border-radius:14px;--c:#D5C8DF"></i>浮层、图片<br>14</div><div><i style="width:112px;height:96px;border-radius:18px;--c:#E3DACC"></i>卡片<br>18</div><div><i style="width:132px;height:120px;border-radius:24px;--c:#C5DBE9"></i>展示卡<br>24</div></div>' },
      { t: 'quote', v: '小圆角的矩形 = 能点、会发生动作；胶囊 = 标签和状态。两种形状不混用，所以按钮不做成胶囊。' },
      { t: 'hr' },
      { t: 'h2', v: '05 组件' },
      { t: 'p', v: '控件只有三种高度：32、40、48，默认 40。一个画面里最多一个实心的主按钮，最大的那一档只在首屏用。悬停 200ms，按下缩到 97%。' },
      { t: 'html', v: '<div class="sx sx-panel sx-ui"><span class="sx-k">把鼠标放上去、按下去试试</span><div><span class="sx-k sx-mono">32 · 小</span><button class="sx-btn sx-btn--primary sx-btn--sm" type="button">主按钮</button><button class="sx-btn sx-btn--soft sx-btn--sm" type="button">次按钮</button><button class="sx-btn sx-btn--ghost sx-btn--sm" type="button">细边按钮</button></div><div><span class="sx-k sx-mono">40 · 默认</span><button class="sx-btn sx-btn--primary" type="button">主按钮</button><button class="sx-btn sx-btn--soft" type="button">次按钮</button><button class="sx-btn sx-btn--ghost" type="button">细边按钮</button></div><div><span class="sx-k sx-mono">48 · 首屏</span><button class="sx-btn sx-btn--primary sx-btn--lg" type="button">主按钮</button><button class="sx-btn sx-btn--ghost sx-btn--lg" type="button">细边按钮</button></div><div><span class="sx-k sx-mono">标签</span><span class="sx-tag">设计</span><span class="sx-tag">规范</span><span class="sx-tag">字体</span></div><div><span class="sx-k sx-mono">输入框</span><input class="sx-input" type="text" placeholder="点一下，看焦点光圈" style="flex:1;max-width:340px" aria-label="试试输入框"></div></div>' },
      { t: 'hr' },
      { t: 'h2', v: '06 动效：安静的纸，华丽的时刻', c: 'jam' },
      { t: 'p', v: '动效分两层。界面层是小动作：快、轻、不打扰，你一动手它就回应，从不让人等。叙事层是讲故事的大场面：画面钉住，跟着滚动推进，一屏只演一出。两层用的是同一套「纸的动作」，所以再华丽也像发生在纸上。' },
      { t: 'html', v: '<div class="sx sx-panel" data-sx-box data-sx-auto><div class="sx-bar"><span class="sx-k">每条都按真实时长跑一遍</span><button class="sx-play" type="button" data-sx-play>再跑一遍</button></div><div class="sx-dur"><span class="sx-dur__h">界面层 · 一动手就有回应</span><div><span>即时反馈</span><s><i style="--d:60;--c:#8F9755"></i></s><code>60ms</code></div><div><span>按下</span><s><i style="--d:120;--c:#8F9755"></i></s><code>120ms</code></div><div><span>悬停、菜单</span><s><i style="--d:200;--c:#8F9755"></i></s><code>200ms</code></div><div><span>弹窗</span><s><i style="--d:300;--c:#8F9755"></i></s><code>300ms</code></div><div><span>卡片浮起</span><s><i style="--d:450;--c:#8F9755"></i></s><code>450ms</code></div><span class="sx-dur__h">叙事层 · 讲故事的大场面</span><div><span>入场</span><s><i style="--d:900;--c:#8C89CD"></i></s><code>900ms</code></div><div><span>整屏过渡</span><s><i style="--d:1000;--c:#8C89CD"></i></s><code>1000ms</code></div></div></div>' },
      { t: 'h3', v: '五条曲线' },
      { t: 'p', v: '同样的时长，曲线不同，感觉就完全不同。按下要干脆，悬停要顺，小惊喜会冲过头再弹回来，入场像纸慢慢落定。点「慢放」看得更清楚。' },
      { t: 'html', v: '<div class="sx sx-panel" data-sx-box data-sx-auto><div class="sx-bar"><span class="sx-k">五条曲线 · 小球按各自的时长和曲线跑</span><span style="display:flex;gap:8px"><button class="sx-play" type="button" data-sx-slow aria-pressed="false">慢放 ×5</button><button class="sx-play" type="button" data-sx-play>播放</button></span></div><div class="sx-curves"><div class="sx-curve" style="--c:#8F9755;--d:120;--e:cubic-bezier(0.32,0.72,0,1)"><svg viewBox="0 0 52 52" aria-hidden="true"><rect x="0.5" y="0.5" width="51" height="51" rx="8"/><path d="M4 48 C18.1 16.3 4.0 4.0 48 4"/></svg><div><b>按下</b><code>120ms · 0.32 0.72 0 1</code></div><div class="sx-curve__track"><i></i></div></div><div class="sx-curve" style="--c:#3C5387;--d:200;--e:cubic-bezier(0.165,0.84,0.44,1)"><svg viewBox="0 0 52 52" aria-hidden="true"><rect x="0.5" y="0.5" width="51" height="51" rx="8"/><path d="M4 48 C11.3 11.0 23.4 4.0 48 4"/></svg><div><b>悬停、菜单</b><code>200ms · 0.165 0.84 0.44 1</code></div><div class="sx-curve__track"><i></i></div></div><div class="sx-curve" style="--c:#CF6872;--d:300;--e:cubic-bezier(0.34,1.3,0.64,1)"><svg viewBox="0 0 52 52" aria-hidden="true"><rect x="0.5" y="0.5" width="51" height="51" rx="8"/><path d="M4 48 C19.0 -9.2 32.2 4.0 48 4"/></svg><div><b>小惊喜</b><code>300ms · 0.34 1.3 0.64 1</code></div><div class="sx-curve__track"><i></i></div></div><div class="sx-curve" style="--c:#8C89CD;--d:900;--e:cubic-bezier(0.16,1,0.3,1)"><svg viewBox="0 0 52 52" aria-hidden="true"><rect x="0.5" y="0.5" width="51" height="51" rx="8"/><path d="M4 48 C11.0 4.0 17.2 4.0 48 4"/></svg><div><b>纸页落定</b><code>900ms · 0.16 1 0.3 1</code></div><div class="sx-curve__track"><i></i></div></div><div class="sx-curve" style="--c:#70B2B2;--d:1000;--e:cubic-bezier(0.4,0,0.6,1)"><svg viewBox="0 0 52 52" aria-hidden="true"><rect x="0.5" y="0.5" width="51" height="51" rx="8"/><path d="M4 48 C21.6 48.0 30.4 4.0 48 4"/></svg><div><b>跟随滚动</b><code>1000ms · 0.4 0 0.6 1</code></div><div class="sx-curve__track"><i></i></div></div></div></div>' },
      { t: 'h3', v: '一出完整的戏' },
      { t: 'p', v: '往下滚动：下面这块会钉在屏幕上，文字像墨水一样一个词一个词地渗出来，图片像裁开纸一样展开，最后一笔线描出来。往回滚，一切倒着走。' },
      { t: 'html', v: '<div class="sx sx-wide sx-scene" data-sx-scene><div class="sx-scene__stick"><div class="sx-scene__card"><div><div class="sx-scene__say"><span>设计</span><span>是在</span><span>人与世界</span><span>之间，</span><span>建立</span><span>意义、</span><span>连接</span><span>与</span><span>温度。</span></div><div class="sx-scene__steps"><span>墨迹显影</span><span>裁纸展开</span><span>描线</span></div><div class="sx-scene__bar" aria-hidden="true"><i></i></div></div><div class="sx-scene__pic"><svg viewBox="0 0 400 300" role="img" aria-label="示例画面：沙色山丘、苔绿坡地和一个茶芽色的太阳"><rect width="400" height="300" fill="#C5DBE9"/><circle cx="300" cy="86" r="34" fill="#8F9755"/><path d="M0 230 C70 180 140 185 210 222 C270 254 330 236 400 200 L400 300 L0 300 Z" fill="#D8C0A1"/><path d="M0 262 C90 236 170 246 250 270 C310 288 360 282 400 270 L400 300 L0 300 Z" fill="#7C9D74"/><path d="M120 120 l4 9 10 1 -8 6 3 10 -9-5 -9 5 3-10 -8-6 10-1z" fill="#FAF9F5"/><path data-sx-draw pathLength="1" d="M40 196 C80 150 120 160 150 130 S210 70 262 92 S292 120 300 86" fill="none" stroke="#141413" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div></div></div>' },
      { t: 'h3', v: '纸的五个动作' },
      { t: 'p', v: '所有动效都由这五个动作组合出来。每张卡片进入视野时会演一次，也可以点「重播」。' },
      { t: 'html', v: '<div class="sx sx-wide sx-moves"><div class="sx-move" data-sx-box data-sx-auto><div class="sx-move__demo"><div class="sx-ink"><span style="--i:0">纸上的</span><span style="--i:1">字，</span><span style="--i:2">慢慢</span><span style="--i:3">显出来。</span></div></div><b>墨迹显影</b><span>透明度和一点模糊一起退去，像墨水渗进纸里。用在大字句子上，跟着滚动一个词一个词地出来。</span><code>透明度 .15 → 1 · 模糊 3px → 0</code><button class="sx-play" type="button" data-sx-play>重播</button></div><div class="sx-move" data-sx-box data-sx-auto><div class="sx-move__demo"><div class="sx-sheets"><i style="--c:#E3DACC;--r:-8deg;--tilt:-8deg;--i:0;left:0px"></i><i style="--c:#D5C8DF;--r:3deg;--tilt:3deg;--i:1;left:44px"></i><i style="--c:#EBCCCB;--r:9deg;--tilt:9deg;--i:2;left:88px"></i></div></div><b>纸页落定</b><span>上浮、淡入，再带一点倾斜，像一张纸被轻轻放到桌上。卡片和列表入场都用它。</span><code>位移 24px · 900ms · 依次间隔 60ms</code><button class="sx-play" type="button" data-sx-play>重播</button></div><div class="sx-move" data-sx-box data-sx-auto><div class="sx-move__demo"><svg class="sx-draw" viewBox="0 0 240 70" aria-hidden="true"><path pathLength="1" d="M8 50 C40 10 70 60 100 34 S150 8 178 36 S214 58 232 22"/></svg></div><b>描线</b><span>分隔线、下划线、线路图像被一笔画出来，速度均匀，进入视野时画一次。</span><code>300px/s · 圆头</code><button class="sx-play" type="button" data-sx-play>重播</button></div><div class="sx-move" data-sx-box data-sx-auto><div class="sx-move__demo"><div class="sx-cut"><svg viewBox="0 0 400 175" aria-hidden="true"><rect width="400" height="175" fill="#EBCCCB"/><circle cx="90" cy="70" r="30" fill="#CF6872"/><path d="M0 130 C100 100 220 150 400 110 L400 175 L0 175Z" fill="#E6D5BB"/></svg></div></div><b>裁纸展开</b><span>画面沿着裁切线从框里「长」出来，同时从微微放大落回原样。</span><code>裁切 12% → 0 · 画面 1.12 → 1</code><button class="sx-play" type="button" data-sx-play>重播</button></div><div class="sx-move"><div class="sx-move__demo"><div class="sx-lift">把鼠标移到这张卡片上</div></div><b>纸张浮起</b><span>悬停时抬起 4px，出现很淡的影子，像纸从桌面掀起；按下去缩到 97%。</span><code>悬停 450ms · 按下 120ms · 缩放 .97</code><button class="sx-btn sx-btn--primary sx-btn--sm" type="button" style="justify-self:start">按一下试试</button></div></div>' },
      { t: 'h3', v: '六条规矩' },
      { t: 'ul', v: ['一屏只演一出：同一屏里最多一个大场面，其他地方保持安静。', '内容先在，动效后到：文字和图片默认看得见，入场只播一次；跟着滚动的场景可以来回。', '只动四样东西：位移、缩放、透明度、裁切，模糊最多 4px，保证每秒 60 帧。', '时长有上限：界面层不超过 450ms，叙事层不超过 1.2 秒；位移只用 4、8、24、40px。', '尊重系统设置：开了「减少动态效果」，一律换成淡入，钉住的场景直接显示最后的画面。', '手机上减配：位移减半，不做模糊，钉住的场景缩短。'] },
      { t: 'hr' },
      { t: 'p', v: 'Quiet pages, bright moments.', c: 'wisteria', f: 'deco' },
      { t: 'p', v: '这份规范会跟着网站一起长。新的颜色、新的动作，都会先在这里试过，再放到页面上。' }
    ]});

  /* ===== Characters · Character ===== */
  add({ slug: 'character-relations', section: 'characters', cat: 'character', date: '2026-08-01', read: 6, weight: 4,
    title: L('角色关系图：谁欠谁一句话', '角色關係圖：誰欠誰一句話',
             'Relationship chart: who owes whom a sentence', '関係図：誰が誰に一言を負っているか'),
    lede:  L('把没说出口的话画成线，关系图立刻就立体了。',
             '把沒說出口的話畫成線，關係圖立刻就立體了。',
             'Draw the unsaid sentences as lines, and the chart immediately gains depth.',
             '言えなかった一言を線にすると、関係図は一気に立体になる。'),
    tags: [L('角色','角色','Characters','キャラクター'), L('角色关系','角色關係','Character','人物関係')],
    body: [
      { t: 'p', v: '一开始我按"认识 / 不认识"画线，画完发现毫无信息量 —— 一张所有人都连着所有人的网。' },
      { t: 'p', v: '后来改成按"欠对方一句什么话"来连，整张图才活过来。拉欠祈一句道歉，祈欠草莓酱一句实话，夏花谁都不欠。这样一写，性格就不用再解释了。' },
      { t: 'figure', cap: '关系图 · 第二版' }
    ]});

  add({ slug: 'silence-design', section: 'characters', cat: 'character', date: '2026-07-27', read: 5, weight: 3,
    title: L('怎么设计一个不说话的角色', '怎麼設計一個不說話的角色',
             'How to design a character who does not speak', '喋らないキャラクターの設計'),
    lede:  L('台词是最省事的塑造手段，去掉它之后才知道设计够不够。',
             '台詞是最省事的塑造手段，去掉它之後才知道設計夠不夠。',
             'Dialogue is the laziest way to build a character. Remove it and you find out whether the design is enough.',
             '台詞は最も手軽な造形手段だ。それを外して初めて、設計が足りているか分かる。'),
    tags: [L('角色','角色','Characters','キャラクター'), L('角色关系','角色關係','Character','人物関係')],
    body: [
      { t: 'p', v: '不说话的角色，全部信息只能靠三样东西传达：站姿、视线方向，以及别人看他的反应。' },
      { t: 'quote', v: '沉默的角色最难藏拙 —— 设计上任何一点偷懒都会被看见。' },
      { t: 'p', v: '拉就是这么来的。他一句台词都没有，但每次出现，旁边的人都会先看他一眼再开口。这一眼就是他的台词。' }
    ]});

  /* ===== Characters · Illustrations ===== */
  add({ slug: 'oc-lineup', section: 'characters', cat: 'illustrations', date: '2026-07-24', read: 4, weight: 3,
    title: L('全员合影：五个人怎么站', '全員合影：五個人怎麼站',
             'Group shot: how five people stand', '集合絵：五人はどう並ぶか'),
    lede:  L('一张合影里的站位，其实已经把关系全说完了。',
             '一張合影裡的站位，其實已經把關係全說完了。',
             'Where everyone stands in a group shot already says everything about their relationships.',
             '集合写真の立ち位置は、それだけで関係のすべてを語っている。'),
    tags: [L('角色','角色','Characters','キャラクター'), L('角色插画','角色插畫','Illustrations','キャライラスト')],
    body: [
      { t: 'p', v: '把谁放中间、谁半个身子在画外、谁看镜头谁不看，决定了读者第一眼认为谁是主角。' },
      { t: 'figure', cap: '合影 · 站位草图' },
      { t: 'p', v: '最后定的版本里，草莓酱在偏左，中间是空的。空着的位置比站着人的位置更有话说。' }
    ]});

  add({ slug: 'expression-sheet', section: 'characters', cat: 'illustrations', date: '2026-07-22', read: 5, weight: 2,
    title: L('表情表：把情绪拆成十二格', '表情表：把情緒拆成十二格',
             'Expression sheet: twelve cells of emotion', '表情表：感情を十二コマに分ける'),
    lede:  L('十二格不是为了画全，是为了找出这个角色不会做的表情。',
             '十二格不是為了畫全，是為了找出這個角色不會做的表情。',
             'The twelve cells are not for completeness — they are to find the expressions this character would never make.',
             '十二コマは網羅のためではない。このキャラが決してしない表情を見つけるためだ。'),
    tags: [L('角色','角色','Characters','キャラクター'), L('角色插画','角色插畫','Illustrations','キャライラスト')],
    body: [
      { t: 'p', v: '画到第九格通常就会卡住，而卡住的那几格，恰恰说明这个角色的边界在哪里。' },
      { t: 'p', v: '祈画不出"沉默"，夏花画不出"急躁"。画不出来不是能力问题，是那个表情不属于他们。' }
    ]});

  /* ===== Characters · Guidebook ===== */
  add({ slug: 'oc-guidebook', section: 'characters', cat: 'guidebook', date: '2026-08-05', read: 4, weight: 3,
    title: L('角色使用规范（草案）', '角色使用規範（草案）',
             'Character usage guidelines (draft)', 'キャラクター利用規範（草案）'),
    lede:  L('关于这些角色可以怎么用、不可以怎么用。',
             '關於這些角色可以怎麼用、不可以怎麼用。',
             'What you may and may not do with these characters.',
             'これらのキャラクターで何をしてよく、何をしてはいけないか。'),
    tags: [L('角色','角色','Characters','キャラクター'), L('设定集','設定集','Guidebook','設定資料')],
    body: [
      { t: 'p', v: '简单说：非商业的二次创作欢迎，商业用途请先问一声，不要改动角色的核心设定。' },
      { t: 'h2', v: '什么算核心设定' },
      { t: 'p', v: '名字、点缀色、以及那句签名台词。其余的服装、发型、场景都可以随便改 —— 那些本来就是给人玩的。' }
    ]});

  /* ===== About · Resources ===== */
  add({ slug: 'regrettable', section: 'research', cat: 'philosophy', date: '2026-10-19', read: 5, weight: 4, pin: true,
    title: L('遗憾的是', '遺憾的',
             'Regrettable', '残念ながら'),
    lede:  L('分享一些我喜爱的歌，被封禁的歌。',
             '分享一些我喜愛的歌，被封禁的歌',
             'Share some songs I love — songs that have been banned.',
             '私の好きな曲、そして発禁になった曲をいくつか紹介したい。'),
    author: '柠檬雪梨LemonSydney',
    menu: true,
    tags: [L('思考','思考','Philosophy','思索'), L('研究','研究','Research','リサーチ'), L('哲学','哲學','philosophy','哲学'), L('音乐','音樂','music','音楽'), L('分享','分享','share','分かち合う')],
    body: [
      { t: 'h2', v: '艺术是属于世界的。' },
      { t: 'p', v: '我一直认为，艺术是属于世界的，是一个时代的符号和证明，当今世界，无论在哪个国家发现新的文物或艺术作品，都可能为全人类的历史研究与文化理解提供珍贵的材料。我们能学习到旧日的文化，不管是技术还是某一种图案纹样，不仅能为日后艺术发展提供参考，也能为科学界研究地球提供论据。' },
      { t: 'p', v: '一个国家因为政见立场不同就封禁文化作品，这是很荒诞的。政治本身就是自由的，多样的，谁都有选择的权力。因为政治立场不同就封禁作品，甚至拘捕作者，这是对不同声音的政治迫害。作品的消失是全人类的损失，是时代的损失。' },
      { t: 'h2', v: '遗憾的' },
      { t: 'h2', v: '还愿-草东没有派对', c: 'jam' },
      { t: 'img', src: 'assets/images/research/regrettable-2.jpg', cap: '还愿-草东没有派对' },
      { t: 'html', v: '<div style="margin:24px 0 16px;padding:18px 20px;background:#FAF9F5;border:1px solid #E8E6DC;border-radius:12px;">\n  <a href="https://shop.redcandlegames.com/" target="_blank" rel="noopener noreferrer"\n     style="display:inline-flex;align-items:center;gap:7px;color:#356AC3;font-size:16px;font-weight:600;text-decoration:none;letter-spacing:-0.2px;">\n    访问赤烛游戏官方商店\n    <span style="font-size:17px;font-weight:400;">↗</span>\n  </a>\n</div>' },
      { t: 'p', v: '游戏《还愿》的歌曲，因维尼熊称呼，被中国大陆封禁，起初，争议似乎主要局限于中国大陆市场。然而，游戏后来也从 Steam 全球商店下架，使事件的影响范围超出了最初的预期。' },
      { t: 'p', v: '2020 年 12 月： 赤烛宣布准备在 GOG 上重新发行，但 GOG 随后取消了发行计划。\n2021 年 3 月： 赤烛通过自己的官方商店重新销售《还愿》。\n2025 年 2 月： 开发商明确表示，没有重新上架 Steam 的计划，也没有 Steam 激活码可供购买。' },
      { t: 'h3', v: '庆幸的是，游戏的音乐还能在中国大陆以外的平台收听。' },
      { t: 'h2', v: '嗵嗵-DOUDOU', c: 'jam' },
      { t: 'img', src: 'assets/images/research/regrettable-3.jpg', cap: '嗵嗵-DOUDOU' },
      { t: 'html', v: '<div style="margin:24px 0 16px;padding:18px 20px;background:#FAF9F5;border:1px solid #E8E6DC;border-radius:12px;">\n  <a href="https://Floruit.show/" target="_blank" rel="noopener noreferrer"\n     style="display:inline-flex;align-items:center;gap:7px;color:#356AC3;font-size:16px;font-weight:600;text-decoration:none;letter-spacing:-0.2px;">\n    跳转至 Floruit.show/嗵嗵\n    <span style="font-size:17px;font-weight:400;">↗</span>\n  </a>\n  <p style="margin:10px 0 0;color:#77766F;font-size:12px;line-height:1.8;">\n    友链是为互助之目的，所指向站点均与 JasperPeng <strong style="color:#5E5D59;font-weight:600;">无隶属或合作关系</strong>，亦不构成对其的认可或背书。\n  </p>\n</div>' },
      { t: 'h3', v: '截至发文，中国大陆官方至今没有对这首歌下架作出任何解释。以下说法也并未得到证实。' },
      { t: 'p', v: '一种说法，《嗵嗵》于2025年3月发行，与中国官方大力宣传歌曲《玉盘》冲突，《玉盘》对于中国大陆和台湾有特殊含义，大陆评论区控评现象严重，反对者继而涌向比《玉盘》热度更高的《嗵嗵》评论区刷不良言论[1]，导致《嗵嗵》下架。然而，目前尚缺乏能够直接证明上述事件之间存在因果关系的可靠证据，因此，这一解释仍应视为未经证实的推测，而非已确认的下架原因。' },
      { t: 'p', v: '一种说法认为，《嗵嗵》下架可能与其歌词引发的争议有关。部分听众或二创创作者对歌词中的生命、死亡及情绪表达进行了较为阴暗的解读，并将其与自我伤害或自杀等主题联系起来。这种解读可能引发部分用户的投诉或举报，进而导致平台对歌曲及相关视频进行审核处理。然而，目前尚缺乏能够证明相关举报确实发生，以及举报直接导致歌曲下架的可靠证据。' },
      { t: 'p', v: '此外，DOUDOU乐队遭受同行恶意举报也是一种未被证实的猜测。' },
      { t: 'p', v: '最后，关于福禄寿乐队过往以及版权方主动下架猜测很容易被证伪，首先，如果因为福禄寿乐队过往而下架作品，那也是福禄寿原账号先被下架封禁，而非DOUDOU账号，原账号《我用什么把你留住》热度比《嗵嗵》高，影响力也更大，没有理由只有《嗵嗵》被下架，其次，如果版权方主动要求下架，不会使全大陆内网无法搜索“嗵嗵”词条，也不会有改歌词版再次被下架。' },
      { t: 'h2', v: '玫瑰色的你-张悬', c: 'jam' },
      { t: 'img', src: 'assets/images/research/regrettable-4.jpg', cap: '玫瑰色的你-张悬' },
      { t: 'html', v: '<div style="margin:24px 0 16px;padding:18px 20px;background:#FAF9F5;border:1px solid #E8E6DC;border-radius:12px;">\n  <a href="https://www.youtube.com/watch?v=CMH-VJ9cvG8"\n     target="_blank"\n     rel="noopener noreferrer"\n     style="display:inline-flex;align-items:center;gap:7px;color:#C05C78;font-size:16px;font-weight:600;text-decoration:none;letter-spacing:-0.2px;">\n    玫瑰色的你MV-张悬（需国际互联网环境）\n    <span style="font-size:17px;font-weight:400;">↗</span>\n  </a>\n</div>' },
      { t: 'p', v: '有较充分的公开资料表明，这首歌的 MV 曾因涉及西藏相关政治符号而遭要求删除，歌曲音频后来也长期在中国大陆音乐平台无法正常收听。但两者的证据强度不同：MV 删除有一份流传的具体指令作为依据，而音频全面下架的具体行政命令及完整因果链，目前仍未获得同等强度的公开证实。' },
      { t: 'p', v: '2014 年 4 月 10 日，一份后来由中国数字时代刊出的网络审查指令写道，张悬《玫瑰色的你》MV 在第 49 秒出现救护车上的人物，其头巾带有 “Free Tibet” 字样，衣服上有雪山狮子旗，随后要求删除该 MV。' },
      { t: 'h2', v: '万千花蕊慈母悲哀-珂拉琪', c: 'jam' },
      { t: 'img', src: 'assets/images/research/regrettable-5.jpg', cap: '万千花蕊慈母悲哀-珂拉琪' },
      { t: 'html', v: '<div style="margin:24px 0 16px;padding:18px 20px;background:#FAF9F5;border:1px solid #E8E6DC;border-radius:12px;">\n  <a href="https://www.youtube.com/watch?v=kkUWlcjmOew"\n     target="_blank"\n     rel="noopener noreferrer"\n     style="display:inline-flex;align-items:center;gap:7px;color:#637D91;font-size:16px;font-weight:600;text-decoration:none;letter-spacing:-0.2px;">\n    万千花蕊慈母悲哀MV-珂拉琪（需国际互联网环境）\n    <span style="font-size:17px;font-weight:400;">↗</span>\n  </a>\n</div>' },
      { t: 'p', v: '2025 年 11 月，bilibili用户发布了标题为“下架歌曲原版《万千花蕊慈母悲哀》”的视频，并称原版在网易云、酷狗、QQ 音乐等平台无法正常获取。StreetVoice 的歌曲评论区也出现过用户报告 QQ 音乐下架的留言。' },
      { t: 'p', v: '较多人支持的观点是歌曲作者珂拉琪乐队成员政见不符合中国大陆所认为的政治正确，因此封禁了此乐队在中国大陆发表的作品。个人看来此做法是非常荒诞的，政治立场的分歧本身，不应成为剥夺创作者表达权利、阻止公众接触文化作品的理由。封禁不同的声音，最终只是掩耳盗铃。' },
      { t: 'p', v: 'Pray for world peace.', c: 'dusk', f: 'deco' },
      { t: 'hr' },
      { t: 'p', v: '[1]不良言论：此处特指中国大陆所认为的不良言论，对全世界范围内无适用性。' }
    ]});

  add({ slug: 'brush-pack', section: 'about', cat: 'resources', date: '2026-08-04', read: 3, weight: 2, pin: true,
    title: L('常用笔刷与纸纹打包', '常用筆刷與紙紋打包',
             'A pack of the brushes and paper textures I actually use', 'よく使うブラシと紙テクスチャの配布'),
    lede:  L('这三年基本只用这七支笔。', '這三年基本只用這七支筆。',
             'For three years I have used essentially these seven brushes.',
             'この三年、ほぼこの七本しか使っていない。'),
    tags: [L('资源','資源','Resources','リソース')],
    body: [
      { t: 'p', v: '试过很多笔刷，最后固定下来的只有七支：三支线稿、两支上色、一支纹理、一支橡皮。' },
      { t: 'p', v: '数量少的好处是肌肉记忆稳定 —— 不用在每一步都停下来挑工具。' }
    ]});

  /* ===== About · Guidelines ===== */
  add({ slug: 'logos', section: 'about', cat: 'guidelines', date: '2026-08-12', read: 1, weight: 2,
    title: L('标识系统', '標識系統', 'The logo system', 'ロゴシステム'),
    lede:  L('一个字母能承担多少识别度。', '一個字母能承擔多少識別度。',
             'How much recognisability a single letter can carry.',
             '一文字がどれだけの識別性を担えるか。'),
    tags: [L('规范','規範','Guidelines','ガイドライン'), L('标识','標識','Logos','ロゴ')],
    body: [
      { t: 'p', v: '标识就是一个圆角方块加一个 J。越简单的东西越经得起缩小 —— 16 像素下还认得出来，才算合格。' },
      { t: 'p', v: '测试方法：把它缩到浏览器标签页那么大，隔一米看。看不出来就重做。' }
    ]});

  /* ===== About · Miscellaneous ===== */
  add({ slug: 'archive-naming', section: 'about', cat: 'misc', date: '2026-07-20', read: 4, weight: 2,
    title: L('文件命名：给未来的自己留线索', '檔案命名：給未來的自己留線索',
             'File naming: leaving clues for your future self', 'ファイル命名：未来の自分に手がかりを残す'),
    lede:  L('三年后你不会记得 final_v3_真的最终.psd 里是什么。',
             '三年後你不會記得 final_v3_真的最終.psd 裡是什麼。',
             'In three years you will not remember what was inside final_v3_really_final.psd.',
             '三年後、final_v3_本当に最終.psd の中身は思い出せない。'),
    tags: [L('杂项','雜項','Miscellaneous','その他')],
    body: [
      { t: 'p', v: '现在统一用「日期-项目-用途-版本」，全小写，用短横线。丑，但三年后还能搜到。' },
      { t: 'quote', v: '命名规范是写给未来的自己看的，不是写给现在的自己看的。' }
    ]});

  add({ slug: 'workspace', section: 'about', cat: 'misc', date: '2026-07-18', read: 3, weight: 1,
    title: L('桌面：一张长期在变的照片', '桌面：一張長期在變的照片',
             'The desk: one photograph that keeps changing', '机の上：ずっと変わり続ける一枚'),
    lede:  L('每隔一段时间拍一次工位，比日记诚实得多。',
             '每隔一段時間拍一次工位，比日記誠實得多。',
             'Photographing the desk now and then is far more honest than a diary.',
             '時々デスクを撮る。日記よりずっと正直だ。'),
    tags: [L('杂项','雜項','Miscellaneous','その他')],
    body: [
      { t: 'p', v: '桌上摆着什么，基本等于最近在忙什么。翻一遍这些照片，比翻备忘录清楚。' },
      { t: 'figure', cap: '2026 年 7 月 · 工位' }
    ]});

  /* ---------- 图片路径 ----------
     这里只写 slug，不写扩展名。真实文件名由 build.ps1 扫描 assets/images
     得出，写进 js/assets.js（在本文件之前加载）。

     换图：找到 assets/images/<板块目录>/<slug>.jpg（少数是 .png），
     用自己的图盖掉同名文件即可，什么都不用删、构建也不用跑。
     换成别的扩展名的话丢进同一个目录，再双击「刷新图片.cmd」重排一次序。
     下面那个 .png 兜底只在「清单里查不到这个 slug」时才用得上，
     真走到那一步还有 main.js 的 img error 兜底会逐个换扩展名重试。 */
  var ASSETS = w.JP_ASSETS || {};
  function assetOf(dir, slug) {
    return ASSETS[dir + '/' + slug] || ('assets/images/' + dir + '/' + slug + '.png');
  }

  /* 统一补全默认字段 */
  A.forEach(function (a) {
    a.author = a.author || 'JasperPeng';
    a.cover  = assetOf(dirOf(a.section), a.slug);
    a.bodyLang = 'zh-Hans';        /* 正文目前只有中文，非中文界面会提示 */
    /* 推荐权重收进 1–5 的整数；没写、写错都当 3 */
    var wt = Math.round(+a.weight);
    a.weight = (wt >= 1 && wt <= 5) ? wt : 3;
    a.pin = a.pin === true;
  });
  /* 立绘（Figma 批注要求 PNG 透明背景） */
  CHARACTERS.forEach(function (c) { c.art = assetOf('characters', c.slug); });
  /* 漫画：封面走同一套清单；条漫页面由 build.ps1 扫 assets/comics/<slug>/ 写进 JP_COMIC_PAGES */
  var PAGES = w.JP_COMIC_PAGES || {};
  COMICS.forEach(function (c) {
    c.cover = assetOf('comics', c.slug);
    c.pages = PAGES[c.slug] || [];
  });

  function dirOf(key) {
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].key === key) return SECTIONS[i].dir;
    return 'works';
  }

  w.JP = { SECTIONS: SECTIONS, ARTICLES: A, CHARACTERS: CHARACTERS, COMICS: COMICS, VERSION: VERSION, BOARD: BOARD };

})(window);
