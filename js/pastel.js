// Giao diện thẻ pastel: biểu tượng bổ sung (Lucide, ISC), tiêu đề trang theo tên web, và các thẻ của trang Cá nhân/Cài đặt
// (mục tiêu hằng ngày, chế độ Sáng/Tối/Hệ thống, ID và link mời bạn, góp ý tính năng).
(() => {
  const S = `<symbol id="i-monitor" viewBox="0 0 24 24"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></symbol>
<symbol id="i-shield-check" viewBox="0 0 24 24"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></symbol>
<symbol id="i-sliders-horizontal" viewBox="0 0 24 24"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></symbol>
<symbol id="i-copy" viewBox="0 0 24 24"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></symbol>
<symbol id="i-palette" viewBox="0 0 24 24"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></symbol>
<symbol id="i-at-sign" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/></symbol>
<symbol id="i-map" viewBox="0 0 24 24"><path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/></symbol>
<symbol id="i-chart-column" viewBox="0 0 24 24"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></symbol>
<symbol id="i-chevron-left" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></symbol>`;
  const d = document.createElement("div");
  d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="0" height="0" style="position:absolute">${S}</svg>`;
  d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  document.body.prepend(d);
  if (window.SITE && SITE.name) document.title = SITE.name;

  const CL = () => (typeof Cloud !== "undefined" ? Cloud : null);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const U = () => Core.S.ui;
  const day = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
  const GOALS = [[30, "30 phút"], [45, "45 phút"], [60, "1 giờ"], [180, "3 giờ"]];
  const TABS = [["profile", "Hồ sơ"], ["friends", "Bạn bè"], ["goal", "Mục tiêu"],["look", "Giao diện"], ["level", "Cấp độ"], ["streak", "Chuỗi"], ["privacy", "Tài khoản"], ["request", "Góp ý"]];
  const refresh = () => { try { AppKit.refresh(); } catch (e) {} };

  // Thời gian học hôm nay: cộng dồn khi trang đang mở và có thao tác trong 90 giây gần nhất
  let lastAct = Date.now();
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach((n) => addEventListener(n, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  setInterval(() => {
    if (document.hidden || Date.now() - lastAct > 90000 || document.documentElement.classList.contains("auth-locked")) return;
    try { const u = U(), t = day(); if (!u.study || u.study.day !== t) u.study = { day: t, sec: 0 }; u.study.sec += 10; const lg = u.slog || (u.slog = {}); lg[t] = (lg[t] || 0) + 10; if (u.study.sec % 60 === 0) { const ks = Object.keys(lg); if (ks.length > 40) ks.sort().slice(0, ks.length - 40).forEach((k) => delete lg[k]); Core.save(); } } catch (e) {}
  }, 10000);

  // Chế độ giao diện: Sáng, Tối hoặc theo hệ thống
  const mq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  const mode = () => (U().themeSys ? "system" : Core.theme());
  function setMode(m) {
    const u = U(); u.themeSys = m === "system" ? 1 : 0;
    u.theme = m === "system" ? (mq && mq.matches ? "dark" : "light") : m;
    Core.save(); Core.applyTheme();
    document.querySelectorAll(".themechip").forEach((b) => { b.innerHTML = ic(u.theme === "dark" ? "moon" : "sun"); });
  }
  if (mq) mq.addEventListener("change", () => { try { if (U().themeSys) { U().theme = mq.matches ? "dark" : "light"; Core.applyTheme(); } } catch (e) {} });
  window.addEventListener("load", () => { try { if (U().themeSys && mq) { U().theme = mq.matches ? "dark" : "light"; Core.applyTheme(); } } catch (e) {} });

  const signed = () => !!(CL() && Cloud.configured && Cloud.user);
  const inviteLink = () => `${location.origin}${location.pathname}?ketban=${encodeURIComponent(Cloud.uid + ":" + (Core.nick() || ""))}`;

  const card = (id, tone, icon, title, body) => `<section class="pcard tone-${tone}" id="pset-${id}"><header class="pc-h"><span class="pc-i">${picOr(icon)}</span><h2>${title}</h2></header>${body}</section>`;
  const tabs = () => `<nav class="pset-tabs" aria-label="Nhảy tới mục">${TABS.map(([id, n]) => `<button type="button" data-act="pset-go" data-v="${id}">${n}</button>`).join("")}</nav>`;
  const goalHtml = () => {
    const g = U().goalMin || 45, sec = U().study && U().study.day === day() ? U().study.sec : 0, m = Math.floor(sec / 60), pct = Math.min(100, Math.round((m / g) * 100));
    return `<div class="pgoal">${GOALS.map(([v, l]) => `<button type="button" class="ppill ${g === v ? "on" : ""}" data-act="goal-set" data-v="${v}">${l}</button>`).join("")}</div>
      <div class="pprog"><div class="xpbar"><div style="width:${pct}%"></div></div><small>Hôm nay bạn đã học ${m} / ${g} phút${m >= g ? ". Đạt mục tiêu rồi!" : ""}</small></div>`;
  };
  const themeHtml = () => {
    const m = mode(), opt = (v, ico, n) => `<button type="button" class="pseg ${m === v ? "on" : ""}" data-act="theme-mode" data-v="${v}" role="radio" aria-checked="${m === v}">${ic(ico)}<span>${n}</span></button>`;
    return `<div class="prow"><b>Chế độ</b><div class="pseg-g" role="radiogroup" aria-label="Chế độ sáng tối">${opt("light", "sun", "Sáng")}${opt("dark", "moon", "Tối")}${opt("system", "monitor", "Hệ thống")}</div></div>`;
  };
  const friendsHtml = () => {
    if (!signed()) return `<p class="note">Đăng nhập để có ID riêng và link mời bạn bè kết bạn với bạn.</p><div class="melist"><button class="mebtn" data-act="account"><span>${picOr("log-in")}</span><b>Đăng nhập, lưu tiến độ</b><i>${ic("chevron-right")}</i></button></div>`;
    const nick = Core.nick() || "", link = inviteLink();
    return `<label class="pfield"><small>ID của bạn</small><span class="pbox">${ic("at-sign")}<b>${esc(nick || "chưa đặt biệt danh")}</b><button type="button" class="pcopy" data-act="copy-text" data-v="${esc(nick)}" aria-label="Chép ID">${ic("copy")}</button></span></label>
      <label class="pfield"><small>Link mời kết bạn</small><span class="pbox">${ic("link")}<b class="plink">${esc(link)}</b><button type="button" class="pcopy" data-act="copy-text" data-v="${esc(link)}" aria-label="Chép link mời">${ic("copy")}</button></span></label>
      <div class="melist"><button class="mebtn" data-act="tab" data-v="social"><span>${picOr("users-round")}</span><b>Xem bạn bè và phòng chơi</b><i>${ic("chevron-right")}</i></button></div>`;
  };
  const requestHtml = () => `<div class="melist"><button class="mebtn" data-act="ideas"><span>${picOr("lightbulb")}</span><b>Mở bảng ý tưởng: gửi và bình chọn</b><i>${ic("chevron-right")}</i></button></div><p class="note">Hoặc gửi nhanh qua thư. Bạn muốn web có thêm gì? Viết vài dòng, bấm gửi, ứng dụng thư của bạn mở sẵn thư gửi cho giáo viên.</p><textarea id="fb-text" class="typein" rows="3" maxlength="800" placeholder="Ví dụ: thêm bài tập nghe, thêm từ điển..."></textarea><div class="row"><button type="button" class="primary" data-act="fb-send">${ic("send")} Gửi góp ý</button></div>`;

  function register() {
    const A = AppKit.actions;
    A["pset-go"] = (v) => { const el = document.getElementById("pset-" + v); if (el) el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); };
    A["goal-set"] = (v) => { U().goalMin = +v; Core.save(); refresh(); };
    A["theme-mode"] = (v) => { setMode(v); refresh(); };
    A["copy-text"] = (v, el) => { try { navigator.clipboard.writeText(v); AppKit.toast("Đã chép."); } catch (e) { AppKit.toast("Không chép được, hãy chép thủ công."); } };
    A["fb-send"] = () => {
      const t = ((document.getElementById("fb-text") || {}).value || "").trim(); if (t.length < 5) return AppKit.toast("Hãy viết rõ hơn một chút nhé.");
      const to = window.OWNER_EMAIL || "", sub = `Góp ý cho ${(window.SITE || {}).name || "web"} từ ${Core.nick() || "học sinh"}`;
      location.href = `mailto:${to}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(t)}`;
    };
    // Mở trang cá nhân của người gửi link mời (?ketban=uid:biệt-danh) sau khi đã đăng nhập
    const m = /[?&]ketban=([^&]+)/.exec(location.search);
    if (m) {
      const v = decodeURIComponent(m[1]); try { history.replaceState(null, "", location.pathname); } catch (e) {}
      let n = 0; const iv = setInterval(() => { if (signed() && A["pf-open"]) { clearInterval(iv); A["pf-open"](v); } else if (++n > 60) clearInterval(iv); }, 500);
    }
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  window.PastelSet = { card, tabs, goalHtml, themeHtml, friendsHtml, requestHtml, setMode, mode };
})();

// Thay biểu tượng nét trên các thẻ chức năng (.hcard) bằng tranh vẽ tay trong js/pics.js, theo tên hành động của thẻ.
(() => {
  const root = () => document.getElementById("app");
  let busy = false;
  const apply = () => {
    if (busy || !window.PIC) return; busy = true;
    try {
      root() && root().querySelectorAll(".hcard[data-act]:not([data-pic])").forEach((b) => {
        const p = PIC.get(b.dataset.act), s = b.querySelector(":scope > span:first-child");
        b.dataset.pic = "1"; if (p && s) { s.innerHTML = p; s.classList.add("hpic"); }
      });
      root() && root().querySelectorAll(".opt-card:not([data-pic])").forEach((b) => {
        b.dataset.pic = "1"; const k = ["std", "new", "msu", "py", "thi", "cy", "quan"].find((c) => b.classList.contains(c)), p = k && PIC.get(k);
        if (p) { const i = document.createElement("i"); i.className = "opic"; i.innerHTML = p; b.insertBefore(i, b.firstChild); b.classList.add("hasop"); }
      });
    } catch (e) {}
    busy = false;
  };
  const start = () => { const r = root(); if (!r) return; apply(); new MutationObserver(apply).observe(r, { childList: true, subtree: true }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
