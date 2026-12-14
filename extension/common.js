/* 起爆引擎 副驾 · 公共工具（popup 与 content 共用） */
(function () {
  const SP = (window.SP = window.SP || {});
  SP.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const short = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  SP.fmt = (n) => { n = Number(n) || 0; if (n >= 1e8) return (n / 1e8).toFixed(2) + '亿'; if (n >= 1e4) return (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + '万'; return n.toLocaleString('en-US'); };
  SP.timeAgo = (iso) => { if (!iso) return ''; const d = new Date(iso).getTime(); if (isNaN(d)) return ''; const s = (Date.now() - d) / 1000; if (s < 3600) return Math.max(1, Math.floor(s / 60)) + '分钟前'; if (s < 86400) return Math.floor(s / 3600) + '小时前'; return Math.floor(s / 86400) + '天前'; };

  SP.TONES = [['agree', '赞同'], ['pro', '专业'], ['humor', '幽默'], ['ask', '追问']];
  SP.genComment = (text, tone) => {
    const s = short(text, 22);
    const T = {
      agree: [
        `说得太对了，尤其是「${s}」这块，我先收藏了 👍`,
        `完全同意！「${s}」这点确实关键。`,
        `同感！「${s}」真正难的不是知道，而是坚持。`,
      ],
      pro: [
        `补充一个角度：「${s}」背后其实是流程与节奏的问题，先把最小闭环跑通再放大更稳。`,
        `从数据看，${s} 这类内容的关键在留存与二次传播，值得系统拆解。`,
        `很认同。把「${s}」拆成可复用的 SOP，比追热点更可持续。`,
      ],
      humor: [
        `这条把我看笑了又看懂了 😂「${s}」我先码住。`,
        `「${s}」——懂了，这就去实践（先立个 flag）🚩`,
        `总结：${s}。卷不动了，但我先收藏 😮‍💨`,
      ],
      ask: [
        `「${s}」这个点很有意思，想请教下：具体怎么落地到日常运营里？`,
        `好奇「${s}」你们一般多久复盘一次？想取取经～`,
        `「${s}」展开讲讲？感觉背后有套方法论。`,
      ],
    };
    return pick(T[tone] || T.agree);
  };

  SP.copy = async (t) => {
    try { await navigator.clipboard.writeText(t); return true; }
    catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); return true;
      } catch (e2) { return false; }
    }
  };
})();
