// Chủ web tự thêm nội dung (không cần sửa mã): câu Gõ câu, từ vựng, ví dụ ngữ pháp, phụ đề video, trắc nghiệm video, video gợi ý, từ điển.
// Dữ liệu lưu ở Supabase (extra_sents cho câu Gõ câu; site_content cho các loại còn lại): ai cũng đọc, chỉ chủ ghi (xem huong-dan/supabase-noidung.sql).
// Lúc mở web, nội dung thêm được gộp vào các biến dữ liệu có sẵn (VOCAB, GXN, VIDEO_SUBS, VIDEO_QUIZ, VIDEO_EXTRA, DICTX, TOPICS). Lỗi mạng hoặc chưa chạy SQL thì bỏ qua êm.
// Nút "＋ Nội dung" chỉ hiện với chủ web (OWNER_EMAIL). Câu mới tự đọc bằng giọng máy; có mp3 riêng nếu đã tạo bằng tao-mp3-cau-moi.ps1.
window.ExtraSents = (() => {
  const cfg = window.CLOUD_CONFIG || {};
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const OWNER = String(window.OWNER_EMAIL || "").toLowerCase();
  const CL = () => (typeof Cloud !== "undefined" ? Cloud : null);   // Cloud là const toàn cục, không nằm trong window
  const isOwner = () => { try { const Cloud = CL(); return !!(Cloud && Cloud.user && (Cloud.realPerk === "owner" || String(Cloud.user.email || "").toLowerCase() === OWNER)); } catch (e) { return false; } };
  const sb = () => { try { const c = CL(); return c && c.db && c.db(); } catch (e) { return null; } };
  const base = () => (cfg.url || "").replace(/\/*$/, "") + "/rest/v1/";
  const get = async (tbl, q) => { try { if (!cfg.url || !cfg.anonKey) return []; const r = await fetch(base() + tbl + "?" + q, { headers: { apikey: cfg.anonKey, Authorization: "Bearer " + cfg.anonKey } }); const j = r.ok ? await r.json() : []; return Array.isArray(j) ? j : []; } catch (e) { return []; } };
  let rows = null, loadP = null, sc = null, scP = null;
  const fetchAll = () => rows ? Promise.resolve(rows) : loadP || (loadP = get("extra_sents", "select=id,topic,zh,vi&order=id.asc&limit=5000").then((r) => (rows = r)));
  const fetchSC = () => sc ? Promise.resolve(sc) : scP || (scP = get("site_content", "select=id,kind,key,data&order=id.asc&limit=5000").then((r) => (sc = r)));

  // ---------- mp3 riêng cho câu thêm ----------
  let have = null;
  const fnv = (bytes, seed) => { let h = seed >>> 0; for (const b of bytes) { h ^= b; h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
  const hashOf = (t) => { const b = new TextEncoder().encode(String(t).trim()); return fnv(b, 2166136261) + fnv(b, 3735928559); };
  const mp3 = (t) => { if (!have) return ""; const h = hashOf(t); return have.has(h) ? "audionew/" + h + ".mp3" : ""; };
  async function loadHave() {
    try { const b = String(window.AUDIO_BASE || "").trim(), bs = b ? b.replace(/\/*$/, "/") : ""; const r = await fetch(bs + "audionew/index.json"); if (r.ok) have = new Set(await r.json()); } catch (e) {}
  }
  const slug = (s) => "x" + [...String(s)].reduce((h, c) => ((h * 31 + c.charCodeAt(0)) >>> 0), 7).toString(36);
  async function merge(topics) {   // câu Gõ câu → các bộ chủ đề
    const list = await fetchAll();
    if (!list.length || !topics) return topics;
    if (!have) await loadHave();
    list.forEach((x) => {
      if (!x || !x.zh || !x.vi || !x.topic) return;
      let t = topics.find((y) => y.n === x.topic);
      if (!t) { t = { id: slug(x.topic), g: "life", n: x.topic, ic: "nhacua", s: [], _extra: 1 }; topics.push(t); }
      if (!t.s.some((p) => p[0] === x.zh)) { t.s.push([x.zh, x.vi]); t._p = null; }
    });
    return topics;
  }

  // ---------- Các loại nội dung ----------
  const vid = (s) => { const m = String(s).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || String(s).trim().match(/^([\w-]{11})$/); return m ? m[1] : ""; };
  const parts = (l) => l.split(/\s*[|｜\t]\s*/).map((x) => x.trim());
  const hasZh = (s) => /[㐀-鿿]/.test(s || "");
  const tsec = (s) => { const m = String(s).trim().match(/^(?:(\d+):)?(\d+):(\d+)(?:[.,](\d+))?$/); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + (m[4] ? +("0." + m[4]) : 0) : NaN; };
  const lastLetter = (p, re) => { for (let i = Math.min(p.length - 1, 6); i >= 3; i--) if (re.test(p[i])) return i; return -1; };   // chữ cái đáp án đúng: ô cuối cùng là một chữ cái ở vị trí 4 đến 7
  function eachLine(text, fn) { const bad = []; String(text).split(/\r?\n/).forEach((l, i) => { l = l.trim(); if (!l) return; if (!fn(l, i + 1)) bad.push(i + 1); }); return bad; }
  const KINDS = {
    sent: { label: "Câu cho Gõ câu", key: "Tên bộ câu", keyHint: "Du lịch (chọn bộ có sẵn hoặc gõ tên mới)", list: () => (window.TOPICS || []).map((t) => t.n), table: "extra_sents",
      help: "Mỗi dòng: chữ Hán | nghĩa Việt", ex: "我想喝茶。 | Tôi muốn uống trà.\n你叫什么名字？ | Bạn tên là gì?",
      parse(text) { const out = []; const bad = eachLine(text, (l) => { const p = parts(l); if (p.length < 2 || !hasZh(p[0]) || !p[1]) return 0; out.push({ zh: p[0], vi: p.slice(1).join(" | ") }); return 1; }); return { out, bad }; },
      row: (k, d) => ({ topic: k, zh: d.zh, vi: d.vi }), show: (r) => `${r.zh} · ${r.vi} (${r.topic})` },
    vocab: { label: "Từ vựng", key: "Cấp HSK (số 1 đến 7)", keyHint: "1", list: () => ["1", "2", "3", "4", "5", "6", "7"],
      help: "Mỗi dòng: chữ Hán | pinyin | nghĩa Việt | loại từ (không bắt buộc) | câu ví dụ | pinyin câu ví dụ | nghĩa câu ví dụ", ex: "茶 | chá | trà | Danh từ | 我喝茶。 | Wǒ hē chá. | Tôi uống trà.",
      parse(text) { const out = []; const bad = eachLine(text, (l) => { const p = parts(l); if (p.length < 3 || !hasZh(p[0]) || !p[1] || !p[2]) return 0; const o = { z: p[0], p: p[1], v: p[2] }; if (p[3]) o.t = p[3]; if (p[4]) { o.e = p[4]; o.ep = p[5] || ""; o.ev = p[6] || ""; } out.push(o); return 1; }); return { out, bad }; },
      show: (r) => `${r.data.z} ${r.data.p} · ${r.data.v} (HSK ${r.key})` },
    gram: { label: "Ví dụ ngữ pháp", key: "Tên điểm ngữ pháp (đúng như trong web)", keyHint: "“是”字句", list: () => Object.keys((window.CURR && CURR.gd) || {}),
      help: "Mỗi dòng: câu tiếng Trung | nghĩa Việt. Thêm vào điểm ngữ pháp đã có, dùng cho phần Luyện ngữ pháp.", ex: "他是我的老师。 | Ông ấy là thầy giáo của tôi.",
      parse(text) { const out = []; const bad = eachLine(text, (l) => { const p = parts(l); if (p.length < 2 || !hasZh(p[0]) || !p[1]) return 0; out.push([p[0], p.slice(1).join(" | ")]); return 1; }); return { out, bad }; },
      show: (r) => `${r.data[0]} · ${r.data[1]} (${r.key})` },
    sub: { label: "Phụ đề video", key: "Link hoặc mã video YouTube", keyHint: "https://www.youtube.com/watch?v=...", vkey: 1,
      help: "Mỗi dòng: thời điểm | lời thoại. Thời điểm dạng 0:03 hoặc 1:25 (phút:giây). Có thể dán cả tệp .srt.", ex: "0:00 | 大家好，欢迎来到今天的节目。\n0:04 | 今天我们聊一聊学习汉语。",
      parse(text) {
        const lines = []; let bad = [];
        const srt = /-->/.test(text);
        if (srt) { String(text).replace(/\r/g, "").split(/\n{2,}/).forEach((b) => { const m = b.match(/(\d+:\d+:\d+[.,]\d+)\s*-->\s*(\d+:\d+:\d+[.,]\d+)\s*\n([\s\S]+)/); if (m) lines.push([+tsec(m[1]).toFixed(1), +tsec(m[2]).toFixed(1), m[3].replace(/\n/g, "").trim()]); }); }
        else bad = eachLine(text, (l) => { const p = parts(l); const t = tsec(p[0]); if (isNaN(t) || !p[1]) return 0; lines.push([t, 0, p.slice(1).join(" | ")]); return 1; });
        if (!srt) lines.forEach((x, i) => { x[1] = lines[i + 1] ? lines[i + 1][0] : x[0] + 4; });
        return { out: lines.length ? [lines] : [], bad };
      }, show: (r) => `${(r.data || []).length} dòng phụ đề (video ${r.key})` },
    quiz: { label: "Trắc nghiệm video", key: "Link hoặc mã video YouTube", keyHint: "https://www.youtube.com/watch?v=...", vkey: 1,
      help: "Mỗi dòng một câu: câu hỏi | đáp án A | đáp án B | đáp án C | đáp án D | chữ cái đáp án đúng (A, B, C hoặc D) | giải thích (không bắt buộc). Có thể ít hơn 4 đáp án.", ex: "他今天去哪儿？ | 学校 | 公司 | 医院 | 商店 | B | Anh ấy đi công ty.",
      parse(text) { const out = []; const bad = eachLine(text, (l) => { const p = parts(l); if (p.length < 4) return 0; const li = lastLetter(p, /^[A-Ha-h]$/); if (li < 0) return 0; const o = p.slice(1, li); const a = li > 0 ? p[li].toUpperCase().charCodeAt(0) - 65 : -1; if (!p[0] || o.length < 2 || a < 0 || a >= o.length) return 0; out.push({ q: p[0], o, a, e: p.slice(li + 1).join(" | ") }); return 1; }); return { out, bad }; },
      show: (r) => `${r.data.q} (video ${r.key})` },
    video: { label: "Video gợi ý", key: "", help: "Mỗi dòng: link YouTube | tên video | tên kênh | nhóm (ví dụ HSK 2) | thời lượng (ví dụ 12:30)", ex: "https://www.youtube.com/watch?v=abcdefghijk | Học tiếng Trung bài 1 | Kênh của tôi | HSK 1 | 10:05",
      parse(text) { const out = []; const bad = eachLine(text, (l) => { const p = parts(l); const id = vid(p[0] || ""); if (!id || !p[1]) return 0; out.push([id, p[1], p[2] || "", p[3] || "HSK 1", p[4] || ""]); return 1; }); return { out, bad }; },
      show: (r) => `${r.data[1]} (${r.data[3]})` },
    chengyu: { label: "Thành ngữ (trò Thành ngữ)", key: "", help: "Mỗi dòng: thành ngữ 4 chữ | pinyin | nghĩa Việt | giải thích (không bắt buộc) | câu ví dụ (không bắt buộc) | nghĩa câu ví dụ (không bắt buộc)", ex: "一举两得 | yī jǔ liǎng dé | Một công đôi việc | Một hành động đem lại hai kết quả tốt | 骑车上班一举两得。 | Đi xe đạp đi làm là một công đôi việc.",
      parse(text) { const out = []; const bad = eachLine(text, (l) => { const p = parts(l); if (p.length < 3 || [...p[0]].length !== 4 || !hasZh(p[0]) || !p[1] || !p[2]) return 0; const o = { zh: p[0], py: p[1], vi: p[2] }; if (p[3]) o.note = p[3]; if (p[4]) { o.ex = p[4]; o.exv = p[5] || ""; } out.push(o); return 1; }); return { out, bad }; },
      show: (r) => `${r.data.zh} · ${r.data.vi}` },
    trivia: { label: "Câu hỏi kiến thức (trò Bàn cờ)", key: "", help: "Mỗi dòng: câu hỏi | đáp án A | đáp án B | đáp án C | đáp án D | chữ cái đáp án đúng (A, B, C hoặc D) | giải thích (không bắt buộc). Có thể 2 đến 4 đáp án.", ex: "Thủ đô của Trung Quốc là gì? | Thượng Hải | Bắc Kinh | Quảng Châu | Thâm Quyến | B | Bắc Kinh là thủ đô.",
      parse(text) { const out = []; const bad = eachLine(text, (l) => { const p = parts(l); if (p.length < 4) return 0; const li = lastLetter(p, /^[A-Da-d]$/); if (li < 0) return 0; const o = p.slice(1, li); const a = p[li].toUpperCase().charCodeAt(0) - 65; if (!p[0] || o.length < 2 || a >= o.length) return 0; out.push([p[0], o, a, p.slice(li + 1).join(" | ")]); return 1; }); return { out, bad }; },
      show: (r) => r.data[0] },
    dict: { label: "Từ điển (cụm ví dụ)", key: "Từ cần thêm cụm", keyHint: "茶", help: "Mỗi dòng một cụm: cụm tiếng Trung | pinyin | nghĩa Việt. Hiện ở mục cụm từ của từ này trong từ điển.", ex: "喝茶 | hē chá | uống trà\n红茶 | hóngchá | trà đen",
      parse(text) { const out = []; const bad = eachLine(text, (l) => { const p = parts(l); if (p.length < 3 || !hasZh(p[0])) return 0; out.push([p[0], p[1], p.slice(2).join(" | ")]); return 1; }); return { out, bad }; },
      show: (r) => `${r.data[0]} · ${r.data[2]} (${r.key})` }
  };

  // Gộp nội dung thêm vào các biến dữ liệu có sẵn (chạy sau khi mọi tệp dữ liệu đã nạp)
  // Từ vựng thêm: cấp 5 đến 7 nạp lười sau này và ghi đè VOCAB[lv], nên dùng accessor để luôn gộp lại phần thêm
  const EXV = {}, kept = {};
  const withEx = (arr, lv) => { const a = Array.isArray(arr) ? arr.slice() : []; (EXV[lv] || []).forEach((d) => { if (d && d.z && !a.some((x) => x.z === d.z)) a.push(d); }); return a; };
  function keepVocab(lv) {
    if (kept[lv]) return; kept[lv] = 1;
    let val = withEx(VOCAB[lv], lv);
    try { Object.defineProperty(VOCAB, lv, { configurable: true, enumerable: true, get: () => val, set: (v) => { val = withEx(v, lv); } }); } catch (e) { VOCAB[lv] = val; }
  }
  async function applyAll() {
    const list = await fetchSC(); if (!list.length) return;
    list.forEach((r) => {
      try {
        const d = r.data, k = r.kind;
        if (k === "vocab") { const lv = +r.key; window.VOCAB = window.VOCAB || {}; (EXV[lv] = EXV[lv] || []).push(d); keepVocab(lv); }
        else if (k === "chengyu") { if (window.CY && CY.chengyu && d && !CY.chengyu.some((x) => x.zh === d.zh)) CY.chengyu.push(d); }
        else if (k === "trivia") { window.TRIVIA_EXTRA = window.TRIVIA_EXTRA || []; TRIVIA_EXTRA.push(d); }
        else if (k === "gram") { window.GXN = window.GXN || {}; const a = GXN[r.key] || (GXN[r.key] = []); if (!a.some((x) => x[0] === d[0])) a.push(d); }
        else if (k === "sub") { window.VIDEO_SUBS = window.VIDEO_SUBS || {}; VIDEO_SUBS[r.key] = d; }
        else if (k === "quiz") { window.VIDEO_QUIZ = window.VIDEO_QUIZ || {}; const a = VIDEO_QUIZ[r.key] || (VIDEO_QUIZ[r.key] = []); if (!a.some((x) => x.q === d.q)) a.push(d); }
        else if (k === "video") { window.VIDEO_EXTRA = window.VIDEO_EXTRA || []; if (!VIDEO_EXTRA.some((x) => x[0] === d[0])) VIDEO_EXTRA.push(d); }
        else if (k === "dict") { window.DICTX = window.DICTX || {}; const e = DICTX[r.key] || (DICTX[r.key] = {}); const c = e.c || (e.c = []); if (!c.some((x) => x[0] === d[0])) c.push(d); }
      } catch (e) {}
    });
  }
  window.addEventListener("load", () => { applyAll(); });

  // ---------- Bảng quản trị của chủ ----------
  let wrap = null, fab = null, cur = "sent";
  const allNames = () => { const set = new Set((window.TOPICS || []).map((t) => t.n)); (rows || []).forEach((r) => set.add(r.topic)); return [...set]; };
  const keyList = () => (cur === "sent" ? allNames() : KINDS[cur].list ? KINDS[cur].list() : []);
  async function refreshList() {
    const box = wrap && wrap.querySelector("#xs-list"); if (!box) return;
    const K = KINDS[cur]; let items;
    if (cur === "sent") { rows = null; loadP = null; items = (await fetchAll()).map((r) => ({ id: r.id, t: K.show(r) })); }
    else { sc = null; scP = null; items = (await fetchSC()).filter((r) => r.kind === cur).map((r) => ({ id: r.id, t: K.show(r) })); }
    box.innerHTML = items.length ? items.slice(-60).reverse().map((r) => `<li><span>${esc(r.t)}</span><button type="button" data-del="${r.id}" aria-label="Xóa">Xóa</button></li>`).join("") : `<li>Chưa có mục nào bạn tự thêm.</li>`;
  }
  function paint() {
    const K = KINDS[cur], b = wrap.querySelector(".xs-box");
    b.querySelector("#xs-keywrap").style.display = K.key ? "" : "none";
    b.querySelector("#xs-keylab").textContent = K.key || "";
    b.querySelector("#xs-key").placeholder = K.keyHint || "";
    b.querySelector("#xs-names").innerHTML = keyList().map((n) => `<option value="${esc(n)}">`).join("");
    b.querySelector("#xs-help").innerHTML = esc(K.help) + `<br><small>Ví dụ:</small><pre>${esc(K.ex)}</pre>`;
    b.querySelector("#xs-text").value = ""; b.querySelector("#xs-msg").textContent = "";
    refreshList();
  }
  function open() {
    if (wrap) return;
    wrap = document.createElement("div"); wrap.id = "xs-wrap";
    wrap.innerHTML = `<div class="xs-box" role="dialog" aria-label="Thêm nội dung"><header><b>＋ Thêm nội dung cho web</b><button type="button" id="xs-x" aria-label="Đóng">✕</button></header>
      <label>Loại nội dung<select id="xs-kind">${Object.keys(KINDS).map((k) => `<option value="${k}">${KINDS[k].label}</option>`).join("")}</select></label>
      <label id="xs-keywrap"><span id="xs-keylab"></span><input id="xs-key" list="xs-names" autocomplete="off"><datalist id="xs-names"></datalist></label>
      <div id="xs-help"></div>
      <textarea id="xs-text" rows="9" aria-label="Nội dung"></textarea>
      <p id="xs-msg" role="status"></p><div class="xs-act"><button type="button" id="xs-save" class="primary">Lưu</button></div>
      <h4>Đã thêm (60 mục gần nhất)</h4><ul id="xs-list"><li>Đang tải…</li></ul></div>`;
    document.body.appendChild(wrap);
    const msg = (t, bad) => { const m = wrap.querySelector("#xs-msg"); m.textContent = t; m.style.color = bad ? "#c0392b" : "#1e8449"; };
    wrap.querySelector("#xs-kind").addEventListener("change", (e) => { cur = e.target.value; paint(); });
    wrap.addEventListener("click", async (e) => {
      const t = e.target, K = KINDS[cur];
      if (t === wrap || t.id === "xs-x") { wrap.remove(); wrap = null; return; }
      const c = sb();
      if (t.dataset && t.dataset.del) {
        if (!c) return msg("Chưa đăng nhập.", 1);
        const { error } = await c.from(K.table || "site_content").delete().eq("id", Number(t.dataset.del));
        if (error) return msg("Không xóa được: " + error.message, 1);
        msg("Đã xóa. Tải lại trang (Ctrl+F5) để thấy thay đổi."); return refreshList();
      }
      if (t.id !== "xs-save") return;
      let key = wrap.querySelector("#xs-key").value.trim();
      if (K.vkey) { key = vid(key); if (!key) return msg("Hãy dán link YouTube hoặc mã video 11 ký tự.", 1); }
      else if (K.key && !key) return msg("Hãy điền: " + K.key + ".", 1);
      if (cur === "vocab" && !/^[1-7]$/.test(key)) return msg("Cấp HSK phải là số từ 1 đến 7.", 1);
      const { out, bad } = K.parse(wrap.querySelector("#xs-text").value);
      if (!out.length && !bad.length) return msg("Chưa có nội dung.", 1);
      if (bad.length) return msg("Dòng " + bad.join(", ") + " sai dạng, hãy xem “Mỗi dòng” và ví dụ ở trên rồi sửa. Chưa lưu gì cả.", 1);
      if (!c) return msg("Bạn cần đăng nhập bằng email chủ web.", 1);
      t.disabled = true;
      const recs = out.map((d) => (K.table ? K.row(key, d) : { kind: cur, key: key || "", data: d }));
      const { error } = await c.from(K.table || "site_content").insert(recs);
      t.disabled = false;
      if (error) return msg(/extra_sents|site_content|relation|does not exist/i.test(error.message) ? "Chưa chạy tệp supabase-noidung.sql (xem hướng dẫn)." : /row-level|policy|permission/i.test(error.message) ? "Tài khoản này không phải chủ web, hoặc chưa chạy supabase-chu.sql." : "Lỗi: " + error.message, 1);
      wrap.querySelector("#xs-text").value = ""; msg("Đã lưu " + out.length + " mục. Tải lại trang (Ctrl+F5) để thấy.");
      refreshList();
    });
    paint();
  }
  function tick() {
    const ok = isOwner();
    if (false && ok && !fab) { fab = document.createElement("button"); fab.id = "xs-fab"; fab.type = "button"; fab.title = "Thêm nội dung cho web"; fab.textContent = "＋ Nội dung"; fab.onclick = open; document.body.appendChild(fab); }
    if (!ok && fab) { fab.remove(); fab = null; if (wrap) { wrap.remove(); wrap = null; } }
  }
  const st = document.createElement("style");
  st.textContent = `#xs-fab{position:fixed;right:14px;bottom:112px;z-index:9000;padding:8px 12px;border-radius:20px;border:0;background:#1e8449;color:#fff;font:600 13px system-ui;box-shadow:0 2px 8px #0004;cursor:pointer}
  #xs-wrap{position:fixed;inset:0;z-index:9500;background:#0007;display:flex;align-items:center;justify-content:center;padding:12px}
  .xs-box{background:var(--card,#fff);color:var(--ink,#222);max-width:680px;width:100%;max-height:92vh;overflow:auto;border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
  .xs-box header{display:flex;justify-content:space-between;align-items:center}.xs-box label{display:flex;flex-direction:column;gap:4px;font-size:14px}
  .xs-box input,.xs-box textarea,.xs-box select{font:inherit;padding:8px;border:1px solid #8885;border-radius:8px;background:transparent;color:inherit}
  .xs-box pre{margin:2px 0;padding:6px 8px;background:#8881;border-radius:6px;white-space:pre-wrap;font-size:12px}#xs-help{font-size:13px}
  .xs-box ul{list-style:none;margin:0;padding:0;font-size:13px}.xs-box li{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid #8883}
  .xs-box li button{border:0;background:none;color:#c0392b;cursor:pointer}.xs-box h4{margin:4px 0}#xs-msg{min-height:1.2em;margin:0;font-size:13px}`;
  document.head.appendChild(st);
  setInterval(tick, 1500); setTimeout(tick, 600);
  return { merge, fetchAll, mp3, hashOf, applyAll, KINDS, open: () => { if (isOwner()) open(); } };
})();
