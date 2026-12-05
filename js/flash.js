// Luyện từ vựng (trước đây là Flashcard): mục riêng trên menu.
// Trang chính: thẻ Bộ từ của bản thân, biểu đồ Kho lặp lại ngắt quãng theo 5 cấp, thẻ Hôm nay cần ôn, bảng danh sách từ.
// Khi ôn có hai cách: Ôn nhanh (thẻ lật 3D, đặt câu với từ, 4 mức nhớ) và Ôn tập sâu (xem nghĩa và câu ví dụ bị đục lỗ, gõ lại từ bằng chữ Hán hoặc pinyin).
// Dùng chung lịch ôn ngắt quãng với Ôn từ đến hạn (Core.S.mem: b = hộp 1..5, tức "Cấp" nhớ; d = ngày ôn kế tiếp).
// Câu tự đặt lưu ở Core.S.ui.mysent (khóa = w.k). Bộ từ riêng dùng chung với js/vocab.js (Core.S.ui.vocab.sets).
const Flash = (() => {
  // Icon nét (Lucide, ISC) mà bộ icon chung js/icons.js chưa có: chỉ thêm cái nào còn thiếu
  (() => {
    const I = { "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>', "chevron-left": '<path d="m15 18-6-6 6-6"/>', "chevron-up": '<path d="m18 15-6-6-6 6"/>', "chevron-down": '<path d="m6 9 6 6 6-6"/>', "chevrons-up-down": '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>', info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>', list: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>', plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', "sliders-horizontal": '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>', sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4M22 5h-4M4 17v2M5 18H3"/>' };
    const put = () => { const miss = Object.keys(I).filter((k) => !document.getElementById("i-" + k)); if (!miss.length) return; const d = document.createElement("div"); d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="0" height="0">${miss.map((k) => `<symbol id="i-${k}" viewBox="0 0 24 24">${I[k]}</symbol>`).join("")}</svg>`; document.body.prepend(d); };
    if (document.body) put(); else document.addEventListener("DOMContentLoaded", put);
  })();
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ui = () => { const u = Core.S.ui; const f = u.flash || (u.flash = {}); if (!f.dir) f.dir = "zh"; if (!f.n) f.n = 20; if (f.auto == null) f.auto = true; if (!f.mode) f.mode = "quick"; return f; };
  const sents = () => Core.S.ui.mysent || (Core.S.ui.mysent = {});
  const GAPS = [0, 1, 3, 7, 14, 30];
  const day = (n) => Core.dayStr(new Date(Date.now() + n * 864e5));
  const box = (w) => { const m = Core.S.mem[w.k]; return m ? m.b : 0; };
  const gapTxt = (n) => (n <= 0 ? "Ôn lại ngay" : n === 7 ? "1 tuần" : n === 14 ? "2 tuần" : n === 30 ? "1 tháng" : n + " ngày");
  const GRADES = [
    { k: 0, t: "Quên rồi", c: "g0", gap: () => 0 },
    { k: 1, t: "Mơ hồ", c: "g1", gap: () => 1 },
    { k: 2, t: "Đã nhớ", c: "g2", gap: (b) => GAPS[Math.min(5, b + 1)] },
    { k: 3, t: "Quá dễ", c: "g3", gap: (b) => GAPS[Math.min(5, b + 2)] },
  ];
  // Chấm điểm giống hệt Ôn từ đến hạn (js/review.js) để hai nơi dùng chung một lịch ôn
  function grade(w, g) {
    const S = Core.S;
    if (g === 0) Core.record(w, false);
    else if (g === 1) { const m = S.mem[w.k] || { b: 1, w: 0 }; m.d = day(1); S.mem[w.k] = m; Core.save(); }
    else if (g === 2) Core.record(w, true);
    else { Core.record(w, true); const m = S.mem[w.k]; if (m) { m.b = Math.min(5, m.b + 1); m.d = day(GAPS[m.b]); Core.save(); } }
    ui().revDay = Core.dayStr(); Core.save();
  }
  const bars = (k) => `<span class="otbars" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i class="${i <= k ? "on" : ""}"></i>`).join("")}</span>`;
  const gradeBtns = (b, act, on, rec) => GRADES.map((g) => `<button type="button" class="otg ${g.c}${rec === g.k ? " otrec" : ""}" data-act="${act}" data-v="${g.k}" ${on ? "" : 'tabindex="-1"'}><kbd>${g.k + 1}</kbd><span><b>${g.t}</b><small>${gapTxt(g.gap(b))}</small></span>${bars(g.k)}</button>`).join("");
  const DIRS = [["zh", "Trung → Việt", "Nhìn chữ Hán, nhớ nghĩa"], ["vi", "Việt → Trung", "Nhìn nghĩa, nhớ chữ Hán"], ["ear", "Nghe → nghĩa", "Chỉ nghe âm, đoán từ"], ["mix", "Trộn", "Mỗi thẻ một kiểu"]];
  const say = (z) => { try { Core.speak(z); } catch (e) {} };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Chọn thẻ từ một bộ lớn: ưu tiên từ đến hạn, rồi từ chưa gặp và từ hộp thấp; xáo trộn cho đỡ nhàm
  function pickN(ws, n) {
    const t = Core.dayStr(), due = [], rest = [];
    ws.forEach((w) => { const m = Core.S.mem[w.k]; (m && m.d && m.d <= t ? due : rest).push(w); });
    rest.sort((a, b) => box(a) - box(b) || (a.lvl || 1) - (b.lvl || 1));
    return shuffle(due.concat(rest).slice(0, n));
  }
  const hasVoc = () => typeof Voc !== "undefined";
  const learnedN = (ws) => ws.filter((w) => box(w) >= 3).length;
  const pct = (ws) => (ws.length ? Math.round((learnedN(ws) / ws.length) * 100) : 0);
  const bar = (p) => `<span class="vcbar"><i style="width:${p}%"></i></span>`;
  const mean = (w) => esc(w.sv || w.v || "");

  // ---------- Dữ liệu cho trang chính ----------
  let byK = null, byZ = null;
  function maps() {
    if (byK) return;
    byK = {}; byZ = new Map();
    for (let i = 1; i <= 7; i++) ((hasVoc() && Voc.words("l:" + i)) || []).forEach((w) => { if (!byK[w.k]) byK[w.k] = w; if (!byZ.has(w.z)) byZ.set(w.z, w); });
  }
  const sets = () => ((Core.S.ui.vocab && Core.S.ui.vocab.sets) || []);
  // Từ trong kho ôn: mọi từ đã có lịch ôn (đã học ở bài, ôn thẻ, hay tự thêm)
  const kho = () => Object.keys(Core.S.mem).map((k) => byK[k]).filter(Boolean);
  // Bộ từ của bản thân: gộp mọi bộ riêng (kể cả "Từ đã lưu" khi tra nhanh), mỗi từ một lần
  function mine(setId) {
    const seen = new Set(), out = [];
    sets().filter((s) => !setId || s.id === setId).forEach((s) => (s.zs || []).forEach((z) => { const w = byZ.get(z); if (w && !seen.has(w.k)) { seen.add(w.k); out.push(w); } }));
    return out;
  }
  const srcOf = (w) => { const s = sets().filter((x) => (x.zs || []).includes(w.z)).map((x) => x.title); return s.length ? s.join(", ") : "HSK " + (w.lvl || 1); };
  const typeTag = (w) => (w.t ? `<span class="ottype">${esc(w.t)}</span>` : "");
  const lvTag = (w) => { const b = box(w); return b ? `<span class="otlv l${b}"><i></i>Cấp ${b}</span>` : `<span class="otlv l0"><i></i>Chưa ôn</span>`; };

  // ---------- Trang chính ----------
  let prevI = 0, prevShow = false, page = 0, formOpen = "";
  async function home() {
    AppKit.show([], `<div class="dict fc"><p class="note">Đang tải từ vựng…</p></div>`);
    try { if (hasVoc()) await Voc.ready(); } catch (e) {}
    byK = null; maps();
    const f = ui(), view = f.view === "sug" ? "sug" : "mine";
    // Thanh tiêu đề giống Luyện ngữ pháp: chip mô tả, hàng HSK 1–6 (lọc danh sách từ), thanh đã thuộc, nút Ôn nhiều Unit
    const hv = +f.hsk || 0, lw = hv ? (Voc.words("l:" + hv) || []) : [1, 2, 3, 4, 5, 6].reduce((a, i) => a.concat(Voc.words("l:" + i) || []), []), ln = learnedN(lw), lp = lw.length ? Math.round((ln / lw.length) * 100) : 0;
    const head = `<section class="pcard tone-lav ly-hero fc-hero"><div class="ly-hh"><span class="ly-hi">${picOr("layers")}</span><div><h1>Luyện từ vựng</h1><span class="ly-cnt">${ln}/${lw.length} từ ${hv ? "HSK " + hv : "HSK 1–6"} đã thuộc</span></div>
      <div class="ottabs" role="tablist"><button type="button" role="tab" aria-selected="${view === "mine"}" class="${view === "mine" ? "on" : ""}" data-act="fc-view" data-v="mine">${ic("bookmark")} Từ vựng của tôi</button><button type="button" role="tab" aria-selected="${view === "sug"}" class="${view === "sug" ? "on" : ""}" data-act="fc-view" data-v="sug">${ic("list")} Bộ thẻ đề xuất</button></div></div>
      <div class="ly-pills"><span>${ic("layers")} Thẻ lật, nhắc ôn đúng lúc</span><span>${ic("keyboard")} Gõ câu với từ mới</span><span>${ic("gamepad-2")} Minigame theo Unit</span></div>
      <div class="idtabs" role="group" aria-label="Chọn cấp HSK"><button type="button" class="ppill ${!hv ? "on" : ""}" data-act="fc-hsk" data-v="0">Tất cả</button>${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" class="ppill ${hv === n ? "on" : ""}" data-act="fc-hsk" data-v="${n}">HSK ${n}</button>`).join("")}</div>
      <div class="glsum"><div class="stbar"><i style="width:${lp}%"></i></div><small>Đã thuộc ${ln}/${lw.length}</small><button type="button" class="ghost" data-act="multi" data-v="vocab">${ic("layers")} Ôn nhiều Unit</button></div></section>`;
    AppKit.show([], `<div class="dict fc ot">${head}${view === "sug" ? suggest() : dashboard()}</div>`);
    const inp = document.getElementById("ot-q"); if (inp) inp.addEventListener("input", () => { ui().q = inp.value; page = 0; const t = document.getElementById("ot-table"); if (t) t.outerHTML = table(); });
    const add = document.getElementById("ot-add-q"); if (add) { add.addEventListener("input", () => { const r = document.getElementById("ot-add-res"); if (r) r.innerHTML = addResults(add.value); }); if (formOpen === "word") add.focus(); }
  }

  function dashboard() {
    const M = mine(), mL = learnedN(M), mP = M.length ? Math.round((mL / M.length) * 100) : 0;
    const K = kho(), cnt = [1, 2, 3, 4, 5].map((b) => K.filter((w) => box(w) === b).length), mx = Math.max(1, ...cnt);
    const due = Core.dueWords(9999), n = due.length;
    const ring = `<span class="otring" style="--p:${mP}"><b>${mP}%</b><small>đã thuộc</small></span>`;
    const c1 = `<section class="pcard otc otmine"><header class="otch"><h3>Bộ từ của bản thân</h3><span class="otbig sm"><b>${M.length}</b> từ</span></header>
      <div class="otmine-in">${ring}<div class="otstat"><div><b>${M.length - mL}</b><small>Chưa thuộc</small></div><div class="ok"><b>${mL}</b><small>Đã thuộc</small></div></div></div>
      <button type="button" class="ghost otwide" data-act="fc-form" data-v="word">${ic("sparkles")} Tạo từ vựng</button></section>`;
    const c2 = `<section class="pcard otc otkho"><header class="otch"><h3>Kho từ vựng lặp lại ngắt quãng</h3></header><span class="otbig"><b>${K.length}</b> từ</span>
      <div class="otchart" role="img" aria-label="Số từ theo cấp nhớ: ${cnt.map((c, i) => `Cấp ${i + 1}: ${c}`).join(", ")}">${cnt.map((c, i) => `<button type="button" class="otcol c${i + 1}" data-act="fc-lv" data-v="${i + 1}" title="Xem các từ Cấp ${i + 1}"><b>${c}</b><i style="height:${18 + Math.round((c / mx) * 82)}%"><small>Cấp ${i + 1}</small></i></button>`).join("")}</div>
      <p class="otnote">Cấp càng cao, từ càng lâu mới phải ôn lại (Cấp 1: 1 ngày → Cấp 5: 1 tháng).</p></section>`;
    if (prevI >= n) { prevI = 0; prevShow = false; }
    const w = due[prevI], b = w ? box(w) || 1 : 1;
    const prev = w ? `<div class="otprev"><div class="otpw"><div class="otpz"><b class="zh">${esc(w.z)}</b><button type="button" class="otspk" data-act="fc-sayz" data-v="${esc(w.z)}" aria-label="Nghe">${ic("volume-2")}</button><span class="otpill">HSK ${w.lvl || 1}</span></div>
        <small class="otpy">${esc(w.p || "")}</small>${typeTag(w)}
        ${prevShow ? `<p class="otpm">${mean(w)}</p>` : `<button type="button" class="otshow" data-act="fc-pshow">${ic("eye")} Hiện nghĩa</button>`}</div>
        <div class="otpg">${gradeBtns(b, "fc-pgrade", true)}</div></div>
        <div class="otdots" aria-hidden="true">${due.slice(0, Math.min(n, 5)).map((x, i) => `<i class="${i === prevI ? "on" : ""}"></i>`).join("")}</div>` : `<p class="note">Hôm nay không còn từ đến hạn. Học thêm bài hoặc ôn một bộ thẻ đề xuất để có từ ôn ngày mai.</p>`;
    const c3 = `<section class="pcard otc otdue tone-green"><header class="otch"><h3>${ic("calendar")} Hôm nay cần ôn</h3><span class="otbig"><b>${n}</b> từ</span></header>
      <button type="button" class="primary otgo" data-act="fc-deck" data-v="due" ${n ? "" : "disabled"}>${ic("rotate-ccw")} Ôn ngay</button>${prev}</section>`;
    // Các cách ôn khác (trước nằm ở trang Luyện): Sổ sai, Ôn nhiều Unit, bài tập từ đến hạn, bộ từ theo chủ đề
    const mist = (Core.mistakeWords && Core.mistakeWords(10)) || [];
    const more = [["review", "book-marked", "Sổ từ hay sai", mist.length >= 4 ? `Ôn ${mist.length} từ bạn hay nhầm` : "Chơi thêm để có từ cần ôn", mist.length < 4],
      ["srs", "repeat", "Bài tập từ đến hạn", n ? `${n} từ, làm dạng câu hỏi` : "Hôm nay không còn từ đến hạn", !n],
      ["multi", "layers", "Ôn nhiều Unit", "Gõ câu hoặc minigame từ vựng của các Unit bạn chọn", false],
      ["vc-home", "notebook-pen", "Từ vựng & bộ từ", "Bộ theo chủ đề, theo cấp HSK", false]];
    const c4 = `<div class="otmore" aria-label="Cách ôn khác">${more.map(([a, i, t, d, off]) => `<button type="button" class="otmb" data-act="${a}" ${off ? "disabled" : ""}><span class="otmi">${picOr(i)}</span><span><b>${esc(t)}</b><small>${esc(d)}</small></span></button>`).join("")}</div>`;
    return `<div class="otgrid">${c1}${c2}${c3}</div>${c4}${listBox()}`;
  }

  // ---------- Bảng danh sách từ ----------
  const PER = 30;
  function rows() {
    const f = ui(), tab = f.tab === "mine" ? "mine" : "kho";
    let ws = tab === "mine" ? mine(f.set || "") : kho();
    if (f.lv) ws = ws.filter((w) => (f.lv === 0 ? !box(w) : box(w) === f.lv));
    if (+f.hsk) ws = ws.filter((w) => (w.lvl || 1) === +f.hsk);
    const q = String(f.q || "").trim().toLowerCase();
    if (q) { const qp = pyNorm(q); ws = ws.filter((w) => w.z.includes(q) || (qp && pyNorm(w.p).includes(qp)) || String(w.v || "").toLowerCase().includes(q)); }
    const s = f.sort || "lv";
    const cmp = { lv: (a, b) => box(a) - box(b), lvd: (a, b) => box(b) - box(a), w: (a, b) => pyNorm(a.p).localeCompare(pyNorm(b.p)), wd: (a, b) => pyNorm(b.p).localeCompare(pyNorm(a.p)) }[s] || (() => 0);
    return ws.slice().sort((a, b) => cmp(a, b) || (a.lvl || 1) - (b.lvl || 1) || (a.i || 0) - (b.i || 0));
  }
  function table() {
    const f = ui(), ws = rows(), pages = Math.max(1, Math.ceil(ws.length / PER)); if (page >= pages) page = pages - 1;
    const pg = ws.slice(page * PER, page * PER + PER), s = f.sort || "lv";
    const sortBtn = (k, t) => { const on = s === k || s === k + "d"; const nx = s === k ? k + "d" : k; return `<button type="button" class="otsort ${on ? "on" : ""}" data-act="fc-sort" data-v="${nx}">${t} ${ic(on && s.endsWith("d") ? "chevron-down" : on ? "chevron-up" : "chevrons-up-down")}</button>`; };
    const empty = f.tab === "mine"
      ? `Bộ từ của bạn còn trống. Bấm <b>Tạo từ vựng</b> để thêm từ, hoặc gắn sao ⭐ khi tra nhanh một chữ.`
      : `Kho ôn chưa có từ nào${f.lv || f.q ? " khớp bộ lọc" : ""}. Học một bài hoặc ôn một bộ thẻ đề xuất, từ sẽ tự vào kho.`;
    return `<div id="ot-table"><div class="ottbl" role="table" aria-label="Danh sách từ">
      <div class="otrow oth" role="row"><span role="columnheader">${sortBtn("w", "Từ vựng")}</span><span role="columnheader">Nghĩa</span><span role="columnheader">Ví dụ</span><span role="columnheader">${sortBtn("lv", "Cấp độ")}</span><span role="columnheader">Nguồn học</span><span role="columnheader" class="r">Thao tác</span></div>
      ${pg.map((w) => `<div class="otrow" role="row"><span role="cell" class="otw"><button type="button" class="otwz zh" data-act="vc-word" data-v="${esc(w.z)}" title="Mở trong Từ điển">${esc(w.z)}</button><small>${esc(w.p || "")}</small></span>
        <span role="cell" class="otm"><b>${mean(w)}</b>${typeTag(w)}</span>
        <span role="cell" class="otex">${w.e ? `<span class="zh">${esc(w.e)}</span><small>${esc(w.ev || "")}</small>` : `<small>—</small>`}${sents()[w.k] ? `<small class="otmy">${ic("pencil-line")} ${esc(sents()[w.k])}</small>` : ""}</span>
        <span role="cell">${lvTag(w)}</span><span role="cell" class="otsrc">${esc(srcOf(w))}</span>
        <span role="cell" class="r"><button type="button" class="otspk" data-act="fc-sayz" data-v="${esc(w.z)}" aria-label="Nghe ${esc(w.z)}">${ic("volume-2")}</button></span></div>`).join("") || `<p class="trempty">${empty}</p>`}</div>
      ${pages > 1 ? `<div class="otpage"><button type="button" class="ghost" data-act="fc-page" data-v="${page - 1}" ${page ? "" : "disabled"}>${ic("chevron-left")} Trước</button><small>${page * PER + 1}–${Math.min(ws.length, page * PER + PER)} / ${ws.length} từ</small><button type="button" class="ghost" data-act="fc-page" data-v="${page + 1}" ${page < pages - 1 ? "" : "disabled"}>Sau ${ic("chevron-right")}</button></div>` : ws.length ? `<p class="otcount">${ws.length} từ</p>` : ""}
      ${ws.length ? `<div class="row otstudy"><button type="button" class="ghost" data-act="fc-list-study">${ic("layers")} Ôn ${Math.min(ws.length, ui().n)} từ trong danh sách này</button></div>` : ""}</div>`;
  }
  function listBox() {
    const f = ui(), tab = f.tab === "mine" ? "mine" : "kho", S = sets();
    const lvs = [["", "Tất cả"], [1, "Cấp 1"], [2, "Cấp 2"], [3, "Cấp 3"], [4, "Cấp 4"], [5, "Cấp 5"]].concat(tab === "mine" ? [[0, "Chưa ôn"]] : []);
    const lvOn = (v) => (v === "" ? f.lv == null || f.lv === "" : f.lv === v);
    return `<section class="pcard otlist">
      <div class="ottool"><div class="otseg" role="tablist"><button type="button" role="tab" class="${tab === "kho" ? "on" : ""}" aria-selected="${tab === "kho"}" data-act="fc-tab" data-v="kho">Kho ngắt quãng</button><button type="button" role="tab" class="${tab === "mine" ? "on" : ""}" aria-selected="${tab === "mine"}" data-act="fc-tab" data-v="mine">Bộ từ của bản thân</button></div>
        <button type="button" class="ghost" data-act="fc-form" data-v="list">${ic("plus")} Tạo danh sách</button>
        <label class="otsearch">${ic("search")}<input id="ot-q" type="search" placeholder="Tìm chữ Hán, pinyin hoặc nghĩa" value="${esc(f.q || "")}" aria-label="Tìm từ"></label>
        <button type="button" class="primary" data-act="fc-form" data-v="word">${ic("sparkles")} Tạo từ vựng</button></div>
      ${formOpen ? form() : ""}
      ${f.lv !== "" && f.lv != null || +f.hsk ? `<div class="otfil"><small>Đang lọc:</small>${+f.hsk ? `<button type="button" class="ppill on" data-act="fc-hsk" data-v="0">HSK ${+f.hsk} ${ic("x")}</button>` : ""}${f.lv !== "" && f.lv != null ? `<button type="button" class="ppill on" data-act="fc-lv" data-v="">${f.lv === 0 ? "Chưa ôn" : "Cấp nhớ " + f.lv} ${ic("x")}</button>` : ""}</div>` : ""}
      ${tab === "mine" && S.length ? `<div class="otfil"><small>Danh sách:</small><button type="button" class="ppill ${!f.set ? "on" : ""}" data-act="fc-set" data-v="">Tất cả</button>${S.map((s) => `<button type="button" class="ppill ${f.set === s.id ? "on" : ""}" data-act="fc-set" data-v="${esc(s.id)}">${esc(s.title)} <u>${(s.zs || []).length}</u></button>`).join("")}${f.set ? `<button type="button" class="ppill otedit" data-act="vc-edit" data-v="${esc(f.set)}">${ic("pencil-line")} Sửa danh sách</button>` : ""}</div>` : ""}
      ${table()}</section>`;
  }

  // ---------- Tạo từ vựng / Tạo danh sách ----------
  let addPick = "";
  function addResults(q) {
    q = String(q || "").trim(); if (!q) return `<p class="otnote">Gõ chữ Hán, pinyin (không cần dấu) hoặc nghĩa tiếng Việt để tìm từ.</p>`;
    const qp = pyNorm(q), ql = q.toLowerCase(), out = [];
    const hit = byZ.get(q); if (hit) out.push(hit);
    for (const w of byZ.values()) {
      if (out.length >= 8) break; if (w === hit) continue;
      if (w.z.includes(q) || (qp && /^[a-z]+$/.test(qp) && pyNorm(w.p) === qp) || (ql.length > 1 && String(w.sv || w.v || "").toLowerCase().includes(ql))) out.push(w);
    }
    if (!out.length) return `<p class="otnote">Không thấy từ này trong từ vựng HSK của web. Thử gõ chữ Hán chính xác hoặc pinyin.</p>`;
    return `<div class="otpick">${out.map((w) => `<button type="button" class="otpk ${addPick === w.z ? "on" : ""}" data-act="fc-addpick" data-v="${esc(w.z)}"><b class="zh">${esc(w.z)}</b><small>${esc(w.p)}</small><span>${mean(w)}</span>${(Core.S.mem[w.k] ? `<em>Đã có trong kho</em>` : "")}</button>`).join("")}</div>`;
  }
  function form() {
    const S = sets(), f = ui();
    if (formOpen === "list") return `<div class="otform" id="ot-form"><header><b>${ic("plus")} Tạo danh sách mới</b><button type="button" class="ghost otx" data-act="fc-form" data-v="" aria-label="Đóng">${ic("x")}</button></header>
      <label class="pfield"><small>Tên danh sách</small><input id="ot-lt" class="typein" maxlength="40" placeholder="Ví dụ: Từ trong phim"></label>
      <label class="pfield"><small>Các từ (không bắt buộc), cách nhau bằng dấu cách, dấu phẩy hoặc xuống dòng</small><textarea id="ot-lw" rows="3" class="typein trta" placeholder="你好 谢谢 朋友"></textarea></label>
      <div class="row"><button type="button" class="primary" data-act="fc-list-go">Tạo danh sách</button><button type="button" class="ghost" data-act="fc-form" data-v="">Hủy</button></div></div>`;
    const tgt = f.addTo && S.find((s) => s.id === f.addTo) ? f.addTo : (S[0] && S[0].id) || "_new";
    return `<div class="otform" id="ot-form"><header><b>${ic("sparkles")} Tạo từ vựng</b><button type="button" class="ghost otx" data-act="fc-form" data-v="" aria-label="Đóng">${ic("x")}</button></header>
      <label class="pfield"><small>Tìm từ</small><input id="ot-add-q" class="typein" autocomplete="off" placeholder="Ví dụ: 朋友, pengyou, bạn bè" value="${esc(addPick)}"></label>
      <div id="ot-add-res">${addResults(addPick)}</div>
      <label class="pfield"><small>Thêm vào danh sách</small><select id="ot-add-to" class="typein">${S.map((s) => `<option value="${esc(s.id)}" ${s.id === tgt ? "selected" : ""}>${esc(s.title)}</option>`).join("")}<option value="_new" ${tgt === "_new" ? "selected" : ""}>Danh sách mới: Từ của tôi</option></select></label>
      <p class="otnote">Từ mới thêm vào sẽ vào Kho ngắt quãng ở Cấp 1 và đến hạn ôn ngay hôm nay.</p>
      <div class="row"><button type="button" class="primary" data-act="fc-add-go">${ic("plus")} Thêm từ</button><button type="button" class="ghost" data-act="fc-form" data-v="">Xong</button></div></div>`;
  }
  function addWord() {
    const q = ((document.getElementById("ot-add-q") || {}).value || "").trim();
    const w = byZ.get(addPick) || byZ.get(q);
    if (!w) return AppKit.toast("Bấm chọn một từ trong danh sách gợi ý trước đã.");
    const U = Core.S.ui.vocab || (Core.S.ui.vocab = {}); U.sets = U.sets || [];
    let to = (document.getElementById("ot-add-to") || {}).value || "_new", s = U.sets.find((x) => x.id === to);
    if (!s) { s = U.sets.find((x) => x.title === "Từ của tôi"); if (!s) { s = { id: "s" + Date.now().toString(36), title: "Từ của tôi", zs: [], icon: "book", t: Date.now() }; U.sets.push(s); } }
    s.zs = s.zs || []; const had = s.zs.includes(w.z); if (!had) s.zs.push(w.z);
    if (!Core.S.mem[w.k]) Core.S.mem[w.k] = { b: 1, w: 0, d: Core.dayStr() };
    ui().addTo = s.id; addPick = ""; Core.save();
    AppKit.toast(had ? `${w.z} đã có trong “${s.title}”.` : `Đã thêm ${w.z} vào “${s.title}”.`);
    AppKit.keep(); home();
  }
  function addList() {
    const title = ((document.getElementById("ot-lt") || {}).value || "").trim();
    if (!title) { AppKit.toast("Đặt tên cho danh sách trước nhé."); const i = document.getElementById("ot-lt"); if (i) i.focus(); return; }
    const txt = (document.getElementById("ot-lw") || {}).value || "", zs = [...new Set(txt.split(/[\s,，、;；]+/).filter(Boolean))], ok = zs.filter((z) => byZ.has(z)), miss = zs.length - ok.length;
    const U = Core.S.ui.vocab || (Core.S.ui.vocab = {}); U.sets = U.sets || [];
    const id = "s" + Date.now().toString(36); U.sets.push({ id, title, zs: ok, icon: "book", t: Date.now() });
    const f = ui(); f.tab = "mine"; f.set = id; f.addTo = id; f.lv = ""; formOpen = ok.length ? "" : "word"; page = 0; Core.save();
    AppKit.toast(`Đã tạo “${title}”${ok.length ? ` với ${ok.length} từ` : ""}${miss ? `, bỏ ${miss} từ không có trong từ vựng HSK` : ""}.${ok.length ? "" : " Giờ thêm từ vào nhé."}`);
    AppKit.keep(); home();
  }

  // ---------- Tab Bộ thẻ đề xuất (giao diện Flashcard cũ) ----------
  function suggest() {
    const f = ui(), due = Core.dueCount();
    const lv = (i) => { const ws = (hasVoc() && Voc.words("l:" + i)) || [], p = pct(ws); return `<button type="button" class="vclv" data-act="fc-deck" data-v="l:${i}"><em>HSK ${i}</em><b>${ws.length} từ</b><small>${p}% đã thuộc</small>${bar(p)}</button>`; };
    const topics = hasVoc() ? Voc.TOPICS : [];
    const topic = (tp) => { const ws = Voc.words("t:" + tp.id) || [], p = pct(ws); return `<button type="button" class="vctopic" data-act="fc-deck" data-v="t:${tp.id}"><span class="vci">${picOr(tp.i)}</span><div><b>${tp.t}</b><small>${ws.length} từ · ${p}% đã thuộc</small>${bar(p)}</div></button>`; };
    const S = sets();
    return `<section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("repeat")}</span><h2>Đến hạn hôm nay</h2><span class="tsb">${due} từ</span></header>
        <p class="note">${due ? "Những từ bạn đã học và đến ngày ôn lại. Ôn những thẻ này trước để không quên." : "Hôm nay không còn từ đến hạn. Chọn một bộ bên dưới để học thêm."}</p>
        <div class="row"><button type="button" class="primary" data-act="fc-deck" data-v="due" ${due ? "" : "disabled"}>${ic("layers")} Ôn ${Math.min(due, f.n) || ""} thẻ đến hạn</button></div></section>
      <section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${picOr("target")}</span><h2>Theo cấp HSK</h2></header><div class="vclvs">${[1, 2, 3, 4, 5, 6, 7].filter((i) => ((hasVoc() && Voc.words("l:" + i)) || []).length).map(lv).join("")}</div></section>
      ${topics.length ? `<section class="pcard tone-yellow"><header class="pc-h"><span class="pc-i">${picOr("layers")}</span><h2>Theo chủ đề</h2></header><div class="vcgrid">${topics.map(topic).join("")}</div></section>` : ""}
      <section class="pcard tone-peach"><header class="pc-h"><span class="pc-i">${picOr("notebook-pen")}</span><h2>Bộ của bạn</h2></header>
        ${S.length ? `<div class="vcgrid">${S.map((s) => { const ws = Voc.words("m:" + s.id) || [], p = pct(ws); return `<button type="button" class="vctopic" data-act="fc-deck" data-v="m:${esc(s.id)}"><span class="vci">${Voc.icon ? Voc.icon(s.id) : picOr("notebook-pen")}</span><div><b>${esc(s.title)}</b><small>Bộ từ của bạn</small><div class="vcmeta"><span>${p}%</span><u>${ws.length} từ</u></div><span class="vcbar"><i style="width:${p}%"></i></span></div></button>`; }).join("")}</div>` : `<p class="trempty">Bạn chưa có bộ từ riêng.</p>`}
        <p class="note">Muốn ôn theo bài học? Vào một Unit bất kỳ, bấm nút <b>Luyện từ vựng</b> ngay dưới tên Unit.</p></section>`;
  }

  // ---------- Màn "Chọn cách ôn" ----------
  let pend = null;   // {make(n) | list, title, back}
  const BACK = { "vc-home": "Từ vựng", "fc-back-unit": "Unit" };
  const crumbsOf = (back, title) => (back ? [[BACK[back] || "Quay lại", back], [title]] : [["Luyện từ vựng", "fc-home"], [title]]);
  function choose(p) {
    if (p) pend = p; if (!pend) return home();
    const f = ui(), quick = f.mode !== "deep" && f.mode !== "quiz", quiz = f.mode === "quiz" && !!(window.GramLab && GramLab.custom);
    const total = pend.list ? pend.list.length : null;
    AppKit.show(crumbsOf(pend.back, pend.title), `<div class="dict fc"><section class="pcard otchoose">
      <span class="otci">${ic("repeat")}</span><h2>Chọn cách ôn</h2>
      <p class="note">${esc(pend.title)}${total != null ? ` · ${total} từ` : ""}. Ôn nhanh bằng thẻ lật, hay ôn sâu bằng cách gõ lại từ.</p>
      <div class="otmodes" role="radiogroup" aria-label="Cách ôn">
        <button type="button" role="radio" aria-checked="${quick}" class="otmode ${quick ? "on" : ""}" data-act="fc-mode" data-v="quick"><span class="otmi">${ic("layers")}</span><span><b>Ôn nhanh với Flashcard</b><small>Lật thẻ, tự nhớ, đặt câu với từ rồi chấm mức nhớ</small></span></button>
        <button type="button" role="radio" aria-checked="${!quick && !quiz}" class="otmode ${quick || quiz ? "" : "on"}" data-act="fc-mode" data-v="deep"><span class="otmi">${ic("keyboard")}</span><span><b>Ôn tập sâu</b><small>Xem nghĩa và câu ví dụ bị đục lỗ, gõ lại từ bằng chữ Hán hoặc pinyin</small></span></button>
        ${window.GramLab && GramLab.custom ? `<button type="button" role="radio" aria-checked="${quiz}" class="otmode ${quiz ? "on" : ""}" data-act="fc-mode" data-v="quiz"><span class="otmi">${ic("list-checks")}</span><span><b>Bài tập nhiều dạng</b><small>Chọn nghĩa, chọn chữ Hán, pinyin, nghe, nối cặp, điền từ, sắp xếp câu; tự chọn dạng bài</small></span></button>` : ""}</div>
      <details class="otopt"><summary>${ic("sliders-horizontal")} Tùy chọn</summary>
        ${quick ? `<div class="fcopt"><small>Mặt trước thẻ (Ôn nhanh)</small><div class="idtabs" role="group" aria-label="Chiều thẻ">${DIRS.map(([k, t, d]) => `<button type="button" class="ppill ${f.dir === k ? "on" : ""}" data-act="fc-dir" data-v="${k}" title="${d}">${t}</button>`).join("")}</div></div>` : ""}
        ${total == null ? `<div class="fcopt"><small>Số từ mỗi lượt</small><div class="idtabs" role="group" aria-label="Số từ">${[10, 20, 30].map((n) => `<button type="button" class="ppill ${f.n === n ? "on" : ""}" data-act="fc-n" data-v="${n}">${n} từ</button>`).join("")}</div></div>` : ""}
        <div class="fcopt"><button type="button" class="ppill ${f.auto ? "on" : ""}" data-act="fc-auto">${ic("volume-2")} Tự đọc to</button></div></details>
      <button type="button" class="otstart" data-act="fc-go">Bắt đầu ôn ${ic("arrow-right")}</button></section></div>`);
  }

  // ---------- Một lượt ôn ----------
  let fs = null;   // {q, i, flip, dirs, title, back, ok, bad, total, again, missed, d: trạng thái ôn sâu}
  function start(list, title, back) {
    choose({ list: Array.isArray(list) && list.length ? list.slice() : null, make: Array.isArray(list) && list.length ? null : (n) => Core.dueWords(n), title: title || "Đến hạn hôm nay", back: back || "" });
  }
  function begin() {
    if (!pend) return home();
    const f = ui(), q = pend.list ? pend.list.slice() : pend.make(f.n);
    if (f.mode === "quiz" && window.GramLab && GramLab.custom) { const p0 = pend; return GramLab.custom({ fixed: true, key: "fc:" + p0.title, title: p0.title, words: q, head: crumbsOf(p0.back, p0.title).slice(0, -1).concat([[p0.title]]), back: () => choose(p0) }); }
    const dirOf = () => (f.dir === "mix" ? ["zh", "vi", "ear"][Math.floor(Math.random() * 3)] : f.dir);
    fs = { q, i: 0, flip: false, dirs: q.map(dirOf), dirOf, title: pend.title, back: pend.back, ok: 0, bad: 0, total: 0, again: 0, missed: new Map(), d: null };
    view(true);
  }
  const crumbs = () => crumbsOf(fs.back, fs.title);
  const exHtml = (w) => (w.e ? `<div class="fcex"><span class="zh">${esc(w.e)}</span>${w.ep ? `<small>${esc(w.ep)}</small>` : ""}${w.ev ? `<small>${esc(w.ev)}</small>` : ""}</div>` : "");
  const lvBadge = (w) => `<span class="otmuc"><small>Mức nhớ</small><b>${box(w) ? "Cấp " + box(w) : "Mới"}</b></span>`;
  function faces(w, dir) {
    const meta = `${w.t ? esc(w.t) : ""}${w.h ? `${w.t ? " · " : ""}Hán Việt: ${esc(w.h)}` : ""}`;
    let front;
    if (dir === "vi") front = `<small class="fctag">Từ này tiếng Trung là gì?</small><p class="fcmean big">${mean(w)}</p>${w.t ? `<small class="fcmeta">${esc(w.t)}</small>` : ""}`;
    else if (dir === "ear") front = `<small class="fctag">Nghe rồi đoán từ</small><button type="button" class="fcear" data-act="fc-say" aria-label="Nghe lại">${ic("volume-2")}</button><small class="fcmeta">Bấm loa để nghe lại</small>`;
    else front = `<small class="fctag">Nghĩa là gì?</small><b class="zh fcz">${esc(w.z)}</b>`;
    const backFace = `<b class="zh fcz sm">${esc(w.z)}</b><span class="fcpy">${esc(w.p || "")}</span><p class="fcmean">${mean(w)}</p>${meta ? `<small class="fcmeta">${meta}</small>` : ""}${exHtml(w)}`;
    return { front: front + lvBadge(w), back: backFace + lvBadge(w) };
  }
  const topBar = () => {
    const q = fs.q, p = Math.round((fs.i / q.length) * 100), deep = ui().mode === "deep";
    return `<div class="ottop"><div class="otseg sm" role="tablist" aria-label="Cách ôn"><button type="button" role="tab" class="${deep ? "" : "on"}" aria-selected="${!deep}" data-act="fc-swmode" data-v="quick">Ôn nhanh</button><button type="button" role="tab" class="${deep ? "on" : ""}" aria-selected="${deep}" data-act="fc-swmode" data-v="deep">Ôn tập sâu</button></div>
      <div class="fctop"><span class="fccnt bad" title="Chưa nhớ">${fs.bad}</span><div class="stbar fcbar"><i style="width:${p}%"></i></div><span class="fccnt ok" title="Đã nhớ">${fs.ok}</span></div>
      <p class="fcpos">Từ <b>${Math.min(fs.i + 1, q.length)}</b> / ${q.length}</p></div>`;
  };
  function view(speakNow) {
    if (!fs) return home();
    const q = fs.q;
    if (!q.length) return AppKit.show(crumbs(), `<div class="dict fc"><section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("circle-check")}</span><h2>Không có từ nào để ôn</h2></header>
      <p class="note">Hôm nay không còn từ đến hạn. Chọn một bộ thẻ đề xuất để học thêm.</p><div class="row"><button type="button" class="primary" data-act="fc-home">Về Luyện từ vựng</button></div></section></div>`);
    if (fs.i >= q.length) return done();
    if (ui().mode === "deep") return deepView(speakNow);
    const w = q[fs.i], dir = fs.dirs[fs.i] || "zh", b = box(w) || 1, F = faces(w, dir);
    AppKit.show(crumbs(), `<div class="dict fc fcplay">${topBar()}
      <div class="fcstage"><div class="fccard ${fs.flip ? "on" : ""}" id="fc-card" role="button" tabindex="0" aria-label="Lật thẻ">
        <div class="fcface front">${F.front}<small class="fctap">Bấm để lật</small></div>
        <div class="fcface back">${F.back}</div>
        <span class="fcstamp ok">Đã nhớ</span><span class="fcstamp bad">Quên rồi</span></div></div>
      <div class="fctools"><button type="button" class="ghost" data-act="fc-say">${ic("volume-2")} Nghe</button><button type="button" class="ghost" data-act="fc-flip">${ic("rotate-ccw")} Lật thẻ <kbd>Space</kbd></button></div>
      <div class="otsent ${fs.flip ? "" : "off"}"><label for="ot-sent"><b>Câu của bạn</b><small>Đặt một câu với “${esc(w.z)}” để nhớ lâu hơn (không bắt buộc)</small></label>
        <textarea id="ot-sent" rows="2" class="typein" placeholder="Đặt một câu với “${esc(w.z)}”…" ${fs.flip ? "" : 'tabindex="-1"'}>${esc(sents()[w.k] || "")}</textarea><small class="otsck" id="ot-sck" aria-live="polite">${sentCheck(w, sents()[w.k] || "")}</small></div>
      <div class="otgrades fcgrades ${fs.flip ? "" : "off"}">${gradeBtns(b, "fc-grade", fs.flip)}</div>
      <p class="rvhint">Phím tắt: Space lật thẻ · ← Quên rồi · → Đã nhớ · 1–4 chọn mức nhớ.</p></div>`);
    bindSwipe(); bindSent(w);
    if (speakNow && ui().auto && dir !== "vi") say(w.z);
    else if (speakNow && dir === "ear") say(w.z);
  }
  const sentCheck = (w, s) => (!s.trim() ? "" : s.includes(w.z) ? `${ic("check")} Câu có dùng “${esc(w.z)}”. Sẽ được lưu khi bạn chấm mức nhớ.` : `Câu chưa có chữ “${esc(w.z)}”.`);
  function bindSent(w) {
    const t = document.getElementById("ot-sent"); if (!t) return;
    t.addEventListener("input", () => { const c = document.getElementById("ot-sck"); if (c) c.innerHTML = sentCheck(w, t.value); });
    t.addEventListener("keydown", (e) => { if (e.key === "Escape") t.blur(); });
  }
  function saveSent() {
    const t = document.getElementById("ot-sent"); if (!t || !fs) return; const w = fs.q[fs.i]; if (!w) return;
    const v = t.value.trim().slice(0, 200), S = sents();
    if (v) S[w.k] = v; else delete S[w.k];
  }
  function flip() {
    if (!fs || fs.i >= fs.q.length || ui().mode === "deep") return;
    fs.flip = !fs.flip;
    const c = document.getElementById("fc-card");
    if (c) c.classList.toggle("on", fs.flip);
    document.querySelectorAll(".fcgrades, .otsent").forEach((g) => { g.classList.toggle("off", !fs.flip); g.querySelectorAll("button, textarea").forEach((x) => (fs.flip ? x.removeAttribute("tabindex") : x.setAttribute("tabindex", "-1"))); });
    if (fs.flip && ui().auto && fs.dirs[fs.i] === "vi") say(fs.q[fs.i].z);
  }
  function answer(g) {
    if (!fs || fs.i >= fs.q.length) return;
    saveSent();
    const w = fs.q[fs.i]; grade(w, g); fs.total++;
    if (g >= 2) fs.ok++; else { fs.bad++; fs.missed.set(w.k, w); }
    if (g === 0 && fs.again < 40) { fs.q.push(w); fs.dirs.push(fs.dirOf()); fs.again++; }   // quên rồi: ôn lại ở cuối lượt
    try { Core.sfx && Core.sfx(g >= 2 ? "ok" : "no"); } catch (e) {}
    const c = document.getElementById("fc-card");
    const go = () => { fs.i++; fs.flip = false; fs.d = null; view(true); const n = document.getElementById("fc-card") || document.getElementById("ot-deep"); if (n) n.classList.add("enter"); };
    if (c && !matchMedia("(prefers-reduced-motion: reduce)").matches) { c.classList.add(g >= 2 ? "out-r" : "out-l"); setTimeout(go, 230); } else go();
  }

  // ---------- Ôn tập sâu: gõ lại từ ----------
  const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
  const hanOnly = (s) => String(s || "").replace(/[^\u3400-\u9fff\uf900-\ufaff]/g, "");
  // Pinyin bỏ dấu, bỏ số thanh, bỏ khoảng trắng: "Péngyou", "peng2 you", "pengyou" đều thành "pengyou"; ü gõ là v hoặc u đều được
  function pyNorm(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/u:/g, "u").replace(/v/g, "u").replace(/[^a-z]/g, ""); }
  function isRight(w, v) {
    v = String(v || "").trim(); if (!v) return false;
    if (HAN.test(v)) { const a = hanOnly(v); return a === hanOnly(w.z) || a === w.z; }
    const p = pyNorm(v); return !!p && p === pyNorm(w.p);
  }
  // Câu ví dụ đục lỗ: thay từ bằng ô trống; nếu câu không chứa nguyên từ thì không hiện câu chữ Hán
  function cloze(w) {
    if (!w.e || !w.e.includes(w.z)) return "";
    const parts = w.e.split(w.z).map(esc);
    return parts.join(`<span class="otgap">${"＿".repeat(Math.max(2, [...w.z].length))}</span>`);
  }
  function hintTxt(w, n) {
    const chars = [...w.z], sy = String(w.p || "").split(/\s+/).filter(Boolean);
    if (n >= 3) return `Chữ đầu: <b class="zh">${esc(chars[0])}</b>${chars.length > 1 ? "＿".repeat(chars.length - 1) : ""} · <b>${esc(w.p)}</b>`;
    if (n === 2) return `Pinyin: <b>${esc(w.p)}</b>`;
    if (n === 1) { const lead = pyNorm(w.p).charAt(0).toUpperCase(); return `Từ có <b>${chars.length}</b> chữ, pinyin bắt đầu bằng <b>${esc(lead)}</b>`; }
    return sy.length ? "" : "";
  }
  function deepView(speakNow) {
    const w = fs.q[fs.i], b = box(w) || 1;
    const d = fs.d || (fs.d = { hint: 0, tries: 0, state: "", val: "" });
    const cz = cloze(w), rec = d.state === "ok" ? (d.hint || d.tries ? 1 : 2) : null;
    const res = d.state === "ok" ? `<div class="otres ok">${ic("circle-check")}<div><span><b>Chính xác!</b> <span class="zh">${esc(w.z)}</span> · ${esc(w.p)}${w.h ? ` · Hán Việt: ${esc(w.h)}` : ""}</span><small>Giờ chọn mức nhớ của bạn với từ này.</small></div></div>`
      : d.state === "show" ? `<div class="otres bad">${ic("circle-x")}<div><span><b>Đáp án:</b> <span class="zh">${esc(w.z)}</span> · ${esc(w.p)}${w.h ? ` · Hán Việt: ${esc(w.h)}` : ""}</span><small>Từ này được tính là Quên rồi và sẽ quay lại cuối lượt.</small></div></div>`
      : d.state === "bad" ? `<div class="otres warn" role="alert">${ic("info")}<div><b>Chưa đúng.</b> Thử lại, dùng gợi ý, hoặc xem đáp án.</div></div>` : "";
    AppKit.show(crumbs(), `<div class="dict fc fcplay otplay">${topBar()}
      <section class="otdeep" id="ot-deep">${lvBadge(w)}
        ${w.t ? `<span class="ottype big">${esc(w.t)}</span>` : ""}
        <h3 class="otdm">${mean(w)}</h3>
        ${w.v && w.v !== w.sv ? `<p class="otdv"><span class="otvi">VI</span>${esc(w.v)}</p>` : ""}
        ${cz ? `<div class="otdex"><span class="zh">${cz}</span>${w.ev ? `<small>${esc(w.ev)}</small>` : ""}</div>` : ""}
        <div class="otin"><label for="ot-ans"><b>Viết lại từ</b><small>Gõ chữ Hán hoặc pinyin (có dấu, số thanh hay không dấu đều được)</small></label>
          <input id="ot-ans" class="typein otans ${d.state === "bad" ? "shake" : ""} ${d.state === "ok" ? "ok" : d.state === "show" ? "bad" : ""}" autocomplete="off" autocapitalize="off" spellcheck="false" lang="zh" value="${esc(d.state === "show" ? w.z : d.val)}" ${d.state === "ok" || d.state === "show" ? "readonly" : ""} placeholder="${"＿ ".repeat([...w.z].length).trim()}">
          ${d.hint ? `<p class="othint">${ic("lightbulb")} ${hintTxt(w, d.hint)}</p>` : ""}
          ${res}
          ${d.state === "ok" ? "" : d.state === "show" ? `<div class="otact"><span></span><button type="button" class="primary" data-act="fc-dnext">Từ tiếp theo ${ic("arrow-right")}</button></div>`
            : `<div class="otact"><button type="button" class="ghost" data-act="fc-hint" ${d.hint >= 3 ? "disabled" : ""}>${ic("lightbulb")} Gợi ý ${3 - d.hint}/3</button>${d.tries ? `<button type="button" class="ghost" data-act="fc-reveal">${ic("eye")} Xem đáp án</button>` : ""}<button type="button" class="otcheck" data-act="fc-check">${ic("check")} Kiểm tra</button></div>`}</div></section>
      ${d.state === "ok" ? `<div class="otgrades">${gradeBtns(b, "fc-grade", true, rec)}</div><p class="rvhint">Phím 1–4 chọn mức nhớ, Enter chọn mức được gợi ý.</p>` : `<p class="rvhint">Enter để kiểm tra. Gợi ý lần 1: số chữ và chữ cái đầu · lần 2: pinyin · lần 3: chữ Hán đầu tiên.</p>`}</div>`);
    const inp = document.getElementById("ot-ans");
    if (inp && !inp.readOnly) {
      inp.addEventListener("input", () => { d.val = inp.value; });
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); check(); } });
      setTimeout(() => { try { inp.focus({ preventScroll: true }); const n = inp.value.length; inp.setSelectionRange(n, n); } catch (e) {} }, 30);
    } else if (d.state === "ok") { const r = document.querySelector(".otgrades .otrec") || document.querySelector(".otgrades button"); if (r) setTimeout(() => r.focus({ preventScroll: true }), 30); }
    else if (d.state === "show") { const n = document.querySelector('[data-act="fc-dnext"]'); if (n) setTimeout(() => n.focus({ preventScroll: true }), 30); }
    if (speakNow && d.state === "ok") say(w.z);
  }
  function check() {
    if (!fs || !fs.d) return; const w = fs.q[fs.i], inp = document.getElementById("ot-ans"), d = fs.d;
    if (inp) d.val = inp.value;
    if (!String(d.val).trim()) { if (inp) inp.focus(); return; }
    if (isRight(w, d.val)) { d.state = "ok"; try { Core.sfx && Core.sfx("ok"); } catch (e) {} deepView(true); }
    else { d.tries++; d.state = "bad"; try { Core.sfx && Core.sfx("no"); } catch (e) {} deepView(false); }
  }
  function reveal() {
    if (!fs || !fs.d || fs.d.state === "ok" || fs.d.state === "show") return;
    const w = fs.q[fs.i]; fs.d.state = "show"; grade(w, 0); fs.total++; fs.bad++; fs.missed.set(w.k, w);
    if (fs.again < 40) { fs.q.push(w); fs.dirs.push(fs.dirOf()); fs.again++; }
    deepView(false); say(w.z);
  }

  function done() {
    const acc = fs.total ? Math.round((fs.ok / fs.total) * 100) : 0, missed = [...fs.missed.values()];
    try { Core.finish("fc:" + Core.dayStr(), "review", { correct: fs.ok, total: fs.total, stars: acc >= 90 ? 3 : acc >= 70 ? 2 : acc >= 40 ? 1 : 0 }); } catch (e) {}
    const due = Core.dueCount();
    AppKit.show(crumbs(), `<div class="dict fc"><section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("circle-check")}</span><h2>Xong lượt này rồi</h2></header>
      <div class="fcsum"><div><b>${fs.ok}</b><small>Đã nhớ</small></div><div class="bad"><b>${fs.bad}</b><small>Chưa nhớ</small></div><div><b>${acc}%</b><small>Độ nhớ</small></div></div>
      ${missed.length ? `<p class="note">Những từ cần để ý: ${missed.slice(0, 12).map((w) => `<span class="zh">${esc(w.z)}</span>`).join("、")}${missed.length > 12 ? "…" : ""}</p>` : `<p class="note">Không quên từ nào. Giỏi lắm!</p>`}
      <p class="note">${due ? `Còn ${due} từ đến hạn hôm nay.` : "Hôm nay không còn từ đến hạn."}</p>
      <div class="row">${missed.length ? `<button type="button" class="primary" data-act="fc-missed">Ôn lại ${missed.length} từ chưa nhớ</button>` : ""}${due ? `<button type="button" class="${missed.length ? "ghost" : "primary"}" data-act="fc-deck" data-v="due">Ôn từ đến hạn</button>` : ""}<button type="button" class="ghost" data-act="${fs.back || "fc-home"}">${fs.back ? "Quay lại" : "Về Luyện từ vựng"}</button></div></section></div>`);
  }

  // Vuốt thẻ: kéo ngang quá 90px là chấm điểm, chạm nhẹ là lật
  function bindSwipe() {
    const c = document.getElementById("fc-card"); if (!c) return;
    let x0 = 0, y0 = 0, dx = 0, on = false, moved = false;
    c.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; on = true; moved = false; x0 = e.clientX; y0 = e.clientY; dx = 0; c.setPointerCapture && c.setPointerCapture(e.pointerId); c.classList.add("drag"); });
    c.addEventListener("pointermove", (e) => {
      if (!on) return; dx = e.clientX - x0; const dy = e.clientY - y0;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) moved = true;
      c.style.setProperty("--dx", dx + "px"); c.style.setProperty("--rot", dx / 18 + "deg");
      c.classList.toggle("lean-r", dx > 50); c.classList.toggle("lean-l", dx < -50);
    });
    const end = () => {
      if (!on) return; on = false; c.classList.remove("drag", "lean-r", "lean-l"); c.style.removeProperty("--dx"); c.style.removeProperty("--rot");
      if (dx > 90) answer(2); else if (dx < -90) answer(0); else if (!moved) flip();
    };
    c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
    c.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); flip(); } });
  }

  // Vào thẳng màn chọn cách ôn với các từ đến hạn (dùng cho Kế hoạch hôm nay ở trang chủ)
  const due = () => start(null, "Đến hạn hôm nay");

  function register() {
    const A = AppKit.actions;
    const rerender = () => { AppKit.keep(); home(); };
    const table1 = () => { const t = document.getElementById("ot-table"); if (t) t.outerHTML = table(); else rerender(); };
    A["fc-home"] = () => { fs = null; home(); };
    A["fc-due"] = () => due();
    A["fc-hsk"] = (v) => { ui().hsk = +v || 0; page = 0; Core.save(); rerender(); };
    A["fc-view"] = (v) => { ui().view = v; Core.save(); rerender(); };
    A["fc-tab"] = (v) => { const f = ui(); f.tab = v; f.lv = ""; page = 0; Core.save(); rerender(); };
    A["fc-set"] = (v) => { ui().set = v; page = 0; Core.save(); rerender(); };
    A["fc-lv"] = (v) => { const f = ui(); f.lv = v === "" ? "" : +v; page = 0; Core.save(); if (!document.getElementById("ot-table") || document.querySelector(".otkho button:focus")) { rerender(); setTimeout(() => { const l = document.querySelector(".otlist"); if (l) l.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); } else rerender(); };
    A["fc-sort"] = (v) => { ui().sort = v; Core.save(); table1(); };
    A["fc-page"] = (v) => { page = Math.max(0, +v || 0); table1(); const l = document.querySelector(".otlist"); if (l) l.scrollIntoView({ block: "start" }); };
    A["fc-form"] = (v) => { formOpen = v || ""; addPick = ""; rerender(); setTimeout(() => { const i = document.getElementById(v === "list" ? "ot-lt" : "ot-add-q"); if (i) { i.focus({ preventScroll: true }); i.closest(".otform").scrollIntoView({ behavior: "smooth", block: "center" }); } }, 60); };
    A["fc-addpick"] = (v) => { addPick = v; const i = document.getElementById("ot-add-q"); if (i) i.value = v; const r = document.getElementById("ot-add-res"); if (r) r.innerHTML = addResults(v); };
    A["fc-add-go"] = () => addWord();
    A["fc-list-go"] = () => addList();
    A["fc-list-study"] = () => { const ws = rows(); start(pickN(ws, ui().n), ui().tab === "mine" ? "Bộ từ của bản thân" : "Kho ngắt quãng"); };
    A["fc-sayz"] = (v) => say(v);
    A["fc-pshow"] = () => { prevShow = true; rerender(); };
    A["fc-pgrade"] = (v) => { const ws = Core.dueWords(9999), w = ws[prevI]; if (!w) return; grade(w, +v); try { Core.sfx && Core.sfx(+v >= 2 ? "ok" : "no"); } catch (e) {} if (+v === 0) prevI++; prevShow = false; rerender(); };
    A["fc-dir"] = (v) => { ui().dir = v; Core.save(); AppKit.keep(); choose(); };
    A["fc-n"] = (v) => { ui().n = +v || 20; Core.save(); AppKit.keep(); choose(); };
    A["fc-auto"] = () => { const f = ui(); f.auto = !f.auto; Core.save(); AppKit.keep(); choose(); };
    A["fc-mode"] = (v) => { ui().mode = v === "deep" ? "deep" : v === "quiz" ? "quiz" : "quick"; Core.save(); AppKit.keep(); choose(); const o = document.querySelector("details.otopt"); if (o && v) o.open = o.open; };
    A["fc-go"] = () => begin();
    A["fc-swmode"] = (v) => { if (!fs) return; saveSent(); ui().mode = v === "deep" ? "deep" : "quick"; Core.save(); fs.flip = false; fs.d = null; AppKit.keep(); view(false); };
    A["fc-deck"] = async (v) => {
      if (v === "due") return start(null, "Đến hạn hôm nay");
      try { await Voc.ready(); } catch (e) {}
      const ws = (Voc.words && Voc.words(v)) || [], name = Voc.title ? Voc.title(v) : "Bộ thẻ";
      choose({ list: null, make: (n) => pickN(ws, n), title: name, back: "" });
    };
    A["fc-flip"] = () => flip();
    A["fc-grade"] = (v) => { if (!fs) return; if (ui().mode === "deep" ? fs.d && fs.d.state === "ok" : fs.flip) answer(+v); };
    A["fc-say"] = () => { if (fs && fs.q[fs.i]) say(fs.q[fs.i].z); };
    A["fc-check"] = () => check();
    A["fc-hint"] = () => { if (fs && fs.d && fs.d.hint < 3) { const i = document.getElementById("ot-ans"); if (i) fs.d.val = i.value; fs.d.hint++; if (fs.d.state === "bad") fs.d.state = ""; AppKit.keep(); deepView(false); } };
    A["fc-reveal"] = () => { AppKit.keep(); reveal(); };
    A["fc-dnext"] = () => { if (!fs) return; fs.i++; fs.d = null; fs.flip = false; view(true); };
    A["fc-missed"] = () => { if (fs) start(shuffle([...fs.missed.values()]), fs.title, fs.back); };
    document.addEventListener("keydown", (e) => {
      if (!fs || !document.querySelector(".fcplay") || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "")) return;
      if (ui().mode === "deep") {
        if (fs.d && fs.d.state === "ok" && /^[1-4]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); }
        return;
      }
      if (e.key === " ") { e.preventDefault(); flip(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); answer(2); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); answer(0); }
      else if (fs.flip && /^[1-4]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); }
    });
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  return { home, start, pickN, due, pyNorm, isRight };
})();
