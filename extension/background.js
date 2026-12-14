'use strict';
/* 起爆引擎 副驾 · 后台服务 worker
 * 负责：① 代取本地抓取接口（避免内容脚本的跨域/混合内容限制）
 *       ② 缓存 60s ③ 打开标签页 ④ 暂存待预填的评论
 */
const LOCAL_API = 'http://127.0.0.1:4321/api/rank?board=all';
// ↓↓↓ 部署到 GitHub Pages 后，把你的快照地址填这里（其他人下载后即用它取数）：
//     格式：https://<你的用户名>.github.io/<仓库名>/snapshot.json
const SNAPSHOT_URL = 'https://3lisheng1.github.io/qibao-engine/snapshot.json';
const TTL = 60 * 1000;

async function fetchLocal() {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 3500);
  try {
    const r = await fetch(LOCAL_API, { cache: 'no-store', signal: ctl.signal });
    if (!r.ok) throw new Error('local ' + r.status);
    const d = await r.json();
    if (d && d.ok !== false) return d;
    throw new Error('local bad payload');
  } finally { clearTimeout(t); }
}
async function fetchSnapshot() {
  if (!SNAPSHOT_URL) throw new Error('no SNAPSHOT_URL');
  const u = SNAPSHOT_URL + (SNAPSHOT_URL.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
  const r = await fetch(u, { cache: 'no-store' });
  if (!r.ok) throw new Error('snapshot ' + r.status);
  const d = await r.json();
  return Object.assign({ ok: true, board: 'all', source: 'snapshot' }, d);
}

async function getRank(force) {
  const now = Date.now();
  const st = await chrome.storage.local.get('rankCache');
  const c = st.rankCache;
  if (!force && c && now - c.t < TTL) return c.data;
  let data = null;
  try { data = await fetchLocal(); }
  catch (e1) {
    try { data = await fetchSnapshot(); }
    catch (e2) {
      if (c) return c.data; // 回退到旧缓存
      return { ok: false, error: String(e2 && e2.message || e2), risingTweets: [], accounts: [], topics: [] };
    }
  }
  if (data && data.ok !== false) await chrome.storage.local.set({ rankCache: { t: now, data } });
  return data;
}

chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (!msg || !msg.type) return;
  if (msg.type === 'getRank') {
    getRank(msg.force).then((data) => send({ ok: true, data }));
    return true; // 异步响应
  }
  if (msg.type === 'openTweet') {
    chrome.tabs.create({ url: msg.url });
    return;
  }
  if (msg.type === 'setPending') {
    // 以 tweetId 为键暂存待预填评论
    chrome.storage.local.set({ ['pending_' + msg.id]: { text: msg.text, t: Date.now() } });
    return;
  }
  if (msg.type === 'addQueue') {
    (async () => {
      const st = await chrome.storage.local.get('queue');
      const q = st.queue || [];
      if (!q.some((x) => String(x.id) === String(msg.item.id))) q.unshift(msg.item);
      await chrome.storage.local.set({ queue: q });
      send({ ok: true, count: q.length });
    })();
    return true;
  }
});
