// Trung tâm thông báo + Hòm thư: chuông ở thanh trên cùng, báo ngay khi có lời mời kết bạn, tin nhắn, quà, gói mới... không cần tải lại web.
// Cách làm: hỏi máy chủ định kỳ (15 giây khi đang mở web, nhanh hơn khi quay lại tab) và nghe kênh realtime nếu bật; có gì mới thì hiện chấm đỏ, thông báo nhỏ, và cập nhật màn hình đang mở.
const Inbox = (() => {
  const K = () => window.AppKit;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ic = (n, c) => (window.ic ? window.ic(n, c) : "");
  const st = () => (Core.S.ui.inbox = Object.assign({ items: [], seenMsg: {}, seenMail: {}, seenFr: {} }, Core.S.ui.inbox || {}));
  const signed = () => Cloud.configured && !!Cloud.user;
  const ICON = { friend: "user-round-plus", msg: "messages-square", mail: "gift", perk: "crown", sys: "bell", req: "coins" };
  const mem = { incoming: [], mail: [], gifts: [], mailOk: false };   // dữ liệu lấy từ máy chủ lần gần nhất (không lưu)
  let open = false, tab = "note", busy = false, pollT = 0, rt = null, lastTier = null, started = false;

  // ---------- Thông báo đã nhận (lưu trên máy, tối đa 60 mục) ----------
  function add(it) {
    const s = st(), old = s.items.find((x) => x.id === it.id);
    if (old) { if (it.refresh) { Object.assign(old, it, { read: false, at: Date.now() }); } else return false; }
    else s.items.unshift(Object.assign({ at: Date.now(), read: false }, it));
    s.items = s.items.slice(0, 60); Core.save();
    if (!it.quiet) announce(it);
    return true;
  }
  function announce(it) {
    paint();
    try { if (navigator.vibrate && !document.hidden) navigator.vibrate(60); } catch (e) {}
    if (document.hidden) {
      try { if ("Notification" in window && Notification.permission === "granted" && navigator.serviceWorker) navigator.serviceWorker.getRegistration().then((r) => r && r.showNotification(it.title, { body: it.body || "", tag: it.id, renotify: true })); } catch (e) {}
      return;
    }
    if (K() && !open) K().toast(`${it.title}${it.body ? ": " + it.body : ""}`, { label: "Xem", fn: () => show(it.kind === "mail" ? "mail" : "note") }, 6000);
  }
  const unreadN = () => st().items.filter((x) => !x.read).length;
  const mailItems = () => {
    const out = [];
    const day = Core.dayStr();
    if ((Core.S.ui.vipGift || "") !== day && Gate.dailyGold() > 0) out.push({ id: "daily:" + day, kind: "daily", title: "Quà đăng nhập hôm nay", body: "Vào học mỗi ngày để nhận quà", gold: Gate.dailyGold(), at: Date.now() });
    (mem.mail || []).forEach((m) => out.push({ id: "mail:" + m.id, kind: "mail", sid: m.id, title: m.note ? "Thư từ chủ ứng dụng" : "Quà từ chủ ứng dụng", body: m.note || "", gold: m.gold || 0, at: Date.parse(m.created_at) || Date.now() }));
    (mem.gifts || []).forEach((g) => out.push({ id: "gift:" + g.id, kind: "gift", sid: g.id, title: "Quà từ " + g.nick, body: "Thẻ Siêu XP 15 phút", gold: 0, at: Date.parse(g.at) || Date.now() }));
    return out.sort((a, b) => b.at - a.at);
  };
  const badgeN = () => unreadN() + mailItems().length;
  function paint() {
    const n = badgeN();
    document.querySelectorAll(".bellchip").forEach((c) => { let b = c.querySelector(".badge"); if (!n) { if (b) b.remove(); } else { if (!b) { b = document.createElement("i"); b.className = "badge"; c.appendChild(b); } b.textContent = n > 9 ? "9+" : n; } c.classList.toggle("ring", n > 0); });
    const base = document.title.replace(/^\(\d+\)\s*/, ""); document.title = n ? `(${n}) ${base}` : base;
  }
  const chip = () => `<button type="button" class="chip bellchip ${badgeN() ? "ring" : ""}" data-act="inbox-open" aria-label="Thông báo và hòm thư" title="Thông báo và hòm thư">${ic("bell")}${badgeN() ? `<i class="badge">${badgeN() > 9 ? "9+" : badgeN()}</i>` : ""}</button>`;

  // ---------- Giao diện bảng thông báo ----------
  const ago = (t) => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? "vừa xong" : s < 3600 ? Math.floor(s / 60) + " phút trước" : s < 86400 ? Math.floor(s / 3600) + " giờ trước" : Math.floor(s / 86400) + " ngày trước"; };
  function noteHtml(it) {
    let act = "";
    if (it.kind === "friend") { const live = mem.incoming.some((r) => String(r.rowId) === String(it.data.rowId)); act = live ? `<div class="ib-act"><button class="primary" data-ib="fr-ok" data-v="${it.data.rowId}">Chấp nhận</button><button data-ib="fr-no" data-v="${it.data.rowId}">Từ chối</button></div>` : `<small class="ib-done">Đã xử lý</small>`; }
    else if (it.kind === "msg") act = `<div class="ib-act"><button class="primary" data-ib="chat" data-v="${esc(it.data.from)}:${esc(it.data.nick)}">Mở trò chuyện</button></div>`;
    else if (it.kind === "mail") act = `<div class="ib-act"><button data-ib="tab" data-v="mail">Xem hòm thư</button></div>`;
    return `<div class="ib-item ${it.read ? "" : "new"}"><span class="ib-ic">${ic(ICON[it.kind] || "bell")}</span><div class="ib-tx"><b>${esc(it.title)}</b>${it.body ? `<p>${esc(it.body)}</p>` : ""}<small>${ago(it.at)}</small>${act}</div></div>`;
  }
  function mailHtml(m) {
    const reward = m.gold ? `+${m.gold} vàng` : m.kind === "gift" ? "1 Thẻ Siêu XP 15 phút" : "";
    return `<div class="ib-item new"><span class="ib-ic">${ic(m.kind === "daily" ? "calendar-check" : "gift")}</span><div class="ib-tx"><b>${esc(m.title)}</b>${m.body ? `<p>${esc(m.body)}</p>` : ""}<small>${reward ? `<em>${esc(reward)}</em> · ` : ""}${ago(m.at)}</small><div class="ib-act"><button class="primary" data-ib="claim" data-v="${esc(m.id)}">Nhận${m.gold ? " " + m.gold + " vàng" : ""}</button></div></div></div>`;
  }
  function render() {
    const el = document.getElementById("inbox"); if (!el) return;
    const notes = st().items, mails = mailItems(), n = unreadN();
    const body = tab === "mail"
      ? (mails.length ? `<div class="ib-bar"><button data-ib="claim-all">Nhận tất cả (${mails.length})</button></div>${mails.map(mailHtml).join("")}` : `<div class="ib-empty">${ic("gift")}<p>Hòm thư trống. Quà từ chủ ứng dụng, bạn bè và quà đăng nhập hằng ngày sẽ về đây.</p></div>`)
      : (notes.length ? `<div class="ib-bar"><button data-ib="read-all">Đánh dấu đã đọc</button><button data-ib="clear">Xóa hết</button></div>${notes.map(noteHtml).join("")}` : `<div class="ib-empty">${ic("bell")}<p>Chưa có thông báo nào. Có lời mời kết bạn, tin nhắn hay quà mới là báo ngay tại đây.</p></div>`);
    el.querySelector(".ib-body").innerHTML = body;
    el.querySelectorAll("[data-tab]").forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle("on", on); const c = b.querySelector("small"); if (c) { const k = b.dataset.tab === "mail" ? mails.length : n; c.textContent = k ? k : ""; } });
  }
  function show(t) {
    tab = t || tab; if (open) { render(); return; } open = true;
    const el = document.createElement("div"); el.id = "inbox"; el.className = "ib-bg";
    el.innerHTML = `<div class="ib" role="dialog" aria-label="Thông báo"><div class="ib-head"><b>${ic("bell")} Thông báo</b><button class="x" data-ib="close" aria-label="Đóng">${ic("x")}</button></div>
      <div class="ib-tabs"><button data-tab="note" data-ib="tab" data-v="note">Thông báo <small></small></button><button data-tab="mail" data-ib="tab" data-v="mail">Hòm thư <small></small></button></div><div class="ib-body"></div></div>`;
    el.addEventListener("click", onClick); document.body.appendChild(el); render(); poll(true);
  }
  function close() { const s = st(); s.items.forEach((x) => { x.read = true; }); Core.save(); const el = document.getElementById("inbox"); if (el) el.remove(); open = false; paint(); }
  async function claim(id) {
    const m = mailItems().find((x) => x.id === id); if (!m) return;
    try {
      if (m.kind === "daily") { Core.S.ui.vipGift = Core.dayStr(); Core.addCoins(m.gold); Core.save(); }
      else if (m.kind === "mail") { const g = await Cloud.mailClaim(m.sid); Core.addCoins(g || m.gold || 0); Core.save(); mem.mail = mem.mail.filter((x) => "mail:" + x.id !== id); }
      else if (m.kind === "gift") { if (await Cloud.claimGift(m.sid)) { Core.addItem("boost15", 1); Core.save(); } mem.gifts = mem.gifts.filter((x) => "gift:" + x.id !== id); }
      try { Fx.play("fanfare"); } catch (e) {}
      if (K()) K().toast(m.gold ? `Đã nhận ${m.gold} vàng.` : "Đã nhận quà, vật phẩm được cất vào Kho đồ.", null, 3500);
    } catch (e) { if (K()) K().toast(Cloud.errText ? Cloud.errText(e) : "Chưa nhận được, thử lại nhé.", null, 4000); }
    paint(); render(); hooks();
  }
  async function onClick(e) {
    if (e.target.id === "inbox") return close();
    const b = e.target.closest("[data-ib]"); if (!b) return; const a = b.dataset.ib, v = b.dataset.v;
    if (a === "close") return close();
    if (a === "tab") { tab = v; render(); return; }
    if (a === "read-all") { st().items.forEach((x) => { x.read = true; }); Core.save(); paint(); render(); return; }
    if (a === "clear") { st().items = []; Core.save(); paint(); render(); return; }
    if (a === "claim") return claim(v);
    if (a === "claim-all") { for (const m of mailItems()) await claim(m.id); return; }
    if (a === "chat") { close(); try { K().actions["chat-open"](v); } catch (er) {} return; }
    if (a === "fr-ok" || a === "fr-no") {
      b.disabled = true;
      try { if (a === "fr-ok") await Cloud.acceptFriend(+v); else await Cloud.removeFriend(+v); mem.incoming = mem.incoming.filter((r) => String(r.rowId) !== String(v)); if (K()) K().toast(a === "fr-ok" ? "Đã chấp nhận lời mời." : "Đã từ chối.", null, 2500); }
      catch (er) { b.disabled = false; if (K()) K().toast(Cloud.errText ? Cloud.errText(er) : "Chưa làm được.", null, 3500); }
      render(); hooks(); poll(true);
    }
  }

  // ---------- Hỏi máy chủ ----------
  // Cập nhật những màn hình đang mở để người dùng thấy ngay, không phải tải lại
  function hooks() { try { K() && K().softRefresh && K().softRefresh(); } catch (e) {} }
  async function poll(force) {
    if (busy) return; if (!force && document.hidden && Date.now() % 4 !== 0) return;
    if (!signed()) { paint(); return; }
    busy = true;
    try {
      const d = await Cloud.inboxData(), s = st();
      mem.incoming = d.incoming || []; mem.gifts = d.gifts || []; mem.mailOk = d.mail != null; if (d.mail != null) mem.mail = d.mail;
      let changed = false;
      mem.incoming.forEach((r) => { if (add({ id: "fr:" + r.rowId, kind: "friend", title: "Lời mời kết bạn", body: `${r.nick} muốn kết bạn với bạn`, data: { rowId: r.rowId, nick: r.nick } })) changed = true; });
      const by = {}; (d.unread || []).forEach((m) => { (by[m.from] = by[m.from] || { nick: m.nick, n: 0, last: m }).n++; });
      Object.entries(by).forEach(([from, g]) => { if (g.n > (s.seenMsg[from] || 0)) { s.seenMsg[from] = g.n; const txt = g.last.kind === "gift" ? "gửi bạn một món quà" : String(g.last.body || "").slice(0, 60); if (add({ id: "msg:" + from, kind: "msg", title: `Tin nhắn từ ${g.nick}`, body: txt, data: { from, nick: g.nick }, refresh: true })) changed = true; } });
      Object.keys(s.seenMsg).forEach((k) => { if (!by[k]) s.seenMsg[k] = 0; });   // đã đọc hết thì lần sau có tin mới lại báo
      (mem.mail || []).forEach((m) => { if (!s.seenMail[m.id]) { s.seenMail[m.id] = 1; if (add({ id: "mailnew:" + m.id, kind: "mail", title: "Bạn có thư mới", body: m.note ? m.note.slice(0, 60) : (m.gold ? `Quà ${m.gold} vàng đang chờ trong hòm thư` : "Có quà trong hòm thư") })) changed = true; } });
      (mem.gifts || []).forEach((g) => { if (!s.seenMail["g" + g.id]) { s.seenMail["g" + g.id] = 1; if (add({ id: "giftnew:" + g.id, kind: "mail", title: `${g.nick} tặng bạn quà`, body: "Mở hòm thư để nhận" })) changed = true; } });
      // đã xử lý ở nơi khác (ví dụ bấm chấp nhận trong trang Bạn bè) thì đánh dấu đã đọc
      s.items.forEach((x) => { if (x.kind === "friend" && !x.read && !mem.incoming.some((r) => String(r.rowId) === String(x.data.rowId))) x.read = true; if (x.kind === "msg" && !x.read && !by[x.data.from]) x.read = true; });
      // gói VIP đổi: báo và vẽ lại màn hình đang mở để mở khóa ngay
      const before = Cloud.tier; await Cloud.checkPerk(); const after = Cloud.tier;
      if (false && lastTier !== null && after !== lastTier) { add({ id: "perk:" + Date.now(), kind: "perk", title: after ? `Bạn được cấp gói ${Gate.nameOf(after)}` : "Gói của bạn đã hết hạn", body: after ? "Đồ độc quyền và quyền lợi đã được mở." : "" }); try { Gate.refresh && Gate.refresh(); } catch (e) {} if (K() && document.querySelector("header.top")) K().refresh(); changed = true; }
      lastTier = after; void before;
      if (changed) Core.save();
    } catch (e) { /* mất mạng: lần sau thử lại */ }
    busy = false; paint(); if (open) render(); hooks();
  }
  function schedule() { clearTimeout(pollT); pollT = setTimeout(() => { poll(); schedule(); }, document.hidden ? 60000 : 15000); }
  function realtime() {
    if (rt || !signed() || !Cloud.channel) return;
    try {
      const uid = Cloud.uid, soon = () => { clearTimeout(realtime.t); realtime.t = setTimeout(() => poll(true), 400); };
      rt = Cloud.channel("inbox-" + uid)
        .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `to_id=eq.${uid}` }, soon)
        .on("postgres_changes", { event: "*", schema: "public", table: "friends", filter: `to_id=eq.${uid}` }, soon)
        .subscribe();
    } catch (e) { rt = null; }
  }
  function init() {
    if (started) return; started = true;
    if (K()) { K().actions["inbox-open"] = () => show(); }
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { poll(true); schedule(); } });
    window.addEventListener("focus", () => poll(true)); window.addEventListener("online", () => poll(true));
    Cloud.onChange(() => { if (signed()) { realtime(); setTimeout(() => poll(true), 600); } else { if (rt) { try { Cloud.dropChannel(rt); } catch (e) {} rt = null; } paint(); } });
    setTimeout(() => { paint(); if (K() && document.querySelector("header.top")) K().refresh(); }, 300);
    setTimeout(() => { realtime(); poll(true); }, 2500); schedule();
  }
  return { init, chip, poll, poke: () => poll(true), show, add, paint, claimDaily: () => claim("daily:" + Core.dayStr()) };
})();
window.Inbox = Inbox;
