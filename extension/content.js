'use strict';
/* content.js — 在 x.com 注入“起爆榜”悬浮面板 + 一键预填 AI 评论（辅助模式） */
(function () {
  if (window.__spCopilotLoaded) return;
  window.__spCopilotLoaded = true;
  const SP = window.SP;

  /* ---------- shadow DOM 隔离样式 ---------- */
  const host = document.createElement('div');
  host.id = 'sp-copilot-host';
  document.documentElement.appendChild(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host{all:initial}
      .fab{position:fixed;right:16px;top:42%;z-index:2147483000;width:52px;height:52px;border-radius:16px;
        background:linear-gradient(135deg,#2563eb,#3b82f6);color:#fff;border:0;cursor:pointer;font-size:18px;
        box-shadow:0 10px 26px rgba(37,99,235,.45);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-family:system-ui}
      .fab span{font-size:9px;font-weight:700;letter-spacing:.5px}
      .fab:hover{transform:translateY(-1px)}
      .panel{position:fixed;right:16px;top:calc(42% - 40px);z-index:2147483000;width:348px;max-height:70vh;
        background:#fff;border:1px solid #eceef3;border-radius:16px;box-shadow:0 20px 60px rgba(16,24,40,.22);
        display:flex;flex-direction:column;overflow:hidden;font-family:-apple-system,"Segoe UI","PingFang SC",system-ui;color:#14161c}
      .panel.hidden{display:none}
      .ph{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #eceef3}
      .ph .dot{width:8px;height:8px;border-radius:99px;background:#16a34a;animation:pl 1.4s infinite}
      .ph b{font-size:13.5px}
      .ph .sub{font-size:11px;color:#8a92a3}
      .ph .x{margin-left:auto;border:0;background:#f4f5f9;width:24px;height:24px;border-radius:7px;cursor:pointer;color:#4b5563}
      @keyframes pl{0%,100%{opacity:1}50%{opacity:.3}}
      .src{font-size:10.5px;color:#8a92a3;padding:6px 14px;background:#fafafe;border-bottom:1px solid #eceef3}
      .list{overflow-y:auto}
      .tw{display:flex;gap:9px;padding:10px 14px;border-bottom:1px solid #f1f2f7;align-items:flex-start}
      .tw:hover{background:#fafafe}
      .rk{flex:none;width:19px;height:19px;border-radius:6px;background:#f1f2f7;color:#4b5563;font-weight:800;font-size:10.5px;display:flex;align-items:center;justify-content:center}
      .rk.t{background:#fff1f0;color:#d9363e}
      .body{flex:1;min-width:0}
      .tx{font-size:12.5px;font-weight:600;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
      .meta{font-size:10.5px;color:#8a92a3;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .acts{flex:none;display:flex;flex-direction:column;gap:5px}
      .acts button{border:1px solid #e2e6ee;background:#fff;border-radius:7px;padding:3px 8px;font-size:10.5px;color:#4b5563;cursor:pointer;white-space:nowrap;font-family:inherit}
      .acts button:hover{border-color:#2563eb;color:#2563eb}
      .acts button.pri{background:#2563eb;color:#fff;border-color:#2563eb}
      .acts button.pri:hover{color:#fff;filter:brightness(1.06)}
      .foot{display:flex;align-items:center;gap:8px;padding:9px 14px;font-size:10.5px;color:#8a92a3;border-top:1px solid #eceef3}
      .foot .tone{border:1px solid #e2e6ee;border-radius:7px;padding:3px 6px;font-size:10.5px;color:#4b5563;background:#fff;font-family:inherit;cursor:pointer}
      .foot span{margin-left:auto}
      .empty{padding:26px 14px;text-align:center;color:#8a92a3;font-size:12px}
      .toast{position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:2147483001;background:rgba(20,22,28,.94);color:#fff;font-size:12.5px;padding:9px 16px;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.3);font-family:system-ui}
    </style>
    <button class="fab" id="fab">⚡<span>起爆</span></button>
    <div class="panel hidden" id="panel">
      <div class="ph"><span class="dot"></span><b>X 起爆榜</b><span class="sub">实时</span><button class="x" id="close">✕</button></div>
      <div class="src" id="src">加载中…</div>
      <div class="list" id="list"><div class="empty">加载中…</div></div>
      <div class="foot"><select id="tone" class="tone" title="评论语气"></select><span>辅助模式 · 发送前请确认 👌</span></div>
    </div>`;

  const $ = (s) => root.querySelector(s);
  let DATA = null;
  let TONE = 'agree';
  $('#tone').innerHTML = (SP.TONES || []).map(([v, l]) => `<option value="${v}">${l}</option>`).join('');

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    root.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  function tweetById(id) { return ((DATA && DATA.risingTweets) || []).find((x) => String(x.id) === String(id)); }
  function tweetUrl(t) { return t.sourceUrl || ('https://x.com/' + t.screenName + '/status/' + t.id); }

  function render() {
    const list = $('#list');
    if (!DATA) return;
    if (DATA.ok === false && !(DATA.risingTweets || []).length) {
      list.innerHTML = '<div class="empty">连接不到本地接口。<br>请先运行 <b>node server.js</b>（端口 4321）。</div>';
      $('#src').textContent = '接口未连接'; return;
    }
    const tw = (DATA.risingTweets || []).slice().sort((a, b) => (b.heatScore || 0) - (a.heatScore || 0)).slice(0, 15);
    $('#src').textContent = `共 ${(DATA.risingTweets || []).length} 条 · ${DATA.source === 'snapshot' ? '离线快照' : '实时'} · 点 AI 评论即预填`;
    if (!tw.length) { list.innerHTML = '<div class="empty">暂无数据</div>'; return; }
    list.innerHTML = tw.map((t, i) => `
      <div class="tw">
        <div class="rk ${t.rank === 1 ? 't' : ''}">${t.rank || i + 1}</div>
        <div class="body">
          <div class="tx">${SP.esc(t.text || '')}</div>
          <div class="meta">@${SP.esc(t.screenName)} · 👁 ${SP.fmt(t.viewsCount)} · 🔥 ${SP.fmt(t.heatScore)}</div>
        </div>
        <div class="acts">
          <button data-open="${SP.esc(t.id)}">打开</button>
          <button class="pri" data-cmt="${SP.esc(t.id)}">AI 评论</button>
          <button data-queue="${SP.esc(t.id)}">＋排期</button>
        </div>
      </div>`).join('');
  }

  function load(force) {
    try {
      chrome.runtime.sendMessage({ type: 'getRank', force: !!force }, (resp) => {
        DATA = resp && resp.data ? resp.data : { risingTweets: [] };
        render();
      });
    } catch (e) {
      DATA = { risingTweets: [], ok: false };
      render();
    }
  }

  /* ---------- 交互 ---------- */
  root.addEventListener('click', async (e) => {
    const target = e.target;
    if (target.closest('#fab')) {
      const p = $('#panel');
      p.classList.toggle('hidden');
      $('#fab').style.display = p.classList.contains('hidden') ? 'flex' : 'none';
      if (!p.classList.contains('hidden') && !DATA) load(false);
      return;
    }
    if (target.closest('#close')) { $('#panel').classList.add('hidden'); $('#fab').style.display = 'flex'; return; }
    const o = target.closest('[data-open]');
    if (o) { const t = tweetById(o.dataset.open); if (t) window.open(tweetUrl(t), '_blank'); return; }
    const c = target.closest('[data-cmt]');
    if (c) {
      const t = tweetById(c.dataset.cmt); if (!t) return;
      const comment = SP.genComment(t.text, TONE);
      await SP.copy(comment);
      chrome.runtime.sendMessage({ type: 'setPending', id: t.id, text: comment });
      toast('评论已生成并复制，正在打开原推，稍后自动预填…');
      setTimeout(() => window.open(tweetUrl(t), '_blank'), 400);
      return;
    }
    const qb = target.closest('[data-queue]');
    if (qb) {
      const t = tweetById(qb.dataset.queue); if (!t) return;
      try {
        chrome.runtime.sendMessage({ type: 'addQueue', item: { id: t.id, text: t.text, screenName: t.screenName, authorName: t.authorName, url: tweetUrl(t), ts: Date.now() } }, (r) => {
          toast(r && r.ok ? '已加入排期队列（' + r.count + '）' : '加入失败');
        });
      } catch (e) { toast('扩展上下文不可用'); }
      return;
    }
  });

  root.addEventListener('change', (e) => { if (e.target && e.target.id === 'tone') TONE = e.target.value; }, true);

  /* ---------- 打开推文页后：自动预填回复框 ---------- */
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(fn, timeout) {
    const end = Date.now() + (timeout || 8000);
    while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(300); }
    return null;
  }
  async function tryPrefill() {
    const m = location.pathname.match(/\/status\/(\d+)/);
    if (!m) return;
    const id = m[1];
    const key = 'pending_' + id;
    let store;
    try { store = await chrome.storage.local.get(key); } catch (e) { return; }
    const pend = store && store[key];
    if (!pend || !pend.text) return;
    if (Date.now() - (pend.t || 0) > 5 * 60 * 1000) { chrome.storage.local.remove(key); return; }
    const editor = await waitFor(() => document.querySelector('div[contenteditable="true"][data-testid="tweetTextarea_0"]'), 9000);
    let ok = false;
    if (editor) {
      await sleep(600);
      try { editor.focus(); } catch (e) {}
      try { document.execCommand('insertText', false, pend.text); } catch (e) {}
      await sleep(250);
      if (!editor.textContent || !editor.textContent.trim()) {
        try {
          editor.textContent = pend.text;
          editor.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: pend.text }));
        } catch (e) {}
        await sleep(150);
      }
      ok = !!(editor.textContent && editor.textContent.trim());
      if (ok) { try { editor.focus(); } catch (e) {} }
    }
    chrome.storage.local.remove(key);
    if (ok) toast('已为你预填评论，确认无误后手动点“回复”发送 🙂');
    else toast('没自动定位到回复框，评论已复制到剪贴板，请手动粘贴发送 👀');
  }

  // SPA 路由变化也尝试预填
  let lastHref = '';
  setInterval(() => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      tryPrefill();
    }
  }, 1500);
  tryPrefill();
})();
