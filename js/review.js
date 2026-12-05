// Ôn từ hằng ngày (lặp lại ngắt quãng, 4 mức nhớ). Dùng lại hộp nhớ có sẵn của Core (S.mem: b = hộp 1..5, d = ngày ôn kế tiếp).
const Rev = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const crumbs = (t) => [[(window.AppKit && AppKit.rootLabel ? AppKit.rootLabel() : "Quay lại"), "tab-root"], [t]];
  const GAPS = [0, 1, 3, 7, 14, 30];
  const day = (n) => Core.dayStr(new Date(Date.now() + n * 864e5));
  let rs = null;   // phiên ôn: {q, i, show, ok, total, again}

  const box = (w) => { const m = Core.S.mem[w.k]; return m ? m.b : 1; };
  const gapTxt = (n) => (n <= 0 ? "Hôm nay" : n + " ngày");
  // Bốn mức: quên rồi, mơ hồ, đã nhớ, quá dễ — kèm khoảng ôn kế tiếp
  const GRADES = [
    { k: 0, t: "Quên rồi", c: "g0", gap: () => 0 },
    { k: 1, t: "Mơ hồ", c: "g1", gap: () => 1 },
    { k: 2, t: "Đã nhớ", c: "g2", gap: (b) => GAPS[Math.min(5, b + 1)] },
    { k: 3, t: "Quá dễ", c: "g3", gap: (b) => GAPS[Math.min(5, b + 2)] },
  ];
  function grade(w, g) {
    const S = Core.S;
    if (g === 0) Core.record(w, false);
    else if (g === 1) { const m = S.mem[w.k] || { b: 1, w: 0 }; m.d = day(1); S.mem[w.k] = m; Core.save(); }
    else if (g === 2) Core.record(w, true);
    else { Core.record(w, true); const m = S.mem[w.k]; if (m) { m.b = Math.min(5, m.b + 1); m.d = day(GAPS[m.b]); Core.save(); } }
  }

  function start(list, title) {
    if (typeof Flash !== "undefined") return Flash.start(list, Array.isArray(list) && list.length ? title || "Ôn bộ từ" : "Đến hạn hôm nay", Array.isArray(list) && list.length ? "vc-home" : "");   // thẻ nhớ cũ đã nâng cấp thành Flashcard (js/flash.js)
    const q = Array.isArray(list) && list.length ? list.slice() : Core.dueWords(20);
    rs = { q, i: 0, show: false, ok: 0, total: 0, again: 0, title: Array.isArray(list) && list.length ? title || "Ôn bộ từ" : "", back: Array.isArray(list) && list.length ? "vc-home" : "" };
    view();
  }
  function view() {
    if (!rs) return start();
    const q = rs.q, TT = rs.title || "Hôm nay cần ôn", cr = () => (rs.back ? [["Từ vựng", rs.back], [TT]] : crumbs(TT));
    if (!q.length) return AppKit.show(cr(), `<div class="dict"><section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("circle-check")}</span><h2>Hôm nay không còn từ cần ôn</h2></header>
      <p class="note">Từ bạn đã luyện sẽ quay lại đúng ngày hẹn. Học thêm từ mới để có thêm từ ôn ngày mai.</p><div class="row"><button type="button" class="primary" data-act="st-learnhub">Về Luyện</button></div></section></div>`.replace("st-learnhub", "tab-root"));
    if (rs.i >= q.length) {
      const acc = rs.total ? Math.round((rs.ok / rs.total) * 100) : 0;
      try { Core.finish("rv:" + Core.dayStr(), "review", { correct: rs.ok, total: rs.total, stars: acc >= 90 ? 3 : acc >= 70 ? 2 : acc >= 40 ? 1 : 0 }); } catch (e) {}
      return AppKit.show(cr(), `<div class="dict"><section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("circle-check")}</span><h2>Ôn xong rồi</h2></header>
        <p class="note">Đã ôn ${rs.total} lượt, nhớ ${rs.ok} lượt (${acc}%).${Core.dueCount() ? ` Còn ${Core.dueCount()} từ đến hạn.` : " Hôm nay không còn từ đến hạn."}</p>
        <div class="row">${!rs.back && Core.dueCount() ? `<button type="button" class="primary" data-act="rv-start">Ôn tiếp</button>` : ""}<button type="button" class="ghost" data-act="tab-root">Về Luyện</button></div></section></div>`);
    }
    const w = q[rs.i], b = box(w), pct = Math.round((rs.i / q.length) * 100);
    const front = `<div class="rvword"><b class="zh">${esc(w.z)}</b>${rs.show ? `<span class="rvpy">${esc(w.p || "")}</span>` : ""}</div>`;
    const back = rs.show ? `<div class="rvback"><p class="rvmean">${esc(w.sv || w.v || "")}</p>${w.h ? `<small class="rvhv">Hán Việt: ${esc(w.h)}</small>` : ""}${w.e ? `<div class="rvex"><span class="zh">${esc(w.e)}</span>${w.ep ? `<small>${esc(w.ep)}</small>` : ""}${w.ev ? `<small>${esc(w.ev)}</small>` : ""}</div>` : ""}</div>` : `<div class="row"><button type="button" class="primary" data-act="rv-show">Hiện nghĩa</button></div><p class="rvhint">Nghĩ thử nghĩa của chữ này trước, rồi bấm Hiện nghĩa. Phím tắt: Space.</p>`;
    const btns = rs.show ? `<div class="rvgrades">${GRADES.map((g) => `<button type="button" class="rvg ${g.c}" data-act="rv-grade" data-v="${g.k}"><b>${g.t}</b><small>${gapTxt(g.gap(b))}</small><kbd>${g.k + 1}</kbd></button>`).join("")}</div>` : "";
    AppKit.show(cr(), `<div class="dict rv"><section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("repeat")}</span><h2>${esc(TT)}</h2><span class="tsbs"><span class="tsb">${rs.i + 1} / ${q.length}</span><button type="button" class="tsb" data-act="rv-say" title="Nghe phát âm">${ic("volume-2")}</button></span></header>
      <div class="stbar rvbar"><i style="width:${pct}%"></i></div>${front}${back}${btns}</section></div>`);
  }
  function answer(g) {
    if (!rs || !rs.show) return;
    const w = rs.q[rs.i]; grade(w, g); rs.total++;
    if (g >= 2) rs.ok++;
    if (g === 0 && rs.again < 40) { rs.q.push(w); rs.again++; }   // quên rồi: hỏi lại ở cuối lượt
    try { Core.sfx && Core.sfx(g >= 2 ? "ok" : "no"); } catch (e) {}
    rs.i++; rs.show = false; view();
    if (rs.q[rs.i]) try { Core.speak(rs.q[rs.i].z); } catch (e) {}
  }
  function register() {
    const A = AppKit.actions;
    A["rv-start"] = () => start();
    A["rv-show"] = () => { if (rs && !rs.show) { rs.show = true; view(); try { Core.speak(rs.q[rs.i].z); } catch (e) {} } };
    A["rv-grade"] = (v) => answer(+v);
    A["rv-say"] = () => { if (rs && rs.q[rs.i]) try { Core.speak(rs.q[rs.i].z); } catch (e) {} };
    document.addEventListener("keydown", (e) => {
      if (!rs || !document.querySelector(".dict.rv") || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "")) return;
      if (e.key === " " || e.key === "Enter") { if (!rs.show) { e.preventDefault(); A["rv-show"](); } }
      else if (rs.show && /^[1-4]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); }
    });
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  const dueNote = () => { const n = Core.dueCount(); return n ? `${n} từ đến hạn, bấm để ôn ngay` : "Hôm nay không còn từ đến hạn"; };
  return { start, dueNote };
})();
