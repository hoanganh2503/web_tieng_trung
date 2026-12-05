// Bảng ý tưởng: học sinh gửi đề xuất tính năng, bình chọn, bình luận; chủ web đổi trạng thái và trả lời với nhãn "Đội ngũ".
// Bảng ideas, idea_votes (supabase-yeucau.sql) và idea_comments (supabase-ykien.sql). Thiếu bảng nào thì phần đó báo rõ, phần còn lại vẫn chạy.
const Ideas = (() => {
  const CL = () => (typeof Cloud !== "undefined" ? Cloud : null);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ST = [["xem", "Đang xem xét", "eye"], ["kehoach", "Đã lên kế hoạch", "calendar-check"], ["lam", "Đang làm", "timer"], ["xong", "Đã xong", "circle-check"]];
  const SHIELD = `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>`;
  const S = { rows: [], votes: {}, mine: {}, cm: {}, cmErr: "", people: {}, filter: "all", sort: "top", err: "", loading: false, busy: false, title: "", body: "", open: "", reply: "", draft: "", sending: false };
  const sb = () => (CL() && CL().sbc) || null;
  const signed = () => !!(CL() && CL().configured && CL().user && sb());
  const isOwner = () => !!(CL() && CL().realPerk === "owner");
  const ago = (t) => { const m = Math.max(0, (Date.now() - new Date(t).getTime()) / 60000); return m < 2 ? "vừa xong" : m < 60 ? Math.floor(m) + " phút" : m < 1440 ? Math.floor(m / 60) + " giờ" : m < 43200 ? Math.floor(m / 1440) + " ngày" : Math.floor(m / 43200) + " tháng"; };
  const stOf = (x) => ST.find((s) => s[0] === (x.status || "xem")) || ST[0];

  async function load() {
    if (!signed()) { S.rows = []; return; }
    S.loading = true; S.err = "";
    try {
      const a = await sb().from("ideas").select("*").order("created_at", { ascending: false }).limit(300);
      if (a.error) throw a.error;
      const v = await sb().from("idea_votes").select("idea_id,user_id");
      if (v.error) throw v.error;
      S.rows = a.data || []; S.votes = {}; S.mine = {};
      (v.data || []).forEach((r) => { S.votes[r.idea_id] = (S.votes[r.idea_id] || 0) + 1; if (r.user_id === CL().uid) S.mine[r.idea_id] = true; });
    } catch (e) { S.err = /relation|does not exist|schema cache/i.test(String(e.message || e)) ? "missing" : String(e.message || e); }
    await loadCm();
    await loadPeople();
    S.loading = false;
  }
  async function loadCm() {
    S.cm = {}; S.cmErr = "";
    try {
      const c = await sb().from("idea_comments").select("id,idea_id,parent_id,user_id,nick,body,team,created_at").order("created_at", { ascending: true }).limit(3000);
      if (c.error) throw c.error;
      (c.data || []).forEach((r) => { (S.cm[r.idea_id] = S.cm[r.idea_id] || []).push(r); });
    } catch (e) { S.cmErr = /relation|does not exist|schema cache/i.test(String(e.message || e)) ? "missing" : String(e.message || e); }
  }
  // Ảnh đại diện lấy từ bảng xếp hạng (look = bộ đồ của nhân vật), giống trang Tiến độ & Bạn bè
  async function loadPeople() {
    const ids = [...new Set([...S.rows.map((x) => x.user_id), ...Object.values(S.cm).flat().map((c) => c.user_id)].filter((x) => x && !S.people[x]))];
    for (let i = 0; i < ids.length; i += 150) {
      try { const r = await sb().from("leaderboard").select("user_id,nick,look,mascot").in("user_id", ids.slice(i, i + 150)); (r.data || []).forEach((p) => { S.people[p.user_id] = p; }); } catch (e) {}
    }
  }
  function av(uid, nick, cls) {
    const p = S.people[uid] || {};
    try {
      const look = (p.look && Avatar.unpack(p.look)) || (uid === (CL() && CL().uid) ? Avatar.mine() : { mascot: p.mascot || "wukong" });
      return `<span class="idav ${cls || ""}">${Avatar.html(look, nick || p.nick || "?", "")}</span>`;
    } catch (e) { return `<span class="idav ${cls || ""}"><i>${esc(String(nick || "?").charAt(0).toUpperCase())}</i></span>`; }
  }
  const who = (uid, nick) => esc(nick || (S.people[uid] || {}).nick || "Ẩn danh");
  const teamAv = (cls) => `<span class="idav team ${cls || ""}">${SHIELD}</span>`;

  const filtered = () => {
    let r = S.rows.slice();
    if (S.filter === "mine") r = r.filter((x) => x.user_id === (CL() && CL().uid));
    else if (S.filter !== "all") r = r.filter((x) => (x.status || "xem") === S.filter);
    if (S.sort === "new") r.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    else r.sort((a, b) => (S.votes[b.id] || 0) - (S.votes[a.id] || 0) || new Date(b.created_at) - new Date(a.created_at));
    return r;
  };
  const stat = (k) => S.rows.filter((x) => (x.status || "xem") === k).length;
  const cmList = (id) => S.cm[id] || [];

  // ---------- Thẻ ý tưởng ----------
  function voteBtn(x, big) {
    const n = S.votes[x.id] || 0, on = !!S.mine[x.id];
    return `<button type="button" class="idup ${on ? "on" : ""} ${big ? "big" : ""}" data-act="idea-vote" data-v="${esc(x.id)}" aria-pressed="${on}" aria-label="Bình chọn">${ic("arrow-up")}<b>${n}</b></button>`;
  }
  function peek(x) {
    const l = cmList(x.id); if (!l.length) return "";
    const t = [...l].reverse().find((c) => c.team) || l[l.length - 1];
    return `<div class="idpeek ${t.team ? "team" : ""}">${t.team ? teamAv("xs") : av(t.user_id, t.nick, "xs")}<div><b>${t.team ? "Đội ngũ" : who(t.user_id, t.nick)}</b><p>${esc(t.body)}</p></div></div>`;
  }
  function card(x) {
    const st = stOf(x), n = cmList(x.id).length;
    return `<article class="idcard" data-act="idea-open" data-v="${esc(x.id)}" tabindex="0" role="button" aria-label="${esc(x.title)}">
      <div class="idc-top"><span class="idtag st-${st[0]}">${ic(st[2])} ${st[1]}</span><small>${ago(x.created_at)}</small></div>
      <h3>${esc(x.title)}</h3>${x.body ? `<p class="idc-b">${esc(x.body)}</p>` : ""}${peek(x)}
      <div class="idc-foot">${voteBtn(x)}<span class="idc-who">${av(x.user_id, x.nick, "xs")}<span>${who(x.user_id, x.nick)}</span></span><span class="idc-cm">${ic("message-circle")} ${n ? n + " bình luận" : "Bình luận"}</span></div></article>`;
  }
  function body() {
    if (!signed()) return `<section class="pcard tone-pink"><p class="note">Đăng nhập để gửi ý tưởng và bình chọn.</p><div class="melist"><button class="mebtn" data-act="account"><span>${picOr("log-in")}</span><b>Đăng nhập</b><i>${ic("chevron-right")}</i></button></div></section>`;
    if (S.err === "missing") return `<section class="pcard tone-peach"><p class="note">Bảng ý tưởng chưa được bật trên máy chủ (chủ web cần chạy tệp <b>supabase-yeucau.sql</b> một lần).</p></section>`;
    const r = filtered();
    const pills = [["all", "Tất cả", "", S.rows.length], ...ST.map((s) => [s[0], s[1], s[2], stat(s[0])]), ["mine", "Của tôi", "user-round", S.rows.filter((x) => x.user_id === CL().uid).length]];
    return `<section class="idsend">
        <span class="idsend-i">${ic("send")}</span><h2>Gửi ý tưởng</h2>
        <label class="idf"><small>Tên ý tưởng <i>${S.title.length}/120</i></small><input id="id-title" maxlength="120" value="${esc(S.title)}" placeholder="Bạn muốn web có thêm gì?"></label>
        <label class="idf grow"><small>Mô tả ngắn <i>${S.body.length}/1000</i></small><input id="id-body" maxlength="1000" value="${esc(S.body)}" placeholder="Bạn muốn làm được gì, và vì sao?"></label>
        <button type="button" class="idgo" data-act="idea-send" ${S.busy ? "disabled" : ""}>${ic("send")} Gửi ý tưởng</button>
        ${S.err ? `<p class="note">${esc(S.err)}</p>` : ""}</section>
      <section class="idboard">
        <header class="idb-h"><span class="idsend-i">${ic("messages-square")}</span><h2>Bảng ý tưởng</h2>
          <div class="idfil">${pills.map(([k, n, i, c]) => `<button type="button" class="${S.filter === k ? "on" : ""}" data-act="idea-filter" data-v="${k}">${i ? ic(i) : ""}${n}${k === "all" ? "" : ` <em>${c}</em>`}</button>`).join("")}</div></header>
        <div class="idsort">${[["top", "Nhiều bình chọn"], ["new", "Mới nhất"]].map(([k, n]) => `<button type="button" class="${S.sort === k ? "on" : ""}" data-act="idea-sort" data-v="${k}">${n}</button>`).join("")}</div>
        ${S.loading && !S.rows.length ? `<p class="note">Đang tải…</p>` : r.length ? `<div class="idcards">${r.map(card).join("")}</div>` : `<p class="note">${S.filter === "all" ? "Chưa có ý tưởng nào. Bạn hãy là người đầu tiên!" : "Chưa có ý tưởng nào ở mục này."}</p>`}
      </section>`;
  }
  function paint() {
    const host = document.getElementById("idpage");
    if (host) { host.innerHTML = body(); return; }
    AppKit.show([["Cá nhân", "tab-root"], ["Yêu cầu tính năng"]], `<div class="idpage" id="idpage">${body()}</div>`);
  }

  // ---------- Bảng chi tiết bên phải ----------
  function cmItem(c, kids) {
    const mine = c.user_id === (CL() && CL().uid), canDel = mine || isOwner();
    return `<div class="idcm ${c.team ? "team" : ""}" data-cm="${esc(c.id)}">
      <div class="idcm-h">${c.team ? teamAv("sm") : av(c.user_id, c.nick, "sm")}<b>${c.team ? ((window.SITE || {}).name || "PandaGo") : who(c.user_id, c.nick)}</b>${c.team ? `<span class="idteam">Đội ngũ</span>` : ""}<small>· ${ago(c.created_at)}</small></div>
      <p>${esc(c.body)}</p>
      <div class="idcm-a"><button type="button" data-d="reply" data-v="${esc(c.parent_id || c.id)}" data-n="${esc(c.team ? "Đội ngũ" : c.nick || "")}">${ic("message-circle")} Trả lời</button>${canDel ? `<button type="button" class="del" data-d="del" data-v="${esc(c.id)}">${ic("trash-2")} Xoá</button>` : ""}</div>
      ${kids && kids.length ? `<div class="idcm-kids">${kids.map((k) => cmItem(k)).join("")}</div>` : ""}</div>`;
  }
  function drawerHtml() {
    const list = filtered(), i = list.findIndex((x) => String(x.id) === String(S.open));
    const x = i >= 0 ? list[i] : S.rows.find((r) => String(r.id) === String(S.open)); if (!x) return "";
    const st = stOf(x), all = cmList(x.id);
    const roots = all.filter((c) => !c.parent_id).sort((a, b) => (b.team ? 1 : 0) - (a.team ? 1 : 0) || new Date(a.created_at) - new Date(b.created_at));
    const kids = (id) => all.filter((c) => String(c.parent_id) === String(id));
    const rp = S.reply ? all.find((c) => String(c.id) === String(S.reply)) : null;
    return `<div class="iddim" data-d="close"></div><aside class="iddraw" role="dialog" aria-modal="true" aria-label="${esc(x.title)}">
      <div class="idd-top"><button type="button" class="iddb" data-d="prev" ${i <= 0 ? "disabled" : ""} aria-label="Ý trước">${ic("arrow-left")}</button><button type="button" class="iddb" data-d="next" ${i < 0 || i >= list.length - 1 ? "disabled" : ""} aria-label="Ý sau">${ic("chevron-right")}</button>
        <small>${i >= 0 ? `${i + 1} / ${list.length}` : ""}</small><span class="sp"></span><button type="button" class="iddb" data-d="close" aria-label="Đóng">${ic("x")}</button></div>
      <div class="idd-body">
        <div class="idd-meta">${isOwner() ? `<select class="idst" data-idea="${esc(x.id)}" aria-label="Đổi trạng thái">${ST.map((s) => `<option value="${s[0]}" ${s[0] === st[0] ? "selected" : ""}>${s[1]}</option>`).join("")}</select>` : `<span class="idtag st-${st[0]}">${ic(st[2])} ${st[1]}</span>`}<span class="idc-who">${av(x.user_id, x.nick, "xs")}<span>${who(x.user_id, x.nick)} · ${ago(x.created_at)}</span></span></div>
        <h2>${esc(x.title)}</h2>${x.body ? `<p class="idd-b">${esc(x.body)}</p>` : ""}
        <div class="idd-vote"><button type="button" class="idup big ${S.mine[x.id] ? "on" : ""}" data-d="vote" data-v="${esc(x.id)}" aria-pressed="${!!S.mine[x.id]}">${ic("arrow-up")}<b>${S.votes[x.id] || 0}</b></button><small>${S.mine[x.id] ? "Bạn đã bình chọn ý này" : "Bấm để bình chọn cho ý này"}</small></div>
        <h3>${all.length} bình luận</h3>
        ${S.cmErr === "missing" ? `<p class="note">Phần bình luận chưa được bật trên máy chủ${isOwner() ? " (chạy tệp <b>supabase-ykien.sql</b> một lần trong Supabase)" : ""}.</p>` : roots.length ? roots.map((c) => cmItem(c, kids(c.id))).join("") : `<p class="note">Chưa có bình luận. ${isOwner() ? "Trả lời để học sinh biết ý này đang được xử lý ra sao." : "Hãy nói thêm vì sao bạn cần tính năng này."}</p>`}
      </div>
      ${S.cmErr === "missing" ? "" : `<div class="idd-foot">${rp ? `<div class="idd-rp">Đang trả lời <b>${esc(rp.team ? "Đội ngũ" : rp.nick || "")}</b><button type="button" data-d="unreply" aria-label="Huỷ trả lời">${ic("x")}</button></div>` : ""}
        <div class="idd-in">${isOwner() ? teamAv("sm") : ""}<input id="idd-text" maxlength="1000" value="${esc(S.draft)}" placeholder="${isOwner() ? "Trả lời với tư cách Đội ngũ…" : "Viết bình luận…"}"><button type="button" class="idgo" data-d="send" ${S.sending ? "disabled" : ""}>Gửi</button></div></div>`}
    </aside>`;
  }
  let dEl = null;
  function paintDrawer(focus) {
    if (!S.open) { if (dEl) { dEl.remove(); dEl = null; document.body.classList.remove("id-lock"); } return; }
    const keep = dEl && dEl.querySelector(".idd-body") ? dEl.querySelector(".idd-body").scrollTop : 0;
    if (!dEl) { dEl = document.createElement("div"); dEl.className = "idd-wrap"; document.body.appendChild(dEl); dEl.addEventListener("click", onDrawer); dEl.addEventListener("keydown", onKey); }
    dEl.innerHTML = drawerHtml(); document.body.classList.add("id-lock");
    const b = dEl.querySelector(".idd-body"); if (b) b.scrollTop = focus === "top" ? 0 : keep;
    if (focus === "input") { const t = dEl.querySelector("#idd-text"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }
  }
  function openIdea(id) { S.open = id; S.reply = ""; S.draft = ""; paintDrawer("top"); }
  function step(d) { const l = filtered(), i = l.findIndex((x) => String(x.id) === String(S.open)); const n = l[i + d]; if (n) openIdea(n.id); }
  async function vote(v) {
    if (!signed()) return; const had = !!S.mine[v];
    S.mine[v] = !had; S.votes[v] = Math.max(0, (S.votes[v] || 0) + (had ? -1 : 1)); paint(); paintDrawer();
    const q = had ? sb().from("idea_votes").delete().eq("idea_id", v).eq("user_id", CL().uid) : sb().from("idea_votes").insert({ idea_id: v, user_id: CL().uid });
    const { error } = await q; if (error) { await load(); paint(); paintDrawer(); }
  }
  async function send() {
    const t = S.draft.trim(); if (!t || S.sending) return;
    if (!isOwner() && !Core.nick()) return AppKit.toast("Hãy đặt biệt danh trước khi bình luận.");
    S.sending = true; paintDrawer();
    const rec = { idea_id: S.open, user_id: CL().uid, nick: Core.nick() || "Ẩn danh", body: t.slice(0, 1000), team: isOwner() };
    if (S.reply) rec.parent_id = S.reply;
    const { error } = await sb().from("idea_comments").insert(rec);
    S.sending = false;
    if (error) { AppKit.toast(/row-level|policy/i.test(error.message || "") ? "Không gửi được: máy chủ chưa cho phép (kiểm tra supabase-ykien.sql)." : "Không gửi được bình luận."); paintDrawer("input"); return; }
    S.draft = ""; S.reply = ""; await loadCm(); await loadPeople(); paint(); paintDrawer();
    const b = dEl && dEl.querySelector(".idd-body"); if (b) b.scrollTop = b.scrollHeight;
  }
  async function delCm(id) {
    const { error } = await sb().from("idea_comments").delete().eq("id", id);
    if (error) AppKit.toast("Không xoá được bình luận."); await loadCm(); paint(); paintDrawer();
  }
  function onDrawer(e) {
    const b = e.target.closest("[data-d]"); if (!b || b.disabled) return; const d = b.dataset.d;
    if (d === "close") { S.open = ""; paintDrawer(); }
    else if (d === "prev") step(-1); else if (d === "next") step(1);
    else if (d === "vote") vote(b.dataset.v);
    else if (d === "reply") { S.reply = b.dataset.v; paintDrawer("input"); }
    else if (d === "unreply") { S.reply = ""; paintDrawer("input"); }
    else if (d === "send") send();
    else if (d === "del") delCm(b.dataset.v);
  }
  function onKey(e) { if (e.target && e.target.id === "idd-text" && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } }

  async function view() { S.open = ""; paintDrawer(); paint(); await load(); paint(); }
  function register() {
    const A = AppKit.actions;
    A.ideas = view;
    A["idea-filter"] = (v) => { S.filter = v; paint(); };
    A["idea-sort"] = (v) => { S.sort = v; paint(); };
    A["idea-open"] = (v) => openIdea(v);
    A["idea-vote"] = (v) => vote(v);
    A["idea-send"] = async () => {
      const t = S.title.trim(), b = S.body.trim(); if (t.length < 4) return AppKit.toast("Tên ý tưởng cần ít nhất 4 ký tự.");
      S.busy = true; S.err = ""; paint();
      const { error } = await sb().from("ideas").insert({ user_id: CL().uid, nick: Core.nick() || "Ẩn danh", title: t, body: b, status: "xem" });
      S.busy = false; if (error) { S.err = String(error.message || error); paint(); return; }
      S.title = S.body = ""; AppKit.toast("Đã gửi ý tưởng, cảm ơn bạn!"); await load(); paint();
    };
    document.addEventListener("input", (e) => {
      const t = e.target; if (!t) return;
      if (t.id === "id-title" || t.id === "id-body") { if (t.id === "id-title") S.title = t.value; else S.body = t.value; const c = t.closest(".idf"); const i = c && c.querySelector("small i"); if (i) i.textContent = `${t.value.length}/${t.id === "id-title" ? 120 : 1000}`; }
      else if (t.id === "idd-text") S.draft = t.value;
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && S.open) { S.open = ""; paintDrawer(); return; }
      const c = e.target && e.target.closest && e.target.closest(".idcard"); if (c && (e.key === "Enter" || e.key === " ") && e.target === c) { e.preventDefault(); openIdea(c.dataset.v); }
    });
    document.addEventListener("change", async (e) => {
      const t = e.target; if (!t || !t.dataset || !t.dataset.idea || !isOwner()) return;
      const { error } = await sb().from("ideas").update({ status: t.value }).eq("id", t.dataset.idea);
      if (error) AppKit.toast("Không đổi được trạng thái."); await load(); paint(); paintDrawer();
    });
    // Rời trang thì đóng bảng chi tiết
    new MutationObserver(() => { if (S.open && !document.getElementById("idpage")) { S.open = ""; paintDrawer(); } }).observe(document.getElementById("app") || document.body, { childList: true, subtree: true });
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  return { view };
})();
window.Ideas = Ideas;
