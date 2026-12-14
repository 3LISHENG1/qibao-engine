/* auth.js — 会员页面公共工具 */
(function () {
  async function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    let r, data = {};
    try { r = await fetch(path, opts); } catch (e) { return { status: 0, data: { ok: false, code: 'NETWORK' } }; }
    try { data = await r.json(); } catch (e) {}
    return { status: r.status, data };
  }
  function $(sel) { return document.querySelector(sel); }
  function qs(name) { return new URLSearchParams(location.search).get(name); }
  function showMsg(el, text, kind) {
    if (!el) return;
    el.textContent = text;
    el.className = 'msg ' + (kind || 'err');
  }
  window.QB = { api, $, qs, showMsg };
})();
