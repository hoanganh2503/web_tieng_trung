// Tiến độ & Bạn bè: hồ sơ ngắn, phút học trong tuần so với mục tiêu, link mời, gợi ý kết bạn. Mở từ tab Luyện (thẻ "Tiến độ & Bạn bè").
// Phút học mỗi ngày lấy từ Core.S.ui.slog (ngày -> giây), do bộ đếm thời gian trong js/pastel.js ghi từ khi có tính năng này.
const ProgFr = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const U = () => Core.S.ui;
  const crumbs = () => [[(window.AppKit && AppKit.rootLabel ? AppKit.rootLabel() : "Quay lại"), "tab-root"], ["Tiến độ & Bạn bè"]];
  const signed = () => !!(typeof Cloud !== "undefined" && Cloud.configured && Cloud.user);
  const ds = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const DN = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  let goalOpen = false, sug = null, msg = "", myRank = 0;
  const lvChip = () => { try { return "Cấp " + Avatar.levelOf(Core.S.xp || 0); } catch (e) { return esc(Core.rank().title); } };

  // Giây học của từng ngày trong tuần hiện tại (T2 đến CN)
  function week() {
    const now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)), log = U().slog || {}, st = U().study || {};
    return DN.map((n, i) => {
      const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i), k = ds(d), today = k === ds(now);
      return { n, k, today, future: d > now && !today, sec: Math.max(log[k] || 0, today && st.day === k ? st.sec || 0 : 0) };
    });
  }
  const goalMin = () => U().goalMin || 45;

  function chart(w) {
    const g = goalMin(), mx = Math.max(g, ...w.map((x) => Math.round(x.sec / 60)), 1), H = 110, y = (m) => Math.round(H - (m / mx) * H);
    return `<div class="pfxchart" style="--h:${H}px"><i class="pfxgoal" style="bottom:${Math.round((g / mx) * H) + 24}px"></i>${w.map((x) => { const m = Math.round(x.sec / 60); return `<div class="pfxcol ${x.today ? "today" : ""} ${x.future ? "fut" : ""}"><small>${m ? m : ""}</small><span class="pfxbar ${m >= g ? "ok" : ""}" style="height:${Math.max(m ? 6 : 3, Math.round((m / mx) * H))}px"></span><b>${x.today ? "Nay" : x.n}</b></div>`; }).join("")}</div>`;
  }

  function sugHtml() {
    if (!signed()) return `<section class="pcard tone-lav"><header class="pc-h"><span class="pc-i">${picOr("users-round")}</span><h2>Gợi ý kết bạn</h2></header><p class="note">Đăng nhập để thấy gợi ý và kết bạn với người học khác.</p><div class="row"><button class="primary" data-act="account">${ic("log-in")} Đăng nhập</button></div></section>`;
    const body = sug == null ? `<p class="note">Đang tìm bạn học…</p>` : sug.length ? `<div class="pfxsug">${sug.map((p, i) => `<div class="pfxs"><span class="pfxav">${esc((p.nick || "?").slice(0, 1).toUpperCase())}</span><div><b>${esc(p.nick)}</b><small>${p.streak ? p.streak + " ngày chuỗi · " : ""}${p.total_xp || 0} XP</small></div><button type="button" class="ghost" data-act="pf-add" data-v="${i}">${ic("user-plus")} Kết bạn</button></div>`).join("")}</div>` : `<p class="note">Chưa có gợi ý nào lúc này.</p>`;
    return `<section class="pcard tone-lav"><header class="pc-h"><span class="pc-i">${picOr("users-round")}</span><h2>Gợi ý kết bạn</h2></header>${body}</section>`;
  }

  function render() {
    const S = Core.S, r = Core.rank(), si = Core.streakInfo(), nick = Core.nick() || "", w = week(), tot = w.reduce((a, x) => a + x.sec, 0), g = goalMin();
    const hit = w.filter((x) => Math.round(x.sec / 60) >= g).length, todayM = Math.round((w.find((x) => x.today) || { sec: 0 }).sec / 60);
    const link = signed() && window.PastelSet ? `${location.origin}${location.pathname}?ketban=${encodeURIComponent(Cloud.uid + ":" + nick)}` : "";
    let face = ""; try { face = Fx.face(((S.ui.shop || {}).mascot) || "wukong"); } catch (e) {}
    const goals = [[30, "30"], [45, "45"], [60, "60"], [180, "180"]];
    AppKit.show(crumbs(), `<div class="dict pfx"><div class="idgrid">
      <section class="pcard tone-peach"><div class="pfxme"><span class="pfxface">${face}</span><div><h2>${esc(nick || "Bạn")}</h2>${nick ? `<small>@${esc(nick)}</small>` : ""}</div></div>
        <div class="pfxlv"><b>${lvChip()}</b><div class="xpbar"><div style="width:${r.pct}%"></div></div><span>${S.xp || 0} XP</span></div>
        <p class="note">${r.need ? `Còn ${r.need} XP để lên ${esc(r.nextTitle)}` : "Bạn đã đạt cấp cao nhất"}</p>
        <div class="pfxtiles"><div class="pfxt"><span>${ic("flame")}</span><b>${si.streak} ngày</b><small>Chuỗi</small></div><div class="pfxt"><span>${ic("trophy")}</span><b>${myRank ? "#" + myRank : signed() ? "50+" : "-"}</b><small>Hạng XP</small></div></div>
        <p class="note">Đã thuộc ${Core.mastered ? Core.mastered() : 0} từ</p></section>
      <section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${picOr("clock")}</span><h2>${Math.round(tot / 60)} phút học tuần này</h2></header>
        <div class="pfxgoalrow"><button type="button" class="ghost" data-act="pf-goal">${ic("clock")} ${g} phút/ngày</button>${goalOpen ? `<div class="pfxpop"><b>Mục tiêu mỗi ngày (phút)</b><div class="pgoal">${goals.map(([v, l]) => `<button type="button" class="ppill ${g === v ? "on" : ""}" data-act="goal-set" data-v="${v}">${l}</button>`).join("")}</div></div>` : ""}</div>
        ${chart(w)}
        <p class="note">Đạt mục tiêu ${hit}/7 ngày · hôm nay ${todayM} phút</p><p class="note pfxnote">Phút học được ghi từ khi bạn mở trang này, các ngày trước chưa có số liệu.</p></section>
      <section class="pcard tone-pink"><header class="pc-h"><span class="pc-i">${picOr("users-round")}</span><h2>Bạn bè</h2></header>
        ${signed() ? `<p class="note">Mời bạn học cùng: bạn ấy mở link và đăng nhập là thành bạn bè.</p>
          <label class="pfield"><small>ID của bạn</small><span class="pbox">${ic("at-sign")}<b>${esc(nick || "chưa đặt biệt danh")}</b><button type="button" class="pcopy" data-act="copy-text" data-v="${esc(nick)}" aria-label="Chép ID">${ic("copy")}</button></span></label>
          <div class="row"><button class="primary" data-act="copy-text" data-v="${esc(link)}">${ic("link")} Sao chép link mời</button><button class="ghost" data-act="tab" data-v="social">${ic("users-round")} Mở Bạn bè</button></div>
          <div class="pfxadd"><input id="pf-id" class="typein" maxlength="16" placeholder="Nhập ID bạn bè, ví dụ: lan.nguyen" autocomplete="off"><button type="button" class="ghost" data-act="pf-find">${ic("search")} Tìm</button></div><p class="note" id="pf-msg">${esc(msg)}</p>`
        : `<p class="note">Đăng nhập để có ID riêng và link mời bạn bè.</p><div class="row"><button class="primary" data-act="account">${ic("log-in")} Đăng nhập</button></div>`}</section>
      ${sugHtml()}</div></div>`);
  }

  async function loadSug() {
    if (!signed()) return;
    try {
      const [b, f] = await Promise.all([Cloud.board("total"), Cloud.friends()]);
      const mi = (b.rows || []).findIndex((p) => p.user_id === Cloud.uid); myRank = mi >= 0 ? mi + 1 : 0;
      const skip = new Set([Cloud.uid, ...f.friends.map((x) => x.id), ...f.incoming.map((x) => x.id), ...f.outgoing.map((x) => x.id)]);
      const rows = (b.rows || []).filter((p) => p.nick && !p.hidden && !skip.has(p.user_id));
      for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]]; }
      sug = rows.slice(0, 6);
    } catch (e) { sug = []; }
    if (document.querySelector(".pfx")) render();
  }
  function open() { goalOpen = false; sug = null; msg = ""; render(); loadSug(); }

  function register() {
    const A = AppKit.actions;
    A["st-pf"] = open;
    A["pf-goal"] = () => { goalOpen = !goalOpen; render(); };
    const goalSet = A["goal-set"];
    A["goal-set"] = (v) => { if (document.querySelector(".pfx")) { U().goalMin = +v; Core.save(); goalOpen = false; render(); } else if (goalSet) goalSet(v); };
    A["pf-add"] = async (v) => {
      const p = (sug || [])[+v]; if (!p) return;
      try { const r = await Cloud.addFriendId(p.user_id, p.nick); AppKit.toast(r && r.accepted ? `Đã kết bạn với ${p.nick}.` : `Đã gửi lời mời cho ${p.nick}.`); sug = sug.filter((x) => x !== p); render(); }
      catch (e) { AppKit.toast(Cloud.errText ? Cloud.errText(e) : String(e.message || e)); }
    };
    A["pf-find"] = async () => {
      const v = ((document.getElementById("pf-id") || {}).value || "").trim(); if (!v) { msg = "Hãy nhập ID của bạn bè."; return render(); }
      try { const r = await Cloud.addFriend(v); msg = r && r.accepted ? `Đã kết bạn với ${r.nick}.` : `Đã gửi lời mời cho ${r.nick}.`; } catch (e) { msg = Cloud.errText ? Cloud.errText(e) : String(e.message || e); }
      render();
    };
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  return { open };
})();
window.ProgFr = ProgFr;
