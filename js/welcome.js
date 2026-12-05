// Màn chào mừng cho tài khoản MỚI (tạo từ 23/11/2026 trở đi): 7 bước hỏi trình độ, mục tiêu, giáo trình, thời gian học,
// quyền riêng tư, vài thông tin thêm (không bắt buộc), rồi tóm tắt và mở phần Hướng dẫn.
// Câu trả lời lưu ở bảng onboarding (supabase-chao-mung.sql), chủ web xem trong Bảng điều khiển. Chưa chạy SQL thì vẫn lưu trên máy.
window.Welcome = (() => {
  const SINCE = Date.parse("2026-11-23T00:00:00+07:00");
  const esc = (s) => AppKit.esc(s == null ? "" : s), ic = (n) => AppKit.ic(n);
  const Q = {
    cert: [["hsk", "HSK"], ["hskk", "HSKK"], ["tocfl", "TOCFL"], ["none", "Chưa có"]],
    lvl: [["0", "Mới bắt đầu"], ["1", "HSK 1"], ["2", "HSK 2"], ["3", "HSK 3"], ["4", "HSK 4"], ["5", "HSK 5"], ["6", "HSK 6"], ["7", "HSK 7 trở lên"], ["?", "Chưa rõ"]],
    time: [["0", "Chưa học"], ["6m", "Dưới 6 tháng"], ["1y", "6 tháng đến 1 năm"], ["2y", "1 đến 2 năm"], ["2y+", "Trên 2 năm"]],
    why: [["exam", "Thi chứng chỉ"], ["study", "Du học"], ["work", "Công việc"], ["travel", "Du lịch"], ["media", "Xem phim, nghe nhạc"], ["fun", "Sở thích"]],
    goal: [["1", "HSK 1"], ["2", "HSK 2"], ["3", "HSK 3"], ["4", "HSK 4"], ["5", "HSK 5"], ["6", "HSK 6"], ["7-9", "HSK 7 đến 9"], ["?", "Chưa rõ"]],
    due: [["3m", "3 tháng"], ["6m", "6 tháng"], ["1y", "1 năm"], ["free", "Không vội"]],
    book: [["std", "HSK 2.0", "Giáo trình chuẩn, 6 cấp"], ["new", "HSK 3.0", "Giáo trình mới, 9 cấp"]],
    script: [["simp", "Giản thể", "汉语", "Dùng ở Trung Quốc đại lục"], ["trad", "Phồn thể", "漢語", "Dùng ở Đài Loan, Hồng Kông"]],
    mins: [10, 15, 20, 30, 45, 60], dpw: [3, 5, 7],
    from: [["friend", "Bạn bè giới thiệu"], ["fb", "Facebook"], ["tiktok", "TikTok"], ["yt", "YouTube"], ["gg", "Google"], ["teacher", "Thầy cô"], ["other", "Khác"]],
  };
  const STEPS = ["Trình độ", "Mục tiêu", "Kiểu chữ", "Mỗi ngày", "Riêng tư", "Về bạn", "Sẵn sàng"];
  let st = null, box = null, done = null;
  const lab = (list, v) => { const x = list.find((y) => String(y[0]) === String(v)); return x ? x[1] : ""; };
  const key = () => "yqx.welcome." + (window.Cloud && Cloud.uid ? Cloud.uid : "");

  // Có nên hiện không: tài khoản tạo từ SINCE, chưa làm trên máy này, và trên máy chủ chưa có câu trả lời
  async function need() {
    try {
      const u = window.Cloud && Cloud.user; if (!u) return false;
      if (!(Date.parse(u.created_at) >= SINCE)) return false;
      const S = Core.S; if (S.ui.welcomeDone) return false;
      try { if (localStorage.getItem(key()) === "1") return false; } catch (e) {}
      const db = Cloud.db && Cloud.db(); if (db) { const r = await db.from("onboarding").select("user_id").eq("user_id", u.id).maybeSingle(); if (r && r.data) { S.ui.welcomeDone = true; Core.save(); return false; } }
      return true;
    } catch (e) { return false; }
  }

  function chips(name, list, multi) {
    const cur = st.a[name];
    return `<div class="wl-chips">${list.map(([v, t]) => { const on = multi ? (cur || []).includes(v) : String(cur) === String(v); return `<button type="button" class="${on ? "on" : ""}" data-wl="pick" data-k="${name}" data-v="${esc(v)}" data-m="${multi ? 1 : 0}" aria-pressed="${on}">${esc(t)}</button>`; }).join("")}</div>`;
  }
  const q = (t, body, hint = "") => `<div class="wl-q"><label>${t}${hint ? ` <small>${hint}</small>` : ""}</label>${body}</div>`;
  const nick = () => (window.Core && Core.nick()) || "bạn";
  function eta() {
    const a = st.a, perDay = a.mins || 20, dpw = a.dpw || 5, lv = Math.max(0, parseInt(a.lvl, 10) || 0), goal = parseInt(a.goal, 10) || Math.min(6, lv + 1);
    if (goal <= lv) return "Bạn đã ở cấp mục tiêu, cứ học đều để giữ và lên cao hơn.";
    const hours = [0, 30, 40, 60, 80, 110, 140, 200][Math.min(7, goal)] - ([0, 30, 40, 60, 80, 110, 140, 200][Math.min(7, lv)] || 0);
    const weeks = Math.max(1, Math.ceil((hours * 60) / (perDay * dpw)));
    return `Học ${perDay} phút × ${dpw} ngày mỗi tuần, khoảng <b>${weeks >= 8 ? Math.round(weeks / 4.3) + " tháng" : weeks + " tuần"}</b> để đạt ${esc(lab(Q.goal, a.goal) || "HSK " + goal)}.`;
  }

  function body() {
    const a = st.a, i = st.i;
    if (i === 0) return `${hero("wave")}<h2>Chào ${esc(nick())}! Bạn đang ở đâu?</h2><p class="wl-sub">Trả lời nhanh để web chọn bài vừa sức. Đổi lại được bất cứ lúc nào.</p>
      ${q("Bạn đã có chứng chỉ nào chưa?", chips("cert", Q.cert, true))}${q("Trình độ hiện tại", chips("lvl", Q.lvl))}${q("Bạn học tiếng Trung được bao lâu rồi?", chips("time", Q.time))}`;
    if (i === 1) return `<h2>Bạn học để làm gì?</h2><p class="wl-sub">Chọn được nhiều lý do.</p>
      ${q("Lý do học", chips("why", Q.why, true))}${q("Cấp bạn muốn đạt", chips("goal", Q.goal))}${q("Muốn đạt trong bao lâu?", chips("due", Q.due))}`;
    if (i === 2) return `<h2>Bạn quen chữ nào hơn?</h2><p class="wl-sub">Bài học trên web hiện theo giáo trình HSK 2.0, chữ giản thể. Câu trả lời giúp thầy biết nên làm thêm phần nào.</p>
      <div class="wl-big">${Q.script.map(([v, t, z, d]) => `<button type="button" class="${a.script === v ? "on" : ""}" data-wl="pick" data-k="script" data-v="${v}"><span class="zh">${z}</span><b>${t}</b><small>${d}</small></button>`).join("")}</div>`;
    if (i === 3) return `<h2>Mỗi ngày bạn học được bao lâu?</h2><p class="wl-sub">Ít mà đều vẫn hơn nhiều mà bỏ giữa chừng.</p>
      ${q("Số phút mỗi ngày", chips("mins", Q.mins.map((m) => [m, m + " phút"])))}${q("Số ngày mỗi tuần", chips("dpw", Q.dpw.map((d) => [d, d + " ngày"])))}<div class="wl-eta">${ic("clock")}<span>${eta()}</span></div>`;
    if (i === 4) return `<h2>Hiện tên bạn trên Bảng tin?</h2><p class="wl-sub">Bảng tin ở Trang chủ báo khi ai đó vừa học xong một bài.</p>
      <div class="wl-big">${[[true, "Hiện @" + nick(), "Bạn bè và mọi người thấy bạn đang học, dễ kết bạn hơn"], [false, "Ẩn tên", "Chỉ hiện nhân vật của bạn kèm tên ẩn danh, ví dụ “Gấu mèo ẩn danh”"]].map(([v, t, d]) => `<button type="button" class="${a.show === v ? "on" : ""}" data-wl="pick" data-k="show" data-v="${v}"><b>${esc(t)}</b><small>${esc(d)}</small></button>`).join("")}</div>`;
    if (i === 5) return `<h2>Thêm chút về bạn</h2><p class="wl-sub">Không bắt buộc. Thầy dùng để hiểu học viên hơn và liên hệ khi cần, không công khai cho người khác.</p>
      <div class="wl-form"><label><span>Họ và tên</span><input data-wl-in="name" maxlength="60" autocomplete="name" value="${esc(a.name || "")}" placeholder="Nguyễn Văn A"></label>
      <label><span>Năm sinh</span><input data-wl-in="born" inputmode="numeric" maxlength="4" value="${esc(a.born || "")}" placeholder="2004"></label>
      <label class="wide"><span>Trường hoặc công việc</span><input data-wl-in="job" maxlength="80" value="${esc(a.job || "")}" placeholder="ĐH Mở TP.HCM, nhân viên văn phòng…"></label>
      <label class="wide"><span>SĐT hoặc Zalo</span><input data-wl-in="phone" inputmode="tel" maxlength="20" autocomplete="tel" value="${esc(a.phone || "")}" placeholder="09xx xxx xxx"></label></div>
      ${q("Bạn biết web qua đâu?", chips("from", Q.from))}`;
    const why = (a.why || []).map((v) => lab(Q.why, v)).filter(Boolean).join(", ");
    const rows = [["Trình độ", [lab(Q.lvl, a.lvl), (a.cert || []).filter((x) => x !== "none").map((v) => lab(Q.cert, v)).join(", ")].filter(Boolean).join(" · ") || "Chưa chọn"], ["Mục tiêu", [lab(Q.goal, a.goal), lab(Q.due, a.due)].filter(Boolean).join(" trong ") || "Chưa chọn"], ["Lý do", why || "Chưa chọn"], ["Kiểu chữ", lab(Q.script, a.script)], ["Mỗi ngày", `${a.mins} phút · ${a.dpw} ngày/tuần`], ["Bảng tin", a.show ? "Hiện @" + nick() : "Ẩn tên"]];
    return `${hero("jump")}<h2>Xong rồi, sẵn sàng học thôi!</h2><p class="wl-sub">Kế hoạch của bạn. Đổi lại được ở trang Lộ trình và Cá nhân.</p>
      <div class="wl-sum">${rows.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join("")}</div><div class="wl-eta">${ic("target")}<span>${eta()}</span></div>
      <p class="wl-sub">Bấm <b>Bắt đầu</b>, linh vật sẽ dẫn bạn đi một vòng xem web có gì.</p>`;
  }
  const hero = (k) => { try { return Fx.monkey ? `<div class="wl-hero">${Fx.monkey(k)}</div>` : ""; } catch (e) { return ""; } };
  function face() { try { return Fx.face(((Core.S.ui.shop || {}).mascot) || "wukong"); } catch (e) { return ""; } }
  function draw() {
    const i = st.i, last = i === STEPS.length - 1, pct = Math.round(((i + 1) / STEPS.length) * 100);
    box.innerHTML = `<div class="wl-card" role="dialog" aria-modal="true" aria-label="Chào mừng"><div class="wl-top"><span class="wl-mas mface">${face()}</span><div class="wl-steps"><small>Bước ${i + 1}/${STEPS.length} · ${STEPS[i]}</small><i class="wl-bar"><u style="width:${pct}%"></u></i></div>${i === 5 ? `<button type="button" class="wl-skip" data-wl="next">Bỏ qua</button>` : ""}</div>
      <div class="wl-body">${body()}</div>
      ${st.note ? `<p class="wl-note">${esc(st.note)}</p>` : ""}
      <div class="wl-foot">${i ? `<button type="button" class="ghost" data-wl="back">${ic("arrow-left")} Quay lại</button>` : "<span></span>"}<button type="button" class="primary" data-wl="${last ? "finish" : "next"}" ${st.busy ? "disabled" : ""}>${last ? (st.busy ? "Đang lưu…" : "Bắt đầu") : "Tiếp tục"} ${ic("arrow-right")}</button></div></div>`;
    const b = box.querySelector(".wl-body"); if (b) b.scrollTop = 0;
  }
  function readInputs() { box.querySelectorAll("[data-wl-in]").forEach((x) => { st.a[x.dataset.wlIn] = x.value.trim(); }); }
  async function finish() {
    readInputs(); st.busy = true; st.note = ""; draw();
    const a = st.a, S = Core.S;
    // Áp dụng ngay: thời gian học vào Lộ trình, bật/tắt tên trên Bảng tin
    try { const r = S.ui.road || (S.ui.road = {}); r.goal = a.mins; r.dpw = a.dpw; S.ui.welcome = { book: a.book, script: a.script, lvl: a.lvl, goal: a.goal }; } catch (e) {}
    try { if (Cloud.setFeedName) await Cloud.setFeedName(!!a.show); } catch (e) {}
    const data = { ...a, born: a.born && /^\d{4}$/.test(a.born) ? +a.born : null, nick: Core.nick() || "", v: 1 };
    let saved = false;
    try { const db = Cloud.db(); const { error } = await db.from("onboarding").upsert({ user_id: Cloud.uid, data, updated_at: new Date().toISOString() }); saved = !error; } catch (e) {}
    S.ui.welcomeDone = true; if (!saved) S.ui.welcomePending = data; Core.save();
    try { localStorage.setItem(key(), "1"); } catch (e) {}
    close(); if (done) done();
  }
  function close() { if (box) { box.remove(); box = null; } document.documentElement.classList.remove("wl-open"); document.removeEventListener("keydown", onKey, true); }
  const onKey = (e) => { if (e.key === "Enter" && box && !e.target.matches("textarea")) { const b = box.querySelector('.wl-foot .primary'); if (b && !b.disabled) { e.preventDefault(); b.click(); } } };
  function onClick(e) {
    const t = e.target.closest("[data-wl]"); if (!t) return; const k = t.dataset.wl;
    if (k === "pick") {
      readInputs(); const n = t.dataset.k; let v = t.dataset.v; if (v === "true" || v === "false") v = v === "true"; else if (/^\d+$/.test(v) && (n === "mins" || n === "dpw")) v = +v;
      if (t.dataset.m === "1") { let arr = st.a[n] || []; if (v === "none") arr = arr.includes("none") ? [] : ["none"]; else { arr = arr.filter((x) => x !== "none"); arr = arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]; } st.a[n] = arr; }
      else st.a[n] = v;
      return draw();
    }
    if (k === "back") { readInputs(); st.i = Math.max(0, st.i - 1); st.note = ""; return draw(); }
    if (k === "next") {
      readInputs();
      if (st.i === 5 && st.a.born && !/^(19[4-9]\d|20[0-2]\d)$/.test(st.a.born)) { st.note = "Năm sinh gồm 4 số, ví dụ 2004."; return draw(); }
      st.i = Math.min(STEPS.length - 1, st.i + 1); st.note = ""; return draw();
    }
    if (k === "finish") return finish();
  }
  function open(cb) {
    if (box) return; done = cb || null;
    const S = Core.S, r = S.ui.road || {};
    st = { i: 0, busy: false, note: "", a: { cert: [], lvl: "", time: "", why: [], goal: "", due: "", book: "std", script: "simp", mins: r.goal > 0 ? r.goal : 20, dpw: [3, 5, 7].includes(r.dpw) ? r.dpw : 5, show: true, name: "", born: "", job: "", phone: "", from: "" } };
    box = document.createElement("div"); box.id = "welcome"; document.body.appendChild(box);
    document.documentElement.classList.add("wl-open"); box.addEventListener("click", onClick); document.addEventListener("keydown", onKey, true); draw();
  }
  // Lưu lại câu trả lời chưa gửi được (lúc chưa chạy SQL hoặc mất mạng)
  async function retry() { try { const S = Core.S, d = S.ui.welcomePending; if (!d || !Cloud.uid) return; const { error } = await Cloud.db().from("onboarding").upsert({ user_id: Cloud.uid, data: d, updated_at: new Date().toISOString() }); if (!error) { delete S.ui.welcomePending; Core.save(); } } catch (e) {} }
  return { need, open, retry, Q, lab };
})();
