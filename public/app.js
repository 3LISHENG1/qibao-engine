'use strict';

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (s) => esc(s).replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim();

function fmt(n) {
  n = Number(n) || 0;
  if (n >= 1e8) return (n / 1e8).toFixed(2) + '亿';
  if (n >= 1e4) return (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + '万';
  return n.toLocaleString('en-US');
}
function timeAgo(iso) {
  if (!iso) return '';
  const d = new Date(iso).getTime();
  if (isNaN(d)) return '';
  let s = (Date.now() - d) / 1000;
  if (s < 60) return '刚刚';
  if (s < 3600) return Math.floor(s / 60) + '分钟前';
  if (s < 86400) return Math.floor(s / 3600) + '小时前';
  return Math.floor(s / 86400) + '天前';
}
const COLORS = ['#2563eb', '#0ea5a4', '#f59e0b', '#ef4444', '#3b82f6', '#06b6d4', '#ec4899', '#22c55e'];
window.__fb = function (ch) {
  const c = COLORS[(ch.charCodeAt(0) || 0) % COLORS.length];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'><rect width='40' height='40' rx='20' fill='${c}'/><text x='50%' y='54%' font-size='18' fill='white' text-anchor='middle' dominant-baseline='middle' font-family='sans-serif'>${esc(ch)}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
};
function avatar(url, name, cls) {
  const ch = (name || '?').trim().charAt(0).toUpperCase();
  const fb = window.__fb(ch);
  if (!url) return `<img class="ava ${cls}" src="${fb}" alt="">`;
  return `<img class="ava ${cls}" src="${esc(url)}" alt="" onerror="this.onerror=null;this.src='${fb}'">`;
}

/* ---------- state ---------- */
const state = { data: null, cat: '全部', search: '', tweetSort: 'hot', creatorTab: '今日榜' };

/* ---------- render: stats ---------- */
function renderStats(d) {
  const tw = d.risingTweets || [], acc = d.accounts || [], tp = d.topics || [];
  const views = tw.reduce((a, t) => a + (t.viewsCount || 0), 0);
  const eng = tw.reduce((a, t) => a + (t.likesCount || 0) + (t.retweetsCount || 0) + (t.repliesCount || 0) + (t.bookmarksCount || 0), 0);
  const cats = new Set();
  acc.forEach((a) => a.category && cats.add(a.category));
  tp.forEach((t) => t.category && cats.add(t.category));
  const items = [
    ['👥', '追踪创作者', fmt(acc.length)],
    ['📝', '收录爆帖', fmt(tw.length)],
    ['🔥', '今日总曝光', fmt(views)],
    ['💬', '总互动', fmt(eng)],
    ['🏷️', '热点话题', fmt(tp.length)],
    ['🎯', '覆盖领域', fmt(cats.size)],
  ];
  $('#stats').innerHTML = items.map(([i, l, v]) =>
    `<div class="stat"><div class="lbl">${i} ${l}</div><div class="val">${v}</div></div>`).join('');
}

/* ---------- render: category chips ---------- */
function renderChips(d) {
  const cats = new Set();
  (d.accounts || []).forEach((a) => a.category && cats.add(a.category));
  (d.topics || []).forEach((t) => t.category && cats.add(t.category));
  const all = ['全部', ...cats];
  $('#catChips').innerHTML = all.map((c) =>
    `<span class="chip ${c === state.cat ? 'on' : ''}" data-cat="${esc(c)}">${esc(c === '全部' ? '全部领域' : c)}</span>`).join('');
}

function matchSearch(text) {
  if (!state.search) return true;
  return String(text || '').toLowerCase().includes(state.search.toLowerCase());
}
function passCat(cat) {
  return state.cat === '全部' || !cat || cat === state.cat;
}

/* ---------- render: creators ---------- */
function creatorValue(kind, a) {
  if (kind === 'prod') return fmt(a.tweetCount) + ' 帖';
  if (kind === 'grow') return '+' + fmt(a.followerGain) + ' 粉';
  if (kind === 'voice') return fmt(a.totalViews) + ' 曝光';
  return fmt(a.avgViewsPerTweet) + ' 均读';
}
function renderCreators(d) {
  const acc = (d.accounts || []).filter((a) => passCat(a.category) && (matchSearch(a.name) || matchSearch(a.screenName)));
  const card = $('#creatorsCard');
  const head = `
    <div class="card-head">
      <div class="ci">👑</div>
      <div><div class="t">创作者起爆榜</div><div class="s">Hall of Fame · 高产先锋 · 增粉黑马 · 声量引擎 · 长文起爆</div></div>
      <div class="tabs">
        ${['今日榜', '昨日榜', '7天榜'].map((t) => `<button class="tab ${state.creatorTab === t ? 'on' : ''}" data-ctab="${t}">${t}</button>`).join('')}
      </div>
    </div>`;
  if (!acc.length) { card.innerHTML = head + `<div class="skel">该筛选下暂无创作者数据</div>`; return; }

  const by = (f) => [...acc].sort((a, b) => (b[f] || 0) - (a[f] || 0));
  const topProd = by('tweetCount')[0], topGrow = by('followerGain')[0], topVoice = by('totalViews')[0];

  const medal = (cls, label, a, big, sub) => `
    <div class="medal ${cls} clickable" data-creator="${esc(a.screenName)}">
      <div class="mt">${label}</div>
      ${avatar(a.avatar, a.name, '')}
      <div class="nm">${esc(a.name)}</div>
      <div class="hd">@${esc(a.screenName)}${a.verified ? ' ✓' : ''}</div>
      <div class="big">${big}</div>
      <div class="sub">${sub}</div>
    </div>`;
  const medals = `
    <div class="medals">
      ${medal('m1', '🏆 高产创作先锋', topProd, fmt(topProd.tweetCount) + ' <small>帖</small>',
        `<div><b>${fmt(topProd.totalViews)}</b>总曝光</div><div><b>${fmt(topProd.totalEngagements)}</b>总互动</div>`)}
      ${medal('m2', '📈 最佳增长黑马', topGrow, '+' + fmt(topGrow.followerGain) + ' <small>粉</small>',
        `<div><b>${fmt(topGrow.followersCount)}</b>粉丝</div><div><b>${(topGrow.followerGrowthRate || 0).toFixed(1)}%</b>增长率</div>`)}
      ${medal('m3', '🔊 最高声量引擎', topVoice, fmt(topVoice.totalViews) + ' <small>曝光</small>',
        `<div><b>${fmt(topVoice.avgViewsPerTweet)}</b>均读</div><div><b>${fmt(topVoice.tweetCount)}</b>推文</div>`)}
    </div>`;

  const cols = [
    ['高产先锋', 'prod', 'tweetCount'],
    ['增粉黑马', 'grow', 'followerGain'],
    ['声量引擎', 'voice', 'totalViews'],
    ['长文起爆', 'read', 'avgViewsPerTweet'],
  ];
  const lists = `<div class="creator-lists">${cols.map(([name, kind, f]) => {
    const rows = by(f).slice(0, 5).map((a, i) => `
      <div class="crow clickable" data-creator="${esc(a.screenName)}">
        <span class="rk">${i + 1}</span>
        ${avatar(a.avatar, a.name, '')}
        <span class="nm">${esc(a.name)}</span>
        <span class="v">${creatorValue(kind, a)}</span>
      </div>`).join('');
    return `<div class="clist"><h4>${name}<span class="more">更多 ›</span></h4>${rows}</div>`;
  }).join('')}</div>`;

  const note = state.creatorTab !== '今日榜' ? `<div style="color:#8a92a3;font-size:12px;margin:-6px 0 12px">（演示：仅实时「今日」快照，${state.creatorTab}暂无历史）</div>` : '';
  card.innerHTML = head + note + medals + lists;
}

/* ---------- render: topics ---------- */
function sentimentBadge(s) {
  const map = { controversial: ['争议', 'mid'], positive: ['积极', 'good'], negative: ['负面', 'hot'], neutral: ['中性', 'mid'] };
  const [txt, cls] = map[s] || ['话题', 'mid'];
  return `<span class="badge ${cls}">${txt}</span>`;
}
function renderTopics(d) {
  const tps = (d.topics || []).filter((t) => passCat(t.category) && (matchSearch(t.title) || matchSearch(t.summary))).sort((a, b) => b.heatScore - a.heatScore);
  const card = $('#topicsCard');
  const head = `<div class="card-head"><div class="ci">🔥</div><div><div class="t">热点话题起爆榜</div><div class="s">Hourly Clustered Topic Briefing</div></div><span style="margin-left:auto;color:#8a92a3;font-size:12px;cursor:pointer">更多 ›</span></div>`;
  if (!tps.length) { card.innerHTML = head + `<div class="skel">该筛选下暂无话题</div>`; return; }
  const items = tps.slice(0, 6).map((t) => `
    <div class="topic clickable" data-topic="${esc(t.id)}">
      <div class="th"><span class="no">#${t.rank || ''}</span><span class="tt">${esc(t.title)}</span>${sentimentBadge(t.sentiment)}</div>
      <div class="sum">${clean(t.summary)}</div>
      <div class="kws">${(t.keywords || []).slice(0, 5).map((k) => `<span class="kw">${esc(k)}</span>`).join('')}</div>
      <div class="foot">
        <span>🏷️ ${esc(t.category || '话题')}</span>
        <span>👁 ${fmt(t.totalViews)} 曝光</span>
        <span>💬 ${fmt(t.tweetCount)} 讨论</span>
        <span class="act"><button class="mini-btn">选题</button><button class="mini-btn pri">AI 创作</button></span>
      </div>
    </div>`).join('');
  card.innerHTML = head + items;
}

/* ---------- render: tweets ---------- */
const SORTS = {
  hot: (a, b) => (b.heatScore || 0) - (a.heatScore || 0),
  rising: (a, b) => (b.velocityScore || 0) - (a.velocityScore || 0),
  new: (a, b) => new Date(b.tweetCreatedAt || 0) - new Date(a.tweetCreatedAt || 0),
  views: (a, b) => (b.viewsCount || 0) - (a.viewsCount || 0),
};
function renderTweets(d) {
  let tw = [...(d.risingTweets || [])].filter((t) => matchSearch(t.text) || matchSearch(t.authorName) || matchSearch(t.screenName));
  tw.sort(SORTS[state.tweetSort] || SORTS.hot);
  const card = $('#tweetsCard');
  const tabs = [['hot', '最热'], ['rising', '飙升'], ['new', '最新'], ['views', '阅读']];
  const head = `
    <div class="card-head">
      <div class="ci">📈</div>
      <div><div class="t">推文起爆榜</div><div class="s"><span class="live-dot"></span>实时追踪起爆推文 · 点击看详情</div></div>
      <div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${state.tweetSort === k ? 'on' : ''}" data-tsort="${k}">${l}</button>`).join('')}</div>
    </div>`;
  if (!tw.length) { card.innerHTML = head + `<div class="skel">暂无推文数据</div>`; return; }
  const heatLabel = { hot: '热度', rising: '飙升', new: '热度', views: '阅读' }[state.tweetSort] || '热度';
  const rows = tw.slice(0, 15).map((t) => {
    const rk = t.rank || 0;
    const rkc = rk === 1 ? 'top1' : rk === 2 ? 'top2' : rk === 3 ? 'top3' : '';
    const big = state.tweetSort === 'rising' ? t.velocityScore : state.tweetSort === 'views' ? t.viewsCount : t.heatScore;
    return `
      <div class="tweet clickable" data-tweet="${esc(t.id)}">
        <span class="rk ${rkc}">${rk}</span>
        <div class="body">
          <div class="tx">${clean(t.text)}</div>
          <div class="meta">
            ${avatar(t.authorAvatar, t.authorName, 'a')}
            <span class="an">${esc(t.authorName)}</span>
            <span class="hd">@${esc(t.screenName)}</span><span>·</span><span>${timeAgo(t.tweetCreatedAt)}</span>
            <span>·</span><span>👁 ${fmt(t.viewsCount)}</span>
          </div>
        </div>
        <div class="right">
          <div class="heat">${fmt(big)}<small>${heatLabel}</small></div>
          <div class="m2"><span>♥${fmt(t.likesCount)}</span><span>🔁${fmt(t.retweetsCount)}</span><span>💬${fmt(t.repliesCount)}</span></div>
        </div>
      </div>`;
  }).join('');
  card.innerHTML = head + rows;
}

/* ---------- master render ---------- */
function render() {
  if (!state.data) return;
  renderStats(state.data);
  renderChips(state.data);
  renderCreators(state.data);
  renderTopics(state.data);
  renderTweets(state.data);
  const ft = state.data.fetchedAt ? new Date(state.data.fetchedAt).toLocaleString('zh-CN') : '';
  const src = state.data.source === 'snapshot' ? '离线快照' : (state.data.source === 'partial' ? '部分实时' : '实时');
  $('#promoNote').textContent = `数据来源：${src} · 抓取于 ${ft}`;
}

/* ---------- modal ---------- */
function ensureModal() {
  if ($('#spModal')) return;
  document.body.insertAdjacentHTML('beforeend', `<div id="spModal" class="sp-modal-mask"><div class="sp-modal"><button class="sp-modal-x" data-mclose>✕</button><div id="spModalBody"></div></div></div>`);
  $('#spModal').addEventListener('click', (e) => { if (e.target.id === 'spModal') closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
}
function openModal(html) { ensureModal(); $('#spModalBody').innerHTML = html; $('#spModal').classList.add('show'); document.body.style.overflow = 'hidden'; }
function closeModal() { const m = $('#spModal'); if (m) { m.classList.remove('show'); document.body.style.overflow = ''; } }
function stat(label, val, cls) { return `<div class="mstat ${cls || ''}"><b>${val}</b><span>${label}</span></div>`; }
function imgs(urls) {
  const im = (urls || []).filter((u) => /\.(jpe?g|png|webp)(\?|$)/i.test(u)).slice(0, 4);
  if (!im.length) return '';
  return `<div class="mmedia${im.length === 1 ? ' single' : ''}">${im.map((u) => `<img src="${esc(u)}" loading="lazy" onerror="var m=this.parentNode;this.remove();if(!m.querySelector('img'))m.style.display='none'">`).join('')}</div>`;
}
function copy(text, tip) { try { navigator.clipboard.writeText(text); window.toast && window.toast(tip || '已复制'); } catch (e) { window.toast && window.toast('复制失败'); } }

function openTweetModal(id) {
  const t = (state.data.risingTweets || []).find((x) => x.id === id); if (!t) return;
  const url = t.sourceUrl || ('https://x.com/' + t.screenName + '/status/' + t.id);
  openModal(`
    <div class="md-head">${avatar(t.authorAvatar, t.authorName, 'md-ava')}
      <div><div class="md-name">${esc(t.authorName)}</div><div class="md-handle">@${esc(t.screenName)} · ${timeAgo(t.tweetCreatedAt)}</div></div></div>
    <div class="md-stats">
      ${stat('阅读', fmt(t.viewsCount))}${stat('点赞', fmt(t.likesCount))}${stat('转发', fmt(t.retweetsCount))}
      ${stat('回复', fmt(t.repliesCount))}${stat('引用', fmt(t.quotesCount))}${stat('收藏', fmt(t.bookmarksCount))}
      ${stat('热度', fmt(t.heatScore), 'hl')}${stat('飙升', fmt(t.velocityScore), 'hl')}${stat('作者粉丝', fmt(t.authorFollowers))}
    </div>
    <div class="md-text">${esc(t.text || '')}</div>
    ${imgs(t.mediaUrls)}
    <div class="md-actions">
      <a class="btn-dark" href="${esc(url)}" target="_blank" rel="noopener">打开原推 ↗</a>
      <button class="btn-lite" data-copy="${esc(url)}">复制链接</button>
    </div>`);
}
function openCreatorModal(handle) {
  const a = (state.data.accounts || []).find((x) => x.screenName === handle); if (!a) return;
  const url = 'https://x.com/' + a.screenName;
  const top = a.topTweetId ? ('https://x.com/' + a.screenName + '/status/' + a.topTweetId) : '';
  openModal(`
    <div class="md-head">${avatar(a.avatar, a.name, 'md-ava')}
      <div><div class="md-name">${esc(a.name)} ${a.verified ? '<span class="vf">✓</span>' : ''}</div><div class="md-handle">@${esc(a.screenName)} · ${esc(a.category || '')}</div></div></div>
    <div class="md-stats">
      ${stat('粉丝', fmt(a.followersCount))}${stat('涨粉', '+' + fmt(a.followerGain), 'hl')}${stat('增长率', (a.followerGrowthRate || 0).toFixed(1) + '%')}
      ${stat('总曝光', fmt(a.totalViews))}${stat('均读', fmt(a.avgViewsPerTweet))}${stat('推文数', fmt(a.tweetCount))}
      ${stat('总互动', fmt(a.totalEngagements))}${stat('关注', fmt(a.followingCount))}${stat('状态数', fmt(a.statusesCount))}
    </div>
    ${a.description ? `<div class="md-desc">${esc(a.description)}</div>` : ''}
    ${a.topTweetText ? `<div class="md-quote">代表作：${esc(a.topTweetText)}</div>` : ''}
    <div class="md-actions">
      <a class="btn-dark" href="${esc(url)}" target="_blank" rel="noopener">打开主页 ↗</a>
      ${top ? `<a class="btn-lite" href="${esc(top)}" target="_blank" rel="noopener">看代表作 ↗</a>` : ''}
      <button class="btn-lite" data-copy="${esc(url)}">复制主页链接</button>
    </div>`);
}
function openTopicModal(id) {
  const list = state.data.topics || [];
  const t = list.find((x) => x.id === id); if (!t) return;
  const rank = t.rank || (list.indexOf(t) + 1);
  openModal(`
    <div class="md-topic-t">${sentimentBadge(t.sentiment)} <span>#${rank}</span> ${esc(t.title)}</div>
    <div class="md-stats">
      ${stat('热度', fmt(t.heatScore), 'hl')}${stat('曝光', fmt(t.totalViews))}${stat('讨论', fmt(t.tweetCount))}${stat('作者数', fmt(t.authorCount))}
    </div>
    <div class="md-text">${esc(t.summary || '')}</div>
    ${Array.isArray(t.keyTakeaways) && t.keyTakeaways.length ? `<div class="md-block"><h4>要点</h4><ul>${t.keyTakeaways.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></div>` : ''}
    ${Array.isArray(t.keywords) && t.keywords.length ? `<div class="md-kws">${t.keywords.map((k) => `<span class="kw">${esc(k)}</span>`).join('')}</div>` : ''}
    ${Array.isArray(t.sampleTweets) && t.sampleTweets.length ? `<div class="md-block"><h4>样例推文</h4>${t.sampleTweets.slice(0, 3).map((s) => `<div class="md-quote">${esc(s.text || s)}</div>`).join('')}</div>` : ''}
    <div class="md-actions"><button class="btn-dark" data-install>用此话题创作 →</button></div>`);
}

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-mclose]')) { closeModal(); return; }
  const di = e.target.closest('[data-install]'); if (di) { closeModal(); location.href = '/ai-tweet-reply'; return; }
  const cp = e.target.closest('[data-copy]'); if (cp) { copy(cp.dataset.copy); return; }
  const chip = e.target.closest('[data-cat]');
  if (chip) { state.cat = chip.dataset.cat; render(); return; }
  const ctab = e.target.closest('[data-ctab]');
  if (ctab) { state.creatorTab = ctab.dataset.ctab; render(); return; }
  const tsort = e.target.closest('[data-tsort]');
  if (tsort) { state.tweetSort = tsort.dataset.tsort; render(); return; }
  const tw = e.target.closest('[data-tweet]'); if (tw) { openTweetModal(tw.dataset.tweet); return; }
  const cr = e.target.closest('[data-creator]'); if (cr) { openCreatorModal(cr.dataset.creator); return; }
  const tpc = e.target.closest('[data-topic]'); if (tpc) { openTopicModal(tpc.dataset.topic); return; }
});
$('#search').addEventListener('input', (e) => { state.search = e.target.value.trim(); renderCreators(state.data); renderTopics(state.data); renderTweets(state.data); });
$('#refresh').addEventListener('click', () => load(true));

/* ---------- skeleton ---------- */
function skeleton() {
  const st = $('#stats'); if (st) st.innerHTML = Array.from({ length: 6 }, () => `<div class="stat"><div class="sk" style="height:12px;width:60%;margin-bottom:9px"></div><div class="sk" style="height:20px;width:45%"></div></div>`).join('');
  const lines = (n, h) => Array.from({ length: n }, (_, i) => `<div class="sk" style="height:${h || 40}px;margin:8px 0"></div>`).join('');
  if ($('#creatorsCard')) $('#creatorsCard').innerHTML = `<div class="card-head"><div class="ci">👑</div><div><div class="t">创作者起爆榜</div><div class="s">加载中…</div></div></div>` + lines(6, 52);
  if ($('#topicsCard')) $('#topicsCard').innerHTML = `<div class="card-head"><div class="ci">🔥</div><div><div class="t">热点话题起爆榜</div><div class="s">加载中…</div></div></div>` + lines(4, 64);
  if ($('#tweetsCard')) $('#tweetsCard').innerHTML = `<div class="card-head"><div class="ci">📈</div><div><div class="t">推文起爆榜</div><div class="s">加载中…</div></div></div>` + lines(7, 46);
}

/* ---------- load ---------- */
async function load(force) {
  const btn = $('#refresh');
  btn.disabled = true; btn.textContent = '↻ 加载中…';
  if (!state.data) skeleton();
  try {
    const r = await fetch('/api/rank?board=all' + (force ? '&t=' + Date.now() : ''), { cache: 'no-store' });
    const j = await r.json();
    if (j && j.ok !== false) { state.data = j; }
    else { throw new Error(j && j.error || '接口返回失败'); }
  } catch (e) {
    try {
      const s = await fetch('./snapshot.json', { cache: 'no-store' });
      state.data = await s.json();
    } catch (e2) {
      state.data = { risingTweets: [], hotTopics: [], accounts: [], topics: [], source: 'partial', fetchedAt: null };
      document.body.insertAdjacentHTML('afterbegin', `<div class="err" style="margin:12px auto;max-width:600px">实时接口失败：${esc(e.message)}</div>`);
    }
  } finally {
    render();
    btn.disabled = false; btn.textContent = '↻ 刷新';
    applyTab();
    openFromHash();
  }
}
function applyTab() {
  const t = new URLSearchParams(location.search).get('tab');
  if (!t || !state.data) return;
  if (t === 'tweets') { state.tweetSort = 'rising'; renderTweets(state.data); $('#tweetsCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (t === 'creators') { $('#creatorsCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (t === 'topics') { $('#topicsCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
}
function openFromHash() {
  if (!state.data) return;
  const h = decodeURIComponent(location.hash.replace(/^#/, ''));
  const m = h.match(/^(tweet|creator|topic)=(.+)$/);
  if (!m) return;
  if (m[1] === 'tweet') openTweetModal(m[2]);
  else if (m[1] === 'creator') openCreatorModal(m[2]);
  else if (m[1] === 'topic') openTopicModal(m[2]);
}
load(false);
