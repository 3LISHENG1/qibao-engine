'use strict';
/**
 * xsearch.js — 按关键词搜 X 推文（第三方数据商 twitterapi.io）
 * 需环境变量 TWITTERAPI_KEY（在 https://twitterapi.io 注册获取）。
 * 将来换别的数据商，只改本文件即可。
 */
const https = require('https');

const ENV_KEY = process.env.TWITTERAPI_KEY || '';
const HOST = 'api.twitterapi.io';

function httpGet(path, headers) {
  return new Promise((resolve) => {
    const req = https.request({ host: HOST, path, method: 'GET', timeout: 15000, headers }, (res) => {
      let b = '';
      res.on('data', (c) => { b += c; });
      res.on('end', () => {
        let j = null;
        try { j = JSON.parse(b); } catch (e) {}
        resolve({ status: res.statusCode, body: j, raw: b });
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (e) => resolve({ status: 0, error: String((e && e.message) || e) }));
    req.end();
  });
}

function norm(t) {
  const a = t.author || {};
  return {
    id: t.id,
    text: t.text || '',
    url: t.url || (a.userName ? 'https://x.com/' + a.userName + '/status/' + t.id : ''),
    authorName: a.name || '',
    authorHandle: a.userName ? '@' + a.userName : '',
    avatar: a.profilePicture || '',
    createdAt: t.createdAt || '',
    lang: t.lang || '',
    metrics: {
      likes: t.likeCount || 0,
      retweets: t.retweetCount || 0,
      replies: t.replyCount || 0,
      views: t.viewCount || 0,
    },
  };
}

async function search(query, opts) {
  const key = (opts && opts.key) || ENV_KEY;
  if (!key) return { ok: false, code: 'NO_KEY', error: '未配置 X 数据 API Key（可在设置页填 twitterapi.io Key）' };
  if (!query || !String(query).trim()) return { ok: false, code: 'EMPTY_QUERY', error: '请输入关键词' };
  const type = (opts && opts.type) === 'Top' ? 'Top' : 'Latest';
  const path = '/twitter/tweet/advanced_search?query=' + encodeURIComponent(query) + '&queryType=' + type;
  const r = await httpGet(path, { 'X-API-Key': key, 'Accept': 'application/json', 'User-Agent': 'qibao/1.0' });
  if (r.status !== 200 || !r.body) {
    return { ok: false, code: 'UPSTREAM', status: r.status, error: r.error || String((r.raw || '')).slice(0, 200) };
  }
  const arr = Array.isArray(r.body.tweets) ? r.body.tweets : [];
  return { ok: true, count: arr.length, tweets: arr.map(norm), nextCursor: r.body.next_cursor || null };
}

module.exports = { search, hasKey: !!ENV_KEY };
