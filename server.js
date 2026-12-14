'use strict';
/**
 * server.js — 零依赖 Node 服务器
 *   GET  /                      -> 主页
 *   GET  /rank                  -> 起爆榜
 *   GET  /install               -> 插件安装指引
 *   GET  /pricing /signup /login /account /checkout  -> SaaS 会员相关页面
 *   GET  /api/rank?board=...    -> 榜单数据（可替换数据层）
 *   POST /api/auth/*            -> 注册/登录/登出
 *   GET  /api/auth/me           -> 当前用户
 *   POST /api/billing/*         -> 模拟支付：下单/确认/取消
 *   POST /api/ai/comment        -> 受额度限制的 AI 评论生成
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const { getRank } = require('./lib/datafeed');
const auth = require('./lib/auth');
const billing = require('./lib/billing');
const entitle = require('./lib/entitle');
const { PLANS, effectivePlan, limitsFor } = require('./lib/plans');
const { genComment } = require('./lib/gen');
const xsearch = require('./lib/xsearch');
const byok = require('./lib/byok');
const ai = require('./lib/ai');

const PORT = process.env.PORT || 4321;
const PUB = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.zip': 'application/zip',
};

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { resolve({}); } });
  });
}

/* 给前端的用户视图（含有效计划、额度、今日用量） */
function userView(u) {
  return {
    id: u.id,
    email: u.email,
    plan: effectivePlan(u),
    rawPlan: u.plan,
    planExpiresAt: u.planExpiresAt || null,
    usage: entitle.getTodayUsage(u),
    limits: limitsFor(u),
  };
}

function needAuth(req, res) {
  const u = auth.getSessionUser(req);
  if (!u) { json(res, 401, { ok: false, code: 'AUTH' }); return null; }
  return u;
}

async function handleApi(req, res) {
  const u0 = new URL(req.url, 'http://x');
  const p = u0.pathname;
  if (!p.startsWith('/api/')) return false;
  const method = req.method;

  /* ---- 榜单 ---- */
  if (p === '/api/rank') {
    const board = u0.searchParams.get('board') || 'all';
    const data = await getRank(board);
    json(res, data.ok === false ? 502 : 200, data);
    return true;
  }

  /* ---- 认证 ---- */
  if (p === '/api/auth/register') {
    if (method !== 'POST') { json(res, 405, { ok: false, code: 'METHOD' }); return true; }
    const b = await readBody(req);
    const r = auth.register(b.email, b.password);
    if (r.error) { json(res, r.error === 'EMAIL_EXISTS' ? 409 : 400, { ok: false, code: r.error }); return true; }
    res.setHeader('Set-Cookie', auth.sessionCookie(r.user.id));
    json(res, 201, { ok: true, user: userView(r.user) });
    return true;
  }
  if (p === '/api/auth/login') {
    if (method !== 'POST') { json(res, 405, { ok: false, code: 'METHOD' }); return true; }
    const b = await readBody(req);
    const r = auth.login(b.email, b.password);
    if (r.error) { json(res, 401, { ok: false, code: r.error }); return true; }
    res.setHeader('Set-Cookie', auth.sessionCookie(r.user.id));
    json(res, 200, { ok: true, user: userView(r.user) });
    return true;
  }
  if (p === '/api/auth/logout') {
    res.setHeader('Set-Cookie', auth.clearCookie());
    json(res, 200, { ok: true });
    return true;
  }
  if (p === '/api/auth/me') {
    const u = auth.getSessionUser(req);
    if (!u) { json(res, 401, { ok: false, code: 'AUTH' }); return true; }
    json(res, 200, { ok: true, user: userView(u) });
    return true;
  }

  /* ---- 计费（模拟支付） ---- */
  if (p === '/api/billing/plans') {
    json(res, 200, { ok: true, plans: Object.values(PLANS) });
    return true;
  }
  if (p === '/api/billing/checkout') {
    if (method !== 'POST') { json(res, 405, { ok: false, code: 'METHOD' }); return true; }
    const u = needAuth(req, res); if (!u) return true;
    const b = await readBody(req);
    const order = billing.createOrder(u, b.plan || 'pro', b.cycle || 'month');
    json(res, 200, { ok: true, orderId: order.id, amount: order.amount, plan: order.plan, cycle: order.cycle, checkoutUrl: '/checkout?order=' + order.id });
    return true;
  }
  if (p === '/api/billing/confirm') {
    if (method !== 'POST') { json(res, 405, { ok: false, code: 'METHOD' }); return true; }
    const u = needAuth(req, res); if (!u) return true;
    const b = await readBody(req);
    const r = billing.confirmOrder(b.orderId);
    if (r.error || !r.user) { json(res, 400, { ok: false, code: r.error || 'FAIL' }); return true; }
    json(res, 200, { ok: true, user: userView(r.user), already: !!r.already });
    return true;
  }
  if (p === '/api/billing/cancel') {
    if (method !== 'POST') { json(res, 405, { ok: false, code: 'METHOD' }); return true; }
    const u = needAuth(req, res); if (!u) return true;
    const r = billing.cancel(u.id);
    json(res, 200, { ok: true, user: userView(r.user) });
    return true;
  }

  /* ---- BYOK：客户自带 Key 的设置 / 测试 / 清除 ---- */
  if (p === '/api/settings/keys' && method === 'GET') {
    const u = needAuth(req, res); if (!u) return true;
    json(res, 200, { ok: true, keys: byok.status(u.id) });
    return true;
  }
  if (p === '/api/settings/keys' && method === 'POST') {
    const u = needAuth(req, res); if (!u) return true;
    const b = await readBody(req);
    byok.setKeys(u.id, b || {});
    json(res, 200, { ok: true, keys: byok.status(u.id) });
    return true;
  }
  if (p === '/api/settings/keys/clear' && method === 'POST') {
    const u = needAuth(req, res); if (!u) return true;
    const b = await readBody(req);
    if (b && (b.type === 'ai' || b.type === 'xdata')) byok.clear(u.id, b.type);
    json(res, 200, { ok: true, keys: byok.status(u.id) });
    return true;
  }
  if (p === '/api/settings/keys/test' && method === 'POST') {
    const u = needAuth(req, res); if (!u) return true;
    const b = await readBody(req);
    const type = b && b.type;
    if (type === 'ai') {
      const creds = byok.aiCreds(u.id);
      if (!creds) { json(res, 400, { ok: false, code: 'NO_KEY', error: '尚未配置 AI Key' }); return true; }
      const r = await ai.test(creds);
      json(res, r.ok ? 200 : 502, r);
      return true;
    }
    if (type === 'xdata') {
      const creds = byok.xdataCreds(u.id);
      if (!creds) { json(res, 400, { ok: false, code: 'NO_KEY', error: '尚未配置 X 数据 Key' }); return true; }
      const r = await xsearch.search('AI', { type: 'Latest', key: creds.apiKey });
      json(res, r.ok ? 200 : 502, { ok: r.ok, count: r.count || 0, error: r.error });
      return true;
    }
    json(res, 400, { ok: false, code: 'BAD_TYPE' });
    return true;
  }

  /* ---- AI 评论：BYOK 优先，其次模板+额度 ---- */
  if (p === '/api/ai/comment') {
    if (method !== 'POST') { json(res, 405, { ok: false, code: 'METHOD' }); return true; }
    const u = needAuth(req, res); if (!u) return true;
    const b = await readBody(req);
    const creds = byok.aiCreds(u.id);
    if (creds) {
      const r = await ai.generate(creds, b.text, b.tone);
      if (r.ok) { json(res, 200, { ok: true, comment: r.text, source: 'byok' }); return true; }
      json(res, 200, { ok: true, comment: genComment(b.text, b.tone), source: 'template-fallback', warning: r.error });
      return true;
    }
    const check = entitle.canUse(u, 'aiComment');
    if (!check.ok) { json(res, 402, { ok: false, code: 'LIMIT', upgrade: true, used: check.used, max: check.max }); return true; }
    const consumed = entitle.consume(u, 'aiComment');
    json(res, 200, { ok: true, comment: genComment(b.text, b.tone), used: consumed.used, max: consumed.max, source: 'template' });
    return true;
  }

  /* ---- X 关键词搜索 ----
   * 有第三方密钥(TWITTERAPI_KEY)：走全网搜索，Pro 专享
   * 无密钥：退化为「在本地起爆榜数据里按关键词搜」，登录即可用（免费） */
  if (p === '/api/x/search') {
    const u = needAuth(req, res); if (!u) return true;
    const q = (u0.searchParams.get('q') || '').trim();
    const type = u0.searchParams.get('type') || 'Latest';

    // 客户自带 X 数据 Key：用他的 Key（登录即可，不占平台成本）
    const xc = byok.xdataCreds(u.id);
    if (xc) {
      const r = await xsearch.search(q, { type, key: xc.apiKey });
      const code = r.ok ? 200 : (r.code === 'EMPTY_QUERY' ? 400 : 502);
      json(res, code, Object.assign({ source: 'byok' }, r));
      return true;
    }

    if (xsearch.hasKey) {
      if (effectivePlan(u) !== 'pro') { json(res, 402, { ok: false, code: 'UPGRADE', message: '全网 X 搜索为 Pro 专享' }); return true; }
      const r = await xsearch.search(q, { type });
      const code = r.ok ? 200 : (r.code === 'EMPTY_QUERY' ? 400 : 502);
      json(res, code, r);
      return true;
    }

    if (!q) { json(res, 400, { ok: false, code: 'EMPTY_QUERY', error: '请输入关键词' }); return true; }
    const data = await getRank('all');
    const pool = Array.isArray(data.risingTweets) ? data.risingTweets : [];
    const needle = q.toLowerCase();
    const hit = pool.filter((t) => (String(t.text || '') + ' ' + String(t.authorName || '') + ' ' + String(t.screenName || '')).toLowerCase().indexOf(needle) >= 0);
    const mapped = hit.slice(0, 60).map((t) => ({
      id: t.id,
      text: t.text || '',
      url: t.sourceUrl || ('https://x.com/' + (t.screenName || '') + '/status/' + t.id),
      authorName: t.authorName || '',
      authorHandle: t.screenName ? '@' + t.screenName : '',
      avatar: t.authorAvatar || '',
      createdAt: t.tweetCreatedAt || '',
      lang: t.lang || '',
      metrics: { likes: t.likesCount || 0, retweets: t.retweetsCount || 0, replies: t.repliesCount || 0, views: t.viewsCount || 0 },
      heatScore: t.heatScore || 0,
    }));
    json(res, 200, { ok: true, source: 'local', count: mapped.length, pool: pool.length, tweets: mapped });
    return true;
  }

  json(res, 404, { ok: false, code: 'NOT_FOUND' });
  return true;
}

function serveFile(name, res, code) {
  fs.readFile(path.join(PUB, name), (err, buf) => {
    if (err) { res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('500'); }
    res.writeHead(code || 200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  const fp = path.join(PUB, path.normalize(urlPath).replace(/^(\.\.[\/\\])+/, ''));
  if (!fp.startsWith(PUB)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(fp, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

// page routes
function routePage(pathname) {
  if (pathname === '/' || pathname === '/zh' || pathname === '/zh/' ||
      pathname === '/zh/x-auto-engagement' || pathname === '/x-auto-engagement') return 'home.html';
  if (pathname === '/rank' || pathname === '/zh/rank' || pathname.startsWith('/rank/') ||
      pathname.startsWith('/zh/rank')) return 'rank.html';
  if (pathname === '/install' || pathname === '/zh/install' || pathname === '/install/' || pathname === '/zh/install/') return 'install.html';
  if (pathname === '/signup' || pathname === '/zh/signup') return 'signup.html';
  if (pathname === '/login' || pathname === '/zh/login') return 'login.html';
  if (pathname === '/pricing' || pathname === '/zh/pricing') return 'pricing.html';
  if (pathname === '/account' || pathname === '/zh/account') return 'account.html';
  if (pathname === '/checkout' || pathname === '/zh/checkout') return 'checkout.html';
  if (pathname === '/search' || pathname === '/zh/search') return 'search.html';
  if (pathname === '/settings' || pathname === '/zh/settings') return 'settings.html';
  if (!/\.[a-z0-9]+$/i.test(pathname)) return 'page.html'; // 其余无扩展名路径 -> 通用内容页
  return null;
}

const server = http.createServer(async (req, res) => {
  try {
    if (await handleApi(req, res)) return;
  } catch (e) {
    if (!res.headersSent) json(res, 500, { ok: false, error: String((e && e.message) || e) });
    return;
  }
  const pathname = decodeURIComponent(req.url.split('?')[0]);
  const page = routePage(pathname);
  if (page) return serveFile(page, res);
  serveStatic(req, res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('起爆引擎 已启动: http://127.0.0.1:' + PORT);
});
