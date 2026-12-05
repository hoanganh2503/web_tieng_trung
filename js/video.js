// Video: luyện nghe chép (Dictation), nhại theo (Shadowing) và xem phụ đề với video YouTube do bạn dán link.
// Web chạy thuần trình duyệt nên không tự lấy được phụ đề YouTube: bạn dán phụ đề (SRT, VTT, dòng "mm:ss câu" hoặc mỗi dòng một câu) hoặc tự gõ.
// Video lưu trên máy ở Core.S.ui.vid: { id, url, title, subs: [{ s, e, t }], prog: { done, ok }, ts }. s, e là giây (-1 nếu không có mốc giờ).
const VideoLab = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = (s) => String(s || "").replace(/[\s，。！？、；：,.!?;:"“”'‘’…（）()\-]/g, "").toLowerCase();
  const root = () => document.getElementById("app");
  const list = () => { const u = Core.S.ui; return u.vid || (u.vid = []); };
  const $ = (id) => document.getElementById(id);
  const ID = /^[\w-]{11}$/;

  function getId(raw) {
    raw = String(raw || "").trim(); if (ID.test(raw)) return raw;
    let u; try { u = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : "https://" + raw); } catch (e) { return ""; }
    const h = u.hostname.replace(/^(www|m|music)\./, ""), seg = u.pathname.split("/").filter(Boolean);
    let id = "";
    if (h === "youtu.be") id = seg[0];
    else if (/(^|\.)youtube(-nocookie)?\.com$/.test(h)) id = u.searchParams.get("v") || (/^(shorts|embed|live|v)$/.test(seg[0]) ? seg[1] : "");
    return ID.test(id || "") ? id : "";
  }
  const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  async function oembed(id) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 4000);
    try {
      const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent("https://www.youtube.com/watch?v=" + id)}&format=json`, { signal: ac.signal });
      const j = await r.json(); return String(j.title || "").trim();
    } catch (e) { return ""; } finally { clearTimeout(t); }
  }

  // ---------- Phụ đề: SRT / VTT / "mm:ss câu" / mỗi dòng một câu ----------
  const T = /(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?/;
  const sec = (m) => (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (m[4] ? +("0." + m[4]) : 0);
  function parseSubs(raw) {
    raw = String(raw || "").replace(/\r/g, ""); const lines = raw.split("\n"), out = [];
    if (/-->/.test(raw)) {
      for (let k = 0; k < lines.length; k++) {
        const m = lines[k].match(/^\s*(\S+)\s*-->\s*(\S+)/); if (!m) continue;
        const a = m[1].match(T), b = m[2].match(T); if (!a || !b) continue;
        const tx = []; let j = k + 1;
        while (j < lines.length && lines[j].trim()) { tx.push(lines[j].replace(/<[^>]*>/g, "").trim()); j++; }
        const t = tx.join(" ").trim(); if (t) { const last = out[out.length - 1]; if (last && last.t === t) last.e = sec(b); else out.push({ s: sec(a), e: sec(b), t }); } k = j;
      }
      return out;
    }
    const clean = lines.map((l) => l.trim()).filter((l) => l && !/^WEBVTT/i.test(l)), TL = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/;
    // Bản chép lời copy từ YouTube: dòng mốc giờ đứng riêng ("0:05") rồi tới dòng chữ
    if (clean.filter((l) => TL.test(l)).length >= 2) {
      clean.forEach((l) => { const m = l.match(TL); if (m) out.push({ s: sec(m), e: -1, t: "" }); else if (out.length) out[out.length - 1].t += (out[out.length - 1].t ? " " : "") + l; });
      const ok = out.filter((x) => x.t); ok.forEach((x, k) => { const nx = ok[k + 1]; x.e = nx && nx.s > x.s ? nx.s : x.s + 6; });
      return ok;
    }
    const R =/^\[?(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?\]?\s*[-–:]?\s*(.+)$/;
    const hit = clean.map((l) => l.match(R)), n = hit.filter(Boolean).length;
    if (n && n >= clean.length / 2) {
      hit.forEach((m, k) => { if (m) out.push({ s: sec(m), e: -1, t: m[5].trim() }); else if (out.length) out[out.length - 1].t += " " + clean[k]; });
      out.forEach((x, k) => { const nx = out[k + 1]; x.e = nx && nx.s > x.s ? nx.s : x.s + 6; });
      return out;
    }
    return clean.map((t) => ({ s: -1, e: -1, t }));
  }
  const p2 = (n) => String(n).padStart(2, "0");
  const srt = (x) => { const h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), s = Math.floor(x % 60), ms = Math.round((x % 1) * 1000); return `${p2(h)}:${p2(m)}:${p2(s)},${String(ms).padStart(3, "0")}`; };
  const mmss = (x) => `${p2(Math.floor(x / 60))}:${p2(Math.floor(x % 60))}`;
  const toText = (subs) => subs.map((x) => (x.s >= 0 ? `${srt(x.s)} --> ${srt(x.e)}\n${x.t}\n` : x.t)).join(subs.some((x) => x.s >= 0) ? "\n" : "\n");

  const svg = (b) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">${b}</svg>`;
  const ICO = {
    play: svg('<path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.5-6.5a1 1 0 0 0 0-1.8L9.5 4.6A1 1 0 0 0 8 5.5z"/>'), pause: svg('<rect x="6" y="5" width="4" height="14" rx="1.3"/><rect x="14" y="5" width="4" height="14" rx="1.3"/>'),
    prev: svg('<rect x="5" y="5" width="2.4" height="14" rx="1.2"/><path d="M19 6v12a.8.8 0 0 1-1.25.7L9.4 12.7a.8.8 0 0 1 0-1.4l8.35-6A.8.8 0 0 1 19 6z"/>'), next: svg('<rect x="16.6" y="5" width="2.4" height="14" rx="1.2"/><path d="M5 6v12a.8.8 0 0 0 1.25.7l8.35-6a.8.8 0 0 0 0-1.4l-8.35-6A.8.8 0 0 0 5 6z"/>'),
    loop: svg('<path d="M17 3.5l3.5 3.5L17 10.5V8H7a2 2 0 0 0-2 2v1H3v-1a4 4 0 0 1 4-4h10zM7 20.5L3.5 17 7 13.5V16h10a2 2 0 0 0 2-2v-1h2v1a4 4 0 0 1-4 4H7z"/>'),
  };

  // Phụ đề tự động: thử hỏi vài máy chủ Invidious công khai (có CORS) lấy phụ đề tiếng Trung. Không đảm bảo luôn có, nên vẫn có khung dán tay.
  const tf = (u, ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return fetch(u, { signal: c.signal }); };
  const INV = ["https://yt.chocolatemoo53.com", "https://inv.nadeko.net", "https://yewtu.be", "https://invidious.nerdvpn.de"];
  async function autoSubs(id) {
    let hosts = []; try { const j = await (await tf("https://api.invidious.io/instances.json?sort_by=type,users", 5000)).json(); hosts = j.filter((x) => x[1] && x[1].api && x[1].cors && x[1].type === "https").map((x) => x[1].uri); } catch (e) {}
    hosts = [...new Set([...hosts, ...INV])].slice(0, 6);
    try {
      return await Promise.any(hosts.map(async (h) => {
        const j = await (await tf(`${h}/api/v1/captions/${id}`, 8000)).json(), caps = j.captions || [];
        const c = caps.find((x) => /^zh/i.test(x.languageCode || "")) || caps.find((x) => /chinese|中文/i.test(x.label || ""));
        if (!c) throw new Error("no-zh");
        const subs = parseSubs(await (await tf(/^https?:/.test(c.url) ? c.url : h + c.url, 10000)).text());
        if (!subs.length) throw new Error("empty");
        return subs;
      }));
    } catch (e) { return null; }
  }

  // ---------- Trình phát YouTube (IFrame API nạp khi cần) ----------
  let ytP = null;
  const loadYT = () => ytP || (ytP = new Promise((res, rej) => {
    if (window.YT && YT.Player) return res();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) try { prev(); } catch (e) {} res(); };
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => { ytP = null; rej(); }; document.head.appendChild(s);
    setTimeout(() => { if (!(window.YT && YT.Player)) { ytP = null; rej(); } }, 12000);
  }));

  const cur = { vi: -1, mode: "dict", i: 0, tok: 0, d: { val: "", res: null, shown: false, counted: false } };
  let P = null, ready = false, tmr = 0, tk = 0, seg = false, seeking = false, rec = null, recUrl = "", saving = false, editIdx = -1;
  cur.loop = false; cur.rate = 1;
  const cv = () => list()[cur.vi];
  const resetD = () => { cur.d = { val: "", res: null, shown: false, counted: false, opts: null, pick: -1 }; };
  const shuf = (a) => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  // 4 đáp án: câu đúng và tối đa 3 câu khác của video (khác nội dung), xếp ngẫu nhiên
  function quizOpts(v, i) {
    const seen = new Set([norm(v.subs[i].t)]), others = [];
    shuf(v.subs.map((_, k) => k)).forEach((k) => { const n = norm(v.subs[k].t); if (others.length < 3 && n && !seen.has(n)) { seen.add(n); others.push(k); } });
    return shuf([i, ...others]);
  }
  const stopRec = () => { if (rec) { try { rec.onstop = null; rec.stop(); rec.stream && rec.stream.getTracks().forEach((t) => t.stop()); } catch (e) {} rec = null; } if (recUrl) { URL.revokeObjectURL(recUrl); recUrl = ""; } };
  const cleanup = () => { clearInterval(tmr); clearInterval(tk); seg = false; stopRec(); try { P && P.destroy && P.destroy(); } catch (e) {} P = null; ready = false; cur.tok++; };

  // Dictation nghe nhiều câu rồi dừng: Core.S.ui.vlBatch = số câu mỗi lượt (1, 2, 3 hoặc 5)
  const bsz = () => Math.max(1, +(Core.S.ui.vlBatch || 1));
  const gEnd = (v) => (cur.mode === "dict" ? Math.min(v.subs.length, cur.i + bsz()) - 1 : cur.i);
  const gTxt = (v) => v.subs.slice(cur.i, gEnd(v) + 1).map((x) => x.t).join("");
  const say = () => { const v = cv(); if (v) playSeg(cur.i, gEnd(v)); };
  function playSeg(k, to) {
    const v = cv(), s = v && v.subs[k], z = v && v.subs[to == null ? k : to]; if (!s || !z) return;
    clearInterval(tmr); seg = false;
    if (s.s < 0 || !P || !ready || !P.seekTo) { Core.speak(v.subs.slice(k, (to == null ? k : to) + 1).map((x) => x.t).join("，")); return; }
    P.seekTo(s.s, true); P.playVideo(); let t0 = Date.now(); seg = true;
    tmr = setInterval(() => {
      try {
        if (Date.now() - t0 > 500 && P.getCurrentTime() >= z.e - 0.05) {
          if (cur.loop) { P.seekTo(s.s, true); t0 = Date.now(); } else { P.pauseVideo(); clearInterval(tmr); seg = false; }
        }
      } catch (e) { clearInterval(tmr); seg = false; }
    }, 120);
  }
  // Mỗi 0,3 giây: cập nhật thanh tua, nút phát/dừng và (ở chế độ Phụ đề) câu đang chạy theo thời gian video
  function tick(tok) {
    if (cur.tok !== tok || !P || !ready || !P.getCurrentTime) return;
    try {
      const t = P.getCurrentTime() || 0, dur = P.getDuration() || 0, st = P.getPlayerState(), v = cv();
      const sk = $("vl-seek"), tm = $("vl-time"), pp = $("vl-pp");
      if (sk && !seeking && dur) sk.value = Math.round(t / dur * 1000);
      if (tm) tm.textContent = `${mmss(t)} / ${mmss(dur)}`;
      if (pp && pp.dataset.st !== String(st === 1)) { pp.dataset.st = String(st === 1); pp.innerHTML = st === 1 ? ICO.pause : ICO.play; }
      if (v && cur.mode === "subs" && st === 1 && !seg && timedAny(v)) {
        const k = v.subs.findIndex((x) => x.s >= 0 && t >= x.s && t < x.e);
        if (k >= 0 && k !== cur.i) { cur.i = k; paintPanel(); markList(); }
      }
    } catch (e) {}
  }

  const MODES = [["dict", "Dictation", "Nghe và chép lại", "headphones"], ["shadow", "Shadowing", "Nghe và nói lại", "mic"], ["qa", "Trắc nghiệm", "Câu hỏi hiểu nội dung video", "list-checks"], ["quiz", "Nghe chọn câu", "Nghe và chọn câu đúng", "headphones"], ["subs", "Phụ đề", "Xem và bấm để nghe từng câu", "pen-line"]];
  // Câu hỏi hiểu nội dung (viết tay sau khi đọc phụ đề từng video) nằm trong js/videoquiz.js, nạp khi mở tab Trắc nghiệm.
  let qaP = null, qaOk = false;
  const loadQA = () => qaP || (qaP = Promise.all(["videoquiz", "videoquiz2", "videoquiz3", "videoquiz4", "videoquiz5", "videoquiz6"].map((n) => new Promise((res) => { const s = document.createElement("script"); s.src = "js/" + n + ".js?v=20261107e"; s.onload = () => res(); s.onerror = () => res(); document.head.appendChild(s); }))).then(() => { qaOk = true; }));
  // Xáo vị trí đáp án một lần (cố định theo từng câu) để đáp án đúng không luôn nằm ở cùng một chỗ.
  const qaMix = {};
  const qaBank = (v) => {
    const raw = window.VIDEO_QUIZ && window.VIDEO_QUIZ[v.id]; if (!raw) return null;
    return qaMix[v.id] || (qaMix[v.id] = raw.map((q, k) => {
      let h = 7; for (const ch of v.id + k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const idx = q.o.map((_, j) => j); for (let j = idx.length - 1; j > 0; j--) { h = (h * 1103515245 + 12345) >>> 0; const r = (h >>> 8) % (j + 1); [idx[j], idx[r]] = [idx[r], idx[j]]; }
      return { q: q.q, e: q.e, o: idx.map((j) => q.o[j]), a: idx.indexOf(q.a) };
    }));
  };
  const qaSt = (v) => { const u = Core.S.ui.vlQA || (Core.S.ui.vlQA = {}); return u[v.id] || (u[v.id] = { ans: [], sub: false }); };
  function qaHtml(v) {
    const b = qaBank(v);
    if (!b) return `<div class="vl-imp"><h3>Video này chưa có câu hỏi hiểu nội dung</h3><p class="vl-note">Mình chỉ soạn câu hỏi sau khi đọc hết phụ đề của từng video nên chưa phủ hết mọi video. Bạn có thể xem video, luyện Dictation/Shadowing hoặc thử chế độ <b>Nghe chọn câu</b>.</p><div class="vl-btns"><button type="button" class="gpghost" data-act="vl-mode" data-v="quiz">Nghe chọn câu</button></div></div>`;
    const s = qaSt(v), got = s.ans.filter((x) => x >= 0).length, sc = b.reduce((t, q, k) => t + (s.ans[k] === q.a ? 1 : 0), 0);
    return `<div class="vl-qa"><div class="vl-qahd"><b>Trắc nghiệm</b><small>${s.sub ? `Điểm ${sc}/${b.length}` : `${got}/${b.length} đã chọn`}</small></div>
      ${b.map((q, k) => `<div class="vl-qq"><p class="vl-q"><em>${k + 1}.</em> <span class="zh">${esc(q.q)}</span></p><div class="vl-opts">${q.o.map((o, j) => `<button type="button" class="vl-opt ${s.sub ? (j === q.a ? "ok" : j === s.ans[k] ? "no" : "") : (s.ans[k] === j ? "on" : "")}" data-act="vl-qa" data-v="${k}:${j}" ${s.sub ? "disabled" : ""}><i>${"ABCD"[j]}</i><span class="zh">${esc(o)}</span></button>`).join("")}</div>${s.sub ? `<div class="vl-res ${s.ans[k] === q.a ? "ok" : "no"}"><strong>${s.ans[k] === q.a ? "Đúng" : s.ans[k] >= 0 ? "Sai" : "Chưa chọn"}</strong> · đáp án ${"ABCD"[q.a]}<p class="vl-note">${esc(q.e || "")}</p></div>` : ""}</div>`).join("")}
      <div class="vl-btns">${s.sub ? `<button type="button" class="gpgo" data-act="vl-qaredo">Làm lại</button>` : `<button type="button" class="gpgo" data-act="vl-qasub">Nộp bài (${got}/${b.length})</button>`}</div></div>`;
  }
  const prog = (v) => v.prog || (v.prog = { done: 0, ok: 0 });
  const pct = (v) => (v.subs.length ? Math.min(100, Math.round(prog(v).done / v.subs.length * 100)) : 0);
  const latest = () => { const a = list(); let b = -1; a.forEach((v, k) => { if (b < 0 || (v.ts || 0) > (a[b].ts || 0)) b = k; }); return b; };
  const timedAny = (v) => v.subs.some((x) => x.s >= 0);
  const img = (id) => `<span class="vl-th"><span class="vl-ph">${picOr("video")}</span><img loading="lazy" src="${thumb(id)}" alt="" onerror="this.remove()"></span>`;

  // Video gợi ý: id đã kiểm tra thật qua oEmbed của YouTube (ngày 03/11/2026). Chưa có phụ đề, bấm vào để xem rồi dán phụ đề để luyện.
  const BASE = [
    ["rbLlUXT72C4", "HSK1 | 我的家 My Home", "Mandarin Click", "HSK 1"], ["A2QJ8Mjl19Y", "Mandarin Dialog for Beginners: Nǐ hǎo", "Meet Mandarin", "HSK 1"],
    ["cADmN8CU7HY", "Hội thoại ngắn HSK1 theo giáo trình chuẩn", "An Khả Hy", "HSK 1"], ["o51Dsn7YTjw", "玛丽的生活 | Slow Chinese Stories", "Mandarin Click", "HSK 1"],
    ["PcergOJuC1M", "一周的生活 | Slow Chinese Stories", "Mandarin Click", "HSK 1"], ["MYQrQvbR8Vk", "我的一天 My Daily Routine", "Chinese Daily Podcast", "HSK 2"],
    ["gnCXffOg7T8", "25 分钟日常生活中文对话", "Say Mandarin", "HSK 2"], ["zqTSj-9qv_0", "Is He That Busy? HSK 2 Dialogue", "Teacher Yu Chinese", "HSK 2"],
    ["du45G6iCNN4", "HSK 2 Lesson 2: Hospital Conversation", "Teacher Yu Chinese", "HSK 2"], ["ETiCICpcmmc", "HSK3 | 我的生活 My Life", "Mandarin Click", "HSK 3"],
    ["og6HV26xbd4", "HSK3 | 留学生玛丽 Mary, a student abroad", "Mandarin Click", "HSK 3"], ["bFcy4GfN8Zg", "Chinese Listening Intermediate, HSK 3", "Everyday Chinese", "HSK 3"],
    ["1lX_9seD_6Y", "七夕节 Qixi Festival | Slow Chinese", "Chinese Panda Podcast", "Nói chậm"], ["GcZr3EINbP8", "小步学中文 | Slow Chinese Listening", "Chinese Panda Podcast", "Nói chậm"],
  ];
  // Danh sách dài hơn nằm trong js/videolist.js (window.VIDEO_FEAT, mỗi mục [id, tên, kênh, nhóm]), nạp khi mở trang Video.
  let FEAT = BASE.slice(), CC = new Set(), fl = "Tất cả", fq = "", fmax = 12, featP = null;
  const mergeFeat = () => { const have = new Set(BASE.map((f) => f[0])), all = (window.VIDEO_FEAT || []).concat(window.VIDEO_EXTRA || []); CC = new Set(all.filter((f) => f[5]).map((f) => f[0])); FEAT = BASE.concat(all.filter((f) => !have.has(f[0]))).sort((a, b) => (CC.has(b[0]) ? 1 : 0) - (CC.has(a[0]) ? 1 : 0)); };
  const loadFeat = () => featP || (featP = new Promise((res) => { if (window.VIDEO_FEAT) { mergeFeat(); return res(); } const s = document.createElement("script"); s.src = "js/videolist.js?v=" + "20261105b"; s.onload = () => { mergeFeat(); res(); }; s.onerror = () => res(); document.head.appendChild(s); }));
  const FLS = () => ["Tất cả", "Có phụ đề", ...new Set(FEAT.map((f) => f[3]))];
  const featHit = () => { const q = fq.trim().toLowerCase(); return FEAT.filter((f) => (fl === "Tất cả" || (fl === "Có phụ đề" ? CC.has(f[0]) : f[3] === fl)) && (!q || (f[1] + " " + f[2]).toLowerCase().includes(q))); };
  const featHtml = () => {
    const all = featHit(), cards = all.slice(0, fmax).map((f) => `<button type="button" class="vl-fc" data-act="vl-feat" data-v="${f[0]}"><span class="vl-th"><span class="vl-ph">${picOr("video")}</span><img loading="lazy" src="${thumb(f[0])}" alt="" onerror="this.remove()"><i class="vl-play"></i>${f[4] ? `<i class="vl-dur">${esc(f[4])}</i>` : ""}${CC.has(f[0]) ? `<i class="vl-cc" title="Có phụ đề tiếng Trung, web tự lấy được">CC</i>` : ""}<em class="vl-lv">${esc(f[3])}</em></span><b>${esc(f[1])}</b><small>${esc(f[2])}</small></button>`).join("");
    return (cards || `<p class="vl-note">Không có video phù hợp.</p>`) + (all.length > fmax ? `<button type="button" class="gpghost vl-more" data-act="vl-more">Xem thêm (${all.length - fmax} video nữa)</button>` : "");
  };
  const paintFeat = () => { const g = $("vl-fgrid"), c = $("vl-fchips"); if (g) g.innerHTML = featHtml(); if (c) c.innerHTML = FLS().map((f) => `<button type="button" class="${f === fl ? "on" : ""}" data-act="vl-fl" data-v="${f}">${f}</button>`).join(""); const n = $("vl-fcount"); if (n) n.textContent = `${featHit().length} video`; };
  // ---------- Trang chính ----------
  const SEARCH = [
    ...[1, 2, 3, 4, 5, 6].map((n) => [`HSK ${n}`, `Nghe tiếng Trung trình độ HSK ${n}`, `HSK ${n} 听力 tiếng Trung có phụ đề`]),
    ["Hội thoại", "Giao tiếp hằng ngày", "hội thoại tiếng Trung hằng ngày có phụ đề"], ["Du lịch", "Du lịch, hỏi đường", "tiếng Trung du lịch hỏi đường có phụ đề"],
    ["Ẩm thực", "Gọi món, nhà hàng", "tiếng Trung gọi món nhà hàng có phụ đề"], ["Công việc", "Công sở, phỏng vấn", "tiếng Trung công sở phỏng vấn có phụ đề"],
    ["Nói chậm", "Tin tức, kể chuyện nói chậm", "slow Chinese 慢速中文 có phụ đề"],
  ];
  function view() {
    cleanup(); const a = list(), li = latest(), l = a[li];
    const now = l ? `<div class="vl-now">${img(l.id)}<div class="vl-nowi"><b>${esc(l.title)}</b><small>${l.subs.length ? `${prog(l).done}/${l.subs.length} câu · đúng ${prog(l).ok}` : "Chưa có phụ đề"}</small><div class="vl-bar"><i style="width:${pct(l)}%"></i></div><div class="vl-btns"><button type="button" class="gpgo" data-act="vl-open" data-v="${li}">${ic("play")} Nghe tiếp</button><button type="button" class="gpghost" data-act="vl-edit" data-v="${li}">Sửa phụ đề</button></div></div></div>`
      : `<div class="vl-empty"><span class="vl-ph big">${picOr("video")}</span><p><b>Chưa có video nào.</b><br>Dán link YouTube, dán phụ đề tiếng Trung rồi luyện nghe chép hoặc nhại theo từng câu.</p><button type="button" class="gpgo" data-act="vl-add">Dán link YouTube</button></div>`;
    const modes = MODES.map((m) => `<button type="button" class="vl-mrow" data-act="vl-start" data-v="${m[0]}"><span class="gpico">${picOr(m[3])}</span><span><b>${m[1]}</b><small>${m[2]}</small></span></button>`).join("");
    const ex = SEARCH.map((s, k) => `<a class="vl-ex t${k % 6}" href="https://www.youtube.com/results?search_query=${encodeURIComponent(s[2])}" target="_blank" rel="noopener noreferrer"><b>${esc(s[0])}</b><small>${esc(s[1])}</small><i>Tìm trên YouTube ↗</i></a>`).join("");
    const mine = a.length ? a.map((v, k) => `<article class="vl-card">${img(v.id)}<b>${esc(v.title)}</b><small>${v.subs.length ? `${v.subs.length} câu · hoàn thành ${pct(v)}%` : "Chưa có phụ đề"}</small><div class="vl-bar"><i style="width:${pct(v)}%"></i></div><div class="vl-btns"><button type="button" class="gpgo" data-act="vl-open" data-v="${k}">${ic("play")} Học</button><button type="button" class="gpghost" data-act="vl-edit" data-v="${k}">Sửa</button><button type="button" class="gpghost vl-del" data-act="vl-del" data-v="${k}" aria-label="Xóa video">Xóa</button></div></article>`).join("") : `<p class="vl-note">Video bạn thêm sẽ hiện ở đây, lưu ngay trên máy này.</p>`;
    AppKit.show([], `<div class="gp vl">
      <header class="gphead"><div class="gpline"><span class="gpico">${picOr("video")}</span><h1>Dictation &amp; Shadowing</h1><span class="gpchip">${ic("play")} ${a.length} video</span><span class="gpgrow"></span>
        <button type="button" class="gpghost" data-act="vl-mine">Video của tôi</button><button type="button" class="gpghost" data-act="vl-add">Dán link YouTube</button><button type="button" class="gpnext" data-act="vl-resume">${ic("play")} Nghe tiếp</button></div>
        </header>
      <div class="vl-two"><section class="gpcard"><div class="gphd"><h2>Đang học</h2></div>${now}</section>
        <section class="gpcard"><div class="gphd"><h2>Chọn cách học</h2></div><div class="vl-modes">${modes}</div></section></div>
      <section class="gpcard"><div class="gphd"><h2>Video nổi bật</h2><small id="vl-fcount"></small><span class="gpgrow"></span><label class="vl-fs"><input id="vl-fq" type="search" autocomplete="off" placeholder="Tìm video…" value="${esc(fq)}" aria-label="Tìm video"></label></div><div class="vl-fl" id="vl-fchips"></div><div class="vl-fg" id="vl-fgrid"></div></section>
      <section class="gpcard"><div class="gphd"><h2>Tìm thêm trên YouTube</h2><small>Mở YouTube để tìm video, rồi dán link vào đây</small></div><div class="vl-exg">${ex}</div></section>
      <section class="gpcard" id="vl-mine"><div class="gphd"><h2>Video của tôi</h2><span class="gpgrow"></span><button type="button" class="gpghost" data-act="vl-add">+ Thêm video</button></div><div class="vl-grid">${mine}</div></section></div>`);
    paintFeat(); loadFeat().then(() => { if ($("vl-fgrid")) paintFeat(); });
  }

  // ---------- Thêm / sửa video ----------
  function edit(vi) {
    cleanup(); editIdx = vi; const v = vi >= 0 ? list()[vi] : null;
    AppKit.show([["Video", "tab-root"], [v ? "Sửa phụ đề" : "Thêm video"]], `<div class="gp vl"><header class="gphead"><div class="gpline"><span class="gpico">${picOr("video")}</span><h1>${v ? "Sửa phụ đề" : "Thêm video YouTube"}</h1></div></header>
      <section class="gpcard vl-form">
        <label>Link YouTube<input id="vl-url" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://www.youtube.com/watch?v=… hoặc https://youtu.be/…" value="${esc(v ? v.url : "")}" ${v ? "disabled" : ""}></label>
        <label>Tên video <small>(bỏ trống thì tự lấy từ YouTube)</small><input id="vl-name" type="text" autocomplete="off" value="${esc(v ? v.title : "")}" placeholder="Ví dụ: Hội thoại mua sắm"></label>
        <label>Phụ đề tiếng Trung<textarea id="vl-subs" rows="12" spellcheck="false" placeholder="Dán phụ đề ở một trong các dạng:&#10;• SRT hoặc VTT (có dòng 00:00:01,000 --> 00:00:03,500)&#10;• Mỗi dòng: 00:12 你好，很高兴认识你&#10;• Mỗi dòng một câu, không cần mốc giờ (nghe bằng giọng đọc của web)">${esc(v ? toText(v.subs) : "")}</textarea></label>
        <p class="vl-note">Có mốc giờ thì web tua đúng câu trong video. Không có mốc giờ thì Dictation và Shadowing dùng giọng đọc của web. Phụ đề chỉ lưu trên máy bạn.</p>
        <div class="vl-btns"><button type="button" class="gpgo" data-act="vl-save">Lưu</button><button type="button" class="gpghost" data-act="${v ? "vl-cur" : "tab-root"}">Hủy</button></div></section></div>`);
  }
  async function save() {
    if (saving) return; const g = (id) => ($(id) ? $(id).value : "");
    const v = editIdx >= 0 ? list()[editIdx] : null, url = g("vl-url").trim(), id = v ? v.id : getId(url);
    if (!id) return AppKit.toast("Link chưa đúng. Hãy dán link dạng youtube.com/watch?v=… hoặc youtu.be/…");
    const subs = parseSubs(g("vl-subs")); let title = g("vl-name").trim();
    saving = true; const b = root().querySelector('[data-act="vl-save"]'); if (b) { b.disabled = true; b.textContent = "Đang lưu…"; }
    if (!title) title = (await oembed(id)) || (v && v.title) || `Video YouTube ${id}`;
    saving = false; const a = list();
    let k = v ? editIdx : a.findIndex((x) => x.id === id), o = k >= 0 ? a[k] : null;
    if (!o) { o = { id, url: `https://www.youtube.com/watch?v=${id}`, title, subs, prog: { done: 0, ok: 0 }, ts: Date.now() }; a.push(o); k = a.length - 1; }
    else { if (subs.length || v) { if (subs.length !== o.subs.length) o.prog = { done: 0, ok: 0 }; o.subs = subs; } o.title = title; o.ts = Date.now(); }
    Core.save(); AppKit.toast(subs.length ? `Đã lưu ${subs.length} câu phụ đề.` : "Đã lưu video. Hãy thêm phụ đề để luyện."); watch(k, subs.length ? "dict" : "subs");
  }

  // ---------- Trang học một video ----------
  function watch(vi, mode) {
    const v = list()[vi]; if (!v) return view();
    cleanup(); cur.vi = vi; cur.mode = mode || cur.mode || "dict"; cur.tok++; const tok = cur.tok;
    const n = v.subs.length, d = prog(v).done; cur.i = n && d < n ? d : 0; resetD(); v.ts = Date.now(); Core.save();
    AppKit.show([["Video", "tab-root"], [v.title]], `<div class="gp vl">
      <header class="gphead vl-head"><div class="gpline"><span class="gpico">${picOr("video")}</span><h1 class="vl-title" title="${esc(v.title)}">${esc(v.title)}</h1><span class="gpchip">${v.subs.length} câu</span></div>
        <div class="vl-tabs" id="vl-tabs">${MODES.map((m) => `<button type="button" data-act="vl-mode" data-v="${m[0]}" class="${cur.mode === m[0] ? "on" : ""}">${picOr(m[3])}<span>${m[1]}</span></button>`).join("")}</div></header>
      <div class="vl-cols"><div class="vl-left"><div class="vl-vidbox"><div class="vl-vid" id="vl-vid"><div id="vl-yt"></div></div>
        <div class="vl-ctl2"><button type="button" class="vl-cb" data-act="vl-prev" aria-label="Câu trước" title="Câu trước">${ICO.prev}</button><button type="button" class="vl-cb big" id="vl-pp" data-act="vl-pp" aria-label="Phát hoặc dừng" title="Phát / dừng">${ICO.play}</button><button type="button" class="vl-cb" data-act="vl-nextq" aria-label="Câu sau" title="Câu sau">${ICO.next}</button><button type="button" class="vl-cb ${cur.loop ? "on" : ""}" id="vl-loop" data-act="vl-loop" aria-label="Lặp câu" title="Lặp lại câu đang chọn">${ICO.loop}</button>
          <span class="vl-seekw"><input id="vl-seek" class="vl-seek" type="range" min="0" max="1000" value="0" aria-label="Tua video"><span id="vl-time" class="vl-time">00:00 / 00:00</span></span></div>
        <div class="vl-ctl"><span class="vl-rates" id="vl-rates">${[0.75, 1, 1.25].map((r) => `<button type="button" class="${cur.rate === r ? "on" : ""}" data-act="vl-rate" data-v="${r}">${r}x</button>`).join("")}</span><span class="gpgrow"></span><a class="vl-yt" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">Mở trên YouTube ↗</a></div></div>
        <section class="gpcard vl-panel" id="vl-panel"></section></div>
        <aside class="gpcard vl-list" id="vl-list"></aside></div></div>`);
    root()._cleanup = cleanup;
    loadYT().then(() => {
      if (cur.tok !== tok || !$("vl-yt")) return;
      P = new YT.Player("vl-yt", { videoId: v.id, width: "100%", height: "100%", playerVars: { playsinline: 1, rel: 0 }, events: { onReady: () => { if (cur.tok !== tok) return; ready = true; try { P.setPlaybackRate(cur.rate); } catch (e) {} clearInterval(tk); tk = setInterval(() => tick(tok), 300); } } });
    }).catch(() => { const b = $("vl-vid"); if (b && cur.tok === tok) b.innerHTML = `<p class="vl-fail">Không tải được trình phát YouTube (cần có mạng). Bạn vẫn luyện được bằng giọng đọc của web.</p>`; });
    paintList(); paintPanel();
    cur.auto = ""; if (!n && !tried.has(v.id)) startAuto();
  }
  // Phụ đề đã lấy sẵn (có mốc thời gian) nằm trong js/subs/<id>.js, nạp theo từng video; không cần dịch vụ bên ngoài.
  function bundled(id) {
    return new Promise((res) => {
      const pick = () => { const a = window.VIDEO_SUBS && window.VIDEO_SUBS[id]; res(a && a.length ? a.map((x) => ({ s: x[0], e: x[1], t: x[2] })) : null); };
      if (window.VIDEO_SUBS && window.VIDEO_SUBS[id]) return pick();
      if (!/^[\w-]{11}$/.test(id)) return res(null);
      const s = document.createElement("script"); s.src = "js/subs/" + id + ".js?v=20261107a"; s.onload = pick; s.onerror = () => res(null); document.head.appendChild(s);
    });
  }
  const tried = new Set();
  function startAuto() {
    const v = cv(), tok = cur.tok, vi = cur.vi; if (!v || v.subs.length || cur.auto === "loading") return;
    tried.add(v.id); cur.auto = "loading"; paintPanel();
    bundled(v.id).then((b) => b || autoSubs(v.id)).then((subs) => {
      if (cur.tok !== tok || cur.vi !== vi) return;
      if (subs && subs.length && !v.subs.length) { v.subs = subs; v.prog = { done: 0, ok: 0 }; Core.save(); cur.auto = ""; AppKit.toast(`Đã lấy tự động ${subs.length} câu phụ đề.`); watch(vi, cur.mode === "qa" || cur.mode === "subs" ? cur.mode : "dict"); }
      else { cur.auto = "fail"; paintPanel(); }
    });
  }
  function paintList() {
    const el = $("vl-list"), v = cv(); if (!el || !v) return;
    el.innerHTML = `<div class="gphd"><h2>Phụ đề</h2><small>${v.subs.length} câu</small><span class="gpgrow"></span><button type="button" class="gpghost" data-act="vl-edit" data-v="${cur.vi}">Sửa phụ đề</button></div>
      ${v.subs.length ? `<div class="vl-rows">${v.subs.map((x, k) => `<button type="button" class="vl-row ${k === cur.i ? "on" : ""}" data-act="vl-seg" data-v="${k}"><em>${x.s >= 0 ? mmss(x.s) : k + 1}</em><span>${esc((cur.mode === "dict" || cur.mode === "quiz") && k >= prog(v).done ? "• • •" : x.t)}</span></button>`).join("")}</div>` : `<p class="vl-note">Các câu phụ đề sẽ hiện ở đây sau khi bạn dán phụ đề ở khung bên trái.</p>`}`;
    markList();
  }
  function markList() {
    const rows = document.querySelectorAll("#vl-list .vl-row"), v0 = cv(), hi = v0 && cur.mode === "dict" ? gEnd(v0) : cur.i; rows.forEach((r, k) => r.classList.toggle("on", k >= cur.i && k <= hi));
    const on = rows[cur.i], box = document.querySelector("#vl-list .vl-rows");
    if (on && box) { const a = on.offsetTop - box.offsetTop; if (a < box.scrollTop || a + on.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = Math.max(0, a - 40); }
  }
  const nav = () => `<div class="vl-btns"><button type="button" class="gpghost" data-act="vl-prev" ${cur.i ? "" : "disabled"}>${ic("chevron-left")} Trước</button><button type="button" class="gpnext" data-act="vl-nextq">${cur.i + 1 >= cur.n ? "Xong" : "Tiếp"} ${ic("chevron-right")}</button></div>`;
  function paintPanel() {
    const el = $("vl-panel"), v = cv(); if (!el || !v) return; const n = v.subs.length; cur.n = n;
    document.querySelectorAll("#vl-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.v === cur.mode));
    if (cur.mode === "qa") { if (!qaOk) { el.innerHTML = `<p class="vl-note">Đang tải câu hỏi…</p>`; loadQA().then(() => { if ($("vl-panel") && cur.mode === "qa") paintPanel(); }); return; } el.innerHTML = qaHtml(v); return; }
    if (!n && cur.auto === "loading") { el.innerHTML = `<div class="vl-imp vl-load"><span class="vl-spin"></span><div><h3>Đang lấy phụ đề tiếng Trung…</h3><p class="vl-note">Web đang hỏi YouTube qua dịch vụ công khai, thường mất vài giây.</p></div></div>`; return; }
    if (!n) {
      el.innerHTML = `<div class="vl-imp"><h3>${cur.auto === "fail" ? "Chưa lấy được phụ đề tự động" : "Dán phụ đề để bắt đầu luyện"}</h3>${cur.auto === "fail" ? `<p class="vl-note">Video có thể không có phụ đề tiếng Trung, hoặc dịch vụ công khai đang bận. Bạn thử lại hoặc dán phụ đề bên dưới.</p><div class="vl-btns"><button type="button" class="gpghost" data-act="vl-auto">Thử lấy lại</button></div>` : ""}
        <ol><li>Mở video trên YouTube, bấm <b>…Thêm</b> dưới video rồi chọn <b>Hiện bản chép lời</b>.</li><li>Bôi chọn toàn bộ bản chép lời, copy rồi dán vào ô dưới (hoặc chọn file .srt/.vtt).</li></ol>
        <textarea id="vl-imp" rows="7" spellcheck="false" placeholder="Dán phụ đề tiếng Trung ở đây (có mốc giờ thì web tua đúng câu; không có thì dùng giọng đọc của web)"></textarea>
        <div class="vl-btns"><label class="gpghost vl-file">Chọn file phụ đề<input type="file" id="vl-file" accept=".srt,.vtt,.txt,text/plain" hidden></label><button type="button" class="gpgo" data-act="vl-imp">Lưu và bắt đầu luyện</button></div>
        </div>`; return;
    }
    if (cur.i >= n) { const p = prog(v); el.innerHTML = `<div class="vl-done"><b>Hoàn thành!</b><p>Bạn đã làm ${n} câu, đúng ngay lần đầu ${p.ok} câu.</p><div class="vl-btns"><button type="button" class="gpgo" data-act="vl-restart">Làm lại từ đầu</button></div></div>`; return; }
    const g = cur.mode === "dict" ? gEnd(v) : cur.i, c = { t: cur.mode === "dict" ? gTxt(v) : v.subs[cur.i].t }, d = cur.d, head = `<div class="vl-ph2"><b>${g > cur.i ? `Câu ${cur.i + 1}–${g + 1}/${n}` : `Câu ${cur.i + 1}/${n}`}</b><small>${timedAny(v) ? "Nghe đoạn trong video" : "Nghe bằng giọng đọc của web"} · đúng ${prog(v).ok}</small></div>`;
    if (cur.mode === "dict") {
      const r = d.res, diff = d.shown || r ? [...c.t].map((ch, k) => (norm(ch) ? `<b class="${r && !d.shown ? (norm(d.val)[[...c.t].slice(0, k).filter((z) => norm(z)).length] === norm(ch) ? "ok" : "no") : ""}">${esc(ch)}</b>` : esc(ch))).join("") : "";
      el.innerHTML = `${head}<div class="vl-batch"><span>Nghe mấy câu rồi dừng:</span>${[1, 2, 3, 5].map((b) => `<button type="button" class="${bsz() === b ? "on" : ""}" data-act="vl-batch" data-v="${b}">${b} câu</button>`).join("")}</div>
        <div class="vl-btns"><button type="button" class="gpghost" data-act="vl-say">${ic("volume-2")} Nghe lại <kbd>Ctrl</kbd></button><button type="button" class="gpghost" data-act="vl-show">Hiện đáp án</button><button type="button" class="gpghost" data-act="vl-skip">Bỏ qua câu này</button></div>
        <input id="vl-in" class="vl-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" lang="zh" placeholder="Gõ lại câu bạn nghe được…" value="${esc(d.val)}" ${r && r.ok ? "disabled" : ""}>
        ${r ? `<div class="vl-res ${r.ok ? "ok" : "no"}"><strong>${r.ok ? "Đúng rồi!" : "Chưa đúng, thử lại nhé"}</strong><p class="zh">${diff}</p></div>` : d.shown ? `<div class="vl-res"><p class="zh">${esc(c.t)}</p></div>` : ""}
        <div class="vl-btns">${r && r.ok ? `<button type="button" class="gpgo" data-act="vl-nextq">Câu tiếp <kbd>Enter</kbd></button>` : `<button type="button" class="gpgo" data-act="vl-check">Kiểm tra <kbd>Enter</kbd></button>`}</div>`;
      const inp = $("vl-in"); if (inp && !inp.disabled) inp.focus();
    } else if (cur.mode === "quiz") {
      if (n < 2) { el.innerHTML = `<p class="vl-note">Quiz cần ít nhất 2 câu phụ đề. Bấm <b>Sửa phụ đề</b> để thêm.</p>`; return; }
      if (!d.opts) d.opts = quizOpts(v, cur.i);
      const picked = d.pick >= 0;
      el.innerHTML = `${head}<p class="vl-q">Bạn vừa nghe câu nào?</p><div class="vl-btns"><button type="button" class="gpghost" data-act="vl-say">${ic("volume-2")} Nghe lại</button></div>
        <div class="vl-opts">${d.opts.map((k, j) => `<button type="button" class="vl-opt ${picked ? (k === cur.i ? "ok" : k === d.pick ? "no" : "") : ""}" data-act="vl-pick" data-v="${k}" ${picked ? "disabled" : ""}><i>${"ABCD"[j]}</i><span class="zh">${esc(v.subs[k].t)}</span></button>`).join("")}</div>
        ${picked ? `<div class="vl-res ${d.pick === cur.i ? "ok" : "no"}"><strong>${d.pick === cur.i ? "Chính xác!" : "Chưa đúng, đáp án là câu được tô xanh"}</strong></div>` : ""}
        ${picked ? `<div class="vl-btns"><button type="button" class="gpnext" data-act="vl-nextq">${cur.i + 1 >= n ? "Xong" : "Câu tiếp"} ${ic("chevron-right")}</button></div>` : ""}`;
    } else if (cur.mode === "shadow") {
      const can = !!(navigator.mediaDevices && window.MediaRecorder);
      el.innerHTML = `${head}<p class="vl-big zh">${esc(c.t)}</p><div class="vl-btns"><button type="button" class="gpghost" data-act="vl-say">${ic("volume-2")} Nghe mẫu</button>${can ? `<button type="button" class="${rec ? "gpgo vl-rec" : "gpghost"}" data-act="vl-rec">${ic("mic")} ${rec ? "Dừng ghi" : "Ghi âm tôi"}</button>` : ""}</div>
        ${recUrl ? `<audio class="vl-audio" controls src="${recUrl}"></audio>` : ""}<p class="vl-note">${can ? "Bản ghi chỉ nằm trên máy bạn, không gửi đi đâu." : "Trình duyệt này không hỗ trợ ghi âm."}</p>${nav()}`;
    } else {
      el.innerHTML = `${head}<div class="vl-cap"><p class="zh">${esc(c.t)}</p></div><div class="vl-btns"><button type="button" class="gpghost" data-act="vl-say">${ic("volume-2")} Nghe câu này</button></div>${nav()}`;
    }
  }
  function go(k, play) {
    const v = cv(); if (!v) return; stopRec(); cur.i = Math.max(0, Math.min(v.subs.length, k)); resetD(); paintPanel(); markList();
    if (play && cur.i < v.subs.length) setTimeout(say, 250);
  }
  function done(v) { const p = prog(v); p.done = Math.max(p.done, gEnd(v) + 1); Core.save(); }

  function register() {
    const A = AppKit.actions;
    A.video = view;
    A["vl-mine"] = () => { const m = $("vl-mine"); if (m) m.scrollIntoView({ behavior: "smooth", block: "start" }); };
    A["vl-add"] = () => edit(-1); A["vl-edit"] = (v) => edit(+v); A["vl-save"] = save; A["vl-cur"] = () => watch(cur.vi);
    A["vl-open"] = (v) => watch(+v, "dict");
    A["vl-resume"] = () => { const k = latest(); if (k < 0) { AppKit.toast("Hãy thêm một video trước."); return edit(-1); } watch(k, cur.vi === k ? cur.mode : "dict"); };
    A["vl-start"] = (m) => { const k = latest(); if (k < 0) { AppKit.toast("Hãy thêm một video trước."); return edit(-1); } watch(k, m); };
    A["vl-auto"] = () => { cur.auto = ""; startAuto(); };
    A["vl-pp"] = () => { if (!P || !ready) return; clearInterval(tmr); seg = false; try { P.getPlayerState() === 1 ? P.pauseVideo() : P.playVideo(); } catch (e) {} };
    A["vl-loop"] = () => { cur.loop = !cur.loop; const b = $("vl-loop"); if (b) b.classList.toggle("on", cur.loop); AppKit.toast(cur.loop ? "Bật lặp lại câu đang chọn khi bấm Nghe." : "Đã tắt lặp câu."); };
    A["vl-rate"] = (r) => { cur.rate = +r; try { P && ready && P.setPlaybackRate(cur.rate); } catch (e) {} document.querySelectorAll("#vl-rates button").forEach((b) => b.classList.toggle("on", +b.dataset.v === cur.rate)); };
    A["vl-imp"] = () => {
      const v = cv(), subs = parseSubs(($("vl-imp") || {}).value); if (!v) return;
      if (!subs.length) return AppKit.toast("Hãy dán phụ đề tiếng Trung vào ô trước đã.");
      v.subs = subs; v.prog = { done: 0, ok: 0 }; Core.save(); AppKit.toast(`Đã lưu ${subs.length} câu phụ đề.`); watch(cur.vi, "dict");
    };
    document.addEventListener("change", (e) => {
      const t = e.target; if (!t) return;
      if (t.id === "vl-file" && t.files && t.files[0]) { const fr = new FileReader(); fr.onload = () => { const a = $("vl-imp"); if (a) a.value = String(fr.result || ""); AppKit.toast("Đã đọc file. Bấm Lưu và bắt đầu luyện."); }; fr.readAsText(t.files[0]); }
      if (t.id === "vl-seek") { try { const d = P && ready ? P.getDuration() : 0; if (d) { clearInterval(tmr); seg = false; P.seekTo(d * t.value / 1000, true); } } catch (er) {} seeking = false; }
    });
    document.addEventListener("input", (e) => { if (e.target && e.target.id === "vl-seek") seeking = true; });
    A["vl-fl"] = (f) => { fl = f; fmax = 12; paintFeat(); };
    A["vl-more"] = () => { fmax += 18; paintFeat(); };
    document.addEventListener("input", (e) => { if (e.target && e.target.id === "vl-fq") { fq = e.target.value; fmax = 12; paintFeat(); } });
    A["vl-feat"] = (id) => { const f = FEAT.find((x) => x[0] === id); if (!f) return; const a = list(); let k = a.findIndex((x) => x.id === id); if (k < 0) { a.push({ id, url: `https://www.youtube.com/watch?v=${id}`, title: f[1], subs: [], prog: { done: 0, ok: 0 }, ts: Date.now() }); k = a.length - 1; Core.save(); } watch(k, "subs"); };
    A["vl-del"] = (v) => { const x = list()[+v]; if (x && confirm(`Xóa video "${x.title}" khỏi máy này?`)) { list().splice(+v, 1); Core.save(); view(); } };
    A["vl-mode"] = (m) => { stopRec(); cur.mode = m; resetD(); paintPanel(); paintList(); if (m === "qa") loadQA(); if (m === "quiz") setTimeout(() => playSeg(cur.i), 250); };
    A["vl-qa"] = (x) => { const v = cv(), b = v && qaBank(v); if (!b) return; const [k, j] = String(x).split(":").map(Number), s = qaSt(v); if (s.sub) return; for (let t = 0; t < b.length; t++) if (s.ans[t] == null) s.ans[t] = -1; s.ans[k] = j; Core.save(); const y = window.scrollY; paintPanel(); window.scrollTo(0, y); };
    A["vl-qasub"] = () => { const v = cv(), b = v && qaBank(v); if (!b) return; const s = qaSt(v), n = s.ans.filter((x) => x >= 0).length; if (n < b.length && !confirm(`Bạn mới chọn ${n}/${b.length} câu. Vẫn nộp bài?`)) return; s.sub = true; for (let t = 0; t < b.length; t++) if (s.ans[t] == null) s.ans[t] = -1; const sc = b.reduce((t, q, k) => t + (s.ans[k] === q.a ? 1 : 0), 0); s.best = Math.max(s.best || 0, sc); Core.save(); paintPanel(); const e = $("vl-panel"); if (e) e.scrollIntoView({ behavior: "smooth", block: "start" }); };
    A["vl-qaredo"] = () => { const v = cv(); if (!v) return; const s = qaSt(v); s.ans = []; s.sub = false; Core.save(); paintPanel(); const e = $("vl-panel"); if (e) e.scrollIntoView({ behavior: "smooth", block: "start" }); };
    A["vl-pick"] = (k) => {
      const v = cv(), d = cur.d; if (!v || d.pick >= 0) return; d.pick = +k;
      if (!d.counted) { d.counted = true; const p = prog(v); if (d.pick === cur.i) p.ok++; p.done = Math.max(p.done, cur.i + 1); Core.save(); }
      paintPanel(); paintList();
    };
    A["vl-say"] = say;
    A["vl-batch"] = (b) => { Core.S.ui.vlBatch = +b; Core.save(); resetD(); paintPanel(); markList(); setTimeout(say, 200); };
    A["vl-seg"] = (k) => { stopRec(); cur.i = +k; resetD(); paintPanel(); markList(); say(); };
    A["vl-prev"] = () => go(cur.i - (cur.mode === "dict" ? bsz() : 1), true);
    A["vl-nextq"] = () => { const v = cv(); if (!v || !v.subs.length) return; if (cur.mode !== "dict") done(v); go(cur.i + (cur.mode === "dict" ? bsz() : 1), true); };
    A["vl-skip"] = () => { const v = cv(); if (!v) return; if (!cur.d.counted) done(v); go(cur.i + bsz(), true); };
    A["vl-restart"] = () => { const v = cv(); if (!v) return; v.prog = { done: 0, ok: 0 }; Core.save(); go(0, false); };
    A["vl-show"] = () => { cur.d.val = ($("vl-in") || {}).value || cur.d.val; cur.d.shown = true; paintPanel(); };
    A["vl-check"] = () => {
      const v = cv(), el = $("vl-in"), d = cur.d; if (!v || !v.subs[cur.i]) return; d.val = el ? el.value : d.val;
      if (!norm(d.val)) return AppKit.toast("Hãy gõ câu bạn nghe được trước đã.");
      const ok = norm(d.val) === norm(gTxt(v)), cnt = gEnd(v) - cur.i + 1; d.res = { ok };
      if (!d.counted) { d.counted = true; const p = prog(v); if (ok && !d.shown) p.ok += cnt; p.done = Math.max(p.done, gEnd(v) + 1); Core.save(); }
      paintPanel(); paintList();
    };
    A["vl-rec"] = async () => {
      if (rec) { rec.stop(); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks = [], tok = cur.tok;
        rec = new MediaRecorder(stream); rec.stream = stream; rec.ondataavailable = (e) => chunks.push(e.data);
        rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); rec = null; if (recUrl) URL.revokeObjectURL(recUrl); recUrl = URL.createObjectURL(new Blob(chunks, { type: chunks[0] && chunks[0].type })); if (cur.tok === tok) paintPanel(); };
        rec.start(); if (recUrl) { URL.revokeObjectURL(recUrl); recUrl = ""; } paintPanel();
      } catch (e) { rec = null; AppKit.toast("Không mở được micro. Hãy cho phép dùng micro cho trang này."); }
    };
    document.addEventListener("input", (e) => { if (e.target && e.target.id === "vl-in") cur.d.val = e.target.value; });
    document.addEventListener("keydown", (e) => {
      if (!$("vl-panel") || cur.mode !== "dict" || e.isComposing) return;
      if (e.key === "Enter" && e.target && e.target.id === "vl-in") { e.preventDefault(); if (e.target.disabled) return; A["vl-check"](); return; }
      if (e.key === "Enter" && cur.d.res && cur.d.res.ok && !(e.target && /^(BUTTON|A|TEXTAREA|INPUT)$/.test(e.target.tagName))) { e.preventDefault(); A["vl-nextq"](); return; }
      if (e.key === "Control" && !e.repeat && e.target && e.target.id === "vl-in") A["vl-say"]();
    });
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  return { view };
})();
window.VideoLab = VideoLab;
