// Trợ lý nổi góc dưới phải (2026-11-23, kiểu AIO): bấm linh vật ra 4 mục
// Báo lỗi (tự ghi vị trí trang) · Tin nhắn (gộp luôn Bạn bè: lời mời, kết bạn, danh sách bạn) · Từ điển nhanh · Nhiệm vụ hằng ngày.
// Báo lỗi cần supabase-bang-tin.sql (phần bug_reports); chưa chạy thì báo "chưa bật" chứ không mất chữ người dùng đã gõ.
// Thêm vài icon Lucide (ISC) mà bộ icon chung chưa có: bug, inbox, map-pin, user-plus, users, triangle-alert
(() => {
  const N = {
    bug: '<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    "map-pin": '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    "user-plus": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    "triangle-alert": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  };
  const put = () => { const host = document.querySelector('symbol[id^="i-"]'); if (!host) return false; const par = host.parentNode, ns = "http://www.w3.org/2000/svg";
    Object.keys(N).forEach((k) => { if (document.getElementById("i-" + k)) return; const sy = document.createElementNS(ns, "symbol"); sy.setAttribute("id", "i-" + k); sy.setAttribute("viewBox", "0 0 24 24"); sy.innerHTML = N[k]; par.appendChild(sy); }); return true; };
  if (!put()) document.addEventListener("DOMContentLoaded", put);
})();
window.TroLy = (() => {
  const esc = (s) => AppKit.esc(s == null ? "" : s), ic = (n) => AppKit.ic(n);
  const signed = () => !!(window.Cloud && Cloud.user);
  const act = (name, v) => { try { const a = AppKit.actions[name]; if (a) a(v); } catch (e) {} };
  const ago = (t) => { const s = Math.max(0, (Date.now() - Date.parse(t)) / 1000); return s < 60 ? "Vừa xong" : s < 3600 ? Math.floor(s / 60) + " phút" : s < 86400 ? Math.floor(s / 3600) + " giờ" : Math.floor(s / 86400) + " ngày"; };
  const ini = (n) => esc(String(n || "?").trim().charAt(0).toUpperCase());
  let hvT = 0, el = null, pane = null, unread = 0, view = "", msg = { tab: "all", q: "", list: null, chat: null, timer: 0, fr: null, note: "" };

  function face() { try { if (Fx.brand) return Fx.brand(); return Fx.face(((Core.S.ui.shop || {}).mascot) || "wukong"); } catch (e) { return ""; } }
  function questCount() { try { const its = Dash.planItems(); return [its.filter((x) => x.done).length, its.length]; } catch (e) { return [0, 0]; } }

  function mount() {
    if (el || !document.body) return;
    el = document.createElement("div"); el.id = "tl";
    el.innerHTML = `<div class="tl-menu" hidden></div><button type="button" class="tl-fab" data-tl="menu" aria-label="Trợ lý: báo lỗi, tin nhắn, từ điển nhanh, nhiệm vụ"><span class="tl-face">${face()}</span><i class="tl-dot" hidden></i></button>`;
    document.body.appendChild(el);
    pane = document.createElement("div"); pane.id = "tl-pane"; pane.hidden = true; document.body.appendChild(pane);
    el.addEventListener("click", onClick); pane.addEventListener("click", onClick);
    pane.addEventListener("input", onInput); pane.addEventListener("keydown", onKey);
    document.addEventListener("click", (e) => { if (!el.contains(e.target)) menu(false); }, true);
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let ht = 0;
      el.addEventListener("mouseenter", () => { clearTimeout(ht); if (!view) { menu(true); hvT = Date.now(); } });
      el.addEventListener("mouseleave", () => { clearTimeout(ht); ht = setTimeout(() => { if (!view) menu(false); }, 320); });
    }
    poll(); setInterval(() => { if (!document.hidden) poll(); }, 60000);
  }
  async function poll() {
    if (!signed()) return paintDot();
    try { unread = await Cloud.unread(); } catch (e) {}
    paintDot();
  }
  function paintDot() { const d = el && el.querySelector(".tl-dot"); if (d) { d.hidden = !unread; d.textContent = unread > 9 ? "9+" : unread || ""; } }

  function menu(on) {
    const m = el && el.querySelector(".tl-menu"); if (!m) return;
    if (on == null) on = m.hidden;
    if (!on) { m.hidden = true; return; }
    if (m.hidden && !arguments.length) try { Fx.play("pop"); } catch (e) {}   // chỉ kêu khi bấm, rê chuột thì im
    const [qd, qn] = questCount();
    m.innerHTML = [["bug", "bug", "Báo lỗi", ""], ["msg", "message-circle", "Tin nhắn", unread ? `<em class="tl-badge">${unread > 9 ? "9+" : unread}</em>` : ""], ["dict", "book-marked", "Từ điển nhanh", ""], ["quest", "list-checks", "Nhiệm vụ hằng ngày", `<em class="tl-cnt">${qd}/${qn}</em>`]]
      .map(([k, i, t, x]) => `<button type="button" class="tl-mi" data-tl="${k}">${ic(i)}<span>${t}</span>${x}</button>`).join("");
    m.hidden = false;
  }
  function close() { clearInterval(msg.timer); msg.timer = 0; if (pane) { pane.hidden = true; pane.innerHTML = ""; pane.className = ""; } view = ""; document.documentElement.classList.remove("tl-open"); }
  function openPane(v, html, cls = "") {
    view = v; pane.className = "tl-p " + cls; pane.hidden = false; pane.innerHTML = html; document.documentElement.classList.add("tl-open");
    const f = pane.querySelector("[autofocus]"); if (f && innerWidth > 640) try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  const head = (icon, t, extra = "") => `<div class="tl-h"><span class="tl-hi">${ic(icon)}</span><b>${t}</b><span class="tl-sp"></span>${extra}<button type="button" class="tl-x" data-tl="close" aria-label="Đóng">${ic("x")}</button></div>`;
  const needLogin = (what) => `<p class="note tl-pad">Đăng nhập để dùng ${what}.</p><div class="tl-pad"><button type="button" class="primary" data-tl="login">${ic("log-in")} Đăng nhập</button></div>`;

  // ---------- Báo lỗi ----------
  function place() {
    const tab = document.querySelector(".tabbar [data-v].on, .tabbar [data-v][aria-current]"), h = document.querySelector("#app h1, #app h2, #app .h2");
    const parts = [tab && tab.textContent.trim(), h && h.textContent.trim()].filter(Boolean);
    return [...new Set(parts)].join(" › ").slice(0, 120) || "Trang chủ";
  }
  function bug(note = "", keep = "") {
    const where = place();
    openPane("bug", `${head("bug", "Báo lỗi")}<div class="tl-pad tl-form">
      <label>Vị trí</label><div class="tl-where">${ic("map-pin")} <span id="tl-where">${esc(where)}</span></div><small class="tl-hint">Tự nhận ra trang bạn đang mở, bạn không cần tả lại.</small>
      <label for="tl-bug">Mô tả</label><textarea id="tl-bug" rows="4" maxlength="1000" placeholder="Ví dụ: đáp án chấm nhầm, âm thanh không phát, chữ bị che…" autofocus>${esc(keep)}</textarea>
      ${note ? `<p class="tl-note">${note}</p>` : ""}
      <small class="tl-hint">Muốn đề xuất tính năng mới? <a href="#" data-tl="ideas">Gửi ở trang Yêu cầu tính năng</a>.</small>
      <div class="tl-row"><button type="button" class="ghost" data-tl="close">Huỷ</button><button type="button" class="primary" data-tl="bug-send">Gửi báo lỗi</button></div>
      ${window.Cloud && Cloud.perk === "owner" ? `<button type="button" class="tl-link" data-tl="bug-list">${ic("inbox")} Xem các báo lỗi đã nhận</button>` : ""}</div>`, "tl-modal");
  }
  async function bugSend() {
    const ta = pane.querySelector("#tl-bug"), body = (ta && ta.value || "").trim();
    if (body.length < 4) return bug("Bạn tả thêm một chút để mình biết lỗi nằm ở đâu nhé.", body);
    if (!signed()) return bug("Cần đăng nhập để gửi báo lỗi.", body);
    const row = { place: (pane.querySelector("#tl-where") || {}).textContent || place(), body: body.slice(0, 1000), ua: navigator.userAgent.slice(0, 300), screen: `${innerWidth}x${innerHeight}`, url: location.href.slice(0, 300) };
    try {
      const { error } = await Cloud.db().from("bug_reports").insert(row);
      if (error) throw error;
      openPane("bug", `${head("bug", "Báo lỗi")}<div class="tl-pad tl-ok">${ic("circle-check")}<b>Đã gửi, cảm ơn bạn!</b><p>Chủ web sẽ xem và sửa sớm nhất có thể.</p><div class="tl-row"><button type="button" class="primary" data-tl="close">Xong</button></div></div>`, "tl-modal");
    } catch (e) {
      const m = String((e && e.message) || e);
      bug(/bug_reports|relation|schema/i.test(m) ? "Máy chủ chưa bật Báo lỗi (chủ web cần chạy file SQL mới). Chữ bạn gõ vẫn còn đây." : "Chưa gửi được: " + esc(m), body);
    }
  }
  async function bugList() {
    openPane("bug", `${head("inbox", "Báo lỗi đã nhận")}<div class="tl-pad"><p class="note">Đang tải…</p></div>`, "tl-modal tl-wide");
    try {
      const { data, error } = await Cloud.db().rpc("bug_list", { p_limit: 100 }); if (error) throw error;
      const rows = (data || []).map((r) => `<div class="tl-bugrow"><div><b>${esc(r.place)}</b><small>@${esc(r.nick || "?")} · ${ago(r.created_at)} · ${esc(r.screen || "")}</small></div><p>${esc(r.body)}</p></div>`).join("");
      pane.querySelector(".tl-pad").innerHTML = rows || `<p class="note">Chưa có báo lỗi nào.</p>`;
    } catch (e) { pane.querySelector(".tl-pad").innerHTML = `<p class="note">Chưa đọc được: ${esc((e && e.message) || e)}</p>`; }
  }

  // ---------- Từ điển nhanh ----------
  let dq = 0;
  function dict() {
    openPane("dict", `${head("book-marked", "Từ điển nhanh", `<button type="button" class="tl-link" data-tl="dict-open">Mở trang chi tiết ${ic("arrow-right")}</button>`)}
      <div class="tl-pad"><label class="tl-search">${ic("search")}<input id="tl-dq" type="search" autocomplete="off" placeholder="Gõ chữ Hán, pinyin hoặc nghĩa tiếng Việt…" autofocus></label><div id="tl-dr" class="tl-dr"><p class="note">Nhập một từ để tra nhanh.</p></div></div>`);
  }
  async function dictRun(q) {
    const id = ++dq, box = pane.querySelector("#tl-dr"); if (!box) return;
    if (!q.trim()) { box.innerHTML = `<p class="note">Nhập một từ để tra nhanh.</p>`; return; }
    if (!window.Dict || !Dict.lookup) { box.innerHTML = `<p class="note">Chưa nạp được từ điển.</p>`; return; }
    box.innerHTML = `<p class="note">Đang tra…</p>`;
    let ws = []; try { ws = (await Dict.lookup(q)) || []; } catch (e) {}
    if (id !== dq || !pane.querySelector("#tl-dr")) return;
    box.innerHTML = ws.length ? ws.slice(0, 8).map((w) => `<button type="button" class="tl-dw" data-tl="dict-word" data-v="${esc(w.z)}"><b class="zh">${esc(w.z)}</b><span><em>${esc(w.p || "")}</em>${w.h ? ` <small>${esc(w.h)}</small>` : ""}<small class="tl-dv">${esc(String(w.v || "").slice(0, 140))}</small></span></button>`).join("") : `<p class="note">Không tìm thấy “${esc(q)}”.</p>`;
  }

  // ---------- Nhiệm vụ hằng ngày ----------
  function quest() {
    let its = []; try { its = Dash.planItems(); } catch (e) {}
    const done = its.filter((x) => x.done).length, d = new Date(), wd = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"][d.getDay()];
    const rows = its.map((x, i) => `<button type="button" class="tl-q ${x.done ? "ok" : ""} ${x.next ? "next" : ""}" data-tl="quest-go" data-v="${i}"><span class="tl-qi">${ic(x.done ? "check" : x.ic)}</span><span class="tl-qt"><small>${esc(x.sub)}</small><b>${esc(x.t)}</b></span>${x.prog ? `<em>${esc(x.prog)}</em>` : x.min ? `<em>~${x.min} phút</em>` : ""}</button>`).join("");
    openPane("quest", `${head("list-checks", "Nhiệm vụ hằng ngày", `<button type="button" class="tl-link" data-tl="road">Lộ trình ${ic("arrow-right")}</button>`)}
      <div class="tl-pad"><div class="tl-qh"><div><b>${wd} ${d.getDate()}/${d.getMonth() + 1}</b><small>Làm hết để giữ nhịp học mỗi ngày</small></div><span class="tl-qn"><b>${done}</b>/${its.length} việc</span></div>
      <div class="tl-qbar">${its.map((x) => `<i class="${x.done ? "on" : ""}"></i>`).join("")}</div><div class="tl-ql">${rows || `<p class="note">Hôm nay chưa có việc nào.</p>`}</div></div>`);
  }

  // ---------- Tin nhắn (gộp Bạn bè) ----------
  async function msgOpen() {
    if (!signed()) return openPane("msg", head("message-circle", "Tin nhắn") + needLogin("tin nhắn và bạn bè"));
    if (!Core.nick()) return openPane("msg", head("message-circle", "Tin nhắn") + `<p class="note tl-pad">Đặt biệt danh trước để bạn bè tìm thấy bạn.</p><div class="tl-pad"><button type="button" class="primary" data-tl="nick">Đặt biệt danh</button></div>`);
    msg.chat = null; msgShell(); await msgLoad();
    clearInterval(msg.timer); msg.timer = setInterval(() => { if (!document.hidden && view === "msg") (msg.chat ? chatLoad() : msgLoad()); }, 8000);
  }
  function msgShell() {
    openPane("msg", `${head("message-circle", "Tin nhắn", `<button type="button" class="tl-ib" data-tl="fr" aria-label="Bạn bè và lời mời" title="Bạn bè và lời mời">${ic("users")}${msg.fr && msg.fr.incoming.length ? `<i class="tl-ibd">${msg.fr.incoming.length}</i>` : ""}</button>`)}
      <div class="tl-pad tl-top"><label class="tl-search">${ic("search")}<input id="tl-mq" type="search" autocomplete="off" placeholder="Tìm bạn theo biệt danh" value="${esc(msg.q)}"></label>
      <div class="tl-tabs"><button type="button" class="${msg.tab === "all" ? "on" : ""}" data-tl="mtab" data-v="all">Tất cả</button><button type="button" class="${msg.tab === "unread" ? "on" : ""}" data-tl="mtab" data-v="unread">Chưa đọc</button></div></div>
      <div id="tl-ml" class="tl-ml"><p class="note tl-pad">Đang tải…</p></div>`, "tl-msg");
  }
  async function msgLoad() {
    try { const [t, f] = await Promise.all([Cloud.threads(), Cloud.friends()]); msg.list = t; msg.fr = f; } catch (e) { const b = pane.querySelector("#tl-ml"); if (b) b.innerHTML = `<p class="note tl-pad">Chưa tải được: ${esc((e && e.message) || e)}</p>`; return; }
    unread = msg.list.reduce((a, x) => a + (x.unread || 0), 0); paintDot();
    const ib = pane.querySelector('[data-tl="fr"]'); if (ib) ib.innerHTML = ic("users") + (msg.fr.incoming.length ? `<i class="tl-ibd">${msg.fr.incoming.length}</i>` : "");
    msgPaint();
  }
  function msgPaint() {
    const b = pane.querySelector("#tl-ml"); if (!b || !msg.list) return;
    const q = msg.q.trim().toLowerCase();
    let L = msg.list.filter((x) => (msg.tab !== "unread" || x.unread) && (!q || String(x.nick || "").toLowerCase().includes(q)));
    const inc = msg.fr && msg.fr.incoming.length ? `<button type="button" class="tl-req" data-tl="fr">${ic("user-plus")} ${msg.fr.incoming.length} lời mời kết bạn đang chờ</button>` : "";
    const add = q && !msg.list.some((x) => String(x.nick || "").toLowerCase() === q) ? `<button type="button" class="tl-req" data-tl="fr-add" data-v="${esc(msg.q.trim())}">${ic("user-plus")} Kết bạn với @${esc(msg.q.trim())}</button>` : "";
    b.innerHTML = inc + add + (L.length ? L.map((x) => `<button type="button" class="tl-th ${x.unread ? "un" : ""}" data-tl="chat" data-v="${x.id}"><span class="tl-av">${ini(x.nick)}</span><span class="tl-tt"><b>${esc(x.nick)}</b><small>${x.last ? (x.last.from_id === Cloud.uid ? "Bạn: " : "") + esc(x.last.kind === "gift" ? "Đã gửi một món quà" : String(x.last.body || "").slice(0, 60)) : "Chưa có tin nhắn"}</small></span><span class="tl-tm">${x.last ? ago(x.last.created_at) : ""}${x.unread ? `<i>${x.unread}</i>` : ""}</span></button>`).join("")
      : `<p class="note tl-pad">${msg.tab === "unread" ? "Không có tin chưa đọc." : msg.list.length ? "Không thấy ai khớp." : "Chưa có bạn bè. Gõ biệt danh ở ô tìm kiếm để kết bạn."}</p>`);
    if (msg.note) { b.insertAdjacentHTML("afterbegin", `<p class="tl-note tl-pad">${msg.note}</p>`); msg.note = ""; }
  }
  async function chatOpen(id) {
    const t = (msg.list || []).find((x) => x.id === id) || { id, nick: "?" };
    msg.chat = { id, nick: t.nick, sig: "" };
    pane.innerHTML = `<div class="tl-h"><button type="button" class="tl-ib" data-tl="back" aria-label="Quay lại">${ic("arrow-left")}</button><span class="tl-av">${ini(t.nick)}</span><b>${esc(t.nick)}</b><span class="tl-sp"></span><button type="button" class="tl-x" data-tl="close" aria-label="Đóng">${ic("x")}</button></div>
      <div id="tl-cm" class="tl-cm"><p class="note tl-pad">Đang tải…</p></div><form class="tl-send" data-tl-form="send"><input id="tl-ct" type="text" maxlength="500" autocomplete="off" placeholder="Nhắn cho ${esc(t.nick)}…"><button type="submit" class="primary" aria-label="Gửi">${ic("send")}</button></form>`;
    pane.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); chatSend(); });
    await chatLoad(); try { await Cloud.markRead(id); poll(); } catch (e) {}
  }
  async function chatLoad() {
    const c = msg.chat; if (!c) return;
    let ms = []; try { ms = await Cloud.chat(c.id); } catch (e) { return; }
    const box = pane.querySelector("#tl-cm"); if (!box || msg.chat !== c) return;
    const sig = ms.length + ":" + (ms.length ? ms[ms.length - 1].id : ""); if (sig === c.sig) return; c.sig = sig;
    box.innerHTML = ms.length ? ms.map((m) => `<div class="tl-b ${m.mine ? "me" : ""}">${m.kind === "gift" ? `${ic("gift")} Quà tặng${!m.mine && !m.claimed ? ` <button type="button" class="tl-link" data-tl="gift-page">Mở để nhận</button>` : ""}` : esc(m.body)}<small>${ago(m.at)}</small></div>`).join("") : `<p class="note tl-pad">Hãy gửi lời chào đầu tiên!</p>`;
    box.scrollTop = box.scrollHeight;
    if (ms.some((m) => !m.mine)) try { await Cloud.markRead(c.id); } catch (e) {}
  }
  async function chatSend() {
    const inp = pane.querySelector("#tl-ct"), t = (inp && inp.value || "").trim(); if (!t || !msg.chat) return;
    inp.value = ""; try { await Cloud.send(msg.chat.id, t, "text"); msg.chat.sig = ""; await chatLoad(); } catch (e) { inp.value = t; alert("Chưa gửi được: " + ((e && e.message) || e)); }
  }
  async function frView() {
    const f = msg.fr || (await Cloud.friends().catch(() => ({ friends: [], incoming: [], outgoing: [] })));
    msg.fr = f;
    const row = (x, btns) => `<div class="tl-fr"><span class="tl-av">${ini(x.nick)}</span><span class="tl-tt"><b>${esc(x.nick)}</b><small>${x.streak ? `Chuỗi ${x.streak} ngày` : ""}</small></span>${btns}</div>`;
    pane.innerHTML = `<div class="tl-h"><button type="button" class="tl-ib" data-tl="back" aria-label="Quay lại">${ic("arrow-left")}</button><b>Bạn bè</b><span class="tl-sp"></span><button type="button" class="tl-x" data-tl="close" aria-label="Đóng">${ic("x")}</button></div>
      <div class="tl-ml"><div class="tl-pad"><form class="tl-send" data-tl-form="add"><input id="tl-fn" type="text" maxlength="16" autocomplete="off" placeholder="Biệt danh muốn kết bạn"><button type="submit" class="primary">${ic("user-plus")} Kết bạn</button></form>${msg.note ? `<p class="tl-note">${msg.note}</p>` : ""}</div>
      ${f.incoming.length ? `<h4 class="tl-sh">Lời mời đang chờ</h4>${f.incoming.map((x) => row(x, `<button type="button" class="primary sm" data-tl="fr-ok" data-v="${x.rowId}">Đồng ý</button><button type="button" class="ghost sm" data-tl="fr-no" data-v="${x.rowId}">Từ chối</button>`)).join("")}` : ""}
      ${f.outgoing.length ? `<h4 class="tl-sh">Đã gửi lời mời</h4>${f.outgoing.map((x) => row(x, `<button type="button" class="ghost sm" data-tl="fr-no" data-v="${x.rowId}">Huỷ</button>`)).join("")}` : ""}
      <h4 class="tl-sh">Bạn bè (${f.friends.length})</h4>${f.friends.length ? f.friends.map((x) => row(x, `<button type="button" class="ghost sm" data-tl="chat" data-v="${x.id}">${ic("message-circle")}</button><button type="button" class="ghost sm" data-tl="pf" data-v="${x.id}:${esc(x.nick)}">${ic("user-round")}</button>`)).join("") : `<p class="note tl-pad">Chưa có bạn bè nào.</p>`}</div>`;
    msg.note = "";
    pane.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); frAdd((pane.querySelector("#tl-fn") || {}).value || ""); });
  }
  async function frAdd(n, back) {
    try { const r = await Cloud.addFriend(n); msg.note = r.accepted ? `Đã kết bạn với ${esc(r.nick)}.` : `Đã gửi lời mời tới ${esc(r.nick)}.`; } catch (e) { msg.note = esc((e && e.message) || e); }
    msg.fr = null; await msgLoad().catch(() => {}); if (back === "list") { msg.q = ""; msgShell(); msgPaint(); } else frView();
  }

  // ---------- Sự kiện ----------
  let dqT = 0;
  function onInput(e) {
    if (e.target.id === "tl-dq") { clearTimeout(dqT); const v = e.target.value; dqT = setTimeout(() => dictRun(v), 250); }
    else if (e.target.id === "tl-mq") { msg.q = e.target.value; msgPaint(); }
  }
  function onKey(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
  async function onClick(e) {
    const b = e.target.closest("[data-tl]"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const k = b.dataset.tl, v = b.dataset.v;
    if (k === "menu") { if (view) { close(); return; } if (Date.now() - hvT < 900) return menu(true); return menu(); }
    if (k !== "close") menu(false);
    switch (k) {
      case "close": return close();
      case "bug": return bug();
      case "bug-send": return bugSend();
      case "bug-list": return bugList();
      case "ideas": close(); return act("ideas");
      case "dict": return dict();
      case "dict-open": close(); return act("tab", "dict");
      case "dict-word": close(); act("tab", "dict"); setTimeout(() => { try { Dict.open(v); } catch (er) {} }, 60); return;
      case "quest": return quest();
      case "quest-go": { let its = []; try { its = Dash.planItems(); } catch (er) {} const x = its[+v]; close(); if (x) act(x.act, x.v); return; }
      case "road": close(); return act("tab", "path");
      case "msg": return msgOpen();
      case "mtab": msg.tab = v; pane.querySelectorAll(".tl-tabs button").forEach((x) => x.classList.toggle("on", x.dataset.v === v)); return msgPaint();
      case "chat": return chatOpen(v);
      case "back": msg.chat = null; msgShell(); return msgLoad();
      case "fr": return frView();
      case "fr-add": return frAdd(v, "list");
      case "fr-ok": try { await Cloud.acceptFriend(+v || v); msg.note = "Đã đồng ý kết bạn."; } catch (er) { msg.note = esc(er.message || er); } msg.fr = null; await msgLoad().catch(() => {}); return frView();
      case "fr-no": try { await Cloud.removeFriend(+v || v); } catch (er) { msg.note = esc(er.message || er); } msg.fr = null; await msgLoad().catch(() => {}); return frView();
      case "pf": close(); return act("pf-open", v);
      case "gift-page": close(); return act("tab", "social");
      case "login": close(); return act("account");
      case "nick": close(); return act("nick-edit");
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(mount, 800)); else setTimeout(mount, 800);
  return { open: (v) => { mount(); ({ bug, msg: msgOpen, dict, quest })[v] && ({ bug, msg: msgOpen, dict, quest })[v](); }, close, poll };
})();
