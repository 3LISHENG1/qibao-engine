'use strict';
/* entitle.js — 额度/权益计算与扣减（按自然日计数） */
const { readDb, writeDb } = require('./db');
const { limitsFor } = require('./plans');

function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function getTodayUsage(user) {
  if (!user) return { aiComments: 0 };
  return (user.usage && user.usage[today()]) || { aiComments: 0 };
}

function canUse(user, feature) {
  const lim = limitsFor(user);
  if (feature === 'aiComment') {
    const used = getTodayUsage(user).aiComments;
    const max = lim.aiCommentsPerDay;
    if (max === -1) return { ok: true, used, max: -1 };
    return { ok: used < max, used, max };
  }
  return { ok: true };
}

/* 扣减一次额度并落盘，返回扣减后的结果 */
function consume(user, feature) {
  const check = canUse(user, feature);
  if (!check.ok) return check;
  if (feature === 'aiComment') {
    const db = readDb();
    const u = db.users.find((x) => x.id === user.id);
    if (!u) return check;
    const t = today();
    u.usage = u.usage || {};
    u.usage[t] = u.usage[t] || { aiComments: 0 };
    u.usage[t].aiComments += 1;
    writeDb(db);
    return { ok: true, used: u.usage[t].aiComments, max: check.max };
  }
  return { ok: true, used: check.used, max: check.max };
}

module.exports = { today, getTodayUsage, canUse, consume };
