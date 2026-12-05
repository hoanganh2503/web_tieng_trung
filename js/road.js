// Tab "Lộ trình": dựng từ dữ liệu có sẵn (HSK 2.0, cấp 1→6, từng Unit, từng mục học) và tiến độ thật của học sinh.
// Không lưu danh sách bài riêng: bài nào "đã học" do AppHook.itemDone quyết định (có sao ở trò ôn tập hoặc đã bấm đọc xong).
// Chỉ ghi thêm S.ui.road = { mode, lv, goal, dpw } (chế độ xem, cấp đang xem, phút mỗi ngày, số ngày học mỗi tuần).
window.Road = (() => {
  const TR = "std";
  // ---- Cách ước tính thời gian (chỉnh ở đây) ----
  // Từ vựng, ngữ pháp tăng theo cấp (cấp cao thì từ dài, ngữ pháp khó, cần nghĩ lâu hơn). Bài khóa tính theo số dòng (đọc + nghe + đọc theo).
  const MINS = {
    vocabBase: 2, vocabPerWord: (lv) => 0.45 + 0.07 * lv,      // HSK1 ≈ 0,5 phút/từ, HSK6 ≈ 0,9 phút/từ
    grammar: (lv) => 4 + 0.8 * lv,                              // HSK1 ≈ 5 phút, HSK6 ≈ 9 phút
    readingBase: 3, readingPerLine: 0.5, readingMax: 25, example: 5, talk: 8,
    listenBase: 2, listenPerFile: 1.2, listenMin: 4, listenMax: 20, advanced: 15,
    review: 0.2,                                                // cộng thêm 20% thời gian ôn lại xen kẽ khi ước tính còn bao lâu
  };
  const EXAM = { 1: 40, 2: 55, 3: 90, 4: 105, 5: 125, 6: 140 };   // thời lượng bài thi thử HSK (phút), tính vào cuối mỗi cấp
  const GOALS = [10, 15, 20, 30, 45, 60, 90], DPW = [3, 5, 7];
  const LVC = ["green", "blue", "lemon", "peach", "pink", "lav"];  // màu pastel theo cấp
  const TYPE = { vocab: ["Từ vựng", "languages"], grammar: ["Ngữ pháp", "pen-line"], reading: ["Bài khóa", "book-open"], talk: ["Giao tiếp", "messages-square"], nghe: ["Nghe", "headphones"], sbt: ["Bài tập", "list-checks"] };
  const esc = (s) => AppKit.esc(s == null ? "" : s), ic = (n) => AppKit.ic(n);
  const SV = (d, c = "") => `<svg class="rd-i ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = { plus: SV('<path d="M12 5v14M5 12h14"/>'), minus: SV('<path d="M5 12h14"/>'), me: SV('<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'), down: SV('<path d="m6 9 6 6 6-6"/>'), srch: SV('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'), cal: SV('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'), book: SV('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7"/>'), abc: SV('<path d="M4 18 8.5 6 13 18M5.8 14h5.4M16 10h4M18 6v8"/>') };
  const st = () => { const S = Core.S; const r = S.ui.road || (S.ui.road = {}); if (r.mode !== "kn" && r.mode !== "jr") r.mode = "kn"; if (!(r.goal > 0)) r.goal = 30; if (!DPW.includes(r.dpw)) r.dpw = 5; return r; };
  const tr = { pick: false, goalEdit: false, sel: -1, q: "", ch: {} };
  const lc = (n) => LVC[(n - 1) % LVC.length];
  const fmtMin = (m) => { if (m < 90) return `${m} phút`; const h = m / 60; return (h >= 10 ? String(Math.round(h)) : String(Math.round(h * 10) / 10).replace(".", ",")) + " giờ"; };

  let cache = null;
  function mins(u, it) {
    const lv = u.level; let m = 5;
    if (it.type === "vocab") m = MINS.vocabBase + MINS.vocabPerWord(lv) * it.words.length;
    else if (it.type === "grammar") m = MINS.grammar(lv);
    else if (it.type === "reading") { const t = u.reading && u.reading.texts && u.reading.texts[it.ri]; m = t && t.lines ? Math.min(MINS.readingMax, MINS.readingBase + MINS.readingPerLine * t.lines.length) : MINS.example; }
    else if (it.type === "talk") m = MINS.talk;
    else if (it.type === "nghe") m = it.id === "n3" ? MINS.advanced : Math.max(MINS.listenMin, Math.min(MINS.listenMax, MINS.listenBase + MINS.listenPerFile * ((it.files && it.files.length) || 0)));
    return Math.max(3, Math.round(m));
  }
  function data() {
    if (cache) return cache;
    const levels = Core.TRACKS[TR].levels.map((n) => {
      const L = { n, units: [], off: !Core.unitCount(TR, n), exam: EXAM[n] || 90 };
      if (!L.off) L.units = Core.units(TR, n).map((u, ui) => ({ u, ui, L, items: Core.unitItems(u).map((it, ii) => ({ it, ii, mins: mins(u, it), done: false })) }));
      L.units.forEach((U) => { U.mins = U.items.reduce((a, x) => a + x.mins, 0); });
      return L;
    });
    return (cache = { levels });
  }
  function snap() {
    const D = data(); let next = null, ord = 0; D.left = 0; D.total = 0; D.done = 0;
    D.levels.forEach((L) => {
      L.items = 0; L.done = 0; L.mins = 0; L.minsLeft = 0; L.words = 0; L.wordsDone = 0;
      L.units.forEach((U) => {
        U.done = 0; U.ord = ord++; U.left = 0;
        U.items.forEach((x) => {
          x.done = AppHook.itemDone(U.u, x.it); L.items++; L.mins += x.mins;
          if (x.done) { U.done++; L.done++; } else { L.minsLeft += x.mins; U.left += x.mins; }
          if (x.it.type === "vocab") { L.words += x.it.words.length; if (x.done) L.wordsDone += x.it.words.length; }
          if (!x.done && !next) next = { L, U, x };
        });
        U.full = U.done === U.items.length;
      });
      L.pct = L.items ? Math.round((100 * L.done) / L.items) : 0;
      L.full = L.items > 0 && L.done === L.items;
      // Thời gian còn lại của cấp: phần chưa học + 20% ôn lại + bài thi thử cuối cấp (hết cấp thì không còn gì)
      L.left = L.full ? 0 : Math.round(L.minsLeft * (1 + MINS.review)) + (L.off ? 0 : L.exam);
      D.left += L.left; D.total += L.items; D.done += L.done;
    });
    D.pct = D.total ? Math.round((100 * D.done) / D.total) : 0;
    D.next = next; return D;
  }
  // Số ngày/tuần/ngày kết thúc dự kiến từ số phút còn lại
  const plan = (left) => {
    const r = st(); if (!left) return { days: 0, weeks: 0, date: "" };
    const sd = Math.ceil(left / r.goal), days = Math.ceil((sd * 7) / r.dpw), weeks = Math.ceil(days / 7);
    return { days: sd, weeks, date: new Date(Date.now() + days * 864e5).toLocaleDateString("vi-VN") };
  };
  const ring = (pct, size = 96, w = 10) => { const r = (size - w) / 2, c = 2 * Math.PI * r; return `<svg class="rd-ring2" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${pct}%"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${w}" class="rg-bg"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${w}" stroke-linecap="round" class="rg-fg" stroke-dasharray="${(c * pct / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" class="rg-t">${pct}%</text></svg>`; };

  // ---------- Khung chung ----------
  const head = (D, mode) => {
    const n = D.next;
    const next = n
      ? `<div class="rd-next lv-${lc(n.L.n)}"><span class="rd-nb">HSK ${n.L.n}</span><span class="rd-nt"><small>Tiếp theo · ${esc(n.U.u.label)}</small><b>${esc(n.x.it.title)}${n.x.it.sub ? " · " + esc(n.x.it.sub) : ""}</b></span><span class="rd-min">${ic("clock")} ${n.x.mins} phút</span><button type="button" class="primary" data-act="road-next">${ic("play")} Học tiếp</button></div>`
      : `<div class="rd-next"><span class="rd-nt"><small>Tiếp theo</small><b>Bạn đã đi hết lộ trình HSK hiện có</b></span></div>`;
    return `<section class="pcard tone-green rd-head"><div class="rd-hrow"><div class="rd-hring">${ring(D.pct, 84, 9)}</div><div class="rd-htx"><small>Toàn lộ trình HSK 1 → 6</small><h2>Lộ trình học</h2><span>${D.done}/${D.total} bài đã học${D.left ? " · còn khoảng " + fmtMin(D.left) : ""}</span></div>
      <div class="rd-seg" role="tablist" aria-label="Chế độ xem"><button type="button" role="tab" aria-selected="${mode === "jr"}" class="${mode === "jr" ? "on" : ""}" data-act="road-mode" data-v="jr">Hành trình</button><button type="button" role="tab" aria-selected="${mode === "kn"}" class="${mode === "kn" ? "on" : ""}" data-act="road-mode" data-v="kn">Kiến thức</button></div></div>${next}</section>`;
  };
  const viewLevel = (D) => { const r = st(); const L = D.levels.find((x) => x.n === r.lv && !x.off); return L || (D.next ? D.next.L : D.levels.filter((x) => !x.off).pop()); };

  // ---------- Chế độ Kiến thức (kiểu AIO: khung cấp độ ở trên, chỉ hiện chương đang học + mục lục chương bên phải) ----------
  // Mỗi Unit là một chương. tr.ch[cấp] = chương đang xem (mặc định chương có bài tiếp theo).
  const chOf = (D, L) => { const c = tr.ch[L.n]; if (c != null && L.units[c]) return L.units[c]; const nx = D.next; return (nx && nx.L === L ? nx.U : null) || L.units.find((U) => !U.full) || L.units[0]; };
  function knowledge(D) {
    const r = st(), L = viewLevel(D), p = plan(L.left), pa = plan(D.left), c = lc(L.n), nx = D.next, ready = L.pct >= 80;
    const chips = D.levels.map((x) => `<button type="button" class="rd-lvc ${x.n === L.n ? "on" : ""} ${x.full ? "full" : ""}" ${x.off ? "disabled" : `data-act="road-lv" data-v="${x.n}"`} title="${x.off ? "Sắp có" : x.pct + "%"}">HSK ${x.n}${x.full ? ic("check") : ""}</button>`).join("");
    const top = `<section class="pcard tone-green rd-top"><div class="rd-tl"><div class="rd-lvcs">${chips}</div>
        <div class="rd-pct"><b>${L.pct}%</b><span>chặng đường tới hết <b>HSK ${L.n}</b></span></div>
        <div class="rd-bar" role="progressbar" aria-valuenow="${L.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.max(1, L.pct)}%"></i><em class="rd-mk" style="left:80%" title="Nên thi thử từ mốc 80%"></em></div><div class="rd-barlb"><span>Kiểm tra lên cấp</span></div></div>
      <div class="rd-tr"><div class="rd-st2"><div><small>Bài đã học</small><b>${L.done}<span> / ${L.items}</span></b></div><div><small>Từ đã học</small><b>${L.wordsDone}<span> / ${L.words}</span></b></div></div>
        <div class="rd-line"><span class="rd-li">${ic("target")}</span><span class="rd-lt"><b>${r.goal} phút mỗi ngày · ${r.dpw} ngày/tuần</b><small>${L.left ? `Khoảng ${p.weeks} tuần nữa xong HSK ${L.n} (${p.date})` : `Đã học hết HSK ${L.n}`}</small></span><button type="button" class="rd-edit" data-act="road-goal-edit">${tr.goalEdit ? "Xong" : "Sửa"}</button></div>
        ${tr.goalEdit ? `<div class="rd-gedit"><div class="rd-goals">${GOALS.map((g) => `<button type="button" class="${g === r.goal ? "on" : ""}" data-act="road-goal" data-v="${g}">${g} phút</button>`).join("")}</div><div class="rd-goals">${DPW.map((d) => `<button type="button" class="${d === r.dpw ? "on" : ""}" data-act="road-dpw" data-v="${d}">${d} ngày/tuần</button>`).join("")}</div><p class="rd-fn">Đã tính ôn lại ${Math.round(MINS.review * 100)}% và bài thi thử cuối cấp (${L.exam} phút).${D.left > L.left ? ` Đến hết HSK 6: khoảng ${fmtMin(D.left)}, ${pa.weeks} tuần.` : ""}</p></div>` : ""}
        <div class="rd-line"><span class="rd-li">${ic("graduation-cap")}</span><span class="rd-lt"><b>Bài kiểm tra lên cấp</b><small>${ready ? "Sẵn sàng thi thử" : "Nên thi khi học từ 80%"} · khoảng ${L.exam} phút</small></span><button type="button" class="rd-do" data-act="thi-lv" data-v="${L.n}">Làm bài ${ic("arrow-right")}</button></div></div></section>`;
    const U = chOf(D, L), ci = L.units.indexOf(U), lk = window.Gate && Gate.unitLocked(L.n, U.ui);
    const rows = U.items.map((x) => { const t = TYPE[x.it.type] || TYPE.reading, cur = nx && nx.x === x; return `<button type="button" class="rd-ci k-${x.it.type} ${x.done ? "done" : ""} ${cur ? "now" : ""}" data-act="road-open" data-v="${L.n}:${U.ui}:${x.ii}"><span class="rd-ri">${ic(x.done ? "check" : t[1])}</span><span class="rd-rt"><small>${t[0]} · ${x.mins} phút</small><b>${esc(x.it.title)}${x.it.sub ? ` <i>${esc(x.it.sub)}</i>` : ""}</b></span>${cur ? `<em>Tiếp theo</em>` : ""}</button>`; }).join("");
    const chap = `<section class="pcard rd-ch lv-${c}"><div class="rd-chh"><span class="rd-chi">${ic("map")}</span><div class="rd-cht"><small>Chương ${ci + 1}/${L.units.length} · ${esc(U.u.label)}</small><h3>${esc(U.u.title || U.u.label)}</h3></div><div class="rd-chn"><b>${U.done}<span>/${U.items.length}</span></b><small>bài đã học</small></div></div>
        ${lk ? `<p class="note">${ic("lock")} Chương này đang khóa.</p>` : ""}<div class="rd-cis">${rows}</div>
        <div class="rd-chnav">${ci > 0 ? `<button type="button" data-act="road-ch" data-v="${L.n}:${ci - 1}">${ic("arrow-left")} Chương trước</button>` : "<span></span>"}${ci < L.units.length - 1 ? `<button type="button" data-act="road-ch" data-v="${L.n}:${ci + 1}">Chương sau ${ic("arrow-right")}</button>` : ""}</div></section>`;
    const fullN = L.units.filter((x) => x.full).length;
    const toc = `<aside class="pcard tone-peach rd-mlc"><button type="button" class="rd-mu" data-act="multi" data-v="all"><span class="rd-mui">${ic("layers")}</span><span><b>Ôn nhiều Unit</b><small>Tổng hợp: gõ câu hoặc minigame</small></span>${ic("chevron-right")}</button><div class="rd-mlh"><h3>Mục lục HSK ${L.n}.</h3><small>Xong ${fullN}/${L.units.length} chương</small></div><div class="rd-mll">${L.units.map((X, i) => `<button type="button" class="rd-mi ${X === U ? "on" : ""} ${X.full ? "full" : ""} ${nx && nx.U === X ? "cur" : ""}" data-act="road-ch" data-v="${L.n}:${i}"><span class="rd-mit"><small>Chương ${i + 1}</small><b>${esc(X.u.title || X.u.label)}</b></span><em>${X.full ? ic("check") : `${X.done}/${X.items.length}`}</em></button>`).join("")}</div></aside>`;
    return `<div class="rd-kn2">${top}<div class="rd-main">${chap}${toc}</div></div>`;
  }

  // ---------- Chế độ Hành trình ----------
  const COLS = 5, DX = 190, DY = 175, PAD = 130;
  let nd0 = [];
  function layout(D) {
    const nodes = [];
    D.levels.forEach((L) => { if (L.off) return; nodes.push({ k: "lv", L }); L.units.forEach((U) => nodes.push({ k: "u", L, U })); nodes.push({ k: "ex", L }); });
    nodes.forEach((nd, i) => { const row = Math.floor(i / COLS), c = i % COLS, col = row % 2 ? COLS - 1 - c : c; nd.i = i; nd.x = PAD + col * DX + (nd.k === "u" ? Math.sin(i * 1.7) * 14 : 0); nd.y = PAD + row * DY + Math.cos(i * 1.3) * 16; nd.done = nd.k === "lv" ? nd.L.done > 0 || nd.L.full : nd.k === "ex" ? false : nd.U.full; });
    const nx = D.next; nd0 = nodes; nodes.cur = nx ? nodes.findIndex((n) => n.k === "u" && n.U === nx.U) : nodes.length - 1;
    return nodes;
  }
  const curve = (p) => {
    if (p.length < 2) return "";
    let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
    for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c, t = 0.18; d += `C${(b.x + (c.x - a.x) * t).toFixed(1)} ${(b.y + (c.y - a.y) * t).toFixed(1)} ${(c.x - (e.x - b.x) * t).toFixed(1)} ${(c.y - (e.y - b.y) * t).toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`; }
    return d;
  };
  const cut = (s, n) => { const a = [...String(s || "")]; return a.length > n ? a.slice(0, n - 1).join("") + "…" : a.join(""); };
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
  function journey(D) {
    const nodes = layout(D), cur = nodes.cur;
    // ph20: vị trí nút đặt ở <g> bọc ngoài. Trước đây translate nằm ngay trên <g class="rd-n lv ...">, mà style.css có .lv:hover { transform: translateY(-2px) } nên CSS đè mất translate, nút nhảy về góc rồi quay lại → rung liên tục khi rê chuột vào cờ HSK.
    const svgNodes = nodes.map((n) => `<g transform="translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})">${nodeSvg(n)}</g>`).join("");
    function nodeSvg(n) {
      const isCur = n.i === cur, cls = `rd-n ${n.k} lv-${lc(n.L.n)} ${n.done ? "done" : ""} ${n.k === "u" && n.U.full ? "full" : ""} ${isCur ? "cur" : ""}`;
      const pos = "";
      if (n.k === "lv") return `<g class="${cls}" data-i="${n.i}" ${pos}><rect class="rd-c" x="-62" y="-24" width="124" height="48" rx="24"/><path class="rd-fl" d="M-44 12V-12M-44-12h15l-3.5 5.5 3.5 5.5h-15"/><text class="rd-lvt" x="6" y="6">HSK ${n.L.n}</text><text class="rd-lb s" y="46">${n.L.done}/${n.L.items} bài</text></g>`;
      if (n.k === "ex") return `<g class="${cls}" data-i="${n.i}" ${pos}><circle class="rd-c" r="28"/><path class="rd-tp" d="M-9-12h18v8a9 9 0 0 1-18 0zM-9-8h-5c0 5 2 7 5 7.5M9-8h5c0 5-2 7-5 7.5M0 5v6M-6 12h12"/><text class="rd-lb b" y="50">Thi thử HSK ${n.L.n}</text></g>`;
      const r = 26, U = n.U, circ = 2 * Math.PI * (r + 6), arc = (circ * U.done) / U.items.length;
      const inner = U.full ? `<path class="rd-tk" d="m-9 0 6 6 12-13"/>` : `<text class="rd-num" y="6">${esc(U.u.label.replace("Unit ", ""))}</text>`;
      const prog = !U.full && U.done ? `<circle class="rd-arc" r="${r + 6}" stroke-dasharray="${arc.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90)"/>` : "";
      return `<g class="${cls}" data-i="${n.i}" ${pos}>${isCur ? `<circle class="rd-ring" r="${r + 12}"/>` : ""}<circle class="rd-c" r="${r}"/>${prog}${inner}${isCur ? `<g class="rd-pin" transform="translate(0 ${-r - 16})"><rect x="-36" y="-12" width="72" height="23" rx="11.5"/><text y="4">Bạn ở đây</text></g>` : ""}<text class="rd-lb b" y="48">${esc(U.u.label)}</text><text class="rd-lb s" y="66">${esc(cut(U.u.title, 13))}</text></g>`;
    }
    const done = nodes.slice(0, Math.max(1, cur + 1));
    const svg = `<svg class="rd-svg" role="img" aria-label="Bản đồ lộ trình học"><g id="rd-g"><path class="rd-road0" d="${curve(nodes)}"/><path class="rd-road" d="${curve(nodes)}"/><path class="rd-road2" d="${curve(nodes)}"/><path class="rd-trail" d="${curve(done)}"/>${svgNodes}</g></svg>`;
    const side = `<aside class="rd-side pcard tone-lemon"><h3>Lộ trình HSK 1 → 6</h3>${D.levels.map((L) => `<button type="button" class="rd-lvrow lv-${lc(L.n)} ${D.next && D.next.L === L ? "now" : ""}" ${L.off ? "disabled" : `data-act="road-focus" data-v="${L.n}"`}><span class="rd-lvn">${L.n}</span><span class="rd-lvt2"><b>HSK ${L.n}</b><small>${L.off ? "Sắp có" : `Đã nắm ${L.done}/${L.items} bài`}</small><i class="rd-mini"><u style="width:${L.pct}%"></u></i></span><span class="rd-lvp">${L.off ? "" : L.pct + "%"}</span></button>`).join("")}</aside>`;
    return `<div class="rd-jr"><section class="rd-mapbox"><div class="rd-map" id="rd-map" tabindex="0" aria-label="Bản đồ: kéo để di chuyển, lăn chuột để thu phóng">${svg}
      <label class="rd-find rd-ctl">${I.srch}<input id="rd-q" type="search" autocomplete="off" placeholder="Tìm Unit hoặc từ trên bản đồ" value="${esc(tr.q)}" aria-label="Tìm trên bản đồ"><small id="rd-qn"></small></label>
      <div class="rd-zoom rd-ctl"><button type="button" data-act="road-zoom" data-v="1" aria-label="Phóng to">${I.plus}</button><button type="button" data-act="road-zoom" data-v="-1" aria-label="Thu nhỏ">${I.minus}</button><button type="button" data-act="road-me" aria-label="Về vị trí của tôi" title="Vị trí của tôi">${I.me}</button></div>
      <div class="rd-pop" id="rd-pop" hidden></div></div></section>${side}</div>`;
  }

  let api = null;
  function bindMap() {
    const box = document.getElementById("rd-map"), g = document.getElementById("rd-g"); if (!box || !g) return;
    const nodes = nd0, V = { x: 0, y: 0, k: 0.9 }, K0 = 0.3, K1 = 2.4;
    let raf = 0, tw = 0;
    const apply = () => { g.setAttribute("transform", `translate(${V.x.toFixed(1)} ${V.y.toFixed(1)}) scale(${V.k.toFixed(3)})`); };
    const clamp = (k) => Math.max(K0, Math.min(K1, k));
    const zoomAt = (k2, cx, cy) => { k2 = clamp(k2); V.x = cx - ((cx - V.x) * k2) / V.k; V.y = cy - ((cy - V.y) * k2) / V.k; V.k = k2; apply(); };
    const size = () => { const r = box.getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, t: r.top }; };
    const glide = (x, y, k) => {
      cancelAnimationFrame(tw); const a = { ...V }, t0 = performance.now(), D = 320;
      const stp = (t) => { const p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 3); V.x = a.x + (x - a.x) * e; V.y = a.y + (y - a.y) * e; V.k = a.k + (k - a.k) * e; apply(); if (p < 1) tw = requestAnimationFrame(stp); };
      tw = requestAnimationFrame(stp);
    };
    const focus = (i, k, anim) => { const n = nodes[i]; if (!n) return; const s = size(); k = clamp(k || Math.max(V.k, 0.9)); const x = s.w / 2 - n.x * k, y = s.h * 0.45 - n.y * k; if (anim) glide(x, y, k); else { V.x = x; V.y = y; V.k = k; apply(); } };
    const pop = document.getElementById("rd-pop");
    const select = (i) => {
      const n = nodes[i]; if (!n) return; tr.sel = i; box.querySelectorAll(".rd-n.sel").forEach((e) => e.classList.remove("sel")); const el = box.querySelector(`.rd-n[data-i="${i}"]`); if (el) el.classList.add("sel");
      let h;
      if (n.k === "lv") h = `<b>HSK ${n.L.n}</b><span>${n.L.done}/${n.L.items} bài · ${n.L.pct}% · ${n.L.units.length} Unit</span>`;
      else if (n.k === "ex") h = `<b>Thi thử HSK ${n.L.n}</b><span>Khoảng ${n.L.exam} phút · nên thi khi đã học từ 80% (hiện ${n.L.pct}%)</span><div class="rd-pa"><button type="button" class="primary" data-act="thi-lv" data-v="${n.L.n}">Làm bài thi thử</button></div>`;
      else { const U = n.U, first = U.items.find((x) => !x.done) || U.items[0]; h = `<b>${esc(U.u.label)}${U.u.title ? " · " + esc(U.u.title) : ""}</b><span>HSK ${n.L.n} · ${U.done}/${U.items.length} bài · khoảng ${U.mins} phút</span><div class="rd-pa"><button type="button" class="primary" data-act="road-open" data-v="${n.L.n}:${U.ui}:${U.items.indexOf(first)}">${U.full ? "Ôn lại" : U.done ? "Học tiếp" : "Bắt đầu"}</button><button type="button" data-act="road-open" data-v="${n.L.n}:${U.ui}:-1">Xem Unit</button></div>`; }
      pop.innerHTML = `${h}<button type="button" class="rd-x" data-act="road-close" aria-label="Đóng">×</button>`; pop.hidden = false;
    };
    const hide = () => { pop.hidden = true; tr.sel = -1; box.querySelectorAll(".rd-n.sel").forEach((e) => e.classList.remove("sel")); };
    api = { focus, select, hide, me: () => { focus(nodes.cur, 1, true); }, zoom: (d) => { const s = size(); const k = clamp(V.k * (d > 0 ? 1.3 : 1 / 1.3)); cancelAnimationFrame(tw); zoomAt(k, s.w / 2, s.h / 2); }, levelFocus: (n) => { const i = nodes.findIndex((x) => x.k === "lv" && x.L.n === n); focus(i, 0.9, true); } };
    const idx = nodes.map((n) => n.k === "u" ? norm([n.U.u.label, n.U.u.title, "hsk" + n.L.n, ...n.U.u.words.map((w) => w.z + " " + (w.p || "") + " " + (w.sv || w.v || ""))].join(" ")) : norm("hsk " + n.L.n + " hsk" + n.L.n + (n.k === "ex" ? " thi" : "")));
    const qi = document.getElementById("rd-q"), qn = document.getElementById("rd-qn"); let hits = [], hp = 0, qt = 0;
    const run = (go) => {
      const q = norm(qi.value).trim(); tr.q = qi.value; box.querySelectorAll(".rd-n.hit").forEach((e) => e.classList.remove("hit"));
      hits = q ? nodes.filter((n, i) => idx[i].includes(q)).map((n) => n.i) : []; hp = go ? hp : 0;
      hits.forEach((i) => { const el = box.querySelector(`.rd-n[data-i="${i}"]`); if (el) el.classList.add("hit"); });
      qn.textContent = q ? String(hits.length) : "";
      if (hits.length && go) focus(hits[hp % hits.length], 1, true);
    };
    qi.addEventListener("input", () => { clearTimeout(qt); qt = setTimeout(() => { run(false); if (hits.length) { hp = 0; focus(hits[0], 1, true); } }, 180); });
    qi.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); hp = hits.length ? (hp + 1) % hits.length : 0; run(true); } });
    if (tr.q) run(false);
    const pts = new Map(); let down = null, last = null;
    box.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".rd-ctl,.rd-pop") || (e.pointerType === "mouse" && e.button !== 0)) return;
      cancelAnimationFrame(tw); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) down = { x: e.clientX, y: e.clientY, vx: V.x, vy: V.y, node: e.target.closest(".rd-n"), moved: false };
      else { if (down) down.moved = true; const [a, b] = [...pts.values()]; last = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
    });
    box.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size >= 2 && last) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, s = size();
        V.x += mx - last.mx; V.y += my - last.my; zoomAt(V.k * (d / last.d), mx - s.l, my - s.t); last = { d, mx, my }; return;
      }
      if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) > 6) { down.moved = true; try { box.setPointerCapture(e.pointerId); } catch (x) {} box.classList.add("grab"); }
      if (down.moved) { V.x = down.vx + dx; V.y = down.vy + dy; if (!raf) raf = requestAnimationFrame(() => { raf = 0; apply(); }); }
    });
    const up = (e) => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (pts.size === 0) { if (down && !down.moved && e.type === "pointerup") { if (down.node) select(+down.node.dataset.i); else hide(); } down = null; last = null; box.classList.remove("grab"); }
      else if (pts.size === 1) { const p = [...pts.values()][0]; down = { x: p.x, y: p.y, vx: V.x, vy: V.y, node: null, moved: true }; last = null; }
    };
    box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
    box.addEventListener("wheel", (e) => {
      e.preventDefault(); cancelAnimationFrame(tw); const s = size();
      // Chụm hai ngón trên touchpad (ctrl) hoặc lăn chuột: thu phóng. Vuốt hai ngón trên touchpad (số lẻ, nhỏ, hoặc có trượt ngang) hoặc giữ Shift: kéo bản đồ.
      const pad = e.deltaMode === 0 && !e.ctrlKey && (e.deltaX !== 0 || Math.abs(e.deltaY) < 60 || !Number.isInteger(e.deltaY));
      if (e.ctrlKey || (!pad && !e.shiftKey)) zoomAt(V.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX - s.l, e.clientY - s.t);
      else { V.x -= e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; V.y -= e.shiftKey && !e.deltaX ? 0 : e.deltaY; apply(); }
    }, { passive: false });
    box.addEventListener("keydown", (e) => { if (e.target.id === "rd-q") return; const m = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (m) { e.preventDefault(); V.x += m[0]; V.y += m[1]; apply(); } else if (e.key === "+" || e.key === "=") api.zoom(1); else if (e.key === "-") api.zoom(-1); });
    requestAnimationFrame(() => { const s = size(); V.k = s.w < 520 ? 0.75 : 0.95; focus(nodes.cur, V.k, false); });
  }

  function view() {
    const r = st(), D = snap(); api = null;
    if (!r.lv && D.next) r.lv = D.next.L.n;
    AppKit.show([], `<div class="road">${head(D, r.mode)}${r.mode === "jr" ? journey(D) : knowledge(D)}</div>`);
    if (r.mode === "jr") bindMap();
  }
  function register() {
    const ac = AppKit.actions, save = () => Core.save();
    ac["road-mode"] = (v) => { st().mode = v; save(); view(); };
    ac["road-pick"] = () => { tr.pick = !tr.pick; view(); };
    ac["road-lv"] = (v) => { st().lv = +v; tr.pick = false; save(); view(); };
    ac["road-goal-edit"] = () => { tr.goalEdit = !tr.goalEdit; view(); };
    ac["road-goal"] = (v) => { st().goal = +v; save(); view(); };
    ac["road-dpw"] = (v) => { st().dpw = +v; save(); view(); };
    ac["road-next"] = ()   /* trước tên road-go trùng với learn.js nên nút Học tiếp mở nhầm "HSK NaN" */ => { const n = snap().next; if (n) (AppHook.openRoad || AppHook.openAt)(TR, n.L.n, n.U.ui, n.x.ii); };
    ac["road-open"] = (v) => { const [lv, ui, ii] = String(v).split(":").map(Number); (AppHook.openRoad || AppHook.openAt)(TR, lv, ui, ii < 0 ? null : ii); };
    ac["road-focus"] = (v) => { if (api) api.levelFocus(+v); };
    ac["road-me"] = () => { if (api) api.me(); };
    ac["road-zoom"] = (v) => { if (api) api.zoom(+v); };
    ac["road-close"] = () => { if (api) api.hide(); };
    ac["road-home"] = () => { const r = st(); r.mode = "kn"; delete r.lv; save(); AppKit.actions.tab("path"); };
    ac["road-ch"] = (v) => { const [lv, ci] = String(v).split(":").map(Number); tr.ch[lv] = ci; const r = st(); r.lv = lv; r.mode = "kn"; save(); if (AppKit.tab !== "path") { AppKit.actions.tab("path"); return; } view(); const el = document.querySelector(".rd-ch"); if (el && innerWidth < 900) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
  }
  // Lối tắt Lộ trình ở Trang chủ (kiểu AIO): % cấp đang học, thanh tới mốc Kiểm tra lên cấp, số bài/từ, danh sách Unit cuộn
  function card() {
    try {
      const D = snap(), L = (D.next && D.next.L) || D.levels.filter((x) => !x.off).pop(); if (!L) return "";
      const nx = D.next;
      const units = L.units.map((U, i) => `<button type="button" class="hrd-u ${U.full ? "full" : ""} ${nx && nx.U === U ? "cur" : ""}" data-act="road-ch" data-v="${L.n}:${i}"><span class="hrd-ut"><small>Chương ${i + 1}</small><b>${esc(U.u.title || U.u.label)}</b></span><em>${U.full ? ic("check") : `${U.done}/${U.items.length}`}</em></button>`).join("");
      return `<section class="pcard tone-green hroad"><div class="dph"><span class="dpic">${ic("map")}</span><h3>Lộ trình.</h3><button type="button" class="dopen" data-act="road-home">Mở ${ic("arrow-right")}</button></div>
        <div class="hrd-pct"><b>${L.pct}%</b><span>chặng đường tới hết <b>HSK ${L.n}</b></span></div>
        <div class="hrd-bar"><i style="width:${Math.max(2, L.pct)}%"></i><em style="left:80%"></em></div><div class="hrd-blb"><span>Kiểm tra lên cấp</span></div>
        <div class="hrd-st"><div><small>Bài đã học</small><b>${L.done}/${L.items}</b></div><div><small>Từ đã học</small><b>${L.wordsDone}/${L.words}</b></div></div>
        <div class="hrd-list">${units}</div>
        <button type="button" class="hrd-exam" data-act="thi-lv" data-v="${L.n}">${ic("graduation-cap")} Kiểm tra lên cấp</button></section>`;
    } catch (e) { return ""; }
  }
  register();
  return { view, card };
})();
