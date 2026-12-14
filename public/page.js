/* page.js — 通用页渲染 + 交互 */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => { n = Number(n) || 0; if (n >= 1e8) return (n / 1e8).toFixed(2) + '亿'; if (n >= 1e4) return (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + '万'; return n.toLocaleString('en-US'); };
  function fb(ch) { const C = ['#2563eb', '#0ea5a4', '#f59e0b', '#ef4444', '#3b82f6', '#06b6d4']; const c = C[(ch.charCodeAt(0) || 0) % C.length]; return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36'><rect width='36' height='36' rx='18' fill='${c}'/><text x='50%' y='54%' font-size='16' fill='white' text-anchor='middle' dominant-baseline='middle' font-family='sans-serif'>${ch}</text></svg>`); }
  const short = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };

  function slug() {
    let p = decodeURIComponent(location.pathname).replace(/\/+$/, '');
    if (p.startsWith('/zh/')) p = p.slice(3);
    else if (p === '/zh') p = '/';
    return p || '/';
  }

  function hero(d, isHub) {
    return `<div class="crumb"><a href="/" data-live>主页</a> / <span>${esc(d.kicker || d.title)}</span></div>
    <section class="pg-hero"><div class="pg-hero-inner">
      <div class="pg-kicker">${esc(d.kicker || '')}</div>
      <h1>${esc(d.h1 || d.title)}</h1>
      ${d.sub ? `<p class="pg-sub">${esc(d.sub)}</p>` : ''}
      <div class="pg-cta">${d.type === 'legal' ? '' : `<button class="btn-dark" data-install>安装 起爆引擎 插件 →</button><a class="btn-lite" href="/rank" data-live>查看 X 起爆榜 🔔</a>`}</div>
    </div></section>`;
  }

  const finalCTA = `<section class="pg-final"><h2>准备好让增长自动跑起来了吗？</h2><p>安装 起爆引擎 Chrome 插件，把你的 X 互动变成一条可控、可停、可追踪的增长流水线。</p><button class="btn-dark" data-install>安装 起爆引擎 插件</button></section>`;

  const R = {
    hub(d) {
      return hero(d) + `<section class="pg-section"><div class="pg-wrap"><div class="hub-grid">
        ${d.cards.map((c) => `<a class="hub" href="${c.href}" ${c.href.startsWith('/rank') ? 'data-live' : ''}><div class="hi">${c.icon}</div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></a>`).join('')}
      </div></div></section>` + finalCTA;
    },
    landing(d) {
      return hero(d) + `<section class="pg-section"><div class="pg-wrap">
        <h2 class="pg-h2">核心能力</h2><p class="pg-lead">围绕真实 X 运营流程设计，开箱即用、可控可停。</p>
        <div class="feature-grid">${d.features.map((f) => `<div class="fcard"><div class="fic" style="background:${bgc(f.c)}">${f.icon}</div><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div>`).join('')}</div>
      </div></section>` + finalCTA;
    },
    tool(d) {
      const t = d.tool;
      return hero(d) + `<section class="pg-section"><div class="pg-wrap"><div class="tool">
        <label>${esc(t.label)}<span class="badge-demo">演示</span></label>
        <textarea id="tIn" rows="4" placeholder="${esc(t.placeholder || '')}"></textarea>
        <div class="row">
          ${d.tool.styles ? `<select id="tStyle">${d.tool.styles.map((s) => `<option value="${s[0]}">${esc(s[1])}</option>`).join('')}</select>` : ''}
          <button class="btn-dark" id="tGo">${esc(t.btn || '生成')}</button>
        </div>
        <div id="tOut" class="tool-out empty">生成结果会显示在这里…</div>
        <div class="tool-bar">
          <button class="tbtn" id="tCopy" hidden>📋 复制</button>
          <button class="tbtn" id="tRegen" hidden>🔄 换一版</button>
          <span class="tool-hint" id="tHint"></span>
        </div>
        <div class="tool-note">* 此工具为演示，输出为模板示例；真实版本由 起爆引擎 的 AI agent 生成。按 Ctrl/⌘ + Enter 快速生成。</div>
      </div></div></section>`;
    },
    pricing(d) {
      return hero(d) + `<section class="pg-section"><div class="pg-wrap">
        <div class="price-toggle"><button class="on" data-bill="year">年付（7折）</button><button data-bill="month">月付</button></div>
        <div class="plans" id="plans">${d.plans.map((p, i) => planCard(p, i, 'year')).join('')}</div>
        <p style="text-align:center;color:#8a92a3;font-size:12.5px;margin-top:18px">* 价格为演示，最终以官方定价为准。</p>
      </div></section>`;
    },
    articles(d) {
      return hero(d) + `<section class="pg-section"><div class="pg-wrap"><div class="art-grid">
        ${d.articles.map((a) => `<div class="art" data-soon><div class="thumb">${a.icon}</div><div class="ac"><div class="cat">${esc(a.cat)}</div><h3>${esc(a.t)}</h3><p>点击查看全文（演示文章为占位）。</p></div></div>`).join('')}
      </div></div></section>`;
    },
    docs(d) {
      const secs = d.docs.sections;
      return hero(d) + `<section class="pg-section"><div class="pg-wrap"><div class="docs">
        <aside class="docs-side"><h5>目录</h5>${d.docs.nav.map((n, i) => `<a href="#d${i}" class="${i === 0 ? 'on' : ''}">${esc(n)}</a>`).join('')}</aside>
        <div class="docs-main">${secs.map((s, i) => `<h2 id="d${i}">${esc(s.h)}</h2><p>${esc(s.p)}</p>`).join('')}</div>
      </div></div></section>`;
    },
    legal(d) {
      return hero(d) + `<section class="pg-section"><div class="pg-wrap"><div class="legal">
        ${(d.sections || []).map((s) => `<h2>${esc(s.h)}</h2><p>${esc(s.p)}</p>`).join('')}
      </div></div></section>`;
    },
    directory(d) {
      const dir = d.dir;
      return hero(d) + `<section class="pg-section"><div class="pg-wrap"><div class="mon-tools">
        ${dir.action === 'submit' ? `<input id="dirUrl" placeholder="输入要提交的网址…"><button class="btn-dark" id="dirAdd">提交</button>` : `<input id="dirSearch" placeholder="搜索资源 / 站点…">`}
      </div>
        <table class="datatable"><thead><tr>${dir.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody id="dirBody">${dir.rows.map((r) => dirRow(r)).join('')}</tbody></table>
      </div></section>` + finalCTA;
    },
    monitor(d) { return hero(d) + monitorBody(); },
    scheduler(d) { return hero(d) + schedulerBody(d); },
  };

  function bgc(c) { return { blue: '#e8f0ff', green: '#e8f9ef', purple: '#efeafe', orange: '#fff3e6', pink: '#ffe9f2', cyan: '#e6f7fb' }[c] || '#e8f1ff'; }
  function planCard(p, i, bill) {
    const price = bill === 'year' ? p.yearly : p.price;
    const per = bill === 'year' ? '/年' : '/月';
    const old = (bill === 'year' && p.price && p.yearly) ? `<span class="old">$${p.price}</span>` : '';
    return `<div class="plan ${p.hot ? 'hot' : ''}"><h3>${esc(p.name)}</h3>
      <div class="pr">$${price}<small>${per}</small>${old}</div>
      <ul>${p.feats.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <button class="${p.hot ? 'btn-dark' : 'btn-lite'}" data-install>${price === 0 ? '免费开始' : '立即订阅'}</button></div>`;
  }
  function dirRow(r) {
    return `<tr>${r.map((v) => {
      if (v === 'ok') return `<td><span class="pill-ok">已提交</span></td>`;
      if (v === 'wait') return `<td><span class="pill-wait">待处理</span></td>`;
      return `<td>${esc(v)}</td>`;
    }).join('')}</tr>`;
  }

  /* ===== monitor (real data) ===== */
  let MON = { data: null, sort: 'hot', q: '' };
  function monitorBody() {
    return `<section class="pg-section"><div class="pg-wrap">
      <div class="mon-tools">
        <button class="chip2 on" data-msort="hot">最热</button>
        <button class="chip2" data-msort="rising">飙升</button>
        <input id="mSearch" placeholder="搜索推文 / 作者…">
        <button class="btn-lite" id="mRefresh">↻ 刷新</button>
        <span style="font-size:12px;color:#8a92a3" id="mStat"></span>
      </div>
      <div class="mon-list" id="monList"><div style="padding:30px;text-align:center;color:#8a92a3">实时抓取中…</div></div>
    </div></section>`;
  }
  function renderMonitor() {
    const d = MON.data; if (!d) return;
    let arr = (d.risingTweets || []).filter((t) => !MON.q || ((t.text || '') + (t.authorName || '') + (t.screenName || '')).toLowerCase().includes(MON.q.toLowerCase()));
    arr.sort((a, b) => (MON.sort === 'rising' ? (b.velocityScore || 0) - (a.velocityScore || 0) : (b.heatScore || 0) - (a.heatScore || 0)));
    const list = $('#monList'); if (!list) return;
    list.innerHTML = arr.map((t) => `<div class="mrow"><span class="rk ${t.rank === 1 ? 't' : ''}">${t.rank}</span>
      <div class="body"><div class="tx">${esc(short(t.text, 120))}</div>
        <div class="mt"><img src="${esc(t.authorAvatar || fb((t.authorName || '?')[0]))}" onerror="this.style.display='none'"><span>${esc(t.authorName)}</span><span>@${esc(t.screenName)}</span><span>·</span><span>👁 ${fmt(t.viewsCount)}</span><span>♥ ${fmt(t.likesCount)}</span><span>🔁 ${fmt(t.retweetsCount)}</span></div></div>
      <div class="heat">${fmt(MON.sort === 'rising' ? t.velocityScore : t.heatScore)}<small>${MON.sort === 'rising' ? '飙升' : '热度'}</small></div></div>`).join('') || `<div style="padding:30px;text-align:center;color:#8a92a3">无匹配结果</div>`;
    const st = $('#mStat'); if (st) st.textContent = `共 ${arr.length} 条 · ${d.source === 'snapshot' ? '离线快照' : '实时'}`;
  }
  async function loadMonitor() {
    try {
      const r = await fetch('/api/rank?board=all', { cache: 'no-store' });
      MON.data = await r.json();
    } catch (e) {
      try { MON.data = await (await fetch('./snapshot.json')).json(); } catch (e2) { MON.data = { risingTweets: [] }; }
    }
    renderMonitor();
  }

  /* ===== scheduler ===== */
  function getQueue() { try { return JSON.parse(localStorage.getItem('sp_queue') || '[]'); } catch (e) { return []; } }
  function setQueue(q) { try { localStorage.setItem('sp_queue', JSON.stringify(q)); } catch (e) {} }
  function schedulerBody(d) {
    return `<section class="pg-section"><div class="pg-wrap"><div class="tool" style="max-width:900px">
      <label>${esc(d.tool.label)}</label>
      <textarea id="qText" rows="3" placeholder="${esc(d.tool.placeholder)}"></textarea>
      <div class="row"><input type="datetime-local" id="qTime" style="max-width:230px"><button class="btn-dark" id="qAdd">加入排期队列</button></div>
      <table class="datatable" style="margin-top:16px"><thead><tr><th>内容</th><th>计划时间</th><th>状态</th><th></th></tr></thead><tbody id="qBody"></tbody></table>
      <div class="tool-note">* 演示：队列保存在本机浏览器 localStorage。</div>
    </div></div></section>`;
  }
  function renderQueue() {
    const b = $('#qBody'); if (!b) return;
    const q = getQueue();
    b.innerHTML = q.map((it, i) => `<tr><td>${esc(short(it.text, 40))}</td><td>${esc(it.time || '—')}</td><td><span class="pill-wait">待发布</span></td><td><button class="mini-btn" data-qdel="${i}" style="border:1px solid #e2e6ee;border-radius:7px;padding:3px 10px;cursor:pointer;background:#fff">删除</button></td></tr>`).join('') || `<tr><td colspan="4" style="color:#8a92a3;text-align:center;padding:18px">队列为空</td></tr>`;
  }

  /* ===== demo generator ===== */
  let variant = 0;
  const ALT = {
    hot: '换个角度：真正的壁垒不是灵感，而是「执行密度」——同样的时间，别人做 3 件你做 10 件。',
    reply: '再补一句：先想清楚「对谁有用」，往往比堆功能更重要。',
    retweet: '还有个细节：把爆款拆成可复用的 SOP，比单纯追热点更稳。',
    dm: '（如果你已经在用别的工具，也欢迎对比下效果～）',
    threads: '5/ 最后一点：把每周复盘固定下来，增长会自己滚起来。',
    translate: '【换个语气】更口语化：说白了就是——先把一件事做透，再谈放大。',
    xhs: '补充：亲测有效，真的不踩雷！',
    video: '', submit: '', reply_en: '',
  };
  function gen(style, text) {
    const s = short(text, 26);
    const M = {
      hot: `🔥 ${short(text, 60)}\n\n很多人以为拼的是努力，其实拼的是「节奏」。\n\n① 抓住窗口期\n② 用自动化放大\n③ 持续复盘迭代\n\n你怎么看？👇`,
      reply: `说到点子上了，尤其是「${s}」这部分。我自己的经验是先把最小闭环跑通，再谈放大，效果会稳很多。`,
      retweet: `补充一个角度：${s}。真正难的不是知道，而是把它变成可重复的流程。`,
      dm: `Hi~ 看到你在做「${s}」相关的内容，很有启发。我们做了个 X 增长自动化工具，想邀请你体验一下，方便的话交流下？`,
      translate: `【中文 Threads】\n${s}\n\n1) 核心观点：${s}\n2) 为什么重要：影响增长效率\n3) 怎么做：先跑通闭环再放大\n4) 结论：可持续的节奏最关键`,
      submit: `标题：${short(text, 40)}\n简介：${short(text, 80)} — 提升效率的 AI 工具。\n标签：#SaaS #AItools #Growth #Productivity`,
      xhs: `真的会谢！${s} 这个点太戳我了，已经码住～姐妹们冲！✨`,
      threads: `🧵 关于「${s}」\n1/${short(text, 50)}\n2/ 为什么重要：决定增长效率\n3/ 怎么做：拆解成可执行步骤\n4/ 结论：坚持比技巧更重要`,
      video: `【短视频脚本】主题：${s}\n0–3s 钩子：90% 的人都做错了…\n3–15s 痛点：为什么没效果\n15–40s 方案：三步搞定\n40–55s 案例：真实数据对比\n结尾 CTA：关注领取模板`,
      reply_en: `Great point, especially the part about "${s}". In my experience, nailing the minimal loop matters most.`,
    };
    let out = M[style] || M.reply;
    if (variant % 2 === 1 && ALT[style]) out += '\n\n' + ALT[style];
    return out;
  }

  /* ===== tool runner (loading + typewriter) ===== */
  let toolAnim = null, toolResult = '';
  function runTool(regen) {
    const inp = $('#tIn'), out = $('#tOut'), st = $('#tStyle'), go = $('#tGo');
    if (!inp || !out) return;
    const text = (inp.value || '').trim();
    if (!text) { if (window.toast) window.toast('请先输入内容'); inp.focus(); return; }
    if (regen) variant++;
    const style = st ? st.value : 'reply';
    const styleName = st ? st.options[st.selectedIndex].text : '';
    const result = gen(style, text);
    toolResult = result;
    if (toolAnim) { clearInterval(toolAnim); toolAnim = null; }
    out.classList.remove('empty');
    out.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    if (go) { go.disabled = true; go.dataset.t = go.textContent; go.textContent = '生成中…'; }
    const cp = $('#tCopy'), rg = $('#tRegen'); if (cp) cp.hidden = true; if (rg) rg.hidden = true;
    if ($('#tHint')) $('#tHint').textContent = '';
    setTimeout(() => {
      let i = 0; out.textContent = '';
      toolAnim = setInterval(() => {
        i += Math.max(1, Math.ceil(result.length / 70));
        out.textContent = result.slice(0, i);
        if (i >= result.length) {
          clearInterval(toolAnim); toolAnim = null; out.textContent = result;
          if (go) { go.disabled = false; go.textContent = go.dataset.t || '生成'; }
          if (cp) cp.hidden = false; if (rg) rg.hidden = false;
          if ($('#tHint')) $('#tHint').textContent = (styleName ? '风格：' + styleName + ' · ' : '') + result.length + ' 字';
        }
      }, 16);
    }, 360);
  }

  /* ===== route ===== */
  function render() {
    const s = slug();
    const d = window.PAGE_REGISTRY[s];
    const app = $('#app');
    if (!d) {
      const nice = s.replace(/^\//, '').replace(/\//g, ' / ');
      app.innerHTML = `<div class="crumb"><a href="/" data-live>主页</a> / <span>${esc(nice || '页面')}</span></div>
        <section class="pg-hero"><div class="pg-hero-inner"><div class="pg-kicker">演示</div><h1>${esc(nice || '页面')}</h1>
        <p class="pg-sub">该页面是演示的占位页，用于展示站点结构。核心功能请访问 <a href="/rank" data-live style="color:#2563eb;font-weight:700">X 起爆榜</a> 或 <a href="/" data-live style="color:#2563eb;font-weight:700">主页</a>。</p>
        <div class="pg-cta"><a class="btn-lite" href="/" data-live>返回主页</a></div></div></section>`;
      return;
    }
    document.title = (d.title || '起爆引擎') + ' · 起爆引擎';
    const renderer = R[d.type] || R.legal;
    app.innerHTML = renderer(d);
    if (d.type === 'monitor') loadMonitor();
    if (d.type === 'scheduler') renderQueue();
  }

  /* events */
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-install]')) { e.preventDefault(); location.href = '/install'; return; }
    const ins = e.target.closest('[data-soon]');
    if (ins) { if (window.toast) window.toast('演示：正文为占位内容'); return; }
    // tool generate / regen / copy
    if (e.target.id === 'tGo') { runTool(false); return; }
    if (e.target.id === 'tRegen') { runTool(true); return; }
    if (e.target.id === 'tCopy') {
      try { navigator.clipboard.writeText(toolResult); if (window.toast) window.toast('已复制到剪贴板'); }
      catch (err) { if (window.toast) window.toast('复制失败'); }
      return;
    }
    // pricing toggle
    const bill = e.target.closest('[data-bill]');
    if (bill) {
      document.querySelectorAll('[data-bill]').forEach((b) => b.classList.remove('on')); bill.classList.add('on');
      const d = window.PAGE_REGISTRY[slug()]; if (d && d.plans) $('#plans').innerHTML = d.plans.map((p, i) => planCard(p, i, bill.dataset.bill)).join('');
      return;
    }
    // monitor sort
    const ms = e.target.closest('[data-msort]');
    if (ms) { document.querySelectorAll('[data-msort]').forEach((b) => b.classList.remove('on')); ms.classList.add('on'); MON.sort = ms.dataset.msort; renderMonitor(); return; }
    if (e.target.id === 'mRefresh') { const l = $('#monList'); if (l) l.innerHTML = '<div style="padding:30px;text-align:center;color:#8a92a3">刷新中…</div>'; loadMonitor(); return; }
    // directory add
    if (e.target.id === 'dirAdd') {
      const u = $('#dirUrl'); if (u && u.value.trim()) { $('#dirBody').insertAdjacentHTML('afterbegin', dirRow([u.value.trim(), '—', '手动提交', 'ok'])); u.value = ''; if (window.toast) window.toast('已提交（演示）'); } return;
    }
    // scheduler add/del
    if (e.target.id === 'qAdd') {
      const t = $('#qText'), tm = $('#qTime'); if (!t.value.trim()) { if (window.toast) window.toast('请输入内容'); return; }
      const q = getQueue(); q.push({ text: t.value.trim(), time: (tm.value || '').replace('T', ' ') }); setQueue(q); t.value = ''; tm.value = ''; renderQueue(); if (window.toast) window.toast('已加入队列'); return;
    }
    const qd = e.target.closest('[data-qdel]'); if (qd) { const q = getQueue(); q.splice(+qd.dataset.qdel, 1); setQueue(q); renderQueue(); return; }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'mSearch') { MON.q = e.target.value.trim(); renderMonitor(); } });
  document.addEventListener('keydown', (e) => { if (e.target.id === 'tIn' && (e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runTool(false); } });

  render();
})();
