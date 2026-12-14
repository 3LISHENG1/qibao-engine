/* site.js — 共享导航 + 页脚（注入 #site-nav / #site-footer） */
(function () {
  const NAV = `
  <header class="sp-nav">
    <div class="sp-nav-inner">
      <a class="sp-brand" href="/">
        <span class="sp-logo">⚡</span>
        <span class="sp-logo-txt">起爆引擎<small>QIBAO</small></span>
      </a>
      <nav class="sp-menu">
        <a href="/" data-live>主页</a>
        <div class="sp-item has-menu">
          <a href="/zh/content">内容创作 <i>▾</i></a>
          <div class="sp-drop">
            <a href="/zh/content">专栏创作</a><a href="/zh/publish">发布排期</a>
            <a href="/zh/ai-video">视频创作</a><a href="/zh/rank" data-live>X起爆榜</a>
          </div>
        </div>
        <div class="sp-item has-menu">
          <a href="/rank" class="hl" data-live>X起爆榜 <em>NEW</em> <i>▾</i></a>
          <div class="sp-drop">
            <a href="/rank?tab=tweets" data-live>推文起爆榜</a>
            <a href="/rank?tab=creators" data-live>创作者起爆榜</a>
            <a href="/rank?tab=topics" data-live>热点话题起爆榜</a>
          </div>
        </div>
        <div class="sp-item has-menu">
          <a href="/zh/ai-twitter-marketing">X 营销 <i>▾</i></a>
          <div class="sp-drop">
            <a href="/zh/x-auto-promotion">X 自动化推广</a><a href="/zh/hot-tweets">起爆帖监控</a>
            <a href="/zh/x-auto-engagement">X 互动自动化</a><a href="/zh/xiaohongshu-auto-engagement">小红书互动自动化</a>
            <a href="/zh/ai-facebook-marketing">Facebook 互动自动化</a><a href="/zh/binance-square-auto-engagement">币安广场互动自动化</a>
          </div>
        </div>
        <div class="sp-item has-menu">
          <a href="/zh/x-auto-engagement">互动自动化 <em>NEW</em> <i>▾</i></a>
          <div class="sp-drop">
            <a href="/zh/x-auto-engagement">全自动 X 互动</a><a href="/zh/xiaohongshu-auto-engagement">小红书互动自动化</a>
            <a href="/zh/ai-facebook-marketing">Facebook 互动自动化</a><a href="/zh/binance-square-auto-engagement">币安广场互动自动化</a>
          </div>
        </div>
        <div class="sp-item has-menu">
          <a href="/zh/marketing">SEO 营销 <i>▾</i></a>
          <div class="sp-drop">
            <a href="/zh/submitdir">提交外链目录</a><a href="/zh/linksearch">外链资源搜索</a><a href="/zh/linkbuilding">外链30天打卡</a>
          </div>
        </div>
        <a href="/search">X 搜索</a>
        <a href="/pricing">定价</a>
        <div class="sp-item has-menu">
          <a href="/zh/blog">资源中心 <i>▾</i></a>
          <div class="sp-drop">
            <a href="/zh/blog">增长博客</a><a href="/zh/docs">帮助文档</a>
            <a href="/zh/marketing">营销知识库</a><a href="/zh/courses">营销课程</a>
          </div>
        </div>
        <a href="/zh/blog">增长博客</a>
      </nav>
      <div class="sp-actions">
        <span class="sp-bell">🔔<b></b></span>
        <span class="sp-theme">☀️</span>
        <span class="sp-lang">文A</span>
        <a class="sp-login" href="/login">登录</a>
      </div>
      <button class="sp-burger" aria-label="menu">☰</button>
    </div>
  </header>`;

  const FOOTER = `
  <footer class="sp-foot">
    <div class="sp-foot-inner">
      <div class="sp-foot-brand">
        <a class="sp-brand" href="/" data-live><span class="sp-logo">⚡</span><span class="sp-logo-txt">起爆引擎<small>QIBAO</small></span></a>
        <p>您的AI社交媒体营销助手 &amp; 数字化营销工具</p>
      </div>
      <div class="sp-foot-cols">
        <div><h5>快速链接</h5>
          <a href="/zh/blog">增长博客</a><a href="/zh/docs">帮助文档</a><a href="/zh/content">内容创作</a>
          <a href="/zh/content">专栏创作</a><a href="/zh/publish">发布排期</a><a href="/zh/ai-video">视频创作</a>
          <a href="/rank" data-live>X起爆榜</a><a href="/rank?tab=tweets" data-live>推文起爆榜</a>
          <a href="/rank?tab=creators" data-live>创作者起爆榜</a><a href="/rank?tab=topics" data-live>热点话题起爆榜</a>
        </div>
        <div><h5>X 营销</h5>
          <a href="/zh/x-auto-promotion">X 自动化推广</a><a href="/zh/hot-tweets">起爆帖监控</a>
          <a href="/zh/x-auto-engagement">X 互动自动化</a><a href="/zh/xiaohongshu-auto-engagement">小红书互动自动化</a>
          <a href="/zh/ai-facebook-marketing">Facebook 互动自动化</a><a href="/zh/binance-square-auto-engagement">币安广场互动自动化</a>
        </div>
        <div><h5>Twitter 营销工具</h5>
          <a href="/zh/x-auto-promotion">X 自动化推广</a><a href="/zh/x-auto-engagement">全自动 X 互动</a>
          <a href="/zh/hot-tweets">起爆帖监控</a><a href="/zh/ai-hot-tweets">生成爆款推文</a>
          <a href="/zh/ai-tweet-reply">生成高质量评论</a><a href="/zh/ai-retweet">生成高质量转帖</a>
          <a href="/zh/ai-twitter-dm">生成推特私信</a>
        </div>
        <div><h5>营销智能体</h5>
          <a href="/zh/ai-agent/ai-blog-comment">AI博客评论助手</a><a href="/zh/ai-agent/ai-submitdir">AI提交目录助手</a>
          <a href="/zh/ai-retweet">Twitter 中文引用转帖</a><a href="/zh/ai-agent/ai-tweet-comment">Twitter 生成高质量评论</a>
          <a href="/zh/ai-tweet-imitation">Twitter生成热点推文</a><a href="/zh/ai-twitter-dm">Twitter生成私信</a>
          <a href="/zh/ai-tweet-reply">X 高质量评论生成器</a><a href="/zh/ai-agent/xhs-reply">小红书评论</a>
          <a href="/zh/ai-agent/ai-tweet-threads">推文改写为推文串</a><a href="/zh/ai-agent/twitter-reply-en">推特英文评论</a>
        </div>
        <div><h5>法律声明</h5>
          <a href="/zh/privacy">隐私政策</a><a href="/zh/terms">服务条款</a>
          <a href="/zh/changelog">Changelog</a><a href="/sitemap.xml">网站地图</a><a href="/zh/about">关于我们</a>
          <h5 class="mt">关于我们</h5>
          <a href="mailto:hello@qibao.example">Email</a><a href="https://x.com" target="_blank" rel="noopener" data-live>Twitter</a>
          <a href="https://discord.com" target="_blank" rel="noopener" data-live>Discord</a>
        </div>
      </div>
    </div>
    <div class="sp-foot-bottom">© 2026 起爆引擎 · 演示项目</div>
  </footer>`;

  window.toast = function (msg) {
    let t = document.getElementById('sp-toast');
    if (!t) { t = document.createElement('div'); t.id = 'sp-toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(window.__tt); window.__tt = setTimeout(() => t.classList.remove('show'), 1800);
  };

  const LIVE = new Set(['/', '/rank', '/zh', '/zh/', '/zh/rank', '/zh/rank/tweets', '/zh/rank/creators', '/zh/rank/topic', '/zh/x-auto-engagement']);

  function mount() {
    const n = document.getElementById('site-nav');
    const f = document.getElementById('site-footer');
    if (n) n.innerHTML = NAV;
    if (f) f.innerHTML = FOOTER;

    // dropdown toggle (click for touch)
    document.querySelectorAll('.sp-item.has-menu > a').forEach((a) => {
      a.addEventListener('click', (e) => {
        const item = a.parentElement;
        if (window.matchMedia('(hover: none)').matches) { e.preventDefault(); item.classList.toggle('open'); }
      });
    });
    // 所有菜单项均为真实页面（由服务器 page.html 渲染），无需拦截
    const burger = document.querySelector('.sp-burger');
    if (burger) burger.addEventListener('click', () => document.querySelector('.sp-menu').classList.toggle('open'));

    // 登录态：已登录则把「登录」换成用户名并指向 /account
    (async () => {
      try {
        const r = await fetch('/api/auth/me');
        if (!r.ok) return;
        const d = await r.json();
        if (d && d.ok && d.user) {
          const btn = document.querySelector('.sp-login');
          if (btn) {
            btn.textContent = (d.user.email || '').split('@')[0] || '我的账户';
            btn.setAttribute('href', '/account');
            btn.title = d.user.email + ' · ' + String(d.user.plan || '').toUpperCase();
          }
        }
      } catch (e) {}
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
