// Từ điển Hán Việt: tra chữ Hán, pinyin (có hoặc không dấu), Hán Việt hoặc nghĩa tiếng Việt trong kho từ HSK 1 đến 7 có sẵn của web.
// Mỗi từ có: nghĩa, loại từ, Hán Việt, nhiều câu ví dụ có nghe (gom từ bài khóa, ngữ pháp, hội thoại, thành ngữ), ghi chú ngữ pháp,
// đồng nghĩa và trái nghĩa, cụm từ thường gặp (suy từ chính các câu ví dụ), cấu tạo chữ và họ từ. Khối nào không có dữ liệu thì ẩn. Không cần máy chủ.
const Dict = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const strip = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase();
  const HAN = /[㐀-鿿]/;
  const SPLIT = /[，。？！、；：“”‘’（）()…—,.?!;:"'《》\s]+/;
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  let tab = "vocab", dayOff = 0, mic = null, micLang = "zh-CN", ALL = null, building = null, q = "", cur = null, timer = 0, hits = [], SENT = null, IDX = null, ZMAP = null, GLOSS = null;

  // Cặp trái nghĩa và đồng nghĩa phổ biến; chỉ hiện khi cả hai từ có trong kho từ.
  const pairs = (s) => s.split(/\s+/).map((p) => p.split("/"));
  const ANT = pairs("大/小 多/少 高/低 高/矮 长/短 快/慢 早/晚 新/旧 冷/热 远/近 贵/便宜 好/坏 开/关 来/去 上/下 前/后 左/右 里/外 买/卖 借/还 进/出 男/女 年轻/老 胖/瘦 黑/白 轻/重 深/浅 宽/窄 粗/细 厚/薄 干/湿 真/假 对/错 爱/恨 喜欢/讨厌 高兴/难过 快乐/痛苦 成功/失败 胜利/失败 安全/危险 容易/难 简单/复杂 方便/麻烦 干净/脏 聪明/笨 热情/冷淡 满意/失望 同意/反对 赞成/反对 接受/拒绝 出发/到达 出口/入口 开始/结束 提高/降低 增加/减少 上升/下降 输/赢 富/穷 强/弱 美/丑 明/暗 甜/苦 软/硬 松/紧 忙/闲 饱/饿 醒/睡 笑/哭 站/坐 推/拉 先/后 内/外 正/反 夏/冬 白天/晚上 晴/阴 整体/部分 优点/缺点 好处/坏处 过去/未来 开心/伤心 积极/消极 主动/被动 直接/间接 公开/秘密 前面/后面 上面/下面 里面/外面 左边/右边 东/西 南/北 起床/睡觉 上班/下班 上课/下课 打开/关闭 打开/关上 出去/进来 昨天/明天 今年/去年");
  const SYN = pairs("喜欢/爱 漂亮/美丽 漂亮/好看 美丽/好看 高兴/快乐 高兴/开心 快乐/开心 看见/看到 听见/听到 非常/特别 非常/十分 马上/立刻 马上/立即 立刻/立即 经常/常常 总是/老是 一起/一块儿 一共/总共 突然/忽然 大约/大概 也许/可能 也许/或许 但是/可是 但是/不过 可是/不过 因为/由于 所以/因此 如果/假如 如果/要是 虽然/尽管 孩子/小孩 爸爸/父亲 妈妈/母亲 老师/教师 医生/大夫 帮助/帮忙 打算/计划 觉得/认为 生气/发火 许多/很多 价格/价钱 办法/方法 感谢/谢谢 寻找/找 询问/问 购买/买 居住/住 观看/看 刚/刚刚 努力/勤奋 为了/为 有时/有时候 以前/从前 现在/目前 著名/有名 害怕/怕 惊讶/吃惊");
  const link = (list) => { const m = new Map(); list.forEach(([a, b]) => { if (!m.has(a)) m.set(a, new Set()); if (!m.has(b)) m.set(b, new Set()); m.get(a).add(b); m.get(b).add(a); }); return m; };
  const ANTM = link(ANT), SYNM = link(SYN);

  // Dữ liệu bổ sung từ sổ từ vựng của bạn (data/dictx.js, nạp khi mở Từ điển): cụm thường gặp có nghĩa, ghi chú, đồng/trái nghĩa, từ dễ nhầm.
  let XP = null, XOK = false;
  const X = (z) => (window.DICTX && DICTX[z]) || null;
  function mergeX() {
    if (XOK || !window.DICTX) return; XOK = true;
    const add = (m, a, b) => { if (!m.has(a)) m.set(a, new Set()); m.get(a).add(b); };
    Object.entries(DICTX).forEach(([z, e]) => { (e.s || []).forEach((t) => { add(SYNM, z, t); add(SYNM, t, z); }); (e.a || []).forEach((t) => { add(ANTM, z, t); add(ANTM, t, z); }); });
  }
  function loadX() {
    if (window.DICTX) { mergeX(); return Promise.resolve(); }
    if (!XP) XP = new Promise((res) => { const s = document.createElement("script"); s.src = "data/dictx.js?v=1"; s.onload = () => { mergeX(); res(); }; s.onerror = () => res(); document.head.appendChild(s); });
    return XP;
  }
  // Dữ liệu soạn tay theo cấp (data/dictp<cấp>.js, nạp khi cần): nghĩa tiếng Trung, cách dùng/vị trí trong câu, so sánh từ gần nghĩa, cụm từ có ví dụ.
  const PP = {};
  const P = (z) => (window.DICTP && DICTP[z]) || null;
  function loadP(lv) {
    lv = +lv || 0; if (!lv || lv > 7) return Promise.resolve();
    if (!PP[lv]) PP[lv] = new Promise((res) => { const s = document.createElement("script"); s.src = `data/dictp${lv}.js?v=20261122h21`; s.onload = () => res(); s.onerror = () => res(); document.head.appendChild(s); });
    return PP[lv];
  }
  // ---------- Kho mở rộng CVDICT: ~122.000 từ có nghĩa tiếng Việt (Phong Phan, CC BY-SA 4.0, dịch từ CC-CEDICT) ----------
  // Chia sẵn thành nhiều file nhỏ trong data/cvd: c<n>.js theo chữ Hán đầu, p_<âm>.js theo âm tiết pinyin đầu. Chỉ tải phần cần cho từ đang tra.
  const CVV = "20261121dd1", CVL = {}, CVSEEN = new Set(), CVX = new Map(), TMAP = new Map();
  let BASE = 0, HVC = null, cvBusy = 0, TP = null;
  function cvFile(name) {
    if (!CVL[name]) CVL[name] = new Promise((res) => { const s = document.createElement("script"); s.src = `data/cvd/${name}.js?v=${CVV}`; s.onload = () => res(true); s.onerror = () => { delete CVL[name]; res(false); }; document.head.appendChild(s); });
    return CVL[name];
  }
  // Âm Hán Việt cho từ mở rộng: ghép âm của từng chữ, lấy từ các từ HSK có sẵn
  function hvOf(z) {
    if (!HVC) { HVC = new Map(); for (let i = 0; i < BASE; i++) { const w = ALL[i].w, cs = [...w.z], hs = String(w.h || "").trim().split(/\s+/); if (w.h && cs.length === hs.length) cs.forEach((c, k) => { if (!HVC.has(c)) HVC.set(c, hs[k].toUpperCase()); }); } }
    const a = [...z].map((c) => HVC.get(c)); return a.length && a.every(Boolean) ? a.join(" ") : "";
  }
  function cvAdd(rows) {
    let n = 0;
    for (const [z, tr, p, d, sy] of rows || []) {
      const key = z + "|" + p; if (CVSEEN.has(key)) continue; CVSEEN.add(key);
      const senses = String(d).split("/").map((t) => t.trim()).filter(Boolean);
      const syn = String(sy || "").split("|").filter(Boolean).map((t) => { const [a, b] = t.split("~"); return { z: a, s: b || "" }; });
      const old = ZMAP.get(z);
      if (old && !old.w.cv) { const a = CVX.get(z) || []; a.push({ p, senses }); CVX.set(z, a); if (tr && !old.w.tr) old.w.tr = tr; if (syn.length && !old.w.syn) old.w.syn = syn; continue; }
      const w = { k: key, z, tr, p, v: senses.join("; "), sv: senses[0] || "", senses, syn, t: "", h: hvOf(z), e: "", ep: "", ev: "", lvl: 9, cv: 1 };
      const x = { w, py: strip(p).replace(/[\s'·\-]/g, ""), hv: strip(w.h), vi: strip(w.v) };
      ALL.push(x); if (!old) ZMAP.set(z, x); if (tr && !TMAP.has(tr)) TMAP.set(tr, x); n++;
    }
    return n;
  }
  // Tải các phần CVDICT cần cho câu tra; trả về true nếu có thêm từ mới
  async function cvNeed(raw) {
    raw = String(raw || "").trim(); if (!raw || !ALL) return false;
    const names = new Set();
    if (HAN.test(raw)) [...raw].filter((c) => HAN.test(c)).slice(0, 8).forEach((c) => names.add("c" + (c.codePointAt(0) % 128)));
    else {
      if (!window.CVD || !CVD.keys) await cvFile("idx");
      const keys = (window.CVD && CVD.keys) || [], nsp = strip(raw).replace(/[^a-z]/g, "");
      if (nsp) { let ks = keys.filter((k) => nsp.startsWith(k) && (k.length > 1 || nsp.length === 1)); if (!ks.length) ks = keys.filter((k) => k.startsWith(nsp)).slice(0, 4); ks.slice(-3).forEach((k) => names.add("p_" + k)); }
    }
    let n = 0; cvBusy++;
    try { for (const nm of names) {
      const ok = await cvFile(nm); if (!ok || !window.CVD) continue;
      const m = nm.startsWith("p_") ? CVD.p[nm.slice(2)] : CVD.c[+nm.slice(1)];
      if (m && !m._in) { n += cvAdd(m); m._in = 1; }
    } } finally { cvBusy--; }
    return n > 0;
  }
  // Pinyin cho câu ví dụ soạn tay: ghép pinyin từng từ trong kho (có biến điệu 一, 不)
  const TONE = { "ā": 1, "á": 2, "ǎ": 3, "à": 4, "ē": 1, "é": 2, "ě": 3, "è": 4, "ī": 1, "í": 2, "ǐ": 3, "ì": 4, "ō": 1, "ó": 2, "ǒ": 3, "ò": 4, "ū": 1, "ú": 2, "ǔ": 3, "ù": 4, "ǖ": 1, "ǘ": 2, "ǚ": 3, "ǜ": 4 };
  const toneOf = (py) => { for (const c of String(py)) if (TONE[c]) return TONE[c]; return 5; };
  function autoPy(zh) {
    if (!ZMAP) return "";
    const toks = [];
    String(zh).split(/([，。？！、；：“”‘’…,.?!;:"]+)/).forEach((part) => {
      if (!part) return;
      if (!HAN.test(part)) { toks.push(part); return; }
      let ts = []; try { ts = Core.segment(part); } catch (e) { ts = []; }
      if (ts.join("") !== part) ts = [...part];
      toks.push(...ts);
    });
    const out = [];
    toks.forEach((t) => {
      const y = ZMAP.get(t);
      if (y && y.w.p) { out.push({ t, p: String(y.w.p).replace(/\s+/g, "") }); return; }
      if (!HAN.test(t)) { out.push({ t, p: t, punct: true }); return; }
      [...t].forEach((ch) => { const c = ZMAP.get(ch); out.push({ t: ch, p: c ? String(c.w.p).split(/[;,/ ]/)[0] : ch }); });
    });
    out.forEach((o, i) => {
      const nx = out[i + 1]; if (!nx || nx.punct) return; const nt = toneOf(nx.p);
      if (o.t === "不" && nt === 4) o.p = "bú";
      if (o.t === "一" && !/^[零一二三四五六七八九十百千万]/.test(nx.t)) o.p = nt === 4 || nt === 5 ? "yí" : "yì";
    });
    const s = out.map((o) => (o.punct ? o.p.replace(/[，、]/g, ",").replace(/[。]/g, ".").replace(/[？]/g, "?").replace(/[！]/g, "!").replace(/[；]/g, ";").replace(/[：]/g, ":").replace(/[“”"]/g, "\"").replace(/…/g, "...") : o.p)).join(" ").replace(/\s+([,.?!;:])/g, "$1").replace(/\s+/g, " ").trim();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const exLine = (zh, vi, z, py) => `<div class="dex dex-s"><button type="button" class="dsay" data-act="dict-say" data-v="${esc(zh)}" aria-label="Nghe câu ví dụ">${ic("volume-2")}</button><div><div class="zh">${z ? mark(zh, z) : esc(zh)}</div><small class="dep">${esc(py || autoPy(zh))}</small>${vi ? `<div class="dev">${esc(vi)}</div>` : ""}</div></div>`;
  function build() {
    if (ALL) return Promise.resolve(ALL);
    if (!building) building = Promise.all([1, 2, 3, 4, 5, 6, 7].map((n) => Core.ensureLevel(n))).then((ls) => {
      ALL = [].concat(...ls).map((w) => ({ w, py: strip(w.p).replace(/[\s'·\-]/g, ""), hv: strip(w.h), vi: strip(w.v) }));
      ZMAP = new Map(); ALL.forEach((x) => { if (!ZMAP.has(x.w.z)) ZMAP.set(x.w.z, x); }); BASE = ALL.length;
      return ALL;
    });
    return building;
  }
  function search(raw) {
    raw = raw.trim(); if (!raw || !ALL) return [];
    const n = strip(raw).replace(/\s+/g, " ").trim(), nsp = n.replace(/\s/g, ""), han = HAN.test(raw), out = [];
    for (const x of ALL) {
      const z = x.w.z; let s = 0;
      const tz = x.w.tr || "";
      if (han) { if (z === raw || tz === raw) s = 100; else if (z.startsWith(raw)) s = 80 - Math.min(20, z.length - raw.length); else if (z.includes(raw) || (tz && tz.includes(raw))) s = 60; else if (raw.includes(z) && z.length > 1) s = 40; }
      else {
        if (x.py === nsp) s = 90; else if (x.py.startsWith(nsp)) s = 55 - Math.min(20, x.py.length - nsp.length);
        else if (nsp.length > 2 && x.py.includes(nsp)) s = 25;
        if (x.hv === n) s = Math.max(s, 85); else if (x.hv && (x.hv.startsWith(n + " ") || x.hv.includes(" " + n + " ") || x.hv.endsWith(" " + n))) s = Math.max(s, 50);
        if (n.length > 1) { if (x.vi.startsWith(n)) s = Math.max(s, 45); else if (x.vi.includes(n)) s = Math.max(s, 20); }
      }
      if (s) out.push([s - x.w.lvl * 0.1 - z.length * 0.01, x]);
    }
    return out.sort((a, b) => b[0] - a[0]).slice(0, 60).map((r) => r[1]);
  }
  const hist = () => { const u = Core.S.ui; return u.dictHist || (u.dictHist = []); };
  const gl = (x) => String(x.w.sv || x.w.v || "").replace(/^\s*[(（][^)）]*[)）]\s*/, "").split(/[;,(（]/)[0].trim();
  const pk = (x) => `data-act="dict-pick" data-v="${ALL.indexOf(x)}"`;
  const row = (x, on) => `<button type="button" class="drow ${on ? "on" : ""}" ${pk(x)}><b class="zh">${esc(x.w.z)}</b><span class="dr-m"><small>${esc(x.w.p)}</small><em>${esc(x.w.sv || x.w.v)}</em></span><i class="dlv">${x.w.cv ? "Mở rộng" : "HSK " + x.w.lvl}</i></button>`;
  const mark = (s, z) => esc(s).split(esc(z)).join(`<mark>${esc(z)}</mark>`);
  const head = (icon, title, extra) => `<header class="pc-h"><span class="pc-i">${picOr(icon)}</span><h2>${title}</h2>${extra || ""}</header>`;

  // ---------- Kho câu ví dụ: gom từ mọi dữ liệu có sẵn, lập chỉ mục theo từ ----------
  function collect() {
    if (SENT) return;
    SENT = []; const seen = new Set();
    const py = (p) => (Array.isArray(p) ? p.filter(Boolean).join(" ") : String(p || "").replace(/[，。？！、；：“”,.?!;:]/g, "").replace(/\s+/g, " ").trim());
    const add = (zh, vi, p) => { zh = String(zh || "").trim(); if (zh.length < 2 || zh.length > 40 || !vi || seen.has(zh) || !HAN.test(zh)) return; seen.add(zh); SENT.push({ zh, vi: String(vi).trim(), py: cap(py(p)) }); };
    ALL.forEach((x) => add(x.w.e, x.w.ev, x.w.ep));
    try { ((CURR.std && CURR.std.books) || []).forEach((b) => b.lessons.forEach((l) => ((l.r && l.r.texts) || []).forEach((t) => (t.lines || []).forEach((ln) => add(ln.zh, ln.vi, ln.py))))); } catch (e) {}
    try { Object.values(CURR.gd || {}).forEach((d) => (d.ex || []).forEach((e) => add(e[0], e[1], e[2]))); Object.values(CURR.gx || {}).forEach((a) => a.forEach((e) => add(e[0], e[1], e[2]))); } catch (e) {}
    const dlg = (n) => { add(n.npc, n.nv, n.npy); (n.ch || []).forEach((c) => { add(c.zh, c.vi, c.py); if (c.r) add(c.r.zh, c.r.vi, c.r.py); }); };
    try { Object.values(window.KICHU || {}).forEach((s) => (s.nodes || []).forEach(dlg)); (window.KICH || []).forEach((s) => (s.nodes || []).forEach(dlg)); } catch (e) {}
    try { ((window.CY && CY.chengyu) || []).forEach((c) => add(c.ex, c.exv, c.exp)); } catch (e) {}
    try { (window.TOPICS || []).forEach((t) => (t.s || []).forEach((r) => add(r[0], r[1], ""))); } catch (e) {}
    try { (window.TATOEBA || []).forEach(([zh, vs]) => add(zh, (vs || [])[0], "")); } catch (e) {}
    IDX = new Map();
    SENT.forEach((s, i) => {
      const got = new Set();
      for (let L = 1; L <= 6; L++) for (let k = 0; k + L <= s.zh.length; k++) {
        const t = s.zh.substr(k, L);
        if (ZMAP.has(t) && !got.has(t)) { got.add(t); let a = IDX.get(t); if (!a) IDX.set(t, a = []); a.push(i); }
      }
    });
  }
  // Tối đa 5 câu: câu gốc của từ trước, rồi các câu có từ này đứng thành một từ riêng, độ dài vừa phải.
  function examples(x, max = 5) {
    const z = x.w.z, out = [];
    if (x.w.e) out.push({ zh: x.w.e, py: x.w.ep, vi: x.w.ev });
    const ids = IDX.get(z) || (x.w.cv ? SENT.reduce((a, s, i) => { if (a.length < 200 && s.zh.includes(z)) a.push(i); return a; }, []) : []);
    const cand = ids.map((i) => SENT[i]).filter((s) => s.zh !== x.w.e).sort((a, b) => Math.abs(a.zh.length - 12) - Math.abs(b.zh.length - 12)).slice(0, Math.max(120, max * 4))
      .map((s) => ({ s, tok: Core.segment(s.zh).includes(z) ? 1 : 0 })).sort((a, b) => b.tok - a.tok);
    for (const c of cand) { if (out.length >= max) break; out.push(c.s); }
    return out;
  }
  // Cụm từ hay gặp: từ này đứng cạnh một từ HSK khác trong các câu thật (không tính những cụm đã là một từ riêng).
  function colloc(x) {
    const z = x.w.z, cnt = new Map();
    for (const i of (IDX.get(z) || []).slice(0, 400)) for (const chunk of SENT[i].zh.split(SPLIT).filter(Boolean)) {
      const tk = Core.segment(chunk);
      tk.forEach((t, k) => {
        if (t !== z) return;
        [[tk[k + 1], "r"], [tk[k - 1], "l"]].forEach(([nb, side]) => {
          if (!nb || nb === z || !ZMAP.has(nb)) return;
          const nw = ZMAP.get(nb), ph = side === "r" ? z + nb : nb + z;
          if (ZMAP.has(ph) || !/danh từ|động từ|tính từ/i.test(nw.w.t || "")) return;
          const e = cnt.get(ph) || { ph, nw, side, n: 0 }; e.n++; cnt.set(ph, e);
        });
      });
    }
    return [...cnt.values()].sort((a, b) => b.n - a.n || a.nw.w.lvl - b.nw.w.lvl).slice(0, 6);
  }
  // Từ có cùng nghĩa tiếng Việt y hệt trong kho (không tính từ ngữ pháp quá ngắn).
  // Giữ nguyên dấu tiếng Việt khi so (bỏ dấu thì "muối" trùng "mười", "chân" trùng "chăn"); loại các cặp trùng nghĩa dịch nhưng thực ra khác nghĩa
  const gkey = (v) => String(v || "").normalize("NFC").toLowerCase().replace(/\([^)]*\)/g, "").replace(/[\s.]+$/g, "").trim();
  const GBAD = new Set("回到|回去 进去|进来 脚|腿 明星|星星 前年|后年 保护|保安 采访|面试".split(" "));
  function sameGloss(x) {
    if (!GLOSS) { GLOSS = new Map(); ALL.forEach((y) => { const k = gkey(y.w.v); if (k.length >= 4 && !y.w.cv) { let a = GLOSS.get(k); if (!a) GLOSS.set(k, a = []); a.push(y); } }); }
    const k = gkey(x.w.v), a = GLOSS.get(k) || [];
    return a.length > 1 && a.length <= 7 ? a.filter((y) => y !== x && !GBAD.has(x.w.z + "|" + y.w.z) && !GBAD.has(y.w.z + "|" + x.w.z)) : [];
  }
  const chips = (list) => list.map((y) => `<button type="button" class="dchip" ${pk(y)}><b class="zh">${esc(y.w.z)}</b><small>${esc(y.w.p)}</small><em>${esc(gl(y))}</em></button>`).join("");
  const rel = (m, x) => [...(m.get(x.w.z) || [])].map((z) => ZMAP.get(z)).filter(Boolean);

  // Ghi chú: các điểm ngữ pháp của giáo trình có nhắc đến từ này (quy tắc, từ dễ nhầm).
  function notes(x) {
    const z = x.w.z, out = [];
    try {
      for (const [k, d] of Object.entries(CURR.gd || {})) {
        if (out.length >= 2) break;
        if (!((d.f || []).includes(z) || k.includes("“" + z + "”") || (z.length >= 2 && k.includes(z)))) continue;
        const rule = String(d.r || "").split("\n").slice(0, 2).join(" ");
        out.push(`<li><b>${esc((CURR.gvi && CURR.gvi[k]) || k)}</b><span>${esc(rule)}</span>${d.a && d.a.length ? `<small>Dễ nhầm với: <b class="zh">${esc(d.a.join("、"))}</b></small>` : ""}</li>`);
      }
    } catch (e) {}
    const E = X(z) || {}, mine = E.n ? `<li><span>${esc(E.n)}</span></li>` : "", conf = (E.k || []).map((t) => ZMAP.get(t)).filter(Boolean);
    if (mine) out.unshift(mine);
    if (conf.length) out.push(`<li><b>Dễ nhầm với</b><div class="dchips">${chips(conf)}</div></li>`);
    return out.length ? `<section class="pcard tone-peach"><header class="pc-h"><span class="pc-i">${picOr("lightbulb")}</span><h2>Ghi chú</h2></header><ul class="dnotes">${out.join("")}</ul></section>` : "";
  }

  // Lưu từ vào bộ "Từ đã lưu" (cùng bộ với hộp tra nhanh)
  const SAVED = "saved";
  const savedSet = () => { const u = Core.S.ui, v = u.vocab || (u.vocab = {}); v.sets = v.sets || []; let st = v.sets.find((o) => o.id === SAVED); if (!st) { st = { id: SAVED, title: "Từ đã lưu", zs: [], t: Date.now() }; v.sets.unshift(st); } return st; };
  const isSaved = (z) => { try { const v = Core.S.ui.vocab, st = v && v.sets && v.sets.find((o) => o.id === SAVED); return !!(st && st.zs.includes(z)); } catch (e) { return false; } };
  // Nhóm nghĩa theo từ loại: "Động từ / Danh từ" + "học; học tập" thì mỗi từ loại một nghĩa, còn lại gộp chung một nhóm
  function groups(w) {
    if (w.cv) return [["Nghĩa", w.senses]];
    const tags = String(w.t || "").split(/\s*\/\s*/).filter(Boolean), parts = String(w.v || "").split(/\s*;\s*/).filter(Boolean);
    if (tags.length > 1 && tags.length === parts.length) return tags.map((t, k) => [t, [parts[k]]]);
    return [[tags.join(", ") || "Nghĩa", parts.length ? parts : [w.v]]];
  }
  // Đoạn giới thiệu ngắn: từ loại, cấp độ, nghĩa chính, cấu trúc hay gặp, từ dễ nhầm
  function intro(x) {
    const w = x.w, d = P(w.z) || {}, t = String(w.t || "").split(/\s*\/\s*/).filter(Boolean).map((v) => v.toLowerCase()).join(" hoặc ");
    let h = `<b class="zh">${esc(w.z)}</b> (${esc(w.p)}) là ${t ? esc(t) : "từ"} ${w.cv ? "trong từ điển mở rộng" : "thuộc HSK " + w.lvl}, nghĩa chính là “${esc(gl(x))}”.`;
    if ((d.g || []).length) h += ` Hay gặp trong cấu trúc ${d.g.slice(0, 2).map((g) => `<b>${esc(String(g[0]).replace(/^[.…\s]+/, ""))}</b>`).join(" và ")}.`;
    if ((d.cmp || []).length) h += ` Dễ nhầm với ${d.cmp.slice(0, 2).map((c) => `<b class="zh">${esc(c[0])}</b>`).join(", ")}.`;
    return h;
  }
  const exItem = (e, z) => `<div class="dex"><button type="button" class="dsay" data-act="dict-say" data-v="${esc(e.zh)}" aria-label="Nghe câu ví dụ">${ic("volume-2")}</button><div><div class="zh">${mark(e.zh, z)}</div><small class="dep">${esc(e.py || autoPy(e.zh))}</small><div class="dev">${esc(e.vi)}</div></div></div>`;
  function detail(x) {
    const w = x.w, chars = [...new Set([...w.z].filter((c) => HAN.test(c)))], ex = examples(x);
    const parts = chars.map((c) => { const b = window.BT && BT.c && BT.c[c]; return b ? `<li><b class="zh">${esc(c)}</b> gồm <b class="zh">${esc(b.a)}</b>${b.ha ? ` (${esc(b.ha)})` : ""} + <b class="zh">${esc(b.b)}</b>${b.hb ? ` (${esc(b.hb)})` : ""}${b.r ? `. Bộ: <b class="zh">${esc(b.r)}</b>` : ""}</li>` : ""; }).join("");
    const G = groups(w), types = String(w.t || "").split(/\s*\/\s*/).filter(Boolean);
    // Gắn câu ví dụ vào đúng nghĩa khi bản dịch có chứa nghĩa đó, câu còn lại để chung ở cuối nhóm đầu
    const left = [...ex], per = G.map((g) => g[1].map(() => []));
    G.forEach((g, gi) => g[1].forEach((sn, si) => { const k = strip(String(sn).replace(/\([^)]*\)/g, "")).split(/[,，]/)[0].trim(); if (k.length < 2) return; for (let i = 0; i < left.length && per[gi][si].length < 2; i++) if (strip(left[i].vi).includes(k)) { per[gi][si].push(left[i]); left.splice(i--, 1); } }));
    const box = (g, gi, open, extra) => `<details class="dsbox" ${open ? "open" : ""}><summary><span class="dsbox-t">${esc(g[0])}</span><small>${g[1].length} nghĩa</small><span class="dsbox-g">${esc(g[1].slice(0, 2).join("; "))}</span>${ic("chevron-right")}</summary>
        <ol class="dsl">${g[1].map((sn, si) => `<li><span class="dsn">${si + 1}</span><div class="dsl-b"><b>${esc(sn)}</b>${(per[gi] && per[gi][si] || []).map((e) => exItem(e, w.z)).join("")}</div></li>`).join("")}</ol>${extra || ""}</details>`;
    const rest = left.length ? `<div class="dsrest"><h4>Ví dụ khác</h4>${left.map((e) => exItem(e, w.z)).join("")}</div>` : "";
    const more = !w.cv && CVX.has(w.z) ? box(["Nghĩa khác", CVX.get(w.z).flatMap((o) => o.senses.map((t) => (o.p !== w.p ? o.p + " · " : "") + t))], -1, false) : "";
    return `<section class="pcard tone-lemon dword"><div class="dw-head"><b class="dw-z zh">${esc(w.z)}</b>
        <div class="dw-badges">${w.cv ? `<span class="dbadge lv">Mở rộng</span>` : `<span class="dbadge lv">HSK ${w.lvl}</span>`}${types.map((t, k) => `<span class="dbadge t${k % 3}">${esc(t)}</span>`).join("")}${w.tr ? `<span class="dbadge">Phồn thể <span class="zh">${esc(w.tr)}</span></span>` : ""}</div>
        <button type="button" class="dw-save ${isSaved(w.z) ? "on" : ""}" data-act="dict-save" data-v="${esc(w.z)}" aria-label="Lưu từ" title="Lưu vào bộ Từ đã lưu">${ic("bookmark")}</button></div>
      <div class="dw-pron"><button type="button" class="dpron" data-act="dict-say" data-v="${esc(w.z)}"><span class="dpron-k">Pinyin</span><b class="dw-p">${esc(w.p)}</b>${ic("volume-2")}</button>${w.h ? `<div class="dpron"><span class="dpron-k">Hán Việt</span><b>${esc(w.h)}</b></div>` : ""}<button type="button" class="dpron dpron-w" data-act="hz" data-v="${esc(w.z)}" data-p="${esc(w.p)}" data-m="${esc(w.sv)}">${ic("pencil-line")} Cách viết</button></div>
      <p class="dw-intro">${intro(x)}</p>
      ${(P(w.z) || {}).zh ? `<div class="dw-zh"><span class="dtag">中文释义</span><span class="zh">${esc(P(w.z).zh)}</span><button type="button" class="dsay" data-act="dict-say" data-v="${esc(P(w.z).zh)}" aria-label="Nghe nghĩa tiếng Trung">${ic("volume-2")}</button></div>` : ""}
      ${G.map((g, gi) => box(g, gi, gi === 0, gi === 0 ? rest : "")).join("")}${more}
      ${parts ? `<h3 class="dh">Cấu tạo chữ</h3><ul class="dparts">${parts}</ul>` : ""}</section>`;
  }
  // Cách dùng: cấu trúc câu và vị trí của từ trong câu, mỗi cấu trúc có câu ví dụ
  function usage(x) {
    const g = (P(x.w.z) || {}).g || []; if (!g.length) return "";
    return `<section class="pcard tone-green dusage">${head("target", "Cách dùng &amp; vị trí trong câu")}<ol class="dpat">${g.map(([pat, note, ez, ev, epy]) => `<li><b class="dpat-f">${esc(pat)}</b>${note ? `<p>${esc(note)}</p>` : ""}${ez ? exLine(ez, ev, x.w.z, epy) : ""}</li>`).join("")}</ol></section>`;
  }
  // So sánh với từ gần nghĩa: khác nhau ở đâu, kèm ví dụ
  function compare(x) {
    const c = (P(x.w.z) || {}).cmp || []; if (!c.length) return ""; // chỉ hiện cặp soạn tay có giải thích; cặp máy tự ghép theo nghĩa tiếng Việt hay sai (好 vs 轻) nên bỏ
    return `<section class="pcard tone-peach dcmp">${head("repeat", "So sánh từ gần nghĩa, dễ nhầm")}${c.map(([z2, note, ez, ev, epy]) => { const y = ZMAP && ZMAP.get(z2); return `<div class="dcmp-i"><div class="dcmp-h"><b class="zh">${esc(x.w.z)}</b><span>vs</span>${y ? `<button type="button" class="dchip" ${pk(y)}><b class="zh">${esc(z2)}</b><small>${esc(y.w.p)}</small></button>` : `<b class="zh">${esc(z2)}</b>`}</div><p>${esc(note)}</p>${ez ? exLine(ez, ev, "", epy) : ""}</div>`; }).join("")}</section>`;
  }
  // Từ gần nghĩa tự động (từ điển mở rộng): ưu tiên từ HSK, kèm nghĩa chung và một câu ví dụ của từ kia nếu có
  // Câu ví dụ có đúng từ này đứng riêng (không phải một phần của từ khác, ví dụ 怪 trong 奇怪)
  const exFor = (z, max = 26) => SENT && SENT.find((s) => s.zh.length <= max && s.zh.includes(z) && Core.segment(s.zh).includes(z));
  function autoSyn(x) {
    const list = (x.w.syn || []).map((o) => ({ ...o, y: ZMAP.get(o.z) })).sort((a, b) => ((b.y && !b.y.w.cv) - (a.y && !a.y.w.cv)) || ((a.y ? a.y.w.lvl : 99) - (b.y ? b.y.w.lvl : 99))).slice(0, 4);
    if (!list.length) return "";
    return `<section class="pcard tone-peach dcmp">${head("repeat", "So sánh từ gần nghĩa")}${list.map((o) => {
      const e = exFor(o.z, 24);
      return `<div class="dcmp-i"><div class="dcmp-h"><b class="zh">${esc(x.w.z)}</b><span>vs</span><button type="button" class="dchip" data-act="dict-go" data-v="${esc(o.z)}"><b class="zh">${esc(o.z)}</b>${o.y ? `<small>${esc(o.y.w.p)}</small>` : ""}</button></div><p>Cùng nghĩa “${esc(o.s)}”.${o.y ? ` <b class="zh">${esc(o.z)}</b>: ${esc(gl(o.y))}${o.y.w.cv ? "" : ` (HSK ${o.y.w.lvl})`}.` : ""}</p>${e ? exLine(e.zh, e.vi, o.z) : ""}</div>`; }).join("")}</section>`;
  }
  // Cụm từ tự động: các từ ghép bắt đầu hoặc kết thúc bằng từ này, kèm nghĩa và câu ví dụ có nghe
  function autoPhr(x) {
    const z = x.w.z, L = [...z].length, seen = new Set();
    const list = ALL.filter((y) => y !== x && y.w.z !== z && (y.w.z.startsWith(z) || y.w.z.endsWith(z)) && [...y.w.z].length <= L + 3 && !seen.has(y.w.z) && seen.add(y.w.z))
      .sort((a, b) => (a.w.cv - b.w.cv) || a.w.lvl - b.w.lvl || a.w.z.length - b.w.z.length).slice(0, 6);
    if (!list.length) return "";
    return `<section class="pcard tone-blue dphrs dcol">${head("layers", "Cụm từ kết hợp")}<div class="dlist">${list.map((y) => {
      const e = exFor(y.w.z);
      return `<div class="dphr dphr-x"><button type="button" class="dphr-t" ${phrAct(y.w.z)}><b class="zh">${esc(y.w.z)}</b><small>${esc(y.w.p)}</small><em>${esc(gl(y))}</em></button>${e ? `<div class="dphr-e"><button type="button" class="dsay" data-act="dict-say" data-v="${esc(e.zh)}" aria-label="Nghe câu ví dụ">${ic("volume-2")}</button><div><span class="zh">${mark(e.zh, y.w.z)}</span><small class="dep">${esc(e.py || autoPy(e.zh))}</small><small>${esc(e.vi)}</small></div></div>` : ""}</div>`; }).join("")}</div></section>`;
  }
  // Đồng nghĩa và trái nghĩa
  function synant(x) {
    const syn = [...new Set([...rel(SYNM, x), ...sameGloss(x)])].slice(0, 10), ant = [...new Set([...rel(ANTM, x), ...((P(x.w.z) || {}).ant || []).map((z) => ZMAP.get(z)).filter(Boolean)])].slice(0, 8);
    if (!syn.length && !ant.length) return "";
    return `<section class="pcard tone-green">${head("repeat", "Đồng nghĩa &amp; Trái nghĩa")}${syn.length ? `<h3 class="dh">Đồng nghĩa</h3><div class="dchips">${chips(syn)}</div>` : ""}${ant.length ? `<h3 class="dh">Trái nghĩa</h3><div class="dchips">${chips(ant)}</div>` : ""}</section>`;
  }
  // Cụm từ là một từ có trong từ điển thì bấm vào mở từ đó, không thì đọc to
  const phrAct = (z) => (ZMAP.has(z) ? `data-act="dict-go" data-v="${esc(z)}" data-go="1"` : `data-act="dict-say" data-v="${esc(z)}"`);
  function phrases(x) {
    const pc = (P(x.w.z) || {}).c || [];
    if (pc.length) return `<section class="pcard tone-blue dphrs dcol">${head("layers", "Cụm từ kết hợp")}<div class="dlist">${pc.map(([zh, py, vi, ez, ev, epy]) => `<div class="dphr dphr-x"><button type="button" class="dphr-t" ${phrAct(zh)}><b class="zh">${esc(zh)}</b><small>${esc(py)}</small><em>${esc(vi)}</em></button>${ez ? `<div class="dphr-e"><button type="button" class="dsay" data-act="dict-say" data-v="${esc(ez)}" aria-label="Nghe câu ví dụ">${ic("volume-2")}</button><div><span class="zh">${mark(ez, zh)}</span><small class="dep">${esc(epy || autoPy(ez))}</small>${ev ? `<small class="dev">${esc(ev)}</small>` : ""}</div></div>` : ""}</div>`).join("")}</div></section>`;
    const own = ((X(x.w.z) || {}).c || []).map(([zh, py, vi]) => `<button type="button" class="dphr" ${phrAct(zh)}><b class="zh">${esc(zh)}</b><small>${esc(py)}</small><em>${esc(vi)}</em></button>`);
    const list = own.length ? [] : colloc(x).filter((c) => !((X(x.w.z) || {}).c || []).some((o) => o[0] === c.ph)).slice(0, 6 - own.length);
    if (own.length) return `<section class="pcard tone-blue dcol">${head("layers", "Cụm từ kết hợp")}<div class="dlist">${own.join("")}${list.map((c) => { const a = c.side === "r" ? [x, c.nw] : [c.nw, x]; return `<button type="button" class="dphr" ${phrAct(c.ph)}><b class="zh">${esc(c.ph)}</b><small>${esc(a[0].w.p + " " + a[1].w.p)}</small><em>${esc(gl(a[0]) + " + " + gl(a[1]))}</em></button>`; }).join("")}</div></section>`;
    return list.length ? `<section class="pcard tone-blue dcol">${head("layers", "Cụm từ kết hợp")}<div class="dlist">${list.map((c) => {
      const a = c.side === "r" ? [x, c.nw] : [c.nw, x];
      return `<button type="button" class="dphr" ${phrAct(c.ph)}><b class="zh">${esc(c.ph)}</b><small>${esc(a[0].w.p + " " + a[1].w.p)}</small><em>${esc(gl(a[0]) + " + " + gl(a[1]))}</em></button>`; }).join("")}</div></section>` : autoPhr(x);
  }
  // Họ từ: các từ chứa cùng chữ gốc
  function family(x) {
    const z = x.w.z, ch = [...z].find((c) => HAN.test(c)); if (!ch) return "";
    const own = ALL.filter((y) => y !== x && z.length > 0 && y.w.z.includes(z) && y.w.z !== z), more = ALL.filter((y) => y !== x && !own.includes(y) && y.w.z.includes(ch));
    const fz = new Set(), list = [...own, ...more].filter((y) => !fz.has(y.w.z) && fz.add(y.w.z)).sort((a, b) => (own.includes(b) - own.includes(a)) || a.w.lvl - b.w.lvl || a.w.z.length - b.w.z.length).slice(0, 12);
    return list.length ? `<section class="pcard tone-lemon">${head("users", `Họ từ <span class="zh">${esc(ch)}</span>`)}<div class="dfams">${list.map((y) => `<button type="button" class="dfam" ${pk(y)}><b>${esc(y.w.z)}</b>${y.w.t ? `<span class="dtag">${esc(y.w.t)}</span>` : ""}<small>${esc(y.w.sv || y.w.v)}</small></button>`).join("")}</div></section>` : "";
  }
  // ---------- Các tab: Từ vựng / Hán tự / Ví dụ / Ngữ pháp / Kết hợp từ ----------
  const TABS = [["vocab", "Từ vựng"], ["han", "Hán tự"], ["ex", "Ví dụ"], ["gram", "Ngữ pháp"], ["col", "Kết hợp từ"]];
  const tabbar = () => `<div class="dtabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" class="dtab ${tab === k ? "on" : ""}" aria-selected="${tab === k}" data-act="dict-tab" data-v="${k}">${l}</button>`).join("")}</div>`;
  // Một chữ: âm, Hán Việt, nghĩa (ưu tiên từ HSK một chữ, sau đó từ điển mở rộng), cấu tạo và các từ có chữ này
  function hanCard(c) {
    const y = ZMAP.get(c), b = window.BT && BT.c && BT.c[c], cvs = (y && !y.w.cv ? (CVX.get(c) || []) : []);
    const hv = (y && y.w.h) || hvOf(c), mean = y ? (y.w.cv ? y.w.senses.slice(0, 6).join("; ") : y.w.v) : "";
    const words = ALL.filter((w) => w.w.z !== c && w.w.z.includes(c)).sort((a, b2) => a.w.lvl - b2.w.lvl || a.w.z.length - b2.w.z.length).slice(0, 10);
    return `<section class="pcard tone-lemon dhan"><div class="dhan-top"><b class="dhan-z zh">${esc(c)}</b><div class="dhan-i">
        ${y ? `<span class="dw-p">${esc(y.w.p)}</span>` : ""}${hv ? `<span class="dtag hv">Hán Việt: ${esc(hv)}</span>` : ""}
        ${b && b.r ? `<span class="dtag">Bộ: <span class="zh">${esc(b.r)}</span></span>` : ""}</div>
        <div class="dw-btns"><button type="button" class="ppill on" data-act="dict-say" data-v="${esc(c)}">${ic("volume-2")} Nghe</button><button type="button" class="ppill" data-act="hz" data-v="${esc(c)}" data-p="${esc(y ? y.w.p : "")}" data-m="${esc(y ? y.w.sv : "")}">${ic("pencil-line")} Cách viết</button></div></div>
      ${mean ? `<p class="dw-m">${esc(mean)}</p>` : ""}${cvs.length ? `<p class="note">${cvs.map((o) => `<b>${esc(o.p)}</b> ${esc(o.senses.slice(0, 5).join("; "))}`).join("<br>")}</p>` : ""}
      ${b ? `<p class="dhan-b"><b class="zh">${esc(c)}</b> gồm <b class="zh">${esc(b.a)}</b>${b.ha ? ` (${esc(b.ha)})` : ""} + <b class="zh">${esc(b.b)}</b>${b.hb ? ` (${esc(b.hb)})` : ""}</p>` : ""}
      ${words.length ? `<h3 class="dh">Từ có chữ <span class="zh">${esc(c)}</span></h3><div class="dchips">${chips(words)}</div>` : ""}</section>`;
  }
  function viewHan(x) { const cs = [...new Set([...x.w.z].filter((c) => HAN.test(c)))]; return cs.map(hanCard).join(""); }
  function viewEx(x) {
    const ex = examples(x, 20);
    return `<section class="pcard tone-lemon">${head("book-open", `Ví dụ với <span class="zh">${esc(x.w.z)}</span>`, `<small class="note">${ex.length} câu</small>`)}${ex.length ? ex.map((e) => `<div class="dex"><button type="button" class="dsay" data-act="dict-say" data-v="${esc(e.zh)}" aria-label="Nghe câu ví dụ">${ic("volume-2")}</button><div><div class="zh">${mark(e.zh, x.w.z)}</div><small class="dep">${esc(e.py || autoPy(e.zh))}</small><div class="dev">${esc(e.vi)}</div></div></div>`).join("") : `<p class="note">Chưa có câu ví dụ cho từ này trong kho câu của web.</p>`}</section>`;
  }
  function viewGram(x) { const h = usage(x) + compare(x) + notes(x); return h || `<section class="pcard tone-peach"><p class="note">Chưa có ghi chú ngữ pháp cho từ này. Phần cách dùng soạn kỹ hiện có cho các từ HSK 1.</p></section>`; }
  function viewCol(x) { const h = phrases(x) + synant(x); return h || `<section class="pcard tone-blue"><p class="note">Chưa có cụm từ cho từ này.</p></section>`; }
  // Từ của hôm nay: một từ HSK 1 có phần soạn kỹ, đổi theo ngày (nút "Đổi từ khác" xoay tiếp)
  let DAY = null;
  function daily() {
    if (!ALL) return null;
    if (!DAY) DAY = ALL.slice(0, BASE).filter((y) => y.w.lvl === 1 && !y.w.cv && /danh từ|động từ|tính từ/i.test(y.w.t || "") && y.w.e);
    if (!DAY.length) return null;
    const d = Math.floor((Date.now() + 7 * 3600e3) / 864e5);
    return DAY[(d * 37 + dayOff * 11) % DAY.length];
  }
  function paint() {
    const main = document.getElementById("dict-main"), side = document.getElementById("dict-side"), res = document.getElementById("dict-res"); if (!main) return;
    if (res) res.innerHTML = "";
    { const tb = document.getElementById("dict-tabs"); if (tb) tb.innerHTML = ""; }
    if (!ALL) { main.innerHTML = `<section class="pcard tone-lemon"><p class="note">Đang nạp kho từ…</p></section>`; if (side) side.innerHTML = ""; return; }
    const intro0 = !q.trim() && daily();
    if (!q.trim() && !intro0) {
      const h = hist().map((i) => ALL[i]).filter(Boolean);
      main.innerHTML = `<section class="pcard tone-lemon"><header class="pc-h"><span class="pc-i">${picOr("book-marked")}</span><h2>Tra từ</h2></header><p class="note">Gõ chữ Hán (你好), pinyin (nihao hoặc nǐ hǎo), âm Hán Việt (nhat) hoặc nghĩa tiếng Việt (xin chào). Kho có ${BASE.toLocaleString("vi-VN")} từ HSK 1 đến 7 (soạn kỹ) và thêm khoảng 122.000 từ mở rộng từ CVDICT.</p></section>`;
      if (side) side.innerHTML = h.length ? `<section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${picOr("clock")}</span><h2>Tra gần đây</h2></header><div class="dlist">${h.map((x) => row(x, false)).join("")}</div></section>` : "";
      return;
    }
    if (intro0) cur = intro0;
    else if (!hits.length) { main.innerHTML = cvBusy ? `<section class="pcard tone-lemon"><p class="note">Đang tìm trong từ điển mở rộng…</p></section>` : `<section class="pcard tone-pink"><p class="note">Không thấy từ nào khớp "${esc(q)}". Thử gõ pinyin không dấu hoặc một phần của nghĩa.</p></section>`; if (side) side.innerHTML = ""; return; }
    if (!intro0 && (!cur || !hits.includes(cur))) cur = hits[0];
    collect();
    if (res) res.innerHTML = intro0 ? `<div class="dintro"><span class="dbadge lv">Từ của hôm nay</span><span>Gõ vào ô tìm phía trên để tra từ khác.</span><button type="button" class="ppill" data-act="dict-rand">${ic("refresh-cw")} Đổi từ khác</button></div>` : hits.length > 1 ? `<div class="dresbar" role="list">${hits.slice(0, 40).map((x) => `<button type="button" class="dres ${x === cur ? "on" : ""}" ${pk(x)}><b class="zh">${esc(x.w.z)}</b><small>${esc(gl(x))}</small></button>`).join("")}</div>` : "";
    const tb = document.getElementById("dict-tabs"); if (tb) tb.innerHTML = tabbar();
    main.innerHTML = tab === "han" ? viewHan(cur) : tab === "ex" ? viewEx(cur) : tab === "gram" ? viewGram(cur) : tab === "col" ? viewCol(cur) : detail(cur) + usage(cur) + compare(cur) + notes(cur) + synant(cur);
    // nạp xong thì vẽ lại theo từ đang xem lúc đó (người dùng có thể đã gõ tiếp sang từ khác trong lúc chờ tải)
    if (!P(cur.w.z) && !PP[cur.w.lvl]) loadP(cur.w.lvl).then(() => { if (cur && P(cur.w.z)) paint(); });
    const recent = intro0 ? hist().map((i) => ALL[i]).filter(Boolean) : [];
    if (side) side.innerHTML = (tab === "col" ? family(cur) : tab === "vocab" ? phrases(cur) + family(cur) : family(cur)) + (recent.length ? `<section class="pcard tone-lav"><header class="pc-h"><span class="pc-i">${picOr("clock")}</span><h2>Tra gần đây</h2></header><div class="dlist">${recent.map((y) => row(y, false)).join("")}</div></section>` : "");
  }
  function view() {
    AppKit.show([], `<div class="dict"><section class="pcard tone-lemon dsearch dhero"><div class="dhero-top"><span class="pc-i">${picOr("book-marked")}</span><h2>Từ điển Trung – Việt</h2>
      <form class="dform" id="dict-form" role="search"><label class="dbar">${ic("search")}<input id="dict-q" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Tìm chữ Hán, pinyin, Hán Việt hoặc nghĩa tiếng Việt" value="${esc(q)}" aria-label="Tìm từ">${SRX ? `<button type="button" class="dmic ${mic ? "on" : ""}" data-act="dict-mic" aria-label="Tìm bằng giọng nói">${ic("mic")}</button><button type="button" class="dlang" data-act="dict-lang" title="Ngôn ngữ khi nói">${micLang === "zh-CN" ? "中" : "Vi"}</button>` : ""}</label><button type="submit" class="dgo">${ic("search")}<span>Tra từ</span></button></form></div>
      <div class="dfeat">${[["say", "volume-2", "Nghe phát âm chuẩn"], ["ex", "book-open", "Câu ví dụ thật"], ["gram", "repeat", "So sánh từ gần nghĩa"], ["han", "pencil-line", "Cấu tạo từng chữ"]].map(([k, i, l]) => `<button type="button" data-act="dict-feat" data-v="${k}">${ic(i)}${l}</button>`).join("")}</div></section>
      <div id="dict-res"></div><div id="dict-tabs"></div><div class="dgrid"><div class="dmain" id="dict-main"></div><aside class="dside" id="dict-side"></aside></div>
      <p class="dcredit">Từ điển mở rộng dựa trên CVDICT (Phong Phan) và CC-CEDICT, giấy phép CC BY-SA 4.0. Một phần câu ví dụ từ Tatoeba (CC BY 2.0 FR).</p></div>`);
    if (!window.TOPICS && !TP) TP = new Promise((res) => { const s = document.createElement("script"); s.src = "data/topic-sents.js?v=1"; s.onload = s.onerror = () => { SENT = null; GLOSS = null; res(); if (document.getElementById("dict-main")) paint(); }; document.head.appendChild(s); });
    loadP(1); // dữ liệu soạn tay HSK1 nạp sẵn ngay khi mở trang, khỏi phải chờ lúc bấm vào từ
    paint(); build().then(() => { hits = search(q); paint(); return cvNeed(q); }).then(() => { hits = search(q); paint(); return loadX(); }).then(() => paint());
  }
  // Tìm bằng giọng nói (trình duyệt hỗ trợ: Chrome, Edge, Safari): nói tiếng Trung hoặc tiếng Việt, chữ nghe được điền vào ô tìm
  const SRX = window.SpeechRecognition || window.webkitSpeechRecognition;
  function micBtn() { const b = document.querySelector(".dmic"); if (b) b.classList.toggle("on", !!mic); }
  function listen() {
    if (!SRX) return; if (mic) { try { mic.stop(); } catch (e) {} return; }
    const r = new SRX(); mic = r; r.lang = micLang; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = (e) => { const t = [...e.results].map((x) => x[0].transcript).join("").replace(/[。，？！.?!]+$/g, "").trim(); const inp = document.getElementById("dict-q"); if (inp && t) { inp.value = t; inp.dispatchEvent(new Event("input", { bubbles: true })); } };
    r.onerror = (e) => { if (e.error === "not-allowed" && window.AppKit && AppKit.toast) AppKit.toast("Bạn cần cho phép web dùng micro để tìm bằng giọng nói."); };
    r.onend = () => { mic = null; micBtn(); };
    try { r.start(); micBtn(); } catch (e) { mic = null; }
  }
  function register() {
    const A = AppKit.actions;
    A["dict-tab"] = (v) => { tab = v; paint(); };
    A["dict-go"] = (v) => { tab = "vocab"; const inp = document.getElementById("dict-q"); q = String(v || ""); if (inp) inp.value = q; hits = search(q); cur = null; paint(); cvNeed(q).then((more) => { if (more && q === v) { hits = search(q); cur = null; paint(); } }); window.scrollTo({ top: 0, behavior: "smooth" }); };
    A["dict-mic"] = listen;
    A["dict-rand"] = () => { dayOff++; cur = null; paint(); };
    A["dict-feat"] = (v) => { if (!cur) { const inp = document.getElementById("dict-q"); if (inp) inp.focus(); return; } if (v === "say") return Core.speak(cur.w.z); tab = v; paint(); const t = document.getElementById("dict-tabs"); if (t) t.scrollIntoView({ block: "start", behavior: "smooth" }); };
    A["dict-save"] = (v) => { const st = savedSet(), i = st.zs.indexOf(v); if (i >= 0) st.zs.splice(i, 1); else st.zs.push(v); Core.save(); document.querySelectorAll(".dw-save").forEach((b) => b.classList.toggle("on", i < 0)); if (AppKit.toast) AppKit.toast(i < 0 ? `Đã lưu ${v} vào bộ “Từ đã lưu” (Từ vựng > Của bạn).` : `Đã bỏ ${v} khỏi bộ “Từ đã lưu”.`, null, 2500); };
    document.addEventListener("submit", (e) => { if (!e.target || e.target.id !== "dict-form") return; e.preventDefault(); const inp = document.getElementById("dict-q"); if (!inp) return; if (!inp.value.trim()) { inp.focus(); return; } clearTimeout(timer); q = inp.value; const q0 = q; hits = search(q); cur = null; paint(); inp.blur(); cvNeed(q0).then((more) => { if (more && q === q0) { hits = search(q); cur = null; paint(); } }); });
    A["dict-lang"] = () => { micLang = micLang === "zh-CN" ? "vi-VN" : "zh-CN"; const b = document.querySelector(".dlang"); if (b) b.textContent = micLang === "zh-CN" ? "中" : "Vi"; };
    A.dict = view;
    A["dict-pick"] = (v) => { const x = ALL && ALL[+v]; if (!x) return; cur = x; const h = hist(), i = +v; if (i < BASE) { const k = h.indexOf(i); if (k >= 0) h.splice(k, 1); h.unshift(i); h.length = Math.min(h.length, 8); Core.save(); } if (!q.trim() || !hits.includes(x)) { q = x.w.z; hits = search(q); cur = x; const inp = document.getElementById("dict-q"); if (inp) inp.value = q; } paint(); const m = document.getElementById("dict-main"); if (m && m.getBoundingClientRect().top < 0) m.scrollIntoView({ block: "start" }); };
    A["dict-say"] = (v) => Core.speak(v);
    document.addEventListener("input", (e) => {
      if (!e.target || e.target.id !== "dict-q") return; q = e.target.value; clearTimeout(timer);
      timer = setTimeout(() => { const q0 = q; hits = search(q); cur = null; paint(); cvNeed(q0).then((more) => { if (more && q === q0) { const c0 = cur; hits = search(q); cur = c0 && hits.includes(c0) ? c0 : null; paint(); } }); }, 120);
    });
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  return { view, lookup: async (q) => { await build(); await cvNeed(q); return search(q).map((x) => x.w); }, open: (z) => { q = String(z || ""); cur = null; hits = []; view(); }, need: async (t) => { await build(); const cs = [...String(t || "")].filter((c) => HAN.test(c)); let more = false; for (let i = 0; i < cs.length; i += 8) more = (await cvNeed(cs.slice(i, i + 8).join(""))) || more; return more; }, entries: async () => { await build(); return ZMAP; } };
})();
window.Dict = Dict;
