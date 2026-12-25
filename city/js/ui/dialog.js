// 弹层：打开时别处点不到也按不到，关掉后焦点回到原处；浏览器后退、手机侧滑也能关
// 浏览历史里每条记着：n = 下面垫着几层本站的页面，m = 弹层里翻了几页，dlg = 开着几个弹层
const stack = [], now = () => history.state || {};
const rest = () => { const top = stack.at(-1)?.box; for (const e of document.body.children) if (e.tagName !== 'SCRIPT') e.toggleAttribute('inert', !!top && e !== top); document.body.classList.toggle('modal', !!top); };
const push = (hash, dlg) => history.pushState({ ...now(), dlg, m: (now().m || 0) + 1 }, '', hash === undefined ? location.href : '#' + hash);
export const depth = () => stack.length;
export function openDialog(box, { hash, onClose, onHash, first } = {}) {
  if (stack.some((d) => d.box === box)) { if (hash) turnTo(hash); return; }
  stack.push({ box, onClose, onHash, from: document.activeElement, m: now().m || 0 }); box.hidden = false; rest(); push(hash, stack.length);
  (first || box.querySelector('input, button'))?.focus({ preventScroll: true });
}
// 弹层里翻到另一页：也记一条，后退就回到上一页
export function turnTo(hash) { if (location.hash !== '#' + hash) push(hash, stack.length); }
export function closeDialog() { const d = stack.at(-1); if (d) history.go(d.m - (now().m || 0)); }
let then = null;
// 从弹层里点了一个站点：先把弹层都关掉，再过去
export function leave(fn) { if (!stack.length) return fn(); then = fn; history.go(-(now().m || 0)); }
function pop(focus) { const d = stack.pop(); d.box.hidden = true; d.box.removeAttribute('inert'); rest(); d.onClose?.(); if (focus && d.from?.isConnected) d.from.focus({ preventScroll: true }); }
// 浏览器后退时由 main.js 先问这里。返回 true 表示弹层已经处理完，不用再换页面
export function onPop() {
  const n = now().dlg || 0; if (!stack.length) return false; let done = stack.length > n; while (stack.length > n) pop(!then);
  if (stack.length) { stack.at(-1).onHash?.(location.hash.slice(1)); return true; }
  if (then) { const f = then; then = null; f(); return true; } return done;
}
addEventListener('keydown', (e) => { if (e.key === 'Escape' && stack.length) { e.stopImmediatePropagation(); e.preventDefault(); closeDialog(); } }, true);
