'use strict';
/* datafeed.js — 唯一可替换的数据层：对外只暴露 getRank(board)
 * 现在内部用 scrape（解析 sopilot.net 页面 RSC）；将来换成官方 X API 只改这里。 */
const { scrapeAll, scrapeBoard } = require('./scrape');

const TTL = 60 * 1000;
const cache = new Map();
const inflight = new Map();

async function getRank(board) {
  const key = board || 'all';
  const now = Date.now();
  const c = cache.get(key);
  if (c && now - c.t < TTL) return { ...c.data, cached: true };
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    try {
      const data = key === 'all' ? await scrapeAll() : await scrapeBoard(key);
      const out = { ok: true, board: key, ...data };
      cache.set(key, { t: Date.now(), data: out });
      return out;
    } catch (e) {
      return { ok: false, board: key, error: String((e && e.message) || e) };
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, p);
  return p;
}

module.exports = { getRank };
