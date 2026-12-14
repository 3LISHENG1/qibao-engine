'use strict';
/* ai.js — 用客户自带 Key 调 AI 生成评论（零依赖 raw HTTP）
 *   provider: 'anthropic'（Claude）或 'openai'（OpenAI 兼容）
 */
const https = require('https');

function httpJson(opts, bodyStr) {
  return new Promise((resolve) => {
    const req = https.request(opts, (res) => {
      let b = '';
      res.on('data', (c) => { b += c; });
      res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch (e) {} resolve({ status: res.statusCode, body: j, raw: b }); });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (e) => resolve({ status: 0, error: String((e && e.message) || e) }));
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

const TONE_NAME = { agree: '赞同并补充', pro: '专业分析', humor: '幽默调侃', ask: '礼貌提问请教' };

function buildPrompt(text, tone) {
  const t = TONE_NAME[tone] || '赞同并补充';
  const src = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  return '你是资深中文社媒运营。请针对下面这条推文，写一条自然、不油腻、' + t +
    '风格的中文评论，1-2 句，不超过 80 字；只输出评论正文，不要加引号、不要解释。\n\n推文：' + src;
}

async function generateAnthropic(cred, prompt, maxTokens) {
  const model = cred.model || 'claude-opus-5-5';
  const payload = JSON.stringify({ model, max_tokens: maxTokens || 400, messages: [{ role: 'user', content: prompt }] });
  const r = await httpJson({
    host: 'api.anthropic.com', path: '/v1/messages', method: 'POST', timeout: 30000,
    headers: {
      'content-type': 'application/json', 'x-api-key': cred.apiKey,
      'anthropic-version': '2026-10-21', 'content-length': Buffer.byteLength(payload),
    },
  }, payload);
  if (r.status !== 200 || !r.body) {
    const msg = (r.body && r.body.error && (r.body.error.message || r.body.error.type)) || r.error || ('HTTP ' + r.status);
    return { ok: false, error: String(msg) };
  }
  const blocks = Array.isArray(r.body.content) ? r.body.content : [];
  const txt = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  return txt ? { ok: true, text: txt } : { ok: false, error: 'empty response' };
}

async function generateOpenAI(cred, prompt, maxTokens) {
  const base = String(cred.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  let u;
  try { u = new URL(base + '/chat/completions'); } catch (e) { return { ok: false, error: 'baseUrl 不合法' }; }
  const model = cred.model || 'gpt-4o-mini';
  const payload = JSON.stringify({
    model, max_tokens: maxTokens || 400,
    messages: [{ role: 'system', content: '你是资深中文社媒运营。' }, { role: 'user', content: prompt }],
  });
  const r = await httpJson({
    host: u.hostname, path: u.pathname + u.search, method: 'POST', timeout: 30000,
    headers: { 'content-type': 'application/json', 'authorization': 'Bearer ' + cred.apiKey, 'content-length': Buffer.byteLength(payload) },
  }, payload);
  if (r.status !== 200 || !r.body) {
    const e = r.body && r.body.error;
    const msg = (e && (e.message || e)) || r.error || ('HTTP ' + r.status);
    return { ok: false, error: String(msg) };
  }
  const txt = r.body.choices && r.body.choices[0] && r.body.choices[0].message && r.body.choices[0].message.content;
  return txt ? { ok: true, text: String(txt).trim() } : { ok: false, error: 'empty response' };
}

async function generate(cred, text, tone) {
  if (!cred || !cred.apiKey) return { ok: false, error: '未配置 AI Key' };
  const prompt = buildPrompt(text, tone);
  if (cred.provider === 'openai') return generateOpenAI(cred, prompt);
  return generateAnthropic(cred, prompt);
}

async function test(cred) {
  if (!cred || !cred.apiKey) return { ok: false, error: '未配置 AI Key' };
  const r = await generate(cred, 'AI 正在改变内容创作', 'agree');
  return r.ok ? { ok: true, sample: r.text } : { ok: false, error: r.error };
}

module.exports = { generate, test, buildPrompt };
