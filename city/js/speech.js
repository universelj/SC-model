// 语音朗读：浏览器自带中文语音，不连外部服务
import { getPlus } from './content/index.js';
import { isSrc } from './detail.js';

export const TTS = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
let speaking = false, token = 0, zhVoice = null, onState = () => {};
function pickVoice() {
  if (!TTS) return;
  const vs = speechSynthesis.getVoices();
  zhVoice = vs.find((v) => /zh[-_]CN/i.test(v.lang)) || vs.find((v) => /^zh/i.test(v.lang)) || null;
}
if (TTS) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
// 整站朗读稿（资料册用）
export function stationText(did, s) {
  const plus = getPlus(did, s.id) || {};
  const rows = [...(s.rows || []), ...(plus.tech || []), ...(plus.invest || [])];
  const parts = [s.name, s.lead, ...rows.filter((r) => r && r[1] && !isSrc(r[0])).map(([k, v]) => `${k}：${v}`)];
  return clean(parts.filter(Boolean).join('。'));
}
export const clean = (t) => String(t).replace(/（[^）]*?(?:\d{4}|转引|证券|研究|统计|报告|年报|公告|官网|估算)[^）]*）/g, '')
    .replace(/\([^)]*?(?:\d{4}|source)[^)]*\)/gi, '')
    .replace(/(\d)\s?[–~～-]\s?(\d)/g, '$1到$2')
    .replace(/nm\b/g, '纳米').replace(/→/g, '，然后').replace(/[“”「」《》]/g, '');
function chunks(t) {
  const out = []; let cur = '';
  for (const piece of t.split(/(?<=[。；！？])/)) {
    if ((cur + piece).length > 140 && cur) { out.push(cur); cur = ''; }
    cur += piece;
  }
  if (cur.trim()) out.push(cur);
  return out;
}
export const isSpeaking = () => speaking;
export const onSpeakState = (fn) => { onState = fn; };
function set(v) { speaking = v; onState(v); }
export function stopSpeak() { token++; if (TTS) speechSynthesis.cancel(); set(false); }
// 念完整段后调用 done()；中途停止或出错不调用
export function speak(text, done) {
  if (!TTS) return false;
  stopSpeak();
  const my = ++token, list = chunks(clean(text)); let i = 0; set(true);
  const next = () => {
    if (my !== token) return;
    if (i >= list.length) { set(false); done?.(); return; }
    const u = new SpeechSynthesisUtterance(list[i++]);
    u.lang = 'zh-CN'; if (zhVoice) u.voice = zhVoice; u.rate = 1.02;
    u.onend = next; u.onerror = () => { if (my === token) set(false); };
    speechSynthesis.speak(u);
  };
  next();
  return true;
}
export const hasVoice = () => TTS && !!zhVoice;
