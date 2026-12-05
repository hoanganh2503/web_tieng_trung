// Sửa nội dung trực tiếp (chỉ chủ web): bật nút bút chì trên thanh trên cùng (hoặc Ctrl+Shift+E), bấm vào chữ nào thì sửa chữ đó.
// Chỉ sửa được chữ có trong dữ liệu bài học (từ vựng, nghĩa, câu ví dụ, bản dịch, ngữ pháp...). Sửa một lần là đổi ở mọi chỗ dùng đúng chữ đó.
// Bản sửa lưu ở Supabase, bảng site_content (kind = "fix", key = chữ gốc, data = { to: chữ mới }): ai cũng đọc, chỉ chủ ghi.
// Máy nào đã mở web thì nhớ sẵn bản sửa (localStorage) để lần sau áp ngay khi mở, trước khi web dựng dữ liệu.
window.SuaTrucTiep = (() => {
  const LS = "yqx.fixes";
  const cfg = window.CLOUD_CONFIG || {};
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const OWNER = String(window.OWNER_EMAIL || "").toLowerCase();
  const CL = () => (typeof Cloud !== "undefined" ? Cloud : null);
  const isOwner = () => { try { const c = CL(); return !!(c && c.user && (c.realPerk === "owner" || String(c.user.email || "").toLowerCase() === OWNER)); } catch (e) { return false; } };
  const db = () => { try { const c = CL(); return c && c.db && c.db(); } catch (e) { return null; } };
  // Các biến dữ liệu bài học (có biến chỉ nạp khi cần)
  const ROOTS = ["VOCAB", "CURR", "GXN", "CY", "DICTX", "KICH", "KICHU", "TOPICS", "TATOEBA", "VIFIX", "BT", "MSUEX", "HZ", "VIDEO_SUBS", "VIDEO_QUIZ", "VIDEO_EXTRA", "TRIVIA_EXTRA", "RealExam", "QUAN_DATA", "VUON_Q", "VUON_TIP", "HSKK"];
  const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

  let fixes = {};   // chữ gốc -> chữ mới
  try { fixes = JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) { fixes = {}; }
  const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify(fixes)); } catch (e) {} };

  // ---------- Áp bản sửa vào dữ liệu ----------
  // map: chữ cần thay -> chữ thay vào. Thay cả giá trị lẫn tên khóa (VIFIX tra theo câu Trung).
  function walk(map) {
    if (!map.size) return;
    const seen = new WeakSet();
    const stack = [];
    ROOTS.forEach((k) => { const v = window[k]; if (v && typeof v === "object") stack.push(v); });
    while (stack.length) {
      const o = stack.pop();
      if (seen.has(o)) continue; seen.add(o);
      if (Array.isArray(o)) {
        for (let i = 0; i < o.length; i++) { const v = o[i]; if (typeof v === "string") { if (map.has(v)) o[i] = map.get(v); } else if (v && typeof v === "object") stack.push(v); }
      } else {
        for (const k of Object.keys(o)) {
          let v; try { v = o[k]; } catch (e) { continue; }
          if (typeof v === "string") { if (map.has(v)) { try { o[k] = map.get(v); } catch (e) {} } }
          else if (v && typeof v === "object") stack.push(v);
          if (map.has(k) && !(map.get(k) in o)) { try { const d = Object.getOwnPropertyDescriptor(o, k); if (d && d.configurable && "value" in d) { o[map.get(k)] = o[k]; delete o[k]; } } catch (e) {} }
        }
      }
    }
  }
  const curMap = () => { const m = new Map(); Object.keys(fixes).forEach((a) => { if (fixes[a] !== a) m.set(a, fixes[a]); }); return m; };
  // Lần sửa sau / về bản gốc: dữ liệu đang mang chữ đã sửa, nên đổi từ chữ hiện tại sang chữ đích
  const shown = (orig) => (orig in fixes ? fixes[orig] : orig);

  // Chữ trên màn hình: thay các nút chữ khớp nguyên văn (cho chỗ đã dựng từ trước khi có bản sửa)
  function paintDom(map, root) {
    root = root || document.getElementById("app"); if (!root || !map.size) return;
    const keys = new Map(); map.forEach((v, k) => keys.set(norm(k), v));
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const hits = [];
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { const t = norm(n.nodeValue); if (t && keys.has(t)) hits.push(n); }
    hits.forEach((n) => { n.nodeValue = keys.get(norm(n.nodeValue)); });
  }
  // Sau khi lưu: khối chữ bị chia nhiều phần (vd. câu ví dụ có từ tô đậm) thì thay cả khối
  function paintBlocks(map, root) {
    root = root || document.getElementById("app"); if (!root || !map.size) return;
    const keys = new Map(); map.forEach((v, k) => keys.set(norm(k), v));
    const hit = new Set();
    root.querySelectorAll("*").forEach((e) => { if (e.children.length && e.textContent.length < 1300 && keys.has(norm(e.textContent))) hit.add(e); });
    hit.forEach((e) => { if (!hit.has(e.parentElement)) e.textContent = keys.get(norm(e.textContent)); });
  }

  let resCount = 0, applying = false;
  function applyAll(force) {
    const n = performance.getEntriesByType ? performance.getEntriesByType("resource").filter((x) => x.initiatorType === "script").length : 0;
    if (!force && n === resCount) return;   // chỉ chạy lại khi có tệp dữ liệu mới nạp
    resCount = n; applying = true;
    try { walk(curMap()); } catch (e) {}
    applying = false;
  }
  applyAll(true);   // áp bản nhớ sẵn ngay khi tải (trước core.js)

  // ---------- Nạp bản sửa từ Supabase ----------
  async function load() {
    try {
      if (!cfg.url || !cfg.anonKey) return;
      const base = cfg.url.replace(/\/*$/, "") + "/rest/v1/";
      const r = await fetch(base + "site_content?select=key,data&kind=eq.fix&order=id.asc&limit=10000", { headers: { apikey: cfg.anonKey, Authorization: "Bearer " + cfg.anonKey } });
      if (!r.ok) return;
      const rows = await r.json(); if (!Array.isArray(rows)) return;
      const next = {}; rows.forEach((x) => { if (x && x.key && x.data && typeof x.data.to === "string") next[x.key] = x.data.to; });
      // đổi từ trạng thái đang áp sang trạng thái mới
      const m = new Map();
      const all = new Set([...Object.keys(fixes), ...Object.keys(next)]);
      all.forEach((a) => { const from = shown(a), to = a in next ? next[a] : a; if (from !== to) m.set(from, to); });
      fixes = next; saveLocal();
      if (m.size) { walk(m); paintBlocks(m); paintDom(m); }
    } catch (e) {}
  }
  window.addEventListener("load", load);

  // ---------- Tìm chữ được bấm trong dữ liệu ----------
  let index = null;   // chữ chuẩn hóa -> chữ gốc (khóa lưu)
  function buildIndex() {
    index = new Map();
    const rev = new Map(); Object.keys(fixes).forEach((a) => rev.set(fixes[a], a));
    const seen = new WeakSet(), stack = [];
    ROOTS.forEach((k) => { const v = window[k]; if (v && typeof v === "object") stack.push(v); });
    const add = (s) => { if (s.length < 1 || s.length > 1200) return; const k = norm(s); if (k && !index.has(k)) index.set(k, rev.has(s) ? rev.get(s) : s); };
    while (stack.length) {
      const o = stack.pop(); if (seen.has(o)) continue; seen.add(o);
      const ks = Array.isArray(o) ? null : Object.keys(o);
      if (ks) ks.forEach((k) => { if (/[^\x00-\x7f]/.test(k)) add(k); });
      for (const v of Array.isArray(o) ? o : ks.map((k) => { try { return o[k]; } catch (e) { return null; } })) {
        if (typeof v === "string") add(v); else if (v && typeof v === "object") stack.push(v);
      }
    }
  }
  function findTarget(el) {
    if (!index) buildIndex();
    // Lấy khối lớn nhất còn khớp nguyên văn (bấm vào chữ tô đậm trong câu ví dụ thì sửa cả câu)
    let best = null;
    for (let e = el, i = 0; e && i < 5 && e.id !== "app"; e = e.parentElement, i++) {
      if (e.closest && e.closest(".yqe-bar,.yqe-pop,#xs-wrap")) return null;
      const t = norm(e.textContent);
      if (t && index.has(t)) best = { el: e, orig: index.get(t) };
    }
    return best;
  }

  // ---------- Giao diện ----------
  let on = false, bar = null, pop = null;
  const css = document.createElement("style");
  css.textContent = `.yqe-chip.on{background:#1e8449!important;color:#fff!important}
  body.yqe-on #app .yqe-hov{outline:2px dashed #1e8449;outline-offset:2px;border-radius:4px;background:#1e844914}
  .yqe-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:9400;display:flex;gap:8px;align-items:center;padding:8px 10px 8px 14px;border-radius:999px;background:#1e8449;color:#fff;font:600 13px system-ui;box-shadow:0 4px 16px #0004;max-width:calc(100vw - 24px);flex-wrap:wrap;justify-content:center}
  .yqe-bar button{border:0;border-radius:999px;padding:6px 12px;font:inherit;cursor:pointer;background:#fff3;color:#fff}.yqe-bar button.w{background:#fff;color:#1e8449}
  .yqe-pop{position:fixed;inset:0;z-index:9600;background:#0006;display:flex;align-items:center;justify-content:center;padding:16px}
  .yqe-box{background:var(--card,#fff);color:var(--ink,#222);width:100%;max-width:560px;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:10px;font:15px system-ui}
  .yqe-box textarea{font:17px/1.5 "Noto Serif SC",system-ui;padding:10px;border:1px solid #8886;border-radius:10px;background:transparent;color:inherit;resize:vertical;min-height:90px}
  .yqe-box small{opacity:.75}.yqe-box .row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
  .yqe-box button{border:0;border-radius:10px;padding:9px 14px;font:600 14px system-ui;cursor:pointer;background:#8882;color:inherit}.yqe-box button.p{background:#1e8449;color:#fff}.yqe-box button.r{color:#c0392b}
  .yqe-box .msg{min-height:1.2em;font-size:13px;margin:0}`;
  document.head.appendChild(css);

  const toast = (t) => { try { window.AppKit && AppKit.toast(t); } catch (e) {} };
  function setOn(v) {
    on = !!v && isOwner();
    document.body.classList.toggle("yqe-on", on);
    document.querySelectorAll(".yqe-chip").forEach((c) => c.classList.toggle("on", on));
    if (on && !bar) {
      bar = document.createElement("div"); bar.className = "yqe-bar";
      bar.innerHTML = `<span class="yqe-ico" aria-hidden="true">✎</span><span class="yqe-txt"><b>Đang ở chế độ sửa</b><small>Bấm vào chữ bất kỳ để sửa. Thêm câu, từ, ví dụ mới ở nút bên phải.</small></span><button type="button" data-y="add" title="Thêm câu Gõ câu, từ vựng, ví dụ ngữ pháp, phụ đề video…">＋ Thêm nội dung</button><button type="button" class="w" data-y="off">Xong</button>`;
      bar.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.y === "off") setOn(false); else if (window.ExtraSents && ExtraSents.open) ExtraSents.open(); });
      document.body.appendChild(bar);
    }
    if (!on && bar) { bar.remove(); bar = null; }
    if (on) index = null;
    clearHov();
  }
  let hov = null;
  const clearHov = () => { if (hov) hov.classList.remove("yqe-hov"); hov = null; };
  document.addEventListener("mouseover", (e) => { if (!on || pop) return; const t = findTarget(e.target); clearHov(); if (t) { hov = t.el; hov.classList.add("yqe-hov"); } }, true);
  // Đang sửa: bấm vào chữ nội dung thì mở ô sửa (chặn nút/phát âm ở chỗ đó); chỗ khác vẫn bấm bình thường để chuyển trang
  const editable = (e) => on && !pop && e.target.closest && e.target.closest("#app") && !e.target.closest(".yqe-chip") && findTarget(e.target);
  ["pointerdown", "mousedown", "pointerup", "mouseup"].forEach((ev) => document.addEventListener(ev, (e) => { if (editable(e)) { e.preventDefault(); e.stopPropagation(); } }, true));
  document.addEventListener("click", (e) => {
    const t = editable(e); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    openEditor(t.orig);
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && !e.altKey && (e.key === "E" || e.key === "e") && isOwner()) { e.preventDefault(); setOn(!on); }
    else if (e.key === "Escape" && pop) closePop();
    else if (pop && e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); const b = pop.querySelector('[data-y="save"]'); if (b) b.click(); }
    else if (pop && (e.key === "Control" || e.key === "Alt")) e.stopPropagation();   // không để phím tắt Phát âm/Gợi ý của bài học chạy khi đang gõ ô sửa
  }, true);

  function closePop() { if (pop) { pop.remove(); pop = null; } }
  function openEditor(orig) {
    closePop();
    const cur = shown(orig), changed = orig in fixes;
    pop = document.createElement("div"); pop.className = "yqe-pop";
    pop.innerHTML = `<div class="yqe-box" role="dialog" aria-label="Sửa nội dung">
      <b>Sửa nội dung</b>
      <textarea id="yqe-t">${esc(cur)}</textarea>
      ${changed ? `<small>Bản gốc: ${esc(orig)}</small>` : ""}
      <small>Đổi ở mọi chỗ trên web dùng đúng chữ này. Học viên tải lại trang là thấy.</small>
      <p class="msg" id="yqe-m"></p>
      <div class="row">${changed ? `<button type="button" class="r" data-y="reset">Về bản gốc</button>` : ""}<button type="button" data-y="cancel">Hủy</button><button type="button" class="p" data-y="save">Lưu</button></div></div>`;
    document.body.appendChild(pop);
    const ta = pop.querySelector("#yqe-t"); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    const msg = (t, bad) => { const m = pop.querySelector("#yqe-m"); m.textContent = t; m.style.color = bad ? "#c0392b" : "#1e8449"; };
    pop.addEventListener("click", async (e) => {
      if (e.target === pop) return closePop();
      const b = e.target.closest("button"); if (!b) return;
      const y = b.dataset.y;
      if (y === "cancel") return closePop();
      const val = y === "reset" ? orig : ta.value.trim();
      if (!val) return msg("Không để trống được.", 1);
      if (val === cur) return closePop();
      b.disabled = true; msg("Đang lưu…");
      const err = await persist(orig, val);
      b.disabled = false;
      if (err) return msg(err, 1);
      const m = new Map([[cur, val]]);
      if (val === orig) delete fixes[orig]; else fixes[orig] = val;
      saveLocal(); walk(m); paintBlocks(m); paintDom(m); index = null;
      closePop(); toast(val === orig ? "Đã đưa về bản gốc." : "Đã lưu bản sửa.");
    });
  }
  async function persist(orig, val) {
    const c = db(); if (!c || !isOwner()) return "Cần đăng nhập bằng tài khoản chủ web.";
    try {
      const d = await c.from("site_content").delete().eq("kind", "fix").eq("key", orig);
      if (d.error) throw d.error;
      if (val !== orig) { const r = await c.from("site_content").insert([{ kind: "fix", key: orig, data: { to: val } }]); if (r.error) throw r.error; }
      return "";
    } catch (e) {
      const m = String((e && e.message) || e);
      return /row-level|policy|permission/i.test(m) ? "Tài khoản này không có quyền ghi (chưa chạy supabase-chu.sql?)." : /site_content|relation|does not exist/i.test(m) ? "Chưa có bảng site_content (chạy supabase-noidung.sql)." : "Lỗi: " + m;
    }
  }

  // Nút bút chì trên thanh trên cùng, chỉ chủ web thấy; mỗi lần trang vẽ lại thì gắn lại
  function chip() {
    const owner = isOwner();
    if (!owner && on) setOn(false);
    // Chỉ hiện trong các trang có nội dung (thanh bài học), không hiện ở sảnh ngoài
    document.querySelectorAll("#app .yqe-chip").forEach((x) => { if (!x.closest("header.lbar")) x.remove(); });
    document.querySelectorAll("#app header.lbar .chips").forEach((box) => {
      let b = box.querySelector(".yqe-chip");
      if (!owner) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "chip yqe-chip"; b.title = "Sửa nội dung (Ctrl+Shift+E)"; b.setAttribute("aria-label", "Sửa nội dung"); b.innerHTML = "✎ <span>Sửa</span>"; b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); setOn(!on); }, true); box.prepend(b); }
      b.classList.toggle("on", on);
    });
  }
  let t0 = null;
  const mo = new MutationObserver(() => {
    if (applying) return;
    clearTimeout(t0); t0 = setTimeout(() => { chip(); applyAll(false); const m = curMap(); if (m.size) { applying = true; paintDom(m); applying = false; } }, 120);
  });
  const start = () => { const a = document.getElementById("app"); if (a) mo.observe(a, { childList: true, subtree: true }); chip(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  setInterval(chip, 2000);

  return { setOn, get on() { return on; }, load, fixes: () => ({ ...fixes }) };
})();
