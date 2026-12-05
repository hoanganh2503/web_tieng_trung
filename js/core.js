// Lõi dùng chung: lưu tiến độ, XP, streak, sổ sai, từ vựng, âm thanh, giao diện sáng/tối.
window.Games = {};

const Core = (() => {
  const KEY = "tdgame.v1";
  const S = { xp: 0, streak: 0, last: "", freezes: 0, days: {}, stars: {}, mem: {}, daily: { day: "", correct: 0, games: 0 }, wk: { w: "", xp: 0 }, ui: { theme: "light" } };
  try { const j = JSON.parse(localStorage.getItem(KEY)); if (j) Object.assign(S, j); } catch (e) {}
  S.ui = S.ui || {};
  S.days = S.days || {};
  const listeners = [];
  const onSave = (fn) => listeners.push(fn);
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    listeners.forEach((f) => { try { f(); } catch (e) {} });
  };

  const dayStr = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  // Chọn n phần tử KHÔNG HOÀN LẠI (bỏ phần tử trùng nội dung), ưu tiên phần tử chưa gặp gần đây.
  // S.ui.rc: danh sách băm các câu/từ vừa dùng (mới nhất ở cuối, tối đa 400), chỉ lưu trên máy này.
  const hash = (s) => { let h = 5381; s = String(s); for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  function fresh(list, n, key) {
    const kf = key || ((x) => x.zh), rc = S.ui.rc || (S.ui.rc = []), at = new Map(rc.map((h, i) => [h, i])), seen = new Set(), u = [];
    for (const x of list) { const h = hash(String(kf(x)).replace(/[\s，。！？、；：,.!?“”"'…（）()]/g, "")); if (!seen.has(h)) { seen.add(h); u.push({ x, h }); } }
    const out = shuffle(u).sort((a, b) => (at.has(a.h) ? at.get(a.h) : -1) - (at.has(b.h) ? at.get(b.h) : -1)).slice(0, n);
    out.forEach((o) => { const i = rc.indexOf(o.h); if (i >= 0) rc.splice(i, 1); rc.push(o.h); });
    if (rc.length > 400) rc.splice(0, rc.length - 400);
    return out.map((o) => o.x);
  }
  // "nǐ hǎo" -> "nihao" (bỏ dấu thanh, khoảng trắng; v = ü)
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/v/g, "u").replace(/[^a-z]/g, "");
  const shortVi = (v) => {
    const parts = v.replace(/\([^)]*\)/g, "").split(/[;；]/).map((x) => x.trim()).filter(Boolean);
    return (parts[0] || v).slice(0, 36);
  };

  const TONES = { ā: 1, á: 2, ǎ: 3, à: 4, ē: 1, é: 2, ě: 3, è: 4, ī: 1, í: 2, ǐ: 3, ì: 4, ō: 1, ó: 2, ǒ: 3, ò: 4, ū: 1, ú: 2, ǔ: 3, ù: 4, ǖ: 1, ǘ: 2, ǚ: 3, ǜ: 4 };
  const tone = (p) => { for (const c of p.normalize("NFC")) if (TONES[c]) return TONES[c]; return 5; };

  // ---------- Giao diện sáng / tối ----------
  const theme = () => (S.ui.theme === "dark" ? "dark" : "light");
  const applyTheme = () => { document.documentElement.dataset.theme = theme(); };
  const toggleTheme = () => { S.ui.theme = theme() === "dark" ? "light" : "dark"; save(); applyTheme(); };
  applyTheme();

  // ---------- Từ vựng theo cấp (HSK 3.0) ----------
  const cache = {};
  const byKey = {};
  function level(n) {
    if (cache[n]) return cache[n];
    if (!window.VOCAB || !window.VOCAB[n]) return [];
    cache[n] = window.VOCAB[n].map((r, i) => {
      const w = { k: r.z + "|" + r.p, z: r.z, p: r.p, v: r.v, sv: shortVi(r.v), t: r.t || "", h: r.h || "", e: r.e || "", ep: r.ep || "", ev: (window.VIFIX && window.VIFIX[r.e]) || r.ev || "", lvl: n, i };
      byKey[w.k] = byKey[w.k] || w;
      return w;
    });
    return cache[n];
  }
  // Các cấp 5, 6, 7–9 nạp khi cần để trang vào nhanh.
  const loading = {};
  const ensureLevel = (n) => new Promise((res) => {
    if (window.VOCAB && window.VOCAB[n]) return res(level(n));
    if (!loading[n]) {
      loading[n] = new Promise((ok) => {
        const s = document.createElement("script");
        s.src = `data/hsk${n}.js`;
        s.onload = () => ok(true); s.onerror = () => ok(false);
        document.head.appendChild(s);
      });
    }
    loading[n].then(() => res(level(n)));
  });
  const pool = (n) => { let out = []; for (let l = 1; l <= Math.min(n, 7); l++) out = out.concat(level(l)); return out; };
  // Kho từ dùng để tạo đáp án nhiễu: ưu tiên cùng cấp, thêm các cấp thấp hơn nếu đã nạp.
  // Phạm vi "đã học": khi chơi ôn tập trong một Unit, chỉ dùng từ của các Unit tới Unit đó (và các cấp thấp hơn).
  let known = null;
  let scopeLvl = 0;
  // Từ HSK 2 trở đi, các trò chơi không hiện pinyin trước khi trả lời (hiện sẵn thì quá dễ).
  const noPy = (words) => scopeLvl ? scopeLvl >= 2 : !!(words && words.length && Math.max(...words.map((w) => w.lvl || 1)) >= 2);
  const setScope = (u) => {
    known = null; scopeLvl = (u && u.level) || 0;
    if (u && u.knownWords) { known = u.knownWords.length >= 8 ? new Set(u.knownWords) : null; return; }   // Ôn nhiều Unit: phạm vi do người chơi chọn
    if (!u || !u.track || !u.level) return;
    try {
      const set = new Set();
      for (let l = 1; l < u.level; l++) units(u.track, l).forEach((x) => x.words.forEach((w) => set.add(w.z)));
      for (const x of units(u.track, u.level)) { x.words.forEach((w) => set.add(w.z)); if (x.key === u.key) break; }
      known = set.size >= 8 ? set : null;
    } catch (e) { known = null; }
  };
  // Câu chỉ chứa từ đã học (từ nào trong kho từ mà chưa học thì không được). Không đủ câu thì lấy các câu ít từ lạ nhất.
  function onlyKnown(list, min = 3) {
    if (!known) return list;
    segment("");
    const unk = (zh) => segment(zh).filter((t) => segSet.has(t) && !known.has(t)).length;
    const sc = list.map((s) => ({ s, n: unk(s.zh) })), ok = sc.filter((x) => !x.n);
    return (ok.length >= min ? ok : sc.sort((a, b) => a.n - b.n).slice(0, Math.max(min, ok.length))).map((x) => x.s);
  }
  // Câu ví dụ của mọi từ đã học (Unit hiện tại và các Unit trước) mà mọi từ trong câu đều đã học.
  function knownExamples(extra) {
    const seen = new Set(), out = [];
    segment("");
    const add = (w) => {
      if (!w.e || !w.ev || w.e.length < 4 || seen.has(w.e)) return;
      if (known && !known.has(w.z)) return;
      if (known && segment(w.e).some((t) => segSet.has(t) && !known.has(t))) return;
      seen.add(w.e); out.push({ w, zh: w.e, py: w.ep, vi: w.ev });
    };
    (extra || []).forEach(add);
    Object.values(byKey).forEach(add);
    return out;
  }
  const poolFor = (words) => {
    const mx = Math.min(4, Math.max(...words.map((w) => w.lvl || 1)));
    let base = pool(mx).length >= 40 ? pool(mx) : pool(4);
    if (known) { const kb = base.filter((w) => known.has(w.z)); if (kb.length >= 12) base = kb; }
    const have = new Set(base.map((w) => w.k));
    return base.concat(words.filter((w) => !have.has(w.k)));
  };
  function distractors(w, p, n = 3) {
    const cand = p.filter((x) => x.k !== w.k && x.sv !== w.sv && x.z !== w.z);
    const same = shuffle(cand.filter((x) => x.t && x.t === w.t));
    const pickd = same.slice(0, n);
    for (const x of shuffle(cand)) { if (pickd.length >= n) break; if (!pickd.includes(x)) pickd.push(x); }
    return pickd;
  }

  // ---------- Hai lựa chọn: HSK 2.0 (bản cũ) và HSK 3.0 (bản mới) ----------
  const hasCurr = (id) => !!(window.CURR && CURR[id]);
  const gvi = () => (window.CURR && CURR.gvi) || {};
  // MSUTONG tạm ẩn: chỉ tài khoản chủ (OWNER_EMAIL) thấy, vì nội dung chưa hoàn chỉnh.
  const msuOk = () => { try { const e = window.Cloud && Cloud.user && Cloud.user.email; return !!(e && window.OWNER_EMAIL && String(e).toLowerCase() === String(window.OWNER_EMAIL).toLowerCase()); } catch (x) { return false; } };
  // 2026-11-23: tạm ẩn HSK 3.0 (chưa hoàn thiện) theo yêu cầu. Mở lại: bỏ điều kiện t.id !== "new".
  const visibleTracks = () => Object.values(TRACKS).filter((t) => t.id !== "new" && (t.id !== "msu" || msuOk()));
  const TRACKS = {
    std: { id: "std", name: "HSK 2.0", sub: "Giáo trình chuẩn · bản cũ", levels: [1, 2, 3, 4, 5, 6] },
    new: { id: "new", name: "HSK 3.0", sub: "Giáo trình mới · bản mới", levels: [1, 2, 3, 4, 5, 6, 7] },
    msu: { id: "msu", name: "MSUTONG 速通汉语", sub: "Sơ cấp 1–4 · Trung cấp 1–4 · có file nghe", levels: [21, 22, 23, 24, 11, 12, 13, 14] },
  };
  const WORDS_PER_LEVEL = { 1: 506, 2: 750, 3: 953, 4: 972, 5: 1059, 6: 1123, 7: 5606 };
  const CHUNK = { 1: 10, 2: 10, 3: 10, 4: 10, 5: 12, 6: 12, 7: 30 };
  const levelLabel = (n) => (n >= 21 ? "Trung cấp " + (n - 20) : n >= 11 ? "Sơ cấp " + (n - 10) : n === 7 ? "HSK 7–9" : "HSK " + n);

  const cw = {};
  function cWord(track, z) {
    const ck = track + ":" + z;
    if (cw[ck]) return cw[ck];
    const r = CURR[track].words[z];
    const w = { k: r.z + "|" + r.p, z: r.z, p: r.p, v: r.v, sv: shortVi(r.v), t: r.t, h: r.h, e: r.e, ep: r.ep, ev: r.ev, lvl: r.l, i: 0 };
    if (!byKey[w.k]) byKey[w.k] = w;
    return (cw[ck] = w);
  }
  // Giáo trình chia theo bài có dữ liệu cho (track, cấp) không?
  const bookOf = (track, n) => {
    const src = hasCurr(track) ? CURR[track] : null;
    return src ? src.books.find((b) => b.id === (track === "msu" ? "m" : "hsk") + n) || null : null;
  };
  // Số Unit của một cấp (không cần nạp dữ liệu từ vựng).
  function unitCount(track, n) {
    const b = bookOf(track, n);
    if (b) return b.lessons.filter((l) => l.w.length >= 3).length;
    if (track === "new") return Math.ceil(WORDS_PER_LEVEL[n] / CHUNK[n]);
    return 0;
  }
  // Danh sách Unit của một cấp. Gọi sau ensureLevel(n) với HSK 3.0.
  function units(track, n) {
    const b = bookOf(track, n);
    if (b) {
      return b.lessons.filter((l) => l.w.length >= 3).map((l) => ({
        key: `${track}-${n}-${l.n}`, label: "Unit " + l.n, title: l.title || "", words: l.w.map((z) => cWord(track, z)),
        grammar: (l.g || []).map((zh) => ({ zh, vi: gvi()[zh] || "", d: (window.CURR && CURR.gd && CURR.gd[zh]) || null })), reading: l.r || null, track, level: n, lesson: l.n, au: l.au || null, ex: l.ex || null,
      }));
    }
    if (track !== "new") return [];
    const all = level(n), size = CHUNK[n], out = [];
    for (let i = 0; i < all.length; i += size) {
      const ws = all.slice(i, i + size);
      out.push({ key: `L${n}-${out.length + 1}`, label: "Unit " + (out.length + 1), title: ws.slice(0, 4).map((w) => w.z).join(" "), words: ws, grammar: [], reading: null, track, level: n });
    }
    return out;
  }
  // Nạp sẵn các từ đã có để "Sổ sai" tìm được từ ở bất kỳ nguồn nào.
  function init() {
    try { repairStreak(); } catch (e) {}
    [1, 2, 3, 4].forEach(level);
    ["std", "new", "msu"].filter(hasCurr).forEach((t) => Object.keys(CURR[t].words).forEach((z) => cWord(t, z)));
  }

  // ---------- Câu ví dụ (dùng cho game bài đọc và ngữ pháp) ----------
  const SPLIT = /[，。？！、；：“”‘’（）()…—,.?!;:"'《》\s]+/;
  let segSet = null;
  // Tách câu chữ Hán thành các từ (khớp từ dài nhất trong kho từ đã nạp).
  function segment(sentence) {
    if (!segSet) {
      segSet = new Set(["大理", "丽江", "桂林", "西安", "杭州", "苏州", "成都", "重庆", "青岛", "厦门", "三亚", "天津", "南京", "武汉", "广州", "深圳", "香港", "台湾", "西藏", "新疆", "内蒙古", "哈尔滨", "长城", "故宫", "西湖"]);   // địa danh hay gặp trong câu ví dụ nhưng không có trong kho từ
      for (const w of pool(7)) segSet.add(w.z);
      ["std", "new", "msu"].filter(hasCurr).forEach((t) => Object.keys(CURR[t].words).forEach((z) => segSet.add(z)));
    }
    const out = [];
    for (const chunk of sentence.split(SPLIT).filter(Boolean)) {
      let i = 0;
      while (i < chunk.length) {
        let n = Math.min(6, chunk.length - i);
        for (; n > 1; n--) if (segSet.has(chunk.substr(i, n))) break;
        out.push(chunk.substr(i, n));
        i += n;
      }
    }
    return out;
  }
  const sentences = (words) => onlyKnown(words.filter((w) => w.e && w.e.length >= 4 && w.ev).map((w) => ({ w, zh: w.e, py: w.ep, vi: w.ev })));

  // Câu dùng cho game bài đọc: dòng của bài khóa thật (nếu có) hoặc câu ví dụ của từ; mỗi câu gắn 1 từ của Unit nằm trong câu.
  function readingSents(words, ctx) {
    if (ctx && ctx.real) {
      const byLen = words.slice().sort((a, b) => b.z.length - a.z.length);
      return ctx.sents.map((s) => ({ ...s, w: byLen.find((w) => s.zh.includes(w.z)) || null })).filter((s) => s.w);
    }
    return sentences(words).filter((s) => s.zh.includes(s.w.z));
  }

  // ---------- Lộ trình trong một Unit: các mục học xen kẽ từ vựng, ngữ pháp, bài khóa ----------
  function unitItems(u) {
    const chunks = [];
    for (let i = 0; i < u.words.length; i += 8) chunks.push(u.words.slice(i, i + 8));
    if (chunks.length > 1 && chunks[chunks.length - 1].length < 4) { const last = chunks.pop(); chunks[chunks.length - 1] = chunks[chunks.length - 1].concat(last); }
    const V = chunks.map((ws, i) => ({ type: "vocab", id: "v" + (i + 1), title: "Từ vựng " + (i + 1), sub: ws.slice(0, 5).map((w) => w.z).join("、") + (ws.length > 5 ? "…" : ""), icon: [...ws[0].z][0], words: ws }));
    const G = (u.grammar || []).map((g, i) => ({ type: "grammar", id: "g" + (i + 1), title: "Ngữ pháp " + (i + 1), sub: g.zh, gi: i }));
    const texts = (u.reading && u.reading.texts) || [];
    const R = texts.map((t, i) => ({ type: "reading", id: "r" + (i + 1), title: "Bài khóa " + (i + 1), sub: t.title || (t.lines[0] && t.lines[0].zh) || "", ri: i }));
    if (!R.length && sentences(u.words).length >= 3) R.push({ type: "reading", id: "r1", title: "Câu ví dụ", sub: "Đọc câu ví dụ của các từ trong Unit", ri: -1 });
    const out = [];
    let a = 0, b = 0, c = 0;
    while (a < V.length || b < G.length || c < R.length) {
      for (let k = 0; k < 2 && a < V.length; k++) out.push(V[a++]);
      if (b < G.length) out.push(G[b++]);
      if (c < R.length) out.push(R[c++]);
    }
    const kc = window.KICHU && window.KICHU[u.key];
    if (kc) out.push({ type: "talk", id: "t1", title: "Giao tiếp", sub: kc.title });
    if (u.au) out.push({ type: "nghe", id: "n1", title: "Nghe bài khóa", sub: u.au.length + " file nghe", src: u.level > 20 ? "t" + (u.level - 20) : "l" + (u.level - 10), files: u.au });
    const tcx = u.track === "msu" && window.MSU && MSU.tc ? MSU.tc(u.level, u.lesson) : null;
    if (tcx) out.push({ type: "nghe", id: "n3", title: "Bài tập nâng cao", sub: tcx.sx ? "Chọn từ · Sắp xếp câu · Đọc hiểu" : tcx.ex.length + " trang đề · " + tcx.an.length + " trang đáp án", tc: tcx, files: [] });
    if (u.ex) out.push({ type: "nghe", id: "n2", title: "Nghe bài tập", sub: u.ex.length + " file nghe", src: "e" + (u.level - 10), files: u.ex });
    return out;
  }

  // Âm thanh gốc của Giáo trình chuẩn (HSK 2.0) do Nhân Trí Việt công khai trên website của họ.
  // Chỉ nhúng đường dẫn tới file trên máy chủ của họ, không sao chép file.
  const NTV_BASE = "https://www.nhantriviet.com/ntv/wp-content/uploads/";
  const AUDIO_DIR = { 1: ["2018/07", "-Giáo-trình-chuẩn-HSK-1"], 2: ["2019/01", "-Giáo-trình-chuẩn-HSK-2"], 3: ["2018/04", "-Giáo-trình-chuẩn-HSK-3"] };
  const AUDIO_PAGE = { 1: "MP3-HSK1-BH", 2: "MP3-HSK2-BH", 3: "MP3-HSK3-BH" };
  function audioUrl(level, lesson, code) {
    const g = window.AUDIO_GT && AUDIO_GT.gt && AUDIO_GT.gt[level];   // file nghe của giáo trình đã chép sẵn trong web: dùng trước, không có mới nối sang trang nhà xuất bản
    if (g && code && g.indexOf(code) >= 0) return `audiogt/${level}/${code}.mp3`;
    let d = AUDIO_DIR[level];
    if (level === 4) d = ["2019/10", lesson <= 10 ? "-Giáo-trình-chuẩn-HSK-4-Tập-1" : "-Giáo-trình-chuẩn-HSK-4-Tập-2"];
    if (level === 5) d = ["2018/02", lesson <= 18 ? "-Giáo-trình-chuẩn-HSK-5-Tập-1" : "-Giáo-trình-chuẩn-HSK-5-Tập-2"];
    if (level === 6) d = ["2019/05", lesson <= 20 ? "-Giáo-trình-chuẩn-HSK-6-Tập-1" : "-Giáo-trình-chuẩn-HSK-6-Tập-2"];
    return d && code ? encodeURI(NTV_BASE + d[0] + "/" + code + d[1] + ".mp3") : "";
  }
  const audioPage = (level, lesson) => {
    if (level >= 4) return "https://www.nhantriviet.com/MP3-HSK" + level + "-BH" + (lesson <= (level === 4 ? 10 : level === 5 ? 18 : 20) ? 1 : 2);
    return "https://www.nhantriviet.com/" + (AUDIO_PAGE[level] || "");
  };

  // ---------- Tiến độ ----------
  function daily() {
    const t = dayStr();
    if (S.daily.day !== t) S.daily = { day: t, correct: 0, games: 0 };
    return S.daily;
  }
  // ----- Chuỗi ngày học (streak) có "băng giữ chuỗi" ❄️ -----
  // Chơi ít nhất 1 ải mỗi ngày để giữ chuỗi. Cứ đủ 7 ngày liên tiếp được tặng 1 băng (tối đa 2).
  // Nếu lỡ nghỉ, mỗi ngày nghỉ sẽ tự dùng 1 băng để chuỗi không bị đứt.
  const MAX_FREEZES = 2, RESTORE_GOLD = 80, FULL_GOLD = 100;
  const gapDays = (from, to) => Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 864e5);
  function streakInfo() {
    const t = dayStr();
    if (!S.last || !S.streak) return { streak: 0, doneToday: false, atRisk: false, freezes: S.freezes || 0 };
    const gap = gapDays(S.last, t);
    if (gap <= 0) return { streak: S.streak, doneToday: true, atRisk: false, freezes: S.freezes || 0 };
    const missed = gap - 1;
    if (missed <= (S.freezes || 0)) return { streak: S.streak, doneToday: false, atRisk: true, freezes: S.freezes || 0, willUse: missed };
    const cost = Math.max(0, missed - (S.freezes || 0)) * RESTORE_GOLD;
    return { streak: 0, doneToday: false, atRisk: false, freezes: S.freezes || 0, broken: true, old: S.streak, missed, cost, canRestore: missed <= 7 && S.streak >= 2 };
  }
  // Lời thề giữ lửa: chọn mục tiêu số ngày liên tiếp, giữ được thì nhận thưởng rồi lập lời thề mới.
  const PLEDGES = [{ d: 3, gold: 30, chest: 0, charm: 0 }, { d: 7, gold: 90, chest: 1, charm: 0 }, { d: 14, gold: 220, chest: 1, charm: 1 }, { d: 30, gold: 550, chest: 2, charm: 1 }];
  function pledgeInfo() {
    const p = S.ui.pledge; if (!p) return null;
    const si = streakInfo(), cur = si.streak, done = Math.max(0, Math.min(p.d, cur - p.base));
    return { ...p, done, left: p.d - done, failed: !!si.broken || cur < p.base, rw: PLEDGES.find((x) => x.d === p.d) };
  }
  function setPledge(d) { if (!PLEDGES.some((x) => x.d === d)) return false; S.ui.pledge = { d, base: streakInfo().streak, at: dayStr() }; save(); return true; }
  const clearPledge = () => { S.ui.pledge = null; save(); };
  // Phục hồi chuỗi vừa đứt (chưa chơi hôm nay): dùng bùa trước, thiếu bao nhiêu ngày thì trả vàng bấy nhiêu.
  function restoreStreak() {
    const info = streakInfo(); if (!info.broken || !info.canRestore) return { ok: false, err: "none" };
    if (coins() < info.cost) return { ok: false, err: "gold", cost: info.cost };
    const t = dayStr(), used = Math.min(S.freezes || 0, info.missed);
    spendCoins(info.cost); S.freezes = (S.freezes || 0) - used;
    S.ui.fz = S.ui.fz || {};
    for (let k = 1; k <= info.missed; k++) S.ui.fz[dayStr(new Date(Date.parse(t + "T12:00:00") - k * 864e5))] = 1;
    S.last = dayStr(new Date(Date.parse(t + "T12:00:00") - 864e5)); save();
    return { ok: true, n: S.streak, used, cost: info.cost };
  }
  function touchStreak() {
    const t = dayStr();
    S.days[t] = 1;
    const keys = Object.keys(S.days).sort();
    while (keys.length > 500) delete S.days[keys.shift()];
    if (S.last === t) return { up: false, freeze: false, full: false, guarded: 0, lost: 0 };
    const gap = S.last ? gapDays(S.last, t) : 99;
    let guarded = 0, lost = 0;
    if (gap === 1) S.streak += 1;
    else if (gap > 1 && gap - 1 <= (S.freezes || 0) && S.streak) {
      S.freezes -= gap - 1; S.streak += 1; guarded = gap - 1;
      S.ui.fz = S.ui.fz || {};   // các ngày nghỉ được băng giữ chuỗi bảo vệ (hiện trên lịch streak)
      for (let k = 1; k < gap; k++) S.ui.fz[dayStr(new Date(Date.parse(t + "T12:00:00") - k * 864e5))] = 1;
    }
    else { lost = S.last ? S.streak : 0; S.streak = 1; }
    let freeze = false, full = false;
    if (S.streak % 7 === 0) { if ((S.freezes || 0) < MAX_FREEZES) { S.freezes = (S.freezes || 0) + 1; freeze = true; } else { full = true; addCoins(FULL_GOLD); } }
    S.last = t;
    return { up: true, freeze, full, guarded, lost };
  }
  // ----- Đồng bộ đám mây: xuất / gộp dữ liệu -----
  // ----- Điểm theo tuần (tuần bắt đầu từ thứ Hai) cho bảng xếp hạng -----
  const weekStr = (d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return dayStr(x); };
  const weekInfo = () => { const w = weekStr(); if (!S.wk || S.wk.w !== w) S.wk = { w, xp: 0 }; return S.wk; };
  const nick = () => (S.ui.nick || "").trim();
  const setNick = (n) => { S.ui.nick = String(n || "").trim().slice(0, 16); save(); };
  const exportData = () => ({ xp: S.xp, streak: S.streak, last: S.last, freezes: S.freezes || 0, days: S.days, stars: S.stars, mem: S.mem, wk: weekInfo(), nick: S.ui.nick || "", fz: S.ui.fz || {}, exam: S.ui.exam || {}, qm: S.ui.qm || null, coins: S.ui.coins || 0, coinsT: S.ui.coinsT || 0, shop: S.ui.shop || null, inv: S.ui.inv || {}, gboost: S.ui.gboost || null, boost: S.ui.boost || null, ach: S.ui.ach || {}, games: S.ui.games || 0, mp: S.ui.mp || {}, vuon: S.ui.vuon || null, quan: S.quan || null });
  // Tính lại chuỗi từ các ngày đã học (S.days gộp từ mọi thiết bị): sửa trường hợp chơi trên máy khác hoặc đăng nhập chậm làm chuỗi bị về 1 dù hôm qua vẫn học
  function repairStreak() {
    const keys = Object.keys(S.days || {}).sort(), lastDay = keys[keys.length - 1];
    if (!lastDay || lastDay < (S.last || "")) return;
    const fz = S.ui.fz || {}; let n = 0, d = lastDay, guard = 0;
    while ((S.days[d] || fz[d]) && guard++ < 800) { if (S.days[d]) n++; d = dayStr(new Date(Date.parse(d + "T12:00:00") - 864e5)); }
    if (n > (S.streak || 0)) S.streak = n;
    if (lastDay > (S.last || "")) S.last = lastDay;
  }
  function mergeRemote(r) {
    if (!r) return;
    S.xp = Math.max(S.xp, r.xp || 0);
    if (r.wk && r.wk.w === weekInfo().w) S.wk.xp = Math.max(S.wk.xp, r.wk.xp || 0);
    if (r.nick && !S.ui.nick) S.ui.nick = r.nick;
    for (const [k, v] of Object.entries(r.stars || {})) S.stars[k] = Math.max(S.stars[k] || 0, v);
    for (const [k, m] of Object.entries(r.mem || {})) {
      const l = S.mem[k];
      S.mem[k] = l ? { b: Math.max(l.b, m.b), w: Math.max(l.w, m.w) } : m;
    }
    Object.assign(S.days, r.days || {});
    // dữ liệu thêm: ngày băng bảo vệ, điểm thi thử tốt nhất, điểm nhiệm vụ tháng
    S.ui.fz = Object.assign(S.ui.fz || {}, r.fz || {});
    // tiến trình Bản Đồ 81 Kiếp Nạn: mỗi Unit lấy bản được lưu mới hơn (t)
    const mpL = (S.ui.mp = S.ui.mp || {});
    for (const [k, v] of Object.entries(r.mp || {})) if (v && (!mpL[k] || (v.t || 0) > (mpL[k].t || 0))) mpL[k] = v;
    S.ui.exam = S.ui.exam || {};
    for (const [k, v] of Object.entries(r.exam || {})) if (!S.ui.exam[k] || (v.score || 0) > S.ui.exam[k].score) S.ui.exam[k] = v;
    S.ui.ach = Object.assign(S.ui.ach || {}, r.ach || {}); S.ui.games = Math.max(S.ui.games || 0, r.games || 0);
    if (r.coinsT && r.coinsT > (S.ui.coinsT || 0)) { S.ui.coins = r.coins || 0; S.ui.coinsT = r.coinsT; if (r.shop) S.ui.shop = r.shop; if (r.inv) S.ui.inv = r.inv; if (r.gboost) S.ui.gboost = r.gboost; if (r.boost) S.ui.boost = r.boost; }
    if (r.quan) { if (window.Quan) Quan.merge(r.quan); else if (!S.quan) S.quan = r.quan; }   // game Quán: gộp phần lớn hơn của hai bên
    if (r.qm && (!S.ui.qm ||S.ui.qm.m < r.qm.m || (S.ui.qm.m === r.qm.m && r.qm.pts > S.ui.qm.pts))) S.ui.qm = r.qm;
    if ((r.last || "") > (S.last || "") || ((r.last || "") === (S.last || "") && (r.streak || 0) > S.streak)) {
      S.streak = r.streak || 0; S.last = r.last || ""; S.freezes = r.freezes || 0;
    }
    if (r.vuon) { try { if (typeof Vuon !== "undefined") Vuon.merge(r.vuon); else if (!S.ui.vuon) S.ui.vuon = r.vuon; } catch (e) {} }   // Vườn Tây Du (js/vuon.js)
    repairStreak();
    save();
  }
  function record(w, ok) {
    if (!w || !w.k) return;
    const m = S.mem[w.k] || { b: 1, w: 0 };
    if (ok) { m.b = Math.min(5, m.b + 1); if (m.b >= 3 && m.w > 0) m.w--; daily().correct++; }
    else { m.b = 1; m.w++; }
    // Lặp lại ngắt quãng: hộp 1→ôn sau 1 ngày, 2→3, 3→7, 4→14, 5→30 ngày. Sai thì ôn lại ngay hôm nay.
    const gaps = [0, 1, 3, 7, 14, 30];
    m.d = dayStr(new Date(Date.now() + (ok ? gaps[m.b] : 0) * 864e5));
    S.mem[w.k] = m;
    save();
  }
  // Từ đến hạn ôn hôm nay (đã từng học và đến ngày ôn lại).
  const dueWords = (n = 10) => {
    const t = dayStr();
    return Object.entries(S.mem).filter(([k, m]) => byKey[k] && m.d && m.d <= t)
      .sort((a, b) => a[1].d.localeCompare(b[1].d) || b[1].w - a[1].w).slice(0, n).map(([k]) => byKey[k]);
  };
  const dueCount = () => { const t = dayStr(); return Object.entries(S.mem).filter(([k, m]) => byKey[k] && m.d && m.d <= t).length; };
  // Xáo trộn có hạt giống (cùng ngày ra cùng đề)
  const seeded = (seed) => { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffleSeed = (a, seed) => { const r = seeded(seed); a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // ----- Nhiệm vụ hằng ngày, rương thưởng, Siêu XP, nhiệm vụ tháng -----
  const QREWARD = [5, 8, 12];
  const QGROUPS = [[["games", [2, 3, 4]]], [["good", [1, 2, 3]]], [["xp", [10, 20, 30]], ["correct", [20, 30, 40]]]];
  const QLABEL = { games: (n) => `Hoàn thành ${n} bài luyện`, good: (n) => `Đạt từ 80% ở ${n} bài`, xp: (n) => `Kiếm ${n} XP`, correct: (n) => `Trả lời đúng ${n} câu` };
  const qLabel = (it) => QLABEL[it.m](it.goal);
  const MONTH_VI = ["Một", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy", "Tám", "Chín", "Mười", "Mười Một", "Mười Hai"];
  const MONTH_GOAL = 40;
  function quests() {
    const t = dayStr();
    if (!S.ui.q || S.ui.q.day !== t) {
      const r = seeded("q" + t), pk = (a) => a[Math.floor(r() * a.length)];
      S.ui.q = { day: t, list: QGROUPS.map((g) => { const [m, vals] = pk(g); return { m, goal: pk(vals) }; }), prog: { games: 0, good: 0, xp: 0, correct: 0 }, done: [0, 0, 0] };
    }
    return S.ui.q;
  }
  function monthInfo() {
    const m = dayStr().slice(0, 7);
    if (!S.ui.qm || S.ui.qm.m !== m) S.ui.qm = { m, pts: 0, paid: 0 };
    return { name: MONTH_VI[+m.slice(5) - 1], pts: S.ui.qm.pts, goal: MONTH_GOAL, rec: S.ui.qm };
  }
  const boostLeft = () => Math.max(0, ((S.ui.boost && S.ui.boost.until) || 0) - Date.now());
  // ----- Xu: kiếm khi học xong, hoàn thành nhiệm vụ; tiêu ở cửa hàng -----
  const QCOIN = [12, 18, 30];
  // Nhiệm vụ tuần: học đủ số ngày và số bài trong tuần
  const WQ = [{ m: "days", goal: 5, gold: 60, label: "Học đủ 5 ngày trong tuần" }, { m: "games", goal: 25, gold: 80, label: "Hoàn thành 25 bài trong tuần" }];
  function weekQuests() {
    const w = weekStr();
    if (!S.ui.wq || S.ui.wq.w !== w) S.ui.wq = { w, games: 0, days: {}, done: [0, 0] };
    return S.ui.wq;
  }
  // Thành tựu: làm một lần, nhận vàng khi đạt mốc
  const starsSum = () => Object.values(S.stars || {}).reduce((a, b) => a + b, 0);
  const ACH = [
    { id: "g10", name: "Khởi động", desc: "Hoàn thành 10 bài", gold: 20, prog: () => [S.ui.games || 0, 10] },
    { id: "st3", name: "Ba ngày liền", desc: "Giữ chuỗi 3 ngày", gold: 30, prog: () => [S.streak, 3] },
    { id: "x1000", name: "Nghìn XP", desc: "Đạt 1000 XP", gold: 50, prog: () => [S.xp, 1000] },
    { id: "w25", name: "Nhớ 25 từ", desc: "25 từ nhớ vững", gold: 40, prog: () => [mastered(), 25] },
    { id: "s50", name: "50 mây", desc: "Thu thập 50 mây", gold: 60, prog: () => [starsSum(), 50] },
    { id: "ex", name: "Thí sinh", desc: "Đậu một đề thi thử", gold: 60, prog: () => [Object.values(S.ui.exam || {}).some((e) => e.pass) ? 1 : 0, 1] },
    { id: "st7", name: "Một tuần lửa", desc: "Giữ chuỗi 7 ngày", gold: 60, prog: () => [S.streak, 7] },
    { id: "g100", name: "Chăm chỉ", desc: "Hoàn thành 100 bài", gold: 150, prog: () => [S.ui.games || 0, 100] },
    { id: "w100", name: "Nhớ 100 từ", desc: "100 từ nhớ vững", gold: 120, prog: () => [mastered(), 100] },
    { id: "st14", name: "Nửa tháng", desc: "Giữ chuỗi 14 ngày", gold: 100, prog: () => [S.streak, 14] },
    { id: "s200", name: "200 mây", desc: "Thu thập 200 mây", gold: 200, prog: () => [starsSum(), 200] },
    { id: "x5000", name: "Năm nghìn XP", desc: "Đạt 5000 XP", gold: 200, prog: () => [S.xp, 5000] },
    { id: "st30", name: "Một tháng bền bỉ", desc: "Giữ chuỗi 30 ngày", gold: 300, prog: () => [S.streak, 30] },
    { id: "w300", name: "Nhớ 300 từ", desc: "300 từ nhớ vững", gold: 300, prog: () => [mastered(), 300] },
    { id: "g500", name: "Đại cao thủ", desc: "Hoàn thành 500 bài", gold: 400, prog: () => [S.ui.games || 0, 500] },
    { id: "x20000", name: "Hai vạn XP", desc: "Đạt 20000 XP", gold: 400, item: ["chest", 1], prog: () => [S.xp, 20000] },
    { id: "w1000", name: "Nhớ 1000 từ", desc: "1000 từ nhớ vững", gold: 800, item: ["chest", 2], prog: () => [mastered(), 1000] },
    { id: "st60", cat: "Chuỗi lửa", name: "Hai tháng không nghỉ", desc: "Giữ chuỗi 60 ngày", gold: 500, item: ["chest", 2], prog: () => [S.streak, 60] },
    { id: "st100", cat: "Chuỗi lửa", name: "Trăm ngày giữ lửa", desc: "Giữ chuỗi 100 ngày", gold: 800, item: ["chest", 3], prog: () => [S.streak, 100] },
    { id: "st365", cat: "Chuỗi lửa", name: "Một năm bền bỉ", desc: "Giữ chuỗi 365 ngày", gold: 3000, item: ["chest", 5], prog: () => [S.streak, 365] },
    { id: "pd1", cat: "Chuỗi lửa", name: "Lời thề đầu tiên", desc: "Hoàn thành 1 lời thề giữ lửa", gold: 50, item: ["boost15", 1], prog: () => [S.ui.pledgeDone || 0, 1] },
    { id: "pd5", cat: "Chuỗi lửa", name: "Người giữ lời", desc: "Hoàn thành 5 lời thề giữ lửa", gold: 200, item: ["chest", 1], prog: () => [S.ui.pledgeDone || 0, 5] },
    { id: "pd10", cat: "Chuỗi lửa", name: "Nhất ngôn cửu đỉnh", desc: "Hoàn thành 10 lời thề giữ lửa", gold: 500, item: ["chest", 2], prog: () => [S.ui.pledgeDone || 0, 10] },
    { id: "fa3", cat: "Sưu tầm", name: "Người sành điệu", desc: "Sưu tầm 3 món thời trang", gold: 40, item: ["chest", 1], prog: () => [fashOwned(), 3] },
    { id: "fa10", cat: "Sưu tầm", name: "Tủ đồ đầy ắp", desc: "Sưu tầm 10 món thời trang", gold: 120, item: ["boost15", 1], prog: () => [fashOwned(), 10] },
    { id: "fa25", cat: "Sưu tầm", name: "Nghệ nhân thời trang", desc: "Sưu tầm 25 món thời trang", gold: 300, item: ["chest", 2], prog: () => [fashOwned(), 25] },
    { id: "mc3", cat: "Sưu tầm", name: "Bạn đồng hành", desc: "Sưu tầm 3 linh vật hoặc nhân vật", gold: 60, item: ["gold30", 1], prog: () => [ownedCount(/^mascot-/), 3] },
    { id: "mc8", cat: "Sưu tầm", name: "Đội bạn đồng hành", desc: "Sưu tầm 8 linh vật hoặc nhân vật", gold: 200, item: ["chest", 1], prog: () => [ownedCount(/^mascot-/), 8] },
    { id: "sk3", cat: "Sưu tầm", name: "Thay áo cho web", desc: "Sở hữu 3 giao diện, ký hiệu hoặc kiểu trang Unit", gold: 80, item: ["boost30", 1], prog: () => [ownedCount(/^(skin|rate|unit)-/), 3] },
    { id: "sp1", cat: "Tốc độ", name: "Tia chớp đầu tiên", desc: "Đạt Tốc Ấn 5 mây một lần", gold: 100, item: ["gold30", 1], prog: () => [S.ui.seal5 || 0, 1] },
    { id: "sp30", cat: "Tốc độ", name: "Nhanh như gió", desc: "Gom 30 mây Tốc Ấn", gold: 150, item: ["boost30", 1], prog: () => [S.ui.sealTotal || 0, 30] },
    { id: "sp100", cat: "Tốc độ", name: "Mây bay", desc: "Gom 100 mây Tốc Ấn", gold: 400, item: ["chest", 2], prog: () => [S.ui.sealTotal || 0, 100] },
  ];
  const ownedCount = (re) => Object.keys((S.ui.shop && S.ui.shop.own) || {}).filter((k) => re.test(k)).length;
  const fashOwned = () => ownedCount(/^(hat|glass|robe|wing|pet|hand|balloon|aura|plate|flag|prop|intro|badge|frame|pbg)-/);
  const ACH_CAT = (a) => a.cat || (/^(st|pd)/.test(a.id) ? "Chuỗi lửa" : /^(fa|mc|sk)/.test(a.id) ? "Sưu tầm" : /^sp/.test(a.id) ? "Tốc độ" : "Học tập");
  const achievements = () => ACH.map((a) => { const [cur, goal] = a.prog(); return { ...a, cat: ACH_CAT(a), cur: Math.min(cur, goal), goal, done: !!(S.ui.ach && S.ui.ach[a.id]) }; });
  const coins = () => S.ui.coins || 0;
  const addCoins = (n) => { S.ui.coins = Math.max(0, coins() + n); S.ui.coinsT = Date.now(); };
  // ----- Kho đồ: phần thưởng và đồ mua được cất ở đây, người chơi tự bấm dùng -----
  const inv = () => (S.ui.inv = S.ui.inv || {});
  const itemCount = (id) => inv()[id] || 0;
  const addItem = (id, n = 1) => { inv()[id] = Math.max(0, itemCount(id) + n); S.ui.coinsT = Date.now(); };
  const useItem = (id) => { if (itemCount(id) < 1) return false; addItem(id, -1); return true; };
  const goldBoostLeft = () => Math.max(0, ((S.ui.gboost && S.ui.gboost.until) || 0) - Date.now());
  const spendCoins = (n) => { if (coins() < n) return false; addCoins(-n); return true; };
  // Độ khó (0 dễ, 1 vừa, 2 khó) của trò đang chơi; thưởng nhân theo mức
  let diffLvl = 1; const DIFF_MUL = [0.8, 1, 1.5], DIFF_NAME = ["Dễ", "Vừa", "Khó"];
  const setDiff = (n) => { diffLvl = n === 0 || n === 2 ? n : 1; }, dpick = (a) => a[diffLvl], diff = () => diffLvl;
  function finish(key, gid, res) {
    const sk = touchStreak();
    daily().games++;
    const dm = res.diff != null ? DIFF_MUL[res.diff] : 1, base = Math.round((res.correct * 1 + res.stars * 1) * dm)   /* 2026-11-23: giảm XP kiểu Duolingo, bài 10 câu làm tốt ≈ 13 XP (trước ≈ 240) */, boosted = boostLeft() > 0, xp = boosted ? base * 2 : base;
    S.xp += xp;
    weekInfo().xp += xp;
    const k = key + ":" + gid;
    const best = res.stars > (S.stars[k] || 0);
    if (best) S.stars[k] = res.stars;
    // nhiệm vụ
    const q = quests(), acc = res.total ? res.correct / res.total : 0, chests = [];
    q.prog.games++; if (acc >= 0.8 && res.total >= 3) q.prog.good++; q.prog.xp += xp; q.prog.correct += res.correct;
    const mi = monthInfo();
    q.list.forEach((it, i) => {
      if (q.done[i] || q.prog[it.m] < it.goal) return;
      q.done[i] = 1; const bonus = QREWARD[i];
      S.xp += bonus; weekInfo().xp += bonus; mi.rec.pts++;
      const c = { i, bonus, boost: i === 2 };
      if (c.boost) addItem("boost15", 1);   // cất vào Kho đồ, người chơi tự bấm dùng
      chests.push(c);
    });
    S.ui.games = (S.ui.games || 0) + 1;
    const rkMul = 1 + 0.25 * RANKS.reduce((a, x, j) => (S.xp >= x[0] ? j : a), 0), lessonGold = res.total > 0 || res.stars > 0 ? Math.round((6 + res.stars * 3 + (acc >= 0.8 && res.total >= 3 ? 3 : 0)) * rkMul * dm) : 0, goldBoosted = goldBoostLeft() > 0;
    let coinGain = (goldBoosted ? lessonGold * 2 : lessonGold) + (sk.up ? 5 : 0);
    // nhiệm vụ tuần
    const wq = weekQuests(), weekly = []; wq.games++; wq.days[dayStr()] = 1;
    const wprog = { days: Object.keys(wq.days).length, games: wq.games };
    WQ.forEach((w, i) => { if (!wq.done[i] && wprog[w.m] >= w.goal) { wq.done[i] = 1; coinGain += w.gold; addItem("chest", 1); weekly.push(w); } });
    // thành tựu
    S.ui.ach = S.ui.ach || {}; const ach = [];
    ACH.forEach((a) => { const [cur, goal] = a.prog(); if (!S.ui.ach[a.id] && cur >= goal) { S.ui.ach[a.id] = 1; coinGain += a.gold; if (a.item) addItem(a.item[0], a.item[1]); ach.push(a); } });
    chests.forEach((c) => { c.coins = QCOIN[c.i]; coinGain += c.coins; });
    let monthBonus = 0;
    if (mi.rec.pts >= MONTH_GOAL && !mi.rec.paid) { mi.rec.paid = 1; monthBonus = 20; S.xp += 20; weekInfo().xp += 20; coinGain += 100; }
    let pledgeWin = null, pledgeLost = false;
    const pl = S.ui.pledge;
    if (pl) {
      const rw = PLEDGES.find((x) => x.d === pl.d);
      if (S.streak < pl.base) { pledgeLost = true; S.ui.pledge = null; }
      else if (rw && S.streak - pl.base >= pl.d) {
        coinGain += rw.gold; if (rw.chest) addItem("chest", rw.chest);
        let gotCharm = false; if (rw.charm) { if ((S.freezes || 0) < MAX_FREEZES) { S.freezes = (S.freezes || 0) + 1; gotCharm = true; } else coinGain += FULL_GOLD; }
        S.ui.pledgeDone = (S.ui.pledgeDone || 0) + 1; S.ui.pledge = null; pledgeWin = { d: pl.d, gold: rw.gold, chest: rw.chest, charm: gotCharm, extra: rw.charm && !gotCharm ? FULL_GOLD : 0 };
      }
    }
    addCoins(coinGain);
    save();
    return { pledgeWin, pledgeLost, xp, base, boosted, best, acc, streak: S.streak, streakUp: sk.up, freeze: sk.freeze, freezeFull: sk.full, fullGold: sk.full ? FULL_GOLD : 0, guarded: sk.guarded, lost: sk.lost, chests, monthBonus, q, monthPts: mi.rec.pts, coins: coinGain, weekly, ach, goldBoosted, lessonGold };
  }
  const starsOf = (key, gid) => S.stars[key + ":" + gid] || 0;
  const mistakeWords = (n = 10) =>
    Object.entries(S.mem).filter(([k, m]) => m.w > 0 && byKey[k])
      .sort((a, b) => b[1].w - a[1].w || a[1].b - b[1].b).slice(0, n).map(([k]) => byKey[k]);
  const mastered = () => Object.values(S.mem).filter((m) => m.b >= 4).length;

  const RANKS = [[0, "Người mới"], [150, "Học viên"], [400, "Chăm chỉ"], [900, "Vững vàng"], [2000, "Thành thạo"], [4000, "Bậc thầy"]];
  function rank() {
    let i = 0;
    RANKS.forEach((r, j) => { if (S.xp >= r[0]) i = j; });
    const cur = RANKS[i], nx = RANKS[i + 1];
    return { title: cur[1], need: nx ? nx[0] - S.xp : 0, nextTitle: nx ? nx[1] : "", pct: nx ? Math.round(((S.xp - cur[0]) / (nx[0] - cur[0])) * 100) : 100 };
  }
  const rankTitle = (xp) => { let i = 0; RANKS.forEach((r, j) => { if (xp >= r[0]) i = j; }); return RANKS[i][1]; };
  function reset() { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); }

  // ---------- Âm thanh ----------
  // Giọng đọc tiếng Trung: tự chọn giọng phổ thông (Trung Quốc đại lục) tốt nhất có trên máy, tránh giọng Quảng Đông/Hồng Kông.
  // Người dùng đổi được giọng và tốc độ ở tab Cá nhân (S.ui.voice, S.ui.ttsRate).
  let zhVoice = null;
  const hasTTS = "speechSynthesis" in window;
  const zhVoices = () => (hasTTS ? speechSynthesis.getVoices().filter((v) => /^(zh|cmn)/i.test(v.lang) || /chinese|中文|普通话|mandarin/i.test(v.name)) : []);
  const voiceScore = (v) => {
    const l = String(v.lang).replace("_", "-"), n = v.name || "";
    let s = 0;
    if (/^(zh-CN|cmn-CN|zh-Hans)/i.test(l) || /\bCN\b|大陆|普通话|Mandarin/i.test(n)) s += 100; else if (/^zh$/i.test(l)) s += 40;
    if (/HK|yue|Cantonese|粤|广东|Hong ?Kong|Sin-?ji|Hiu/i.test(l + " " + n)) s -= 300;
    if (/TW|Taiwan|台湾|Hant/i.test(l + " " + n)) s -= 60;
    if (/Natural|Neural|Online|Xiaoxiao|Yunxi|Xiaoyi|Yunyang|Xiaohan|Xiaochen|Xiaomo|Yunjian/i.test(n)) s += 60;
    if (/Google/i.test(n)) s += 40;
    if (/Ting-?Ting|Lili|Li-?mu|Huihui|Yaoyao|Kangkang/i.test(n)) s += 25;
    if (!v.localService) s += 8;
    return s;
  };
  const rankedVoices = () => zhVoices().sort((a, b) => voiceScore(b) - voiceScore(a));
  const findVoice = () => {
    if (!hasTTS) return null; const pick = S.ui && S.ui.voice, all = rankedVoices();
    return (pick && all.find((v) => v.name === pick)) || all[0] || null;
  };
  const voiceReady = () => new Promise((res) => {
    if (!hasTTS) return res(false);
    zhVoice = findVoice();
    if (zhVoice) return res(true);
    const t = setTimeout(() => res(!!(zhVoice = findVoice())), 1500);
    speechSynthesis.addEventListener("voiceschanged", () => { zhVoice = findVoice(); if (zhVoice) { clearTimeout(t); res(true); } }, { once: true });
  });
  // Kiểu giọng: web chọn giọng nam/nữ có sẵn trên máy rồi chỉnh cao độ và nhịp để ra các sắc thái khác nhau
  const MALE_RX = /Yunxi|Yunyang|Yunjian|Yunhao|Yunze|Yunfeng|Kangkang|Zhiwei|Danny|Male|\bMan\b|男/i;
  const genderOf = (v) => (MALE_RX.test(v.name) ? "m" : "f");
  const VSTYLES = [
    { id: "ai-nu", name: "Giọng AI nữ (Xiaoxiao)", note: "Thu sẵn, giống nhau trên mọi máy", ai: "f", g: "", pitch: 1, rate: 1 },
    { id: "ai-nam", name: "Giọng AI nam (Yunxi)", note: "Thu sẵn, giống nhau trên mọi máy", ai: "m", g: "", pitch: 1, rate: 1 },
    { id: "tuynhien", name: "Giọng tự nhiên nhất", note: "Giọng tốt nhất trên máy bạn", g: "", pitch: 1, rate: 1 },
    { id: "nu-ro", name: "Nữ rõ ràng", note: "Cô giáo, dễ nghe", g: "f", pitch: 1, rate: 1 },
    { id: "nu-diu", name: "Nữ dịu dàng", note: "Nhẹ nhàng, chậm rãi", g: "f", vi: 1, pitch: 1.1, rate: 0.93 },
    { id: "nu-tre", name: "Nữ trẻ trung", note: "Tươi sáng, nhanh nhẹn", g: "f", vi: 2, pitch: 1.3, rate: 1.05 },
    { id: "nam-ro", name: "Nam rõ ràng", note: "Thầy giáo, dễ nghe", g: "m", pitch: 1, rate: 1 },
    { id: "nam-tram", name: "Nam trầm ấm", note: "Giọng trầm, ấm áp", g: "m", vi: 1, pitch: 0.75, rate: 0.93 },
    { id: "nam-nghiem", name: "Nam nghiêm túc", note: "Chắc chắn, dứt khoát", g: "m", pitch: 0.88, rate: 0.9 },
    { id: "nam-tre", name: "Nam trẻ trung", note: "Năng động, tươi vui", g: "m", vi: 2, pitch: 1.15, rate: 1.04 },
  ];
  const curStyle = () => VSTYLES.find((x) => x.id === (S.ui && S.ui.vStyle)) || null;
  // Chọn giọng theo kiểu: ưu tiên đúng giới tính; không có thì dùng giọng khác và hạ/nâng cao độ để mô phỏng
  const styleVoice = (st) => {
    const all = rankedVoices(); if (!st || !st.g) return all[0] || null;
    // Mỗi kiểu ưu tiên một giọng khác nhau trong cùng giới tính (nếu máy có nhiều giọng), để nghe khác nhau thật sự
    const hit = all.filter((v) => genderOf(v) === st.g), other = all.filter((v) => genderOf(v) !== st.g); return { v: hit[st.vi || 0] || hit[0] || other[0] || null, real: !!hit[0], n: hit.length };
  };
  // Tốc độ do người dùng chọn (0.25 đến 2), mặc định 0.75 cho dễ nghe khi học
  const ttsRate = () => { const r = S.ui && S.ui.ttsRate, b = r >= 0.1 && r <= 10 ? r : 0.75; return Math.min(10, b * (window.TTS_MUL > 0 ? window.TTS_MUL : 1)); };   // TTS_MUL: nhân tốc độ tạm thời (Gõ câu/Học đặt)
  // Chia văn bản dài thành các đoạn ngắn theo dấu câu để trình duyệt không bị ngắt giữa chừng
  const chunks = (text) => String(text).split(/(?<=[。！？!?；;\n])/).map((s) => s.trim()).filter(Boolean).flatMap((s) => (s.length > 70 ? s.match(/.{1,60}/g) : [s]));
  const utter = (text, rate) => {
    const u = new SpeechSynthesisUtterance(text); u.lang = "zh-CN";
    const st = curStyle(); let v = null, sv = null;
    if (st && st.g) { sv = styleVoice(st); v = sv && sv.v; } else if (st && !st.ai) v = rankedVoices()[0] || null; else v = zhVoice || findVoice();
    if (v) { u.voice = v; u.lang = v.lang; }
    let pitch = st ? st.pitch : 1; if (st && st.g && sv && !sv.real) pitch = st.g === "m" ? Math.min(pitch, 0.7) : pitch;   // không có giọng đúng giới tính: hạ cao độ để gần giống
    u.rate = Math.min(10, Math.max(0.1, rate * (st ? st.rate : 1))); u.pitch = Math.min(2, Math.max(0, pitch)); u.volume = 1; return u;
  };
  // Giọng AI thu sẵn (file mp3 trong thư mục audio/, tra theo từ trong AUDIO_IDX): nghe giống nhau trên mọi thiết bị
  let curAudio = null;
  const aiKind = () => { const st = curStyle(); return st ? (st.ai || "") : (window.AUDIO_IDX && Object.keys(window.AUDIO_IDX).length ? "f" : ""); };
  const aiId = (text) => (window.AUDIO_IDX && window.AUDIO_IDX[String(text).trim()]) || 0;
  // File thu sẵn ở tốc độ mặc định (0.75): chỉ khi người học đổi tốc độ mới chỉnh playbackRate, nên mặc định nghe nguyên bản, không bị giật
  const AI_BASE = 0.75;
  let runTok = 0, ttsTok = 0, spkTimer = 0, spkAt = 0, lastText = "";
  // Dùng chung MỘT thẻ audio và "mở khóa" ở lần chạm đầu tiên: điện thoại (nhất là iPhone) chỉ cho phát tiếng khi thẻ đã được người dùng chạm mở, nên các câu tự đọc sau đó vẫn có tiếng
  let shared = null;
  const sharedAudio = () => shared || (shared = new Audio());
  const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  // Mở khóa lại ở mỗi lần chạm/bấm cho tới khi chắc chắn thành công (lần đầu có thể bị trình duyệt chặn, ví dụ Safari không tính pointerdown), để các từ tự đọc (Bingo, nghe) luôn có tiếng
  let unlocked = false;
  const unlock = () => { if (unlocked) return; try { const a = sharedAudio(); if (curAudio === a && !a.paused) { unlocked = true; return; } a.src = SILENT; const p = a.play(); if (p && p.then) p.then(() => { unlocked = true; if (a.src === SILENT) a.pause(); }).catch(() => {}); else unlocked = true; if (hasTTS) speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) {} };
  ["pointerdown", "touchend", "click", "keydown"].forEach((ev) => document.addEventListener(ev, unlock, { capture: true, passive: true }));
  // Âm thanh được gộp thành các file lớn (mỗi file 100 câu) để đăng lên mạng nhanh: tải file gộp một lần rồi cắt ra từng câu. Không tải được thì rơi về file mp3 lẻ.
  // Địa chỉ gốc âm thanh cấu hình được (window.AUDIO_BASE trong js/config.js): có thì thử kho đó trước, lỗi thì quay về đường dẫn cũ trên chính web; rỗng thì giữ nguyên như trước
  const audioBase = () => { const b = String(window.AUDIO_BASE || "").trim(); return b ? b.replace(/\/*$/, "/") : ""; };
  const mediaUrl = (p) => { const b = audioBase(); return b && p && !/^([a-z]+:|\/\/)/i.test(p) ? b + p : p; };
  // Tạo Audio phát đường dẫn tương đối p: thử kho ngoài trước, lỗi thì tự phát lại bằng đường dẫn cũ (sự kiện lỗi đầu tiên bị chặn để nơi gọi không báo lỗi sớm)
  function newAudio(p) {
    const a = new Audio(), u = mediaUrl(p);
    if (u !== p) a.addEventListener("error", (e) => { if (a._fb) return; a._fb = 1; e.stopImmediatePropagation(); a.src = p; a.play().catch(() => {}); });
    a.src = u; return a;
  }
  // Thẻ <audio> có sẵn trong trang (data-fb = đường dẫn cũ): hỏng thì đổi sang đường dẫn cũ, người học đã bấm phát thì phát tiếp
  document.addEventListener("play", (e) => { if (e.target && e.target.tagName === "AUDIO") e.target._pl = 1; }, true);
  document.addEventListener("error", (e) => { const a = e.target; if (!a || a.tagName !== "AUDIO" || !a.dataset || !a.dataset.fb || a._fb) return; a._fb = 1; a.src = a.dataset.fb; if (a._pl) a.play().catch(() => {}); }, true);
  const packs = {}, clips = {}, deadPk = new Set();
  const fetchBin = (p) => { const f = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error("pack"); return r.arrayBuffer(); }); const u = mediaUrl(p); return u === p ? f(p) : f(u).catch(() => f(p)); };
  const parsePack = (buf) => { const dv = new DataView(buf), n = dv.getUint32(0, true), out = {}; if (4 + n * 8 > buf.byteLength) throw new Error("pack"); let off = 4 + n * 8; for (let i = 0; i < n; i++) { const cid = dv.getUint32(4 + i * 8, true), len = dv.getUint32(8 + i * 8, true); out[cid] = new Blob([buf.slice(off, off + len)], { type: "audio/mpeg" }); off += len; } return out; };
  // Giới hạn số gói âm thanh giữ trong bộ nhớ (mỗi gói ~600KB). Trước đây mọi gói đã tải (kèm 2 gói kế bên) được giữ mãi:
  // học một bài dài trên iPhone dồn hàng trăm MB, Safari hết bộ nhớ và tự tắt ra màn hình chính. Giờ chỉ giữ các gói dùng gần nhất.
  const MOBILE = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  const MAXPK = MOBILE ? 8 : 24, pkUse = [], pkClips = {};
  function touchPk(pk) {
    const i = pkUse.indexOf(pk); if (i >= 0) pkUse.splice(i, 1); pkUse.push(pk);
    while (pkUse.length > MAXPK) {
      const old = pkUse.shift(); delete packs[old]; delete packs["x" + old];
      (pkClips[old] || []).forEach((ck) => { const u = clips[ck]; if (!u || (curAudio && curAudio.src === u)) return; try { URL.revokeObjectURL(u); } catch (e) {} delete clips[ck]; });
      delete pkClips[old];
    }
  }
  function clipUrl(k, id) {
    const key = k + id, pk = k + Math.floor(id / 100); if (clips[key]) { touchPk(pk); return Promise.resolve(clips[key]); }
    // gói không có trên kho (ví dụ giọng nam mới thu một phần): nhớ lại để lần sau chuyển ngay sang giọng nữ, không phải chờ tải hỏng lần nữa
    if (deadPk.has(pk)) return Promise.reject(new Error("pack"));
    if (!packs[pk]) packs[pk] = fetchBin(`audiopack/${k}/${Math.floor(id / 100)}.bin`).then(parsePack).catch((e) => { delete packs[pk]; if (e && e.message === "pack") deadPk.add(pk); throw e; });
    // tải sẵn gói kế bên (câu gần id thường học cùng lúc) để lần bấm sau phát ngay, không bị trễ
    const nb = Math.floor(id / 100); (MOBILE ? [nb + 1] : [nb + 1, nb - 1]).forEach((n) => { const p2 = k + n; if (n >= 0 && !packs[p2] && !packs["x" + p2]) { packs["x" + p2] = 1; setTimeout(() => { if (!packs[p2]) { touchPk(p2); packs[p2] = fetchBin(`audiopack/${k}/${n}.bin`).then(parsePack).catch(() => { delete packs[p2]; delete packs["x" + p2]; return {}; }); } }, 1500); } });
    touchPk(pk);
    return packs[pk].then((m) => { if (!m[id]) throw new Error("clip"); if (clips[key]) return clips[key]; (pkClips[pk] || (pkClips[pk] = [])).push(key); return (clips[key] = URL.createObjectURL(m[id])); });
  }
  let seqBusy = false;
  function stopAudio() { runTok++; ttsTok++; seqBusy = false; if (curAudio) { try { curAudio.pause(); } catch (e) {} curAudio = null; } }
  // Đọc bằng giọng máy cho chắc: giữ tham chiếu câu đọc (Chrome hay "nuốt" câu bị dọn rác), gọi resume() (Chrome trên Mac đôi khi kẹt ở trạng thái tạm dừng),
  // và nếu sau 1,5 giây máy vẫn chưa bắt đầu đọc thì hủy rồi đọc lại một lần.
  const keepU = [];
  function sayParts(parts, onLast, retry) {
    const tok = ++ttsTok; let started = false;
    try { speechSynthesis.resume(); } catch (e) {}
    parts.forEach((p, j) => {
      const u = utter(p, ttsRate()); keepU.push(u); if (keepU.length > 30) keepU.shift();
      u.onstart = () => { started = true; };
      if (j === parts.length - 1 && onLast) { let fired = false; u.onend = u.onerror = () => { if (!fired) { fired = true; onLast(); } }; }
      speechSynthesis.speak(u);
    });
    if (!retry) setTimeout(() => {
      if (tok !== ttsTok || started || speechSynthesis.speaking) return;
      try { speechSynthesis.cancel(); } catch (e) {}
      setTimeout(() => { if (tok === ttsTok) sayParts(parts, onLast, true); }, 60);
    }, 1500);
  }
  function viaTTS(text, done) {
    if (!hasTTS) { done(); return; }
    if (!zhVoice) zhVoice = findVoice();
    const parts = chunks(text);
    setTimeout(() => sayParts(parts, done), 70);
  }
  // Phát lần lượt các câu: câu nào có file thu sẵn thì phát file, câu nào chưa có thì đọc bằng giọng máy
  // Câu dài nhiều câu nhỏ (…人。你呢？): đọc từng câu riêng bằng file đã thu, để chữ cuối mỗi câu giữ đúng thanh điệu thay vì bị đọc lướt ở giữa đoạn
  const splitSent = (s) => (String(s).match(/[^。！？!?]+[。！？!?]?/g) || []).map((x) => x.trim()).filter((x) => /[一-鿿]/.test(x));
  const expandLines = (lines) => lines.flatMap((l) => { const ps = splitSent(l); return ps.length > 1 && ps.every((x) => aiId(x)) ? ps : [l]; });
  function playSeq(lines) {
    lines = expandLines(lines);
    stopAudio(); if (hasTTS) { clearTimeout(spkTimer); speechSynthesis.cancel(); }
    const tok = runTok; let i = 0; seqBusy = true;
    const next = () => {
      if (tok !== runTok) return;
      if (i >= lines.length) { seqBusy = false; return; }
      const text = lines[i++], k = aiKind(), id = k && aiId(text);
      const nu = !id && window.ExtraSents && ExtraSents.mp3 ? ExtraSents.mp3(text) : "";   // câu chủ web tự thêm có mp3 riêng (audionew/)
      if (!id && !nu) { viaTTS(text, next); return; }
      let bad = false, playing = false;
      const fb = () => { if (bad || playing || tok !== runTok) return; bad = true; const a = curAudio; curAudio = null; if (a) { try { a.onended = a.onerror = a.onplaying = null; a.pause(); } catch (e) {} } viaTTS(text, next); };
      // tải file thu sẵn quá lâu (mạng chậm, gói chưa về) thì đọc bằng giọng máy luôn, không để người học bấm mà không nghe gì
      setTimeout(() => { if (!playing) fb(); }, 3500);
      const go = (src) => {
        if (tok !== runTok || bad) return;
        const a = sharedAudio(); a.onended = a.onerror = null; a.onplaying = () => { playing = true; }; a.src = src; a.defaultPlaybackRate = a.playbackRate = Math.min(4, Math.max(0.3, ttsRate() / AI_BASE));
        a.preservesPitch = true; a.mozPreservesPitch = true; a.webkitPreservesPitch = true;
        curAudio = a; a.onended = next; a.onerror = fb; a.play().catch(fb);
      };
      // câu ví dụ chỉ có giọng nữ: giọng nam không có file thì dùng giọng nữ
      if (nu) { go(mediaUrl(nu)); return; }
      clipUrl(k, id).then(go, () => (k === "m" ? clipUrl("f", id).then(go, () => go(mediaUrl(`audio/f/${id}.mp3`))) : go(mediaUrl(`audio/${k}/${id}.mp3`))));   // mp3 lẻ cũng đọc từ AUDIO_BASE (R2); rỗng thì từ chính web
    };
    next();
  }
  // Đang đọc? (file thu sẵn, giọng máy hoặc đang chờ phát)
  const speaking = () => seqBusy || (hasTTS && (speechSynthesis.speaking || speechSynthesis.pending)) || !!spkTimer && Date.now() - spkAt < 400;
  // Hiện nút "Tiếp tục" ngay (không phải chờ đọc xong); người học tự bấm khi muốn, không tự chuyển câu
  function proceed(root, next, label) {
    const t0 = Date.now();
    const tick = () => {
      if (!root || !root.isConnected) return;
      if (Date.now() - t0 < 350) { setTimeout(tick, 100); return; }
      root.querySelectorAll(".proceed").forEach((x) => x.remove());
      const b = document.createElement("button"); b.className = "primary big proceed"; b.textContent = label || "Tiếp tục ›";
      b.onclick = () => { b.remove(); stopSpeak(); next(); };   // đã bấm qua câu mới thì không đọc tiếp câu cũ
      root.appendChild(b);
      try { b.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {}
    };
    tick();
  }
  // Phím tắt trên máy tính: Enter = nút Tiếp tục; A, B, C, D… = chọn đáp án tương ứng; trò nối cặp: phím số chọn ô cột trái, phím chữ chọn ô cột phải (nhấn lại để bỏ chọn)
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) { if (e.key !== "Enter") return; }
    if (document.querySelector(".sheet-bg, .modal, .gh-bg")) return;
    const vis = (el) => el.offsetParent !== null || el.getClientRects().length > 0;
    if (e.key === "Enter") { const b = [...document.querySelectorAll(".proceed")].find(vis); if (b) { e.preventDefault(); b.click(); } return; }
    if (t && t.tagName === "INPUT") return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : "";
    if (!k) return;
    const prs = document.querySelector(".pairs .pbtn") ? [...document.querySelectorAll(".pairs .pbtn")] : null;
    if (prs && vis(prs[0])) {
      const L = prs.filter((b) => b.classList.contains("l")), R = prs.filter((b) => b.classList.contains("r"));
      const b = /[1-9]/.test(k) ? L[+k - 1] : /[a-z]/.test(k) ? R[k.charCodeAt(0) - 97] : null;
      if (b && !b.disabled && !b.classList.contains("done")) { e.preventDefault(); b.click(); }
      return;
    }
    if (/[a-h]/.test(k)) {
      const os = [...document.querySelectorAll(".opts > .opt")].filter(vis), b = os[k.charCodeAt(0) - 97];
      if (b && !b.disabled) { e.preventDefault(); b.click(); }
    }
  });
  const hasAI = (text) => !!(aiKind() && aiId(text));
  // Tải sẵn file thu sẵn của các câu/từ sắp đọc để lần bấm phát ngay, không bị trễ
  function preload(texts) { const k = aiKind(); if (!k) return; texts.forEach((t) => { const id = aiId(t); if (id) clipUrl(k, id).catch(() => {}); }); }
  function speak(text) { if (!text) return; lastText = String(text); if (hasAI(text)) { playSeq([String(text)]); return; } speakTTS(text); }
  let hintAt = 0;
  const noVoiceHint = () => { if (Date.now() - hintAt < 15000) return; hintAt = Date.now(); try { window.AppKit && AppKit.toast("Câu này chưa có giọng đọc thu sẵn và máy bạn không có giọng tiếng Trung. Vào Cá nhân, mục Giọng đọc để chọn giọng AI, hoặc cài giọng Trung cho máy.", null, 7000); } catch (e) {} };
  function speakTTS(text) {
    if (!text) return;
    if (!hasTTS) { noVoiceHint(); return; }
    lastText = String(text);
    if (!zhVoice) zhVoice = findVoice();
    if (!zhVoice && !rankedVoices().length) setTimeout(() => { if (!speechSynthesis.speaking) noVoiceHint(); }, 900);
    stopAudio(); clearTimeout(spkTimer); speechSynthesis.cancel();
    const parts = chunks(text);
    // Chờ một nhịp sau khi hủy để Chrome không nuốt mất câu mới
    spkAt = Date.now(); spkTimer = setTimeout(() => sayParts(parts), 70);
  }
  // Đọc liên tiếp nhiều câu (nghe cả bài). Gọi lại hoặc speak() sẽ dừng bài đang đọc.
  function speakQueue(lines) {
    if (lines.some(hasAI)) { playSeq(lines.map(String)); return; }
    if (!hasTTS) return;
    if (!zhVoice) zhVoice = findVoice();
    stopAudio(); clearTimeout(spkTimer); speechSynthesis.cancel();
    spkTimer = setTimeout(() => sayParts(lines.flatMap(chunks)), 70);
  }
  // Cho giao diện chọn giọng
  const voiceQuality = (v) => (/Natural|Neural|Online|Xiaoxiao|Yunxi|Xiaoyi|Yunyang|Xiaohan|Xiaochen|Xiaomo|Yunjian/i.test(v.name) ? "Tự nhiên" : /Google/i.test(v.name) ? "Google" : "Thường");
  const voiceInfo = () => ({ styles: styleList(), style: (curStyle() || {}).id || "", has: hasTTS, list: rankedVoices().map((v) => ({ name: v.name, lang: v.lang, q: voiceQuality(v) })), cur: (zhVoice || findVoice() || {}).name || "", rate: ttsRate() });
  const setVoice = (name) => { S.ui.voice = name || ""; S.ui.vStyle = "tuychinh"; zhVoice = findVoice(); save(); };
  const setVStyle = (id) => { S.ui.vStyle = id; if (id !== "tuychinh") S.ui.voice = ""; zhVoice = findVoice(); save(); };
  const styleList = () => VSTYLES.map((x) => {
    if (x.ai) return { id: x.id, name: x.name, note: x.note, real: true, voice: (x.ai === "f" ? "Xiaoxiao" : "Yunxi") + " (AI)", count: window.AUDIO_IDX ? Object.keys(window.AUDIO_IDX).length : 0 }; const sv = x.g ? styleVoice(x) : null; return { id: x.id, name: x.name, note: x.note, real: x.g ? !!(sv && sv.real) : true, voice: x.g ? ((sv && sv.v) || {}).name || "" : ((rankedVoices()[0]) || {}).name || "" }; });
  const setTtsRate = (r) => { S.ui.ttsRate = r; save(); };  const stopSpeak = () => { stopAudio(); if (hasTTS) { clearTimeout(spkTimer); speechSynthesis.cancel(); } };
  // Chế độ dạy học (chỉ tài khoản chủ): các trò và đề thi không tính thời gian
  const teach = () => typeof Cloud !== "undefined" && Cloud.perk === "owner" && !!S.ui.teach;
  const setTeach = (v) => { S.ui.teach = !!v; save(); };
  let ac;
  function sfx(ok) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = ok ? 660 : 180;
      g.gain.setValueAtTime(0.08, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + (ok ? 0.15 : 0.3));
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.3);
    } catch (e) {}
  }

  return {
    setScope, setDiff, dpick, diff, DIFF_MUL, DIFF_NAME, noPy, knownExamples, preload, hasAI, speaking, proceed, teach, setTeach, S, save, shuffle, fresh, norm, shortVi, tone, level, ensureLevel, pool, poolFor, distractors, init,
    TRACKS, visibleTracks, levelLabel, unitCount, units, hasCurr, theme, toggleTheme, applyTheme,
    streakInfo, restoreStreak, PLEDGES, pledgeInfo, setPledge, clearPledge, RESTORE_GOLD, weekInfo, weekStr, quests, monthInfo, qLabel, QREWARD, boostLeft, coins, addCoins, spendCoins, inv, itemCount, addItem, useItem, goldBoostLeft, weekQuests, WQ, achievements, nick, setNick, rankTitle, exportData, mergeRemote, onSave, dayStr, segment, sentences, speakQueue, stopSpeak, lastSpoken: () => lastText, voiceInfo, setVoice, setVStyle, setTtsRate,
    readingSents, unitItems, audioUrl, mediaUrl, newAudio, audioPage, dueWords, dueCount, shuffleSeed,
    daily, record, finish, starsOf, mistakeWords, mastered, rank, reset, speak, sfx, voiceReady, hasVoice: () => !!zhVoice,
  };
})();
