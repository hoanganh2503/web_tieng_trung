// Hướng dẫn thao tác trực tiếp: app tự làm mẫu (con trỏ chạy tới nút rồi bấm thật) hoặc để bạn tự bấm theo từng bước.
const Guide = (() => {
  const T = (sel, say, o = {}) => ({ sel, say, ...o });
  const TAB = (v) => `.tabbar [data-v="${v}"]`;
  const GUIDES = {
    learn: { title: "Học một bài theo Lộ trình", steps: [
      T(TAB("path"), "Bấm Lộ trình ở menu."),
      T(".rd-mi", "Mục lục bên phải: mỗi chương là một Unit. Bấm chương muốn học."),
      T(".rd-ci", "Các bài của chương: từ vựng, bài khóa, ngữ pháp, giao tiếp. Bấm bài đầu tiên."),
      T('[data-act="learn-item"]', "Phần Học: gõ từ, điền chỗ trống, gõ câu ví dụ. Bấm Bắt đầu để học.", { act: "point" }),
      T('[data-act="review-item"]', "Phần Ôn tập: bấm Chơi game để ôn bằng trò chơi, nhận XP và vàng.", { act: "point" }),
      T(".bbtn", "Học xong bấm ← là về thẳng Lộ trình, học tiếp bài sau.", { act: "point" }),
    ] },
    multi: { title: "Ôn nhiều Unit cùng lúc", steps: [
      T(TAB("flash"), "Bấm Luyện từ vựng (Luyện ngữ pháp cũng có nút này)."),
      T('[data-act="multi"]', "Bấm Ôn nhiều Unit."),
      T(".mu-u", "Chọn các Unit muốn ôn rồi bấm Tiếp tục.", { act: "point", optional: true }),
    ] },
    troly: { title: "Linh vật trợ lý: tra từ, báo lỗi, tin nhắn", steps: [
      T("#tl .tl-fab", "Bấm (hoặc rê chuột trên máy tính) vào nút linh vật ở góc dưới phải."),
      T('.tl-mi[data-tl="dict"]', "Chọn Từ điển nhanh."),
      T("#tl-dq", "Gõ chữ Hán, pinyin hoặc nghĩa tiếng Việt để tra ngay mà không rời bài đang học.", { act: "point" }),
    ] },
    pinyin: { title: "Mới bắt đầu: học Pinyin từ số 0", steps: [
      T(TAB("learn"), "Bấm vào tab Trang chủ."),
      T('.ly-tc[data-v="pron"]', "Bấm thẻ Phát âm trong mục Hôm nay học gì. Cả 9 bài Pinyin từ số 0 nằm trong Luyện phát âm."),
      T(".pr-pyb", "Học lần lượt từng bài: thanh điệu, phụ âm, vần. Bấm bài đầu tiên.", { act: "point" }),
    ] },
    streak: { title: "Giữ lửa, lời thề và phục hồi chuỗi", steps: [
      T('.dtop [data-act="streak"]', "Bấm vào ngọn lửa trong khung điểm danh ở Trang chủ để mở trang Chuỗi ngày học."),
      T(".skhero", "Đây là chuỗi hiện tại của bạn cùng hoạt cảnh ngọn lửa. Mỗi ngày học ít nhất một bài để giữ lửa.", { act: "point" }),
      T(".skrestore", "Nếu chuỗi vừa đứt, nút Phục hồi ở đây giúp thắp lại lửa (dùng bùa trước, thiếu thì trả vàng).", { act: "point", optional: true }),
      T(".pledge", "Lời thề giữ lửa: chọn mục tiêu 3, 7, 14 hay 30 ngày. Giữ đủ số ngày thì nhận quà, rồi lập lời thề tiếp theo.", { act: "point" }),
      T(".skpath", "Đường lửa cho thấy các mốc bạn đã vượt qua.", { act: "point" }),
    ] },
    shop: { title: "Cửa hàng, thành tựu và đổi ký hiệu", steps: [
      T(TAB("shop"), "Bấm tab Cửa hàng."),
      T('[data-act="shop-tab"][data-v="look"]', "Tab Giao diện có ký hiệu đánh giá (Mây bay, hoa đào...) và kiểu trang Unit (đèn lồng, hồ lô...)."),
      T(".shopcard", "Chạm vào một món để xem trước. Muốn dùng thì bấm Mua bằng vàng, rồi Dùng ngay.", { act: "point" }),
      T('[data-act="shop-tab"][data-v="ach"]', "Tab Thành tựu: hoàn thành để nhận vàng và quà."),
      T(".goal.ach", "Mỗi thành tựu có thanh tiến độ và phần quà. Đạt rồi thì bấm nút chia sẻ để khoe lên bảng tin.", { act: "point" }),
    ] },
    rank: { title: "Xếp hạng và xem trang cá nhân", steps: [
      T(TAB("learn"), "Bấm Trang chủ rồi kéo xuống khối Xếp hạng XP tuần (cần đăng nhập và đặt biệt danh)."),
      T(".lrow .rnick", "Bấm vào tên một người để xem trang cá nhân của họ."),
      T(".pfact", "Ở đây bạn có thể Kết bạn hoặc Nhắn tin.", { act: "point", optional: true }),
      T(".bbtn", "Bấm nút ← để quay lại đúng chỗ bạn vừa đứng ở bảng xếp hạng.", { act: "point", optional: true }),
    ] },
    social: { title: "Kết bạn, nhắn tin và Blog", steps: [
      T("#tl .tl-fab", "Bấm nút linh vật ở góc dưới phải (cần đăng nhập)."),
      T('.tl-mi[data-tl="msg"]', "Chọn Tin nhắn."),
      T('[data-tl="fr"]', "Bấm biểu tượng Bạn bè để xem lời mời và kết bạn.", { optional: true }),
      T("#tl-fn", "Gõ biệt danh của bạn rồi bấm Kết bạn. Bấm vào một bạn để nhắn tin.", { act: "point", optional: true }),
      T('[data-tl="close"]', "Đóng hộp tin nhắn.", { optional: true }),
      T(TAB("feed"), "Mục Blog trên menu: xem bài của mọi người, chia sẻ trạng thái, thả tim và bình luận."),
    ] },
    remind: { title: "Bật nhắc học mỗi ngày", steps: [
      T(TAB("me"), "Bấm tab Cá nhân."),
      T(".remind", "Mục Nhắc học nằm ở đây.", { act: "point" }),
      T('[data-act="rm-toggle"]', "Bấm Đang tắt để bật, rồi chọn giờ bạn muốn được nhắc.", { act: "point" }),
    ] },
  };
  let run = null;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const find = (sel) => { for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && !e.disabled && !e.closest("#guide")) return e; } return null; };
  async function waitFor(sel, ms = 2500) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (run && run.stop) return null; let q = sel; try { if (typeof sel === "function") q = sel(); } catch (e) { q = null; } const e = q && find(q); if (e) return e; await wait(100); } return null; }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ARROW = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z" fill="#fff" stroke="#222" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  function frame() {
    if (!run || !run.el) return;
    if (run.target && document.contains(run.target)) {
      const r = run.target.getBoundingClientRect(), s = run.el.querySelector(".g-spot");
      Object.assign(s.style, { left: r.left - 6 + "px", top: r.top - 6 + "px", width: r.width + 12 + "px", height: r.height + 12 + "px" });
    }
    run.raf = requestAnimationFrame(frame);
  }
  function capture(e) {
    if (!run || run.mode !== "try" || !run.target || !run.waiting) return;
    if (e.target.closest(".g-card") || run.target.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    const s = run.el.querySelector(".g-spot"); s.classList.remove("shake"); void s.offsetWidth; s.classList.add("shake");
  }
  function after(e) { if (run && run.mode === "try" && run.waiting && run.target && run.target.contains(e.target)) { const f = run.resolve; run.waiting = false; setTimeout(() => f && f(), 450); } }
  const masc = () => { try { return Fx.face(((Core.S.ui.shop || {}).mascot) || "wukong"); } catch (e) { return ""; } };
  function card(i, n, say, extra) {
    run.el.querySelector(".g-card").innerHTML = `<div class="g-h"><b>${esc(run.g.title)}</b><small>Bước ${i + 1}/${n}</small></div><p>${esc(say)}</p><div class="g-row">${extra || ""}<button type="button" class="rtool" data-g="exit">Thoát</button></div>`;
    const c = run.el.querySelector(".g-card"), r = run.target ? run.target.getBoundingClientRect() : null;
    c.classList.toggle("top", !!r && r.top + r.height / 2 > window.innerHeight * 0.5);
  }
  async function hand(target, fast) {
    const h = run.el.querySelector(".g-hand"), r = target.getBoundingClientRect();
    h.classList.add("on"); h.style.transform = `translate(${r.left + r.width / 2 - 6}px, ${r.top + r.height / 2 - 4}px)`;
    await wait(fast ? 450 : 1000);
    h.classList.add("tap"); await wait(fast ? 200 : 380); h.classList.remove("tap");
  }
  async function play() {
    const steps = run.g.steps;
    for (let i = 0; i < steps.length && run && !run.stop; i++) {
      const s = steps[i]; if (s.pre) { try { await s.pre(); } catch (e) { } if (!run || run.stop) return; }
      const target = await waitFor(s.sel, s.wait || (s.optional ? 1200 : 3500));
      if (!target) continue;
      run.target = target; target.scrollIntoView({ block: "center" }); await wait(300);
      if (run.mode === "demo") {
        card(i, steps.length, s.say);
        await wait(900); if (run.stop) return;
        if (s.act === "point") { await wait(2600); } else { await hand(target, !!(s.rep && run.rc > 1)); if (run.stop) return; if (target.click) target.click(); else target.dispatchEvent(new MouseEvent("click", { bubbles: true })); await wait(s.rep && run.rc > 1 ? 350 : 1000); }
      } else if (s.act === "point") {
        card(i, steps.length, s.say, `<button type="button" class="primary" data-g="next">Tiếp</button>`);
        await new Promise((res) => { run.resolve = res; run.nextOnly = true; });
      } else {
        card(i, steps.length, s.say + " (Bấm vào ô đang sáng.)", `<button type="button" class="rtool" data-g="skip">Bỏ qua bước</button>`);
        run.waiting = true; await new Promise((res) => { run.resolve = res; });
      }
      if (s.rep && run && !run.stop && (run.rc = (run.rc || 0) + 1) < 60) { let more = false; try { more = s.rep(); } catch (e) { } if (more) i--; }
    }
    if (!run || run.stop) return;
    run.target = null; run.el.querySelector(".g-hand").classList.remove("on"); run.el.querySelector(".g-spot").style.width = "0";
    const again = run.mode === "demo" ? `<button type="button" class="primary" data-g="try">Tự làm lại nhé</button>` : `<button type="button" class="primary" data-g="demo">Xem mẫu lần nữa</button>`;
    run.el.querySelector(".g-card").classList.remove("top");
    run.el.querySelector(".g-card").innerHTML = `<div class="g-h"><b>${esc(run.g.title)}</b></div><p>${run.mode === "demo" ? "Xong phần xem mẫu! Giờ bạn thử tự bấm theo nhé." : "Bạn đã làm xong. Giỏi lắm!"}</p><div class="g-row">${again}<button type="button" class="rtool" data-g="exit">Đóng</button></div>`;
  }
  function stop() { if (!run) return; run.stop = true; cancelAnimationFrame(run.raf); run.el.remove(); document.removeEventListener("click", capture, true); document.removeEventListener("click", after, false); const f = run.resolve; run = null; if (f) f(); }
  function start(id, mode) {
    const g = GUIDES[id]; if (!g) return; const keepId = id; stop();
    run = { g, id: keepId, mode, stop: false, waiting: false, target: null };
    const el = document.createElement("div"); el.id = "guide"; el.innerHTML = `<div class="g-spot"></div><div class="g-hand">${ARROW}<i></i></div><div class="g-card"></div>`;
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-g]"); if (!b) return; const a = b.dataset.g, id2 = run && run.id;
      if (a === "exit") return stop();
      if (a === "try" || a === "demo") { const k = id2; stop(); return start(k, a); }
      if (a === "next" || a === "skip") { const f = run.resolve; run.waiting = false; if (f) f(); }
    });
    run.el = el; document.body.appendChild(el);
    document.addEventListener("click", capture, true); document.addEventListener("click", after, false);
    frame(); play();
  }
  // Hộp chọn: xem mẫu hay tự làm
  function choose(id) {
    const g = GUIDES[id]; if (!g) return;
    const el = document.createElement("div"); el.className = "sheet-bg";
    el.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${esc(g.title)}</b><button class="x" data-c="x">×</button></div><p class="note">Bạn muốn xem app làm mẫu, hay tự bấm theo từng bước?</p><div class="row stack"><button class="primary" data-c="demo">Xem mẫu (app tự bấm cho bạn xem)</button><button data-c="try">Tự thao tác (bấm vào ô đang sáng)</button></div></div>`;
    el.addEventListener("click", (e) => { if (e.target === el) return el.remove(); const b = e.target.closest("[data-c]"); if (!b) return; el.remove(); if (b.dataset.c !== "x") start(id, b.dataset.c); });
    document.body.appendChild(el);
  }
  const list = () => Object.entries(GUIDES).filter(([id, g]) => !g.hidden).map(([id, g]) => [id, g.title]);
  const add = (id, g) => { GUIDES[id] = g; };
  return { choose, start, stop, list, add, T };
})();