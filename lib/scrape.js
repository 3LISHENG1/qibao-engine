'use strict';
/**
 * scrape.js — 服务端实时抓取 SoPilot X 起爆榜（第三方接口的实现）
 * 原理：榜单是 Next.js 服务端渲染进 HTML 的 RSC 数据，这里解析 self.__next_f。
 * 网络：本机代理无法访问 Cloudflare，这里用 DNS 解析出 CF 边缘 IP 直连（并发抢占最快 IP）+ 正确 SNI。
 */
const https = require('https');
const zlib = require('zlib');
const dns = require('dns').promises;

const HOST = 'sopilot.net';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// board -> [path, [arrayKeys]]
const PAGES = {
  overview: ['/zh/rank',          ['risingTweets', 'hotTopics']],
  tweets:   ['/zh/rank/tweets',   ['risingTweets']],
  creators: ['/zh/rank/creators', ['accounts']],
  topics:   ['/zh/rank/topic',    ['topics']],
};

let ipCache = null;
async function candidates() {
  if (process.env.SOPILOT_IP) return [process.env.SOPILOT_IP];
  if (ipCache && ipCache.length) return ipCache;
  try { ipCache = await dns.resolve4(HOST); } catch (e) { ipCache = []; }
  if (!ipCache.length) ipCache = ['172.67.192.197', '104.21.52.6'];
  return ipCache;
}

function reqTo(ip, path) {
  return new Promise((resolve, reject) => {
    const opts = {
      host: HOST, servername: HOST, path, method: 'GET', timeout: 12000,
      headers: {
        'Host': HOST, 'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml',
        'Accept-Encoding': 'gzip', 'Accept-Language': 'zh-CN,zh;q=0.9',
      },
      lookup: (h, o, cb) => {
        if (o && o.all) cb(null, [{ address: ip, family: 4 }]);
        else cb(null, ip, 4);
      },
    };
    const r = https.request(opts, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        let buf = Buffer.concat(chunks);
        const enc = String(res.headers['content-encoding'] || '');
        if (enc.includes('gzip')) { try { buf = zlib.gunzipSync(buf); } catch (e) {} }
        resolve({ status: res.statusCode, body: buf.toString('utf8'), ip });
      });
    });
    r.on('timeout', () => r.destroy(new Error('timeout ' + ip)));
    r.on('error', reject);
    r.end();
  });
}

async function getHtml(path) {
  const ips = await candidates();
  const attempts = ips.map((ip) =>
    reqTo(ip, path).then((r) => {
      if (r.status === 200 && r.body.length > 5000) return r;
      throw new Error('bad ' + ip + ' status=' + r.status + ' len=' + r.body.length);
    })
  );
  return await Promise.any(attempts); // 第一个成功的 IP
}

function decodeFlight(html) {
  const marker = 'self.__next_f.push([1,"';
  let i = 0; const parts = [];
  while (true) {
    const j = html.indexOf(marker, i);
    if (j < 0) break;
    let k = j + marker.length; const out = [];
    while (k < html.length) {
      const c = html[k];
      if (c === '\\') { out.push(html.slice(k, k + 2)); k += 2; continue; }
      if (c === '"') break;
      out.push(c); k += 1;
    }
    const raw = out.join('');
    try { parts.push(JSON.parse('"' + raw + '"')); } catch (e) { parts.push(raw); }
    i = k + 1;
  }
  return parts.join('');
}

function grabArray(key, s) {
  const needle = '"' + key + '":[';
  const i = s.indexOf(needle);
  if (i < 0) return null;
  const j = s.indexOf('[', i);
  let depth = 0, k = j, instr = false, esc = false;
  while (k < s.length) {
    const c = s[k];
    if (instr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') instr = false;
    } else {
      if (c === '"') instr = true;
      else if (c === '[') depth++;
      else if (c === ']') { depth--; if (depth === 0) { k++; break; } }
    }
    k++;
  }
  try { return JSON.parse(s.slice(j, k)); } catch (e) { return null; }
}

async function scrapeBoard(board) {
  const spec = PAGES[board];
  if (!spec) throw new Error('unknown board: ' + board);
  const [path, keys] = spec;
  const { body } = await getHtml(path);
  const flight = decodeFlight(body);
  const data = {};
  for (const key of keys) data[key] = grabArray(key, flight);
  return data;
}

async function scrapeAll() {
  const result = {
    risingTweets: [], hotTopics: [], accounts: [], topics: [],
    fetchedAt: new Date().toISOString(), source: 'live', errors: [],
  };
  const boards = ['overview', 'tweets', 'creators', 'topics'];
  const got = {};
  await Promise.all(boards.map(async (b) => {
    try { got[b] = await scrapeBoard(b); }
    catch (e) { result.errors.push(b + ': ' + e.message); }
  }));
  const tweets = got.tweets && got.tweets.risingTweets;
  const overview = got.overview || {};
  result.risingTweets = (tweets && tweets.length ? tweets : overview.risingTweets) || [];
  result.hotTopics = overview.hotTopics || [];
  result.accounts = (got.creators && got.creators.accounts) || [];
  result.topics = (got.topics && got.topics.topics) || [];
  if (result.errors.length) result.source = 'partial';
  return result;
}

module.exports = { scrapeAll, scrapeBoard, PAGES };

// CLI: node lib/scrape.js
if (require.main === module) {
  scrapeAll().then((d) => {
    console.log('errors:', d.errors);
    console.log('risingTweets:', d.risingTweets.length);
    console.log('hotTopics:', d.hotTopics.length);
    console.log('accounts:', d.accounts.length);
    console.log('topics:', d.topics.length);
    if (d.risingTweets[0]) console.log('sample tweet:', d.risingTweets[0].authorName, d.risingTweets[0].heatScore);
  }).catch((e) => { console.error('FAIL', e); process.exit(1); });
}
