// Các trang luyện kỹ năng tách từ tab Luyện cũ: Luyện phát âm (bảng thanh điệu, thanh mẫu, vận mẫu) và Nghe chép & Nhại theo.
// Dữ liệu phát âm lấy từ PinyinData.LESSONS (js/pinyin.js) và window.PYSYL (âm tiết có thanh -> chữ để phát âm). Tiến độ lưu ở Core.S.ui.pron.
// Các trang khác (Ngữ pháp, Đọc & dịch, Gõ câu, Luyện từ vựng) vẫn ở file riêng của chúng; js/app.js nối chúng vào menu (TABS, TAB_ROOT).
const Luyen = (() => {
  const K = () => window.AppKit;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ic = (n) => (window.ic ? window.ic(n) : "");
  const pic = (k) => (window.picOr ? window.picOr(k) : ic(k));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- Âm tiết: tách phụ âm đầu, vần, thanh (theo cách viết chuẩn, đưa y/w và ju/qu/xu về vần gốc) ----------
  const TONES = { ā: 1, á: 2, ǎ: 3, à: 4, ē: 1, é: 2, ě: 3, è: 4, ī: 1, í: 2, ǐ: 3, ì: 4, ō: 1, ó: 2, ǒ: 3, ò: 4, ū: 1, ú: 2, ǔ: 3, ù: 4, ǖ: 1, ǘ: 2, ǚ: 3, ǜ: 4 };
  const plain = (s) => s.replace(/[ǖǘǚǜü]/g, "v").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const toneOf = (s) => { for (const c of s) if (TONES[c]) return TONES[c]; return 5; };
  const INITS = ["zh", "ch", "sh", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "r", "z", "c", "s"];
  const YW = { yi: "i", ya: "ia", ye: "ie", yao: "iao", you: "iu", yan: "ian", yin: "in", yang: "iang", ying: "ing", yong: "iong", yu: "v", yue: "ve", yuan: "van", yun: "vn", wu: "u", wa: "ua", wo: "uo", wai: "uai", wei: "ui", wan: "uan", wen: "un", wang: "uang", weng: "ueng" };
  function parse(s) {
    const k = plain(s), t = toneOf(s);
    if (/^[yw]/.test(k)) return YW[k] ? { s, k, i: k[0], f: YW[k], t } : null;
    const i = INITS.find((x) => k.startsWith(x)) || "";
    let f = k.slice(i.length); if (!f) return null;
    if ("jqx".includes(i) && f[0] === "u") f = "v" + f.slice(1);
    if (["z", "c", "s", "zh", "ch", "sh", "r"].includes(i) && f === "i") f = "-i";   // i đặc biệt (gần "ư")
    return { s, k, i, f, t };
  }
  let SY = null, IDX = null;
  function sy() {
    if (SY) return SY;
    const P = window.PYSYL || {};
    SY = Object.keys(P).map(parse).filter(Boolean); IDX = {};
    SY.forEach((x) => { const key = x.i + "|" + x.f + "|" + x.t; if (!IDX[key]) IDX[key] = x; });
    return SY;
  }
  const chOf = (s) => (window.PYSYL || {})[s] || "";
  const disp = (f) => String(f).replace(/v/g, "ü");

  // ---------- Bảng âm: từ PinyinData.LESSONS, gắn độ khó với người Việt và cặp dễ nhầm ----------
  // Độ khó: 1 Dễ (gần âm tiếng Việt), 2 Vừa (hay đọc lệch), 3 Khó (tiếng Việt không có hoặc rất dễ nhầm)
  const LVL = { "t1": 2, "t2": 1, "t3": 3, "t4": 2, "t5": 2,
    a: 1, o: 1, e: 3, i: 1, u: 1, "ü": 3, er: 3,
    b: 2, p: 2, m: 1, f: 1, d: 2, t: 1, n: 1, l: 1, g: 2, k: 2, h: 2, j: 2, q: 3, x: 2, zh: 3, ch: 3, sh: 2, r: 3, z: 3, c: 3, s: 1, y: 1, w: 1,
    ai: 1, ei: 2, ao: 1, ou: 2, an: 1, en: 2, ang: 1, eng: 3, ong: 1,
    ia: 1, ie: 2, iao: 1, iu: 2, ian: 3, in: 1, iang: 1, ing: 2, iong: 2, ua: 1, uo: 1, uai: 1, ui: 2, uan: 2, un: 2, uang: 1, "üe": 3, "üan": 3, "ün": 3 };
  const DIFF = ["", "Dễ", "Vừa", "Khó"];
  // Cặp dễ nhầm (đổi phụ âm đầu hoặc vần, giữ nguyên phần còn lại và thanh điệu) để làm bài nghe phân biệt
  const PAIR = { b: "p", p: "b", d: "t", t: "d", g: "k", k: "g", h: "k", j: "q", q: "j", x: "j", zh: "z", z: "zh", ch: "c", c: "ch", sh: "s", s: "sh", r: "l", l: "n", n: "l", m: "n", f: "h",
    a: "e", e: "a", o: "u", i: "v", u: "v", v: "u", ai: "ei", ei: "ai", ao: "ou", ou: "ao", an: "ang", ang: "an", en: "eng", eng: "en", ong: "eng",
    ia: "ie", ie: "ve", iao: "ao", iu: "ou", ian: "iang", in: "ing", iang: "ian", ing: "in", iong: "ing", ua: "uo", uo: "ua", uai: "ai", ui: "un", uan: "uang", un: "en", uang: "uan", ve: "ie", van: "ian", vn: "in" };
  let BOARD = null;
  function board() {
    if (BOARD) return BOARD;
    const L = (typeof PinyinData !== "undefined" && PinyinData.LESSONS) || [], out = { tone: [], init: [], fin: [] };
    const byId = {}; L.forEach((l, li) => { byId[l.id] = { l, li }; });
    const mk = (it, kind, li, grp) => {
      const raw = String(it.p).toLowerCase();
      const key = kind === "tone" ? "t" + (toneOf(it.p) || 5) : raw;
      const code = kind === "fin" ? raw.replace(/ü/g, "v") : raw;
      return { key, kind, code, p: it.p, ch: it.ch, ipa: it.ipa, vi: it.vi, li, grp, lv: LVL[key] || 2 };
    };
    const add = (id, kind, gi, row) => { const x = byId[id]; if (!x) return; const g = (x.l.groups || [])[gi]; if (!g) return; out[kind].push({ title: row || g.title, items: g.items.map((it) => mk(it, kind, x.li, row || g.title)) }); };
    add("p1", "tone", 0, "Thanh điệu");
    add("p3", "init", 0, "Môi"); add("p3", "init", 1, "Đầu lưỡi"); add("p4", "init", 0, "Gốc lưỡi"); add("p4", "init", 1, "Mặt lưỡi"); add("p5", "init", 0, "Cuốn lưỡi"); add("p5", "init", 1, "Lưỡi thẳng");
    add("p2", "fin", 0, "Đơn"); add("p6", "fin", 0, "Ghép"); add("p7", "fin", 0, "Mũi -n"); add("p7", "fin", 1, "Mũi -ng"); add("p8", "fin", 0, "Đầu i"); add("p8", "fin", 1, "Đầu u"); add("p8", "fin", 2, "Đầu ü");
    BOARD = out; return out;
  }
  const allItems = () => { const B = board(); return [...B.tone, ...B.init, ...B.fin].flatMap((r) => r.items); };

  // ---------- Tiến độ ----------
  const PU = () => { const u = Core.S.ui; return u.pron || (u.pron = {}); };
  const rec = (k) => PU()[k] || { s: 0, b: 0 };   // s: 0 chưa luyện, 1 đã nghe, 2 đã luyện (đạt bài nghe phân biệt); b: điểm tốt nhất /5
  const setRec = (k, o) => { PU()[k] = Object.assign({}, rec(k), o, { t: Date.now() }); try { Core.save(); } catch (e) {} };
  const STAGES = [[1, "Âm quen với người Việt", "Gần với âm tiếng Việt, luyện cho chắc"], [2, "Âm hay đọc lệch", "Bật hơi, ei/ou, en, x, sh, thanh 1 và 4"], [3, "Âm khó", "Cuốn lưỡi, z/c, ü, e, eng, thanh 3"]];

  // ---------- Ví dụ và bài nghe phân biệt ----------
  function examples(it, n) {
    sy(); let xs;
    if (it.kind === "tone") { const t = +it.key.slice(1); xs = SY.filter((x) => x.t === t); }
    else if (it.kind === "init") xs = it.code === "y" || it.code === "w" ? SY.filter((x) => x.i === it.code) : SY.filter((x) => x.i === it.code);
    else xs = SY.filter((x) => x.f === it.code && x.i !== "y" && x.i !== "w").concat(SY.filter((x) => x.f === it.code && (x.i === "y" || x.i === "w")));
    const seen = new Set(), out = [];
    for (const x of xs) { if (out.length >= (n || 8)) break; const c = chOf(x.s); if (!c || seen.has(x.s)) continue; seen.add(x.s); out.push({ s: x.s, ch: c }); }
    return out;
  }
  // Một câu hỏi: nghe một âm tiết, chọn cách viết đúng giữa 2 (hoặc 4 với thanh điệu) âm tiết chỉ khác đúng phần đang luyện
  function makeQ(it) {
    sy();
    if (it.kind === "tone") {
      const groups = {}; SY.forEach((x) => { const g = x.i + "|" + x.f; (groups[g] = groups[g] || {})[x.t] = x; });
      const cand = shuffle(Object.values(groups).filter((g) => [1, 2, 3, 4].filter((t) => g[t]).length >= 3));
      const t0 = +it.key.slice(1);
      for (const g of cand) {
        const opts = [1, 2, 3, 4].map((t) => g[t]).filter(Boolean); if (!opts.length) continue;
        const ans = t0 >= 1 && t0 <= 4 && g[t0] && Math.random() < 0.6 ? g[t0] : opts[Math.floor(Math.random() * opts.length)];
        return { opts: opts.map((x) => x.s), ans: ans.s, ch: chOf(ans.s) };
      }
      return null;
    }
    const other = PAIR[it.code]; if (!other) return null;
    const mine = shuffle(SY.filter((x) => (it.kind === "init" ? x.i === it.code : x.f === it.code)));
    for (const x of mine) {
      const y = it.kind === "init" ? IDX[other + "|" + x.f + "|" + x.t] : IDX[x.i + "|" + other + "|" + x.t];
      if (!y || !chOf(x.s) || !chOf(y.s) || y.s === x.s) continue;
      const ans = Math.random() < 0.5 ? x : y;
      return { opts: shuffle([x.s, y.s]), ans: ans.s, ch: chOf(ans.s), pair: disp(other) };
    }
    return null;
  }

  // ---------- Trang Luyện phát âm ----------
  const ui = () => { const u = Core.S.ui; return u.pronUi || (u.pronUi = { tab: "init" }); };
  const stars = (s) => `<i class="pr-bar s${s}"><u></u><u></u><u></u></i>`;
  const tile = (it) => { const r = rec(it.key); return `<button type="button" class="pr-t lv${it.lv} ${r.s >= 2 ? "done" : ""}" data-act="pr-open" data-v="${esc(it.key)}" aria-label="${esc(it.p)}, ${DIFF[it.lv]}"><span class="pr-top"><small>${DIFF[it.lv]}</small>${ic("volume-2")}</span><b class="pr-p">${esc(it.kind === "tone" ? it.p : it.p)}</b><span class="pr-ex"><span class="zh">${esc(it.ch)}</span> ${esc(it.kind === "tone" ? "" : it.ipa || "")}</span>${stars(r.s >= 2 ? 3 : r.s)}</button>`; };
  const block = (title, rows, cls) => `<section class="pcard pr-blk ${cls}"><header class="pr-bh"><h2>${title}</h2><small>${rows.reduce((a, r) => a + r.items.length, 0)} âm</small></header>${rows.map((r) => `<div class="pr-row"><span class="pr-rl">${esc(r.title)}</span><div class="pr-tiles">${r.items.map(tile).join("")}</div></div>`).join("")}</section>`;
  function pron() {
    K().setTab("pron");
    if (typeof PinyinData === "undefined" || !PinyinData.LESSONS) return K().show([], `<section class="pcard tone-pink"><p class="note">Chưa nạp được dữ liệu Pinyin.</p></section>`);
    const B = board(), all = allItems(), done = all.filter((x) => rec(x.key).s >= 2).length;
    const st = STAGES.map(([lv, t, d]) => { const xs = all.filter((x) => x.lv === lv); return { lv, t, d, n: xs.length, ok: xs.filter((x) => rec(x.key).s >= 2).length, xs }; });
    const cur = st.find((s) => s.ok < s.n) || st[st.length - 1];
    const next = cur.xs.find((x) => rec(x.key).s < 2) || cur.xs[0];
    const road = st.map((s, i) => `${i ? `<span class="pr-arr" aria-hidden="true">${ic("chevron-right")}</span>` : ""}<button type="button" class="pr-st ${s === cur ? "cur" : ""} ${s.ok >= s.n ? "full" : ""}" data-act="pr-stage" data-v="${s.lv}"><span class="pr-sth">${s === cur ? `<em>Đang ở đây</em>` : ""}<i class="pr-d lv${s.lv}">${DIFF[s.lv]}</i><small>${s.ok}/${s.n} âm</small></span><b>${esc(s.t)}</b><small>${esc(s.d)}</small><span class="stbar"><i style="width:${Math.round((s.ok / s.n) * 100)}%"></i></span></button>`).join("");
    K().show([], `<div class="ly-page pr">
      <section class="pcard tone-pink ly-hero"><div class="ly-hh"><span class="ly-hi">${pic("pron")}</span><div><h1>Luyện phát âm</h1><span class="ly-cnt">${done}/${all.length} âm đã luyện</span></div>
        ${next ? `<button type="button" class="ly-go" data-act="pr-open" data-v="${esc(next.key)}">Luyện tiếp <b>${esc(next.p)}</b> ${ic("chevron-right")}</button>` : ""}</div>
        <div class="ly-pills"><span>${ic("volume-2")} Nghe giọng mẫu</span><span>${ic("headphones")} Nghe phân biệt cặp dễ nhầm</span><span>${ic("mic")} Đọc theo, tự ghi âm</span></div>
        </section>
      <section class="pcard tone-lemon pr-py"><header class="pr-bh"><h2>Nhập môn Pinyin</h2><small>Cho người học từ số 0</small></header>
        <div class="pr-pyl">${PinyinData.LESSONS.map((l, i) => `<button type="button" class="pr-pyb" data-act="py-lesson" data-v="${i}"><em>Bài ${i + 1}</em><b>${esc(l.title)}</b><small>${esc(l.sub || "")}</small></button>`).join("")}</div>
        <div class="ly-links"><button type="button" class="ppill" data-act="py-total">${ic("crown")} Ôn tổng hợp 20 câu</button><button type="button" class="ppill" data-act="py-chart">${ic("table-2")} Bảng âm tiết (nghe mọi cách ghép)</button></div></section>
      <section class="pcard ly-road"><header class="pr-bh"><h2>Lộ trình luyện</h2></header><div class="pr-road">${road}</div></section>
      ${block("Thanh điệu", B.tone, "tone-lemon pr-tone")}
      <div class="pr-two">${block("Thanh mẫu", B.init, "tone-blue")}${block("Vận mẫu", B.fin, "tone-green")}</div>
      <p class="note">Độ khó tính cho người Việt: <b>Dễ</b> là âm gần tiếng Việt, <b>Vừa</b> là âm hay bị đọc lệch, <b>Khó</b> là âm tiếng Việt không có. Bấm vào một ô để nghe, đọc mẹo khẩu hình rồi làm bài nghe phân biệt 5 câu; đúng từ 4 câu là "đã luyện".</p></div>`);
  }

  // ---------- Bảng chi tiết một âm: mẹo khẩu hình, ví dụ, bài nghe phân biệt, tự ghi âm ----------
  let dq = null, recr = null, recUrl = "";
  const findItem = (k) => allItems().find((x) => x.key === k);
  function stopRec() { try { if (recr && recr.state !== "inactive") recr.stop(); } catch (e) {} recr = null; }
  function closeSheet() { stopRec(); if (recUrl) { try { URL.revokeObjectURL(recUrl); } catch (e) {} recUrl = ""; } document.getElementById("pr-sheet")?.remove(); dq = null; }
  function open(k) {
    const it = findItem(k); if (!it) return;
    if (!dq || dq.k !== k) dq = { k, i: 0, ok: 0, q: null, pick: null, on: false };
    if (rec(k).s < 1) setRec(k, { s: 1 });
    let el = document.getElementById("pr-sheet");
    if (!el) { el = document.createElement("div"); el.id = "pr-sheet"; el.className = "sheet-bg"; document.body.appendChild(el); el.addEventListener("click", onSheet); }
    const ex = examples(it, 8), r = rec(k), lesson = PinyinData.LESSONS[it.li];
    const pair = it.kind === "tone" ? "các thanh khác" : PAIR[it.code] ? disp(PAIR[it.code]) : "";
    const can = !!(navigator.mediaDevices && window.MediaRecorder);
    let quiz = "";
    if (dq.on) {
      if (dq.i >= 5) {
        quiz = `<div class="pr-res ${dq.ok >= 4 ? "ok" : ""}"><b>${dq.ok}/5 câu đúng</b><small>${dq.ok >= 4 ? "Đã luyện âm này. Muốn chắc hơn thì làm thêm lượt nữa." : "Chưa đạt 4/5. Nghe lại ví dụ rồi thử lần nữa nhé."}</small><div class="row"><button type="button" class="primary" data-q="again">Làm lượt mới</button></div></div>`;
      } else {
        if (!dq.q) dq.q = makeQ(it);
        const q = dq.q;
        quiz = q ? `<div class="pr-q"><div class="pr-qh"><small>Câu ${dq.i + 1}/5 · đúng ${dq.ok}</small><button type="button" class="primary" data-q="say">${ic("volume-2")} Nghe</button></div>
          <div class="pr-opts">${q.opts.map((o) => `<button type="button" class="pr-o ${dq.pick ? (o === q.ans ? "right" : o === dq.pick ? "wrong" : "") : ""}" data-q="pick" data-v="${esc(o)}" ${dq.pick ? "disabled" : ""}>${esc(o)}</button>`).join("")}</div>
          ${dq.pick ? `<div class="row"><span class="pr-fb">${dq.pick === q.ans ? "Đúng rồi!" : `Chưa đúng, đáp án là <b>${esc(q.ans)}</b> <span class="zh">${esc(q.ch)}</span>`}</span><button type="button" class="primary" data-q="next">${dq.i + 1 >= 5 ? "Xem kết quả" : "Câu tiếp"}</button></div>` : ""}</div>`
          : `<p class="note">Âm này chưa đủ cặp âm tiết để làm bài nghe phân biệt. Hãy nghe các ví dụ và đọc theo.</p><div class="row"><button type="button" class="primary" data-q="mark">Đánh dấu đã luyện</button></div>`;
      }
    }
    el.innerHTML = `<div class="sheet pr-sh" role="dialog" aria-label="Âm ${esc(it.p)}"><div class="sheet-h"><b><i class="pr-d lv${it.lv}">${DIFF[it.lv]}</i> ${esc(it.kind === "tone" ? "Thanh điệu" : it.kind === "init" ? "Thanh mẫu" : "Vận mẫu")}</b><button type="button" class="x" data-q="close" aria-label="Đóng">${ic("x")}</button></div>
      <div class="pr-big"><button type="button" class="pr-say" data-q="sayit" aria-label="Nghe âm mẫu">${ic("volume-2")}</button><div><b class="pr-bp">${esc(it.p)}</b>${it.ipa && it.kind !== "tone" ? `<small class="ipa">${esc(it.ipa)}</small>` : ""}<span class="zh">${esc(it.ch)}</span></div>${r.s >= 2 ? `<em class="pr-ok">${ic("circle-check")} Đã luyện · ${r.b}/5</em>` : ""}</div>
      <div class="pr-tip">${it.vi}</div>
      ${ex.length ? `<h4 class="h4">Ví dụ (bấm để nghe)</h4><div class="pr-exs">${ex.map((x) => `<button type="button" class="pychip" data-q="sayex" data-v="${esc(x.ch)}">${esc(x.s)} <small class="zh">${esc(x.ch)}</small></button>`).join("")}</div>` : ""}
      ${can ? `<div class="pr-recrow"><button type="button" class="${recr ? "primary recon" : "ghost"}" data-q="rec">${ic("mic")} ${recr ? "Dừng ghi" : "Ghi âm tôi đọc"}</button>${recUrl ? `<audio controls src="${recUrl}"></audio>` : `<small>Đọc theo các ví dụ rồi nghe lại để so với giọng mẫu (bản ghi chỉ nằm trên máy).</small>`}</div>` : ""}
      <h4 class="h4">Nghe phân biệt${pair ? ` với ${esc(pair)}` : ""}</h4>
      ${dq.on ? quiz : `<p class="note">5 câu: nghe một âm tiết rồi chọn cách viết đúng. Đúng từ 4 câu là đã luyện.</p><div class="row"><button type="button" class="primary" data-q="start">${ic("headphones")} Bắt đầu nghe phân biệt</button></div>`}
      <div class="row pr-foot"><button type="button" class="ghost" data-q="lesson" data-v="${it.li}">${ic("graduation-cap")} Bài ${it.li + 1}: ${esc(lesson ? lesson.title : "Pinyin")}</button><button type="button" class="ghost" data-q="nextsound">Âm tiếp theo ${ic("chevron-right")}</button></div></div>`;
  }
  function onSheet(e) {
    const el = document.getElementById("pr-sheet"); if (!el) return;
    if (e.target === el) { closeSheet(); return refresh(); }
    const b = e.target.closest("[data-q]"); if (!b || !dq) return;
    const a = b.dataset.q, it = findItem(dq.k);
    if (a === "close") { closeSheet(); return refresh(); }
    if (a === "sayit") return Core.speak(it.ch);
    if (a === "sayex") return Core.speak(b.dataset.v);
    if (a === "start" || a === "again") { Object.assign(dq, { on: true, i: 0, ok: 0, q: null, pick: null }); open(dq.k); if (dq.q) Core.speak(dq.q.ch); return; }
    if (a === "say") return dq.q && Core.speak(dq.q.ch);
    if (a === "pick") { if (dq.pick) return; dq.pick = b.dataset.v; const ok = dq.pick === dq.q.ans; if (ok) dq.ok++; try { Core.sfx(ok); } catch (er) {} return open(dq.k); }
    if (a === "next") { dq.i++; dq.q = null; dq.pick = null; if (dq.i >= 5) { const r = rec(dq.k); setRec(dq.k, { s: dq.ok >= 4 ? 2 : Math.max(1, r.s), b: Math.max(r.b || 0, dq.ok) }); } open(dq.k); if (dq.q) Core.speak(dq.q.ch); return; }
    if (a === "mark") { setRec(dq.k, { s: 2, b: 5 }); return open(dq.k); }
    if (a === "lesson") { const v = b.dataset.v; closeSheet(); return K().actions["py-lesson"](v); }
    if (a === "nextsound") { const L = allItems(), i = L.findIndex((x) => x.key === dq.k), nx = L.slice(i + 1).concat(L.slice(0, i)).find((x) => rec(x.key).s < 2) || L[(i + 1) % L.length]; stopRec(); dq = null; return open(nx.key); }
    if (a === "rec") return toggleRec();
  }
  async function toggleRec() {
    if (recr) { stopRec(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks = [];
      recr = new MediaRecorder(stream);
      recr.ondataavailable = (e) => chunks.push(e.data);
      recr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); if (recUrl) URL.revokeObjectURL(recUrl); recUrl = URL.createObjectURL(new Blob(chunks, { type: chunks[0] ? chunks[0].type : "audio/webm" })); recr = null; if (dq) open(dq.k); };
      recr.start(); if (dq) open(dq.k);
      setTimeout(() => { if (recr) stopRec(); }, 8000);
    } catch (e) { recr = null; try { K().toast("Không mở được micro. Hãy cho phép web dùng micro rồi thử lại."); } catch (er) {} }
  }
  const refresh = () => { if (K().tab === "pron" && document.querySelector(".ly-page.pr")) { K().keep(); pron(); } };

  // ---------- Trang Nghe chép & Nhại theo ----------
  const LV = () => { const u = Core.S.ui; return (u.study2 && u.study2.lv) || 1; };
  function listen() {
    K().setTab("listen");
    const lv = LV(), pills = `<div class="idtabs" role="group" aria-label="Chọn cấp">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" class="ppill ${lv === n ? "on" : ""}" data-act="ly-lv" data-v="${n}">HSK ${n}</button>`).join("")}</div>`;
    const vids = (() => { try { return (window.VideoLab && VideoLab.count && VideoLab.count()) || 0; } catch (e) { return 0; } })();
    const card = (act, tone, icon, t, d, steps, btn) => `<section class="pcard ${tone} ls-card"><header class="pc-h"><span class="pc-i">${pic(icon)}</span><h2>${t}</h2></header><p class="note">${d}</p><ol class="ls-steps">${steps.map((s) => `<li>${s}</li>`).join("")}</ol><div class="row"><button type="button" class="primary" data-act="${act}">${btn} ${ic("chevron-right")}</button></div></section>`;
    K().show([], `<div class="ly-page ls">
      <section class="pcard tone-lemon ly-hero"><div class="ly-hh"><span class="ly-hi">${pic("listen")}</span><div><h1>Nghe chép &amp; Nhại theo</h1><span class="ly-cnt">Câu theo cấp HSK ${lv}</span></div><button type="button" class="ly-go" data-act="st-dictate">Nghe chép ngay ${ic("chevron-right")}</button></div>
        <div class="ly-pills"><span>${ic("headphones")} Luyện tai bắt từng chữ</span><span>${ic("mic")} Luyện miệng nói theo giọng mẫu</span><span>${ic("circle-check")} Chấm ngay sau mỗi câu</span></div>${pills}</section>
      <div class="ls-grid">
        ${card("st-dictate", "tone-blue", "st-dictate", "Nghe chép", `Nghe một câu HSK ${lv} rồi gõ lại bằng chữ Hán hoặc pinyin. Mỗi lượt 5 câu.`, ["Bấm Nghe câu, nghe 1 đến 2 lần", "Gõ lại câu (chữ Hán hoặc pinyin)", "Bấm Kiểm tra, sai thì xem đáp án và nghe lại"], "Bắt đầu nghe chép")}
        ${card("st-shadow", "tone-pink", "st-shadow", "Nhại theo (Shadowing)", `Nghe câu mẫu HSK ${lv}, đọc theo ngay, ghi âm lại rồi so với giọng mẫu. Mỗi lượt 8 câu.`, ["Bấm Nghe, đọc theo ngay sau đó", "Bấm Ghi âm tôi, đọc lại cả câu", "Nghe bản ghi, ẩn pinyin hoặc nghĩa để thử sức"], "Bắt đầu nhại theo")}
      </div>
      <div class="ls-grid">
        <section class="pcard tone-lav ls-mini"><header class="pc-h"><span class="pc-i">${pic("video")}</span><h2>Nghe chép qua video</h2></header><p class="note">Dán link YouTube có phụ đề tiếng Trung để nghe chép và nhại theo từng câu trong video${vids ? ` (${vids} video có sẵn)` : ""}.</p><div class="row"><button type="button" class="ghost" data-act="tab" data-v="video">Mở Video ${ic("chevron-right")}</button></div></section>
        <section class="pcard tone-green ls-mini"><header class="pc-h"><span class="pc-i">${pic("pron")}</span><h2>Chưa nghe rõ từng âm?</h2></header><p class="note">Luyện phân biệt cặp âm dễ nhầm (zh/z, an/ang, thanh 2/thanh 3…) trước, nghe chép sẽ dễ hơn nhiều.</p><div class="row"><button type="button" class="ghost" data-act="tab" data-v="pron">Luyện phát âm ${ic("chevron-right")}</button></div></section>
      </div></div>`);
  }

  function register() {
    const A = K() && K().actions; if (!A) return;
    A["pr-open"] = (v) => open(v);
    A["pr-stage"] = (v) => { const xs = allItems().filter((x) => x.lv === +v), nx = xs.find((x) => rec(x.key).s < 2) || xs[0]; if (nx) open(nx.key); };
    A["ly-lv"] = (v) => { const u = Core.S.ui; (u.study2 || (u.study2 = { lv: 1 })).lv = +v; Core.save(); K().keep(); listen(); };
  }
  register();
  return { pron, listen, parse, makeQ, examples, board: () => board(), allItems };
})();
window.Luyen = Luyen;
