'use strict';
/* gen.js — 服务端评论生成（v1 模板；将来替换为 Claude API 调用点） */
const TEMPLATES = {
  agree: [
    '这条说到点子上了，“{k}”确实值得更多关注 👏',
    '赞同！关于“{k}”我也有同感，先收藏了。',
    '说得太好了，“{k}”正是最近最该聊的话题。',
  ],
  pro: [
    '补充一点：从数据看“{k}”的增长曲线很陡，值得深挖。',
    '专业角度讲，“{k}”背后的逻辑其实是供需 + 时机。',
    '“{k}”这事可以拆成 3 步看，第一步就是抓住窗口期。',
  ],
  humor: [
    '“{k}”这波我必须冒个泡，笑不活了 😂',
    '别人还在吃瓜，“{k}”已经把瓜吃完了 🍉',
    '“{k}”卷成这样，我先躺平了 😮‍💨',
  ],
  ask: [
    '请教下，“{k}”这个结论有数据支撑吗？想听听来源。',
    '“{k}”具体是怎么落地的？能否分享下你踩过的坑？',
    '好奇“{k}”后面还会怎么走，你怎么看？',
  ],
};

function genComment(text, tone) {
  const t = TEMPLATES[tone] ? tone : 'agree';
  const arr = TEMPLATES[t];
  let k = String(text || '').replace(/\s+/g, ' ').trim();
  if (k.length > 18) k = k.slice(0, 18) + '…';
  if (!k) k = '这个话题';
  const tpl = arr[Math.floor(Math.random() * arr.length)];
  return tpl.replace(/\{k\}/g, k);
}

module.exports = { genComment, TONES: Object.keys(TEMPLATES) };
