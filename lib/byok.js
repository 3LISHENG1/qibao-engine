'use strict';
/* byok.js — 客户自带 Key 的安全存储（AES-256-GCM 加密，只存密文） */
const crypto = require('crypto');
const { readDb, writeDb } = require('./db');

const SECRET = process.env.QIBAO_SECRET || 'qibao-dev-secret-change-me';
const KEY = crypto.createHash('sha256').update('byok:' + SECRET).digest(); // 32 bytes

function encrypt(plain) {
  if (!plain) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const ct = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString('base64'), tag.toString('base64'), ct.toString('base64')].join('.');
}

function decrypt(enc) {
  if (!enc) return null;
  try {
    const parts = String(enc).split('.');
    if (parts.length !== 3) return null;
    const d = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(parts[0], 'base64'));
    d.setAuthTag(Buffer.from(parts[1], 'base64'));
    return Buffer.concat([d.update(Buffer.from(parts[2], 'base64')), d.final()]).toString('utf8');
  } catch (e) { return null; }
}

function mask(enc) {
  const p = decrypt(enc);
  if (!p) return '';
  if (p.length <= 8) return '****';
  return p.slice(0, 3) + '…' + p.slice(-4);
}

function setKeys(userId, patch) {
  const db = readDb();
  const u = db.users.find((x) => x.id === userId);
  if (!u) return { error: 'NO_USER' };
  u.keys = u.keys || {};
  patch = patch || {};

  if (patch.ai && typeof patch.ai === 'object') {
    const cur = u.keys.ai || {};
    const keyEnc = patch.ai.apiKey ? encrypt(patch.ai.apiKey) : cur.keyEnc || null;
    if (keyEnc) {
      u.keys.ai = {
        provider: patch.ai.provider === 'openai' ? 'openai' : 'anthropic',
        keyEnc,
        baseUrl: String(patch.ai.baseUrl || ''),
        model: String(patch.ai.model || ''),
      };
    }
  }
  if (patch.xdata && typeof patch.xdata === 'object') {
    const cur = u.keys.xdata || {};
    const keyEnc = patch.xdata.apiKey ? encrypt(patch.xdata.apiKey) : cur.keyEnc || null;
    if (keyEnc) u.keys.xdata = { keyEnc };
  }
  writeDb(db);
  return { ok: true };
}

function clear(userId, type) {
  const db = readDb();
  const u = db.users.find((x) => x.id === userId);
  if (!u) return { error: 'NO_USER' };
  if (u.keys && (type === 'ai' || type === 'xdata')) delete u.keys[type];
  writeDb(db);
  return { ok: true };
}

function status(userId) {
  const db = readDb();
  const u = db.users.find((x) => x.id === userId);
  const k = (u && u.keys) || {};
  return {
    ai: k.ai && k.ai.keyEnc
      ? { configured: true, provider: k.ai.provider || 'anthropic', baseUrl: k.ai.baseUrl || '', model: k.ai.model || '', mask: mask(k.ai.keyEnc) }
      : { configured: false, provider: 'anthropic' },
    xdata: k.xdata && k.xdata.keyEnc ? { configured: true, mask: mask(k.xdata.keyEnc) } : { configured: false },
  };
}

function aiCreds(userId) {
  const db = readDb();
  const u = db.users.find((x) => x.id === userId);
  const a = u && u.keys && u.keys.ai;
  if (!a || !a.keyEnc) return null;
  const apiKey = decrypt(a.keyEnc);
  if (!apiKey) return null;
  return { provider: a.provider || 'anthropic', apiKey, baseUrl: a.baseUrl || '', model: a.model || '' };
}

function xdataCreds(userId) {
  const db = readDb();
  const u = db.users.find((x) => x.id === userId);
  const x = u && u.keys && u.keys.xdata;
  if (!x || !x.keyEnc) return null;
  const apiKey = decrypt(x.keyEnc);
  if (!apiKey) return null;
  return { apiKey };
}

module.exports = { encrypt, decrypt, mask, setKeys, clear, status, aiCreds, xdataCreds };
