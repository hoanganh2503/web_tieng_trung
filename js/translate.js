// Luyện đọc & dịch: dịch từng câu, dịch đoạn văn (chấm theo bản mẫu), dán văn bản tự tạo bài.
// Nguồn: bài khóa (đoạn hội thoại có bản dịch) và kho câu ví dụ HSK có sẵn. Mọi thứ chạy trên máy, không gọi mạng hay khóa nào.
const Trans = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const strip = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  const han = (s) => /[㐀-鿿]/.test(s);
  const ui = () => { const u = Core.S.ui; const t = u.trn || (u.trn = {}); t.lv = t.lv || 1; t.done = t.done || {}; t.mine = t.mine || []; t.recent = t.recent || []; return t; };
  const crumbs = (t, mid) => (t ? [["Luyện đọc & dịch", "tr-home"], [t]] : []);   // trang chính là một mục riêng trên menu (tab "read")
  let page = "home";
  const THR = 55;   // điểm tối thiểu để tính là đúng ở bài dịch từng câu

  // ---------- Từ điển nội bộ (pinyin, nghĩa) ----------
  let dict = null, dictP = null;
  const ready = () => dictP || (dictP = Promise.all([1, 2, 3, 4, 5, 6, 7].map((n) => Core.ensureLevel(n))).then((ls) => { dict = new Map(); ls.forEach((a) => a.forEach((w) => { if (!dict.has(w.z)) dict.set(w.z, w); })); }).catch(() => { dict = dict || new Map(); }));
  const gl = (w) => (w ? String(w.sv || w.v || "").replace(/^(\([^)]*\)\s*)+/, "").split(/[;,(（]/)[0].trim() : "");
  function toks(zh) {
    return Core.segment(zh).filter(Boolean).map((z) => {
      let w = dict && dict.get(z), py = w ? w.p || "" : "", vi = gl(w);
      if (!w && han(z)) { const cs = [...z].map((c) => dict && dict.get(c)); py = cs.map((x) => (x && x.p) || "").join(" ").trim(); }
      return { z, py, vi, han: han(z) };
    });
  }

  // ---------- Chấm bản dịch: so độ trùng âm tiết (đơn và đôi) giữa bản của bạn và bản mẫu ----------
  const syl = (s) => strip(s).replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const grams = (a, n) => { const m = new Map(); for (let i = 0; i + n <= a.length; i++) { const k = a.slice(i, i + n).join(" "); m.set(k, (m.get(k) || 0) + 1); } return m; };
  function f1(a, b, n) {
    const A = grams(a, n), B = grams(b, n); let ta = 0, tb = 0, c = 0; A.forEach((v) => (ta += v)); B.forEach((v) => (tb += v));
    if (!ta || !tb) return 0; A.forEach((v, k) => { if (B.has(k)) c += Math.min(v, B.get(k)); });
    const p = c / ta, r = c / tb; return p + r ? (2 * p * r) / (p + r) : 0;
  }
  function score(user, sample) {
    const u = syl(user), s = syl(sample); if (!u.length || !s.length) return { pct: 0, miss: [], extra: [] };
    const pct = Math.round((0.65 * f1(u, s, 1) + 0.35 * f1(u, s, 2)) * 100);
    const orig = (t) => { const m = new Map(); String(t).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean).forEach((w) => { const k = strip(w); if (!m.has(k)) m.set(k, w); }); return m; };
    const oS = orig(sample), oU = orig(user), us = new Set(u), ss = new Set(s), miss = [...new Set(s)].filter((x) => !us.has(x) && x.length > 2).slice(0, 6).map((x) => oS.get(x) || x), extra = [...new Set(u)].filter((x) => !ss.has(x) && x.length > 2).slice(0, 4).map((x) => oU.get(x) || x);
    return { pct, miss, extra };
  }
  const verdict = (p) => (p >= 85 ? ["Rất tốt", "Bản dịch của bạn gần như trùng ý bản mẫu."] : p >= 65 ? ["Khá tốt", "Ý chính đã đúng, còn vài chỗ khác bản mẫu."] : p >= THR ? ["Tạm ổn", "Bạn đã nắm một phần ý, hãy xem lại các từ gợi ý bên dưới."] : ["Cần dịch lại", "Bản dịch còn lệch ý nhiều so với bản mẫu."]);
  const fb = (r) => { const [t, d] = verdict(r.pct); return `<div class="trfb ${r.pct >= THR ? "ok" : "no"}"><b>${t} · ${r.pct}%</b><span>${d}</span>${r.miss.length ? `<small>Chưa thấy trong bản dịch: <i>${r.miss.map(esc).join(", ")}</i></small>` : ""}${r.extra.length ? `<small>Có thể thừa hoặc khác bản mẫu: <i>${r.extra.map(esc).join(", ")}</i></small>` : ""}<small class="trnote">Chấm tự động theo độ trùng từ với bản mẫu, chỉ để tham khảo: dịch đúng ý bằng từ khác vẫn có thể bị điểm thấp.</small></div>`; };

  // ---------- Nguồn bài ----------
  function textsOf(lv) {
    const out = [];
    for (const tr of ["std"]) { let us = []; try { us = Core.units(tr, lv) || []; } catch (e) {} us.forEach((u) => ((u.reading && u.reading.texts) || []).forEach((t, i) => { if (t.lines && t.lines.length) out.push({ key: `${lv}:${u.key}:${i}`, title: t.title || "Bài đọc", tv: t.tv || "", unit: u.label || "", lines: t.lines }); })); }
    return out;
  }
  const lineZh = (t) => t.lines.map((l) => l.zh).join("");
  const lineVi = (t) => t.lines.map((l) => l.vi).join(" ");
  async function randomSents(lv, n) {
    const ws = await Core.ensureLevel(lv), all = Core.sentences(ws).filter((s) => s.vi && s.zh.length >= 4 && s.zh.length <= 24), a = all.slice();
    // Thêm câu từ Tatoeba (CC BY 2.0 FR) mà mọi từ đều nằm trong HSK 1..lv
    try {
      const have = new Set(); for (let l = 1; l <= lv; l++) { (await Core.ensureLevel(l)).forEach((w) => w.z && have.add(w.z)); }
      const covered = (z) => { const s = z.replace(/[^一-鿿]/g, ""); const dp = [true]; for (let i = 1; i <= s.length; i++) { dp[i] = false; for (let k = 1; k <= Math.min(5, i) && !dp[i]; k++) if (dp[i - k] && have.has(s.slice(i - k, i))) dp[i] = true; } return s.length > 0 && dp[s.length]; };
      (window.TATOEBA || []).forEach(([zh, vs]) => { if (zh.length <= 24 && covered(zh)) a.push({ zh, py: "", vi: vs[0], src: "Tatoeba" }); });
    } catch (e) {}
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, n).map((s) => ({ zh: s.zh, py: s.py || "", vi: s.vi }));
  }
  const pyOfLine = (l) => (Array.isArray(l.py) ? l.py.join(" ").replace(/\s+/g, " ").trim() : l.py || "");

  const lvChips = () => `<div class="idtabs" role="group" aria-label="Chọn cấp">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" class="ppill ${ui().lv === n ? "on" : ""}" data-act="tr-lv" data-v="${n}">HSK ${n}</button>`).join("")}</div>`;
  const doneCount = (ts) => ts.filter((t) => ui().done[t.key]).length;

  // ---------- Trang chính ----------
  async function home() { if (window.AppKit && AppKit.setTab) AppKit.setTab("read");
    page = "home"; await ready();
    const lv = ui().lv, ts = textsOf(lv), U = ui(), nx = ts.find((t) => !U.done[t.key]) || ts[0], dc = doneCount(ts);
    const doneList = Object.values(U.done).sort((a, b) => b.t - a.t).slice(0, 5);
    const mine = U.mine.slice().sort((a, b) => b.t - a.t);
    const recent = U.recent.slice(0, 4);
    AppKit.show(crumbs(), `<div class="dict tr">
      <section class="pcard tone-green trhead"><header class="pc-h"><span class="pc-i">${picOr("book-open")}</span><h2>Luyện đọc &amp; dịch</h2><span class="tsb">${ts.length} bài · HSK ${lv}</span></header>${lvChips()}</section>
      <div class="idgrid">
      <section class="pcard tone-lav"><header class="pc-h"><span class="pc-i">${picOr("message-circle")}</span><h2>Luyện dịch từng câu</h2></header>
        <div class="trcard"><div><b>Dịch từng câu ngẫu nhiên</b><small>Câu độc lập ở HSK ${lv}. Câu dịch chưa đạt sẽ quay lại cuối lượt.</small></div><button type="button" class="primary" data-act="tr-sent-rand">Bắt đầu</button></div>
        <div class="trcard"><div><b>Dịch từng câu theo bài</b><small>Dịch lần lượt từng câu của một bài khóa, xong bài sang bài mới.</small></div><button type="button" class="ghost" data-act="tr-sent-text" ${ts.length ? "" : "disabled"}>Chọn bài</button></div></section>
      <section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${picOr("pen-line")}</span><h2>Luyện dịch đoạn văn</h2></header>
        ${nx ? `<div class="trcard col"><small>${U.done[nx.key] ? "Bài đã dịch" : "Bài mới cho bạn"}</small><b class="zh">${esc(nx.title)}</b><small>${esc(nx.tv)}</small><p class="zh trprev">${esc(lineZh(nx).slice(0, 60))}${lineZh(nx).length > 60 ? "…" : ""}</p><small>${nx.lines.length} câu · ${esc(nx.unit)}: đã dịch ${dc}/${ts.length} bài</small><div class="row"><button type="button" class="primary" data-act="tr-par" data-v="${esc(nx.key)}">Dịch bài này</button><button type="button" class="ghost" data-act="tr-all">Tất cả bài</button></div></div>` : `<p class="note">Cấp này chưa có bài khóa để dịch. Hãy chọn HSK 1 đến 4.</p>`}</section></div>
      <div class="idgrid">
      <section class="pcard tone-peach"><header class="pc-h"><span class="pc-i">${picOr("notebook-pen")}</span><h2>Bài của bạn</h2></header>
        <p class="note">Tự tạo bài</p><button type="button" class="trbig" data-act="tr-paste">${ic("clipboard")} <b>Dán văn bản</b>${ic("chevron-right")}</button>
        <p class="note">Đã chấm</p>${doneList.length ? `<ul class="trlist">${doneList.map((d) => `<li><span>${esc(d.title)}</span><b class="${d.pct >= THR ? "ok" : "no"}">${d.pct}%</b></li>`).join("")}</ul>` : `<p class="trempty">Chưa có bài nào. Bài dịch xong sẽ hiện ở đây.</p>`}</section>
      <section class="pcard tone-yellow"><header class="pc-h"><span class="pc-i">${picOr("folder")}</span><h2>Bài học của tôi</h2></header>
        ${mine.length ? `<ul class="trlist">${mine.map((m) => `<li><button type="button" class="trlink" data-act="tr-mine-open" data-v="${esc(m.id)}">${esc(m.title)}<small>${m.sents.length} câu</small></button></li>`).join("")}</ul>` : `<p class="trempty">Bài bạn tạo bằng "Dán văn bản" sẽ nằm ở đây.</p>`}
        ${recent.length ? `<p class="note">Làm gần đây</p><ul class="trlist">${recent.map((r) => `<li><span>${esc(r.title)}</span><small>${esc(r.kind)}</small></li>`).join("")}</ul>` : ""}</section></div></div>`);
  }
  async function all() {
    page = "all"; await ready(); const lv = ui().lv, ts = textsOf(lv);
    AppKit.show(crumbs("Tất cả bài"), `<div class="dict tr"><section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${picOr("list-checks")}</span><h2>Tất cả bài · HSK ${lv}</h2></header>${lvChips()}
      ${ts.length ? `<div class="tslessons">${ts.map((t) => { const d = ui().done[t.key]; return `<button type="button" class="tslesson ${d ? "fin" : ""}" data-act="tr-par" data-v="${esc(t.key)}"><b class="zh">${esc(t.title)}</b><small>${esc(t.tv)} · ${t.lines.length} câu</small><em>${d ? "Đã dịch " + d.pct + "%" : "Chưa dịch"}</em></button>`; }).join("")}</div>` : `<p class="note">Cấp này chưa có bài khóa.</p>`}</section></div>`);
  }

  // ---------- Dịch từng câu ----------
  let ts = null;   // {title, q, i, res, ok, tot, again, kind}
  const zhTap = (zh) => { const tk = toks(zh), tail = (String(zh).match(/[。！？!?；;，,、]+$/) || [""])[0]; return tk.map((t) => (t.han ? `<button type="button" class="trw" data-act="tr-word" data-v="${esc(t.z)}">${esc(t.z)}</button>` : esc(t.z))).join("") + (tail && !tk.map((t) => t.z).join("").endsWith(tail) ? esc(tail) : ""); };
  function sentView() {
    const q = ts.q;
    if (ts.i >= q.length) {
      const acc = ts.tot ? Math.round((ts.ok / ts.tot) * 100) : 0;
      try { Core.finish("tr:" + Core.dayStr() + ":" + ts.kind, "trans", { correct: ts.ok, total: ts.tot, stars: acc >= 90 ? 3 : acc >= 70 ? 2 : acc >= 40 ? 1 : 0 }); } catch (e) {}
      return AppKit.show(crumbs(ts.title), `<div class="dict tr"><section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("circle-check")}</span><h2>Dịch xong rồi</h2></header><p class="note">Bạn đạt ${ts.ok}/${ts.tot} lượt dịch (${acc}%).</p><div class="row"><button type="button" class="primary" data-act="${ts.kind === "rand" ? "tr-sent-rand" : "tr-sent-text"}">Dịch tiếp</button><button type="button" class="ghost" data-act="tr-home">Về Luyện đọc &amp; dịch</button></div></section></div>`);
    }
    const c = q[ts.i], r = ts.res;
    AppKit.show(crumbs(ts.title), `<div class="dict tr trs"><section class="pcard tone-lav"><header class="pc-h"><span class="pc-i">${picOr("message-circle")}</span><h2>Câu ${ts.i + 1} / ${q.length}</h2><span class="tsbs"><button type="button" class="tsb" data-act="tr-say" title="Nghe">${ic("volume-2")}</button><button type="button" class="tsb" data-act="tr-py" title="Hiện pinyin">${ic("languages")}</button></span></header>
      <p class="trzh zh">${zhTap(c.zh)}</p>${ts.py ? `<p class="trpy">${esc(c.py || toks(c.zh).map((t) => t.py).filter(Boolean).join(" "))}</p>` : ""}
      <label class="pfield"><small>Dịch sang tiếng Việt</small><input id="tr-in" class="typein" autocomplete="off" spellcheck="false" ${r ? "disabled" : ""} value="${esc(ts.val || "")}"></label>
      ${r ? `${fb(r)}<div class="trsample"><small>Bản mẫu</small><p>${esc(c.vi)}</p></div><div class="row"><button type="button" class="primary" data-act="tr-next">Tiếp <kbd>Enter</kbd></button></div>` : `<div class="row"><button type="button" class="primary" data-act="tr-check">Kiểm tra</button><button type="button" class="ghost" data-act="tr-skip">Bỏ qua</button></div>`}</section></div>`);
    if (!r) { const el = document.getElementById("tr-in"); if (el) el.focus({ preventScroll: true }); }
  }
  async function startSents(title, q, kind) { await ready(); ts = { title, q: q.slice(), i: 0, res: null, ok: 0, tot: 0, again: 0, kind, py: false, val: "" }; remember(title, "Dịch từng câu"); sentView(); }
  function remember(title, kind) { const U = ui(); U.recent = [{ title, kind, t: Date.now() }, ...U.recent.filter((x) => x.title !== title || x.kind !== kind)].slice(0, 8); Core.save(); }
  function check() {
    if (!ts || ts.res) return; const el = document.getElementById("tr-in"); ts.val = el ? el.value : ""; if (!ts.val.trim()) return;
    const c = ts.q[ts.i], r = score(ts.val, c.vi); ts.res = r; ts.tot++;
    if (r.pct >= THR) ts.ok++; else if (ts.again < 30) { ts.q.push(c); ts.again++; }
    try { Core.sfx && Core.sfx(r.pct >= THR ? "ok" : "no"); } catch (e) {}
    sentView();
  }
  const nextSent = () => { if (!ts || !ts.res) return; ts.i++; ts.res = null; ts.val = ""; sentView(); };

  // ---------- Dịch đoạn văn ----------
  let pr = null;   // {t, res}
  async function par(key) {
    await ready(); const lv = +String(key).split(":")[0] || ui().lv, t = textsOf(lv).find((x) => x.key === key); if (!t) return home();
    const prev = ui().done[key]; pr = { t, res: prev ? { pct: prev.pct, miss: prev.miss || [], extra: [], text: prev.text || "" } : null };
    parView();
  }
  function parView() {
    const t = pr.t, r = pr.res;
    AppKit.show(crumbs(t.title), `<div class="dict tr trp"><section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${picOr("pen-line")}</span><h2>${esc(t.title)}</h2><span class="tsb">${esc(t.tv)}</span></header>
      <div class="trpara">${t.lines.map((l) => `<p><b>${esc(l.who || "")}</b><span class="zh">${zhTap(l.zh)}</span></p>`).join("")}</div>
      <label class="pfield"><small>Dịch cả đoạn sang tiếng Việt (mỗi lời thoại một dòng hoặc viết liền đều được)</small><textarea id="tr-ta" rows="7" class="typein trta" ${r && !r.redo ? "" : ""}>${esc(r ? r.text || "" : "")}</textarea></label>
      ${r ? `${fb(r)}<div class="trsample"><small>Bản mẫu</small>${t.lines.map((l) => `<p>${esc(l.who ? l.who + ": " : "")}${esc(l.vi)}</p>`).join("")}</div>` : ""}
      <div class="row"><button type="button" class="primary" data-act="tr-par-check">${r ? "Chấm lại" : "Chấm bài"}</button><button type="button" class="ghost" data-act="tr-all">Tất cả bài</button></div></section></div>`);
  }
  function parCheck() {
    const el = document.getElementById("tr-ta"); const text = el ? el.value : ""; if (!text.trim()) return AppKit.toast("Hãy dịch vài câu trước khi chấm.");
    const r = score(text, lineVi(pr.t)); r.text = text; pr.res = r;
    const U = ui(); U.done[pr.t.key] = { key: pr.t.key, title: pr.t.title, pct: r.pct, miss: r.miss, text, t: Date.now() }; remember(pr.t.title, "Dịch đoạn văn");
    try { Core.finish("trp:" + pr.t.key, "trans", { correct: r.pct >= THR ? 1 : 0, total: 1, stars: r.pct >= 85 ? 3 : r.pct >= 65 ? 2 : r.pct >= THR ? 1 : 0 }); } catch (e) {}
    parView();
  }

  // ---------- Dán văn bản tự tạo bài ----------
  function paste(msg) {
    AppKit.show(crumbs("Dán văn bản"), `<div class="dict tr"><section class="pcard tone-peach"><header class="pc-h"><span class="pc-i">${picOr("clipboard")}</span><h2>Dán văn bản</h2></header>
      <p class="note">Dán một đoạn tiếng Trung. Web tự cắt câu, thêm pinyin và nghĩa từng từ lấy từ từ điển HSK có sẵn trong máy. Không gửi văn bản đi đâu.${msg ? ` <b>${esc(msg)}</b>` : ""}</p>
      <label class="pfield"><small>Tên bài</small><input id="tr-title" class="typein" maxlength="60" placeholder="Ví dụ: Thư gửi bạn"></label>
      <label class="pfield"><small>Văn bản tiếng Trung</small><textarea id="tr-text" rows="8" class="typein trta" placeholder="我今天去超市买东西。……"></textarea></label>
      <div class="row"><button type="button" class="primary" data-act="tr-paste-go">Tạo bài</button><button type="button" class="ghost" data-act="tr-home">Quay lại</button></div></section></div>`);
  }
  async function pasteGo() {
    await ready(); const text = (document.getElementById("tr-text") || {}).value || "", title = ((document.getElementById("tr-title") || {}).value || "").trim();
    if (!han(text)) return paste("Chưa thấy chữ Hán trong văn bản.");
    const parts = text.split(/(?<=[。！？!?；;])|\n+/).map((s) => s.trim()).filter((s) => han(s)).slice(0, 80);
    if (!parts.length) return paste("Chưa cắt được câu nào.");
    const sents = parts.map((zh) => { const tk = toks(zh); return { zh, py: tk.map((t) => t.py).filter(Boolean).join(" "), gl: tk.filter((t) => t.han && t.vi).map((t) => [t.z, t.vi]) }; });
    const U = ui(), id = "m" + Date.now().toString(36); U.mine.push({ id, title: title || parts[0].slice(0, 12), sents, t: Date.now() }); Core.save(); mineOpen(id);
  }
  function mineOpen(id) {
    const m = ui().mine.find((x) => x.id === id); if (!m) return home(); remember(m.title, "Bài của bạn");
    AppKit.show(crumbs(m.title), `<div class="dict tr"><section class="pcard tone-peach"><header class="pc-h"><span class="pc-i">${picOr("notebook-pen")}</span><h2>${esc(m.title)}</h2><span class="tsb">${m.sents.length} câu</span></header>
      <p class="note">Chạm vào từ để mở từ điển. Nghĩa từng từ lấy tự động, chỉ để tham khảo, không phải bản dịch chuẩn.</p>
      <ol class="trsl">${m.sents.map((s, i) => `<li><p class="zh trzh">${zhTap(s.zh)}</p><p class="trpy">${esc(s.py)}</p>${s.gl.length ? `<p class="trgl">${s.gl.map(([z, v]) => `<span><b class="zh">${esc(z)}</b> ${esc(v)}</span>`).join("")}</p>` : ""}<button type="button" class="tsb" data-act="tr-say-s" data-v="${esc(id)}:${i}" title="Nghe">${ic("volume-2")}</button></li>`).join("")}</ol>
      <div class="row"><button type="button" class="ghost" data-act="tr-home">Quay lại</button><button type="button" class="ghost danger" data-act="tr-mine-del" data-v="${esc(id)}">Xóa bài</button></div></section></div>`);
  }

  function register() {
    const A = AppKit.actions;
    A["tr-home"] = () => home(); A["tr-all"] = () => all();
    A["tr-lv"] = (v) => { ui().lv = +v; Core.save(); ({ all, pick: () => A["tr-sent-text"]() }[page] || home)(); };
    A["tr-sent-rand"] = async () => { await ready(); const q = await randomSents(ui().lv, 10); if (!q.length) return AppKit.toast("Cấp này chưa có câu để dịch."); startSents("Dịch ngẫu nhiên · HSK " + ui().lv, q, "rand"); };
    A["tr-sent-text"] = async () => {
      page = "pick"; await ready(); const tsx = textsOf(ui().lv);
      AppKit.show(crumbs("Chọn bài"), `<div class="dict tr"><section class="pcard tone-lav"><header class="pc-h"><span class="pc-i">${picOr("list-checks")}</span><h2>Chọn bài để dịch từng câu</h2></header>${lvChips()}<div class="tslessons">${tsx.map((t) => `<button type="button" class="tslesson" data-act="tr-sent-pick" data-v="${esc(t.key)}"><b class="zh">${esc(t.title)}</b><small>${esc(t.tv)} · ${t.lines.length} câu</small></button>`).join("") || `<p class="note">Cấp này chưa có bài khóa.</p>`}</div></section></div>`);
    };
    A["tr-sent-pick"] = (v) => { const t = textsOf(+String(v).split(":")[0]).find((x) => x.key === v); if (t) startSents(t.title, t.lines.filter((l) => l.zh && l.vi && han(l.zh)).map((l) => ({ zh: l.zh, py: pyOfLine(l), vi: l.vi })), "text"); };
    A["tr-check"] = () => check(); A["tr-next"] = () => nextSent();
    A["tr-skip"] = () => { if (!ts || ts.res) return; ts.res = { pct: 0, miss: [], extra: [] }; ts.tot++; if (ts.again < 30) { ts.q.push(ts.q[ts.i]); ts.again++; } sentView(); };
    A["tr-say"] = () => { if (ts && ts.q[ts.i]) try { Core.speak(ts.q[ts.i].zh); } catch (e) {} };
    A["tr-py"] = () => { if (ts) { ts.val = (document.getElementById("tr-in") || {}).value || ts.val; ts.py = !ts.py; sentView(); } };
    A["tr-word"] = (v) => { if (typeof Dict !== "undefined" && Dict.open) Dict.open(v); };
    A["tr-par"] = (v) => par(v); A["tr-par-check"] = () => parCheck();
    A["tr-paste"] = () => paste(); A["tr-paste-go"] = () => pasteGo();
    A["tr-mine-open"] = (v) => mineOpen(v);
    A["tr-mine-del"] = (v) => { const U = ui(); U.mine = U.mine.filter((x) => x.id !== v); Core.save(); home(); };
    A["tr-say-s"] = (v) => { const [id, i] = String(v).split(":"), m = ui().mine.find((x) => x.id === id); if (m && m.sents[+i]) try { Core.speak(m.sents[+i].zh); } catch (e) {} };
    document.addEventListener("keydown", (e) => {
      if (!document.querySelector(".dict.trs") || e.isComposing || e.key !== "Enter" || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.target && e.target.id === "tr-in" && !e.target.disabled) { e.preventDefault(); check(); }
      else if (ts && ts.res && !(e.target && /^(BUTTON|A|TEXTAREA)$/.test(e.target.tagName))) { e.preventDefault(); nextSent(); }
    });
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  return { home, score, textsOf, ready };
})();
