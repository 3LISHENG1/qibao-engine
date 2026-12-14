/* home.js — landing 交互 */
document.addEventListener('click', function (e) {
  // FAQ 手风琴
  const q = e.target.closest('.faq-q');
  if (q) {
    const item = q.parentElement;
    const open = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach((it) => it.classList.remove('open'));
    if (!open) item.classList.add('open');
    return;
  }
  // hero tabs
  const ht = e.target.closest('#heroTabs span');
  if (ht) { document.querySelectorAll('#heroTabs span').forEach((s) => s.classList.remove('on')); ht.classList.add('on'); return; }
  // data-soon（安装插件等）
  const soon = e.target.closest('[data-soon]');
  if (soon) {
    e.preventDefault();
    if (/安装/.test(soon.textContent || '')) { location.href = '/install'; return; }
    if (window.toast) window.toast('演示：正文为占位内容');
    return;
  }
});
