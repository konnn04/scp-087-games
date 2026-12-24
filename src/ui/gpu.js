// Tells the player when the browser is not using the graphics card, and how to turn it on.
import { T } from '../story/i18n.js';

// none: no WebGL2 at all · soft: drawn by the CPU · igpu: integrated chip, a faster card may be idle
export function gpuKind(name) {
  const g = name.toLowerCase();
  if (/swiftshader|llvmpipe|softpipe|software|basic render/.test(g)) return 'soft';
  if (/windows/i.test(navigator.userAgent) && !/arc\(tm\) [ab]|geforce|nvidia|radeon rx/.test(g) && /intel|radeon(\(tm\))? (vega|graphics|\d{3}m)/.test(g)) return 'igpu';
  return null;
}
export const shortName = n => (n.match(/\(([^,]+, )?([^,(]+(\([^)]*\)[^,(]*)?)/)?.[2] || n).slice(0, 46);

export function gpuNotice(kind, { name = '', go = null, back = false } = {}) {
  const ua = navigator.userAgent, fx = /firefox/i.test(ua), edge = /edg\//i.test(ua), safari = /safari/i.test(ua) && !/chrom/i.test(ua), win = /windows/i.test(ua);
  const steps = [], add = (k, v) => steps.push([T(k), v]);
  if (kind !== 'igpu') { if (fx) { add('gFx1', 'about:preferences#general'); add('gFx2'); } else if (safari) add('gSf'); else { add('gCr1', edge ? 'edge://settings/system' : 'chrome://settings/system'); add('gCr2'); } add('gRe'); }
  if (win) { add('gWin1'); add('gWin2'); if (kind === 'igpu') add('gRe'); }
  const w = document.createElement('div'); w.className = 'gpu'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
  w.innerHTML = '<div><h2 id="gpu-t"></h2><p class="why"></p><ol></ol><p class="chip"></p><footer></footer></div>'; w.setAttribute('aria-labelledby', 'gpu-t');
  const q = s => w.querySelector(s); q('h2').textContent = T(`g_${kind}`); q('.why').textContent = T(`g_${kind}2`); q('.chip').textContent = name ? `${T('gNow')}: ${shortName(name)}` : '';
  for (const [t, url] of steps) {
    const li = document.createElement('li'); li.textContent = t; q('ol').append(li);
    if (url) { // browsers refuse links to their own settings pages, so offer a copy instead
      const r = document.createElement('span'), c = document.createElement('code'), b = document.createElement('button'); r.className = 'addr'; c.textContent = url; b.textContent = T('gCopy');
      b.onclick = async () => { try { await navigator.clipboard.writeText(url); b.textContent = T('gCopied'); } catch { getSelection().selectAllChildren(c); } }; r.append(c, b); li.append(r);
    }
  }
  const btn = (k, fn, main) => { const b = document.createElement('button'); b.textContent = T(k); if (main) b.className = 'main'; b.onclick = fn; q('footer').append(b); return b; };
  const close = () => { w.remove(); go?.(); };
  let first; if (back) first = btn('back', close, true); else { if (kind !== 'igpu') first = btn('gReload', () => location.reload(), true); if (kind !== 'none') { const c = btn('gPlay', close, kind === 'igpu'); first ||= c; } }
  w.addEventListener('keydown', e => e.stopPropagation()); document.body.append(w); first.focus();
}
