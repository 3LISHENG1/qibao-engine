'use strict';
/* plans.js — 会员计划与额度定义 */
const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    cycle: 'month',
    currency: '¥',
    tagline: '免费体验起爆榜与基础 AI 评论',
    limits: { aiCommentsPerDay: 10, monitoredAccounts: 1, exportCsv: false },
    features: [
      '每日 AI 评论生成 10 条',
      '监控账号 1 个',
      '查看实时起爆榜',
      '导出 CSV ✗',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: 29,
    cycle: 'month',
    currency: '¥',
    tagline: '无限 AI 评论 + 更多监控额度',
    limits: { aiCommentsPerDay: -1, monitoredAccounts: 20, exportCsv: true },
    features: [
      '每日 AI 评论生成 不限',
      '监控账号 20 个',
      '查看实时起爆榜',
      '导出 CSV ✓',
      '优先更新',
    ],
  },
};

function getPlan(id) { return PLANS[id] || PLANS.free; }

function effectivePlan(user) {
  if (!user) return 'free';
  if (user.plan === 'pro') {
    if (user.planExpiresAt && new Date(user.planExpiresAt).getTime() < Date.now()) return 'free';
    return 'pro';
  }
  return 'free';
}

function limitsFor(user) {
  return PLANS[effectivePlan(user)].limits;
}

module.exports = { PLANS, getPlan, effectivePlan, limitsFor };
