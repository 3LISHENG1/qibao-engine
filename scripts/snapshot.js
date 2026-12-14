'use strict';
/**
 * snapshot.js — 生成静态榜单快照（供 GitHub Actions 定时运行）
 *
 * 输出两份完全相同的文件：
 *   docs/snapshot.json    → GitHub Pages 托管（插件远程读取这一个）
 *   public/snapshot.json  → 本地 node server.js 顺带托管（可选）
 *
 * 结构对齐 /api/rank?board=all：
 *   { ok:true, board:'all', risingTweets, hotTopics, accounts, topics,
 *     fetchedAt, source, errors, generatedAt }
 *
 * 抓取为空时不覆盖旧快照，并以退出码 1 结束，避免 CI 用空数据刷掉好数据。
 */
const fs = require('fs');
const path = require('path');
const { scrapeAll } = require('../lib/scrape');

async function main() {
  const data = await scrapeAll();
  const payload = {
    ok: true,
    board: 'all',
    risingTweets: data.risingTweets || [],
    hotTopics: data.hotTopics || [],
    accounts: data.accounts || [],
    topics: data.topics || [],
    fetchedAt: data.fetchedAt || new Date().toISOString(),
    source: data.source || 'live',
    errors: data.errors || [],
    generatedAt: new Date().toISOString(),
  };

  if (!payload.risingTweets.length) {
    console.error(
      '抓取结果为空，跳过写盘以保留上一份快照。' +
        ' source=' + payload.source + ' errors=' + JSON.stringify(payload.errors)
    );
    process.exit(1);
  }

  const targets = [
    path.join(__dirname, '..', 'docs', 'snapshot.json'),
    path.join(__dirname, '..', 'public', 'snapshot.json'),
  ];
  for (const t of targets) {
    fs.mkdirSync(path.dirname(t), { recursive: true });
    fs.writeFileSync(t, JSON.stringify(payload, null, 2));
    console.log('wrote', t);
  }

  const counts = {
    tweets: payload.risingTweets.length,
    hotTopics: payload.hotTopics.length,
    accounts: payload.accounts.length,
    topics: payload.topics.length,
  };
  console.log('snapshot:', JSON.stringify(counts), 'source=' + payload.source);
}

main().catch((e) => {
  console.error('FAIL', e);
  process.exit(1);
});
