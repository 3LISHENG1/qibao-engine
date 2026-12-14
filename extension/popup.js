'use strict';
/* popup.js — 起爆榜 / 排期队列 */
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const SP = window.SP;
let DATA = null;
const state = { tab: 'list', q: '', cat: '全部', tone: 'agree' };
let CATMAP = {};

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'sp-toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1600);
}
const getQueue = () => new Promise((res) => chrome.storage.local.get('queue', (r) => res(r.queue || [])));
const setQueue = (q) => new Promise((res) => chrome.storage.local.set({ queue: q }, res));

function buildTone() {
  $('#tone').innerHTML = SP.TONES.map(([v, l]) => `<option value="${v}"${v === state.tone ? ' selected' : ''}>${l}</option>`).join('');
}
function buildCatMap() {
  CATMAP = {};
  (DATA.accounts || []).forEach((a) => { if (a.screenName && a.category) CATMAP[a.screenName] = a.category; });
}
const tweetCat = (t) => CATMAP[t.screenName] || '其他';
function tweetUrl(t) { return t.sourceUrl || ('https://x.com/' + t.screenName + '/status/' + t.id); }
function tweetById(id) { return ((DATA && DATA.risingTweets) || []).find((x) => String(x.id) === String(id)); }

function renderDomains() {
  const box = $('#domains');
  if (state.tab !== 'list') { box.style.display = 'none'; return; }
  box.style.display = 'flex';
  const cats = new Set(['全部']);
  ((DATA && DATA.risingTweets) || []).forEach((t) => cats.add(tweetCat(t)));
  box.innerHTML = [...cats].map((c) => `<span class="dchip ${c === state.cat ? 'on' : ''}" data-cat="${SP.esc(c)}">${SP.esc(c)}</span>`).join('');
}

function filtered() {
  const arr = (DATA.risingTweets || []).filter((t) => {
    if (state.cat !== '全部' && tweetCat(t) !== state.cat) return false;
    if (!state.q) return true;
    const hay = ((t.text || '') + (t.authorName || '') + (t.screenName || '')).toLowerCase();
    return hay.includes(state.q.toLowerCase());
  });
  return arr.sort((a, b) => (b.heatScore || 0) - (a.heatScore || 0));
}

function renderList() {
  const box = $('#list');
  if (!DATA) { box.innerHTML = '<div class="ph-empty">加载中…</div>'; return; }
  if (DATA.ok === false && !(DATA.risingTweets || []).length) {
    box.innerHTML = '<div class="ph-empty">无法连接本地接口。<br>请先在命令行运行 <b>node server.js</b>（端口 4321）后刷新。</div>';
    return;
  }
  const tw = filtered().slice(0, 20);
  if (!tw.length) { box.innerHTML = '<div class="ph-empty">没有匹配的推文</div>'; return; }
  box.innerHTML = tw.map((t, i) => `
    <div class="tw">
      <div class="rk ${t.rank === 1 ? 't' : ''}">${t.rank || i + 1}</div>
      <div class="body">
        <div class="tx">${SP.esc(t.text || '')}</div>
        <div class="meta"><span class="cat">${SP.esc(tweetCat(t))}</span> @${SP.esc(t.screenName)} · 👁 ${SP.fmt(t.viewsCount)} · 🔥 ${SP.fmt(t.heatScore)}</div>
      </div>
      <div class="acts">
        <button data-open="${SP.esc(t.id)}">打开</button>
        <button class="pri" data-cmt="${SP.esc(t.id)}">AI 评论</button>
        <button data-queue="${SP.esc(t.id)}">＋排期</button>
      </div>
    </div>`).join('');
}

async function renderQueue() {
  const box = $('#list');
  const q = await getQueue();
  $('#qCount').textContent = q.length;
  if ($('#qHint')) $('#qHint').textContent = q.length ? q.length + ' 条队列' : '';
  if (!q.length) { box.innerHTML = '<div class="ph-empty">排期队列为空。<br>在「起爆榜」或 x.com 浮窗里点「＋排期」收藏推文。</div>'; return; }
  box.innerHTML = q.map((it, i) => `
    <div class="tw">
      <div class="rk">${i + 1}</div>
      <div class="body">
        <div class="tx">${SP.esc(it.text || '')}</div>
        <div class="meta">@${SP.esc(it.screenName || '')} · ${SP.timeAgo(it.ts ? new Date(it.ts).toISOString() : '')}</div>
      </div>
      <div class="acts">
        <button data-qopen="${i}">打开</button>
        <button class="pri" data-qcopy="${i}">复制评论</button>
        <button data-qdel="${i}">移除</button>
      </div>
    </div>`).join('');
}

function render() {
  const isList = state.tab === 'list';
  $('#bar').style.display = isList ? 'flex' : 'none';
  const qt = $('#qtools'); if (qt) qt.classList.toggle('show', !isList);
  renderDomains();
  if (isList) renderList(); else renderQueue();
}

function csvCell(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function exportCSV(q) {
  const head = ['id', 'author', 'screenName', 'url', 'text', 'time'];
  const rows = [head.join(',')].concat(q.map((it) => [
    it.id, it.authorName, it.screenName, it.url, it.text,
    new Date(it.ts || Date.now()).toLocaleString('zh-CN'),
  ].map(csvCell).join(',')));
  const csv = '﻿' + rows.join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'qibao-queue-' + Date.now() + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function load(force) {
  $('#refresh').disabled = true;
  chrome.runtime.sendMessage({ type: 'getRank', force: !!force }, (resp) => {
    DATA = resp && resp.data ? resp.data : { risingTweets: [] };
    buildCatMap();
    if (DATA.fetchedAt) {
      const n = (DATA.risingTweets || []).length;
      const src = DATA.source === 'snapshot' ? '离线快照' : '实时';
      $('#domains') && ($('#domains').dataset.info = `共 ${n} 条 · ${src}`);
    }
    render();
    $('#refresh').disabled = false;
  });
}

/* ===== events ===== */
buildTone();
render();

document.addEventListener('click', async (e) => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { state.tab = tab.dataset.tab; $$('[data-tab]').forEach((b) => b.classList.toggle('on', b === tab)); render(); return; }

  const dc = e.target.closest('[data-cat]');
  if (dc) { state.cat = dc.dataset.cat; renderDomains(); renderList(); return; }

  const o = e.target.closest('[data-open]');
  if (o) { const t = tweetById(o.dataset.open); if (t) chrome.runtime.sendMessage({ type: 'openTweet', url: tweetUrl(t) }); return; }

  const c = e.target.closest('[data-cmt]');
  if (c) {
    const t = tweetById(c.dataset.cmt); if (!t) return;
    const comment = SP.genComment(t.text, state.tone);
    await SP.copy(comment);
    chrome.runtime.sendMessage({ type: 'setPending', id: t.id, text: comment });
    toast('AI 评论已复制，正在打开原推…');
    setTimeout(() => chrome.runtime.sendMessage({ type: 'openTweet', url: tweetUrl(t) }), 350);
    return;
  }

  const qb = e.target.closest('[data-queue]');
  if (qb) {
    const t = tweetById(qb.dataset.queue); if (!t) return;
    chrome.runtime.sendMessage({ type: 'addQueue', item: { id: t.id, text: t.text, screenName: t.screenName, authorName: t.authorName, url: tweetUrl(t), ts: Date.now() } }, (r) => {
      if (r && r.ok) { $('#qCount').textContent = r.count; toast('已加入排期队列'); }
    });
    return;
  }

  // queue actions
  const qo = e.target.closest('[data-qopen]');
  if (qo) { const q = await getQueue(); const it = q[+qo.dataset.qopen]; if (it) chrome.runtime.sendMessage({ type: 'openTweet', url: it.url }); return; }
  const qc = e.target.closest('[data-qcopy]');
  if (qc) { const q = await getQueue(); const it = q[+qc.dataset.qcopy]; if (it) { await SP.copy(SP.genComment(it.text, state.tone)); toast('评论已复制'); } return; }
  const qd = e.target.closest('[data-qdel]');
  if (qd) { let q = await getQueue(); q.splice(+qd.dataset.qdel, 1); await setQueue(q); renderQueue(); return; }

  if (e.target.id === 'qExport') { const q = await getQueue(); if (!q.length) { toast('队列为空'); return; } exportCSV(q); toast('已导出 CSV'); return; }
  if (e.target.id === 'qOpenAll') { const q = await getQueue(); if (!q.length) { toast('队列为空'); return; } q.forEach((it, i) => setTimeout(() => chrome.runtime.sendMessage({ type: 'openTweet', url: it.url }), i * 700)); toast('依次打开 ' + q.length + ' 个'); return; }

  if (e.target.id === 'full') { chrome.tabs.create({ url: 'http://127.0.0.1:4321/rank' }); return; }
  if (e.target.id === 'refresh') { load(true); return; }
});

document.addEventListener('input', (e) => { if (e.target.id === 'search') { state.q = e.target.value.trim(); renderList(); } });
document.addEventListener('change', (e) => { if (e.target.id === 'tone') { state.tone = e.target.value; } });

load(false);
