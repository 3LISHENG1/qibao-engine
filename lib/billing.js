'use strict';
/* billing.js — 模拟支付（下单 / 确认 / 取消），为将来替换真支付预留 */
const crypto = require('crypto');
const { readDb, writeDb } = require('./db');
const { getPlan } = require('./plans');

function createOrder(user, planId, cycle) {
  const plan = getPlan(planId);
  const db = readDb();
  const order = {
    id: crypto.randomUUID(),
    uid: user.id,
    plan: plan.id,
    cycle: cycle === 'year' ? 'year' : 'month',
    amount: plan.price,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  db.orders.push(order);
  writeDb(db);
  return order;
}

function confirmOrder(orderId) {
  const db = readDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return { error: 'NOT_FOUND' };
  const u = db.users.find((x) => x.id === order.uid);
  if (!u) return { error: 'NO_USER' };
  if (order.status === 'paid') return { already: true, order, user: u };
  order.status = 'paid';
  order.paidAt = new Date().toISOString();
  u.plan = order.plan;
  const base = (u.planExpiresAt && new Date(u.planExpiresAt).getTime() > Date.now()) ? new Date(u.planExpiresAt) : new Date();
  base.setDate(base.getDate() + (order.cycle === 'year' ? 365 : 30));
  u.planExpiresAt = base.toISOString();
  writeDb(db);
  return { order, user: u };
}

function cancel(userId) {
  const db = readDb();
  const u = db.users.find((x) => x.id === userId);
  if (!u) return { error: 'NO_USER' };
  u.plan = 'free';
  u.planExpiresAt = null;
  writeDb(db);
  return { user: u };
}

module.exports = { createOrder, confirmOrder, cancel };
