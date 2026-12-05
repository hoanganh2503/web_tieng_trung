// Tra từ nhanh: rê chuột lên chữ Hán ở bất kỳ đâu trong bài thì từ đó sáng lên; bấm (hoặc chạm trên điện thoại) thì hiện hộp nhỏ ngay trên từ:
// chữ Hán, nút nghe, pinyin, loại từ, nghĩa chia theo loại từ, câu ví dụ, nút lưu vào bộ "Từ đã lưu", nút mở Từ điển và nút đóng.
// Không đụng tới nút, ô nhập, thẻ bấm được trong trò chơi (chỗ nào con trỏ đã là bàn tay thì bỏ qua) và khi đang bật chế độ sửa.
const TraTu = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
  const BREAK = /[^\u3400-\u9fff\uf900-\ufaff\sA-Za-zÀ-ỹāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙ'·\-]/;
  const SKIP = "button,a,input,textarea,select,label,option,[contenteditable],[data-act],[role=button],[draggable=true],.tabbar,header,#tour,#tt-pop,.sheet-bg,.ag-wrap,#authgate,.yqe-bar,.yqe-pop";
  const SET_ID = "saved", SET_TITLE = "Từ đã lưu";
  let W = null, ZM = null, RUNS = new Set(), EXT = new Map(), extBusy = new Set(), loading = null, hl = null, pop = null, cur = null, raf = 0, lastXY = null;
  const canHover = () => window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------- Kho từ: từ điển HSK 1–7 + từ của giáo trình ----------
  function load() {
    if (W || loading) return loading;
    loading = (window.Dict && Dict.entries ? Dict.entries() : Promise.resolve(new Map())).then((m) => {
      ZM = m; const map = new Map(); m.forEach((x, z) => map.set(z, x.w || x));
      try { ["std", "new", "msu"].forEach((t) => { const ws = window.CURR && CURR[t] && CURR[t].words; if (ws) Object.keys(ws).forEach((z) => { if (!map.has(z)) map.set(z, ws[z]); }); }); } catch (e) {}
      W = map; return map;
    }).catch(() => (W = new Map()));
    return loading;
  }
  // Từ có trong kho: HSK + giáo trình, hoặc từ điển mở rộng đã nạp (ZM là kho sống của Từ điển, có thêm từ khi nạp phần CVDICT)
  const has = (z) => W.has(z) || !!(ZM && ZM.has(z));
  const getW = (z) => (W && W.get(z)) || EXT.get(z) || (ZM && ZM.get(z) && ZM.get(z).w) || null;
  // Nạp phần CVDICT cho các chữ trong đoạn đang rê/bấm, xong thì tách từ lại (ví dụ 动词 thành một từ thay vì từng chữ)
  function needRun(run) {
    if (!W || !window.Dict || !Dict.need || RUNS.has(run) || RUNS.size > 400) return;
    RUNS.add(run);
    Dict.need(run).then((more) => {
      if (!more) return;
      if (pop && cur && cur.x != null) { const h2 = hit(cur.x, cur.y); if (h2 && h2.z !== cur.z) { h2.x = cur.x; h2.y = cur.y; cur = h2; pop.innerHTML = html(cur.z); place(); ext(cur); } }
      else if (lastXY && !pop) { const h = hit(lastXY[0], lastXY[1]); if (h) showHl(h.range); }
    }).catch(() => {});
  }
  // Tách một dãy chữ Hán thành từ (khớp từ dài nhất, tối đa 6 chữ), trả về [vị trí bắt đầu, độ dài] của từ chứa chữ thứ i.
  function wordAt(run, i) {
    let p = 0;
    while (p < run.length) {
      let n = Math.min(6, run.length - p);
      if (!W) n = 1; else while (n > 1 && !has(run.substr(p, n))) n--;
      if (i < p + n) return [p, n];
      p += n;
    }
    return [i, 1];
  }

  // ---------- Tìm chữ dưới con trỏ ----------
  function caretAt(x, y) {
    if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); return p && { node: p.offsetNode, off: p.offset }; }
    if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); return r && { node: r.startContainer, off: r.startOffset }; }
    return null;
  }
  const inRect = (r, x, y) => x >= r.left - 1 && x <= r.right + 1 && y >= r.top - 2 && y <= r.bottom + 2;
  function charRect(node, i) { const r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + 1); return r.getBoundingClientRect(); }
  const blockOf = (el) => { let e = el; for (let k = 0; k < 4 && e && e.parentElement; k++) { const d = getComputedStyle(e).display; if (d !== "inline" && d !== "contents" && d !== "ruby" && d !== "ruby-base") return e; e = e.parentElement; } return e || el; };
  function clickableUp(el) {
    for (let e = el, k = 0; e && k < 5; e = e.parentElement, k++) { if (e.id === "app") return false; if (getComputedStyle(e).cursor === "pointer") return true; }
    return false;
  }
  function hit(x, y) {
    if (document.body.classList.contains("yqe-on")) return null;
    document.documentElement.classList.remove("tt-ptr");
    const c = caretAt(x, y); if (!c || !c.node || c.node.nodeType !== 3) return null;
    const node = c.node, el = node.parentElement; if (!el || !el.closest("#app") || el.closest(SKIP) || el.closest("rt")) return null;
    const s = node.data; let i = -1;
    for (const k of [c.off, c.off - 1]) if (k >= 0 && k < s.length && HAN.test(s[k]) && inRect(charRect(node, k), x, y)) { i = k; break; }
    if (i < 0 || clickableUp(el)) return null;
    // Gom các nút chữ trong cùng khối (chữ có thể bị tách mỗi chữ một thẻ), bỏ qua phần pinyin xen giữa.
    const box = blockOf(el), tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && n.parentElement.closest("rt,script,style") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    const segs = []; let run = "", at = -1, cur_parts = [];
    const flush = () => { segs.push({ run, at, parts: cur_parts }); at = -1; };
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const d = n.data;
      if (!HAN.test(d)) { if (BREAK.test(d) && run) { flush(); run = ""; cur_parts = []; } continue; }
      for (let k = 0; k < d.length; k++) {
        if (HAN.test(d[k])) { if (n === node && k === i) at = run.length; cur_parts.push([n, k]); run += d[k]; }
        else if (!/\s/.test(d[k]) && run) { flush(); run = ""; cur_parts = []; }
      }
    }
    if (run) flush();
    const seg = segs.find((g) => g.at >= 0); if (!seg) return null;
    needRun(seg.run);
    const [p, n] = wordAt(seg.run, seg.at), a = seg.parts[p], b = seg.parts[p + n - 1];
    const r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1] + 1);
    return { z: seg.run.substr(p, n), range: r, sent: seg.run };
  }

  // ---------- Vệt sáng khi rê chuột ----------
  function showHl(range) {
    if (!hl) { hl = document.createElement("div"); hl.id = "tt-hl"; document.body.appendChild(hl); }
    const rs = [...range.getClientRects()]; if (!rs.length) return hideHl();
    const L = Math.min(...rs.map((r) => r.left)), T = Math.min(...rs.map((r) => r.top)), R = Math.max(...rs.map((r) => r.right)), B = Math.max(...rs.map((r) => r.bottom));
    Object.assign(hl.style, { left: L - 3 + "px", top: T - 2 + "px", width: R - L + 6 + "px", height: B - T + 4 + "px", display: "block" });
  }
  function hideHl() { if (hl) hl.style.display = "none"; document.documentElement.classList.remove("tt-ptr"); }
  function onMove(e) {
    lastXY = [e.clientX, e.clientY];
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0; if (!lastXY) return;
      const h = hit(lastXY[0], lastXY[1]);
      if (h) { if (!W) load(); showHl(h.range); document.documentElement.classList.add("tt-ptr"); }
      else if (!pop) hideHl(); else { document.documentElement.classList.remove("tt-ptr"); if (cur) showHl(cur.range); }
    });
  }

  // ---------- Hộp nghĩa ----------
  const set = () => { const u = Core.S.ui, v = u.vocab || (u.vocab = {}); v.sets = v.sets || []; let s = v.sets.find((x) => x.id === SET_ID); if (!s) { s = { id: SET_ID, title: SET_TITLE, zs: [], t: Date.now() }; v.sets.unshift(s); } return s; };
  const saved = (z) => { try { const v = Core.S.ui.vocab; const s = v && v.sets && v.sets.find((x) => x.id === SET_ID); return !!(s && s.zs.includes(z)); } catch (e) { return false; } };
  const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const STAR = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" stroke-linejoin="round"/></svg>`;
  function senses(w) {
    const tags = String(w.t || "").split(/\s*\/\s*/).filter(Boolean), parts = String(w.v || "").split(/\s*;\s*/).filter(Boolean);
    if (tags.length > 1 && tags.length === parts.length) return tags.map((t, k) => [t, parts[k]]);
    return [[tags.join(", ") || "Nghĩa", parts.join("; ")]];
  }
  const short = (w) => String(w.sv || w.v || "").replace(/^(\([^)]*\)\s*)+/, "").split(/[;(（]/)[0].trim();
  function html(z) {
    const w = getW(z);
    const top = `<div class="tt-h"><b class="tt-z zh">${esc(z)}</b><button type="button" class="tt-b tt-say" data-tt="say" aria-label="Nghe">${ic("volume-2")}</button><span class="tt-sp"></span>
      <button type="button" class="tt-b tt-star ${saved(z) ? "on" : ""}" data-tt="save" aria-label="Lưu từ" title="Lưu vào bộ “${SET_TITLE}”">${STAR}</button><button type="button" class="tt-b" data-tt="dict" aria-label="Mở từ điển" title="Mở trong Từ điển">${ic("book-open")}</button><button type="button" class="tt-b" data-tt="x" aria-label="Đóng">${ic("x")}</button></div>`;
    if (!w) return top + `<p class="tt-none">${!W || extBusy.has(z) ? "Đang tìm trong từ điển…" : "Không tìm thấy từ này. Bấm nút sách để tìm trong Từ điển."}</p>`;
    const tags = String(w.t || "").split(/\s*\/\s*/).filter(Boolean), lv = w.cv ? 0 : w.lvl || w.l;
    const sx = senses(w);
    return top + `<div class="tt-p"><span>/${esc(w.p)}/</span>${tags.map((t, k) => `<i class="tt-tag t${k % 3}">${esc(t)}</i>`).join("")}${lv ? `<i class="tt-lv">HSK ${esc(lv)}</i>` : w.cv ? `<i class="tt-lv">Mở rộng</i>` : ""}</div>
      <div class="tt-m">${esc(short(w))}</div>${w.h ? `<div class="tt-hv">Hán Việt: <b>${esc(w.h)}</b></div>` : ""}
      <div class="tt-s">${sx.map(([t, v]) => `<div class="tt-row"><em>${esc(t)}</em><span>${esc(v)}</span></div>`).join("")}</div>
      ${w.e ? `<button type="button" class="tt-ex" data-tt="ex"><span class="zh">${esc(w.e)}</span><small>${esc(w.ev || "")}</small></button>` : ""}`;
  }
  function place() {
    if (!pop || !cur) return;
    const rs = [...cur.range.getClientRects()]; if (!rs.length) return close();
    const L = Math.min(...rs.map((r) => r.left)), T = Math.min(...rs.map((r) => r.top)), R = Math.max(...rs.map((r) => r.right)), B = Math.max(...rs.map((r) => r.bottom));
    const vw = innerWidth, vh = innerHeight, pw = pop.offsetWidth, ph = pop.offsetHeight, cx = (L + R) / 2;
    const up = T - ph - 14 >= 8 || T - 14 > vh - B - 14;
    let x = Math.max(8, Math.min(vw - pw - 8, cx - pw / 2)), y = up ? T - ph - 14 : B + 14;
    y = Math.max(8, Math.min(vh - ph - 8, y));
    pop.style.left = x + "px"; pop.style.top = y + "px"; pop.dataset.side = up ? "up" : "down";
    pop.style.setProperty("--ax", Math.max(18, Math.min(pw - 18, cx - x)) + "px");
    showHl(cur.range);
  }
  function open(h) {
    cur = h;
    if (!pop) {
      pop = document.createElement("div"); pop.id = "tt-pop"; pop.setAttribute("role", "dialog"); document.body.appendChild(pop);
      pop.addEventListener("click", onPop);
    }
    pop.innerHTML = html(h.z); pop.classList.add("on"); place(); ext(h);
    if (!W) load().then(() => { if (cur !== h || !pop) return; const h2 = h.x != null ? hit(h.x, h.y) : null; if (h2) { h2.x = h.x; h2.y = h.y; cur = h2; } pop.innerHTML = html(cur.z); place(); ext(cur); });
  }
  // Từ ngoài HSK: tìm trong từ điển mở rộng (CVDICT, nạp theo phần) rồi vẽ lại hộp
  function ext(h) {
    const z = h.z;
    if (!W || getW(z) || extBusy.has(z) || !window.Dict || !Dict.lookup) return;
    extBusy.add(z); if (cur === h && pop) { pop.innerHTML = html(z); place(); }
    Dict.lookup(z).then((ws) => { const m = (ws || []).filter((x) => x.z === z || x.tr === z), w = m.find((x) => !/^[A-ZĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(x.p || "") && !/^họ /.test(x.sv || "")) || m[0]; if (w) EXT.set(z, w); }).catch(() => {}).then(() => { extBusy.delete(z); if (cur === h && pop) { pop.innerHTML = html(z); place(); } });
  }
  function close() { if (pop) { pop.remove(); pop = null; } cur = null; hideHl(); }
  function onPop(e) {
    const b = e.target.closest("[data-tt]"); if (!b || !cur) return;
    const z = cur.z, k = b.dataset.tt;
    if (k === "x") return close();
    if (k === "say") return Core.speak(z);
    if (k === "ex") { const w = W && W.get(z); if (w && w.e) Core.speak(w.e); return; }
    if (k === "save") {
      const s = set(), i = s.zs.indexOf(z);
      if (i >= 0) s.zs.splice(i, 1); else s.zs.push(z);
      Core.save(); b.classList.toggle("on", i < 0);
      if (window.AppKit && AppKit.toast) AppKit.toast(i < 0 ? `Đã lưu ${z} vào bộ “${SET_TITLE}” (Từ vựng > Của bạn).` : `Đã bỏ ${z} khỏi bộ “${SET_TITLE}”.`, null, 2500);
      return;
    }
    if (k === "dict") { close(); try { if (AppKit.actions.tab) AppKit.actions.tab("dict"); Dict.open(z); } catch (err) {} }
  }
  function onClick(e) {
    if (pop && pop.contains(e.target)) return;
    const sel = window.getSelection && getSelection(); if (sel && !sel.isCollapsed && String(sel).trim()) return;
    if (e.button) return;
    const h = hit(e.clientX, e.clientY);
    if (h) { h.x = e.clientX; h.y = e.clientY; if (cur && cur.z === h.z && cur.range.compareBoundaryPoints(Range.START_TO_START, h.range) === 0) return close(); open(h); return; }
    if (pop) close();
  }
  function init() {
    document.addEventListener("mousemove", (e) => { if (canHover()) onMove(e); }, { passive: true });
    document.addEventListener("mouseleave", () => { if (!pop) hideHl(); });
    document.addEventListener("click", onClick);
    document.addEventListener("touchstart", () => load(), { passive: true, once: true });
    setTimeout(() => (window.requestIdleCallback || setTimeout)(() => load()), 6000);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && pop) close(); });
    addEventListener("scroll", () => { if (pop) place(); else hideHl(); }, { passive: true, capture: true });
    addEventListener("resize", () => { if (pop) place(); });
    // Đổi trang thì đóng hộp
    const app = document.getElementById("app");
    if (app) new MutationObserver(() => { if (cur && !cur.range.startContainer.isConnected) close(); }).observe(app, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  return { open: (z) => open({ z, range: document.createRange() }), close, load };
})();
window.TraTu = TraTu;
