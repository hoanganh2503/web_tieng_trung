// Bài đọc lý thuyết từ vựng: bấm "Học" ở mục từ vựng thì đi từng từ (loại từ, Hán Việt, nghĩa, 2 đến 3 câu ví dụ), xong rồi mới sang luyện tập.
// Cùng khung với bài hướng dẫn ngữ pháp (.gl, .glside, .glcard). Gọi: VLesson.open({ it, crumbs, back, go, btLine }).
const VLesson = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let S = null, tok = 0;
  const cap = (s) => String(s || "").replace(/^./, (c) => c.toUpperCase());
  const mark = (zh, z) => (z && zh.includes(z) ? esc(zh).split(esc(z)).join(`<mark>${esc(z)}</mark>`) : esc(zh));
  const exCard = (e, z) => `<div class="dex"><button type="button" class="dsay" data-act="vls-say" data-z="${esc(e.zh)}" aria-label="Nghe">${ic("volume-2")}</button><div><div class="zh">${mark(e.zh, z)}</div><small class="dep">${esc(cap(e.py))}</small><div class="dev">${esc(e.vi)}</div></div></div>`;

  const side = (at) => {
    const ws = S.o.it.words, n = ws.length + 1, pct = Math.round((at / n) * 100);
    return `<div class="glpct"><small>Đọc từ mới</small><b>${pct}%</b></div><div class="stbar"><i style="width:${pct}%"></i></div>
      <ol class="glsteps vlsteps">${ws.map((w, k) => `<li class="${k < at ? "done" : k === at ? "on" : ""}"><button type="button" data-act="vl-step" data-v="${k}"><i>${k < at ? ic("check") : k + 1}</i><span><b class="zh">${esc(w.z)}</b><small>${esc(w.sv || "")}</small></span></button></li>`).join("")}
        <li class="${at === ws.length ? "on" : ""}"><button type="button" data-act="vl-step" data-v="${ws.length}"><i>${ws.length + 1}</i><span>Luyện tập<small>Gõ từ, điền chỗ trống, gõ câu</small></span></button></li></ol>`;
  };

  async function show(at) {
    const o = S.o, ws = o.it.words, my = ++tok;
    at = Math.max(0, Math.min(ws.length, +at || 0)); S.at = at;
    let body, foot;
    if (at === ws.length) {
      body = `<span class="glt">Xong phần đọc</span><h2 class="glh">Đã đọc ${ws.length} từ</h2><p class="glp">Giờ luyện để nhớ lâu hơn: gõ từ, điền chỗ trống và gõ câu ví dụ. Câu sai sẽ được hỏi lại.</p>
        <div class="glforms">${ws.map((w) => `<span class="zh">${esc(w.z)}</span>`).join("")}</div>`;
      foot = `<button type="button" class="ghost" data-act="vl-back">Về từ vựng</button><span><button type="button" class="ghost" data-act="vl-step" data-v="${at - 1}">Bài trước</button><button type="button" class="primary" data-act="vl-go">${ic("pen-line")} Bắt đầu luyện</button></span>`;
    } else {
      const w = ws[at]; let ex = S.ex[w.z];
      if (!ex) { try { ex = await Study.exFor(w, 3); } catch (e) { ex = []; } S.ex[w.z] = ex; if (my !== tok) return; }
      const pos = String(w.t || "").trim(), mean = String(w.v || "").trim();
      body = `<span class="glt">Từ ${at + 1}/${ws.length}</span>
        <div class="vlhead"><button type="button" class="dsay" data-act="vls-say" data-z="${esc(w.z)}" aria-label="Nghe">${ic("volume-2")}</button><div><small class="dep">${esc(cap(w.p))}</small><h2 class="glh zh">${esc(w.z)}</h2></div><button type="button" class="wstroke" data-act="hz" data-v="${esc(w.z)}" data-p="${esc(w.p)}" data-m="${esc(w.sv)}">${ic("pencil-line")} Cách viết</button></div>
        <div class="vlmeta">${pos ? `<span class="gpchip">Loại từ: ${esc(pos)}</span>` : ""}${w.h ? `<span class="gpchip">Hán Việt: ${esc(w.h)}</span>` : ""}</div>
        <p class="glvi">${esc(w.sv || mean)}</p>${mean && mean !== w.sv && mean.length > String(w.sv || "").length ? `<p class="glp">${esc(mean)}</p>` : ""}
        ${o.btLine ? o.btLine(w.z) : ""}
        <h3 class="dh gx2-sec">Ví dụ minh họa</h3>${ex.length ? ex.map((e) => exCard(e, w.z)).join("") : `<p class="note">Từ này chưa có câu ví dụ.</p>`}`;
      foot = `<button type="button" class="ghost" data-act="vl-back">Về từ vựng</button><span>${at ? `<button type="button" class="ghost" data-act="vl-step" data-v="${at - 1}">Bài trước</button>` : ""}<button type="button" class="primary" data-act="vl-step" data-v="${at + 1}">Tiếp tục ${ic("chevron-right")}</button></span>`;
    }
    AppKit.show(o.crumbs, `<div class="gl vlz"><aside class="glside pcard tone-lemon">${side(at)}</aside><section class="glcard"><div class="glbody">${body}</div><div class="glfoot">${foot}</div></section></div>`);
    try { window.scrollTo({ top: 0 }); } catch (e) {}
  }
  function open(o) { if (!o || !o.it || !o.it.words || !o.it.words.length) return; S = { o, ex: {}, at: 0 }; show(0); }

  window.addEventListener("load", () => {
    const A = AppKit.actions;
    A["vl-step"] = (v) => { if (S) show(v); };
    A["vls-say"] = (v, el) => { const z = (el && el.dataset && el.dataset.z) || ""; if (z) Core.speak(z); };
    A["vl-back"] = () => { const b = S && S.o.back; S = null; if (b) b(); };
    A["vl-go"] = () => { const g = S && S.o.go; if (g) g(); };
  });
  return { open };
})();
window.VLesson = VLesson;
