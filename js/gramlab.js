// Luyện ngữ pháp: bài hướng dẫn từng bước + luyện 20/40 câu cho từng điểm ngữ pháp HSK 1 đến 6.
// Câu hỏi được tạo từ chính các câu ví dụ của điểm ngữ pháp (CURR.gd, CURR.gx). Không cần máy chủ; tiến độ lưu ở Core.S.ui.gl.
const GramLab = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const strip = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ü/g, "u").replace(/đ/g, "d").toLowerCase();
  const PUNCT = /[，。！？、；：,.!?;:"“”'‘’…（）()\-—《》\s]/;
  const norm = (s) => String(s || "").split("").filter((c) => !PUNCT.test(c)).join("");
  const pyKey = (s) => strip(s).replace(/[^a-z]/g, "");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const U = () => { const u = Core.S.ui; return u.gl || (u.gl = {}); };
  const rec = (p) => U()[p.g.zh] || (U()[p.g.zh] = { l: 0, n: 0, b20: 0, b40: 0 });
  const stage = (r) => (r.b40 >= 90 || r.b20 >= 100 ? 3 : Math.max(r.b20 || 0, r.b40 || 0) >= 80 ? 2 : r.l || r.n ? 1 : 0);
  const RANK = ["Chưa học", "Làm quen", "Đã nắm", "Thuần thục"];
  const crumbs = (...t) => (t.length ? [["Luyện ngữ pháp", "st-grammar"], ...t.map((x) => [x])] : []);   // trang chính là một mục riêng trên menu (tab "gram")
  const LV = () => Core.S.ui.glLv || 1;
  const cr = (p, ...t) => (p && p.head ? p.head.concat(t.map((x) => [x])) : crumbs(p.g.zh, ...t));
  const isMsu = (lv) => !!(lv && Core.TRACKS && Core.TRACKS.msu && Core.TRACKS.msu.levels.includes(+lv));
  let pts = [], pool = [], cur = null, L = null, S = null;

  // ---------- Dữ liệu ----------
  const exOf = (g) => {
    const out = [], seen = new Set();
    const add = (zh, vi, py) => { if (!zh || seen.has(zh)) return; seen.add(zh); out.push({ zh, vi: vi || "", py: Array.isArray(py) ? py.filter(Boolean) : String(py || "").split(/\s+/).filter(Boolean) }); };
    (g.d.ex || []).forEach((e) => add(e[0], e[1], e[2]));
    ((window.CURR && CURR.gx && CURR.gx[g.zh]) || []).forEach((e) => add(e[0], e[1], e[2]));
    out.forEach((e) => { if (!e.py.length) e.py = pyArr(e.zh); });   // câu Duy soạn để trống pinyin: tự ghép
    return out;
  };
  // Kho câu soạn tay (data/unit-sents-h*.js, dùng chung với phần Học): nạp lười theo cấp, chỉ lấy câu chứa đúng từ khóa của điểm ngữ pháp và không vượt cấp.
  const usLoaded = {}, wsDone = {}, WSE = []; let gxP = null;
  const loadGX = () => gxP || (gxP = Promise.all(["gram_extra.js", "gram_extra2.js", "gram_extra3.js", "gram_extra4.js", "gram_extra5.js", "gram_extra6.js", "gram_extra7.js","gram_extra8.js","gram_extra9.js","gram_extra10.js","gram_extra11.js"].map((f) => new Promise((r) => { const s = document.createElement("script"); s.src = "data/" + f + "?v=3"; s.onload = s.onerror = r; document.head.appendChild(s); }))));
  const loadUS = (lv) => { const n = Math.min(4, lv || 1); return Promise.all([1, 2, 3, 4].filter((k) => k <= n).map((k) => usLoaded[k] || (usLoaded[k] = new Promise((r) => { const s = document.createElement("script"); s.src = "data/unit-sents-h" + k + ".js?v=27"; s.onload = s.onerror = r; document.head.appendChild(s); })))); };
  const SYL = /^(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcswy])?[aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+(?:ng(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|n(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜg]))?/i;
  const pyArr = (zh) => {
    let s = ""; try { s = (window.Study && Study.usPy(zh)) || ""; } catch (e) { return []; }
    const out = [];
    for (const chunk of s.split(/\s+/)) { let w = chunk.replace(/[.,!?;:]/g, ""); if (!w) continue; if (/[一-鿿]/.test(w)) return []; for (const part of w.split("'")) { let r = part; while (r) { const m = r.match(SYL); if (!m) return []; out.push(m[0]); r = r.slice(m[0].length); } } }
    return out.length === [...zh].filter((c) => !PUNCT.test(c)).length ? out : [];
  };
  function harvest(p, lv) {
    if (p.us) return; p.us = 1;
    { const sb = window.SoanBai && SoanBai.of(p.g.zh); if (sb && sb.ok) return; }   // điểm Duy đã duyệt: chỉ dùng ví dụ trong file soạn bài
    const seen = new Set(p.ex.map((e) => e.zh));
    ((window.GXN && GXN[p.g.zh]) || []).forEach((x) => { if (!x[0] || !x[1] || seen.has(x[0]) || (window.SoanBai && SoanBai.dropped(x[0]))) return; try { if (window.Study && Study.sentLv(x[0]) > lv + 2) return; } catch (e) {} seen.add(x[0]); p.ex.push({ zh: x[0], vi: x[1], py: pyArr(x[0]) }); });
    // 2026-11-28: tắt tự nhặt câu theo từ khóa (vd. điểm 结果补语“好” nhặt nhầm 你好吗、我很好). Chỉ dùng câu soạn riêng cho từng điểm.
    if (!window.GL_AUTO_HARVEST) return;
    const forms = p.f.filter((t) => t), U0 = (window.USENT || []).concat(WSE);
    // Mẫu nhiều vế (虽然……但是……, 越A越B...): lấy từ trường f và tên điểm ngữ pháp, câu phải chứa đủ các vế theo thứ tự.
    const pats = []; [...(p.g.d.f || []), p.g.zh].forEach((s) => { const parts = String(s).split(/[^一-鿿]+/).filter(Boolean); if (parts.length >= 2 && !pats.some((q) => q.join("|") === parts.join("|"))) pats.push(parts); });
    const hitPat = (zh) => pats.some((q) => { let at = 0; return q.every((w) => { const i = zh.indexOf(w, at); if (i < 0) return false; at = i + w.length; return true; }); });
    if ((!forms.length && !pats.length) || !U0.length) return;
    const cand = [];
    for (const x of U0) {
      const zh = x[0], vi = x[1]; if (!zh || !vi || seen.has(zh)) continue;
      const n = norm(zh).length; if (n < 4 || n > 16) continue;
      if (!hitPat(zh) && !forms.some((f) => zh.includes(f))) continue;
      seen.add(zh); cand.push({ zh, vi, ep: x[2] || "" });
    }
    const good = [];
    for (const c of shuffle(cand)) {
      if (good.length >= 26) break;
      const toks = Core.segment(c.zh); if (!hitPat(c.zh) && !forms.some((f) => toks.includes(f))) continue;
      try { if (window.Study && Study.sentLv(c.zh) > lv) continue; } catch (e) {}
      let py = []; if (c.ep) { const a = String(c.ep).replace(/[.,!?;:，。！？、；：]/g, "").split(/\s+/).filter(Boolean); if (a.length === [...c.zh].filter((ch) => !PUNCT.test(ch)).length) py = a; } if (!py.length) py = pyArr(c.zh);
      good.push({ zh: c.zh, vi: c.vi, py });
    }
    good.forEach((e) => p.ex.push(e));
  }
  async function load(lv) {
    try { await Core.ensureLevel(lv); } catch (e) {}
    try { await Promise.all([loadUS(lv), loadGX()]); if (window.Study) await Study.ready(); } catch (e) {}
    for (let n = 1; n <= Math.min(lv, 6); n++) if (!wsDone[n]) { wsDone[n] = 1; try { (await Core.ensureLevel(n)).forEach((w) => { if (w.e && w.ev && String(w.e).length <= 24) WSE.push([w.e, w.ev, w.ep || ""]); }); } catch (e) {} }
    const seen = new Set(), out = [];
    let units = []; try { units = Core.units(isMsu(lv) ? "msu" : "std", lv) || []; } catch (e) {}
    units.forEach((u) => (u.grammar || []).forEach((g) => {
      if (!g.d || seen.has(g.zh)) return;
      const ex = exOf(g); if (ex.length < 2) return;
      seen.add(g.zh); out.push({ g, unit: u.label + (u.title ? " · " + u.title : ""), ex, f: (g.d.f || []).filter((t) => t && t.length <= 6 && !/[…\.]/.test(t)) });
    }));
    pts = out; pool = [...new Set(out.flatMap((p) => p.f).filter((t) => t.length <= 4))];
    return out;
  }
  const formIn = (p, zh) => p.f.find((t) => zh.includes(t) && zh.length > t.length + 1) || "";
  const sylOf = (e, form) => {
    const chars = [...e.zh].filter((c) => !PUNCT.test(c)); if (chars.length !== e.py.length) return "";
    const i = e.zh.indexOf(form); if (i < 0) return "";
    const before = [...e.zh.slice(0, i)].filter((c) => !PUNCT.test(c)).length;
    return e.py.slice(before, before + [...form].length).join("");
  };
  const FILL = ["了", "的", "吗", "呢", "吧", "在", "把", "被", "过", "着", "很", "也", "都", "就", "才", "还", "又", "不", "没"];
  const distract = (p, form, zh, k) => {
    const bad = (t) => !t || t === form || zh.includes(t) || form.includes(t) || t.includes(form);
    const a = shuffle((p.g.d.a || []).map(String)).filter((t) => !bad(t) && t.length <= 6 && !/[…\.]/.test(t));
    const rest = shuffle(p.pool ? p.pool.slice() : [...pool, ...FILL]).filter((t) => !bad(t) && !a.includes(t) && Math.abs(t.length - form.length) <= 1);
    return [...a, ...rest].slice(0, k);
  };
  const mark = (zh, forms) => { const f = (forms || []).find((t) => t && zh.includes(t)); return f ? esc(zh).split(esc(f)).join(`<mark>${esc(f)}</mark>`) : esc(zh); };
  // Giải thích ngắn: lấy câu đầu của quy tắc có sẵn trong dữ liệu điểm ngữ pháp, không tự bịa thêm.
  const expl = (p) => { const l = String(p.g.d.r || "").split("\n").filter(Boolean)[0] || ""; const m = l.match(/^.+?[.。!?]\s|^.+?[.。]$/); let s = (m ? m[0] : l).trim(); if (s.length > 150) s = s.slice(0, 147).replace(/[\s,;，、]+\S*$/, "") + "…"; return s; };
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const pyOf = (e) => cap(e.py.join(" ").replace(/ r(?= |$)/g, "r"));   // 儿化: "nǎ r" → "nǎr"

  // ---------- Tạo câu hỏi ----------
  function mk(p, e, t) {
    const form = formIn(p, e.zh);
    if (t === "pick" || t === "type") {
      if (!form) return null;
      const ix = e.zh.indexOf(form), q = { t, e, form, blank: e.zh.replace(form, "＿＿"), pre: e.zh.slice(0, ix), post: e.zh.slice(ix + form.length) };
      if (t === "pick") { const d = distract(p, form, e.zh, 3); if (d.length < 2) return null; q.opts = shuffle([form, ...d]); q.ans = q.opts.indexOf(form); }
      else { q.py = sylOf(e, form); q.bl = [{ a: form, py: q.py }]; }
      return q;
    }
    if (t === "fill") {
      const toks = Core.segment(e.zh).filter(Boolean); if (toks.length < 4 || toks.length > 9) return null;
      const real = toks.map((w, i) => i).filter((i) => norm(toks[i]) && norm(toks[i]).length <= 4); if (real.length < 3) return null;
      const fi = form ? real.find((i) => toks[i].includes(form)) : undefined, pick = fi != null ? [fi] : [], want = Math.random() < 0.5 ? 2 : 3;
      shuffle(real).forEach((i) => { if (pick.length < want && !pick.includes(i)) pick.push(i); });
      pick.sort((a, b) => a - b); let cc = 0; const before = toks.map((w) => { const b = cc; cc += norm(w).length; return b; });
      const aligned = [...e.zh].filter((c) => !PUNCT.test(c)).length === e.py.length;
      return { t, e, form, toks, pick, bl: pick.map((i) => ({ a: toks[i], py: aligned ? e.py.slice(before[i], before[i] + norm(toks[i]).length).join("") : "" })) };
    }
    if (t === "neg") {
      const z = e.zh; if (!e.vi || /[？?]|吗|呢|谁|什么|哪|几|怎么|没/.test(z) || (z.match(/是/g) || []).length !== 1) return null;
      const at = z.indexOf("是"), toks = Core.segment(z); if (norm(z).length > 16) return null;
      const neg = at > 0 && z[at - 1] === "不";
      if (!neg && !(toks.includes("是") && at > 0 && !/[就可但还于或总]/.test(z[at - 1]))) return null;
      if (neg && !toks.some((w) => w === "不是" || w === "不")) return null;
      const nz = neg ? z.slice(0, at - 1) + z.slice(at) : z.slice(0, at) + "不" + z.slice(at);
      const chars = [...z].filter((c) => !PUNCT.test(c)), pos = [...z.slice(0, at)].filter((c) => !PUNCT.test(c)).length, aligned = chars.length === e.py.length;
      let py = "";
      if (aligned) { const a = e.py.slice(); if (neg) a.splice(pos - 1, 1); else a.splice(pos, 0, "bu"); py = a.join(""); }
      return { t, e, form, goal: neg ? "khẳng định" : "phủ định", bl: [{ a: nz, py }] };
    }
    if (t === "trans") {
      if (!e.vi || norm(e.zh).length > 14) return null;
      const aligned = [...e.zh].filter((c) => !PUNCT.test(c)).length === e.py.length;
      return { t, e, form, bl: [{ a: e.zh, py: aligned ? e.py.join("") : "" }] };
    }
    if (t === "listen") {
      const o = shuffle(p.ex.filter((x) => x !== e && norm(x.zh).length >= 3)).slice(0, 2).map((x) => x.zh); if (o.length < 2) return null;
      const opts = shuffle([e.zh, ...o]); return { t, e, form, opts, ans: opts.indexOf(e.zh) };
    }
    if (t === "order") {
      const toks = Core.segment(e.zh).filter(Boolean); if (toks.length < 3 || toks.length > 8) return null;
      let bank = shuffle(toks.map((w, i) => i)), k = 0; while (bank.every((v, i) => v === i) && k++ < 6) bank = shuffle(bank);
      return { t, e, toks, bank, form };
    }
    if (t === "pickzh") {
      if (!e.vi) return null; const o = shuffle(p.ex.filter((x) => x !== e)).slice(0, 2).map((x) => x.zh); if (o.length < 2) return null;
      const opts = shuffle([e.zh, ...o]); return { t, e, form, opts, ans: opts.indexOf(e.zh) };
    }
    if (t === "fix") {
      if (!form) return null; const d = distract(p, form, e.zh, 1)[0]; if (!d) return null;
      const bad = e.zh.replace(form, d), toks = Core.segment(bad).filter(Boolean); if (toks.length < 3 || toks.length > 9) return null;
      const pos = norm(e.zh.slice(0, e.zh.indexOf(form))).length, end = pos + d.length; let at = 0, wrong = -1;
      toks.forEach((w, i) => { const s = at, f = at + w.length; at = f; if (wrong < 0 && s < end && f > pos) wrong = i; });
      if (wrong < 0) return null; const fo = [form, d, ...distract(p, form, bad, 3)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3); if (!fo.includes(form)) fo[0] = form; return { t, e, form, bad, toks, wrong, d, py: sylOf(e, form), fopts: shuffle(fo) };
    }
    if (t === "judge") {
      if (!form || !e.vi) return null;
      const toks = Core.segment(e.zh).filter(Boolean), real = toks.map((w, i) => i).filter((i) => norm(toks[i]));
      let show = e.zh, truth = true;
      if (Math.random() < 0.5 && real.length >= 4) {
        const fi = real.find((i) => toks[i].includes(form)), pos = real.indexOf(fi);
        const nb = pos < 0 ? -1 : pos + 1 < real.length ? real[pos + 1] : real[pos - 1];
        if (pos >= 0 && nb >= 0) { const s = toks.slice(), a = Math.min(fi, nb), b = Math.max(fi, nb); [s[a], s[b]] = [s[b], s[a]]; const bad = s.join(""); if (bad !== e.zh) { show = bad; truth = false; } }
      }
      return { t, e, form, show, truth, opts: ["Câu đúng", "Câu sai"], ans: truth ? 0 : 1 };
    }
    if (t === "pickvi") {
      if (!e.vi) return null;
      const o = shuffle([...new Set(p.ex.filter((x) => x !== e && x.vi && x.vi !== e.vi).map((x) => x.vi))]).slice(0, 3); if (o.length < 2) return null;
      const opts = shuffle([e.vi, ...o]); return { t, e, form, opts, ans: opts.indexOf(e.vi) };
    }
    if (t === "cont") {
      const cut = (tk) => { const k = Math.ceil(tk.length / 2); return [tk.slice(0, k).join(""), tk.slice(k).join("")]; };
      const toks = Core.segment(e.zh).filter(Boolean); if (toks.length < 4 || toks.length > 10) return null;
      const [head, tail] = cut(toks); if (!norm(head) || !norm(tail) || (form && !tail.includes(form))) return null;
      const ds = [];
      for (const x of shuffle(p.ex.filter((y) => y !== e))) {
        const tk = Core.segment(x.zh).filter(Boolean); if (tk.length < 3) continue;
        const tl = cut(tk)[1]; if (norm(tl) && tl !== tail && !ds.includes(tl) && !(form && tl.includes(form))) ds.push(tl);
        if (ds.length >= 3) break;
      }
      if (ds.length < 2) return null; const opts = shuffle([tail, ...ds]); return { t, e, form, head, tail, opts, ans: opts.indexOf(tail) };
    }
    if (t === "match") {
      const ok = (x) => x.vi && norm(x.zh).length <= 12, seen = new Set(), picks = [];
      [e, ...shuffle(p.ex)].forEach((x) => { if (picks.length < 4 && ok(x) && !seen.has(x.vi)) { seen.add(x.vi); picks.push(x); } });
      if (picks.length < 3) return null;
      const ix = picks.map((x, i) => i); return { t, e: picks[0], pairs: picks.map((x) => ({ zh: x.zh, vi: x.vi })), zo: shuffle(ix), vo: shuffle(ix), form };
    }
    if (t === "pos") {
      if (!form || [...form].length > 2) return null;
      const toks = Core.segment(e.zh).filter(Boolean), fi = toks.indexOf(form); if (fi < 0 || toks.length < 4 || toks.length > 12) return null;
      const rest = toks.filter((w, i) => i !== fi), slots = []; for (let i = 0; i < rest.length; i++) if (norm(rest[i])) slots.push(i);   // vị trí i = trước từ rest[i]
      if (!slots.includes(fi) && fi !== rest.length) return null;
      const others = shuffle(slots.filter((i) => i !== fi)).slice(0, 3); if (others.length < 3) return null;
      const pick = [fi, ...others].sort((a, b) => a - b), letters = ["A", "B", "C", "D"];
      let q = ""; rest.forEach((w, i) => { const k = pick.indexOf(i); if (k >= 0) q += letters[k]; q += w; }); if (pick.indexOf(rest.length) >= 0) q += letters[pick.indexOf(rest.length)];
      return { t, e, form, show: q, word: form, opts: letters, ans: pick.indexOf(fi) };
    }
    // ---- Dạng bài cho từ vựng (bộ từ của một mục / nhiều Unit): e là một từ {zh, vi, py, w} ----
    if (t[0] === "w" && e.w) {
      const others = shuffle((p.wd || []).filter((x) => x !== e && x.zh !== e.zh));
      const uniq = (arr, k) => { const s = new Set([e[k]]), o = []; arr.forEach((x) => { if (x[k] && !s.has(x[k])) { s.add(x[k]); o.push(x[k]); } }); return o; };
      if (t === "wmean") { const d = uniq(others, "vi").slice(0, 3); if (d.length < 2 || !e.vi) return null; const opts = shuffle([e.vi, ...d]); return { t, e, opts, ans: opts.indexOf(e.vi) }; }
      if (t === "wzh" || t === "wlisten") { if (t === "wzh" && !e.vi) return null; const d = uniq(others, "zh").slice(0, 3); if (d.length < 2) return null; const opts = shuffle([e.zh, ...d]); return { t, e, opts, ans: opts.indexOf(e.zh) }; }
      if (t === "wpy") { const py = e.pys; if (!py) return null; const d = uniq(others.map((x) => ({ pys: x.pys })), "pys").filter((x) => x !== py).slice(0, 3); if (d.length < 2) return null; const opts = shuffle([py, ...d]); return { t, e, opts, ans: opts.indexOf(py) }; }
      if (t === "wtype") { if (!e.vi) return null; return { t, e, bl: [{ a: e.zh, py: e.py.join("") }] }; }
      if (t === "wmatch") {
        const seen = new Set(), picks = [];
        [e, ...others].forEach((x) => { if (picks.length < 4 && x.vi && !seen.has(x.vi) && !seen.has(x.zh)) { seen.add(x.vi); seen.add(x.zh); picks.push(x); } });
        if (picks.length < 3) return null; const ix = picks.map((x, i) => i);
        return { t: "match", ttl: ["layers", "Nối từ với nghĩa"], e: picks[0], pairs: picks.map((x) => ({ zh: x.zh, vi: x.vi })), zo: shuffle(ix), vo: shuffle(ix) };
      }
    }
    return null;
  }
  const TYPES = ["pick", "pickzh", "pickvi", "order", "fix", "type", "fill", "trans", "listen", "neg", "judge", "cont", "match", "pos"];
  const WTYPES = ["wmean", "wzh", "wpy", "wlisten", "wmatch", "wtype"];
  // Nhóm dạng bài để người học chọn trước khi làm. Câu soạn tay (SOANBAI_BT) có loại riêng, gắn vào nhóm qua HT.
  const GROUPS = [
    ["mcq", "list-checks", "Trắc nghiệm", "Chọn từ, chọn câu, chọn nghĩa, hoàn thành câu", ["pick", "pickzh", "pickvi", "cont", "mcq"]],
    ["fill", "pen-line", "Điền chỗ trống", "Chọn hoặc gõ từ còn thiếu trong câu", ["pick", "type", "fill"]],
    ["order", "layers", "Sắp xếp câu", "Xếp các từ thành câu đúng", ["order"]],
    ["listen", "volume-2", "Nghe chọn câu", "Nghe giọng đọc rồi chọn câu đúng", ["listen"]],
    ["match", "link", "Nối cặp", "Ghép câu tiếng Trung với nghĩa", ["match"]],
    ["pos", "target", "Chọn vị trí đúng", "Kiểu đề HSK: đặt từ vào vị trí A, B, C hay D", ["pos"]],
    ["judge", "check", "Đúng hay sai", "Phát hiện câu sai, tìm và sửa lỗi", ["judge", "fix"]],
    ["write", "keyboard", "Dịch và viết lại câu", "Gõ câu tiếng Trung, viết lại câu theo yêu cầu", ["trans", "neg", "type", "rewrite"]]];
  const VGROUPS = [
    ["wmean", "languages", "Chọn nghĩa", "Nhìn chữ Hán, chọn nghĩa tiếng Việt", ["wmean", "pickvi", "mcq"]],
    ["wzh", "pen-line", "Chọn chữ Hán", "Nhìn nghĩa hoặc chữ, chọn chữ Hán / pinyin đúng", ["wzh", "wpy", "pickzh"]],
    ["listen", "volume-2", "Nghe chọn", "Nghe từ hoặc câu rồi chọn đáp án", ["wlisten", "listen"]],
    ["match", "link", "Nối cặp", "Nối từ với nghĩa", ["wmatch", "match"]],
    ["fill", "list-checks", "Điền từ vào câu", "Chọn từ còn thiếu trong câu ví dụ", ["pick", "cont"]],
    ["order", "layers", "Sắp xếp câu", "Xếp các từ thành câu ví dụ", ["order"]],
    ["judge", "check", "Đúng hay sai", "Câu dùng từ đúng hay sai, chọn vị trí đặt từ", ["judge", "pos", "fix"]],
    ["write", "keyboard", "Gõ từ và câu", "Gõ chữ Hán (hoặc pinyin) theo nghĩa, viết lại câu", ["wtype", "trans", "type", "rewrite"]]];
  const groupsOf = (p) => (p.wd ? VGROUPS : GROUPS);
  const typesOf = (p, keys) => { const G = groupsOf(p), on = (keys || []).filter((k) => G.some((g) => g[0] === k)); return [...new Set((on.length ? G.filter((g) => on.includes(g[0])) : G).flatMap((g) => g[4]))]; };
  // ---- Câu soạn tay từ file Excel (window.SOANBAI_BT.gram[tên điểm ngữ pháp]) ----
  const HT = { pos: "pos", rewrite: "rewrite", fix: "fix", fill: "pick", mcq: "mcq", order: "order", judge: "judge", trans: "trans", listen: "listen", cont: "cont", match: "match" };
  function handQ(p, h) {
    try {
      const o = (h.opts || []).map(String), zhOf = (s) => String(s || ""), e0 = (zh) => ({ zh, vi: h.vi || "", py: pyArr(zh) });
      if (h.t === "fill") {
        const right = o.length ? o[h.ans | 0] : String(h.ans || ""), q = String(h.q || ""), at = q.search(/[＿_]{1,}/); if (!right || at < 0) return null;
        const m = q.match(/[＿_]+/)[0], pre = q.slice(0, at), post = q.slice(at + m.length), e = e0(h.zh || pre + right + post);
        if (o.length) { const opts = shuffle(o); return { t: "pick", hand: 1, e, form: right, pre, post, opts, ans: opts.indexOf(right) }; }
        return { t: "type", hand: 1, e, form: right, pre, post, bl: [{ a: right, py: sylOf(e, right) }] };
      }
      if (h.t === "mcq") { const right = o[h.ans | 0]; if (!right || o.length < 2) return null; const opts = shuffle(o); return { t: "mcq", hand: 1, e: e0(h.zh || (h.lang === "zh" ? right : "")), prompt: String(h.q || ""), zhOpts: h.lang === "zh" || !h.lang, opts, ans: opts.indexOf(right) }; }
      if (h.t === "order") { if (o.length < 2) return null; const zh = String(h.ans || o.join("")), toks = o; let bank = shuffle(toks.map((w, i) => i)), k = 0; while (bank.every((v, i) => v === i) && k++ < 6) bank = shuffle(bank); const e = e0(zh); if (h.q) e.vi = String(h.q); return { t: "order", hand: 1, e, toks, bank }; }
      if (h.t === "judge") { const truth = h.ans === true || h.ans === "true" || h.ans === 1 || h.ans === "đúng"; return { t: "judge", hand: 1, e: e0(h.zh || String(h.q || "")), show: String(h.q || ""), truth, opts: ["Câu đúng", "Câu sai"], ans: truth ? 0 : 1 }; }
      if (h.t === "trans") { const zh = String(h.ans || ""); if (!zh) return null; const e = e0(zh); e.vi = String(h.q || h.vi || ""); return { t: "trans", hand: 1, e, bl: [{ a: zh, py: e.py.join(""), alt: o }] }; }
      if (h.t === "listen") { const right = o[h.ans | 0]; if (!right || o.length < 2) return null; const opts = shuffle(o); return { t: "listen", hand: 1, e: e0(right), opts, ans: opts.indexOf(right) }; }
      if (h.t === "cont") { const right = o[h.ans | 0]; if (!right || o.length < 2) return null; const opts = shuffle(o); return { t: "cont", hand: 1, e: e0(h.zh || String(h.q || "") + right), head: String(h.q || ""), tail: right, opts, ans: opts.indexOf(right) }; }
      if (h.t === "fix") { const right = o[h.ans | 0], bad = String(h.q || ""), d = String(h.wrong || ""), at = bad.indexOf(d); if (!right || !d || at < 0) return null;
        const seg = (x) => (x ? Core.segment(x).filter(Boolean) : []), toks = [...seg(bad.slice(0, at)), d, ...seg(bad.slice(at + d.length))], wrong = seg(bad.slice(0, at)).length, e = e0(h.zh || bad.slice(0, at) + right + bad.slice(at + d.length));
        return { t: "fix", hand: 1, e, form: right, bad, toks, wrong, d, py: sylOf(e, right), fopts: shuffle([...new Set([right, ...o])]).slice(0, 4) }; }
      if (h.t === "pos") { const L = ["A", "B", "C", "D"], q = String(h.q || ""), a = L.indexOf(String(h.ans || "").trim().toUpperCase()); if (a < 0 || !h.word) return null; return { t: "pos", hand: 1, e: e0(h.zh || q.replace(L[a], h.word).replace(/[ABCD]/g, "")), form: String(h.word), word: String(h.word), show: q, opts: L.filter((x) => q.includes(x)), ans: a }; }
      if (h.t === "rewrite") { const zh = String(h.ans || ""); if (!zh) return null; const e = e0(h.zh || zh); return { t: "rewrite", hand: 1, e, src: String(h.q || ""), bl: [{ a: zh, py: e.py.join(""), alt: o }] }; }
      if (h.t === "match") { const pr = (h.opts || []).filter((x) => Array.isArray(x) && x[0] && x[1]).slice(0, 5); if (pr.length < 2) return null; const ix = pr.map((x, i) => i); return { t: "match", hand: 1, e: e0(pr[0][0]), pairs: pr.map((x) => ({ zh: String(x[0]), vi: String(x[1]) })), zo: shuffle(ix), vo: shuffle(ix) }; }
    } catch (err) {}
    return null;
  }
  const handOf = (p, types) => { const B = window.SOANBAI_BT || {}, raw = p.head ? [].concat(...(p.wd || []).map((w) => (B.vocab && B.vocab[w.zh]) || []), ...(p.gramKeys || []).map((k) => (B.gram && B.gram[k]) || [])) : (B.gram && B.gram[p.g.zh]) || []; return raw.map((h) => { const q = handQ(p, h); if (q) { q.why = h.why || ""; q.req = h.req || ""; } return q; }).filter((q) => q && (!types || types.includes(q.t))); };
  const onlyHand = (p) => { const B = window.SOANBAI_BT; return !!(B && B.only && (p.head ? p.wd && p.wd.length && p.wd.every((w) => B.only["v:" + w.zh]) : B.only[p.g.zh])); };
  function makeQs(p, n, types) {
    const T = types && types.length ? types : (p.wd ? WTYPES.concat(TYPES.filter((t) => t !== "neg")) : TYPES).concat(["mcq", "rewrite"]);
    const out = [], use = Object.assign({}, rec(p).h || {}); let seq = [], last = null, guard = 0;
    // Câu Duy soạn tay đi trước (tối đa nửa bộ, hoặc toàn bộ nếu điểm này đánh dấu "chỉ dùng câu soạn tay")
    const hand = shuffle(handOf(p, T)), only = onlyHand(p) && hand.length;
    hand.slice(0, only ? n : Math.ceil(n / 2)).forEach((q) => { q.id = out.length; out.push(q); });
    if (only) return shuffle(out).map((q, i) => ((q.id = i), q));
    const pool = (t) => (t[0] === "w" && p.wd ? p.wd : p.ex);
    while (out.length < n && guard++ < n * 40) {
      if (!seq.length) seq = shuffle(T);
      const t = seq.pop(), src = pool(t), es = shuffle(src).sort((a, b) => (use[a.zh] || 0) - (use[b.zh] || 0));
      for (const e of es) {
        if (e === last && src.length > 1) continue;
        const q = mk(p, e, t); if (q) { q.id = out.length; use[e.zh] = (use[e.zh] || 0) + 1; last = e; out.push(q); break; }
      }
    }
    return hand.length ? shuffle(out).map((q, i) => ((q.id = i), q)) : out;
  }
  // Làm lại câu sai: dựng câu mới từ cùng ví dụ (ưu tiên dạng khác trong các dạng đã chọn) để học sinh không chỉ nhớ đáp án.
  function retryOf(p, q) {
    const reshuf = () => { const n = Object.assign({}, q, { retry: true }); if (q.opts && q.t !== "judge") { const right = q.opts[q.ans]; n.opts = shuffle(q.opts); n.ans = n.opts.indexOf(right); } if (q.bank) n.bank = shuffle(q.bank); if (q.zo) { n.zo = shuffle(q.zo); n.vo = shuffle(q.vo); } return n; };
    if (q.hand) return reshuf();
    const allow = (S && S.types && S.types.length ? S.types : p.wd ? WTYPES.concat(TYPES) : TYPES).filter((t) => (q.e.w ? t[0] === "w" : t[0] !== "w"));
    const order = shuffle(allow.filter((t) => t !== q.t)).concat(q.t);
    for (const t of order) { if ((t === "match" || t === "wmatch") && q.t !== "match") continue; const n = mk(p, q.e, t); if (n) { n.id = q.id; n.retry = true; return n; } }
    return reshuf();
  }
  const TITLE = { pick: ["pen-line", "Chọn từ điền vào chỗ trống"], type: ["keyboard", "Gõ từ còn thiếu ngay trong câu"], fill: ["keyboard", "Điền các chỗ trống (SPACE sang chỗ kế)"], trans: ["languages", "Dịch sang tiếng Trung (chữ Hán hoặc pinyin)"], neg: ["pen-line", "Chuyển đổi câu (gõ lại cả câu)"], listen: ["volume-2", "Nghe và chọn câu đúng"], order: ["layers", "Sắp xếp các từ thành câu đúng"], pickzh: ["languages", "Chọn câu tiếng Trung đúng"], fix: ["lightbulb", "Sửa lỗi sai rồi điền từ"],
    judge: ["check", "Câu này đúng hay sai?"], pickvi: ["languages", "Chọn nghĩa tiếng Việt đúng"], cont: ["pen-line", "Hoàn thành câu"], match: ["layers", "Ghép câu tiếng Trung với nghĩa"],
    mcq: ["list-checks", "Chọn đáp án đúng"], pos: ["target", "Chọn vị trí đúng cho từ"], rewrite: ["pen-line", "Viết lại câu theo yêu cầu"], wmean: ["languages", "Từ này nghĩa là gì?"], wzh: ["pen-line", "Chọn chữ Hán đúng nghĩa"], wpy: ["pen-line", "Chọn pinyin đúng"], wlisten: ["volume-2", "Nghe và chọn từ đúng"], wtype: ["keyboard", "Gõ chữ Hán của từ (chữ Hán hoặc pinyin)"] };

  // ---------- Trang chính ----------
  const chips = () => `<div class="idtabs" role="group" aria-label="Chọn cấp">${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" class="ppill ${LV() === n ? "on" : ""}" data-act="gl-lv" data-v="${n}">HSK ${n}</button>`).join("")}</div>`;
  async function hub() {
    S = null; L = null; if (window.AppKit && AppKit.setTab) AppKit.setTab("gram");
    AppKit.show(crumbs(), `<div class="dict"><p class="note">Đang nạp các điểm ngữ pháp…</p></div>`);
    await load(LV());
    const st = pts.map((p) => stage(rec(p))), n3 = st.filter((x) => x >= 2).length;
    const nextI = st.findIndex((x) => x < 2);
    // Nhãn phụ: Đang học (mới làm quen) / Cần ôn (đã nắm nhưng quá 14 ngày chưa luyện lại)
    const stale = pts.map((p, i) => { const r = rec(p); return st[i] >= 2 && r.t && Date.now() - r.t > 14 * 864e5; });
    const nStale = stale.filter(Boolean).length, nIng = st.filter((x) => x === 1).length;
    const tag = (i) => (stale[i] ? `<i class="glrk need">Cần ôn</i>` : st[i] === 1 ? `<i class="glrk ing">Đang học</i>` : `<i class="glrk">${RANK[st[i]]}</i>`);
    // Trang chính kiểu lộ trình: mỗi Unit một khối, mỗi điểm ngữ pháp một dòng có trạng thái (Chưa học / Đang học / Cần ôn / Đã nắm / Thuần thục)
    const byUnit = []; pts.forEach((p, i) => { let u = byUnit.find((x) => x.u === p.unit); if (!u) byUnit.push((u = { u: p.unit, items: [], ok: 0 })); u.items.push(i); if (st[i] >= 2) u.ok++; });
    const mark = (i) => (stale[i] ? `<span class="glm need" title="Cần ôn">${ic("rotate-ccw")}</span>` : st[i] >= 2 ? `<span class="glm ok" title="${RANK[st[i]]}">${ic("check")}</span>` : st[i] === 1 ? `<span class="glm ing" title="Đang học"><i></i></span>` : `<span class="glm" title="Chưa học"></span>`);
    const tagOf = (i) => (stale[i] ? `<i class="glrk need">Cần ôn</i>` : st[i] === 1 ? `<i class="glrk ing">Đang học</i>` : st[i] === 3 ? `<i class="glrk top">Thuần thục</i>` : "");
    const meter = (i) => `<span class="glmt s${st[i]}" aria-hidden="true"><u></u><u></u><u></u></span>`;
    const uName = (u) => { const m = String(u).split(" · "); return { n: (m[0].match(/\d+/) || [""])[0], lab: m[0], t: m.slice(1).join(" · ") || m[0] }; };
    const blocks = byUnit.map((u) => { const nm = uName(u.u); return `<section class="glu-b ${u.ok === u.items.length ? "full" : ""}"><header><span class="glu-n">${esc(nm.n || "•")}</span><div><b class="zh">${esc(nm.t)}</b><small>${esc(nm.lab)} · ${u.ok}/${u.items.length} đã nắm</small></div></header>
      <div class="glu-rows">${u.items.map((i) => `<button type="button" class="glrow s${st[i]} ${i === nextI ? "nx" : ""}" data-act="gl-pt" data-v="${i}">${mark(i)}<span class="gltx"><b class="zh">${esc(pts[i].g.zh)}</b><em>${esc(pts[i].g.vi)}</em></span>${tagOf(i)}${meter(i)}</button>`).join("")}</div></section>`; }).join("");
    AppKit.show(crumbs(), `<div class="ly-page gl-hub2"><section class="pcard tone-peach ly-hero"><div class="ly-hh"><span class="ly-hi">${picOr("st-grammar")}</span><div><h1>Luyện ngữ pháp</h1>${pts.length ? `<span class="ly-cnt">${n3}/${pts.length} điểm đã nắm</span>` : ""}</div>
        ${nextI >= 0 ? `<button type="button" class="ly-go" data-act="gl-pt" data-v="${nextI}">Tiếp tục <b class="zh">${esc(pts[nextI].g.zh)}</b> ${ic("chevron-right")}</button>` : ""}</div>
      <div class="ly-pills"><span>${ic("book-open")} Bài hướng dẫn ngắn</span><span>${ic("pen-line")} Luyện 20 đến 100 câu, 15 dạng bài, tự chọn dạng</span><span>${ic("rotate-ccw")} Sai thì hỏi lại đến khi đúng</span></div>
      ${chips()}${pts.length ? `<div class="glsum"><div class="stbar"><i style="width:${Math.round((n3 / pts.length) * 100)}%"></i></div><small>Đã nắm ${n3}/${pts.length}${nIng ? ` · Đang học ${nIng}` : ""}${nStale ? ` · Cần ôn ${nStale}` : ""}</small><button type="button" class="ghost" data-act="multi">${ic("layers")} Ôn nhiều Unit</button></div>` : ""}</section>
      ${pts.length ? `<section class="pcard gl-board"><header class="pr-bh"><span class="gl-lvb">HSK ${LV()}</span><h2>Theo bài học</h2><small>Đạt 80% là Đã nắm · 90% ở bài 40 câu là Thuần thục · quá 14 ngày chưa luyện lại là Cần ôn</small></header><div class="glu-grid">${blocks}</div></section>
      ${LV() < 6 ? `<section class="pcard tone-blue gl-next"><header class="pr-bh"><h2>Các cấp tiếp theo</h2></header><div class="gl-nlv">${[1, 2, 3, 4, 5, 6].filter((n) => n > LV()).map((n) => `<button type="button" data-act="gl-lv" data-v="${n}"><span>HSK ${n}</span><b>${["", "Nhập môn", "Sơ cấp", "Sơ trung cấp", "Trung cấp", "Trung cao cấp", "Cao cấp"][n]}</b>${ic("chevron-right")}</button>`).join("")}</div></section>` : ""}` : `<section class="pcard tone-peach"><p class="note">HSK ${LV()} chưa có điểm ngữ pháp kèm câu ví dụ.</p></section>`}</div>`);
  }
  function point(i) {
    const p = pts[+i]; if (!p) return hub(); cur = p; S = null; L = null; try { harvest(p, LV()); } catch (e) {}
    const r = rec(p), s = stage(r), best = (k) => (r[k] ? r[k] + "%" : "chưa làm"), nx = +i + 1 < pts.length ? +i + 1 : -1;
    const row = (n, t, d) => `<li class="gprk ${s >= n ? "ok" : ""}"><span class="gpck">${s >= n ? ic("check") : n}</span><div><b>${t}</b><small>${d}</small></div>${s >= n ? `<i class="gpstamp">ĐÃ XONG</i>` : ""}</li>`;
    const nextBtn = nx >= 0 ? `<button type="button" class="gpnext" data-act="gl-pt" data-v="${nx}">Học ngữ pháp tiếp theo ${ic("chevron-right")}</button>` : "";
    AppKit.show(crumbs(p.g.zh), `<div class="gp">
      <header class="gphead"><div class="gpline"><button type="button" class="gpback" data-act="st-grammar">${ic("arrow-left")} Luyện ngữ pháp</button><span class="gpico">${picOr("book-open")}</span><h1 class="zh">${esc(p.g.zh)}</h1><span class="gpchip">HSK ${LV()}</span><span class="gpchip">${ic("trophy")} ${RANK[s]} · bậc ${s}/3</span><span class="gpgrow"></span>${nextBtn}</div>
        <div class="gpline"><p class="gpsub">${esc(p.g.vi)}</p><button type="button" class="gpghost" data-act="gl-lesson">${ic("book-open")} Đọc tài liệu</button></div></header>
      <div class="gpcols"><section class="pcard gpcard"><div class="gptop"><div class="glbig" style="--p:${Math.round((s / 3) * 100)}%"><b>${s}/3</b></div><div><small>Bậc hiện tại của bạn</small><h2 class="glname">${RANK[s]}</h2></div></div>
          <ul class="gpranks">${row(1, "Làm quen", r.l ? "Bài hướng dẫn đã xong" : "Học bài hướng dẫn hoặc làm một lượt")}${row(2, "Đã nắm", "Bài 20 câu: tốt nhất " + best("b20"))}${row(3, "Thuần thục", "Bài 40 câu: tốt nhất " + best("b40"))}</ul>
          <p class="gpnote">Ngưỡng: bài 20 câu từ <b>80%</b> lên Đã nắm · bài 40 câu từ <b>90%</b> lên Thuần thục.</p></section>
        <div class="gpright">
          <section class="pcard gpcard gpguide"><span class="gpok ${r.l ? "on" : ""}">${r.l ? ic("check") : ic("book-open")}</span><div class="gpgrow"><h2>Bài hướng dẫn</h2><small>${r.l ? "Đã xong" : "Chưa học"} · điểm nhấn, quy tắc, ví dụ, từ dễ nhầm, 15 câu kiểm tra</small></div><button type="button" class="${r.l ? "gpghost" : "gpgo"}" data-act="gl-lesson">${r.l ? "Học lại" : "Bắt đầu"}</button></section>
          <section class="pcard gpcard"><header class="gphd"><span class="gpico">${picOr("pencil-line")}</span><h2>Luyện tập</h2><small>Kho ${p.ex.length} câu ví dụ</small></header>
            <div class="glpick">${[20, 40].map((n) => `<button type="button" class="glprac" data-act="gl-start" data-v="${n}"><b>Luyện ${n} câu</b><small>${n === 20 ? "có gợi ý" : "không gợi ý"} · tốt nhất ${best("b" + n)}</small><em>Bắt đầu bộ ${n} ${ic("chevron-right")}</em></button>`).join("")}</div>
            ${nx >= 0 ? `<button type="button" class="gpnextbar" data-act="gl-pt" data-v="${nx}"><div><b>Học ngữ pháp tiếp theo</b><small class="zh">${esc(pts[nx].g.zh)}</small></div>${ic("chevron-right")}</button>` : ""}</section>
          <section class="pcard gpcard gprev"><span class="gpico">${picOr("repeat")}</span><div class="gpgrow"><h2>Đã hơi quên? Ôn tập ngay!</h2><small>${r.n ? "Đã luyện " + r.n + " lượt" : "Chưa ôn lần nào"}</small></div><button type="button" class="gpghost" data-act="gl-start" data-v="20">Ôn lại 20 câu</button></section></div></div></div>`);
  }
  // ---------- Bài hướng dẫn ----------
  const steps = (p) => { const s = [{ id: "focus", t: "Điểm nhấn" }, { id: "rule", t: "Quy tắc" }, { id: "ex", t: "Ví dụ" }]; if ((p.g.d.a || []).length) s.push({ id: "conf", t: "Dễ nhầm" }); s.push({ id: "test", t: "Kiểm tra cuối bài", sub: "15 câu" }); return s; };
  const stepList = (p, at) => { const ss = steps(p); return `<div class="glpct"><small>Bài hướng dẫn</small><b>${Math.round((at / ss.length) * 100)}%</b></div><div class="stbar"><i style="width:${Math.round((at / ss.length) * 100)}%"></i></div>
    <ol class="glsteps">${ss.map((s, k) => `<li class="${k < at ? "done" : k === at ? "on" : ""}"><button type="button" data-act="gl-step" data-v="${k}"><i>${k < at ? ic("check") : k + 1}</i><span>${s.t}${s.sub ? `<small>${s.sub}</small>` : ""}</span></button></li>`).join("")}</ol>`; };
  const exCard = (e, p) => `<div class="dex"><button type="button" class="dsay" data-act="gl-say" data-z="${esc(e.zh)}" aria-label="Nghe">${ic("volume-2")}</button><div><div class="zh">${mark(e.zh, p.f)}</div><small class="dep">${esc(pyOf(e))}</small><div class="dev">${esc(e.vi)}</div></div></div>`;
  function lesson(step) {
    const p = cur; if (!p) return hub();
    if (!L) L = { step: 0 }; if (step != null) L.step = +step;
    const ss = steps(p), at = Math.max(0, Math.min(ss.length - 1, L.step)), id = ss[at].id;
    if (id === "test") { S = null; return startTest(); }
    S = null;
    const lines = String(p.g.d.r || "").split("\n").filter(Boolean);
    let body = "";
    if (id === "focus") body = `<span class="glt">Điểm nhấn</span><h2 class="glh zh">${esc(p.g.zh)}</h2><p class="glvi">${esc(p.g.vi)}</p><p class="glp">${esc(lines[0] || "")}</p>${p.f.length ? `<div class="glforms">${p.f.map((t) => `<span class="zh">${esc(t)}</span>`).join("")}</div>` : ""}${exCard(p.ex[0], p)}`;
    else if (id === "rule") {
      const withForm = p.ex.filter((e) => formIn(p, e.zh)), rx = (withForm.length >= 3 ? withForm : p.ex).slice(1, 4);
      body = `<span class="glt">Quy tắc</span><h2 class="glh">Cách dùng</h2>${lines.map((l) => `<p class="${/^(Cấu trúc|Phủ định|Công thức)/i.test(l) ? "glform" : "glp"}">${esc(l)}</p>`).join("")}<h3 class="dh gx2-sec">Ví dụ minh họa</h3>${rx.map((e) => exCard(e, p)).join("")}`;
    }
    else if (id === "ex") body = `<span class="glt">Ví dụ</span><h2 class="glh">Nghe và đọc theo</h2>${p.ex.slice(0, 6).map((e) => exCard(e, p)).join("")}`;
    else if (id === "conf") {
      const A = (p.g.d.a || []).map(String).slice(0, 4);
      const confEx = (t) => { let best = null; pts.forEach((q) => { if (q !== p) q.ex.forEach((e) => { const n = norm(e.zh).length; if (e.zh.includes(t) && n <= 12 && Core.segment(e.zh).includes(t) && (!best || n < norm(best.zh).length)) best = e; }); }); return best; };
      const own = p.ex.find((e) => formIn(p, e.zh)) || p.ex[0];
      body = `<span class="glt">Dễ nhầm</span><h2 class="glh">Đừng lẫn với</h2><div class="glforms">${A.map((t) => `<span class="zh">${esc(t)}</span>`).join("")}</div>${((window.SoanBai && SoanBai.of(p.g.zh)) || {}).ax ? String(SoanBai.of(p.g.zh).ax).split("\n").filter(Boolean).map((l) => `<p class="glp">${esc(l)}</p>`).join("") : `<p class="glp">Những từ này nghĩa hoặc cách dùng gần với điểm ngữ pháp trên. Khi gặp, hãy xét câu hỏi, câu phủ định hay câu kể để chọn đúng.</p>`}
        <h3 class="dh gx2-sec">Dùng đúng điểm ngữ pháp này</h3>${exCard(own, p)}
        ${A.map((t) => { const e = confEx(t); return e ? `<h3 class="dh gx2-sec">Còn với <span class="zh">${esc(t)}</span></h3>${exCard(e, { f: [t] })}` : ""; }).join("")}`;
    }
    AppKit.show(crumbs(p.g.zh, "Bài hướng dẫn"), `<div class="gl"><aside class="glside pcard tone-lemon">${stepList(p, at)}</aside>
      <section class="glcard"><div class="glbody">${body}</div><div class="glfoot"><button type="button" class="ghost" data-act="gl-pt-back">Về ngữ pháp</button><span>${at ? `<button type="button" class="ghost" data-act="gl-step" data-v="${at - 1}">Bài trước</button>` : ""}<button type="button" class="primary" data-act="gl-step" data-v="${at + 1}">Tiếp tục ${ic("chevron-right")}</button></span></div></section></div>`);
  }

  // ---------- Làm bài ----------
  function begin(mode, n, types) {
    const p = cur; try { harvest(p, LV()); } catch (e) {}
    const qs = makeQs(p, n, types);
    if (!qs.length) return AppKit.toast(types ? "Dạng bài này chưa đủ câu để luyện, hãy chọn thêm dạng khác." : "Điểm này chưa đủ dữ liệu để tạo câu hỏi.");
    { const h = rec(p).h || (rec(p).h = {}); qs.forEach((q) => { h[q.e.zh] = (h[q.e.zh] || 0) + 1; }); const mn = Math.min(...p.ex.map((x) => h[x.zh] || 0)); if (mn > 0) p.ex.forEach((x) => { h[x.zh] = Math.max(0, (h[x.zh] || 0) - mn); }); }
    S = { mode, p, qs, types: types || null, tyKeys: types ? lastN.keys : null, i: 0, ok: 0, wrong: [], res: null, val: "", vals: [], bok: null, pick: [], sel: -1, n: Math.min(n, qs.length), clear: new Set(), retries: 0, cnt: {}, t0: Date.now() };
    resetQ(); qView();
  }
  // ---------- Chọn dạng bài trước khi làm ----------
  const lastN = { n: 20, keys: null };
  const startWith = (p, n) => { if (!p) return; cur = p; pickTypes(p, n, (keys, N) => { const nn = N || n; lastN.n = nn; lastN.base = p.head ? 20 : n; lastN.keys = keys; lastN.tk = keys; begin("p" + lastN.base, nn, keys.length ? typesOf(p, keys) : null); }); };
  const tyLabel = (p, keys) => { const G = groupsOf(p); return keys && keys.length ? G.filter((g) => keys.includes(g[0])).map((g) => g[2]).join(", ") : "Trộn tất cả dạng"; };
  function countTypes(p, types) { let c = 0; const T = new Set(types); handOf(p, types).forEach(() => c++); for (const t of T) { const src = t[0] === "w" && p.wd ? p.wd : p.ex; for (const e of src) { if (c >= 6) return c; try { if (mk(p, e, t)) c++; } catch (err) {} } } return c; }
  function pickTypes(p, n, go) {
    if (!p) return;
    try { harvest(p, LV()); } catch (e) {}
    const G = groupsOf(p), store = p.wd ? "glTyW" : "glTy", ui = Core.S.ui;
    let sel = (ui[store] || []).filter((k) => G.some((g) => g[0] === k)), N = n;
    const avail = G.map((g) => countTypes(p, g[4]));
    sel = sel.filter((k, i) => avail[G.findIndex((g) => g[0] === k)] > 0);
    const el = document.createElement("div"); el.className = "sheet-bg cw-bg gl-ty-bg"; document.body.appendChild(el);
    const draw = () => { el.innerHTML = `<div class="sheet cw gl-ty" role="dialog" aria-modal="true" aria-label="Chọn dạng bài"><div class="cw-h"><b>Chọn dạng bài</b><button class="x" data-a="close" aria-label="Đóng">${ic("x")}</button></div>
      <div class="cw-info"><b class="${p.head ? "" : "zh"}">${esc(p.head ? p.g.vi : p.g.zh)}</b><small>Chọn một hoặc nhiều dạng. Không chọn gì là trộn tất cả.</small></div>
      <div class="cw-opts gl-tyg"><button type="button" class="cw-o ${sel.length ? "" : "on"}" data-a="all" aria-pressed="${!sel.length}"><span class="cw-i">${ic("repeat")}</span><span><b>Trộn tất cả</b><small>Đủ các dạng, xen kẽ nhau</small></span></button>
      ${G.map((g, i) => `<button type="button" class="cw-o ${sel.includes(g[0]) ? "on" : ""}" data-a="t" data-v="${g[0]}" aria-pressed="${sel.includes(g[0])}" ${avail[i] ? "" : "disabled"}><span class="cw-i">${ic(g[1])}</span><span><b>${g[2]}</b><small>${avail[i] ? g[3] : "Chưa đủ câu cho dạng này"}</small></span></button>`).join("")}</div>
      ${p.fixed ? `<p class="note gl-tyn">Mục này có <b>${n} câu</b>, số câu tính theo số từ của mục.</p>` : ""}${n !== 15 && !p.fixed ? `<div class="gl-tyn"><span>Số câu</span>${(p.head ? [10, 20, 30, 50, 100] : [n, 60, 100].filter((x, i, a) => a.indexOf(x) === i)).map((k) => `<button type="button" class="ppill ${N === k ? "on" : ""}" data-a="n" data-v="${k}">${k}</button>`).join("")}</div>` : ""}
      <div class="cw-f"><button type="button" class="ghost" data-a="close">Huỷ</button><button type="button" class="cw-go" data-a="go">Bắt đầu ${ic("arrow-right")}</button></div></div>`; };
    el.addEventListener("click", (e) => {
      if (e.target === el) return el.remove();
      const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
      if (a === "close") return el.remove();
      if (a === "all") { sel = []; return draw(); }
      if (a === "t") { const k = b.dataset.v; sel = sel.includes(k) ? sel.filter((x) => x !== k) : sel.concat(k); return draw(); }
      if (a === "n") { N = +b.dataset.v; return draw(); }
      if (a === "go") { ui[store] = sel; try { Core.save(); } catch (err) {} el.remove(); go(sel, N); }
    });
    draw();
  }
  const resetQ = () => { S.res = null; S.said = false; S.val = ""; S.vals = []; S.bok = null; S.pick = []; S.sel = -1; S.mDone = []; S.mSel = null; S.mBad = null; S.mErr = 0; S.hint = false; S.fs = 1; S.fp = -1; S.rule = false; };
  const startTest = () => { if (!L) L = { step: 0 }; L.step = steps(cur).length - 1; begin("lesson", 15); };
  const L4 = ["A", "B", "C", "D"];
  const blOf = (q) => (q.t === "fix" ? [{ a: q.form, py: q.py }] : q.bl || []);
  const inW = (a) => Math.max(3.2, [...norm(a)].length * 2.2) + "em";
  const readVals = () => { if (S) document.querySelectorAll(".glin").forEach((el) => { S.vals[+el.dataset.i] = el.value; }); };
  function ruleList(p) {
    const done = !!rec(p).l, a = (p.g.d.a || []).map(String).slice(0, 3);
    const it = [["Định nghĩa", p.g.vi, 0], ["Quy tắc", expl(p), 0], ["Ví dụ", p.ex[0] ? p.ex[0].zh : "", 1], ...(a.length ? [["Lỗi hay mắc", a.join(" · "), 1]] : []), ["Kiểm tra cuối", "15 câu", 0]];
    return `<details class="glrl" ${innerWidth > 760 ? "open" : ""}><summary><b>Bài hướng dẫn</b><small>${done ? "Đã xong" : "Chưa học"}</small></summary><ol class="glsub">${it.map(([t, s, z], k) => `<li class="${done ? "done" : ""}"><i>${done ? ic("check") : k + 1}</i><span><b>${t}</b>${s ? `<small class="${z ? "zh" : ""}">${esc(s)}</small>` : ""}</span></li>`).join("")}</ol></details>`;
  }
  function side() {
    const q = S.n, tot = S.qs.length, i = Math.min(S.i + 1, tot), bad = S.wrong.length;
    const stats = `<div class="glcnt"><b>Câu ${i}/${tot}</b><div class="stbar"><i style="width:${Math.round((S.clear.size / q) * 100)}%"></i></div><small>${Math.round((S.clear.size / q) * 100)}% · ${S.ok} đúng ngay · ${bad} sai</small><small class="glmode">${S.mode === "p40" ? "Không gợi ý" : "Có gợi ý"}</small></div>`;
    if (S.mode === "lesson") return `<aside class="glside pcard tone-lemon">${stats}${stepList(S.p, steps(S.p).length - 1)}</aside>`;
    if (S.p.head) return `<aside class="glside pcard tone-lemon"><small>Luyện ${S.n} câu · <b>${esc(S.p.g.vi)}</b></small>${stats}${S.types ? `<small class="glmode">${esc(tyLabel(S.p, S.tyKeys))}</small>` : ""}</aside>`;
    return `<aside class="glside pcard tone-lemon"><small>Luyện ${S.n} câu · <b class="zh">${esc(S.p.g.zh)}</b></small>${stats}${S.types ? `<small class="glmode">${esc(tyLabel(S.p, S.tyKeys))}</small>` : ""}${ruleList(S.p)}</aside>`;
  }
  function qView() {
    if (!S) return hub();
    if (S.i >= S.qs.length) return finish();
    const q = S.qs[S.i], r = S.res, [icon, title] = q.ttl || TITLE[q.t] || TITLE.mcq, hintOn = S.mode !== "p40";
    const bl = blOf(q), vals = S.vals;
    let body = "";
    const inp = (i) => `<input class="glin zh" data-i="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" style="${q.t === "trans" || q.t === "neg" || q.t === "wtype" || q.t === "rewrite" ? "width:100%;text-align:left;margin:0" : "width:" + inW(bl[i].a)}" value="${esc(vals[i] || "")}" placeholder="${q.t === "wtype" ? "Gõ chữ Hán hoặc pinyin" : q.t === "trans" || q.t === "neg" || q.t === "rewrite" ? "Gõ câu tiếng Trung (chữ Hán hoặc pinyin)" : hintOn ? "＿".repeat([...norm(bl[i].a)].length) : ""}" aria-label="Chỗ trống ${i + 1}">`;
    const blk = (i) => {
      if (!r) return inp(i);
      const b = bl[i], v = vals[i];
      return S.bok && S.bok[i] ? `<mark class="glslot ok">${esc(b.a)}</mark>` : `${norm(v || "") ? `<s class="glslot no">${esc(v)}</s>` : ""}<mark class="glslot ok">${esc(b.a)}</mark>`;
    };
    const pickSlot = () => {
      if (!r) return `<span class="glslot e"></span>`;
      const right = q.opts[q.ans], my = S.sel >= 0 ? q.opts[S.sel] : "";
      return (my && my !== right ? `<s class="glslot no">${esc(my)}</s>` : "") + `<mark class="glslot ok">${esc(right)}</mark>`;
    };
    const optBtn = (o, k, zh) => `<button type="button" class="glopt ${r ? (k === q.ans ? "ok" : k === S.sel ? "no" : "") : ""}" data-act="gl-opt" data-v="${k}" ${r ? "disabled" : ""}><i>${L4[k]}</i><span class="${zh ? "zh" : ""}">${esc(o)}</span></button>`;
    const opts = (zh) => `<div class="glopts${q.opts.some((o) => [...o].length > 12) ? " g1" : ""}">${q.opts.map((o, k) => optBtn(o, k, zh)).join("")}</div>`;
    const vi = q.e.vi ? `<small class="note">${esc(q.e.vi)}</small>` : "";
    if (q.t === "pick") body = `<div class="glq"><div class="glsen glline zh">${esc(q.pre)}${pickSlot()}${esc(q.post)}</div>${vi}</div>${opts(true)}`;
    else if (q.t === "cont") body = `<div class="glq"><div class="glsen glline zh">${esc(q.head)}${pickSlot()}</div>${vi}</div>${opts(true)}`;
    else if (q.t === "type") body = `<div class="glq"><div class="glsen glline zh">${esc(q.pre)}${blk(0)}${esc(q.post)}</div>${vi}</div>${!r && hintOn ? `<p class="glwhy gx2-hint">Gợi ý: bắt đầu bằng <b class="zh">${esc([...q.form][0])}</b>, gồm ${[...q.form].length} chữ</p>` : ""}`;
    else if (q.t === "trans") body = `<div class="glq"><div class="glsen"><span class="glvi">${esc(q.e.vi)}</span></div><div class="glsen glline zh">${blk(0)}</div></div>`;
    else if (q.t === "neg") body = `<div class="glq"><div class="glsen"><span class="glvi">Chuyển câu sau sang <b>${q.goal}</b>, gõ lại cả câu</span></div><div class="glsen zh">${esc(q.e.zh)}</div>${vi}<div class="glsen glline zh">${blk(0)}</div></div>`;
    else if (q.t === "listen") body = `<div class="glq"><button type="button" class="gpghost glsay" data-act="gl-say" data-z="${esc(q.e.zh)}">${ic("volume-2")} Nghe câu</button></div>${opts(true)}`;
    else if (q.t === "fill") body = `<div class="glq"><div class="glsen glline zh">${q.toks.map((w, k) => (q.pick.includes(k) ? blk(q.pick.indexOf(k)) : esc(w))).join("")}</div>${vi}</div>`;
    else if (q.t === "fix") {
      const s2 = S.fs === 2 && !r;
      const tk = (w, k) => {
        if (k === q.wrong) return s2 ? inp(0) : r ? `<s class="glslot no">${esc(w)}</s><mark class="glslot ok">${esc(q.form)}</mark>` : `<button type="button" class="glchip" data-act="gl-tok" data-v="f${k}">${esc(w)}</button>`;
        if (r) return k === S.sel ? `<s class="glslot no">${esc(w)}</s>` : esc(w);
        return s2 ? esc(w) : `<button type="button" class="glchip" data-act="gl-tok" data-v="f${k}">${esc(w)}</button>`;
      };
      body = `<div class="glq">${vi}<small class="note glstep">${r ? "Hai bước: tìm từ sai, rồi điền từ đúng" : s2 ? `Bước 2/2: gõ từ đúng thay cho <b class="zh">${esc(q.d)}</b>` : "Bước 1/2: chạm vào từ sai trong câu"}</small><div class="glsen glline zh">${q.toks.map(tk).join("")}</div></div>`;
      if (s2 && hintOn) body += `<div class="glopts glfx">${q.fopts.map((o) => `<button type="button" class="glopt" data-act="gl-fx" data-v="${esc(o)}"><span class="zh">${esc(o)}</span></button>`).join("")}</div>`;
    }
    else if (q.t === "pickzh") body = `<div class="glq"><div class="glsen"><span class="glvi">${esc(q.e.vi)}</span></div></div>${opts(true)}`;
    else if (q.t === "order") {
      const left = q.toks.length - S.pick.length;
      body = `<div class="glq">${q.e.vi ? `<span class="glvi">${esc(q.e.vi)}</span>` : ""}</div><div class="glans glline zh ${r ? (r.ok ? "ok" : "no") : ""}">${S.pick.map((b, k) => `<button type="button" class="glchip" data-act="gl-tok" data-v="a${k}" ${r ? "disabled" : ""}>${esc(q.toks[b])}</button>`).join("")}${r ? "" : Array(left).fill(`<span class="glslot e sm"></span>`).join("")}</div>
      <div class="glbank zh">${q.bank.map((b) => `<button type="button" class="glchip" data-act="gl-tok" data-v="b${b}" ${r || S.pick.includes(b) ? "disabled" : ""}>${esc(q.toks[b])}</button>`).join("")}</div>`;
    }
    else if (q.t === "judge") body = `<div class="glq"><div class="glsen"><span class="zh">${esc(q.show)}</span></div><small class="note">${esc(q.e.vi)}</small></div>${opts(false)}`;
    else if (q.t === "pickvi") body = `<div class="glq"><div class="glsen"><span class="zh">${esc(q.e.zh)}</span></div></div>${opts(false)}`;
    else if (q.t === "pos") body = `<div class="glq"><div class="glsen"><span class="glvi">Đặt <b class="zh">${esc(q.word)}</b> vào vị trí đúng</span></div><div class="glsen glline zh gl-pos">${esc(q.show).replace(/[ABCD]/g, (m) => `<b class="gl-pm">${m}</b>`)}</div>${hintOn ? vi : ""}</div><div class="glopts gl-posopts">${q.opts.map((o, k) => `<button type="button" class="glopt ${r ? (k === q.ans ? "ok" : k === S.sel ? "no" : "") : ""}" data-act="gl-opt" data-v="${k}" ${r ? "disabled" : ""}><i>${esc(o)}</i></button>`).join("")}</div>`;
    else if (q.t === "rewrite") body = `<div class="glq"><div class="glsen zh">${esc(q.src)}</div>${q.req ? "" : `<small class="note">Viết lại câu trên</small>`}<div class="glsen glline zh">${blk(0)}</div></div>`;
    else if (q.t === "mcq") body = `<div class="glq"><div class="glsen"><span class="${/[一-鿿]/.test(q.prompt) ? "zh" : "glvi"}">${esc(q.prompt)}</span></div>${q.e.vi && q.zhOpts ? "" : vi}</div>${opts(!!q.zhOpts)}`;
    else if (q.t === "wmean" || q.t === "wpy") body = `<div class="glq gl-w"><div class="glsen"><span class="zh glword">${esc(q.e.zh)}</span><button type="button" class="dsay" data-act="gl-say" data-z="${esc(q.e.zh)}" aria-label="Nghe">${ic("volume-2")}</button></div>${q.t === "wmean" && hintOn ? `<small class="dep">${esc(q.e.pys || "")}</small>` : ""}</div>${opts(false)}`;
    else if (q.t === "wzh") body = `<div class="glq gl-w"><div class="glsen"><span class="glvi">${esc(q.e.vi)}</span></div>${hintOn && q.e.ty ? `<small class="note">${esc(q.e.ty)}</small>` : ""}</div>${opts(true)}`;
    else if (q.t === "wlisten") body = `<div class="glq"><button type="button" class="gpghost glsay" data-act="gl-say" data-z="${esc(q.e.zh)}">${ic("volume-2")} Nghe từ</button></div>${opts(true)}`;
    else if (q.t === "wtype") body = `<div class="glq gl-w"><div class="glsen"><span class="glvi">${esc(q.e.vi)}</span></div>${hintOn ? `<small class="dep">${esc(q.e.pys || "")}</small>` : ""}<div class="glsen glline zh">${blk(0)}</div></div>`;
    else if (q.t === "match") {
      const done = S.mDone, sel = S.mSel, bad = S.mBad || [];
      const cell = (side, i, txt, zh) => `<button type="button" class="glopt gx2-m ${done.includes(i) ? "ok" : sel && sel.s === side && sel.i === i ? "sel" : bad.length && bad[side === "z" ? 0 : 1] === i ? "no" : ""}" data-act="gl-m" data-v="${side}${i}" ${done.includes(i) || r ? "disabled" : ""}><span class="${zh ? "zh" : ""}">${esc(txt)}</span></button>`;
      body = `<div class="glq"><span class="glvi">Chạm một câu tiếng Trung rồi chạm nghĩa tiếng Việt tương ứng</span></div><div class="gx2-match"><div>${q.zo.map((i) => cell("z", i, q.pairs[i].zh, true)).join("")}</div><div>${q.vo.map((i) => cell("v", i, q.pairs[i].vi, false)).join("")}</div></div>`;
    }
    if (q.req) body = `<p class="gl-req">${ic("lightbulb")} ${esc(q.req)}</p>` + body;
    const typing = q.t === "type" || q.t === "fill" || q.t === "trans" || q.t === "neg" || q.t === "wtype" || q.t === "rewrite" || (q.t === "fix" && S.fs === 2);
    const keys = !r && typing ? `<small class="glkeys">Gõ chữ Hán hoặc pinyin${bl.length > 1 ? ", SPACE để sang chỗ trống kế" : ""} · Enter để gửi</small>` : "";
    const full = q.e.zh, rule = String(S.p.g.d.r || "").split("\n")[0];
    const extra = !r || r.ok ? "" : q.t === "judge" ? (q.truth ? `<span class="glans1">Câu này vốn đúng, không có lỗi.</span>` : `<span class="glans1">Câu bị đảo trật tự: <b class="zh">${esc(q.show)}</b></span>`)
      : q.t === "cont" ? `<span class="glans1">Phần còn lại là: <b class="zh">${esc(q.tail)}</b></span>`
      : q.t === "pickvi" ? `<span class="glans1">Nghĩa đúng: <b>${esc(q.e.vi)}</b></span>`
      : q.t === "pos" ? `<span class="glans1">Vị trí đúng: <b>${esc(q.opts[q.ans])}</b></span>`
      : q.opts && (q.t === "mcq" || q.t[0] === "w") ? `<span class="glans1">Đáp án: <b class="${q.t === "wmean" || (q.t === "mcq" && !q.zhOpts) ? "" : "zh"}">${esc(q.opts[q.ans])}</b></span>`
      : q.t === "match" ? `<span class="glans1">Các cặp đúng:</span>${q.pairs.map((x) => `<div class="gx2-pr"><b class="zh">${esc(x.zh)}</b> = ${esc(x.vi)}</div>`).join("")}` : "";
    const fb = r ? `<div class="glfb ${r.ok ? "ok" : "no"}"><b>${r.ok ? "Đúng rồi!" : "Chưa đúng, câu này sẽ được hỏi lại ở cuối lượt"}</b>${!r.ok && q.t === "pick" ? `<span class="glans1">Đáp án: <b class="zh">${esc(q.form)}</b></span>` : ""}${!r.ok && (q.t === "type" || q.t === "fill" || q.t === "trans" || q.t === "neg" || q.t === "wtype" || q.t === "rewrite") ? `<span class="glans1">Đáp án: <b class="zh">${bl.map((b) => esc(b.a)).join(" · ")}</b></span>` : ""}${q.t === "fix" ? `<span class="glans1">${r.ok ? "Tìm đúng từ sai" : S.fp === q.wrong ? "Bạn tìm đúng từ sai" : "Từ sai là"} <b class="zh">${esc(q.d)}</b>${!r.ok && S.fp === q.wrong ? ", nhưng chưa sửa đúng." : ""} Sửa thành <b class="zh">${esc(q.form)}</b></span>` : ""}${extra}
      <div class="zh glfull">${mark(full, [q.form || ""].concat(S.p.f))}</div><small>${esc(pyOf(q.e))}</small><div class="glvi2">${esc(q.e.vi)}</div>${q.why ? `<p class="glwhy">${esc(q.why)}</p>` : expl(S.p) ? `<p class="glwhy">${esc(expl(S.p))}</p>` : ""}${!r.ok ? `<button type="button" class="gpghost glrulebtn" data-act="gl-rule">${ic("book-open")} Xem lại quy tắc</button>${S.rule ? `<div class="glrulebox">${String(S.p.g.d.r || "").split("\n").filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join("")}</div>` : ""}` : ""}</div>` : "";
    const hint = !r && S.hint ? `<p class="glwhy gx2-hint">Gợi ý: ${esc(rule)}</p>` : "";
    const needCheck = q.t === "order" || typing;
    const pct = Math.round((S.clear.size / S.n) * 100);
    AppKit.show(cr(S.p, S.mode === "lesson" ? "Kiểm tra cuối bài" : "Luyện " + S.n + " câu"), `<div class="gl">${side()}<section class="glcard"><div class="glbody"><div class="glhd"><span>${ic(icon)} ${title}</span><small>${q.retry ? `<i class="gx2-retry">Làm lại</i> ` : ""}Câu ${S.i + 1}/${S.qs.length}</small></div><div class="stbar glprog"><i style="width:${pct}%"></i></div>${body}${keys}${hint}${fb}</div>
      <div class="glfoot"><span>${r ? `<button type="button" class="ghost" data-act="gl-say" data-z="${esc(full)}">${ic("volume-2")} Phát âm</button>` : `<button type="button" class="ghost" data-act="gl-skip">Đáp án</button>${hintOn && !S.hint ? `<button type="button" class="ghost" data-act="gl-hint">Gợi ý</button>` : ""}`}</span>
      ${r ? `<button type="button" class="primary" data-act="gl-next">${S.i + 1 >= S.qs.length ? "Xem kết quả" : "Tiếp tục"} <kbd>↵</kbd></button>` : needCheck ? `<button type="button" class="primary" data-act="gl-check">Gửi <kbd>↵</kbd></button>` : ""}</div></section></div>`);
    if ((q.t === "listen" || q.t === "wlisten") && !r && !S.said) { S.said = true; try { Core.speak(q.e.zh); } catch (e) {} }
    if (typing && !r) { const els = [...document.querySelectorAll(".glin")], el = els.find((x) => !x.value) || els[0]; if (el) el.focus({ preventScroll: true }); }
  }
  function answer(ok, sel) {
    const q = S.qs[S.i]; S.res = { ok }; if (sel != null) S.sel = sel;
    try { Core.sfx(ok); } catch (e) {}
    if (ok) { S.clear.add(q.id); if (!q.retry) S.ok++; }
    else {
      S.cnt[q.e.zh] = (S.cnt[q.e.zh] || 0) + 1;
      if (!q.retry && !S.wrong.some((w) => w.e === q.e)) S.wrong.push(q);
      S.retries++; S.qs.push(retryOf(S.p, q)); // đưa vào hàng đợi, làm lại cuối lượt cho đến khi đúng
    }
    qView();
  }
  function check() {
    if (!S || S.res) return; const q = S.qs[S.i];
    if (q.t === "type" || q.t === "fill" || q.t === "trans" || q.t === "neg" || q.t === "fix" || q.t === "wtype" || q.t === "rewrite") {
      if (q.t === "fix" && S.fs !== 2) return AppKit.toast("Hãy chạm vào từ sai trước đã.");
      const bl = blOf(q); readVals();
      if (bl.some((b, i) => !norm(S.vals[i] || ""))) return AppKit.toast(bl.length > 1 ? "Hãy điền đủ các chỗ trống trước đã." : "Hãy gõ từ còn thiếu trước đã.");
      S.bok = bl.map((b, i) => { const v = norm(S.vals[i]); return v === norm(b.a) || (!!b.py && pyKey(v) === pyKey(b.py)) || (b.alt || []).some((a) => norm(a) && norm(a) === v); });
      return answer(S.bok.every(Boolean));
    }
    if (q.t === "order") { if (S.pick.length < q.toks.length) return AppKit.toast("Hãy xếp đủ các từ trước đã."); return answer(S.pick.map((b) => q.toks[b]).join("") === q.toks.join("")); }
  }
  // ---------- Kết quả ----------
  function finish() {
    const p = S.p, total = S.n, correct = S.ok, acc = Math.round((correct / total) * 100), wrong = total - correct;
    const stars = acc >= 90 ? 3 : acc >= 70 ? 2 : acc >= 40 ? 1 : 0, r = rec(p), before = stage(r);
    let out = {}; try { out = Core.finish("gl:" + p.g.zh, "gl", { correct, total, stars }) || {}; } catch (e) {}
    r.t = Date.now(); r.n = (r.n || 0) + 1; if (S.mode === "lesson") r.l = 1; else { const bk = "b" + (S.n >= 40 ? 40 : S.n >= 20 ? 20 : S.n); r[bk] = Math.max(r[bk] || 0, acc); }
    if (p.lrnKey) { try { const LR = Core.S.ui.lrn || (Core.S.ui.lrn = {}), o = LR[p.lrnKey] || {}; LR[p.lrnKey] = { n: (o.n || 0) + 1, best: Math.max(o.best || 0, acc), t: Date.now() }; } catch (e) {} }
    Core.save();
    const after = stage(r), mode = S.mode, n = S.n, secs = Math.round((Date.now() - S.t0) / 1000), cnt = S.cnt, nxi = pts.indexOf(p) + 1;
    try { Fx.play("fanfare"); } catch (e) {}
    const head = mode === "lesson" ? "Xong bài kiểm tra" : `Xong bộ ${n} câu`, cust = !!p.head;
    const bad = S.wrong.map((q) => q.e).slice(0, 8);
    AppKit.show(cr(p, "Kết quả"), `<div class="gl-res"><section class="pcard tone-lemon glres"><h2>${head}</h2>
      <div class="glcircles"><div class="glc a"><b>${acc}%</b><small>Chính xác</small></div><div class="glc b"><b>${correct}/${total}</b><small>Đúng ngay</small></div><div class="glc c"><b>${wrong}</b><small>Câu làm sai</small></div>
        <div class="glinfo"><b>${after > before ? "Lên bậc " + after + " · " : ""}${RANK[after]}</b></div></div>
      ${S.retries ? `<p class="note">Bạn đã làm lại ${S.retries} lượt cho các câu sai cho đến khi đúng hết.</p>` : ""}
      <p class="note">Thời gian: ${Math.floor(secs / 60)} phút ${secs % 60} giây</p>
      ${bad.length ? `<h3 class="dh">Câu hay sai</h3>${bad.map((e) => exCard(e, p) + `<small class="gx2-pr">sai ${cnt[e.zh] || 1} lần</small>`).join("")}` : `<p class="note">Không sai câu nào. Rất tốt!</p>`}
      <div class="row">${cust ? `<button type="button" class="primary" data-act="gl-redo">Làm lại</button><button type="button" class="ghost" data-act="gl-types">Chọn dạng khác</button><button type="button" class="ghost" data-act="gl-cback">Quay lại</button>` : mode === "lesson" ? `<button type="button" class="primary" data-act="gl-start" data-v="20">Luyện 20 câu</button>` : `<button type="button" class="primary" data-act="gl-redo">Làm lại ${n} câu</button><button type="button" class="ghost" data-act="gl-types">Chọn dạng khác</button>${n === 20 ? `<button type="button" class="ghost" data-act="gl-start" data-v="40">Luyện 40 câu</button>` : ""}`}${cust ? "" : nxi > 0 && nxi < pts.length ? `<button type="button" class="ghost" data-act="gl-pt" data-v="${nxi}">Học ngữ pháp tiếp theo</button>` : ""}${cust ? "" : `<button type="button" class="ghost" data-act="gl-pt-back">Về ngữ pháp</button>`}</div></section></div>`);
    S = null;
    if (acc >= 60) setTimeout(() => { try { for (let k = 0; k < 6; k++) Fx.burst(innerWidth * (0.12 + 0.15 * k), innerHeight * 0.28, "conf", 14); } catch (e) {} }, 150);
  }

  function register() {
    const A = AppKit.actions;
    A["st-grammar"] = hub;
    A["gl-lv"] = (v) => { Core.S.ui.glLv = +v; Core.save(); hub(); };
    A["gl-pt"] = point;
    A["gl-pt-back"] = () => { const i = pts.indexOf(cur); i >= 0 ? point(i) : hub(); };
    A["gl-lesson"] = () => { L = { step: 0 }; lesson(0); };
    A["gl-step"] = (v) => lesson(v);
    A["gl-start"] = (v) => startWith(cur, +v);
    A["gl-redo"] = () => { if (S) return; if (cur) { begin("p" + (lastN.base || lastN.n), lastN.n, lastN.keys && lastN.keys.length ? typesOf(cur, lastN.keys) : null); if (S) S.tyKeys = lastN.keys; } };
    A["gl-types"] = () => { if (S || !cur) return; startWith(cur, lastN.base || lastN.n); };
    A["gl-cback"] = () => { const b = cur && cur.back; S = null; if (b) b(); else hub(); };
    A["gl-say"] = (v, el) => { const z = (el && el.dataset && el.dataset.z) || ""; if (z) Core.speak(z); };
    A["gl-opt"] = (v) => { if (!S || S.res) return; const q = S.qs[S.i]; answer(+v === q.ans, +v); };
    A["gl-tok"] = (v) => {
      if (!S || S.res) return; const q = S.qs[S.i], k = v[0], i = +v.slice(1);
      if (q.t === "fix" && k === "f") { S.fp = i; if (S.fs === 2) return; if (i !== q.wrong) return answer(false, i); S.fs = 2; S.vals = []; return qView(); }
      if (q.t === "order") { if (k === "b" && !S.pick.includes(i)) S.pick.push(i); else if (k === "a") S.pick.splice(i, 1); qView(); }
    };
    A["gl-check"] = check;
    A["gl-rule"] = () => { if (!S) return; S.rule = !S.rule; qView(); };
    A["gl-fx"] = (v) => { if (!S || S.res) return; const q = S.qs[S.i]; if (q.t !== "fix") return; S.vals = [v]; S.bok = [norm(v) === norm(q.form)]; answer(S.bok[0]); };
    A["gl-skip"] = () => { if (!S || S.res) return; answer(false, null); };
    A["gl-next"] = () => { if (!S) return; S.i++; resetQ(); qView(); };
    A["gl-hint"] = () => { if (!S || S.res) return; readVals(); S.hint = true; qView(); };
    A["gl-m"] = (v) => {
      if (!S || S.res) return; const q = S.qs[S.i]; if (q.t !== "match") return;
      const s = v[0], i = +v.slice(1); S.mBad = null;
      if (!S.mSel || S.mSel.s === s) { S.mSel = { s, i }; return qView(); }
      const a = S.mSel; S.mSel = null;
      if (a.i === i) { S.mDone.push(i); if (S.mDone.length >= q.pairs.length) return answer(S.mErr === 0); }
      else { S.mErr++; S.mBad = a.s === "z" ? [a.i, i] : [i, a.i]; }
      qView();
    };
    document.addEventListener("input", (e) => { const t = e.target; if (S && t && t.classList && t.classList.contains("glin")) S.vals[+t.dataset.i] = t.value; });
    document.addEventListener("keydown", (e) => {
      const tg0 = e.target;
      if (S && tg0 && tg0.classList && tg0.classList.contains("glin") && !e.isComposing) {
        const all = [...document.querySelectorAll(".glin")], k = all.indexOf(tg0);
        if (e.key === " " && all[k + 1]) { e.preventDefault(); all[k + 1].focus(); return; }
        if (e.key === "Backspace" && !tg0.value && k > 0) { e.preventDefault(); all[k - 1].focus(); return; }
      }
      if (S && !S.res && !e.isComposing && !e.ctrlKey && !e.metaKey && !e.altKey && /^[a-dA-D]$/.test(e.key) && document.querySelector(".gl .glcard")) {
        const tg = e.target, typing = tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA"), q = S.qs[S.i], k = e.key.toUpperCase().charCodeAt(0) - 65;
        if (!typing && q && q.opts && k < q.opts.length && q.t !== "match") { e.preventDefault(); return A["gl-opt"](k); }
      }
      if (e.key !== "Enter" || e.isComposing || !S || !document.querySelector(".gl .glcard")) return;
      const t = e.target; if (t && t.tagName === "BUTTON") return;
      e.preventDefault(); S.res ? A["gl-next"]() : check();
    });
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  // Cầu nối cho trang Unit (app.js): điểm ngữ pháp có đủ dữ liệu luyện không, bậc hiện tại, và mở bài hướng dẫn hoặc bộ 20/40 câu.
  const has = (g) => !!(g && g.d && exOf(g).length >= 2);
  const stat = (g) => { const r = U()[g.zh] || {}; return { r: { l: r.l || 0, n: r.n || 0, b20: r.b20 || 0, b40: r.b40 || 0 }, s: stage(r) }; };
  async function open(zh, lv, mode) {
    const msu = isMsu(lv);
    if (lv && !msu) { Core.S.ui.glLv = +lv; Core.save(); }
    await load(msu ? +lv : LV());
    const i = pts.findIndex((p) => p.g.zh === zh);
    if (i < 0) return AppKit.toast("Điểm ngữ pháp này chưa đủ dữ liệu để luyện.");
    cur = pts[i]; S = null; L = null;
    if (mode === "lesson") AppKit.actions["gl-lesson"](); else AppKit.actions["gl-start"](mode);
  }
  // Bộ bài tập từ danh sách từ / câu bất kỳ (mục Từ vựng của Unit, Ôn nhiều Unit). o = { key, title, words:[{z,p,v,e,ev,ep}], sents:[{zh,vi,py?}], head:[[nhãn, act]...], back(), lrnKey }
  const syl = (p) => { const out = []; for (const chunk of String(p || "").toLowerCase().split(/[\s']+/)) { let r = chunk.replace(/[^a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/g, ""); while (r) { const m = r.match(SYL); if (!m) return [r]; out.push(m[0]); r = r.slice(m[0].length); } } return out; };
  const mean1 = (v) => String(v || "").split(/[;；]/)[0].replace(/^\s*\([^)]*\)\s*/, "").trim().slice(0, 60);
  function custom(o) {
    const wd = [], ex = [], seen = new Set(), seenW = new Set();
    (o.words || []).forEach((w) => { if (!w || !w.z || seenW.has(w.z)) return; seenW.add(w.z); const vi = mean1(w.v); wd.push({ zh: w.z, vi, py: syl(w.p), pys: String(w.p || ""), ty: w.t || "", w: 1 });
      if (w.e && w.ev && !seen.has(w.e) && norm(w.e).length <= 24) { seen.add(w.e); let py = String(w.ep || "").replace(/[.,!?;:，。！？、；：]/g, " ").split(/\s+/).filter(Boolean); if (py.length !== norm(w.e).length) py = pyArr(w.e); ex.push({ zh: w.e, vi: w.ev, py }); } });
    (o.sents || []).forEach((x) => { if (!x || !x.zh || !x.vi || seen.has(x.zh)) return; seen.add(x.zh); ex.push({ zh: x.zh, vi: x.vi, py: Array.isArray(x.py) && x.py.length ? x.py : pyArr(x.zh) }); });
    const p = { g: { zh: "set:" + (o.key || o.title), vi: o.title || "Bài tập", d: { r: "", a: [], ex: [] } }, unit: "", ex, wd: wd.length >= 3 ? wd : null, f: wd.map((x) => x.zh).filter((z) => z.length <= 6), us: 1, head: o.head || [[o.title || "Bài tập"]], back: o.back, lrnKey: o.lrnKey || "", gramKeys: o.gram || [], fixed: !!o.fixed };
    p.pool = p.f.slice();
    if (!p.wd && ex.length < 2) return AppKit.toast("Phần này chưa đủ từ hoặc câu để tạo bài tập.");
    if (!p.wd) { p.wd = null; }
    S = null; L = null; startWith(p, o.fixed ? Math.max(10, Math.min(40, (wd.length || ex.length) * 2)) : o.n || 20);
  }
  return { has, stat, open, custom, groups: () => GROUPS.map((g) => g.slice(0, 4)) };
})();
window.GramLab = GramLab;
