'use strict';
/* auth.js — 注册/登录/登出 + scrypt 密码哈希 + HMAC 签名 Cookie（零依赖） */
const crypto = require('crypto');
const { readDb, writeDb } = require('./db');

const SECRET = process.env.QIBAO_SECRET || 'qibao-dev-secret-change-me';
const COOKIE = 'qibao_session';
const SESSION_TTL = 7 * 24 * 3600 * 1000; // 7 天

function hashPassword(pw, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const h = crypto.scryptSync(String(pw), s, 64).toString('hex');
  return { salt: s, hash: h };
}
function verifyPassword(pw, salt, hash) {
  try {
    const h = crypto.scryptSync(String(pw), salt, 64).toString('hex');
    const a = Buffer.from(h, 'hex');
    const b = Buffer.from(hash, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch (e) { return false; }
}

function sign(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return data + '.' + mac;
}
function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const idx = token.lastIndexOf('.');
  if (idx < 0) return null;
  const data = token.slice(0, idx);
  const mac = token.slice(idx + 1);
  const expect = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  try {
    if (mac.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expect))) return null;
  } catch (e) { return null; }
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch (e) { return null; }
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  raw.split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > -1) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function sessionCookie(uid) {
  const token = sign({ uid, exp: Date.now() + SESSION_TTL });
  return COOKIE + '=' + encodeURIComponent(token) + '; HttpOnly; Path=/; SameSite=Lax; Max-Age=' + Math.floor(SESSION_TTL / 1000);
}
function clearCookie() {
  return COOKIE + '=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0';
}

function normalizeEmail(e) { return String(e || '').trim().toLowerCase(); }

function register(email, password) {
  email = normalizeEmail(email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'INVALID_EMAIL' };
  if (!password || String(password).length < 6) return { error: 'WEAK_PASSWORD' };
  const db = readDb();
  if (db.users.some((u) => u.email === email)) return { error: 'EMAIL_EXISTS' };
  const { salt, hash } = hashPassword(password);
  const user = {
    id: crypto.randomUUID(),
    email,
    passwordHash: hash,
    salt,
    createdAt: new Date().toISOString(),
    plan: 'free',
    planExpiresAt: null,
    usage: {},
  };
  db.users.push(user);
  writeDb(db);
  return { user };
}

function login(email, password) {
  email = normalizeEmail(email);
  const db = readDb();
  const u = db.users.find((x) => x.email === email);
  if (!u || !verifyPassword(password, u.salt, u.passwordHash)) return { error: 'BAD_CREDENTIALS' };
  return { user: u };
}

function getSessionUser(req) {
  const c = parseCookies(req);
  const payload = verifyToken(c[COOKIE]);
  if (!payload) return null;
  const db = readDb();
  return db.users.find((u) => u.id === payload.uid) || null;
}

module.exports = {
  register, login, getSessionUser,
  sessionCookie, clearCookie, parseCookies,
  hashPassword, verifyPassword, normalizeEmail,
};
