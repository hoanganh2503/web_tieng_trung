// PandaGo — lớp giao diện (đi cùng css/game.css + css/themes.css). Không đổi logic học, chỉ thêm:
//  1. Chủ đề: 6 chủ đề (THEMES), gắn html[data-pg]; nút 🎨 trên HUD mở bảng chọn. Lưu ở Core.S.ui.pgTheme (đồng bộ theo tài khoản) + localStorage.
//  2. HUD cố định ở đỉnh: logo + tên, XP, chuỗi ngày, vàng, chủ đề, chuông thông báo, avatar.
//  3. Trang chủ: khối "Hôm nay học gì?" (.ly-today) thành bản đồ — 6 nút màn chơi nối bằng đường đi, avatar đứng ở màn vừa chơi.
// Mỗi lần app vẽ lại #app, hàm refresh() chạy lại (MutationObserver).
(() => {
  // ---------- Chủ đề ----------
  // dark: chủ đề nền tối → gắn data-theme="dark" để các khối gốc dùng bảng màu chữ sáng
  // deco: biểu tượng trang trí trên bản đồ; pv: màu cho ô xem trước trong bảng chọn
  const THEMES = [
    { id: "phieuluu", name: "Phiêu lưu", emoji: "🏝️", desc: "Trời xanh, mây trắng, đồi cỏ. Nút 3D bóng bẩy như game mobile.", dark: false, title: "🗺️ Bản đồ phiêu lưu", deco: ["🏁", "🌳", "🎋"],
      pv: { bg: "linear-gradient(180deg,#4fc3ff,#c9f0ff 60%,#8fdc5b 61%)", side: "#fff", card: "#fff", border: "3px solid #fff", shadow: "0 4px 0 #b9cde6", r: "12px", pri: "linear-gradient(180deg,#ffb13d,#ff8a00)", font: "Paytone One" } },
    { id: "vutru", name: "Vũ trụ", emoji: "🚀", desc: "Không gian sâu thẳm, sao lấp lánh, viền neon xanh tím.", dark: true, title: "🪐 Bản đồ thiên hà", deco: ["🪐", "🚀", "🛸"],
      pv: { bg: "radial-gradient(circle at 80% 30%,#ff9a5a 0 14px,transparent 15px),linear-gradient(180deg,#070a1f,#1d1650)", side: "#141b45", card: "#151c46", border: "1px solid #5b6cff88", shadow: "0 0 12px -2px #6b5cff", r: "8px", pri: "linear-gradient(90deg,#ff5ec4,#8a5cff)", font: "Chakra Petch" } },
    { id: "daiduong", name: "Đại dương", emoji: "🌊", desc: "Nước xanh ngọc, bong bóng nổi, bãi cát vàng dưới đáy.", dark: false, title: "🐠 Bản đồ đại dương", deco: ["🐠", "🐙", "🐚"],
      pv: { bg: "linear-gradient(180deg,#7fe3ff,#1688c2 80%,#f3d9a4 81%)", side: "#fff", card: "#fff", border: "2px solid #fff", shadow: "0 4px 0 #9fd3ea", r: "14px", pri: "linear-gradient(180deg,#ffa07a,#ff6f4d)", font: "Baloo 2" } },
    { id: "anhdao", name: "Hoa anh đào", emoji: "🌸", desc: "Hồng phấn dịu dàng, cánh hoa rơi, chữ tròn dễ thương.", dark: false, title: "🌸 Con đường hoa anh đào", deco: ["🌸", "⛩️", "🎐"],
      pv: { bg: "linear-gradient(180deg,#ffd6e7,#fff8fb)", side: "#fff", card: "#fff", border: "2px solid #f9cfe0", shadow: "0 4px 10px -4px #ff6fa588", r: "12px", pri: "linear-gradient(135deg,#ff8fbd,#ff5c9d)", font: "Mali" } },
    { id: "neon", name: "Esports", emoji: "🎮", desc: "Nền đen, lưới neon xanh lá và hồng, chữ in nghiêng mạnh mẽ.", dark: true, title: "⚡ Bản đồ giải đấu", deco: ["🏆", "🎮", "⚡"],
      pv: { bg: "linear-gradient(#39ff8822 1px,transparent 1px) 0 0/14px 14px,linear-gradient(90deg,#39ff8822 1px,transparent 1px) 0 0/14px 14px,#0b0d12", side: "#0f1218", card: "#14171f", border: "1px solid #2d3445", shadow: "inset 0 2px 0 #39ff88", r: "4px", pri: "linear-gradient(90deg,#39ff88,#00d4ff)", font: "Be Vietnam Pro" } },
    { id: "sotay", name: "Sổ tay doodle", emoji: "📒", desc: "Giấy kẻ dòng, khung vẽ tay, bút dạ quang như vở học sinh.", dark: false, title: "✏️ Bản đồ trong vở", deco: ["✏️", "📐", "⭐"],
      pv: { bg: "repeating-linear-gradient(180deg,#fdfbf4 0 11px,#c9d8f0 11px 12px)", side: "#fffef9", card: "#fffef9", border: "2px solid #2b3a55", shadow: "2px 3px 0 #2b3a5544", r: "40px 6px 30px 6px/6px 30px 6px 40px", pri: "#ffe066", font: "Patrick Hand" } },
  ];
  const DEF_THEME = "phieuluu", TKEY = "pg.theme";
  const themeOf = (id) => THEMES.find((t) => t.id === id) || THEMES[0];
  const savedTheme = () => { let id = ""; try { id = (typeof Core !== "undefined" && Core.S && Core.S.ui && Core.S.ui.pgTheme) || localStorage.getItem(TKEY) || ""; } catch (e) {} return themeOf(id || DEF_THEME).id; };
  let curTheme = "", hud = null;
  function applyTheme(id) {
    const t = themeOf(id), root = document.documentElement;
    if (root.dataset.pg !== t.id) root.dataset.pg = t.id;
    const want = t.dark ? "dark" : "light";
    if (root.dataset.theme !== want) root.dataset.theme = want;
    const mc = document.querySelector('meta[name="theme-color"]'); if (mc) mc.content = t.dark ? "#0b1030" : "#4fc3ff";
    if (curTheme !== t.id) {
      curTheme = t.id;
      const m = document.querySelector("#app .ly-today.gm-map"); if (m) delete m.dataset.gm;   // vẽ lại trang trí bản đồ
      const b = hud && hud.querySelector(".gm-theme span"); if (b) b.textContent = t.name;
    }
  }
  function setTheme(id) {
    try { localStorage.setItem(TKEY, id); } catch (e) {}
    try { if (typeof Core !== "undefined" && Core.S && Core.S.ui) { Core.S.ui.pgTheme = id; Core.save(); } } catch (e) {}
    applyTheme(id); refresh();
  }
  // Bảng chọn chủ đề
  function themeSheet() {
    const old = document.getElementById("pg-themes"); if (old) old.remove();
    const el = document.createElement("div"); el.id = "pg-themes"; el.className = "sheet-bg";
    const card = (t) => { const v = t.pv; return `<button type="button" class="pgt ${t.id === curTheme ? "on" : ""}" data-t="${t.id}" style="--pv-bg:${v.bg};--pv-side:${v.side};--pv-card:${v.card};--pv-border:${v.border};--pv-shadow:${v.shadow};--pv-r:${v.r};--pv-pri:${v.pri};--pv-font:${v.font}">
        <span class="pgt-pv"><i class="s"></i><i class="c1"></i><i class="c2"></i><i class="b"></i><i class="e">${t.emoji}</i></span>
        <span class="pgt-t"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small>${t.id === curTheme ? `<span class="pgt-ok">✓ Đang dùng</span>` : ""}</span></button>`; };
    el.innerHTML = `<div class="sheet" role="dialog" aria-label="Chọn chủ đề"><div class="sheet-h"><b>🎨 Chọn chủ đề</b><button type="button" class="x" data-x="1" aria-label="Đóng">✕</button></div>
      <p class="note">Đổi màu, phông chữ, hình nền và kiểu nút của cả web. Chủ đề được lưu theo tài khoản.</p>
      <div class="pgt-grid">${THEMES.map(card).join("")}</div></div>`;
    const onKey = (e) => { if (e.key === "Escape") close(); };
    const close = () => { el.remove(); removeEventListener("keydown", onKey); };
    el.addEventListener("click", (e) => {
      if (e.target === el || e.target.closest("[data-x]")) return close();
      const b = e.target.closest("[data-t]"); if (!b) return;
      setTheme(b.dataset.t);
      el.querySelectorAll(".pgt").forEach((x) => { const on = x.dataset.t === b.dataset.t; x.classList.toggle("on", on); const ok = x.querySelector(".pgt-ok"); if (ok) ok.remove(); if (on) x.querySelector(".pgt-t").insertAdjacentHTML("beforeend", `<span class="pgt-ok">✓ Đang dùng</span>`); });
    });
    addEventListener("keydown", onKey);
    document.body.appendChild(el);
  }
  // Gắn chủ đề sớm nhất có thể (trước khi app vẽ) để không bị nháy màu
  applyTheme(savedTheme());

  const LAST = "pg.lastNode";
  // Linh vật thương hiệu (trợ lý nổi, các chỗ dùng Fx.brand): gấu trúc thay khỉ của bản gốc
  try { if (typeof Fx !== "undefined") Fx.brand = () => Fx.face("gautruc"); } catch (e) {}
  // Nhãn ngắn cho dock
  const SHORT = { learn: "Bản đồ", path: "Lộ trình", flash: "Từ vựng", gram: "Ngữ pháp", read: "Đọc dịch", pron: "Phát âm", type: "Gõ câu", dict: "Từ điển", video: "Video", shop: "Cửa hàng", feed: "Blog", room: "Phòng chơi", me: "Cá nhân" };
  // Chỉ mở một số mục (window.PG_TABS trong js/config.js); null = mở tất cả
  const ALLOW = Array.isArray(window.PG_TABS) && window.PG_TABS.length ? window.PG_TABS.slice() : null;
  const allowed = (v) => !ALLOW || ALLOW.includes(v);
  if (ALLOW) { window.__tourAsked = true; /* hướng dẫn dạo quanh của bản gốc giới thiệu cả mục đang ẩn */ document.documentElement.classList.add("pg-limited"); Object.assign(SHORT, { flash: "Luyện từ vựng", pron: "Luyện phát âm", gram: "Luyện ngữ pháp", read: "Luyện đọc & dịch", type: "Học qua gõ câu" }); }
  function dockLabels() {
    document.querySelectorAll("#app .tabbar .sb-menu button[data-v]").forEach((b) => {
      const s = SHORT[b.dataset.v], sm = b.querySelector("small"); if (s && sm && sm.textContent !== s) { sm.textContent = s; b.title = s; }
      b.classList.toggle("pg-hide", !allowed(b.dataset.v));
    });
  }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const act = (name, ...a) => { try { const A = window.AppKit && AppKit.actions; if (A && A[name]) A[name](...a); } catch (e) {} };
  const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "") + "k" : String(n || 0));

  // ---------- HUD ----------
  function buildHud() {
    hud = document.createElement("div"); hud.id = "gm-hud";
    const S = window.SITE || {};
    hud.innerHTML = `<button type="button" class="gm-brand" data-g="home" aria-label="Về bản đồ">${S.logo ? S.logo() : ""}<span><b>${esc(S.name || "PandaGo")}</b><small>${esc(S.han || "")}</small></span></button>
      <button type="button" class="gm-stat gm-xp" data-g="me" title="Kinh nghiệm (XP)"><i>⭐</i><span class="v-xp">0</span></button>
      <button type="button" class="gm-stat gm-fire" data-g="streak" title="Chuỗi ngày học"><i>🔥</i><span class="v-fire">0</span></button>
      <button type="button" class="gm-stat gm-coin" data-g="shop" title="Vàng — mở Cửa hàng"><i>🪙</i><span class="v-coin">0</span></button>
      <button type="button" class="gm-stat gm-theme" data-g="theme" title="Đổi chủ đề"><i>🎨</i><span>${esc(themeOf(curTheme).name)}</span></button>
      <button type="button" class="gm-stat gm-bell bellchip" data-g="inbox" title="Thông báo và hòm thư" aria-label="Thông báo"><i>🔔</i></button>
      <button type="button" class="gm-ava" data-g="me" title="Trang cá nhân" aria-label="Trang cá nhân"></button>`;
    hud.addEventListener("click", (e) => {
      const b = e.target.closest("[data-g]"); if (!b) return;
      const g = b.dataset.g;
      if (g === "home") act("tab", ALLOW ? ALLOW[0] : "learn");
      else if (g === "me") act(allowed("me") ? "tab" : "account", "me");
      else if (g === "shop") { if (allowed("shop")) act("tab", "shop"); }
      else if (g === "streak") { if (allowed("learn")) act("streak"); }
      else if (g === "inbox") act("inbox-open");
      else if (g === "theme") themeSheet();
    });
    document.body.appendChild(hud);
  }
  let avaKey = "";
  function updateHud() {
    if (!hud) buildHud();
    const C = typeof Core !== "undefined" ? Core : null; if (!C) return;
    let xp = 0, fire = 0, coin = 0;
    try { xp = (C.S && C.S.xp) || 0; } catch (e) {}
    try { fire = C.streakInfo().streak || 0; } catch (e) {}
    try { coin = C.coins() || 0; } catch (e) {}
    hud.querySelector(".v-xp").textContent = fmt(xp);
    hud.querySelector(".v-fire").textContent = fmt(fire);
    hud.querySelector(".v-coin").textContent = fmt(coin);
    try {
      const mine = typeof Avatar !== "undefined" && Avatar.mine(), key = JSON.stringify(mine) + (C.nick() || "");
      if (key !== avaKey) { avaKey = key; hud.querySelector(".gm-ava").innerHTML = Avatar.html(mine, C.nick() || "Bạn", ""); }
    } catch (e) {}
    // Số thông báo: lấy từ chuông gốc (inbox.js cập nhật mọi .bellchip)
    const src = document.querySelector("#app .bellchip .badge"), mineB = hud.querySelector(".gm-bell .badge");
    if (src && !mineB) { const b = document.createElement("i"); b.className = "badge"; b.textContent = src.textContent; hud.querySelector(".gm-bell").appendChild(b); }
    else if (!src && mineB && !mineB.textContent) mineB.remove();
  }

  // ---------- Bản đồ trang chủ ----------
  // Toạ độ (phần trăm) của 6 màn chơi: máy tính đi ngang hình chữ S, điện thoại đi dọc zig-zag
  const POS_WIDE = [[11, 72], [27, 36], [44, 68], [60, 30], [76, 64], [90, 28]];
  const POS_TALL = [[28, 9], [72, 24], [30, 40], [70, 56], [30, 72], [70, 88]];
  function pathD(pts, w, h) {
    const P = pts.map(([x, y]) => [x / 100 * w, y / 100 * h]);
    let d = `M${P[0][0]},${P[0][1]}`;
    for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1] = P[i];
      const tall = h > w;
      d += tall ? ` C${x0},${(y0 + y1) / 2} ${x1},${(y0 + y1) / 2} ${x1},${y1}` : ` C${(x0 + x1) / 2},${y0} ${(x0 + x1) / 2},${y1} ${x1},${y1}`;
    }
    return d;
  }
  function decorateMap() {
    const map = document.querySelector("#app .ly-today");
    if (!map) return;
    const tall = innerWidth < 900, mode = tall ? "tall" : "wide";
    if (map.dataset.gm === mode) return;
    map.dataset.gm = mode; map.classList.add("gm-map");
    map.querySelectorAll(".gm-deco").forEach((e) => e.remove());
    const nodes = [...map.querySelectorAll(":scope > button.ly-tc")];
    const POS = tall ? POS_TALL : POS_WIDE, W = 1000, H = tall ? 1400 : 470, TH = themeOf(curTheme);
    nodes.forEach((n, i) => { const p = POS[i % POS.length]; n.style.setProperty("--x", p[0] + "%"); n.style.setProperty("--y", p[1] + "%"); n.classList.add("gm-node-btn"); n.addEventListener("click", () => { try { localStorage.setItem(LAST, String(i)); } catch (e) {} }, { once: true }); });
    const d = pathD(POS.slice(0, nodes.length), W, H);
    const deco = document.createElement("div"); deco.className = "gm-deco"; deco.setAttribute("aria-hidden", "true");
    deco.innerHTML = `<svg class="gm-path" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${d}"/><path class="dash" d="${d}"/></svg>
      <i class="gm-cloud" style="left:6%;top:9%"></i><i class="gm-cloud" style="left:52%;top:6%;transform:scale(.8)"></i><i class="gm-cloud" style="left:83%;top:${tall ? 4 : 12}%;transform:scale(1.15)"></i>
      <span class="gm-flag" style="left:${tall ? 80 : 95}%;top:${tall ? 93 : 10}%">${TH.deco[0]}</span><span class="gm-flag" style="left:${tall ? 10 : 3}%;top:${tall ? 1 : 82}%">${TH.deco[1]}</span><span class="gm-flag" style="left:${tall ? 88 : 36}%;top:${tall ? 40 : 82}%">${TH.deco[2]}</span>`;
    // Gấu trúc (avatar của bạn) đứng ở màn vừa chơi gần nhất
    let last = 0; try { last = Math.min(nodes.length - 1, Math.max(0, +localStorage.getItem(LAST) || 0)); } catch (e) {}
    const p = POS[last], me = document.createElement("span"); me.className = "gm-me";
    me.style.setProperty("--x", p[0] + "%"); me.style.setProperty("--y", `calc(${p[1]}% - ${tall ? 30 : 38}px)`);
    try { me.innerHTML = Avatar.html(Avatar.mine(), Core.nick() || "Bạn", ""); } catch (e) {}
    deco.appendChild(me);
    // Lớp trang trí nằm dưới các nút
    deco.style.cssText = "position:absolute;inset:0;pointer-events:none";
    map.prepend(deco);
    const h = map.previousElementSibling;
    if (h && h.matches("h2")) { h.classList.add("gm-maptitle"); h.textContent = TH.title; }
  }

  // ---------- Chạy lại sau mỗi lần vẽ ----------
  let raf = 0;
  const refresh = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { try { applyTheme(savedTheme()); updateHud(); decorateMap(); dockLabels(); } catch (e) {} }); };
  function boot() {
    const app = document.getElementById("app"); if (!app) return;
    if (ALLOW && window.AppKit && AppKit.actions && !AppKit.actions.__pgWrapped) {
      const A = AppKit.actions, tab = A.tab;
      A.tab = (v, ...r) => { if (allowed(v)) return tab(v, ...r); if (v === "me" && A.account) return A.account(); return tab(ALLOW[0], ...r); };
      A.__pgWrapped = true;
      AppKit.startTour = null;   // màn đăng nhập gọi hướng dẫn dạo quanh ngay sau khi vào web
      if (!allowed(AppKit.tab)) A.tab(ALLOW[0]);
    }
    new MutationObserver(refresh).observe(app, { childList: true });
    // App gốc có thể tự đổi data-theme (sáng/tối): giữ theo chủ đề đang dùng
    new MutationObserver(() => { const want = themeOf(curTheme).dark ? "dark" : "light"; if (document.documentElement.dataset.theme !== want) document.documentElement.dataset.theme = want; }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    addEventListener("resize", () => { const m = document.querySelector("#app .ly-today.gm-map"); if (m && m.dataset.gm !== (innerWidth < 900 ? "tall" : "wide")) { delete m.dataset.gm; refresh(); } });
    setInterval(updateHud, 4000);   // vàng/XP đổi trong lúc chơi mà không vẽ lại trang chủ
    refresh();
  }
  if (document.readyState === "complete") setTimeout(boot, 0); else addEventListener("load", () => setTimeout(boot, 0));
})();
