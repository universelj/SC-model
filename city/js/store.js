// 记在浏览器里的东西：参观到第几步、看过哪些站、小测验答了什么、动画开关。存不进去（无痕模式等）也不影响用
const read = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const write = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* 存不进去就算了 */ } };
const seen = new Set(read('sc-seen', [])), quiz = read('sc-quiz', {});
export const store = {
  get: read, set: write,
  seen: (key) => seen.has(key), seenCount: () => seen.size,
  see(key) { if (seen.has(key)) return; seen.add(key); write('sc-seen', [...seen]); write('sc-last', key); },
  // 小测验：每站记一串选项序号，没答的是 null
  answers: (key) => quiz[key] || [],
  answer(key, n, choice) { (quiz[key] ||= [])[n] = choice; write('sc-quiz', quiz); },
  retry(key) { delete quiz[key]; write('sc-quiz', quiz); },
  reset() { seen.clear(); for (const k of Object.keys(quiz)) delete quiz[k]; for (const k of ['sc-seen', 'sc-quiz', 'sc-tour', 'sc-last']) write(k, null); },
};
