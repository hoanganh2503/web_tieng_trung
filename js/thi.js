// Luyện thi HSK (HSK 2.0, cấp 1-6) và HSKK: luyện theo kỹ năng, ngữ pháp riêng từng phần và đề thi thử trọn bộ.
// Câu hỏi tự tạo từ từ vựng, câu ví dụ, bài đọc và ngữ pháp của giáo trình trong web (cộng ngân hàng đề nói tự soạn ở hskk.js).
// Cấu trúc đề (số câu, số phần, dạng từng phần, thời gian, thang điểm) theo đề thi thật của Hanban.
// Nội dung câu hỏi KHÔNG phải đề thi thật và không chép từ sách luyện thi nào.
// Mỗi "bộ" và mỗi "đề" dùng hạt giống cố định, nên cùng số thứ tự luôn ra cùng nội dung.
const ExamData = (() => {
  let R = Math.random;
  const rng = (seed) => { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const seeded = (seed, fn) => { const old = R; R = rng(seed); try { return fn(); } finally { R = old; } };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(R() * a.length)];
  const uniq = (a, f = (x) => x) => { const s = new Set(); return a.filter((x) => { const k = f(x); if (s.has(k)) return false; s.add(k); return true; }); };
  const norm = (s) => String(s || "").replace(/[\s，。？！、,.?!“”"'‘’：:；;…—\-（）()]/g, "");
  const cut = (s, n) => (s.length > n ? s.slice(0, n) + "…" : s);

  // Cấu trúc đề thi thử trọn bộ. Điểm thi thật: HSK 1-2 là 200, HSK 3-6 là 300 (đạt từ 60%).
  const HSK = {
    1: { total: 200, pass: 120, min: 40, sec: {   // 40 câu: Nghe 20 (khoảng 15'), Đọc 20 (17')
      listen: [{ type: "judgeW", n: 5, name: "Nghe từ, cho biết nghĩa hiển thị đúng hay sai (đề thật: xem tranh)" }, { type: "mean3", n: 5, name: "Nghe câu, chọn nội dung đúng (đề thật: chọn tranh)" }, { type: "dlg", n: 5, name: "Nghe đối thoại, chọn nội dung đúng (đề thật: ghép tranh)" }, { type: "lword", n: 5, name: "Nghe câu, chọn đáp án (3 lựa chọn)" }],
      read: [{ type: "rjudgeW", n: 5, name: "Đọc từ, cho biết nghĩa hiển thị đúng hay sai (đề thật: xem tranh)" }, { type: "rmean", n: 5, name: "Đọc câu, chọn nội dung đúng (đề thật: chọn tranh)" }, { type: "match", n: 5, name: "Ghép câu hỏi với câu trả lời" }, { type: "fill", n: 5, name: "Chọn từ điền vào chỗ trống" }] } },
    2: { total: 200, pass: 120, min: 55, sec: {   // 60 câu: Nghe 35 (khoảng 25'), Đọc 25 (22')
      listen: [{ type: "judgeS", n: 10, name: "Nghe câu, cho biết nội dung đúng hay sai (đề thật: xem tranh)" }, { type: "dlg", n: 10, name: "Nghe đối thoại, chọn nội dung đúng (đề thật: ghép tranh)" }, { type: "dlg3", n: 10, name: "Nghe đối thoại và câu hỏi, chọn đáp án (3 lựa chọn)" }, { type: "dlgL", n: 5, name: "Nghe đối thoại dài hơn, chọn đáp án (3 lựa chọn)" }],
      read: [{ type: "rmean", n: 5, name: "Đọc câu, chọn nội dung đúng (đề thật: ghép tranh)" }, { type: "fill", n: 5, name: "Chọn từ điền vào chỗ trống" }, { type: "rjudge", n: 5, name: "Đọc đoạn ngắn, cho biết câu có dấu ★ đúng hay sai" }, { type: "match", n: 10, name: "Ghép câu hỏi với câu trả lời" }] } },
    // HSK 3-6 dựng theo cấu trúc đề thật (đối chiếu với đề thi thật/đề mô phỏng của Hanban): số câu, số phần, dạng từng phần.
    // Phần có ảnh trong đề thật được thay bằng lựa chọn chữ, vì web không có ảnh đề.
    3: { total: 300, pass: 180, min: 90, sec: {   // 80 câu: Nghe 40 (khoảng 35'), Đọc 30 (25'), Viết 10 (15')
      listen: [{ type: "dlg3", n: 10, name: "Nghe đối thoại ngắn, chọn nội dung đúng (đề thật: ghép với tranh)" }, { type: "judge", n: 10, name: "Nghe và phán đoán đúng sai" }, { type: "dlg3", n: 10, name: "Nghe đối thoại, chọn đáp án (3 lựa chọn)" }, { type: "dlgL", n: 10, name: "Nghe đối thoại dài hơn, chọn đáp án (3 lựa chọn)" }],
      read: [{ type: "match", n: 10, name: "Ghép câu hỏi với câu trả lời" }, { type: "fill", n: 10, name: "Chọn từ điền vào chỗ trống" }, { type: "rpass", n: 10, name: "Đọc đoạn ngắn, chọn đáp án (3 lựa chọn)" }],
      write: [{ type: "order", n: 5, name: "Sắp xếp các từ thành câu" }, { type: "wfill", n: 5, name: "Gõ chữ Hán còn thiếu theo pinyin" }] } },
    4: { total: 300, pass: 180, min: 105, sec: {  // 100 câu: Nghe 45 (30'), Đọc 40 (40'), Viết 15 (25')
      listen: [{ type: "judge", n: 10, name: "Nghe và phán đoán đúng sai" }, { type: "dlg", n: 15, name: "Nghe đối thoại ngắn, chọn đáp án" }, { type: "dlgL", n: 20, name: "Nghe đối thoại và đoạn văn dài, chọn đáp án" }],
      read: [{ type: "fill", n: 10, name: "Chọn từ điền vào chỗ trống" }, { type: "sort3", n: 10, name: "Sắp xếp ba câu thành đoạn văn" }, { type: "rpass", n: 20, name: "Đọc đoạn văn, chọn đáp án" }],
      write: [{ type: "order", n: 10, name: "Sắp xếp các từ thành câu" }, { type: "compose1", n: 5, name: "Dùng từ cho sẵn để viết câu" }] } },
    5: { total: 300, pass: 180, min: 125, sec: {  // 100 câu: Nghe 45 (30'), Đọc 45 (45'), Viết 10 (40')
      listen: [{ type: "dlg", n: 20, name: "Nghe đối thoại ngắn, chọn đáp án" }, { type: "dlgL", n: 25, name: "Nghe đối thoại và đoạn văn dài, chọn đáp án" }],
      read: [{ type: "fillp", n: 15, name: "Chọn từ điền vào đoạn văn" }, { type: "rcons", n: 10, name: "Đọc đoạn văn, chọn nội dung phù hợp" }, { type: "rpass", n: 20, name: "Đọc đoạn văn dài, chọn đáp án" }],
      write: [{ type: "order", n: 8, name: "Sắp xếp các từ thành câu" }, { mix: [["compose80", 1], ["compose80b", 1]], name: "Viết đoạn văn khoảng 80 chữ (một bài theo từ cho sẵn, một bài theo chủ đề; đề thật: một bài theo tranh)" }] } },
    6: { total: 300, pass: 180, min: 140, sec: {  // 101 câu: Nghe 50 (35'), Đọc 50 (50'), Viết 1 bài (45')
      listen: [{ type: "lpass", n: 15, name: "Nghe đoạn văn, chọn nội dung đúng" }, { type: "lpass", n: 15, name: "Nghe bài phỏng vấn/đoạn dài, chọn đáp án" }, { type: "lpassL", n: 20, name: "Nghe đoạn văn dài, chọn đáp án" }],
      read: [{ type: "errs", n: 10, name: "Chọn câu có lỗi sai" }, { type: "fillp", n: 10, name: "Chọn từ điền vào đoạn văn" }, { type: "gapsent", n: 10, name: "Chọn câu điền vào đoạn văn" }, { type: "rpass", n: 20, name: "Đọc đoạn văn, chọn đáp án" }],
      write: [{ type: "shrink", n: 1, name: "Đọc đoạn văn khoảng 1000 chữ rồi viết lại thành bài tóm tắt khoảng 400 chữ" }] } },
  };
  const SEC_NAME = { listen: "Nghe hiểu", read: "Đọc hiểu", write: "Viết" };
  const MOCKS = 30, HKMOCKS = 15, SETS = 12, SETN = 10;
  // Mức độ đề thi thử: chia đều 3 nhóm theo số thứ tự (0 dễ, 1 trung bình, 2 khó)
  const TIERS = ["Dễ", "Trung bình", "Khó"];
  const tierOf = (no, total) => Math.min(2, Math.floor((no - 1) / (total / 3)));
  let DIFF = 1;
  // Dễ: câu/từ ngắn, đáp án nhiễu khác xa. Khó: câu/từ dài, đáp án nhiễu gần giống.
  const split = (arr, f, diff, min = 30) => {
    if (diff === 1 || arr.length < min * 2) return arr;
    const s = arr.slice().sort((a, b) => f(a) - f(b)), k = Math.ceil(s.length * 0.5);
    return diff === 0 ? s.slice(0, k) : s.slice(s.length - k);
  };
  const view = (d, diff) => diff === 1 ? d : Object.assign({}, d, {
    sents: split(d.sents, (s) => s.zh.length, diff, 60),
    pairs: split(d.pairs, (p) => p.q.length + p.a.length, diff, 20),
    dlgs: split(d.dlgs, (p) => p.a.length + p.b.length, diff, 30),
    gex: split(d.gex, (e) => e.zh.length, diff, 40),
    cur: split(d.cur, (w) => w.z.length * 10 + (w.p || "").length, diff, 20),
  });

  // ---- Dữ liệu nguồn theo cấp ----
  const cache = {};
  function gather(n) {
    if (cache[n]) return cache[n];
    const words = [], sents = [], seen = new Set(), pairs = [], dlgs = [], gram = [], gex = [], oldPairs = [], texts = [];
    for (let l = 1; l <= n; l++) {
      Core.units("std", l).forEach((u) => {
        u.words.forEach((w) => {
          if (!w || !w.z) return;
          words.push({ ...w, lvl: l });
          if (l >= Math.max(1, n - 1) && w.e && w.ev && w.e.length >= 4 && !seen.has(w.e)) { seen.add(w.e); sents.push({ zh: w.e, vi: w.ev, w, lvl: l }); }
        });
        ((u.reading && u.reading.texts) || []).forEach((t) => {
          const ls = t.lines || [];
          ls.forEach((ln, i) => {
            const zh = (ln.zh || "").trim(), nx = ls[i + 1];
            if (nx && /[？?]$/.test(zh) && nx.zh && !/[？?]$/.test(nx.zh.trim()) && nx.zh.trim().length >= 4) oldPairs.push({ q: zh, a: nx.zh.trim(), qvi: ln.vi || "", avi: nx.vi || "" });
          });
        });
        if (l < Math.max(1, n - 1)) return;
        ((u.reading && u.reading.texts) || []).forEach((t) => {
          const ls = t.lines || [];
          ls.forEach((ln, i) => {
            if (i === 0) { const tl = ls.map((x) => ({ zh: (x.zh || "").trim(), vi: x.vi || "" })).filter((x) => x.zh); if (tl.length) texts.push({ ls: tl, lvl: l, title: t.title || "", tv: t.tv || "" }); }
            const zh = (ln.zh || "").trim();
            if (zh.length >= 5 && ln.vi && !seen.has(zh) && /[。？！]$/.test(zh)) { seen.add(zh); sents.push({ zh, vi: ln.vi, w: null, lvl: l }); }
            const nx = ls[i + 1];
            if (nx && zh && nx.zh && nx.zh.length >= 3) {
              dlgs.push({ a: zh, b: nx.zh.trim(), avi: ln.vi || "", bvi: nx.vi || "" });
              if (/[？?]$/.test(zh) && !/[？?]$/.test(nx.zh.trim()) && nx.zh.trim().length >= 4) pairs.push({ q: zh, a: nx.zh.trim(), qvi: ln.vi || "", avi: nx.vi || "" });
            }
          });
        });
        if (l >= n - 1) (u.grammar || []).forEach((g) => {
          if (!g || !g.d || !g.d.ex) return;
          const gi = { pt: g.zh, ptvi: g.vi, r: g.d.r || "", f: g.d.f || [], a: g.d.a || [], lvl: l };
          gram.push(gi);
          g.d.ex.forEach((e) => { if (e && e[0] && e[1] && e[0].length >= 4) gex.push({ zh: e[0], vi: e[1], g: gi }); });
          ((window.CURR && CURR.gx && CURR.gx[g.zh]) || []).forEach((e) => { if (e && e[0] && e[1] && e[0].length >= 4) gex.push({ zh: e[0], vi: e[1], g: e[3] ? { ...gi, f: [e[3]] } : gi, x: 1 }); });   // câu bổ sung (uniq ở dưới bỏ câu trùng)
        });
      });
    }
    if (n <= 2 && window.HskkBank) HskkBank.so.answer.forEach(([q, a, vi]) => { pairs.push({ q, a, qvi: vi, avi: "" }); dlgs.push({ a: q, b: a, avi: vi, bvi: "" }); });
    if (pairs.length < 60) pairs.push(...oldPairs);
    const all = uniq(words, (w) => w.z), cur = all.filter((w) => w.lvl === n);
    return (cache[n] = { n, words: all, cur: cur.length >= 20 ? cur : all, sents, pairs: uniq(pairs, (p) => p.q + p.a), dlgs: uniq(dlgs, (p) => p.a + p.b), gram, gex: uniq(gex, (e) => e.zh), texts });
  }
  const others = (arr, cur, key, k) => {
    const pool = shuffle(uniq(arr.filter((x) => key(x) !== key(cur)), key));
    if (DIFF !== 2) return pool.slice(0, k);
    const L = String(key(cur)).length;   // mức khó: chọn đáp án nhiễu có độ dài gần nhất
    return pool.slice(0, 60).sort((a, b) => Math.abs(String(key(a)).length - L) - Math.abs(String(key(b)).length - L)).slice(0, k);
  };
  const swapVariants = (toks, k) => {
    const out = new Set(), orig = toks.join(""), n = toks.length;
    for (let t = 0; t < 40 && out.size < k; t++) {
      const a = toks.slice(), i = Math.floor(R() * (n - 1));
      if (t % 2) { const j = Math.floor(R() * n); [a[i], a[j]] = [a[j], a[i]]; } else [a[i], a[i + 1]] = [a[i + 1], a[i]];
      const s = a.join(""); if (s !== orig) out.add(s);
    }
    return [...out];
  };
  const mc = (type, q, right, wrong, label, extra) => Object.assign({ type, prompt: "" }, q, { opts: shuffle([right, ...wrong]).map((o) => ({ label: label(o), ok: o === right })) }, extra);

  // ---- Đoạn văn cho các dạng đề dài ----
  const viSents = (v) => (String(v || "").match(/[^.!?…]+[.!?…]+["”)]*|[^.!?…]+$/g) || []).map((s) => s.trim()).filter((s) => s.length >= 16 && s.length <= 150 && !/[?？]["”)]*$/.test(s));   // bỏ câu hỏi: đáp án phải là một nhận định
  const zhSents = (z) => (String(z || "").match(/[^。！？；]+[。！？；”’]*/g) || []).map((s) => s.trim()).filter(Boolean);
  // Lấy một đoạn gồm các dòng liên tiếp của một bài đọc, dài khoảng minC–maxC chữ
  function passage(d, minC, maxC, minL) {
    minL = minL || 1;
    const ts = d.texts.filter((t) => t.ls.length >= minL);
    for (let k = 0; ts.length && k < 40; k++) {
      const t = pick(ts), st = Math.floor(R() * Math.max(1, t.ls.length - minL + 1)), acc = []; let c = 0;
      for (let i = st; i < t.ls.length; i++) {
        const L = t.ls[i];
        if (acc.length >= minL && c + L.zh.length > maxC) break;
        acc.push(L); c += L.zh.length;
        if (c >= minC && acc.length >= minL) break;
      }
      if (acc.length >= minL && c >= minC * 0.7 && c <= maxC * 1.6) return { t, zh: acc.map((x) => x.zh), vi: acc.map((x) => x.vi).join(" ") };
    }
    return null;
  }
  function viPool(d) { if (!d._vp) { const a = []; d.texts.forEach((t) => t.ls.forEach((l) => viSents(l.vi).forEach((s) => a.push({ s, t })))); d._vp = a; } return d._vp; }
  // Đáp án đúng: một câu tiếng Việt trong bản dịch của đoạn. Đáp án nhiễu: câu từ các bài khác.
  function detail(d, p, k) {
    const mine = viSents(p.vi); if (!mine.length) return null;
    const right = pick(mine), L = right.length;
    let pool = shuffle(uniq(viPool(d).filter((x) => x.t !== p.t && !p.vi.includes(x.s)).map((x) => x.s))).slice(0, 80);
    if (DIFF === 2) pool.sort((a, b) => Math.abs(a.length - L) - Math.abs(b.length - L));
    const wrong = pool.slice(0, k - 1);
    return wrong.length < k - 1 ? null : { right, wrong };
  }
  function passQ(d, type, rg, k, listen, prompt) {
    const p = passage(d, rg[0], rg[1], rg[2]), o = p && detail(d, p, k);
    if (!o) return listen ? G.mean(d) : G.rmean(d);
    const q = listen ? { say: p.zh.join(" "), lines: p.zh } : { show: p.zh.join("\n"), zhShow: true, passage: true };
    return mc(type, Object.assign(q, { prompt, zh: true, why: `${p.zh.join("")} — ${cut(p.vi, 200)}` }), o.right, o.wrong, (x) => x);
  }

  // ---- Các dạng câu hỏi ----
  const G = {
    // Nghe
    word(d) { const ws = d.cur.filter((x) => x.p), w = pick(ws); return mc("word", { say: w.z, prompt: "Nghe và chọn pinyin đúng", why: `${w.z} (${w.p}): ${w.sv}` }, w, others(ws, w, (x) => x.p, 3), (o) => o.p); },
    sent(d) { const s = pick(d.sents); return mc("sent", { say: s.zh, prompt: "Nghe và chọn câu đúng", zh: true, why: `${s.zh}: ${s.vi}` }, s, others(d.sents, s, (x) => x.zh, 3), (o) => o.zh); },
    tf(d) {
      const s = pick(d.sents), same = R() < 0.5, o = same ? s : others(d.sents, s, (x) => x.zh, 1)[0];
      return { type: "tf", say: s.zh, prompt: "Nghe câu, rồi cho biết câu viết dưới đây có giống câu bạn nghe không", show: o.zh, zhShow: true, opts: [{ label: "Giống", ok: same }, { label: "Khác", ok: !same }], why: same ? "Hai câu giống nhau." : `Câu nghe được là: ${s.zh}` };
    },
    mean(d, k = 4) { const s = pick(d.sents); return mc("mean", { say: s.zh, prompt: "Nghe và chọn nghĩa đúng", why: `${s.zh}: ${s.vi}` }, s, others(d.sents, s, (x) => x.vi, k - 1), (o) => o.vi); },
    mean3(d) { return G.mean(d, 3); },
    reply(d) { const p = pick(d.pairs); return mc("reply", { say: p.q, prompt: "Nghe câu hỏi và chọn câu đáp lại phù hợp", zh: true, why: `${p.q} (${p.qvi}) → ${p.a}` }, p, others(d.pairs, p, (x) => x.a, 3), (o) => o.a); },
    dlg(d, k = 4) {
      const p = pick(d.dlgs.filter((x) => x.avi && x.bvi) .length >= 4 ? d.dlgs.filter((x) => x.avi && x.bvi) : d.dlgs);
      const lab = (o) => (o.avi && o.bvi ? `${cut(o.avi, 55)} / ${cut(o.bvi, 55)}` : cut(o.avi || o.bvi || o.b, 110));   // rút ngắn để thấy hết các đáp án mà không phải kéo xuống
      return mc("dlg", { say: p.a + " " + p.b, lines: [p.a, p.b], prompt: "Nghe đoạn đối thoại và chọn nội dung đúng", zh: true, why: `${p.a} ${p.b}` }, p, others(d.dlgs, p, lab, k - 1), lab);
    },
    dlg3(d) { return G.dlg(d, 3); },
    glisten(d) { const e = pick(d.gex); return mc("glisten", { say: e.zh, prompt: "Nghe câu có điểm ngữ pháp và chọn nghĩa đúng", why: `${e.zh}: ${e.vi} · ${e.g.pt}` }, e, others(d.gex, e, (x) => x.vi, 3), (o) => o.vi); },
    gheard(d) {
      const e = pick(d.gex), pts = uniq(d.gram, (g) => g.pt);
      return mc("gheard", { say: e.zh, prompt: "Nghe câu và cho biết câu dùng điểm ngữ pháp nào", why: `${e.zh}: ${e.vi}. ${e.g.pt}: ${cut(e.g.r, 90)}` }, e.g, others(pts, e.g, (x) => x.pt, 3), (o) => o.pt);
    },
    // Đọc
    fill(d) {
      const pool = d.sents.filter((s) => s.w && s.zh.includes(s.w.z) && s.w.z.length <= 4);
      if (!pool.length) return G.rmean(d);
      const s = pick(pool), w = s.w, same = d.words.filter((x) => x.t && x.t === w.t && x.z !== w.z);
      const wrong = shuffle(uniq((same.length >= 3 ? same : d.words).filter((x) => x.z !== w.z && !s.zh.includes(x.z)), (x) => x.z)).slice(0, 3);
      return mc("fill", { prompt: "Chọn từ điền vào chỗ trống", show: s.zh.replace(w.z, "＿＿"), hint: s.vi, zhShow: true, why: `${s.zh} (${w.z}: ${w.sv})` }, w, wrong, (o) => o.z);
    },
    rmean(d) { const s = pick(d.sents); return mc("rmean", { prompt: "Đọc câu và chọn nghĩa đúng", show: s.zh, zhShow: true, why: `${s.zh}: ${s.vi}` }, s, others(d.sents, s, (x) => x.vi, 3), (o) => o.vi); },
    wmean(d) { const ws = d.cur.filter((x) => x.sv), w = pick(ws); return mc("wmean", { prompt: "Chọn nghĩa đúng của từ", show: w.z, zhShow: true, why: `${w.z} (${w.p}): ${w.sv}` }, w, others(ws, w, (x) => x.sv, 3), (o) => o.sv); },
    rreply(d) { const p = pick(d.pairs); return mc("rreply", { prompt: "Đọc câu hỏi và chọn câu đáp lại phù hợp", show: p.q, zhShow: true, zh: true, hint: p.qvi, why: `${p.q} (${p.qvi}) → ${p.a}` }, p, others(d.pairs, p, (x) => x.a, 3), (o) => o.a); },
    gfill(d) {
      const pool = d.gex.filter((e) => e.g.f.some((f) => f && e.zh.includes(f)));
      if (!pool.length) return G.gmean(d);
      const e = pick(pool), f = e.g.f.filter((x) => x && e.zh.includes(x)).sort((a, b) => b.length - a.length)[0];
      const near = e.g.a.filter((x) => x && x !== f && !e.zh.includes(x));
      const rest = shuffle(uniq(d.gram.flatMap((g) => g.f).filter((x) => x && x !== f && !e.zh.includes(x) && Math.abs(x.length - f.length) <= 1)));
      const wrong = uniq([...shuffle(near), ...rest]).slice(0, 3);
      if (wrong.length < 3) return G.gmean(d);
      return mc("gfill", { prompt: "Chọn từ/cấu trúc điền vào chỗ trống", show: e.zh.replace(f, "＿＿"), hint: e.vi, zhShow: true, why: `${e.zh} · ${e.g.pt}: ${cut(e.g.r, 90)}` }, f, wrong, (o) => o);
    },
    gpt(d) {
      const e = pick(d.gex), pts = uniq(d.gram, (g) => g.pt);
      return mc("gpt", { prompt: "Câu này dùng điểm ngữ pháp nào?", show: e.zh, zhShow: true, hint: e.vi, why: `${e.pt || e.g.pt}: ${cut(e.g.r, 100)}` }, e.g, others(pts, e.g, (x) => x.pt, 3), (o) => o.pt);
    },
    gmean(d) { const e = pick(d.gex); return mc("gmean", { prompt: "Đọc câu (có điểm ngữ pháp) và chọn nghĩa đúng", show: e.zh, zhShow: true, why: `${e.zh}: ${e.vi} · ${e.g.pt}` }, e, others(d.gex, e, (x) => x.vi, 3), (o) => o.vi); },
    // Viết
    order(d) {
      const pool = d.sents.filter((s) => { const n = Core.segment(s.zh).length; return n >= 3 && n <= 9; });
      if (!pool.length) return G.rmean(d);
      const s = pick(pool), toks = Core.segment(s.zh);
      return { type: "order", prompt: "Sắp xếp các từ thành câu đúng", hint: s.vi, toks: shuffle(toks), ans: toks.join(""), why: `${s.zh}: ${s.vi}` };
    },
    err(d, src) {
      const pool = (src || d.sents).filter((s) => { const n = Core.segment(s.zh).length; return n >= 4 && n <= 9; });
      if (!pool.length) return G.rmean(d);
      const s = pick(pool), toks = Core.segment(s.zh), wrong = swapVariants(toks, 3);
      if (wrong.length < 3) return G.rmean(d);
      const right = toks.join("");
      return { type: "err", prompt: "Chọn câu có trật tự từ đúng", zh: true, hint: s.vi, opts: shuffle([right, ...wrong]).map((o) => ({ label: o, ok: o === right })), why: `${s.zh}: ${s.vi}` };
    },
    trans(d) { const s = pick(d.sents); return mc("trans", { prompt: "Chọn câu tiếng Trung có nghĩa này", show: s.vi, zh: true, why: `${s.vi}: ${s.zh}` }, s, others(d.sents, s, (x) => x.zh, 3), (o) => o.zh); },
    dict(d) { const s = pick(d.sents.filter((x) => x.zh.length <= 18).length ? d.sents.filter((x) => x.zh.length <= 18) : d.sents); return { type: "type", say: s.zh, prompt: "Nghe và gõ lại câu bạn nghe được (cần bàn phím tiếng Trung)", ans: s.zh, hint: s.vi, why: `${s.zh}: ${s.vi}` }; },
    wtype(d) { const ws = d.cur.filter((w) => w.sv && w.z.length <= 3), w = pick(ws); return { type: "type", prompt: "Gõ chữ Hán của từ này (cần bàn phím tiếng Trung)", show: w.sv, hint: Core.noPy(d.cur) ? "" : w.p, ans: w.z, why: `${w.z} (${w.p}): ${w.sv}` }; },
    gorder(d) {
      const pool = d.gex.filter((e) => { const n = Core.segment(e.zh).length; return n >= 3 && n <= 9; });
      if (!pool.length) return G.gmean(d);
      const e = pick(pool), toks = Core.segment(e.zh);
      return { type: "order", prompt: `Sắp xếp thành câu (${e.g.pt})`, hint: e.vi, toks: shuffle(toks), ans: toks.join(""), why: `${e.zh}: ${e.vi} · ${e.g.pt}` };
    },
    gerr(d) { return G.err(d, d.gex); },
    // ---- Các dạng theo cấu trúc đề thật (đoạn văn dài, điền đoạn, câu sai, viết đoạn) ----
    match(d) { return G.rreply(d); },
    // HSK 1-2: đề thật cho xem tranh rồi phán đoán đúng sai; web không có ảnh nên dùng nghĩa tiếng Việt thay cho tranh
    judgeW(d) {
      const ws = d.cur.filter((x) => x.sv), w = pick(ws), same = R() < 0.5, o = same ? w : others(ws, w, (x) => x.sv, 1)[0];
      return { type: "judgeW", say: w.z, prompt: "Nghe từ, rồi cho biết nghĩa bên dưới đúng hay sai (đề thật: xem tranh)", show: o.sv, zhShow: false, opts: [{ label: "Đúng", ok: same }, { label: "Sai", ok: !same }], why: `${w.z} (${w.p}): ${w.sv}` };
    },
    rjudgeW(d) {
      const ws = d.cur.filter((x) => x.sv), w = pick(ws), same = R() < 0.5, o = same ? w : others(ws, w, (x) => x.sv, 1)[0];
      return { type: "rjudgeW", prompt: "Đọc từ, rồi cho biết nghĩa bên dưới đúng hay sai (đề thật: xem tranh)", show: w.z, zhShow: true, hint: o.sv, opts: [{ label: "Đúng", ok: same }, { label: "Sai", ok: !same }], why: `${w.z} (${w.p}): ${w.sv}` };
    },
    judgeS(d) {
      const s = pick(d.sents), same = R() < 0.5, o = same ? s : others(d.sents, s, (x) => x.vi, 1)[0];
      return { type: "judgeS", say: s.zh, prompt: "Nghe câu, rồi cho biết nội dung bên dưới đúng hay sai (đề thật: xem tranh)", show: o.vi, zhShow: false, opts: [{ label: "Đúng", ok: same }, { label: "Sai", ok: !same }], why: `${s.zh}: ${s.vi}` };
    },
    rjudge(d) {
      const p = passage(d, 18, 70, 2), mine = p && viSents(p.vi).concat(p.vi.split(/(?<=[.!])\s+/)).filter((s) => s.length >= 10 && !/[?]$/.test(s));
      if (!p || !mine.length) return G.rmean(d);
      const same = R() < 0.5, far = shuffle(viPool(d).filter((x) => x.t !== p.t).map((x) => x.s));
      if (!same && !far.length) return G.rmean(d);
      return { type: "rjudge", prompt: "Đọc đoạn ngắn, rồi cho biết câu có dấu ★ đúng hay sai", show: p.zh.join("\n"), zhShow: true, passage: true, hint: "★ " + (same ? pick(mine) : far[0]), opts: [{ label: "Đúng", ok: same }, { label: "Sai", ok: !same }], why: `${p.zh.join("")} — ${cut(p.vi, 160)}` };
    },
    // HSK 1 phần Nghe 4: nghe câu rồi chọn từ có trong câu (đề thật: nghe câu và câu hỏi, chọn đáp án)
    lword(d) {
      const pool = d.sents.filter((s) => s.w && s.zh.includes(s.w.z) && s.w.sv); if (!pool.length) return G.mean3(d);
      const s = pick(pool), w = s.w, wrong = shuffle(uniq(d.words.filter((x) => x.z !== w.z && !s.zh.includes(x.z) && x.sv), (x) => x.z)).slice(0, 2);
      return mc("lword", { say: s.zh, prompt: "Nghe câu, rồi chọn từ có trong câu", why: `${s.zh}: ${s.vi}` }, w, wrong, (o) => `${o.z} (${o.sv})`);
    },
    judge(d) {
      const zhMode = d.n <= 3, p = passage(d, zhMode ? 8 : 30, zhMode ? 50 : 110, zhMode ? 1 : 2);
      if (!p) return G.tf(d);
      const same = R() < 0.5, other = d.texts.filter((t) => t !== p.t);
      let st;
      if (zhMode) {
        const mine = p.zh.filter((s) => s.length >= 4), far = shuffle(other.flatMap((t) => t.ls.map((l) => l.zh)).filter((s) => s.length >= 4 && s.length <= 40));
        if (!mine.length || !far.length) return G.tf(d);
        st = same ? pick(mine) : far[0];
      } else {
        const mine = viSents(p.vi), far = shuffle(viPool(d).filter((x) => x.t !== p.t).map((x) => x.s));
        if (!mine.length || !far.length) return G.tf(d);
        st = same ? pick(mine) : far[0];
      }
      return { type: "judge", say: p.zh.join(" "), lines: p.zh, prompt: "Nghe, rồi cho biết câu có dấu ★ bên dưới đúng hay sai so với nội dung vừa nghe", show: "★ " + st, zhShow: zhMode, opts: [{ label: "Đúng", ok: same }, { label: "Sai", ok: !same }], why: `${p.zh.join("")}${zhMode ? "" : " — " + cut(p.vi, 160)}` };
    },
    dlgL(d) { const r = d.n >= 5 ? [120, 300, 1] : d.n === 4 ? [70, 170, 2] : [40, 100, 3]; return passQ(d, "dlgL", r, d.n <= 3 ? 3 : 4, true, "Nghe hội thoại hoặc đoạn văn dài, rồi chọn nội dung đúng"); },
    lpass(d) { return passQ(d, "lpass", d.n >= 5 ? [70, 260, 1] : [35, 100, 1], 4, true, "Nghe đoạn văn, rồi chọn nội dung đúng với đoạn đã nghe"); },
    lpassL(d) { return passQ(d, "lpassL", d.n >= 5 ? [200, 460, 1] : [90, 200, 2], 4, true, "Nghe đoạn văn dài, rồi chọn nội dung đúng"); },
    rpass(d) { const r = d.n >= 6 ? [300, 600, 1] : d.n === 5 ? [220, 450, 1] : d.n === 4 ? [110, 240, 2] : [45, 110, 2]; return passQ(d, "rpass", r, d.n <= 3 ? 3 : 4, false, "Đọc đoạn văn, rồi chọn nội dung đúng với đoạn văn"); },
    rcons(d) { return passQ(d, "rcons", [100, 240, 1], 4, false, "Đọc đoạn văn, rồi chọn nội dung phù hợp với đoạn văn"); },
    fillp(d) {
      const p = passage(d, d.n >= 5 ? 60 : 30, d.n >= 5 ? 220 : 120, 1);
      if (!p) return G.fill(d);
      const text = p.zh.join(""), cand = d.words.filter((w) => w.z.length >= 2 && w.z.length <= 4 && w.sv && text.includes(w.z));
      if (!cand.length) return G.fill(d);
      const hi = cand.filter((w) => w.lvl >= d.n - 1), w = pick(hi.length ? hi : cand);
      const same = d.words.filter((x) => x.t && x.t === w.t && x.z !== w.z && x.z.length >= 2 && !text.includes(x.z));
      const wrong = shuffle(uniq((same.length >= 3 ? same : d.words.filter((x) => x.z.length >= 2 && !text.includes(x.z))), (x) => x.z)).slice(0, 3);
      return mc("fillp", { prompt: "Chọn từ điền vào chỗ trống trong đoạn văn", show: p.zh.join("\n").replace(w.z, "＿＿＿＿"), zhShow: true, passage: true, why: `${text} (${w.z}: ${w.sv})` }, w, wrong, (o) => o.z);
    },
    gapsent(d) {
      const lines = []; d.texts.forEach((t) => t.ls.forEach((l) => { if (zhSents(l.zh).length >= 3) lines.push(l); }));
      if (lines.length < 5) return G.fill(d);
      const l = pick(lines), ss = zhSents(l.zh), k = 1 + Math.floor(R() * (ss.length - 1)), right = ss[k];
      const wrong = shuffle(uniq(lines.filter((x) => x !== l).flatMap((x) => zhSents(x.zh)).filter((s) => s.length >= 6 && s !== right))).slice(0, 3);
      if (wrong.length < 3) return G.fill(d);
      return mc("gapsent", { prompt: "Chọn câu điền vào chỗ trống để đoạn văn mạch lạc", show: ss.map((s, i) => (i === k ? "＿＿＿＿＿＿" : s)).join(""), zhShow: true, passage: true, zh: true, why: right }, right, wrong, (o) => o);
    },
    errs(d) {
      const src = uniq([...d.sents.map((s) => s.zh), ...d.texts.flatMap((t) => t.ls.flatMap((l) => zhSents(l.zh)))].filter((s) => s.length >= 10 && s.length <= 70), (x) => x);
      for (let t = 0; t < 40 && src.length >= 4; t++) {
        const four = shuffle(src).slice(0, 4), tgt = four[0], toks = Core.segment(tgt);
        if (toks.length < 5) continue;
        const a = toks.slice(), i = Math.floor(R() * (toks.length - 2)), j = i + 2 + Math.floor(R() * (toks.length - i - 2));
        if (/^[，。！？、；：“”]+$/.test(a[i]) || /^[，。！？、；：“”]+$/.test(a[j])) continue;
        [a[i], a[j]] = [a[j], a[i]];
        const bad = a.join(""); if (bad === tgt) continue;
        return { type: "errs", prompt: "Chọn câu có lỗi sai (sai trật tự từ, sai ngữ pháp)", zh: true, opts: shuffle([bad, ...four.slice(1)]).map((o) => ({ label: o, ok: o === bad })), why: `Câu đúng phải là: ${tgt}` };
      }
      return G.err(d);
    },
    sort3(d) {
      const cand = [];
      d.texts.forEach((t) => { const ss = t.ls.flatMap((l) => zhSents(l.zh)); for (let i = 0; i + 2 < ss.length; i += 2) if ([ss[i], ss[i + 1], ss[i + 2]].every((s) => s.length >= 5 && s.length <= 60)) cand.push([ss[i], ss[i + 1], ss[i + 2]]); });
      if (!cand.length) return G.order(d);
      const tri = pick(cand);
      let perm; do { perm = shuffle([0, 1, 2]); } while (perm.join("") === "012");
      const right = [0, 1, 2].map((o) => "ABC"[perm.indexOf(o)]).join("");
      const all = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((p) => p.map((x) => "ABC"[x]).join("")).filter((x) => x !== right);
      return mc("sort3", { prompt: "Sắp xếp ba câu A, B, C thành một đoạn văn hợp lý", show: perm.map((o, k) => `${"ABC"[k]}. ${tri[o]}`).join("\n"), zhShow: true, passage: true, why: tri.join("") }, right, shuffle(all).slice(0, 3), (o) => o.split("").join(" → "));
    },
    wfill(d) {
      const pool = d.sents.filter((s) => s.w && s.w.p && s.w.z.length <= 2 && s.zh.includes(s.w.z) && s.zh.length <= 24);
      if (!pool.length) return G.wtype(d);
      const s = pick(pool), w = s.w;
      return { type: "type", prompt: "Gõ chữ Hán còn thiếu vào chỗ trống (theo pinyin gợi ý)", show: s.zh.replace(w.z, "＿＿"), zhShow: true, hint: w.p, ans: w.z, why: `${s.zh}: ${s.vi}` };
    },
    compose1(d) {
      const ws = d.cur.filter((x) => x.z.length >= 2 && x.z.length <= 4 && x.sv); if (!ws.length) return G.dict(d);
      const w = pick(ws), ex = d.sents.find((s) => s.zh.includes(w.z));
      return { type: "type", multi: false, prompt: "Dùng từ này viết một câu tiếng Trung hoàn chỉnh (ít nhất 6 chữ Hán)", show: w.z, zhShow: true, hint: Core.noPy(d.cur) ? w.sv : `${w.p} · ${w.sv}`, compose: { words: [w.z], min: 6 }, ans: ex ? ex.zh : (w.e || ""), why: ex ? `Ví dụ: ${ex.zh}: ${ex.vi}` : `${w.z} (${w.p}): ${w.sv}` };
    },
    compose80(d) {
      const ws = shuffle(d.cur.filter((x) => x.z.length >= 2 && x.z.length <= 4 && x.sv)).slice(0, 5); if (ws.length < 5) return G.compose1(d);
      return { type: "type", multi: true, prompt: "Dùng tất cả 5 từ dưới đây viết một đoạn văn khoảng 80 chữ Hán (đề thật: yêu cầu dùng hết các từ)", show: ws.map((w) => w.z).join("  "), zhShow: true, hint: ws.map((w) => w.sv).join(" · "), compose: { words: ws.map((w) => w.z), need: 5, min: 60, target: 80, band: true }, ans: "(bài viết tự do, không có đáp án duy nhất)", why: "Đoạn văn tự do: kiểm tra độ dài và việc dùng đủ các từ cho sẵn." };
    },
    compose80b(d) {
      const ts = d.texts.filter((t) => t.title); if (!ts.length) return G.compose80(d);
      const t = pick(ts);
      return { type: "type", multi: true, prompt: "Viết một đoạn văn khoảng 80 chữ Hán về chủ đề này (đề thật: nhìn tranh viết đoạn)", show: t.title, zhShow: true, hint: t.tv, compose: { words: [], min: 60, target: 80, band: true }, ans: "(bài viết tự do, không có đáp án duy nhất)", why: "Đoạn văn tự do: kiểm tra độ dài." };
    },
    shrink(d) {
      const ts = d.texts.map((t) => ({ t, c: t.ls.map((l) => l.zh).join("").length })).filter((x) => x.c >= 650 && x.c <= 1400);
      const t = (ts.length ? pick(ts) : d.texts.map((t) => ({ t, c: t.ls.map((l) => l.zh).join("").length })).sort((a, b) => b.c - a.c)[0]).t;
      const zh = t.ls.map((l) => l.zh).join("\n"), keys = uniq(Core.segment(zh.replace(/\s/g, "")).filter((x) => x.length >= 2 && /[㐀-鿿]/.test(x)));
      return { type: "type", multi: true, prompt: "Đọc đoạn văn (đề thật: 10 phút), rồi viết lại thành bài tóm tắt khoảng 400 chữ Hán (35 phút). Không chép nguyên câu, chỉ giữ ý chính, và không ghi ý kiến riêng.", show: zh, zhShow: true, passage: true, compose: { words: [], keys, src: norm(zh), min: 300, target: 400, readSec: 600, band: true }, ans: `${t.title || ""} (viết lại tự do)`, why: `Bài gốc: ${cut(t.ls.map((l) => l.vi).join(" "), 600)}` };
    },
    // Từ vựng
    vmean(d) { const ws = d.cur.filter((x) => x.sv), w = pick(ws); return mc("vmean", { prompt: "Chọn từ tiếng Trung có nghĩa này", show: w.sv, zh: true, why: `${w.sv}: ${w.z} (${w.p})` }, w, others(ws, w, (x) => x.z, 3), (o) => o.z); },
    wpy(d) { const ws = d.cur.filter((x) => x.p), w = pick(ws); return mc("wpy", { prompt: "Chọn pinyin đúng của từ", show: w.z, zhShow: true, why: `${w.z} (${w.p}): ${w.sv}` }, w, others(ws, w, (x) => x.p, 3), (o) => o.p); },
    hear(d) { const ws = d.cur.filter((x) => x.sv), w = pick(ws); return mc("hear", { say: w.z, prompt: "Nghe từ và chọn nghĩa đúng", why: `${w.z} (${w.p}): ${w.sv}` }, w, others(ws, w, (x) => x.sv, 3), (o) => o.sv); },
  };

  // ---- Danh mục dạng bài theo kỹ năng ----
  // min/max: chỉ hiện ở các cấp trong khoảng này
  const TYPES = {
    word:   { sec: "listen", name: "Nghe từ, chọn pinyin", how: "Nghe một từ rồi chọn pinyin đúng. Luyện tai nghe thanh điệu và vần." },
    sent:   { sec: "listen", name: "Nghe câu, chọn câu đúng", how: "Nghe một câu rồi chọn đúng câu viết ra." },
    tf:     { sec: "listen", name: "Nghe và so với câu viết", how: "Nghe rồi cho biết câu viết có giống câu nghe không.", max: 3 },
    mean:   { sec: "listen", name: "Nghe câu, chọn nghĩa", how: "Nghe một câu và chọn nghĩa tiếng Việt." },
    reply:  { sec: "listen", name: "Nghe hỏi, chọn câu đáp", how: "Nghe một câu hỏi và chọn câu trả lời hợp lý." },
    dlg:    { sec: "listen", name: "Nghe hội thoại, chọn nội dung", how: "Nghe hai câu đối thoại và chọn nội dung đúng.", min: 2 },
    glisten:{ sec: "listen", name: "Nghe câu có ngữ pháp, chọn nghĩa", how: "Nghe các câu ví dụ của điểm ngữ pháp rồi chọn nghĩa đúng.", gram: 1 },
    gheard: { sec: "listen", name: "Nghe và nhận ra cấu trúc", how: "Nghe câu và chọn điểm ngữ pháp được dùng trong câu.", gram: 1 },
    fill:   { sec: "read", name: "Điền từ vào chỗ trống", how: "Chọn từ phù hợp để hoàn thành câu." },
    rmean:  { sec: "read", name: "Đọc câu, chọn nghĩa", how: "Đọc một câu và chọn nghĩa tiếng Việt." },
    rreply: { sec: "read", name: "Đọc hỏi, chọn câu đáp", how: "Đọc một câu hỏi và chọn câu trả lời hợp lý." },
    wmean:  { sec: "read", name: "Đọc từ, chọn nghĩa", how: "Chọn nghĩa đúng của từ.", max: 3 },
    gfill:  { sec: "read", name: "Điền cấu trúc ngữ pháp", how: "Chọn từ hoặc cấu trúc đúng để hoàn thành câu.", gram: 1 },
    gpt:    { sec: "read", name: "Nhận biết điểm ngữ pháp", how: "Đọc câu và chọn tên điểm ngữ pháp mà câu đang dùng.", gram: 1 },
    gmean:  { sec: "read", name: "Hiểu câu có ngữ pháp", how: "Đọc câu có cấu trúc ngữ pháp và chọn nghĩa đúng.", gram: 1 },
    order:  { sec: "write", name: "Sắp xếp từ thành câu", how: "Chạm các từ theo đúng trật tự để thành câu." },
    err:    { sec: "write", name: "Chọn câu đúng trật tự", how: "Trong các câu, chọn câu có trật tự từ đúng.", min: 2 },
    trans:  { sec: "write", name: "Từ nghĩa chọn câu Trung", how: "Đọc nghĩa tiếng Việt và chọn câu tiếng Trung tương ứng." },
    dict:   { sec: "write", name: "Nghe chép chính tả", how: "Nghe và gõ lại câu bằng chữ Hán. Cần bàn phím pinyin." },
    wtype:  { sec: "write", name: "Gõ chữ Hán từ nghĩa", how: "Đọc nghĩa và pinyin, gõ lại chữ Hán. Cần bàn phím pinyin." },
    gorder: { sec: "write", name: "Xếp câu theo cấu trúc", how: "Xếp từ thành câu theo đúng điểm ngữ pháp.", gram: 1 },
    gerr:   { sec: "write", name: "Chọn câu đúng ngữ pháp", how: "Chọn câu có trật tự đúng theo cấu trúc.", gram: 1, min: 2 },
    vmean:  { sec: "read", name: "Từ nghĩa chọn chữ Hán", how: "Đọc nghĩa tiếng Việt và chọn từ tiếng Trung." },
    wpy:    { sec: "read", name: "Từ chọn pinyin", how: "Nhìn chữ Hán và chọn pinyin đúng." },
    hear:   { sec: "listen", name: "Nghe từ, chọn nghĩa", how: "Nghe một từ và chọn nghĩa." },
    // Các dạng theo cấu trúc đề thật (HSK 3-6)
    judge:  { sec: "listen", name: "Nghe và phán đoán đúng sai", how: "Nghe đoạn ngắn rồi cho biết câu có dấu ★ đúng hay sai.", min: 3 },
    dlgL:   { sec: "listen", name: "Nghe hội thoại/đoạn dài", how: "Nghe hội thoại hoặc đoạn văn dài rồi chọn nội dung đúng.", min: 3 },
    lpass:  { sec: "listen", name: "Nghe đoạn văn, chọn nội dung", how: "Nghe một đoạn văn và chọn câu đúng với nội dung đã nghe.", min: 5 },
    rpass:  { sec: "read", name: "Đọc đoạn văn, chọn đáp án", how: "Đọc đoạn văn rồi chọn nội dung đúng.", min: 3 },
    fillp:  { sec: "read", name: "Điền từ vào đoạn văn", how: "Chọn từ thích hợp điền vào chỗ trống trong đoạn văn.", min: 4 },
    sort3:  { sec: "read", name: "Sắp xếp ba câu thành đoạn", how: "Sắp xếp ba câu A, B, C thành một đoạn văn hợp lý.", min: 4 },
    gapsent:{ sec: "read", name: "Điền câu vào đoạn văn", how: "Chọn câu thích hợp điền vào chỗ trống của đoạn văn.", min: 6 },
    errs:   { sec: "read", name: "Chọn câu có lỗi sai", how: "Trong bốn câu, chọn câu có lỗi sai về trật tự từ hoặc ngữ pháp.", min: 5 },
    wfill:  { sec: "write", name: "Gõ chữ Hán còn thiếu", how: "Gõ chữ Hán đúng vào chỗ trống theo pinyin gợi ý. Cần bàn phím pinyin.", min: 3, max: 4 },
    compose1:{ sec: "write", name: "Dùng từ viết câu", how: "Dùng từ cho sẵn viết một câu hoàn chỉnh. Cần bàn phím pinyin.", min: 4 },
    compose80:{ sec: "write", name: "Viết đoạn khoảng 80 chữ", how: "Dùng các từ cho sẵn viết một đoạn văn khoảng 80 chữ.", min: 5, max: 5 },
    shrink: { sec: "write", name: "Viết tóm tắt bài đọc", how: "Đọc đoạn văn dài rồi viết lại bản tóm tắt khoảng 400 chữ.", min: 6 },
    // Nói (dùng khung chấm giọng)
    srepeat:{ sec: "speak", name: "Nghe và nhắc lại", how: "Nghe câu mẫu rồi nói lại thật giống. Hệ thống chấm phát âm.", n: 8 },
    sread:  { sec: "speak", name: "Đọc to câu", how: "Đọc to câu hiển thị. Hệ thống chấm phát âm.", n: 6 },
    sans:   { sec: "speak", name: "Nghe và trả lời", how: "Nghe câu hỏi và trả lời bằng một câu đầy đủ, rồi so với câu mẫu.", n: 6 },
    stalk:  { sec: "speak", name: "Nói theo chủ đề", how: "Dựa vào gợi ý, nói vài câu về chủ đề. Tự đánh giá.", n: 3 },
    gsay:   { sec: "speak", name: "Nhắc lại câu có ngữ pháp", how: "Nghe câu mẫu của điểm ngữ pháp rồi nói lại.", gram: 1, n: 6 },
    gmake:  { sec: "speak", name: "Đặt câu với cấu trúc", how: "Dùng cấu trúc được cho để nói một câu của riêng bạn, rồi xem câu mẫu.", gram: 1, n: 5 },
  };
  const SKILLS = {
    listen: { name: "Nghe", ic: "headphones", sub: "Nghe từ, câu, hội thoại, đoạn văn", types: ["word", "sent", "tf", "mean", "reply", "dlg", "judge", "dlgL", "lpass"], gram: ["glisten", "gheard"] },
    read: { name: "Đọc", ic: "book-open", sub: "Điền từ, đoạn văn, câu sai, chọn câu đáp", types: ["fill", "rmean", "rreply", "wmean", "fillp", "sort3", "errs", "rpass", "gapsent"], gram: ["gfill", "gpt", "gmean"] },
    write: { name: "Viết", ic: "pen-line", sub: "Sắp xếp câu, viết câu, viết đoạn, tóm tắt", types: ["order", "err", "trans", "dict", "wtype", "wfill", "compose1", "compose80", "shrink"], gram: ["gorder", "gerr"] },
    speak: { name: "Nói", ic: "mic", sub: "Nhắc lại, đọc to, trả lời", types: ["srepeat", "sread", "sans", "stalk"], gram: ["gsay", "gmake"] },
    vocab: { name: "Từ vựng", ic: "languages", sub: "Nghĩa, pinyin, chữ Hán, nghe từ", types: ["wmean", "vmean", "wpy", "hear", "word"], gram: [] },
  };
  const typesFor = (level, skill) => {
    const ok = (id) => { const t = TYPES[id]; return t && (!t.min || level >= t.min) && (!t.max || level <= t.max); };
    const s = SKILLS[skill];
    return { types: s.types.filter(ok), gram: s.gram.filter(ok) };
  };
  // Từ vựng luôn cho phép wmean ở mọi cấp (khác với đề thi thật ở HSK 1-3)
  TYPES.wmean.max = 6;

  function makeQ(type, d, seen) {
    let q = null;
    for (let t = 0; t < 14; t++) { q = G[type](d); const key = (q.say || "") + "|" + (q.show || "") + "|" + (q.toks ? q.toks.join("") : "") + "|" + (q.ans || ""); if (!seen.has(key)) { seen.add(key); break; } }
    q.type0 = type; q.plays = 0;
    return q;
  }
  // Bộ luyện tập: 10 câu, cố định theo (cấp, dạng, số bộ)
  function practice(level, type, set) {
    return seeded(`p${level}-${type}-${set}`, () => {
      const d = gather(level), seen = new Set(), qs = [];
      for (let i = 0; i < SETN; i++) { const q = makeQ(type, d, seen); q.sec = TYPES[type].sec; q.id = i; qs.push(q); }
      return qs;
    });
  }
  // Đề thi thử trọn bộ
  function build(level, no) {
    return seeded(`m${level}-${no}`, () => {
      DIFF = tierOf(no, MOCKS);
      const cfg = HSK[level], d = view(gather(level), DIFF), qs = [], seen = new Set();
      for (const sec of Object.keys(cfg.sec)) partsOf(cfg, sec).forEach((pt, pi) => {
        const from = qs.length + 1, to = from + pt.n - 1;
        pt.mix.forEach(([type, n]) => {
          for (let i = 0; i < n; i++) { const q = makeQ(type, d, seen); q.sec = sec; q.id = qs.length; q.part = { no: pi + 1, name: pt.name, from, to }; qs.push(q); }
        });
      });
      DIFF = 1;
      return qs;
    });
  }
  // Các phần của một kỹ năng trong đề: [{ mix: [[dạng, số câu]...], name, n }]
  function partsOf(cfg, sec) {
    return cfg.sec[sec].map((p) => {
      if (Array.isArray(p)) return { mix: [[p[0], p[1]]], name: TYPES[p[0]].name, n: p[1] };
      const mix = p.mix || [[p.type, p.n]];
      return { mix, name: p.name || TYPES[mix[0][0]].name, n: mix.reduce((a, m) => a + m[1], 0) };
    });
  }
  // ---- Chấm bài viết tự do ----
  // Thang chấm theo tài liệu chính thống của Hán Ban (in trong sách "新HSK六级全真模拟测试题集", phần 新HSK六级评分标准):
  //   0 điểm: để trống.
  //   Mức thấp: nội dung ít liên quan đến bài gốc; không mạch lạc, có lỗi ngữ pháp; nhiều chữ sai.
  //   Mức trung: nội dung cơ bản khớp bài gốc nhưng có lỗi ngữ pháp, hoặc có ít chữ sai; bài viết chưa đủ độ dài (篇幅不够).
  //   Mức cao: nội dung khớp bài gốc, bố cục hợp lý, diễn đạt mạch lạc, không có lỗi ngữ pháp và chữ sai.
  // Web chỉ đo được độ dài, độ khớp với bài gốc, việc dùng đủ từ cho sẵn và việc chép nguyên văn. Lỗi ngữ pháp, chữ sai cần người chấm,
  // nên bài tự do tối đa chỉ được 90% (mức cao) và điểm hiện ra là ước lượng.
  const BAND = [{ f: 0, t: "Để trống" }, { f: 0.3, t: "Mức thấp" }, { f: 0.6, t: "Mức trung" }, { f: 0.9, t: "Mức cao" }];
  const RUBRIC = [
    "0 điểm: để trống.",
    "Mức thấp: nội dung ít liên quan đến bài gốc, không mạch lạc, có lỗi ngữ pháp, nhiều chữ sai.",
    "Mức trung: nội dung cơ bản khớp bài gốc nhưng có lỗi ngữ pháp, hoặc có ít chữ sai, hoặc bài chưa đủ độ dài.",
    "Mức cao: nội dung khớp bài gốc, bố cục hợp lý, diễn đạt mạch lạc, không có lỗi ngữ pháp và chữ sai.",
  ];
  const hanLen = (t) => [...String(t || "")].filter((ch) => /[\u3400-\u9fff]/.test(ch)).length;
  // Trả về { b: 0..3, why: [...] } cho các bài có thang mức (compose.band); bài khác trả null
  function bandOf(q, a) {
    const c = q.compose; if (!c || !c.band) return null;
    const t = norm(a), L = hanLen(t), why = [];
    if (!L) return { b: 0, L, why: ["Bài để trống."] };
    let b = 3;
    if (c.keys && c.keys.length) {   // bài tóm tắt: độ khớp với bài gốc, chép nguyên văn, độ dài
      const rel = c.keys.filter((w) => t.includes(w)).length / c.keys.length;
      let copy = 0; if (c.src) { const g = []; for (let i = 0; i + 8 <= t.length; i += 4) g.push(t.slice(i, i + 8)); copy = g.length ? g.filter((x) => c.src.includes(x)).length / g.length : 0; }
      if (rel < 0.15) { b = 1; why.push("Nội dung ít khớp với bài gốc (thiếu các từ khóa quan trọng)."); }
      if (copy > 0.5) { b = 1; why.push("Chép nguyên văn quá nhiều: đề yêu cầu viết lại bằng lời của mình."); }
      if (L < 100) { b = 1; why.push(`Bài quá ngắn (${L} chữ, đề yêu cầu khoảng ${c.target || 400} chữ).`); }
      else if (b > 2 && L < c.min) { b = 2; why.push(`Bài chưa đủ độ dài (${L} chữ, nên đạt khoảng ${c.target || 400} chữ).`); }
      if (b === 3) why.push(`Độ dài ${L} chữ, khớp bài gốc ${Math.round(rel * 100)}% từ khóa.`);
    } else {
      const hit = (c.words || []).filter((w) => t.includes(w)).length, need = c.need || (c.words || []).length;
      if (need && hit < need) { b = 1; why.push(`Chỉ dùng ${hit}/${need} từ cho sẵn (đề thật yêu cầu dùng hết các từ).`); }
      if (L < 30) { b = 1; why.push(`Bài quá ngắn (${L} chữ, đề yêu cầu khoảng ${c.target || 80} chữ).`); }
      else if (b > 2 && L < c.min) { b = 2; why.push(`Bài chưa đủ độ dài (${L} chữ, nên đạt khoảng ${c.target || 80} chữ).`); }
      if (b === 3) why.push(`Dùng đủ các từ cho sẵn, độ dài ${L} chữ.`);
    }
    return { b, L, why };
  }
  // Giải thích mức chấm để hiện ở phần xem lại bài
  function bandInfo(q, a) {
    const r = bandOf(q, a); if (!r) return null;
    return { label: BAND[r.b].t, why: r.why, rubric: RUBRIC, caution: "Web chỉ đo được độ dài, độ khớp với bài gốc, việc dùng đủ từ và việc chép nguyên văn. Lỗi ngữ pháp, chữ sai và bố cục cần thầy cô chấm: nếu bài còn lỗi thì mức thật sẽ thấp hơn mức ước lượng này.", b: r.b };
  }
  // Điểm từng câu (0 đến 1). Bài viết tự do chấm theo thang mức ở trên; câu viết ngắn thì đạt hoặc chưa đạt.
  const fracOf = (q, a) => {
    if (!q.compose) return isOk(q, a) ? 1 : 0;
    const bd = bandOf(q, a); if (bd) return BAND[bd.b].f;
    const t = norm(a), c = q.compose;
    if (!t) return 0;
    const wordS = c.words && c.words.length ? c.words.filter((w) => t.includes(w)).length / (c.need || c.words.length) : 1;
    return wordS >= 1 && hanLen(t) >= c.min ? 1 : 0.3 * wordS;
  };  // Mỗi kỹ năng 100 điểm, như đề thật. Tổng 200 (HSK 1-2) hoặc 300 (HSK 3-6).
  function scoreOf(cfg, res) {
    const bySec = {};
    res.forEach((r) => { const s = (bySec[r.q.sec] = bySec[r.q.sec] || { c: 0, n: 0, f: 0 }); s.n++; if (r.ok) s.c++; s.f += fracOf(r.q, r.a); });
    let score = 0; Object.values(bySec).forEach((s) => { s.pts = Math.round((s.f / s.n) * 100); score += s.pts; });
    return { score, bySec };
  }
  const gradeScore = (cfg, score) => { const r = score / cfg.total; return { score, pass: score >= cfg.pass, ratio: r, stars: r >= 0.9 ? 3 : r >= 0.75 ? 2 : r >= 0.6 ? 1 : 0, label: r >= 0.9 ? "Xuất sắc" : r >= 0.8 ? "Giỏi" : r >= 0.7 ? "Khá" : r >= 0.6 ? "Đạt" : "Chưa đạt" }; };
  const isOk = (q, a) => {
    if (q.compose) return fracOf(q, a) >= 0.6;
    if (q.type === "order") return (a || []).map((ti) => q.toks[ti]).join("") === q.ans;
    if (q.type === "type") return norm(a) === norm(q.ans);
    return a != null && q.opts[a] && q.opts[a].ok;
  };
  const grade = (cfg, correct, total) => {
    const r = correct / total, score = Math.round(r * cfg.total);
    return { score, pass: score >= cfg.pass, ratio: r, stars: r >= 0.9 ? 3 : r >= 0.75 ? 2 : r >= 0.6 ? 1 : 0, label: r >= 0.9 ? "Xuất sắc" : r >= 0.8 ? "Giỏi" : r >= 0.7 ? "Khá" : r >= 0.6 ? "Đạt" : "Chưa đạt" };
  };

  // ---- HSKK ----
  const HSKK = {
    so: {
      // Cấu trúc theo đề thật HSKK (đối chiếu với sách HSKK trung cấp, cao cấp của bạn): số câu và thứ tự từng phần
      name: "Sơ cấp", sub: "Tương đương HSK 1–2", levels: [1, 2], min: 17,
      parts: [
        { id: "repeat", name: "Phần 1. Nghe và lặp lại", n: 15, how: "Nghe câu rồi đọc lại thật giống." },
        { id: "answer", name: "Phần 2. Nghe và trả lời", n: 10, how: "Nghe câu hỏi và trả lời ngắn gọn bằng một câu đầy đủ." },
        { id: "talk", name: "Phần 3. Trả lời câu hỏi", n: 2, how: "Nói 2 đến 4 câu về chủ đề cho sẵn." },
      ],
    },
    trung: {
      name: "Trung cấp", sub: "Tương đương HSK 3–4", levels: [3, 4], min: 23,
      parts: [
        { id: "repeat", name: "Phần 1. Nghe và lặp lại", n: 10, how: "Nghe câu rồi đọc lại thật giống." },
        { id: "topic", name: "Phần 2. Nhìn hình nói chuyện", n: 2, how: "Đề thật cho một bức tranh và nói 4 đến 6 câu. Web dùng từ gợi ý thay cho tranh." },
        { id: "talk", name: "Phần 3. Trả lời câu hỏi", n: 2, how: "Trả lời đầy đủ lý do và ví dụ." },
      ],
    },
    cao: {
      name: "Cao cấp", sub: "Tương đương HSK 5–6", levels: [5, 6], min: 24,
      parts: [
        { id: "retell", name: "Phần 1. Nghe và kể lại", n: 3, how: "Nghe một đoạn rồi kể lại bằng lời của bạn." },
        { id: "read", name: "Phần 2. Đọc to", n: 1, how: "Đọc to, rõ và tự nhiên đoạn văn." },
        { id: "talk", name: "Phần 3. Trả lời câu hỏi", n: 2, how: "Nêu quan điểm, có lý do và ví dụ." },
      ],
    },
  };
  // Phần luyện riêng cho từng kỹ năng của HSKK
  const HSKK_PRACTICE = {
    so: ["repeat", "answer", "talk", "gsay", "gmake"],
    trung: ["repeat", "topic", "talk", "gsay", "gmake"],
    cao: ["read", "retell", "talk", "gsay", "gmake"],
  };
  const HSKK_PART = {
    repeat: { name: "Nghe và lặp lại", how: "Nghe câu mẫu rồi nói lại thật giống. Hệ thống chấm phát âm.", n: 8 },
    read: { name: "Đọc to đoạn văn", how: "Đọc to, rõ và tự nhiên. Hệ thống chấm phát âm.", n: 3 },
    answer: { name: "Nghe và trả lời", how: "Nghe câu hỏi, trả lời đầy đủ một câu rồi so với câu mẫu.", n: 6 },
    topic: { name: "Nói theo chủ đề", how: "Dựa vào từ gợi ý nói 4–6 câu.", n: 3 },
    retell: { name: "Nghe và kể lại", how: "Nghe một đoạn rồi kể lại bằng lời của bạn.", n: 3 },
    talk: { name: "Trả lời câu hỏi", how: "Trả lời có lý do và ví dụ.", n: 3 },
    gsay: { name: "Ngữ pháp: nhắc lại", how: "Nghe câu mẫu của điểm ngữ pháp rồi nói lại.", n: 6 },
    gmake: { name: "Ngữ pháp: đặt câu", how: "Dùng cấu trúc cho sẵn để nói một câu của riêng bạn.", n: 5 },
  };

  function sentsFor(levels, minLen, maxLen) {
    const out = [];
    levels.forEach((l) => out.push(...gather(l).sents.filter((s) => s.lvl >= Math.max(1, l - 1))));
    return uniq(out, (s) => s.zh).filter((s) => s.zh.length >= minLen && s.zh.length <= maxLen);
  }
  function readPool() {
    const out = HskkBank.cao.retell.map((x) => ({ zh: x.zh, vi: x.vi }));
    [5, 6].forEach((l) => Core.units("std", l).forEach((u) => ((u.reading && u.reading.texts) || []).forEach((t) => {
      const lines = (t.lines || []).map((x) => x.zh).filter((z) => z && z.length >= 8);
      for (let i = 0; i + 1 < lines.length; i += 2) out.push({ zh: lines[i] + lines[i + 1], vi: "" });
    })));
    return uniq(out.filter((x) => x.zh.length >= 20 && x.zh.length <= 90), (x) => x.zh);
  }
  // Tạo danh sách mục nói. part: mã phần (repeat, answer...) ; n: số mục
  function speakItems(kind, part, n, levelOverride) {
    const h = HSKK[kind], B = HskkBank[kind], nm = (HSKK_PART[part] || {}).name || part, how = (HSKK_PART[part] || {}).how || "";
    const lv = levelOverride ? [levelOverride] : h ? h.levels : [3];
    const mk = (o) => Object.assign({ part, name: nm, how }, o);
    const dG = gather(lv[lv.length - 1]);
    if (part === "repeat") return shuffle(split(sentsFor(lv, kind === "so" || lv[0] <= 2 ? 4 : 8, kind === "so" || lv[0] <= 2 ? 14 : 28), (s) => s.zh.length, DIFF, 20)).slice(0, n).map((s) => mk({ zh: s.zh, vi: s.vi }));
    if (part === "read") return shuffle(split(levelOverride && levelOverride < 5 ? sentsFor(lv, 14, 40).map((s) => ({ zh: s.zh, vi: s.vi })) : readPool(), (s) => s.zh.length, DIFF, 6)).slice(0, n).map((s) => mk({ zh: s.zh, vi: s.vi }));
    if (part === "answer") return shuffle(split(B && B.answer ? B.answer : HskkBank.so.answer, (x) => x[1].length, DIFF, 10)).slice(0, n).map(([q, a, vi]) => mk({ zh: q, sample: a, vi }));
    if (part === "topic") return shuffle(split(B.topic, (x) => x.a.length, DIFF, 6)).slice(0, n).map((t) => mk({ zh: t.q, hint: t.k, sample: t.a, vi: t.v }));
    if (part === "retell") return shuffle(split(B.retell, (x) => x.zh.length, DIFF, 4)).slice(0, n).map((t) => mk({ zh: t.zh, vi: t.vi }));
    if (part === "talk") return shuffle(split(B.talk, (x) => x.a.length, DIFF, 6)).slice(0, n).map((t) => mk({ zh: t.q, hint: t.k, sample: t.a, vi: t.v }));
    if (part === "gsay") return shuffle(dG.gex).slice(0, n).map((e) => mk({ part: "repeat", zh: e.zh, vi: e.vi, hint: e.g.pt }));
    if (part === "gmake") return shuffle(uniq(dG.gex, (e) => e.g.pt)).slice(0, n).map((e) => mk({ part: "talk", zh: e.g.pt, hint: cut(e.g.r, 80), sample: e.zh, vi: e.vi, how: `Dùng cấu trúc này để nói một câu (xem mẫu sau khi nói): ${e.g.ptvi || ""}` }));
    return [];
  }
  // Bộ luyện nói của một cấp HSK (kỹ năng Nói)
  function hskSpeak(level, type, set) {
    return seeded(`s${level}-${type}-${set}`, () => {
      const n = TYPES[type].n;
      if (type === "srepeat") return speakItems("so", "repeat", n, level).map((x) => ({ ...x, name: TYPES[type].name }));
      if (type === "sread") return speakItems("so", "read", n, level).map((x) => ({ ...x, name: TYPES[type].name, how: TYPES[type].how }));
      if (type === "sans") return shuffle(gather(level).pairs).slice(0, n).map((p) => ({ part: "answer", name: TYPES[type].name, how: TYPES[type].how, zh: p.q, sample: p.a, vi: p.qvi }));
      if (type === "stalk") {
        const kind = level <= 2 ? "so" : level <= 4 ? "trung" : "cao", B = HskkBank[kind];
        return shuffle(B.talk).slice(0, n).map((t) => ({ part: "talk", name: TYPES[type].name, how: TYPES[type].how, zh: t.q, hint: t.k, sample: t.a, vi: t.v }));
      }
      return speakItems("so", type, n, level).map((x) => ({ ...x, name: TYPES[type].name }));
    });
  }
  // Bộ luyện một phần của HSKK
  function hskkPractice(kind, part, set) {
    return seeded(`k${kind}-${part}-${set}`, () => {
      const lv = HSKK[kind].levels[1];
      return speakItems(kind, part, HSKK_PART[part].n, lv).map((x) => ({ ...x, name: HSKK_PART[part].name }));
    });
  }
  // Đề thi thử HSKK trọn bộ
  function hskkMock(kind, no) {
    return seeded(`km${kind}-${no}`, () => {
      const h = HSKK[kind], items = [];
      DIFF = tierOf(no, HKMOCKS);
      h.parts.forEach((p) => items.push(...speakItems(kind, p.id, p.n)));
      DIFF = 1;
      return items;
    });
  }

  return { HSK, SEC_NAME, SKILLS, TYPES, MOCKS, HKMOCKS, TIERS, tierOf, SETS, SETN, typesFor, practice, build, isOk, grade, gradeScore, scoreOf, partsOf, bandInfo, norm, HSKK, HSKK_PRACTICE, HSKK_PART, hskkPractice, hskkMock, hskSpeak, gather, shuffle };
})();
