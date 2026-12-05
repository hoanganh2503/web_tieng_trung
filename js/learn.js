// Bộ công cụ học thêm: Lộ trình học, Tiến độ, Nghe chép, Nhại theo (shadowing), Gõ câu.
// Dùng kho câu ví dụ HSK 1 đến 7 có sẵn, không cần máy chủ. Bản ghi giọng nhại theo chỉ nằm trên máy, không gửi đi đâu.
const Study = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const strip = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ü/g, "u").replace(/đ/g, "d").toLowerCase();
  const norm = (s) => String(s || "").replace(/[\s，。！？、；：,.!?;:"“”'‘’…（）()\-]/g, "");
  const pyKey = (s) => strip(s).replace(/[^a-z]/g, "");
  const ui = () => { const u = Core.S.ui; return u.study2 || (u.study2 = { lv: 1 }); };
  const crumbs = (t) => [[(window.AppKit && AppKit.rootLabel ? AppKit.rootLabel() : "Quay lại"), "tab-root"], [t]];
  let pool = [], poolLv = 0, st = {};
  // Ô nhập ẩn: focus thì đặt con trỏ về cuối (tạo lại ô sau khi vẽ lại màn hình làm con trỏ về đầu, chữ gõ sau bị chèn lên trước)
  const focusEnd = (el) => { if (!el) return; el.focus({ preventScroll: true }); const n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) {} };
  // Bộ gõ pinyin mở bảng chọn chữ cạnh ô nhập thật: dời ô ẩn về đúng chỗ con trỏ giả
  const placeGhost = () => {
    const g = document.querySelector(".tsl .tsghost"), t = document.getElementById("st-typed");
    if (!g || !t) return;
    const c = t.querySelector(".stcaret"), cb = c && c.getBoundingClientRect(), b = cb && cb.height ? cb : t.getBoundingClientRect();
    if (!b.height) return;
    g.style.left = Math.round(b === cb ? b.left : b.left + b.width / 2) + "px";
    g.style.top = Math.round(b.top) + "px";
    g.style.height = Math.round(b.height) + "px";
  };

  async function load(lv) {
    if (poolLv === lv && pool.length) return pool;
    const ws = await Core.ensureLevel(lv);
    pool = Core.sentences(ws).filter((s) => s.zh.length <= 26);
    await ready(); const lvOk = (t) => (lvMap.get(t) || 99) <= lv; pool = pool.filter((s) => okSent(s.zh, lvOk));
    poolLv = lv; return pool;
  }
  const pick = (n) => { const a = pool.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  const lvChips = (act) => `<div class="idtabs" role="group" aria-label="Chọn cấp">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" class="ppill ${ui().lv === n ? "on" : ""}" data-act="${act}" data-v="${n}">HSK ${n}</button>`).join("")}</div>`;

  // ---------- Thẻ vào các công cụ (hiện ở tab Luyện) ----------
  function cards() {
    const c = [["vc-home", "layers", "Từ vựng & bộ từ", "Bộ từ theo chủ đề, theo cấp HSK, bộ riêng của bạn", "c2"], ["tr-home", "book-open", "Luyện đọc & dịch", "Dịch từng câu, dịch đoạn văn, dán văn bản tự tạo bài", "c1"], ["rv-start", "repeat", "Hôm nay cần ôn", (typeof Rev !== "undefined" ? Rev.dueNote() : "Ôn từ đến hạn bằng thẻ nhớ"), "c3"], ["grammar", "pen-line", "Luyện ngữ pháp", "Học quy tắc rồi làm bài 20 hoặc 40 câu", "c4"], ["road", "map", "Lộ trình học", "Kế hoạch hôm nay và cấp HSK của bạn", "c1"], ["pf", "chart-column", "Tiến độ & Bạn bè", "Phút học trong tuần, mục tiêu, kết bạn", "c2"], ["nk", "calendar-check", "Nhật ký học tập", "Xem phút học các tuần trước, lịch chuỗi theo tháng", "c3"],
      ["typesent", "keyboard", "Gõ câu", "Xem nghĩa tiếng Việt, gõ câu tiếng Trung", "c1"], ["ideas", "lightbulb", "Yêu cầu tính năng", "Gửi ý tưởng và bình chọn tính năng mới", "c2"]];
    return c.map(([a, i, t, s, k]) => `<button class="hcard ${k}" data-act="${a === "ideas" || /^(rv|tr|vc)-/.test(a) ? a : "st-" + a}"><span>${ic(i)}</span><b>${t}</b><small>${s}</small></button>`).join("");
  }

  // ---------- Lộ trình học ----------
  async function lvStats() {
    const out = [];
    for (let n = 1; n <= 7; n++) {
      const ws = await Core.ensureLevel(n); let seen = 0, ok = 0;
      ws.forEach((w) => { const m = Core.S.mem[w.k]; if (m) { seen++; if (m.b >= 4) ok++; } });
      out.push({ n, total: ws.length, seen, ok });
    }
    return out;
  }
  async function road() {
    AppKit.show(crumbs("Lộ trình học"), `<div class="dict"><p class="note">Đang tính lộ trình…</p></div>`);
    const L = await lvStats(), due = Core.dueCount(), cur = (L.find((x) => x.ok < x.total * 0.8) || L[6]).n;
    const goal = Core.S.ui.goalMin || 30, today = ((Core.S.ui.study || {}).day === Core.dayStr() ? Core.S.ui.study.sec : 0) || 0;
    const step = (i, t, s, act, v, done) => `<li class="rstep ${done ? "ok" : ""}"><span class="ri">${ic(i)}</span><div><b>${t}</b><small>${s}</small></div><button type="button" class="${done ? "ghost" : "primary"}" data-act="${act}" ${v != null ? `data-v="${v}"` : ""}>${done ? "Làm lại" : "Bắt đầu"}</button></li>`;
    const plan = [
      step("repeat", "Ôn từ đến hạn", due ? due + " từ cần ôn hôm nay" : "Hôm nay không còn từ đến hạn", "srs", null, !due),
      step("book-open", "Học tiếp HSK " + cur, "Vào danh sách Unit của cấp này", "road-go", cur, false),
      step("keyboard", "Gõ 5 câu", "Xem nghĩa tiếng Việt, gõ câu tiếng Trung", "st-typesent", null, false),
      step("calendar-check", "Thử thách hôm nay", "10 câu, cùng đề cho mọi người", "daily", null, !!(Core.S.ui.daily || {})[Core.dayStr()]),
    ].join("");
    const lvs = L.map((x) => { const p = x.total ? Math.round((x.ok / x.total) * 100) : 0, sp = x.total ? Math.round((x.seen / x.total) * 100) : 0;
      return `<li class="rlv ${x.n === cur ? "cur" : ""}"><button type="button" data-act="road-go" data-v="${x.n}"><b>HSK ${x.n}</b><span class="rbar"><i style="width:${sp}%"></i><u style="width:${p}%"></u></span><small>${x.ok}/${x.total} từ thuộc${x.n === cur ? " · đang ở đây" : ""}</small></button></li>`; }).join("");
    AppKit.show(crumbs("Lộ trình học"), `<div class="dict"><div class="idgrid">
      <section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("calendar-check")}</span><h2>Kế hoạch hôm nay</h2></header>
        <p class="note">Đã học ${Math.round(today / 60)} / ${goal} phút. Làm lần lượt các bước dưới đây là đủ một buổi học gọn.</p><ul class="rsteps">${plan}</ul></section>
      <section class="pcard tone-lav"><header class="pc-h"><span class="pc-i">${picOr("map")}</span><h2>Bảy cấp HSK</h2></header>
        <p class="note">Thanh sáng là từ bạn đã gặp, thanh đậm là từ đã thuộc. Chạm vào một cấp để vào học.</p><ul class="rlvs">${lvs}</ul></section></div></div>`);
  }

  // ---------- Tiến độ ----------
  async function prog() {
    AppKit.show(crumbs("Tiến độ"), `<div class="dict"><p class="note">Đang tính tiến độ…</p></div>`);
    const L = await lvStats(), S = Core.S, r = Core.rank(), si = Core.streakInfo();
    const ok = L.reduce((a, x) => a + x.ok, 0), seen = L.reduce((a, x) => a + x.seen, 0), total = L.reduce((a, x) => a + x.total, 0);
    const days = []; for (let i = 13; i >= 0; i--) { const d = Core.dayStr(new Date(Date.now() - i * 864e5)); days.push([d, !!(S.days || {})[d]]); }
    const act = Object.keys(S.days || {}).length, tile = (i, n, t) => `<div class="idst-t">${ic(i)}<small>${t}</small><b>${n}</b></div>`;
    AppKit.show(crumbs("Tiến độ"), `<div class="dict"><div class="idgrid">
      <section class="pcard tone-peach"><header class="pc-h"><span class="pc-i">${picOr("chart-column")}</span><h2>Tổng quan</h2></header>
        <div class="idstats">${tile("star", S.xp || 0, "XP")}${tile("flame", si.streak, "Chuỗi ngày")}${tile("circle-check", ok, "Từ đã thuộc")}${tile("calendar-check", act, "Ngày đã học")}</div>
        <p class="note">Cấp độ: <b>${esc(r.title)}</b>${r.need ? `, còn ${r.need} XP để lên <b>${esc(r.nextTitle)}</b>` : ""}. Đã gặp ${seen}/${total} từ.</p></section>
      <section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${picOr("calendar-check")}</span><h2>14 ngày gần đây</h2></header>
        <div class="pdays" role="img" aria-label="${days.filter((d) => d[1]).length} trên 14 ngày có học">${days.map(([d, on]) => `<i class="${on ? "on" : ""}" title="${d}"></i>`).join("")}</div>
        <ul class="rlvs">${L.map((x) => `<li class="rlv"><div class="rrow"><b>HSK ${x.n}</b><span class="rbar"><i style="width:${x.total ? Math.round((x.seen / x.total) * 100) : 0}%"></i><u style="width:${x.total ? Math.round((x.ok / x.total) * 100) : 0}%"></u></span><small>${x.ok}/${x.total}</small></div></li>`).join("")}</ul></section>
      <section class="pcard tone-pink"><header class="pc-h"><span class="pc-i">${picOr("messages-square")}</span><h2>Bạn bè</h2></header>
        <p class="note">Xem bạn bè, mời thêm người học cùng và so điểm trên bảng xếp hạng.</p>
        <div class="row"><button class="primary" data-act="tab" data-v="social">${ic("messages-square")} Mở Bạn bè</button><button class="ghost" data-act="tab" data-v="rank">${ic("trophy")} Xếp hạng</button></div></section></div></div>`);
  }

  // ---------- Nghe chép ----------
  const bar = (i, n) => `<div class="stbar"><i style="width:${Math.round((i / n) * 100)}%"></i></div>`;
  async function dictate(fresh) {
    if (fresh !== false) { await load(ui().lv); st = { m: "dictate", q: pick(5), i: 0, ok: 0, shown: false, res: null, val: "" }; }
    const q = st.q;
    if (!q.length) return AppKit.show(crumbs("Nghe chép"), `<div class="dict"><section class="pcard tone-peach"><p class="note">Chưa có câu cho cấp này.</p></section></div>`);
    if (st.i >= q.length) return AppKit.show(crumbs("Nghe chép"), `<div class="dict"><section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("circle-check")}</span><h2>Xong rồi</h2></header><p class="note">Bạn chép đúng ${st.ok}/${q.length} câu.</p><div class="row"><button class="primary" data-act="st-dictate">Chơi lại</button><button class="ghost" data-act="tab-root">Về Luyện</button></div></section></div>`);
    const c = q[st.i], r = st.res;
    AppKit.show(crumbs("Nghe chép"), `<div class="dict"><section class="pcard tone-lemon"><header class="pc-h"><span class="pc-i">${picOr("headphones")}</span><h2>Nghe chép · câu ${st.i + 1}/${q.length}</h2></header>${bar(st.i, q.length)}${lvChips("st-lv-dictate")}
      <div class="row"><button type="button" class="primary" data-act="st-say" data-v="${st.i}">${ic("volume-2")} Nghe câu</button></div>
      <label class="pfield"><small>Gõ lại câu bạn nghe (chữ Hán hoặc pinyin đều được)</small><input id="st-in" class="typein" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.val)}" ${r ? "disabled" : ""}></label>
      ${r ? `<div class="stres ${r.ok ? "ok" : "no"}"><b>${r.ok ? (r.alt ? "Cũng đúng" : "Chính xác") : "Chưa đúng"}</b>${r.alt ? `<small class="stalt">Đáp án mẫu: <span class="zh">${esc(c.zh)}</span></small>` : ""}<span class="zh">${esc(c.zh)}</span><small>${esc(c.py)}</small><em>${esc(c.vi)}</em></div>` : ""}
      <div class="row">${r ? `<button type="button" class="primary" data-act="st-next">Câu tiếp</button>` : `<button type="button" class="primary" data-act="st-check">Kiểm tra</button><button type="button" class="ghost" data-act="st-hint">${st.shown ? esc(c.py) : "Gợi ý pinyin"}</button>`}</div></section></div>`);
    if (!r) { if (st.i === 0 && !st.said) { st.said = 1; } const el = document.getElementById("st-in"); focusEnd(el); }
  }
  const same = (v, c) => { const a = norm(v); return !!a && (a === norm(c.zh) || pyKey(v) === pyKey(c.py)); };
  // Chấm biến thể đúng ngữ pháp: bỏ/thêm 都 也 就 还 才 (và 了 cuối câu), đổi chỗ chủ ngữ với cụm thời gian đầu câu. Từ nội dung, thứ tự động-tân, số lượng từ vẫn phải khớp.
  const OPTW = ["都", "也", "就", "还", "才"];
  const TIMERE = /^(?:每天|每晚|每个?(?:星期|周|月|年)|[今昨明前后]天|[今去明]年|[上下这]个?(?:月|星期|周)|(?:每天|昨天|今天|明天)?(?:早上|晚上|上午|中午|下午)|现在|刚才|最近|以前|以后)+/;
  const posOf = (z) => { const ws = wall.get(z); const cs = ws ? codesOf(ws) : []; return cs.length ? cs[0].c : "x"; };
  const timeLen = (tk, i) => { const m = TIMERE.exec(tk.slice(i).join("")); if (!m) return 0; let n = 0, len = 0; while (i + n < tk.length && len < m[0].length) len += tk[i + n++].length; return len === m[0].length ? n : 0; };
  const subjLen = (tk, i) => { if (i >= tk.length || !"rn".includes(posOf(tk[i]))) return 0; let n = 1; while (tk[i + n] === "的" && i + n + 1 < tk.length) n += 2; return n; };
  function canon(s) {
    let tk = Core.segment(s).filter(Boolean).filter((z) => !OPTW.includes(z));
    if (tk[tk.length - 1] === "了") tk = tk.slice(0, -1);
    let i = 0, T = "", S = "";
    for (let r = 0; r < 2; r++) { const nt = !T && timeLen(tk, i); if (nt) { T = tk.slice(i, i + nt).join(""); i += nt; continue; } const ns = !S && subjLen(tk, i); if (ns) { S = tk.slice(i, i + ns).join(""); i += ns; continue; } break; }
    const rest = tk.slice(i).join(""); return rest ? [T, S, rest].join("|") : "";
  }
  function verdict(v, c) {
    if (same(v, c)) return 1;
    if (c.kind === "word" || c.kind === "blank" || !/[㐀-鿿]/.test(v) || !wall.size) return 0;
    try { const a = canon(v), b = canon(c.zh); if (a && a === b) return 2; } catch (e) {} return 0;
  }

  // ---------- Gõ câu ----------
  const MODES = [["def", "Mặc định", "Xem nghĩa tiếng Việt rồi gõ câu tiếng Trung", "keyboard"], ["listen", "Luyện nghe", "Chỉ nghe câu, không hiện nghĩa, rồi gõ lại", "headphones"], ["shadow", "Nghe & nói", "Nghe, gõ lại, rồi đọc theo và ghi âm (bản ghi chỉ nằm trên máy)", "mic"]];
  const tmode = () => ui().tmode || "def";
  
  let tmr = null;
  const fmt = (n) => Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
  const secs = () => (st && st.t0 ? Math.floor(((st.pt || Date.now()) - st.t0) / 1000) : 0);
  const PAUSE_SVG = `<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
  const clock = () => `<span class="tsb tsclock ${st.pt ? "paused" : ""}">${ic("timer")} <span id="st-clk">${fmt(secs())}</span></span><button type="button" class="tsb tsbtn tspause ${st.pt ? "on" : ""}" data-act="st-pause" title="${st.pt ? "Tiếp tục" : "Tạm dừng"}" aria-label="${st.pt ? "Tiếp tục" : "Tạm dừng"}">${st.pt ? ic("play") : PAUSE_SVG}</button>`;
  function tick() { clearInterval(tmr); tmr = setInterval(() => { const e = document.getElementById("st-clk"); if (!e || !st || !st.t0) return clearInterval(tmr); e.textContent = fmt(secs()); }, 1000); }
  // ---------- Thanh phím tắt, toàn màn hình, danh sách câu, thanh tua (dùng chung Gõ câu và Học) ----------
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const tools = () => `<button type="button" class="tsb tsbtn" data-act="st-set" title="Cài đặt" aria-label="Cài đặt">${ic("settings")}</button><button type="button" class="tsb tsbtn" data-act="st-list" title="Danh sách câu" aria-label="Danh sách câu">${ic("list-checks")}</button><button type="button" class="tsb tsbtn" data-act="st-full" title="Toàn màn hình" aria-label="Toàn màn hình">${ic(fsOn() ? "minimize" : "maximize")}</button>`;
  // Độ khó: Cơ bản = từ, mảnh câu, câu; Trung cấp = từ, câu; Nâng cao = chỉ câu. Chế độ nghe/nói luôn là Nâng cao.
  const DIFFS = [["basic", "Cơ bản", "Từ vựng → Mảnh câu → Câu hoàn chỉnh", "star"], ["mid", "Trung cấp", "Từ vựng → Câu hoàn chỉnh", "trending-up"], ["adv", "Nâng cao", "Câu hoàn chỉnh", "flame"]];
  const modeOf = (m) => (m === "learn" ? lmode() : tmode());
  const diffFor = (m) => (modeOf(m) !== "def" ? "adv" : ui().diff || "basic");
  const diffNow = () => diffFor(st && st.m);
  const byDiff = (q, m) => { const d = diffFor(m), f = d === "adv" ? (c) => c.kind === "sent" : d === "mid" ? (c) => c.kind !== "phrase" : null; if (!f) return q; const r = q.filter(f); return r.length ? r : q; };
  function chips() {
    const m = st.m === "learn" ? lmode() : tmode(), mn = (MODES.find((x) => x[0] === m) || MODES[0])[1], c = st.q[st.i], t = c && c.kind === "word" && c.w && c.w.t, kn = c && { word: "Từ", phrase: "Cụm", sent: "Câu" }[c.kind];
    const mi = (MODES.find((x) => x[0] === m) || MODES[0])[3], dn = diffNow(), dd = DIFFS.find((x) => x[0] === dn) || DIFFS[0], lock = m !== "def";
    const mmenu = st.mmOpen === "mode" ? `<div class="tsmm" role="menu">${MODES.map(([k, t, d, i]) => `<button type="button" role="menuitem" class="${m === k ? "on" : ""}" data-act="st-mset" data-v="${k}"><span>${ic(i)}</span><span><b>${t}</b><small>${d}</small></span>${m === k ? ic("check") : ""}</button>`).join("")}</div>` : "";
    const dmenu = st.mmOpen === "diff" ? `<div class="tsmm" role="menu">${DIFFS.map(([k, t, d, i]) => { const off = lock && k !== "adv"; return `<button type="button" role="menuitem" class="${dn === k ? "on" : ""}" ${off ? "disabled" : ""} data-act="st-dset" data-v="${k}"><span>${ic(i)}</span><span><b>${t}</b><small>${off ? "Chế độ nghe/nói chỉ hỗ trợ Nâng cao" : d}</small></span>${dn === k ? ic("check") : ""}</button>`; }).join("")}</div>` : "";
    return `<div class="tstags"><span class="tsmwrap"><button type="button" class="tstag tsmodebtn ${st.mmOpen === "mode" ? "open" : ""}" data-act="st-mm" data-v="mode" aria-haspopup="menu" title="Đổi chế độ học">${ic(mi)} ${esc(mn)} ${ic("chevron-down")}</button>${mmenu}</span><span class="tsmwrap"><button type="button" class="tstag tsmodebtn ${st.mmOpen === "diff" ? "open" : ""}" data-act="st-mm" data-v="diff" aria-haspopup="menu" title="Đổi độ khó">${ic(dd[3])} ${dd[1]} ${ic("chevron-down")}</button>${dmenu}</span>${kn ? `<span class="tstag kind">${kn}</span>` : ""}${st.m === "typesent" ? `<span class="tstag">HSK ${ui().lv}</span>` : ""}${t ? `<span class="tstag tt">${esc(t)}</span>` : ""}</div>`;
  }
  const seek = () => { const n = st.q.length; return `<input type="range" class="tsseek" min="1" max="${n}" step="1" value="${Math.min(st.i + 1, n)}" style="--p:${n > 1 ? Math.round((st.i / (n - 1)) * 100) : 100}%" aria-label="Kéo để chuyển câu" title="Kéo để chuyển câu">`; };
  function listPanel() {
    if (!st.list) return "";
    const d = st.done || {};
    return `<div class="tslist" role="list" aria-label="Danh sách câu">${st.q.map((c, k) => `<button type="button" class="tsn ${k === st.i ? "cur" : ""} ${d[k] === 1 ? "ok" : d[k] === 2 ? "no" : ""}" data-act="st-goto" data-v="${k}" title="${esc(c.vi || c.zh)}">${k + 1}</button>`).join("")}<small class="tsleg"><i class="ok"></i>Đúng <i class="no"></i>Chưa đúng <i></i>Chưa làm</small></div>`;
  }
  const key = (k, i, t, act, cls) => `<button type="button" class="tsk ${cls || ""}" data-act="${act}" title="${k} · ${t}"><kbd>${k}</kbd>${ic(i)}<span>${t}</span></button>`;
  const dock = () => `<div class="tsdock" role="toolbar" aria-label="Phím tắt">
    <button type="button" class="tsround" data-act="st-prev" title="Câu trước" aria-label="Câu trước" ${st.i ? "" : "disabled"}>${ic("arrow-left")}</button>
    <div class="tskeys">${key("Ctrl", "volume-2", "Phát âm", "st-say-cur")}${key("Alt", "lightbulb", "Gợi ý", "st-hint")}${key("Ctrl+Alt", "rotate-ccw", "Làm lại", "st-redo")}${key("Enter", "chevron-right", st.res ? "Tiếp tục" : "Kiểm tra", "st-go", "go")}</div>
    <button type="button" class="tsround" data-act="st-skip" title="Câu sau" aria-label="Câu sau" ${st.i + 1 < st.q.length ? "" : "disabled"}>${ic("chevron-right")}</button></div>`;
  // ---------- Cài đặt luyện tập (lưu ở ui.tsset, dùng chung Gõ câu và Học) ----------
  const tset = () => { const u = ui(); return u.tsset || (u.tsset = {}); };
  const tsv = (k) => {
    const s = tset();
    if (k === "auto") return s.auto == null ? (st.m === "learn" ? lmode() : tmode()) !== "def" : !!s.auto;
    if (k === "py") return s.py !== false;
    if (k === "speed") return [0.8, 1, 1.2].includes(s.speed) ? s.speed : 1;
    if (k === "fs") return Math.min(140, Math.max(80, Math.round((s.fs || 100) / 10) * 10));
    return !!s[k];
  };
  const autoOn = () => true;   // luôn tự đọc khi tới bước mới
  const say = (text) => { window.TTS_MUL = tsv("speed"); Core.speak(text); };
  const tcls = () => (tsv("py") ? "" : " nopy");
  const tsty = () => `--tsfs:${tsv("fs") / 100}`;
  let kctx = null;
  // Âm thanh đúng/sai/combo/hoàn thành: tự tổng hợp bằng Web Audio, tôn trọng công tắc "Âm thanh hiệu ứng" (S.ui.mute)
  const actx = () => { try { kctx = kctx || new (window.AudioContext || window.webkitAudioContext)(); if (kctx.state === "suspended") kctx.resume(); return kctx; } catch (e) { return null; } };
  function note(c, f, t, d, o) {
    o = o || {}; const os = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    os.type = o.type || "sine"; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d);
    lp.type = "lowpass"; lp.frequency.value = o.lp || 6000;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v || 0.07, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    os.connect(lp); lp.connect(g); g.connect(c.destination); os.start(t); os.stop(t + d + 0.03);
  }
  function chime(kind) {
    if (Core.S.ui.mute) return; const c = actx(); if (!c) return; const t = c.currentTime + 0.01;
    if (kind === "ok") { note(c, 880, t, 0.12, { type: "triangle", v: 0.06 }); note(c, 1318.5, t + 0.1, 0.16, { type: "triangle", v: 0.06 }); }
    else if (kind === "bad") note(c, 260, t, 0.3, { to: 140, v: 0.09, lp: 900 });
    else if (kind === "combo") [784, 988, 1175, 1568, 1976].forEach((f, i) => note(c, f, t + i * 0.06, 0.14, { type: "triangle", v: 0.05 }));
    else if (kind === "done") [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(c, f, t + i * 0.13, i === 3 ? 0.4 : 0.16, { type: "triangle", v: 0.06 }));
  }
  const keyClick = () => { try { const c0 = actx(); if (!c0) return; const o = kctx.createOscillator(), g = kctx.createGain(), t = kctx.currentTime; o.type = "square"; o.frequency.value = 1500 + Math.random() * 300; g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); o.connect(g); g.connect(kctx.destination); o.start(t); o.stop(t + 0.05); } catch (e) {} };
  function settingsDialog() {
    let el = document.getElementById("tsset-bg");
    if (!el) {
      el = document.createElement("div"); el.id = "tsset-bg"; el.className = "sheet-bg tsset-bg";
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-ts]"); if (e.target === el) return el.remove(); if (!b) return;
        const k = b.dataset.ts, v = b.dataset.v, s = tset();
        if (k === "done") return el.remove();
        if (k === "reset") { delete ui().tsset; window.TTS_MUL = 1; if (Core.S.ui.mute) try { Fx.toggleMute(); } catch (er) {} }
        else if (k === "speed") s.speed = +v;
        else if (k === "fs") s.fs = v === "0" ? 100 : tsv("fs") + (v === "+" ? 10 : -10);
        else if (k === "sfx") { try { Fx.toggleMute(); } catch (er) {} }
        else if (k === "auto") s.auto = !tsv("auto");
        else if (k === "py") s.py = !tsv("py");
        else if (k === "key") s.key = !tsv("key");
        Core.save(); settingsDialog(); if (st && st.q && (st.m === "typesent" || st.m === "learn") && st.i < st.q.length) stepView();
      });
    }
    const sw = (k, label, on) => `<button type="button" class="tsrow" data-ts="${k}" role="switch" aria-checked="${on}"><b>${label}</b><span class="sw ${on ? "on" : ""}"><i></i></span></button>`;
    const sp = tsv("speed"), fs = tsv("fs");
    el.innerHTML = `<div class="sheet tsset" role="dialog" aria-label="Cài đặt luyện tập"><div class="sheet-h"><b>${ic("settings")} Cài đặt luyện tập</b><button class="x" data-ts="done" aria-label="Đóng">${ic("x")}</button></div>
      <div class="tsrow"><b>Tốc độ phát</b><span class="tsseg">${[0.8, 1, 1.2].map((n) => `<button type="button" class="${sp === n ? "on" : ""}" data-ts="speed" data-v="${n}">${n}x</button>`).join("")}</span></div>
      ${sw("auto", "Tự động phát âm câu mới", tsv("auto"))}${sw("key", "Âm thanh gõ phím", tsv("key"))}${sw("sfx", "Âm thanh hiệu ứng", !Core.S.ui.mute)}${sw("py", "Phiên âm, loại từ", tsv("py"))}
      <div class="tsrow"><b>Cỡ chữ</b><span class="tsseg"><button type="button" data-ts="fs" data-v="-" ${fs <= 80 ? "disabled" : ""} aria-label="Giảm cỡ chữ">−A</button><button type="button" class="on" data-ts="fs" data-v="0" title="Về 100%">${fs}%</button><button type="button" data-ts="fs" data-v="+" ${fs >= 140 ? "disabled" : ""} aria-label="Tăng cỡ chữ">+A</button></span></div>
      <div class="tsfoot"><button type="button" class="ghost" data-ts="reset">${ic("rotate-ccw")} Đặt lại cài đặt gốc</button><button type="button" class="primary" data-ts="done">Xong</button></div></div>`;
    if (!el.isConnected) document.body.appendChild(el);
  }
  function addIcons() {
    if (document.getElementById("i-maximize")) return;
    const d = document.createElement("div"); d.style.display = "none";
    d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><symbol id="i-maximize" viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></symbol><symbol id="i-minimize" viewBox="0 0 24 24"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></symbol></svg>`;
    document.body.appendChild(d);
  }
  let wmap = null, wmapP = null; const wall = new Map(), lvMap = new Map();
  const ready = () => { buildMap(); return wmapP; };
  function buildMap() {
    if (wmap) return; wmap = new Map();
    wmapP = Promise.all([1, 2, 3, 4, 5, 6, 7].map((n) => Core.ensureLevel(n))).then((ls) => ls.forEach((a, li) => a.forEach((w) => { lvMap.set(w.z, Math.min(lvMap.get(w.z) || 9, w.lvl || li + 1)); if (!wmap.has(w.z)) wmap.set(w.z, w); (wall.get(w.z) || wall.set(w.z, []).get(w.z)).push(w); }))).catch(() => {});
  }
  // ---------- Phân tích loại từ và thành phần câu (chỉ dùng loại từ có sẵn trong kho từ HSK; luật đơn giản, câu không chắc thì bỏ qua thành phần) ----------
  const POSN = { "Danh từ": "n", "Động từ": "v", "Động từ li hợp": "v", "Tính từ": "a", "Phó từ": "d", "Đại từ": "r", "Giới từ": "p", "Lượng từ": "m", "Trợ từ": "t", "Liên từ": "c", "Số từ": "u", "Thán từ": "e", "Thành ngữ": "i" };
  const POSS = { n: "Danh", v: "Động", a: "Tính", d: "Phó", r: "Đại", p: "Giới", m: "Lượng", t: "Trợ", c: "Liên", u: "Số", e: "Thán", i: "Thành ngữ" };
  const ROLES = {
    S: ["Chủ ngữ", "Người hoặc vật thực hiện hành động, hoặc được nói đến trong câu. Thường là danh từ hay đại từ đứng đầu câu."],
    P: ["Vị ngữ", "Phần nói về chủ ngữ: làm gì, như thế nào, hay là gì. Trung tâm thường là động từ hoặc tính từ."],
    O: ["Tân ngữ", "Đối tượng chịu tác động của động từ. Đứng sau động từ."],
    D: ["Định ngữ", "Bổ nghĩa cho danh từ (chủ ngữ hay tân ngữ), đứng trước danh từ đó và thường nối bằng 的."],
    T: ["Trạng ngữ", "Bổ nghĩa cho động từ hoặc tính từ về thời gian, nơi chốn, mức độ, phủ định…; đứng trước vị ngữ."],
    B: ["Bổ ngữ", "Đứng sau động từ để nói rõ mức độ hoặc kết quả của hành động, thường nối bằng 得."]
  };
  const TIMEN = ["今天", "昨天", "明天", "现在", "今年", "去年", "明年", "早上", "晚上", "中午", "下午", "上午", "每天", "刚才", "最近", "以前", "以后", "前天", "后天"];
  const PREPS = ["在", "从", "对", "给", "向", "往", "跟", "离", "用"];
  const codesOf = (ws) => { const out = []; ws.forEach((w) => String(w.t || "").split("/").map((s) => s.trim()).forEach((nm) => { const c = POSN[nm]; if (c && !out.some((o) => o.c === c)) out.push({ c, nm }); })); return out; };
  function np(g, i, j, role) { if (j - 1 > i) g.push({ role: "D", a: i, b: j - 1 }); g.push({ role, a: j - 1, b: j }); }
  const MODAL = ["会", "能", "可以", "想", "要", "应该", "必须", "愿意", "可能"], TIMEX = /(上个月|下个月|这个月|上周|下周|上星期|下星期|[今昨明前后去]天|[今去明]年|早上|晚上|上午|下午|中午|现在|刚才|最近|以前|以后|每天)$/;
  let why = 0; const no = (r) => { why = r; return null; };
  function components(c, tk) {
    const n = tk.length, k = (i) => (i < n ? tk[i].c : ""), z = (i) => (i < n ? tk[i].z : "");
    if (/[，,；;]/.test(c.zh) || n < 2 || tk.some((t) => "xcie".includes(t.c) || /^[把被比连]$/.test(t.z))) return no(1);
    const vs = tk.map((t, i) => (t.c === "v" ? i : -1)).filter((i) => i >= 0);
    let p = -1;
    let pm = -1;
    if (vs.length === 2 && MODAL.includes(z(vs[0])) && vs[1] === vs[0] + 1) { pm = vs[0]; p = vs[1]; }
    else if (vs.length === 1) p = vs[0];
    else if (!vs.length) {     const as = tk.map((t, i) => (t.c === "a" && k(i + 1) !== "n" && z(i + 1) !== "的" ? i : -1)).filter((i) => i >= 0); if (as.length === 1) p = as[0]; }
    if (p < 0) return no(2);
    if (tk.some((t, i) => i !== p && i !== pm && t.cs.some((x) => x.c === "v"))) return no(3);
    const NPK = "nrumat", isNP = (i) => i < n && NPK.includes(k(i)) && (k(i) !== "t" || z(i) === "的");
    const isTime = (m) => k(m) === "n" && (TIMEN.includes(z(m)) || TIMEX.test(z(m)));
    const runOk = (a, b) => { let seenN = false; for (let m = a; m < b; m++) { const kk = k(m); if (kk === "r" && m > a && z(m - 1) !== "的") return false; if (kk === "r" && m === a && /^[我你他她它咱]/.test(z(m)) && "um".includes(k(m + 1))) return false; if (z(m) === "每") return false; if ("um".includes(kk) && seenN) return false; if (kk === "n") seenN = true; if (z(m) === "的") seenN = false; } return true; };
    const pe = pm >= 0 ? pm : p, g = []; let i = 0, subj = false;
    while (i < pe) {
      if (k(i) === "p") {
        if (!PREPS.includes(z(i))) return no(4);
        let j = i + 1; while (j < pe && isNP(j)) j++;
        if (j === i + 1) return no(5); g.push({ role: "T", a: i, b: j }); i = j; continue;
      }
      if (k(i) === "d" || (isTime(i) && z(i + 1) !== "的")) { g.push({ role: "T", a: i, b: i + 1 }); i++; continue; }
      if (!isNP(i) || subj) return no(6);
      let j = i; while (j < pe && isNP(j) && !(j > i && isTime(j))) j++;
      if (j - i >= 3 && !tk.slice(i, j).some((t) => t.z === "的")) return no(99); if (!runOk(i, j) || !"nr".includes(k(j - 1))) return no(7);
      np(g, i, j, "S"); subj = true; i = j;
    }
    let q = p + 1; while (q < n && k(q) === "t" && "了着过".includes(z(q))) q++;
    if (z(q) === "得" && k(q) === "t") {
      q++; let j = q; while (j < n && "da".includes(k(j))) j++;
      if (j === q || k(j - 1) !== "a") return no(8);
      g.push({ role: "P", a: pe, b: q }); g.push({ role: "B", a: q, b: j }); q = j;
    } else {
      g.push({ role: "P", a: pe, b: q });
      if (isNP(q)) {
        if (k(p) === "a") return no(9);
        let j = q; while (isNP(j)) j++;
        if (!runOk(q, j) || !"nr".includes(k(j - 1))) return no(10); np(g, q, j, "O"); q = j;
      }
    }
    for (let m = q; m < n; m++) if (!(k(m) === "t" && "吗呢吧啊啦了".includes(z(m)))) return no(11);
    const rid = new Array(n).fill(-1); g.forEach((x, gi) => { for (let m = x.a; m < x.b; m++) rid[m] = gi; });
    const out = []; for (let m = 0; m < n; m++) { if (rid[m] >= 0) { if (!out.length || out[out.length - 1].gi !== rid[m]) out.push({ gi: rid[m], role: g[rid[m]].role, a: m, b: m + 1 }); else out[out.length - 1].b = m + 1; } else out.push({ gi: -1 - m, role: null, a: m, b: m + 1 }); }
    return out;
  }
  let lastAn = null;
  function analyze(c) {
    const tk = tokens(c).map((x) => { const ws = wall.get(x.z) || [], cs = codesOf(ws); return { ...x, ws, cs, c: cs.length ? cs[0].c : "x" }; });
    let groups = null; try { groups = components(c, tk); } catch (e) {}
    window.__why = why; return (lastAn = { tk, groups: groups || tk.map((t, m) => ({ role: null, a: m, b: m + 1 })), comp: !!groups });
  }
  const perPos = (w) => { const segs = String(w.v || "").split(/;\s*(?=\()/).map((s) => s.match(/^\(([^)]*)\)\s*(.*)$/)).filter((m) => m && /từ/i.test(m[1])); return segs.length >= 2 ? segs.map((m) => [m[1], m[2]]) : []; };
  const saved = () => ui().wsaved || (ui().wsaved = {});
  function analysis(c, withVi) {
    if (!wmap || !wmap.size) return "";
    const A = analyze(c), tk = A.tk, one = (x, k) => `<button type="button" class="anw an-${x.c} ${st.chip === k ? "on" : ""}" data-act="st-chip" data-v="${k}"><small class="an-py">${esc(x.py)}</small><b class="zh">${esc(x.z)}</b><i class="an-bar"></i><small class="an-pos">${x.c !== "x" && POSS[x.c] ? POSS[x.c] : "&nbsp;"}</small>${withVi ? `<small class="an-vi">${esc(cutVi(gloss(x.ws[0]), 18))}</small>` : ""}</button>`;
    const groups = A.groups.map((g, gi) => `<div class="ang ${g.role ? "has r" + g.role : ""} ${st.role === gi ? "on" : ""}"><div class="angt">${tk.slice(g.a, g.b).map((x, m) => one(x, g.a + m)).join("")}</div>${g.role ? `<button type="button" class="angr" data-act="st-role" data-v="${gi}">${ROLES[g.role][0]}</button>` : `<span class="angr none"></span>`}</div>`).join("");
    const x = st.chip >= 0 ? tk[st.chip] : null;
    let pop = "";
    if (x) {
      const w = x.ws[0], names = x.cs.map((o) => o.nm), pp = w ? perPos(w) : [], sv = !!saved()[x.z];
      pop = `<div class="anpop" role="dialog" aria-label="Thông tin từ"><div class="anp-h"><b class="zh">${esc(x.z)}</b><button type="button" class="anp-b" data-act="st-say-w" data-v="${st.chip}" aria-label="Nghe từ">${ic("volume-2")}</button><span class="anp-sp"></span><button type="button" class="anp-b ${sv ? "on" : ""}" data-act="st-save" data-v="${st.chip}" aria-label="Lưu từ" aria-pressed="${sv}">${ic("star")}</button>${window.Dict ? `<button type="button" class="anp-b" data-act="st-dict" data-v="${st.chip}" aria-label="Mở trong Từ điển" title="Mở trong Từ điển">${ic("book-open")}</button>` : ""}<button type="button" class="anp-b" data-act="st-chip" data-v="${st.chip}" aria-label="Đóng">${ic("x")}</button></div>
        ${x.py ? `<div class="anp-py an-py">${esc(x.py)}</div>` : ""}${names.length ? `<div class="anp-tags an-pos">${names.map((nm) => `<span class="dtag">${esc(nm)}</span>`).join("")}</div>` : ""}
        ${w ? `<p class="anp-vi">${esc(w.v)}</p>` : `<p class="anp-vi muted">Từ này chưa có trong kho từ HSK nên chưa có nghĩa.</p>`}
        ${pp.length ? `<ul class="anp-pp">${pp.map(([a, b]) => `<li><b>${esc(a)}</b> ${esc(b)}</li>`).join("")}</ul>` : ""}</div>`;
    }
    const rg = st.role >= 0 && A.groups[st.role] && A.groups[st.role].role ? A.groups[st.role] : null;
    const rb = rg ? `<div class="anrole r${rg.role}"><div class="anp-h"><b>${ROLES[rg.role][0]}</b><span class="zh">${esc(tk.slice(rg.a, rg.b).map((t) => t.z).join(""))}</span><span class="anp-sp"></span><button type="button" class="anp-b" data-act="st-role" data-v="${st.role}" aria-label="Đóng">${ic("x")}</button></div><p>${ROLES[rg.role][1]}</p></div>` : "";
    return `<div class="anbox"><div class="angs" role="list">${groups}</div>${pop}${rb}<small class="anhint">${A.comp ? "Chạm vào một từ để xem nghĩa, chạm nhãn bên dưới để xem thành phần câu." : "Chạm vào một từ để xem nghĩa."}</small></div>`;
  }
  // Tách câu thành từ, kèm pinyin căn theo âm tiết của câu (khi số âm tiết khớp số chữ).
  function tokens(c) {
    const toks = Core.segment(c.zh).filter(Boolean), syl = String(c.py || "").trim().split(/\s+/).filter(Boolean), ok = syl.length === norm(c.zh).length;
    let at = 0;
    return toks.map((z) => { const w = wmap && wmap.get(z), py = ok ? syl.slice(at, at + z.length).join(" ") : (w && w.p) || ""; at += z.length; return { z, py, vi: w ? w.v : "" }; });
  }
  // ---------- Bài học xây dần: từng từ, rồi cụm, rồi cả câu (thứ tự cố định, không ngẫu nhiên) ----------
  const gloss = (w) => { if (!w) return ""; const v = String(w.sv || w.v || "").replace(/^(\([^)]*\)\s*)+/, ""); return v.split(/[;,(（]/)[0].trim(); };
  const cutVi = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
  const PUNCT_G = /[，。？！、；：,.?!;:]/g;
  // ---------- Dịch cụm sang tiếng Việt tự nhiên: chỉ nhận cụm khớp luật, có đảo trật tự (A的B = B của A, 在+nơi đặt sau động từ…). Cụm nào không chắc thì bỏ bước. ----------
  const T_ADV = { "很": ["rất"], "太": ["quá"], "非常": ["rất"], "特别": ["rất"], "不": ["không"], "没": ["chưa"], "也": ["cũng"], "都": ["đều"], "还": ["vẫn"], "真": ["thật"], "最": ["", "nhất"], "更": ["", "hơn"], "一起": ["cùng nhau"], "已经": ["đã"], "正在": ["đang"], "常常": ["thường"], "经常": ["thường"], "马上": ["lập tức"], "一定": ["nhất định"], "有点儿": ["hơi"], "有点": ["hơi"] };
  const T_MOD = { "想": "muốn", "能": "có thể", "可以": "có thể", "应该": "nên", "必须": "phải", "愿意": "sẵn lòng" };
  const T_NUM = { "一": "một", "二": "hai", "两": "hai", "三": "ba", "四": "bốn", "五": "năm", "六": "sáu", "七": "bảy", "八": "tám", "九": "chín", "十": "mười", "几": "mấy" };
  const T_CL = { "本": "quyển", "幅": "bức", "杯": "cốc", "瓶": "chai", "位": "vị", "双": "đôi", "辆": "chiếc", "家": "", "把": "cái", "支": "cây", "碗": "bát", "盘": "đĩa", "封": "bức", "棵": "cây", "节": "tiết", "首": "", "份": "", "口": "", "个": null };
  const T_LOC = { "上": "trên", "里": "trong", "下": "dưới", "外": "ngoài", "前": "trước", "后": "sau", "旁边": "bên cạnh", "中": "trong", "内": "trong" };
  const T_HUM = new Set(["人", "学生", "老师", "朋友", "孩子", "医生", "同学", "女儿", "儿子", "哥哥", "姐姐", "弟弟", "妹妹", "妈妈", "爸爸", "先生", "小姐", "客人", "老板", "服务员", "警察", "司机", "同事", "男人", "女人", "女孩", "男孩", "女孩儿", "男孩儿", "叔叔", "阿姨", "奶奶", "爷爷", "朋友们"]);
  const T_ABS = new Set(["问题", "办法", "机会", "故事", "地方", "想法", "主意", "计划", "节目", "月", "国家", "城市", "星期", "小时", "周末"]);
  const T_INAN = new Set(["桌子", "椅子", "杯子", "盘子", "箱子", "盒子", "篮子", "瓶子", "书包", "手机", "电脑", "电话", "房子", "苹果", "杯", "碗"]);
  const T_UNIT = new Set(["天", "年", "月", "岁", "分钟", "小时", "星期", "周", "个月", "点", "块", "元", "公里", "米"]);
  const T_PL = new Set(["大学", "学院", "教室", "商场", "地铁", "厨房", "卧室", "书房", "洗手间", "咖啡店", "咖啡馆", "楼", "街", "山", "海", "河", "学校", "家", "公司", "医院", "商店", "饭店", "超市", "银行", "北京", "中国", "上海", "越南", "河内", "机场", "公园", "图书馆", "教室", "办公室", "车站", "火车站", "餐厅", "房间", "教学楼", "宿舍", "酒店", "书店", "市场", "城市", "国家", "外面", "里面"]);
  // Mỗi nguyên tử: {t: loại, vi, z, ...}. Một từ có thể có nhiều cách hiểu nên trả về mảng.
  function tAtoms(z) {
    const out = [], w = wmap && wmap.get(z); let g = gloss(w); const pos = posOf(z); g = T_GL[z] || g;
    if (z === "的") return [{ t: "DE", vi: "", z }];
    if (z === "了") return [{ t: "LE", vi: "", z }];
    if (z === "过") return [{ t: "GUO", vi: "", z }];
    if (z === "在") return [{ t: "ZAI", vi: "ở", z }];
    if (z === "这" || z === "那") return [{ t: "DEM", vi: z === "这" ? "này" : "kia", z }];
    if (z === "什么") return [{ t: "WH", vi: "gì", z }];
    if (z === "是") return [{ t: "V", vi: "là", z, bare: true }];
    if (z === "有") return [{ t: "V", vi: "có", z, bare: true }];
    if (z === "没有") return [{ t: "V", vi: "không có", z, bare: true }];
    if (T_LOC[z]) { out.push({ t: "LOC", vi: T_LOC[z], z }); if (z.length === 1) return out; }
    if (T_NUM[z]) out.push({ t: "NUM", vi: T_NUM[z], z });
    if (T_CL[z] !== undefined) out.push({ t: "CL", vi: T_CL[z], z });
    if (T_ADV[z]) out.push({ t: "ADV", pre: T_ADV[z][0], post: T_ADV[z][1] || "", z, vi: T_ADV[z][0] || T_ADV[z][1] });
    if (T_MOD[z]) out.push({ t: "MOD", pre: T_MOD[z], z, vi: T_MOD[z] });
    if (!g || /[㐀-鿿]/.test(g)) return out;
    const wc = g.split(/\s+/).length;
    if (z.length === 1 && pos === "n" && !T_N1.has(z)) return out;
    if ((pos === "n" || (pos === "r" && (PERS.has(z) || T_PL.has(z)))) && wc <= 4 && z !== "天") out.push({ t: "N", vi: g, z, place: T_PL.has(z), time: TIMEN.includes(z) });
    else if (pos === "v" && !T_MOD[z] && wc <= 2 && !/^[让使叫把被比连受成为当作得对向往跟从离给要完]$/.test(z)) out.push({ t: "V", vi: g, z, bare: true, lihe: /li hợp/.test(String(w && w.t)) });
    else if (pos === "a" && wc <= 2) out.push({ t: "A", vi: g, z, bare: true });
    return out;
  }
  const VP = { V: 1, A: 1 };
  const T_N1 = new Set([..."书水人饭茶钱车菜肉鱼酒票信花画歌衣鞋门窗手脚头烟药糖奶蛋面米汤题课字词话事家路山河海树草猫狗马牛鸟脸眼耳嘴心身雨雪风灯笔纸报表床桌椅杯碗墙"]);
  const T_SURF = new Set(["舞台", "名单", "地上", "屋顶", "船", "飞机", "火车", "公共汽车", "公交车", "桥", "屏幕", "网站", "桌子", "椅子", "床", "墙", "地", "门", "书", "纸", "报纸", "黑板", "沙发", "草地", "马路", "路", "街", "树", "山"]);
  const T_VO = { "关灯": "tắt đèn", "开灯": "bật đèn", "开车": "lái xe", "打电话": "gọi điện thoại", "打篮球": "chơi bóng rổ", "打球": "chơi bóng", "骑车": "đi xe", "骑自行车": "đi xe đạp", "开门": "mở cửa", "关门": "đóng cửa", "喝水": "uống nước", "吃药": "uống thuốc" };
  const T_GL = { "问题": "vấn đề", "记": "ghi", "自己": "bản thân", "大": "lớn", "笔记本": "sổ ghi chép", "骑": "đi" };
  const PERS = new Set(["我", "你", "他", "她", "它", "我们", "你们", "他们", "她们", "大家", "咱们", "谁", "自己", "别人"]);
  const dual = (z) => { const ws = wall.get(z); const cs = ws ? codesOf(ws).map((c) => c.c) : []; return z.length > 1 && cs.includes("v") && cs.includes("n"); };
  const clv = (cl, vi) => (cl && !vi.startsWith(cl) ? cl + " " : "");
  function tJoin(L, R, cls) {
    const lt = L.t, rt = R.t, o = [];
    const add = (t, vi, ex, c) => { if ((c || 1) <= cls) o.push(Object.assign({ t, vi, z: L.z + R.z }, ex || {})); };
    if ((lt === "ADV") && VP[rt] && !(L.z === "已经" && (R.le || R.guo))) { if (L.z === "不" && R.z === "是") add("V", "không phải"); else if (L.z === "没" && R.z === "有") add("V", "không có"); else if (L.z === "不" && /^có thể /.test(R.vi)) add("V", R.vi.replace(/^có thể /, "không thể ")); else add(rt, (L.pre ? L.pre + " " : "") + R.vi + (L.post ? " " + L.post : "")); }
    if (lt === "MOD" && rt === "V") add("V", L.pre + " " + R.vi);
    if (lt === "N" && rt === "DE" && !L.time && (PERS.has(L.z) || T_HUM.has(L.z) || L.place || L.dem || L.z === "老人")) add("DEMOD", (L.loc ? "" : "của ") + L.vi);
    if (lt === "A" && rt === "DE" && L.z.length > 1) add("AMOD", L.vi);
    if (lt === "DEMOD" && rt === "N") add("N", R.vi + " " + L.vi, { place: false });
    if (lt === "AMOD" && rt === "N") add("N", R.vi + " " + L.vi);
    if (lt === "NUM" && rt === "CL") { if (R.z === "个") add("NUMCL", L.vi, { num: L.vi, cl: null, z2: "个" }); else add("NUMCL", L.vi + (R.vi ? " " + R.vi : ""), { num: L.vi, cl: R.vi }); }
    if (lt === "NUMCL" && rt === "N") { if (L.cl === null) { if (T_HUM.has(R.z) || T_ABS.has(R.z)) add("N", L.num + " " + R.vi); else if (T_INAN.has(R.z)) add("N", L.num + " " + clv("cái", R.vi) + R.vi); } else add("N", L.num + " " + clv(L.cl, R.vi) + R.vi); }
    if (lt === "NUM" && rt === "N" && T_UNIT.has(R.z)) add("N", L.vi + " " + R.vi, { unit: true });
    if (lt === "DEM" && rt === "CL") { if (R.z === "个") add("DEMCL", "", { cl: null }); else add("DEMCL", R.vi, { cl: R.vi, dem: L.vi }); if (R.z === "个") o[o.length - 1].dem = L.vi; }
    if (lt === "DEMCL" && rt === "N") { if (L.cl === null) { if (T_HUM.has(R.z) || T_ABS.has(R.z)) add("N", R.vi + " " + L.dem, { dem: true }); else if (T_INAN.has(R.z)) add("N", clv("cái", R.vi) + R.vi + " " + L.dem, { dem: true }); } else add("N", clv(L.cl, R.vi) + R.vi + " " + L.dem, { dem: true }); }
    if (lt === "WH" && rt === "N") add("N", R.z === "时候" ? "khi nào" : R.vi + " gì");
    if (lt === "N" && rt === "LOC" && !L.time && !L.loc) add("N", T_LOC[R.z] + " " + L.vi, { place: true, loc: true, inner: L.z });
    if (lt === "ZAI" && rt === "N" && ((R.loc && (T_PL.has(R.inner) || T_INAN.has(R.inner) || T_N1.has(R.inner) || T_SURF.has(R.inner))) || (R.place && !R.loc) || R.dem)) add("ADVL", (R.loc ? "" : "ở ") + R.vi);
    if (lt === "ADVL" && VP[rt] && !R.bare) add(rt, R.vi + " " + L.vi, null, 2);
    if (lt === "V" && rt === "ADVL") add("V", L.vi + " " + R.vi, null, 2);
    if (lt === "V" && rt === "LE" && !/^(?:有|没有|是)$/.test(L.z)) add("V", L.vi + " rồi", { le: true, bare: true, core: L.vi });
    if (lt === "V" && rt === "GUO" && !/^(?:有|没有|是)$/.test(L.z)) add("V", "đã từng " + L.vi, { guo: true, bare: true, core: L.vi });
    if (lt === "V" && L.le && rt === "N" && !R.time) add("V", "đã " + L.core + " " + R.vi);
    if (lt === "V" && L.guo && rt === "N" && !R.time) add("V", "đã từng " + L.core + " " + R.vi);
    if (lt === "V" && L.bare && !L.lihe && !L.le && !L.guo && rt === "N" && !R.time && !dual(L.z) && !/^[去来到回]$/.test(L.z)) add("V", T_VO[L.z + R.z] || L.vi + " " + R.vi, null, 2);
    if (lt === "V" && !L.le && !L.guo && rt === "N" && /^[去来到回]$/.test(L.z) && R.place) add("V", { "去": "đến", "来": "đến", "到": "đến", "回": "về" }[L.z] + " " + R.vi, null, 2);
    if (lt === "N" && VP[rt] && !L.place && !dual(L.z) && !R.bare && !R.subj) add("V", L.vi + " " + R.vi, { subj: true }, 3);
    return o;
  }
  const tMemo = new Map();
  function tParse(sl, a, b, cls) {
    const key = a + "-" + b + "c" + cls; if (tMemo.has(key)) return tMemo.get(key);
    let res = [];
    if (b - a === 1) res = tAtoms(sl[a].z);
    else for (let k = a + 1; k < b; k++) { const Ls = tParse(sl, a, k, cls), Rs = tParse(sl, k, b, cls); if (!Ls.length || !Rs.length) continue; Ls.forEach((L) => Rs.forEach((R) => tJoin(L, R, cls).forEach((x) => { if (!res.some((y) => y.t === x.t && y.vi === x.vi)) res.push(x); }))); if (res.length > 6) break; }
    tMemo.set(key, res); return res;
  }
  const T_OK = { N: 1, V: 1, A: 1, DEMOD: 1, ADVL: 1 };
  // Trả về bản dịch tự nhiên của cụm sl[a..b) hoặc null.
  function tPhrase(sl, a, b, cls) { const r = tParse(sl, a, b, cls).filter((x) => T_OK[x.t] && x.vi && !/\s{2,}|^\s|\s$/.test(x.vi) && !((x.le || x.guo) && b < sl.length) && !(x.subj && a > 0 && /^[给对向跟把被为在从离比]$/.test(sl[a - 1].z))); return r.length ? r[0].vi : null; }
  // Cắt một câu thành các bước nhỏ: từng từ chưa gặp trong bài, rồi các cụm trọn nghĩa (có bản dịch tự nhiên) mỗi lần ghép dần lên, cuối cùng cả câu.
  function sentSteps(s, seen, gate) {
    let tk = tokens({ zh: s.zh, py: s.py || "" }); const out = []; tMemo.clear();
    tk = [].concat(...tk.map((x, i) => { if (x.z === "个人" && i > 0 && /^[一二两三四五六七八九十这那每几]$/.test(tk[i - 1].z)) { const sy = String(x.py || "").split(/\s+/); return [{ z: "个", py: sy.length === 2 ? sy[0] : "", vi: "" }, { z: "人", py: sy.length === 2 ? sy[1] : "", vi: "" }]; } return [x]; }));
    let ptr = 0; const cl = tk.map((x) => { const ix = s.zh.indexOf(x.z, ptr); if (ix < 0) return 0; ptr = ix + x.z.length; return (s.zh.slice(0, ix).match(PUNCT_G) || []).length; });
    const han = (x) => /[㐀-鿿]/.test(x.z);
    tk.forEach((x, i) => {
      const gl = gloss(wmap.get(x.z)); if (!gl || !han(x) || (x.z.length === 1 && posOf(x.z) === "t") || seen.has(x.z) || x.z === s.zh || (gate && !gate(x.z))) return;
      seen.add(x.z); out.push({ kind: "word", zh: x.z, py: x.py || "", vi: gl, w: wmap.get(x.z) });
    });
    const runs = []; tk.forEach((x, i) => { const r = runs[runs.length - 1]; if (han(x) && r && r.c === cl[i] && r.e === i) r.e = i + 1; else if (han(x)) runs.push({ c: cl[i], s: i, e: i + 1 }); });
    const full = norm(s.zh);
    runs.forEach((run) => {
      const sl = tk.slice(run.s, run.e); tMemo.clear();
      let units = sl.map((_, i) => ({ a: i, b: i + 1 }));
      for (let lv = 0; lv < 3 && units.length > 1; lv++) {
        let nu, made, ch, subj = 1;
        for (let pass = 1; pass <= 3; pass++) {
          subj = pass; nu = []; made = []; ch = false; let i = 0;
          while (i < units.length) {
            let hit = null;
            for (const j of [1, 2]) { if (i + j >= units.length) break; const a = units[i].a, b = units[i + j].b; if (tParse(sl, a, b, subj).length) { hit = { a, b, n: j + 1 }; break; } }
            if (hit) { nu.push({ a: hit.a, b: hit.b }); made.push(hit); i += hit.n; ch = true; } else { nu.push(units[i]); i++; }
          }
          if (ch) break;
        }
        made.forEach(({ a, b }) => {
          const zh = sl.slice(a, b).map((x) => x.z).join(""), vi = tPhrase(sl, a, b, subj); if (!vi || seen.has(zh) || zh === s.zh || norm(zh) === full) return;
          const isN = (x) => !!x && tAtoms(x.z).some((q) => q.t === "N" || q.t === "NUM"), isV = (x) => !!x && tAtoms(x.z).some((q) => q.t === "V");
          if (a > 0 && tAtoms(sl[a - 1].z).some((q) => q.t === "CL" || q.t === "NUM" || q.t === "DEM") && tAtoms(sl[a].z).some((q) => q.t === "N")) return;
          if (a > 0 && sl[a - 1].z === "的") return;
          const lastA = (x) => !!x && tAtoms(x.z).some((q) => q.t === "A"), nx = sl[b];
          if (b < sl.length && isN(sl[b - 1]) && (isN(nx) || dual(nx.z) || T_LOC[nx.z] || (nx.z.length === 1 && !wmap.get(nx.z) && !/^[的了过着吗呢吧啊]$/.test(nx.z)))) return;
          if (b < sl.length && lastA(sl[b - 1]) && isN(nx)) return;
          if (a > 0 && isV(sl[a - 1]) && sl.slice(a, b).some((x) => x.z === "的") && !PERS.has(sl[a].z)) return;
          if (gate && sl.slice(a, b).some((x) => !gate(x.z))) return;
          seen.add(zh); out.push({ kind: "phrase", zh, py: sl.slice(a, b).map((x) => x.py).filter(Boolean).join(" "), vi, w: null });
        });
        units = nu; if (!ch) break;
      }
    });
    out.push({ kind: "sent", zh: s.zh, py: s.py || "", vi: s.vi || "", w: s.w });
    return out;
  }  // Bài của Gõ câu theo cấp HSK: kho câu xếp cố định từ ngắn đến dài, mỗi bài 15 câu
  const LESSON_SIZE = 15; let lessonMemo = null;
  function lessonsOf(lv) {
    if (lessonMemo && lessonMemo.lv === lv && lessonMemo.len === pool.length) return lessonMemo.list;
    const seen = new Set(), sorted = pool.filter((s) => s && s.zh && !seen.has(s.zh) && seen.add(s.zh)).sort((a, b) => a.zh.length - b.zh.length || (a.zh < b.zh ? -1 : a.zh > b.zh ? 1 : 0)), list = [];
    for (let i = 0; i < sorted.length; i += LESSON_SIZE) list.push({ sents: sorted.slice(i, i + LESSON_SIZE), steps: null });
    lessonMemo = { lv, len: pool.length, list }; return list;
  }
  const lessonSteps = (L) => L.steps || (L.steps = (() => { const seen = new Set(); return [].concat(...L.sents.map((s) => sentSteps(s, seen))); })());
  const progOf = (key) => (ui().prog || {})[key];
  // Nhớ bài Gõ câu đang làm: nếu trình duyệt điện thoại tự tắt/tải lại trang (iPhone thiếu bộ nhớ) thì mở lại web sẽ vào đúng bài, đúng câu
  const LKEY = "tdgame.lesson";
  const markLesson = () => { try { if (!st || st.m !== "typesent" || !st.key || !st.q) return; if (st.i >= st.q.length) { localStorage.removeItem(LKEY); return; } localStorage.setItem(LKEY, JSON.stringify({ key: st.key, t: Date.now() })); } catch (e) {} };
  async function resumeAfterReload() {
    let m = null, pos = null; try { m = JSON.parse(localStorage.getItem(LKEY) || "null"); pos = JSON.parse(localStorage.getItem("tdgame.pos") || "null"); } catch (e) {}
    if (!m || !m.key || Date.now() - m.t > 3 * 3600e3 || (pos && pos.t > m.t)) return;
    for (let n = 0; n < 60 && document.documentElement.classList.contains("auth-locked"); n++) await new Promise((r) => setTimeout(r, 500));
    if (document.documentElement.classList.contains("auth-locked") || (st && st.q)) return;
    const [kind, a, b] = String(m.key).split(":"), A = AppKit.actions;
    try {
      if (kind === "ts") { const lv = +a, k = +b; if (!(lv > 0) || !(k >= 0)) return; ui().lv = lv; curLesson = k; if (A.tab) A.tab("type"); await typesent("resume"); }
      else if (kind === "tp" && A["tp-open"] && A["tp-l"]) {
        if (A.tab) A.tab("type"); await A["tp-open"](a);
        for (let n = 0; n < 40 && !document.querySelector('[data-act="tp-l"]'); n++) await new Promise((r) => setTimeout(r, 150));
        if (document.querySelector('[data-act="tp-l"]')) A["tp-l"](String(+b));
      }
    } catch (e) {}
  }
  function saveProg() {
    markLesson();
    if (!st || !st.key || !st.q) return; const P = ui().prog || (ui().prog = {}), n = st.q.length, d = st.done || {};
    P[st.key] = { i: st.i, n, d: Array.from({ length: n }, (_, k) => d[k] || 0).join(""), b: st.best || 0, t: Date.now() };
    Core.save();
  }
  let curLesson = 0, advT = 0;
  // Bắt đầu (hoặc tiếp tục) một bài: st.q là danh sách bước cố định
  function begin(m, key, title, q, resume, extra) {
    if (m === "typesent" || m === "learn") { const d = diffFor(m); q = byDiff(q, m); if (d !== "basic") key = key + ":" + d; }
    st = Object.assign({ m, key, title, q, i: 0, ok: 0, ans: 0, combo: 0, best: 0, shown: false, res: null, val: "", chip: -1, role: -1, counted: 0, done: {}, fin: 0, t0: Date.now(), pt: 0 }, extra || {});
    const P = progOf(key);
    if (resume && P && P.n === q.length && P.i < q.length) { st.i = P.i; [...P.d].forEach((ch, k) => { if (ch !== "0") { st.done[k] = +ch; st.ans++; if (ch === "1") st.ok++; } }); st.best = P.b || 0; st.counted = st.done[st.i] ? 1 : 0; }
    else saveProg();
    if (autoOn() && q[st.i]) setTimeout(() => say(q[st.i].zh), 300);
    stepView();
  }
  async function typesent(fresh) {
    if (fresh === "start" || fresh === "resume") {
      await ready(); await load(ui().lv);
      const L = lessonsOf(ui().lv)[curLesson]; if (!L) return typesent();
      return begin("typesent", "ts:" + ui().lv + ":" + curLesson, "Bài " + (curLesson + 1), lessonSteps(L), fresh === "resume");
    }
    st = {};
    AppKit.show(crumbs("Gõ câu"), `<div class="dict"><section class="pcard tone-blue"><p class="note">Đang chuẩn bị các bài…</p></section></div>`);
    await ready(); await load(ui().lv);
    const lessons = lessonsOf(ui().lv), lv = ui().lv;
    const cards = lessons.map((L, k) => {
      const n = lessonSteps(L).length, p = progOf("ts:" + lv + ":" + k), ok = p && p.n === n, done = ok ? [...p.d].filter((c) => c !== "0").length : 0, fin = ok && p.i >= n, pct = n ? Math.round((done / n) * 100) : 0;
      return `<button type="button" class="tslesson ${fin ? "fin" : done ? "go" : ""}" data-act="st-ts-l" data-v="${k}"><b>Bài ${k + 1}</b><small>${n} bước · ${L.sents.length} câu</small><span class="stbar"><i style="width:${pct}%"></i></span><em>${fin ? "Đã xong" : done ? done + "/" + n : "Chưa học"}</em></button>`;
    }).join("");
    AppKit.show(AppKit.tab === "listen" ? [] : window.TopicLab ? [["Học qua gõ câu", "st-typesent"], ["HSK " + lv]] : crumbs("Gõ câu"), `<div class="dict"><section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${picOr("keyboard")}</span><h2>Gõ câu · HSK ${lv}</h2></header><p class="note">Mỗi bài đi từ từng từ, đến cụm, rồi cả câu. Gõ chữ Hán hoặc pinyin đều được. Chọn cấp, cách luyện và một bài.</p>${lvChips("st-lv-typesent")}
      <div class="tsmodes">${MODES.map(([k, t, d, i]) => `<button type="button" class="tsmode ${tmode() === k ? "on" : ""}" data-act="st-ts-m" data-v="${k}"><span>${ic(i)}</span><b>${t}</b><small>${d}</small></button>`).join("")}</div>
      ${lessons.length ? `<div class="tslessons">${cards}</div>` : `<p class="note">Chưa có câu cho cấp này.</p>`}</section></div>`);
  }
  // ---------- Gõ theo bộ chủ đề (js/topics.js gọi vào đây; luồng bước giống bài theo cấp) ----------
  async function topicStart(o, resume) {
    await ready(); const seen = new Set();
    const q = [].concat(...o.sents.map((s) => sentSteps({ zh: s.zh, py: usPy(s.zh), vi: s.vi, w: null }, seen)));
    begin("typesent", o.key, o.title, q, !!resume, { topic: o.topic, tname: o.tname });
  }
  // Gõ câu từ một danh sách câu tự chọn (Ôn nhiều Unit: câu ví dụ của từ vựng / ngữ pháp các Unit đã chọn)
  async function customStart(o) {
    await ready(); const seen = new Set();
    const q = [].concat(...o.sents.map((s) => sentSteps({ zh: s.zh, py: usPy(s.zh), vi: s.vi, w: null }, seen)));
    begin("typesent", o.key, o.title, q, false, { custom: o });
  }
  async function tsStat(lv) {
    await ready(); await load(lv); const ls = lessonsOf(lv); let fin = 0, done = 0, steps = 0, sents = 0, part = 0;
    ls.forEach((L, k) => { sents += L.sents.length; const p = progOf("ts:" + lv + ":" + k); if (p) { const dn = [...p.d].filter((c) => c !== "0").length; done += dn; steps += p.n; if (p.i >= p.n) fin++; else if (p.n) part += dn / p.n; } });
    return { lessons: ls.length, sents, fin, done, steps, part };
  }
  const sentLv = (zh) => { buildMap(); return Core.segment(zh).filter(hanTok).reduce((m, t) => Math.max(m, lvMap.get(t) || Math.max(1, ...[...t].map((c) => lvMap.get(c) || 1))), 1); };
  // Màn một bước dùng chung cho Gõ câu và Học
  function stepView() {
    const q = st.q, L = st.m === "learn", tone = L ? "tone-green" : "tone-blue", cr = L ? [["Từ vựng", "learn-back"], ["Học từ"]] : st.custom ? [[st.custom.back || "Ôn nhiều Unit", "tab-root"], [st.title || "Gõ câu"]] : st.topic ? [["Học qua gõ câu", "st-typesent"], [st.tname || "Chủ đề", "tp-open"], [st.title || "Bài"]] : [["Luyện nghe", "st-typesent"], [st.title || "Bài"]];
    if (st.i >= q.length) {
      if (!st.pt) st.pt = Date.now();
      if (!st.fin) {
        st.fin = 1; chime("done"); saveProg();
        if (L) { const acc = Math.round((st.ok / q.length) * 100); try { const LR = Core.S.ui.lrn || (Core.S.ui.lrn = {}), kk = lw.ctx.key || lw.ctx.title || "u"; LR[kk] = { n: ((LR[kk] && LR[kk].n) || 0) + 1, best: Math.max((LR[kk] && LR[kk].best) || 0, acc), t: Date.now() }; Core.save(); } catch (e) {} try { st.out = Core.finish("learn:" + (lw.ctx.key || lw.ctx.title || "u"), "learn", { correct: st.ok, total: q.length, quiet: true, stars: acc >= 90 ? 3 : acc >= 70 ? 2 : acc >= 40 ? 1 : 0 }); } catch (e) {} }
      }
      return AppKit.show(cr, L
        ? resultPage({ q, big: "+" + lw.words.length + " từ vựng", sub: "đã được thêm vào kho", btns: `<button type="button" class="rs-b" data-act="st-ln-mode" data-v="${lmode()}">${ic("rotate-ccw")} Làm lại</button><button type="button" class="rs-b" data-act="learn-back">${ic("arrow-left")} Về danh sách</button><button type="button" class="rs-b next" data-act="review-item">Ôn tập bằng trò chơi ${ic("chevron-right")}</button>` })
        : resultPage({ q, big: q.length + " bước", sub: "đã hoàn thành " + (st.title || "bài"), btns: st.custom ? `<button type="button" class="rs-b" data-act="st-cus-redo">${ic("rotate-ccw")} Làm lại</button><button type="button" class="rs-b" data-act="multi" data-v="${esc(st.custom.scope || "all")}">${ic("layers")} Chọn Unit khác</button><button type="button" class="rs-b" data-act="tab-root">${ic("arrow-left")} Quay lại</button>` : st.topic ? `<button type="button" class="rs-b" data-act="tp-redo">${ic("rotate-ccw")} Làm lại bài</button><button type="button" class="rs-b" data-act="tp-open">${ic("list-checks")} Chọn bài</button><button type="button" class="rs-b next" data-act="tp-next">Bài tiếp ${ic("chevron-right")}</button>` : `<button type="button" class="rs-b" data-act="st-ts-mode" data-v="${tmode()}">${ic("rotate-ccw")} Làm lại bài</button><button type="button" class="rs-b" data-act="st-typesent">${ic("list-checks")} Chọn bài</button><button type="button" class="rs-b" data-act="tab-root">${ic("arrow-left")} Về Luyện</button>` }));
    }
    const c = q[st.i], r = st.res, m = L ? lmode() : tmode(), can = !!(navigator.mediaDevices && window.MediaRecorder), pc = c.kind !== "sent", w = c.w;
    const acc = st.ans ? Math.round((st.ok / st.ans) * 100) + "%" : "—", hidden = m !== "def" && !r, nm = { word: "từ", phrase: "cụm", sent: "câu" }[c.kind];
    // So từng chữ theo vị trí sau khi bỏ dấu câu (trước đây đếm cả dấu phẩy giữa câu nên tô lệch); hiện thêm câu người học đã gõ để họ thấy chỗ sai
    const tv = [...norm(st.val)], tz = [...norm(c.zh)]; let dj = 0;
    const diff = r && !r.ok ? [...c.zh].map((ch) => (/[，。！？、；：,.!?\s]/.test(ch) ? esc(ch) : `<b class="${tv[dj++] === ch ? "ok" : "no"}">${esc(ch)}</b>`)).join("") : "";
    const mine = r && !r.ok && st.val ? (/[㐀-鿿]/.test(st.val) ? `<small class="styou">Bạn gõ: <span class="zh stdiff">${tv.map((ch, k) => `<b class="${tz[k] === ch ? "ok" : "no"}">${esc(ch)}</b>`).join("")}</span></small>` : `<small class="styou">Bạn gõ: <span>${esc(st.val)}</span></small>`) : "";
    const prompt = hidden ? `<p class="stvi">Nghe và gõ lại ${nm} bạn nghe được.</p>` : `<p class="stvi">${esc(c.vi)}</p>${c.kind === "phrase" ? `<small class="stnote">Gõ cụm tiếng Trung có nghĩa như trên</small>` : ""}${c.kind === "word" && w && w.h ? `<div class="dtags"><span class="dtag hv">Hán Việt: ${esc(w.h)}</span></div>` : ""}`;
    const blanks = pc && !hidden && !r ? `<div class="stblanks" aria-hidden="true">${tokens(c).map((t) => `<i style="--n:${Math.min(8, [...t.z].length)}"></i>`).join("")}</div>` : "";
    AppKit.show(cr, `<div class="dict tsl${tcls()}" style="${tsty()}"><section class="pcard ${tone}"><header class="pc-h"><span class="pc-i">${picOr(L ? "pen-line" : "keyboard")}</span><h2>Câu ${st.i + 1} / ${q.length}</h2><span class="tsbs">${clock()}${tools()}</span></header><div class="tsbadges"><span class="tsc a" title="Chuỗi đúng liên tiếp"><b>${st.combo}</b><small>COMBO</small></span><span class="tsc b" title="Tỉ lệ chính xác"><b>${acc}</b><small>CHÍNH XÁC</small></span></div>${chips()}${seek()}${listPanel()}
      ${prompt}${st.shown && !r ? `<small class="stnote">${esc(c.py)}</small>` : ""}${r ? "" : `<div class="sttyped" id="st-typed">${esc(st.val)}<i class="stcaret"></i></div>`}${blanks}
      ${m === "shadow" && can ? `<div class="row"><button type="button" class="${rec ? "primary recon" : "ghost"}" data-act="st-rec">${ic("mic")} ${rec ? "Dừng ghi" : "Ghi âm tôi"}</button></div>` : ""}
      ${m === "shadow" && recUrl ? `<div class="shrec"><small>Bản ghi của bạn (chỉ nằm trên máy)</small><audio controls src="${recUrl}"></audio></div>` : ""}
      <label class="pfield tsghost"><input id="st-in" class="typein" aria-label="Gõ ${nm} tiếng Trung (chữ Hán hoặc pinyin đều được)" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.val)}" ${r ? "disabled" : ""}></label>
      ${r ? `<div class="stres ${r.ok ? "ok" : "no"}"><b>${r.ok ? (r.alt ? "Cũng đúng" : "Chính xác") : "Chưa đúng"}</b>${r.alt ? `<small class="stalt">Đáp án mẫu: <span class="zh">${esc(c.zh)}</span></small>` : ""}${mine}<span class="zh stdiff">${r.ok ? esc(c.zh) : diff}</span><small>${esc(c.py)}</small>${c.kind === "sent" ? `<em>${esc(c.vi)}</em>` : ""}</div>
        ${analysis(c, pc)}` : ""}
      <div class="row">${r ? (r.ok ? `<button type="button" class="primary" data-act="st-next">${st.i + 1 >= q.length ? "Xong" : "Tiếp"}</button>` : `<button type="button" class="primary" data-act="st-redo">${ic("rotate-ccw")} Thử lại</button><button type="button" class="ghost" data-act="st-next">${st.i + 1 >= q.length ? "Xong" : "Bỏ qua"}</button>`) : `<button type="button" class="primary" data-act="st-check">Kiểm tra</button>`}</div></section>${dock()}</div>`);
    tick(); if (!r && !st.pt) { const el = document.getElementById("st-in"); focusEnd(el); requestAnimationFrame(placeGhost); }
  }
  // ---------- Học từ của một mục: từng từ của Unit, rồi cụm, rồi câu ví dụ (nút "Học" trong Unit) ----------
  let lw = null;
  const lmode = () => ui().lmode || "def";
  const lkey = () => "ln:" + (lw.ctx.key || lw.ctx.title || "u");
  // ---------- Phạm vi từ vựng: bước nào (từ, cụm, câu) cũng chỉ dùng từ người học đã học ----------
  // Một từ ghép đạt phạm vi nếu cắt được thành các từ đã học (ví dụ 你们 = 你 + 们).
  function decomp(tok, has) {
    const n = tok.length, ok = new Array(n + 1).fill(false); ok[0] = true;
    for (let i = 1; i <= n; i++) for (let j = Math.max(0, i - 6); j < i && !ok[i]; j++) if (ok[j] && has(tok.slice(j, i))) ok[i] = true;
    return ok[n];
  }
  const hanTok = (t) => /[㐀-鿿]/.test(t);
  const okSent = (zh, has) => Core.segment(zh).filter(hanTok).every((t) => decomp(t, has));
  const exMemo = new Map();
  function findEx(w, has, key) {
    const ck = key + "|" + w.z; if (exMemo.has(ck)) return exMemo.get(ck);
    let best = null;
    wall.forEach((arr) => arr.forEach((x) => { if (x.e && x.ev && x.e.includes(w.z) && x.e.length <= 20 && (!best || x.e.length < best.zh.length) && okSent(x.e, has)) best = { zh: x.e, py: x.ep || "", vi: x.ev }; }));
    exMemo.set(ck, best); return best;
  }
  // Câu cực ngắn, đúng nghĩa, dùng khi từ chưa có câu ví dụ nào nằm trong phạm vi đã học.
  const SAFE = [["你好！", "nǐ hǎo!", "Xin chào!"], ["您好！", "nín hǎo!", "Chào bạn (lịch sự)!"], ["你们好！", "nǐmen hǎo!", "Chào các bạn!"], ["老师好！", "lǎoshī hǎo!", "Chào thầy/cô!"], ["谢谢！", "xièxie!", "Cảm ơn!"], ["谢谢你！", "xièxie nǐ!", "Cảm ơn bạn!"], ["再见！", "zàijiàn!", "Tạm biệt!"], ["对不起！", "duìbuqǐ!", "Xin lỗi!"], ["没关系！", "méi guānxi!", "Không sao!"], ["我是老师。", "wǒ shì lǎoshī.", "Tôi là giáo viên."], ["你是老师。", "nǐ shì lǎoshī.", "Bạn là giáo viên."], ["我爱你。", "wǒ ài nǐ.", "Tôi yêu bạn."], ["我是学生。", "wǒ shì xuésheng.", "Tôi là học sinh."], ["你好吗？", "nǐ hǎo ma?", "Bạn khỏe không?"], ["我很好。", "wǒ hěn hǎo.", "Tôi khỏe."]];
  function safeEx(w, has) { const f = SAFE.find((x) => x[0].includes(w.z) && okSent(x[0], has)); return f ? { zh: f[0], py: f[1], vi: f[2] } : null; }
  // Câu soạn tay (data/unit-sents-h*.js): nạp lười, chỉ dùng khi qua kiểm tra phạm vi; pinyin ghép từ từ điển.
  let usP = null;
  const loadUS = () => usP || (usP = Promise.all([1, 2, 3, 4].map((n) => new Promise((r) => { const s = document.createElement("script"); s.src = "data/unit-sents-h" + n + ".js?v=27"; s.onload = s.onerror = r; document.head.appendChild(s); }))));
  const PYP = { "。": ".", "？": "?", "！": "!", "，": ",", "、": ",", "；": ";", "：": ":" };
  // Sửa pinyin cho câu có chữ đa âm mà ghép từ điển dễ sai.
  const USPYFIX = { "他长得很帅。": "tā zhǎng de hěn shuài.", "农民在种青菜。": "nóngmín zài zhòng qīngcài.", "地球在转。": "dìqiú zài zhuàn.", "请向右转。": "qǐng xiàng yòu zhuǎn.", "请把手机调成静音。": "qǐng bǎ shǒujī tiáo chéng jìngyīn.", "他教我汉语。": "tā jiāo wǒ hànyǔ.", "教练教我打网球。": "jiàoliàn jiāo wǒ dǎ wǎngqiú.", "我叔叔教数学。": "wǒ shūshu jiāo shùxué.", "他教英语。": "tā jiāo yīngyǔ.", "老师教汉语。": "lǎoshī jiāo hànyǔ.", "他的工作是教汉语。": "tā de gōngzuò shì jiāo hànyǔ.", "请批准我的假。": "qǐng pīzhǔn wǒ de jià.", "这是真的，不是假的。": "zhè shì zhēn de, bú shì jiǎ de.", "他的一生很长。": "tā de yìshēng hěn cháng.", "我想当律师。": "wǒ xiǎng dāng lǜshī.", "我为你骄傲。": "wǒ wèi nǐ jiāo'ào.", "现在去还来得及。": "xiànzài qù hái láidejí.", "他得意地笑了。": "tā déyì de xiào le.", "他比我差。": "tā bǐ wǒ chà." };
  function usPy(zh) {
    if (USPYFIX[zh]) return USPYFIX[zh];
    const o = [];
    for (let i = 0; i < zh.length;) { let k = Math.min(6, zh.length - i), w = null; for (; k > 0; k--) { w = wmap.get(zh.slice(i, i + k)); if (w && w.p) break; w = null; } if (w) { o.push(w.p); i += k; } else { const c = zh[i++]; o.push(PYP[c] ? "~" + PYP[c] : c); } }
    return o.join(" ").replace(/ ?~/g, "").replace(/\s+/g, " ").trim();
  }
  const usFor = (w, has, seenS) => (window.USENT || []).filter((x) => x[0].includes(w.z) && !seenS.has(x[0]) && okSent(x[0], has)).sort((a, b) => a[0].length - b[0].length).slice(0, 6).map((x) => ({ zh: x[0], py: usPy(x[0]), vi: x[1] }));
  function buildLearn(words, allow, key, off) {
    const has = (t) => allow.has(t), seen = new Set(), sentSeen = new Set(), out = [], gate = off ? null : has;
    words.forEach((w) => {
      if (!seen.has(w.z)) { seen.add(w.z); out.push({ kind: "word", w, zh: w.z, py: w.p, vi: cutVi(String(w.v || ""), 140) }); }
      const e = off ? (w.e ? { zh: w.e, py: w.ep || "", vi: w.ev || "" } : null) : (w.e && w.ev && okSent(w.e, has) ? { zh: w.e, py: w.ep || "", vi: w.ev } : findEx(w, has, key) || safeEx(w, has));
      const list = off ? [] : usFor(w, has, sentSeen);
      if (e && (off || list.length < 6) && !list.some((x) => x.zh === e.zh)) list.push(e);
      list.forEach((x) => { if (!sentSeen.has(x.zh)) sentSeen.add(x.zh), out.push(...sentSteps({ zh: x.zh, py: x.py, vi: x.vi, w }, seen, gate)); });
    });
    return out;
  }
  // Chữ số 一…十 và hậu tố 们 luôn được coi là đã biết (dữ liệu từ vựng không liệt kê riêng, nhưng người học nào cũng biết).
  const BASIC = [..."一二三四五六七八九十们"];
  const allowOf = (words, ctx) => new Set([...BASIC, ...(ctx && ctx.known || []), ...words.map((w) => w.z)]);
  const learnSteps = () => lw.steps || (lw.steps = buildLearn(lw.words, lw.allow, lkey()));
  // Kiểm tra phạm vi: trả về số bước và mọi từ nằm ngoài tập đã học (phải rỗng). off = true để xem số bước cũ không giới hạn.
  async function checkLearn(words, ctx, off) {
    await ready(); await loadUS(); const allow = allowOf(words, ctx), steps = buildLearn(words, allow, "chk" + (ctx && ctx.key), off), bad = new Set(), has = (t) => allow.has(t);
    steps.forEach((s) => Core.segment(s.zh).filter(hanTok).forEach((t) => { if (!decomp(t, has)) bad.add(t); }));
    return { n: steps.length, bad: [...bad], steps: steps.map((s) => s.kind[0] + ":" + s.zh) };
  }  async function learn(words, ctx) {
    if (words) lw = { words: words.filter((w) => w && w.z), ctx: ctx || {}, steps: null }; lw.allow = allowOf(lw.words, lw.ctx);
    if (!lw || !lw.words.length) return AppKit.toast("Mục này chưa có từ để học.");
    st = { m: "learn", stage: "pick" };
    await ready(); await loadUS();
    const steps = learnSteps(), n = steps.length, p = progOf(lkey()), ok = p && p.n === n, done = ok ? [...p.d].filter((c) => c !== "0").length : 0, resume = ok && p.i > 0 && p.i < n;
    AppKit.show([["Từ vựng", "learn-back"], ["Học từ"]], `<div class="dict"><section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("pen-line")}</span><h2>Học · ${esc(lw.ctx.title || "Từ vựng")}</h2></header>
      <p class="note">${lw.words.length} từ, ${n} bước. Mỗi từ của mục đi từ từng từ, đến cụm, rồi cả câu ví dụ (chữ Hán hoặc pinyin đều được).${done ? ` Bạn đã làm ${done}/${n} bước.` : ""}</p>
      <div class="tsmodes">${MODES.map(([k, t, d, i]) => `<button type="button" class="tsmode ${lmode() === k ? "on" : ""}" data-act="st-ln-set" data-v="${k}"><span>${ic(i)}</span><b>${t}</b><small>${d}</small></button>`).join("")}</div>
      <div class="row">${resume ? `<button type="button" class="primary" data-act="st-ln-go" data-v="resume">Tiếp tục từ câu ${p.i + 1}</button><button type="button" class="ghost" data-act="st-ln-go" data-v="new">Học lại từ đầu</button>` : `<button type="button" class="primary" data-act="st-ln-go" data-v="new">${ok && p.i >= n ? "Học lại" : "Bắt đầu"}</button>`}</div></section></div>`);
  }
  async function learnStart(resume) {
    await ready(); await loadUS(); const q = learnSteps();
    begin("learn", lkey(), lw.ctx.title || "Học từ", q, !!resume);
  }
  // Màn kết thúc dùng chung cho Học và Gõ câu: chúc mừng, combo, độ chính xác, thời gian và các câu nên làm lại (không hiện XP, XP vẫn được cộng ngầm)
  // Phần thưởng gộp ngay trên trang kết quả (thay cho các trang chúc mừng nối nhau): XP, vàng, chuỗi ngày, thành tựu
  function rewardChips() {
    const o = st.out; if (!o) return "";
    const c = [];
    if (o.xp) c.push(`${ic("zap")} +${o.xp} XP${o.boosted ? " (x2)" : ""}`);
    if (o.coins) c.push(`${ic("coins")} +${o.coins} vàng`);
    if (o.streakUp && o.streak) c.push(`${ic("flame")} Chuỗi ${o.streak} ngày`);
    if (o.ach && o.ach.length) c.push(`${ic("trophy")} ${o.ach.length} thành tựu mới`);
    if (o.chests && o.chests.length) c.push(`${ic("gift")} ${o.chests.length} rương`);
    return c.length ? `<div class="rs-rw">${c.map((x) => `<span>${x}</span>`).join("")}</div>` : "";
  }
  function resultPage(o) {
    const q = o.q, total = q.length, acc = total ? Math.round((st.ok / total) * 100) : 0;
    const bad = q.map((c, i) => ({ c, i })).filter((x) => (st.done || {})[x.i] === 2).filter((x, k, a) => a.findIndex((y) => y.c.zh === x.c.zh) === k);
    const list = bad.length ? `<section class="pcard tone-blue rs-side"><header class="pc-h"><span class="pc-i">${picOr("target")}</span><h2>${bad.length} câu nên gõ lại</h2></header><div class="rs-list">${bad.slice(0, 12).map((x) => `<button type="button" class="rs-it" data-act="speak" data-v="${esc(x.c.zh)}"><i>${x.i + 1}</i><span><b class="zh">${esc(x.c.zh)}</b><small>${esc(x.c.vi || "")}</small></span>${ic("volume-2")}</button>`).join("")}</div></section>` : `<section class="pcard tone-green rs-side"><header class="pc-h"><span class="pc-i">${picOr("circle-check")}</span><h2>Không sai câu nào</h2></header><p class="note">Bạn gõ đúng hết ngay lần đầu. Rất tốt!</p></section>`;
    return `<div class="dict rs"><section class="pcard tone-blue rs-main"><header class="rs-h"><h2>Chúc mừng!</h2><i class="rs-stamp">ĐÃ XONG</i></header>
      <div class="rs-row"><div class="rs-circles"><div class="rs-c a"><b>${st.best || 0}</b><small>Combo cao nhất</small></div><div class="rs-c b"><b>${acc}%</b><small>Chính xác</small></div></div>
        <div class="rs-info"><b>${esc(o.big)}</b><span>${esc(o.sub)}</span><p>${ic("clock")} ${fmt(secs())}</p>${rewardChips()}</div></div>
      <div class="rs-btns">${o.btns}</div></section>${list}</div>`;
  }
  // ---------- Nhại theo ----------
  let rec = null, recUrl = "";
  async function shadow(fresh) {
    if (fresh !== false) { await load(ui().lv); st = { m: "shadow", q: pick(8), i: 0, py: true, vi: true }; if (recUrl) { URL.revokeObjectURL(recUrl); recUrl = ""; } }
    const q = st.q;
    if (!q.length) return AppKit.show(crumbs("Nhại theo"), `<div class="dict"><section class="pcard tone-peach"><p class="note">Chưa có câu cho cấp này.</p></section></div>`);
    const c = q[st.i], can = !!(navigator.mediaDevices && window.MediaRecorder);
    AppKit.show(crumbs("Nhại theo"), `<div class="dict"><section class="pcard tone-pink"><header class="pc-h"><span class="pc-i">${picOr("mic")}</span><h2>Nhại theo · ${st.i + 1}/${q.length}</h2></header>${bar(st.i + 1, q.length)}${lvChips("st-lv-shadow")}
      <div class="shbig"><b class="zh">${esc(c.zh)}</b>${st.py ? `<span>${esc(c.py)}</span>` : ""}${st.vi ? `<em>${esc(c.vi)}</em>` : ""}</div>
      <div class="row"><button type="button" class="primary" data-act="st-say" data-v="${st.i}">${ic("volume-2")} Nghe</button>
        ${can ? `<button type="button" class="${rec ? "primary recon" : "ghost"}" data-act="st-rec">${ic("mic")} ${rec ? "Dừng ghi" : "Ghi âm tôi"}</button>` : ""}</div>
      ${recUrl ? `<div class="shrec"><small>Bản ghi của bạn (chỉ nằm trên máy)</small><audio controls src="${recUrl}"></audio></div>` : ""}
      <p class="note">Cách luyện: nghe một lần, đọc theo ngay sau đó, ghi âm lại rồi so với giọng mẫu. Có thể ẩn pinyin hoặc nghĩa để thử sức.</p>
      <div class="row"><button type="button" class="ppill ${st.py ? "on" : ""}" data-act="st-tg" data-v="py">Pinyin</button><button type="button" class="ppill ${st.vi ? "on" : ""}" data-act="st-tg" data-v="vi">Nghĩa</button></div>
      <div class="row"><button type="button" class="ghost" data-act="st-nav" data-v="-1" ${st.i ? "" : "disabled"}>${ic("chevron-left")} Trước</button><button type="button" class="primary" data-act="st-nav" data-v="1">${st.i + 1 >= q.length ? "Câu mới" : "Tiếp"} ${ic("chevron-right")}</button></div></section></div>`);
  }

  function register() {
    const A = AppKit.actions, again = () => ({ dictate, typesent: stepView, shadow, learn: stepView }[st.m] || dictate)(false);
    A["st-road"] = road; A["st-prog"] = prog;
    A["st-dictate"] = () => dictate(); A["st-typesent"] = () => (window.TopicLab ? TopicLab.home() : typesent());
    A["st-ts-mode"] = (v) => { ui().tmode = v; Core.save(); typesent("start"); };
    delete ui().n; delete ui().ln;   // bỏ tùy chọn độ dài ván cũ
    A["st-ts-m"] = (v) => { ui().tmode = v; Core.save(); typesent(); };
    A["st-ts-l"] = (v) => { curLesson = +v; const p = progOf("ts:" + ui().lv + ":" + v); typesent(p && p.i > 0 && p.i < p.n ? "resume" : "start"); };
    A["st-ln-set"] = (v) => { ui().lmode = v; Core.save(); learn(); };
    A["st-ln-go"] = (v) => learnStart(v === "resume");
    A["st-ln-mode"] = (v) => { ui().lmode = v; Core.save(); learnStart(false); };
    // Đổi chế độ ngay trong lúc học (giữ nguyên câu đang làm)
    A["st-cus-redo"] = () => { if (st && st.custom) customStart(st.custom); };
    const restart = () => { if (st.custom) return customStart(st.custom); if (st.m === "learn") learnStart(false); else if (st.topic && A["tp-redo"]) A["tp-redo"](); else typesent("start"); };
    A["st-mm"] = (v) => { if (!live()) return; const el = document.getElementById("st-in"); if (el && !el.disabled) st.val = el.value; st.mmOpen = st.mmOpen === v ? false : v; again(); };
    A["st-mset"] = (v) => { if (!live()) return; const before = diffNow(), m = st.m; st.mmOpen = false; if (m === "learn") ui().lmode = v; else ui().tmode = v; Core.save(); st.shown = false; st.val = ""; if (diffFor(m) !== before) restart(); else again(); };
    A["st-dset"] = (v) => { if (!live()) return; st.mmOpen = false; if (modeOf(st.m) !== "def") return again(); ui().diff = v; Core.save(); restart(); };
    A["st-chip"] = (v) => { st.chip = st.chip === +v ? -1 : +v; again(); }; A["st-shadow"] = () => shadow();
    A["road-go"] = (v) => { A.track(Core.S.ui.track || "std"); A.level(v); };
    ["dictate", "typesent", "shadow"].forEach((m) => { A["st-lv-" + m] = (v) => { ui().lv = +v; Core.save(); ({ dictate, typesent, shadow }[m])(); }; });
    A["st-say"] = (v) => { const c = st.q && st.q[+v]; if (c) say(c.zh); };
    A["st-hint"] = () => { st.shown = true; again(); };
    A["st-pause"] = () => { const el = document.getElementById("st-in"); if (el && !el.disabled) st.val = el.value; if (st.pt) { st.t0 += Date.now() - st.pt; st.pt = 0; } else st.pt = Date.now(); again(); };
    A["st-check"] = () => {
      const el = document.getElementById("st-in"); st.val = el ? el.value : st.val; if (!norm(st.val)) return AppKit.toast("Hãy gõ câu bạn nghe được trước đã.");
      const c = st.q[st.i], vd = verdict(st.val, c), ok = vd > 0, first = !st.counted; st.res = { ok, alt: vd === 2 };
      if (st.m === "typesent" || st.m === "learn") { (st.done || (st.done = {}))[st.i] = (st.done[st.i] || (ok ? 1 : 2)); if (!st.counted) { st.counted = 1; st.ans++; if (ok) { st.ok++; st.combo++; st.best = Math.max(st.best, st.combo); } else st.combo = 0; } } else { if (ok && !st.tried) st.ok++; if (!ok) st.tried = 1; }
      if (first || st.m === "dictate" || st.m === "shadow") chime(ok ? ((st.m === "typesent" || st.m === "learn") && st.combo >= 5 && st.combo % 5 === 0 ? "combo" : "ok") : "bad");
      if (st.m === "typesent" || st.m === "learn") saveProg();
      again();
      if (st.m === "typesent" || st.m === "learn") setTimeout(() => { if (st.q && st.q[st.i] === c && st.res) say(c.zh); }, 350);   // trả lời xong đọc lại một lần
    };
    A["st-next"] = () => { clearTimeout(advT); st.i++; st.res = null; st.val = ""; st.shown = false; st.tried = 0; st.counted = st.done && st.done[st.i] ? 1 : 0; st.chip = -1; st.role = -1; if (st.m === "typesent" || st.m === "learn") saveProg(); again(); if ((st.m === "dictate" || ((st.m === "typesent" || st.m === "learn") && autoOn())) && st.i < st.q.length) setTimeout(() => say(st.q[st.i].zh), 250); };
    A["st-tg"] = (v) => { st[v] = !st[v]; shadow(false); };
    A["st-nav"] = (v) => { const n = st.i + +v; if (n >= st.q.length) return shadow(); st.i = Math.max(0, n); if (recUrl) { URL.revokeObjectURL(recUrl); recUrl = ""; } shadow(false); };
    A["st-rec"] = async () => {
      if (rec) { rec.stop(); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks = [];
        rec = new MediaRecorder(stream);
        rec.ondataavailable = (e) => chunks.push(e.data);
        rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); rec = null; if (recUrl) URL.revokeObjectURL(recUrl); recUrl = URL.createObjectURL(new Blob(chunks, { type: chunks[0] && chunks[0].type })); again(); };
        rec.start(); again();
      } catch (e) { rec = null; AppKit.toast("Không mở được micro. Hãy cho phép dùng micro cho trang này."); }
    };
    // Phím tắt, toàn màn hình, danh sách câu, tua (Gõ câu và Học)
    const live = () => st && (st.m === "typesent" || st.m === "learn") && st.q && st.i < st.q.length && !!document.querySelector(".tsl .tsdock");
    const speakNow = () => { if (live()) say(st.q[st.i].zh); };
    const go = (n) => {
      if (!live()) return; clearTimeout(advT); n = Math.max(0, Math.min(st.q.length - 1, n));
      st.i = n; st.res = null; st.val = ""; st.shown = false; st.tried = 0; st.counted = st.done && st.done[n] ? 1 : 0; st.chip = -1; st.role = -1; st.list = false; saveProg(); again();
      if (autoOn()) setTimeout(() => say(st.q[n].zh), 250);
    };
    const redo = () => { if (!live()) return; clearTimeout(advT); st.res = null; st.val = ""; st.shown = false; st.chip = -1; st.role = -1; again(); };
    A["st-say-cur"] = speakNow; A["st-redo"] = redo;
    A["st-go"] = () => { if (live()) (st.res ? A["st-next"] : A["st-check"])(); };
    A["st-prev"] = () => go(st.i - 1); A["st-skip"] = () => go(st.i + 1); A["st-goto"] = (v) => go(+v);
    A["st-list"] = () => { if (!live()) return; st.list = !st.list; const el = document.getElementById("st-in"); if (el && !el.disabled) st.val = el.value; again(); };
    A["st-full"] = () => { const d = document, de = d.documentElement; try { if (fsOn()) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else ((de.requestFullscreen || de.webkitRequestFullscreen).call(de) || Promise.resolve()).catch(() => AppKit.toast("Trình duyệt không cho bật toàn màn hình.")); } catch (e) { AppKit.toast("Trình duyệt không hỗ trợ toàn màn hình."); } };
    const fsSync = () => document.querySelectorAll('[data-act="st-full"]').forEach((b) => { b.innerHTML = ic(fsOn() ? "minimize" : "maximize"); });
    document.addEventListener("fullscreenchange", fsSync); document.addEventListener("webkitfullscreenchange", fsSync);
    addIcons();
    A["st-set"] = settingsDialog;
    A["st-role"] = (v) => { st.role = st.role === +v ? -1 : +v; again(); };
    A["st-say-w"] = (v) => { if (lastAn && lastAn.tk[+v]) say(lastAn.tk[+v].z); };
    A["st-save"] = (v) => { const x = lastAn && lastAn.tk[+v]; if (!x) return; const s = saved(); if (s[x.z]) delete s[x.z]; else s[x.z] = 1; Core.save(); AppKit.toast(s[x.z] ? "Đã lưu từ " + x.z : "Đã bỏ lưu từ " + x.z); again(); };
    A["st-dict"] = (v) => { const x = lastAn && lastAn.tk[+v]; if (x && window.Dict && Dict.open) Dict.open(x.z); };
    document.addEventListener("keydown", (e) => { if (e.target && e.target.id === "st-in" && !e.ctrlKey && !e.altKey && !e.metaKey && (e.key.length === 1 || e.key === "Backspace") && !e.repeat && tsv("key") && !Core.S.ui.mute) keyClick(); }, true);
    // rời khỏi Gõ câu/Học thì trả tốc độ đọc về như đã chọn ở tab Cá nhân
    document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-act]"); if (b && !/^st-/.test(b.dataset.act) && window.TTS_MUL && window.TTS_MUL !== 1) window.TTS_MUL = 1; }, true);
    document.addEventListener("change", (e) => { if (e.target && e.target.classList && e.target.classList.contains("tsseek")) go(+e.target.value - 1); });
    // Ctrl, Alt, Ctrl+Alt: chạy khi nhả phím (Ctrl hoặc Alt đứng một mình, không kèm phím khác) để không đụng Ctrl+C, Alt+Tab...
    const mk = { held: new Set(), fired: false, other: false };
    const mkReset = () => { mk.held.clear(); mk.fired = false; mk.other = false; };
    document.addEventListener("keydown", (e) => {
      if (e.isComposing) return;
      if (e.key !== "Control" && e.key !== "Alt") { if (mk.held.size) mk.other = true; return; }
      if (e.getModifierState && e.getModifierState("AltGraph")) { mk.other = true; return; }
      if (e.key === "Alt" && live()) e.preventDefault();
      if (e.repeat) return;
      mk.held.add(e.key);
      if (mk.held.has("Control") && mk.held.has("Alt") && !mk.other && !mk.fired && live()) { e.preventDefault(); mk.fired = true; redo(); }
    }, true);
    document.addEventListener("keyup", (e) => {
      if (e.key !== "Control" && e.key !== "Alt") return;
      if (e.key === "Alt" && live()) e.preventDefault();
      if (mk.held.has(e.key) && mk.held.size === 1 && !mk.fired && !mk.other && live()) { mk.fired = true; if (e.key === "Control") speakNow(); else A["st-hint"](); }
      mk.held.delete(e.key); if (!mk.held.size) { mk.fired = false; mk.other = false; }
    }, true);
    document.addEventListener("pointerdown", () => { if (mk.held.size) mk.other = true; }, true);
    window.addEventListener("blur", mkReset);
    document.addEventListener("input", (e) => { if (e.target && e.target.id === "st-in") { st.val = e.target.value; const t = document.getElementById("st-typed"); if (t) { t.textContent = st.val; const i = document.createElement("i"); i.className = "stcaret"; t.appendChild(i); } } });
    ["input", "focusin", "compositionstart", "compositionupdate"].forEach((ev) => document.addEventListener(ev, (e) => { if (e.target && e.target.id === "st-in") placeGhost(); }));
    window.addEventListener("resize", placeGhost); window.addEventListener("scroll", placeGhost, true);
    // Gõ thẳng, không cần bấm vào ô: phím chữ tự chuyển vào ô nhập ẩn
    const stFocus = () => { const el = document.getElementById("st-in"); if (el && !el.disabled && document.activeElement !== el) focusEnd(el); };
    document.addEventListener("keydown", (e) => { if (live() && !e.ctrlKey && !e.altKey && !e.metaKey && e.key.length === 1 && !/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test((e.target && e.target.tagName) || "")) stFocus(); }, true);
    document.addEventListener("click", (e) => { if (e.target && e.target.closest && e.target.closest(".sttyped") && live()) stFocus(); });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing) return;
      if (e.target && e.target.id === "st-in" && !e.target.disabled) { e.preventDefault(); A["st-check"](); return; }
      const nx = document.querySelector('[data-act="st-next"]');
      if (nx && nx.offsetParent && !(e.target && /^(BUTTON|A|TEXTAREA)$/.test(e.target.tagName) && e.target !== document.body)) { e.preventDefault(); A["st-next"](); }
    });
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} setTimeout(() => { resumeAfterReload().catch(() => {}); }, 2500); });
  async function selfcheck(levels) { await ready(); const bad = [], all = []; for (const n of levels || [1, 2, 3]) { const a = await Core.ensureLevel(n); a.forEach((w) => { if (!w.e) return; sentSteps({ zh: w.e, py: w.ep || "", vi: w.ev || "" }, new Set()).forEach((x) => { if (x.kind !== "phrase") return; all.push(x); if (/ · |[-–·]|\s{2,}|[㐀-鿿]/.test(x.vi) || !x.vi.trim()) bad.push(x.zh + " = " + x.vi); }); }); } return { total: all.length, bad }; }
  async function checkLesson(lv, k) { await load(lv); const ls = lessonsOf(lv), L = ls[k]; if (!L) return { lessons: ls.length }; const st = lessonSteps(L), bad = new Set(); st.forEach((s) => Core.segment(s.zh).filter(hanTok).forEach((t) => { if (!decomp(t, (u) => (lvMap.get(u) || 99) <= lv)) bad.add(t); })); return { lessons: ls.length, n: st.length, sents: L.sents.length, bad: [...bad], first: L.sents.slice(0, 5).map((s) => s.zh) }; }
  // Ví dụ để đọc lý thuyết từ vựng: câu của chính từ, câu soạn tay (USENT) và câu của các từ khác chứa từ này; không gắn phạm vi vì chỉ để đọc.
  async function exFor(w, n) {
    await ready(); await loadUS();
    const out = [], seen = new Set(), add = (zh, py, vi) => { if (zh && vi && zh.length <= 24 && !seen.has(zh)) { seen.add(zh); out.push({ zh, py: py || usPy(zh), vi }); } };
    if (w.e) add(w.e, w.ep, w.ev);
    (window.USENT || []).filter((x) => x[0].includes(w.z)).sort((a, b) => a[0].length - b[0].length).slice(0, 6).forEach((x) => add(x[0], "", x[1]));
    if (out.length < n) wall.forEach((arr) => arr.forEach((x) => { if (out.length < 8 && x.e && x.e.includes(w.z)) add(x.e, x.ep, x.ev); }));
    const rest = out.slice(1).sort((a, b) => a.zh.length - b.zh.length);
    return (out.length ? [out[0], ...rest] : []).slice(0, n);
  }
  return { customStart, exFor, checkLesson, selfcheck, checkLearn, cards, learn, topicStart, tsStat, sentLv, ready, typesent: (f) => typesent(f), progOf, usPy: (z) => usPy(z), verdict: (v, c) => { buildMap(); return verdict(v, c); }, analyze: (c) => { buildMap(); return analyze(c); } };
})();
window.Study = Study;
