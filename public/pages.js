/* pages.js — 每个菜单项对应的页面定义 */
(function () {
  // 通用：产品落地页特性卡
  const F = (icon, c, t, d) => ({ icon, c, title: t, text: d });

  const REG = {};

  /* ===== 内容创作 ===== */
  REG['/content'] = {
    title: '内容创作', type: 'hub', kicker: '内容创作',
    h1: '把灵感变成内容，一站创作与排期',
    sub: '专栏长文、视频脚本、发布排期与数据榜单，起爆引擎 帮你把内容生产到分发的链路串起来。',
    cards: [
      { icon: '📝', title: '专栏创作', text: 'AI 辅助写长文、串推文串，一键改写成多平台格式。', href: '/zh/content' },
      { icon: '📅', title: '发布排期', text: '把草稿排进日历队列，到点提醒或自动发布。', href: '/zh/publish' },
      { icon: '🎬', title: '视频创作', text: '根据主题生成短视频脚本与分镜提示。', href: '/zh/ai-video' },
      { icon: '🔥', title: 'X 起爆榜', text: '追踪正在起爆的推文、创作者与话题。', href: '/rank' },
    ],
  };
  REG['/publish'] = {
    title: '发布排期', type: 'scheduler', kicker: '内容创作 · 发布排期',
    h1: '发布排期，让内容按节奏自动出街',
    sub: '把内容放进队列、设定时间，到点执行。下面是可交互的排期演示（数据存在本地浏览器）。',
    tool: { label: '内容草稿', placeholder: '输入要发布的推文/帖子内容…' },
  };
  REG['/ai-video'] = {
    title: '视频创作', type: 'tool', kicker: '内容创作 · 视频创作',
    h1: '视频创作，主题一键生成脚本',
    sub: '输入主题，生成短视频脚本、分镜与钩子文案（演示生成的为模板示例）。',
    tool: { label: '视频主题', placeholder: '例如：如何用 AI 提升跨境电商转化率', style: 'video', btn: '生成视频脚本' },
  };

  /* ===== 起爆帖监控（真实数据） ===== */
  REG['/hot-tweets'] = {
    title: '起爆帖监控', type: 'monitor', kicker: 'X 营销 · 起爆帖监控',
    h1: '起爆帖监控，抢占高潜力评论区',
    sub: '实时监控正在起爆的推文，按热度/飙升排序，点开即进评论区卡位。数据来自原站接口实时抓取。',
  };

  /* ===== X 营销 / 互动自动化 产品页 ===== */
  const landing = (id, k, h1, sub, feats, cta) => { REG[id] = { title: h1, type: 'landing', kicker: k, h1, sub, features: feats, cta: cta || '安装 起爆引擎 插件' }; };
  landing('/x-auto-promotion', 'X 营销 · X 自动化推广', 'X 自动化推广，让产品出现在相关讨论里',
    '输入产品网址或推文链接，先查看候选帖和留言草稿；也可开启自动推广，每 5 分钟检查一次 X 主页，找到相关讨论就留言。',
    [F('🔎', 'blue', '自动搜索相关讨论', '基于产品与话题匹配高相关帖子，锁定精准流量。'),
     F('✍️', 'green', '结合原帖生成留言', '读懂上下文生成贴合语境的推广评论。'),
     F('⏱️', 'purple', '定时巡检最新帖', '每 5 分钟检查主页，不错过新的相关讨论。')]);
  landing('/xiaohongshu-auto-engagement', '互动自动化 · 小红书', '小红书互动自动化',
    '把点赞、收藏、评论的重复动作交给自动化，按笔记/关键词/博主批量处理，保持自然节奏。',
    [F('❤️', 'pink', '批量点赞收藏', '按规则对目标笔记点赞、收藏。'),
     F('💬', 'orange', 'AI 生成评论', '结合笔记内容生成种草/互动型评论。'),
     F('🛡️', 'green', '风控与去重', '随机间隔、历史去重，降低机械感。')]);
  landing('/ai-facebook-marketing', '互动自动化 · Facebook', 'Facebook 互动自动化',
    '面向社群与主页帖子，自动完成点赞、评论与互动，配合关键词与用户过滤精准触达。',
    [F('👍', 'blue', '帖子自动互动', '对目标帖子按规则点赞与留言。'),
     F('🎯', 'purple', '人群与关键词过滤', '只与相关用户和话题互动。'),
     F('📊', 'green', '互动结果统计', '成功/失败/跳过一目了然。')]);
  landing('/binance-square-auto-engagement', '互动自动化 · 币安广场', '币安广场互动自动化',
    '在币安广场按话题与作者批量互动，抢占加密讨论热区，提升曝光与社区触达。',
    [F('🪙', 'orange', '按币种话题互动', '围绕 BTC/ETH 等热门话题跟进。'),
     F('💬', 'purple', 'AI 评论生成', '生成符合加密语境的评论。'),
     F('⏱️', 'green', '轮次节奏控制', '按间隔与轮次稳定执行。')]);
  REG['/ai-twitter-marketing'] = {
    title: 'X 营销', type: 'hub', kicker: 'X 营销',
    h1: 'X 营销，从推广到互动的全套工具',
    sub: '推广、监控、互动自动化，围绕 X 的增长动作在这里统一管理。',
    cards: [
      { icon: '🚀', title: 'X 自动化推广', text: '让产品出现在相关讨论里。', href: '/zh/x-auto-promotion' },
      { icon: '🔔', title: '起爆帖监控', text: '实时监控高潜力推文。', href: '/zh/hot-tweets' },
      { icon: '🤖', title: 'X 互动自动化', text: '全自动点赞留言闭环。', href: '/zh/x-auto-engagement' },
      { icon: '📕', title: '小红书互动自动化', text: '批量点赞收藏评论。', href: '/zh/xiaohongshu-auto-engagement' },
      { icon: '📘', title: 'Facebook 互动自动化', text: '社群与主页帖子互动。', href: '/zh/ai-facebook-marketing' },
      { icon: '🟡', title: '币安广场互动自动化', text: '抢占加密讨论热区。', href: '/zh/binance-square-auto-engagement' },
    ],
  };

  /* ===== SEO 营销 ===== */
  REG['/submitdir'] = {
    title: '提交外链目录', type: 'directory', kicker: 'SEO 营销 · 提交外链目录',
    h1: '提交外链目录，快速建立外链',
    sub: '整理可提交的外链目录，批量登记与跟踪提交状态（演示数据）。',
    dir: {
      cols: ['目录站点', '权重', '类型', '状态'],
      rows: [
        ['Product Hunt', 'DR 91', '发布平台', 'ok'],
        ['Hacker News', 'DR 92', '社区', 'ok'],
        ['Indie Hackers', 'DR 78', '社区', 'ok'],
        ['BetaList', 'DR 72', '发布平台', 'wait'],
        ['SaaSworthy', 'DR 65', '目录', 'wait'],
        ['AlternativeTo', 'DR 87', '目录', 'ok'],
      ],
    },
  };
  REG['/linksearch'] = {
    title: '外链资源搜索', type: 'directory', kicker: 'SEO 营销 · 外链资源搜索',
    h1: '外链资源搜索，找到高权重投放位',
    sub: '搜索可投稿/可提交的高权重站点资源（演示数据）。',
    dir: {
      cols: ['资源站点', '权重', '可提交类型', '备注'],
      rows: [
        ['dev.to', 'DR 90', '技术文章', '可带 dofollow'],
        ['Medium', 'DR 95', '专栏', 'nofollow'],
        ['Reddit r/SaaS', 'DR 92', '发帖', '需养号'],
        ['Quora', 'DR 91', '问答', '可引流'],
        ['GitHub Awesome', 'DR 98', '仓库收录', 'PR 提交'],
        ['IndieHackers', 'DR 78', '产品页', '可提交'],
      ],
    },
  };
  REG['/linkbuilding'] = {
    title: '外链30天打卡', type: 'directory', kicker: 'SEO 营销 · 外链30天打卡',
    h1: '外链30天打卡，坚持稳定获客',
    sub: '每天提交 1–2 个外链，30 天形成稳定外链增长（演示打卡记录）。',
    dir: {
      cols: ['Day', '外链站点', '类型', '状态'],
      rows: [
        ['Day 1', 'Product Hunt', '发布', 'ok'], ['Day 2', 'dev.to', '文章', 'ok'],
        ['Day 3', 'Reddit', '发帖', 'ok'], ['Day 4', 'Quora', '问答', 'wait'],
        ['Day 5', 'BetaList', '发布', 'wait'],
      ],
    },
  };
  REG['/marketing'] = {
    title: '营销知识库', type: 'articles', kicker: '资源中心 · 营销知识库',
    h1: '营销知识库', sub: '出海与社媒增长的方法论合集（示例文章）。',
    articles: [
      { cat: '增长', icon: '📈', t: 'X 起爆帖机制：为什么有的推文 1 小时破百万曝光' },
      { cat: 'SEO', icon: '🔗', t: '30 天外链计划：从 0 到稳定自然流量' },
      { cat: '内容', icon: '✍️', t: 'AI 评论怎么写才不像机器人' },
      { cat: '社群', icon: '💬', t: '评论区卡位的 5 个时机' },
      { cat: '变现', icon: '💰', t: '独立开发者冷启动的社媒打法' },
      { cat: '工具', icon: '🧰', t: '社媒自动化工具横评' },
    ],
  };
  REG['/courses'] = {
    title: '营销课程', type: 'articles', kicker: '资源中心 · 营销课程',
    h1: '营销课程', sub: '系统学习社媒增长与自动化（示例课程）。',
    articles: [
      { cat: '基础', icon: '🎓', t: 'X 增长入门：账号定位与内容节奏' },
      { cat: '进阶', icon: '🚀', t: '起爆帖监控与评论区卡位实战' },
      { cat: '自动化', icon: '🤖', t: '用 起爆引擎 搭建自动互动流水线' },
      { cat: 'SEO', icon: '🔎', t: '外链建设与独立站冷启动' },
      { cat: '出海', icon: '🌍', t: '出海产品从 0 到 1 的社媒增长' },
      { cat: '实战', icon: '🧪', t: '案例拆解：一条推文如何带来 500 注册' },
    ],
  };
  REG['/blog'] = {
    title: '增长博客', type: 'articles', kicker: '资源中心 · 增长博客',
    h1: '增长博客', sub: '起爆引擎 团队与你分享 X / 社媒增长的最新实践。',
    articles: [
      { cat: '产品更新', icon: '🆕', t: '起爆引擎 起爆榜上线：实时追踪起爆信号' },
      { cat: '增长', icon: '📈', t: '如何在 24 小时内抢占热点评论区' },
      { cat: 'AI', icon: '🤖', t: 'AI 留言 agent：保持自然语气的 5 个技巧' },
      { cat: '案例', icon: '📊', t: '一个 SaaS 用自动互动 30 天涨粉 1.2 万' },
      { cat: 'SEO', icon: '🔗', t: '外链目录提交清单（附权重）' },
      { cat: '教程', icon: '📚', t: '从零配置全自动 X 互动' },
    ],
  };
  REG['/docs'] = {
    title: '帮助文档', type: 'docs', kicker: '资源中心 · 帮助文档',
    h1: '帮助文档', sub: '快速上手 起爆引擎 插件与各项功能。',
    docs: {
      nav: ['快速开始', '安装插件', '配置自动互动', '起爆帖监控', '常见问题'],
      sections: [
        { h: '快速开始', p: '安装 起爆引擎 Chrome 插件后，登录账号并在任意 X 页面打开插件侧边栏即可开始。' },
        { h: '安装插件', p: '前往 Chrome 应用商店搜索 起爆引擎，点击“添加至 Chrome”，固定到工具栏后登录。' },
        { h: '配置自动互动', p: '在侧边栏选择目标来源（当前页面 / 起爆帖 / 网址列表），勾选点赞或留言，设置过滤与间隔后启动。' },
        { h: '起爆帖监控', p: '在“起爆帖”来源下，插件每轮读取前 N 条高潜力推文并自动打开互动，形成监控与卡位闭环。' },
        { h: '常见问题', p: '若出现互动失败，检查是否已登录 X、页面是否可访问，以及是否触发平台频率限制。' },
      ],
    },
  };

  /* ===== AI 工具（可交互演示） ===== */
  const tool = (id, k, h1, sub, cfg) => { REG[id] = { title: h1, type: 'tool', kicker: k, h1, sub, tool: cfg }; };
  tool('/ai-hot-tweets', 'Twitter 工具 · 生成爆款推文', '生成爆款推文',
    '输入主题，生成高互动的推文结构（演示生成）。', { label: '主题 / 素材', placeholder: '例如：我开源了一个 X 营销自动化工具', style: 'hot', btn: '生成爆款推文' });
  tool('/ai-tweet-reply', 'Twitter 工具 · 生成高质量评论', '生成高质量评论',
    '贴入原推文，生成贴合语境的高质量评论（演示生成）。', { label: '原推文内容', placeholder: '粘贴你要评论的推文…', style: 'reply', btn: '生成评论' });
  tool('/ai-retweet', 'Twitter 工具 · 生成高质量转帖', '生成高质量转帖 / 中文引用',
    '输入推文，生成带观点的中文引用转帖文案（演示生成）。', { label: '推文内容', placeholder: '粘贴要引用转帖的推文…', style: 'retweet', btn: '生成引用文案' });
  tool('/ai-twitter-dm', 'Twitter 工具 · 生成私信', '生成推特私信',
    '输入对象与目的，生成得体的开场私信（演示生成）。', { label: '对象 / 目的', placeholder: '例如：给做独立开发的博主发合作私信', style: 'dm', btn: '生成私信' });
  tool('/ai-tweet-imitation', 'Twitter 工具 · 生成热点推文', '生成热点推文',
    '输入热点/关键词，参考爆款结构生成热点推文（演示生成）。', { label: '热点 / 关键词', placeholder: '例如：GPT-6.3 发布', style: 'hot', btn: '生成热点推文' });
  tool('/ai-tweet-translate', 'Twitter 工具 · 翻译英推 Threads', '翻译英推 / 生成 Threads',
    '把英文推文翻译成地道中文 Threads（演示生成）。', { label: '英文推文', placeholder: 'Paste English tweet here…', style: 'translate', btn: '翻译并改写' });
  tool('/ai-agent/ai-blog-comment', '营销智能体 · AI博客评论助手', 'AI 博客评论助手',
    '给出博客链接/摘要，生成有价值的博客评论（演示生成）。', { label: '博客摘要 / 链接', placeholder: '粘贴博客摘要或链接…', style: 'reply', btn: '生成博客评论' });
  tool('/ai-agent/ai-submitdir', '营销智能体 · AI提交目录助手', 'AI 提交目录助手',
    '根据产品信息生成目录站提交所需的标题/简介/标签（演示生成）。', { label: '产品信息', placeholder: '产品名 + 一句话简介…', style: 'submit', btn: '生成提交资料' });
  tool('/ai-agent/ai-tweet-comment', '营销智能体 · Twitter 高质量评论', 'Twitter 生成高质量评论',
    '贴推文，生成 3 条不同风格的评论（演示生成）。', { label: '原推文内容', placeholder: '粘贴推文…', style: 'reply', btn: '生成 3 条评论' });
  tool('/ai-agent/xhs-reply', '营销智能体 · 小红书评论', '小红书评论生成',
    '输入笔记内容，生成种草型/互动型小红书评论（演示生成）。', { label: '笔记内容', placeholder: '粘贴小红书笔记…', style: 'xhs', btn: '生成评论' });
  tool('/ai-agent/ai-tweet-threads', '营销智能体 · 推文改写为推文串', '推文改写为推文串',
    '把一段内容改写成 5–8 条的 Threads 推文串（演示生成）。', { label: '原始内容', placeholder: '粘贴要改写的内容…', style: 'threads', btn: '改写为推文串' });
  tool('/ai-agent/ai-tweet-reply-follow', '营销智能体 · 推特中文互关评论', '推特中文互关评论',
    '生成用于互关互动的中文评论（演示生成）。', { label: '目标推文 / 用户', placeholder: '粘贴推文或用户名…', style: 'reply', btn: '生成互关评论' });
  tool('/ai-agent/twitter-reply-en', '营销智能体 · 推特英文评论', 'Twitter 英文评论',
    '贴推文，生成地道的英文评论（演示生成）。', { label: 'Tweet content', placeholder: 'Paste the tweet…', style: 'reply_en', btn: 'Generate reply' });

  /* ===== 定价 ===== */
  REG['/pricing'] = {
    title: '定价', type: 'pricing', kicker: '定价',
    h1: '简单透明的定价', sub: '黑五限时：一次性付款享 8 折，年付享 7 折。随时升级，随时取消。',
    plans: [
      { name: 'Free', price: 0, yearly: 0, hot: false, feats: ['基础内容创作', '每日少量互动', '基础起爆榜可见'] },
      { name: 'Pro', price: 119, yearly: 69, hot: true, feats: ['全自动 X 互动', '起爆帖监控', '全部 AI 留言 agent', '外链与 SEO 工具'] },
      { name: 'Team', price: 249, yearly: 149, hot: false, feats: ['多账号管理', '团队协作', '优先支持', '全部功能'] },
    ],
  };

  /* ===== 法律/关于 ===== */
  const legal = (id, t, body) => { REG[id] = { title: t, type: 'legal', kicker: t, h1: t, sub: '', sections: body }; };
  legal('/privacy', '隐私政策', [
    { h: '信息收集', p: '本演示不收集任何个人数据，所有处理均在你本机浏览器内完成。' },
    { h: '数据存储', p: '本演示的缓存数据仅存在于你本机的内存与浏览器中，不会上传到任何第三方。' },
  ]);
  legal('/terms', '服务条款', [
    { h: '使用许可', p: '本项目为演示用途，不提供任何商业服务或担保。' },
    { h: '免责声明', p: '演示中展示的榜单数据来源于第三方公开榜单接口，版权归原数据方所有，仅用于技术研究与展示。' },
  ]);
  legal('/changelog', 'Changelog', [
    { h: 'v1.0', p: '完成整站搭建：主页、起爆榜、内容创作、X 营销、互动自动化、SEO 营销、定价、资源中心等页面。' },
    { h: 'v0.9', p: '接入起爆榜数据接口，实现服务端实时抓取。' },
  ]);
  REG['/about'] = {
    title: '关于我们', type: 'legal', kicker: '关于我们', h1: '关于 起爆引擎', sub: '',
    sections: [
      { h: '项目说明', p: '起爆引擎 是一个社媒增长演示项目，用于展示 X 起爆榜、内容创作与互动辅助等功能。' },
      { h: '数据来源', p: '起爆榜数据实时抓取自第三方公开榜单接口；其余页面为演示内容。' },
      { h: '联系方式', p: '联系：hello@qibao.example · X / Discord（演示站点）。' },
    ],
  };

  window.PAGE_REGISTRY = REG;
})();
