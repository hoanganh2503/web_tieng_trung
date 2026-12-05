// Trang cá nhân của mỗi người: linh vật, lời giới thiệu, thành tích, nút kết bạn / nhắn tin / mời vào phòng.
const Profile = (() => {
  const K = () => window.AppKit;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ic = (n, c) => K().ic(n, c);
  const hue = (s) => { let h = 0; for (const ch of String(s || "?")) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
  let msg = "", last = null;

  const lookOf = (p) => (p.me ? Avatar.mine() : Avatar.unpack(p.look) || { mascot: p.mascot || "wukong" });
  const avatar = (p, big) => Avatar.html(lookOf(p), p.nick, big ? "big" : "");
  const stat = (ico, n, lab) => `<div class="pfs">${ic(ico)}<b>${n}</b><small>${lab}</small></div>`;

  function html(p) {
    const L = (K().LEAGUES[p.league] || K().LEAGUES[0]), today = Core.dayStr(), on = p.lastDay === today;
    const act = p.me
      ? `<button type="button" data-act="pf-bio">${ic("pencil-line")} Sửa lời giới thiệu</button><button type="button" data-act="shop-fash">${ic("user-round")} Thay thời trang</button><button type="button" data-act="nick-edit2">Đổi biệt danh</button>`
      : `${p.rel.st === "friend" ? `<span class="pfok">${ic("check")} Đã là bạn bè</span><button type="button" data-act="pf-chat" data-v="${p.id}:${esc(p.nick)}">${ic("messages-square")} Nhắn tin</button>${roomBtn(p)}<button type="button" data-act="pf-rm" data-v="${p.rel.rowId}">Hủy kết bạn</button>`
        : p.rel.st === "in" ? `<button type="button" class="primary" data-act="pf-ok" data-v="${p.rel.rowId}">${ic("check")} Chấp nhận lời mời</button><button type="button" data-act="pf-rm" data-v="${p.rel.rowId}">Từ chối</button>`
        : p.rel.st === "out" ? `<span class="pfok">Đã gửi lời mời, chờ bạn ấy chấp nhận</span><button type="button" data-act="pf-rm" data-v="${p.rel.rowId}">Hủy lời mời</button>`
        : `<button type="button" class="primary" data-act="pf-add" data-v="${p.id}:${esc(p.nick)}">${ic("user-round-plus")} Kết bạn</button>${p.bot ? "" : `<button type="button" data-act="pf-chat" data-v="${p.id}:${esc(p.nick)}">${ic("messages-square")} Nhắn tin</button>`}`}`;
    return `<div class="pf" ${lookOf(p).pcover && lookOf(p).pcover !== "auto" ? `data-pc="${esc(lookOf(p).pcover)}"` : ""} style="--h:${hue(p.nick)}">
      <div class="pfban"></div>
      <div class="pfhero" data-act="av-play" title="Chạm để xem lại động tác">${Avatar.fullHtml(lookOf(p), p.nick, "hero")}${Avatar.flagSvg(lookOf(p)) ? `<span class="pfflagw">${Avatar.flagSvg(lookOf(p))}</span>` : ""}</div>
      ${Avatar.introHtml(lookOf(p))}
      <div class="pfnamebar">${Avatar.plateHtml(lookOf(p), p.nick || "Người chơi", "fill")}</div>
      <div class="pfbadges">${p.vip && !window.VIP_OFF ? `<span class="vipchip">${Avatar.vipMark(p.vip)} ${esc(Gate.nameOf(+p.vip || 1))}</span>` : ""}${Avatar.badgeSvg(lookOf(p))}${Avatar.levelFlag(Avatar.levelOf(p.totalXp))}${p.me ? "<small>(bạn)</small>" : ""}${ownerReal() && S().ui.ownerTags !== false && !p.me ? `<em class="bottag ${p.bot ? "" : "real"}">${p.bot ? "Máy (chỉ chủ thấy)" : "Người thật"}</em>` : ""}</div>
      <p class="pfon ${on ? "on" : ""}">${on ? "Đã học hôm nay" : p.lastDay ? "Học gần nhất: " + esc(p.lastDay) : "Chưa có hoạt động"}</p>
      <p class="pfbio">${p.bio ? esc(p.bio) : `<i>${p.me ? "Bạn chưa viết lời giới thiệu." : "Chưa có lời giới thiệu."}</i>`}</p>
      <div class="pfchips"><span style="color:${L[1]}">${Emblem.league(Math.max(0, K().LEAGUES.indexOf(L)), L[1], "mini")} ${esc(L[0])}</span><span>${esc(Core.rankTitle(p.totalXp))}</span></div>
      ${(() => { const xp = p.totalXp || 0, lv = Avatar.levelOf(xp), a = Avatar.xpAt(lv), n = Avatar.xpAt(lv + 1), pct = Math.max(2, Math.min(100, Math.round(((xp - a) / Math.max(1, n - a)) * 100))); return `<div class="pfexp"><div class="pfexp-r"><span class="pfexp-lv">Cấp ${lv}</span><div class="pfexp-bar"><i style="width:${pct}%"></i></div><span class="pfexp-x">${ic("zap")} ${xp.toLocaleString("vi-VN")} XP</span></div><small>Còn ${Math.max(0, n - xp).toLocaleString("vi-VN")} XP để lên cấp ${lv + 1}</small></div>`; })()}
      <div class="pfstats">${stat("star", p.totalXp, "Tổng XP")}${stat("flame", p.streak, "Chuỗi ngày")}${stat("zap", p.weekXp, "XP tuần")}${stat("coins", p.coins == null ? "—" : p.coins, "Vàng")}${stat("users-round", p.friends, "Bạn bè")}</div>
      ${quanCard(p)}
      <div class="pfact">${act}</div>
      ${ownerPanel(p)}
      ${msg ? `<p class="note">${esc(msg)}</p>` : ""}
    </div>
    <h3 class="shsec"><i></i><span>Bài đăng gần đây</span><i></i></h3>
    ${p.posts.length ? p.posts.map((x) => `<article class="post"><div class="pb"><p>${esc(x.body)}</p></div><small class="note">${K().ago(x.created_at)} trước</small></article>`).join("") : `<p class="note">Chưa có bài đăng nào.</p>`}`;
  }
  // Thẻ Thủ Kinh Quán trên trang cá nhân: xem cấp, vàng, vào xem quán; chủ ứng dụng chỉnh được cấp và vàng của mọi người (kể cả mình)
  const qcache = {};
  function quanCard(p) {
    if (p.bot || true) return "";   // đã ẩn Thủ Kinh Tiểu Quán khỏi trang cá nhân
    const q = p.me && window.Quan && Quan.snapshot ? Quan.snapshot() : p.quan, own = ownerReal() && (p.me || p.id), key = p.me ? "me" : p.id;
    if (q) qcache[key] = { q, nick: p.nick };
    if (!q && !own) return `<p class="note">${p.me ? "" : "Bạn ấy chưa mở Thủ Kinh Tiểu Quán."}</p>`;
    const num = (id, ph) => `<label class="fld"><span>${ph}</span><input id="${id}" class="finput" type="number" inputmode="numeric" min="0" placeholder="${ph}"></label>`;
    return `<div class="qcard"><b>${ic("store")} ${esc(q ? q.name || "Thủ Kinh Tiểu Quán" : "Thủ Kinh Tiểu Quán")}</b>
      ${q ? `<div class="qc-row"><span>Cấp <b>${+q.lv || 1}</b></span><span>Vàng <b>${Math.round((q.gold || 0) / 1000).toLocaleString("vi-VN") + "k"}</b></span><span>Ngày <b>${+q.day || 1}</b></span><span>Khách đã phục vụ <b>${+q.served || 0}</b></span></div>
      <div class="qc-act"><button type="button" class="primary" data-act="pf-quan" data-v="${key}">${ic("eye")} Vào xem quán</button></div>` : `<p class="note">Chưa có dữ liệu quán (bạn ấy cần mở app sau khi cập nhật).</p>`}
      ${own ? `<div class="qc-act">${num("pq-lv", "Cấp mới")}${num("pq-gold", "Vàng mới (k)")}<button type="button" data-act="pf-quanset" data-v="${key === "me" ? "me" : p.id}">Chỉnh quán${p.me ? " của tôi" : ""}</button></div><small class="note">Chỉ chủ ứng dụng thấy phần chỉnh này. Để trống ô nào thì giữ nguyên ô đó.</small>` : ""}</div>`;
  }
  // Công cụ chủ ứng dụng ngay trên trang cá nhân của người khác (máy chủ vẫn kiểm tra quyền chủ ở mỗi lệnh)
  function ownerPanel(p) {
    if (p.me || p.bot || !p.id || !ownerReal()) return "";
    const v = `${p.id}:${esc(p.nick)}`, num = (id, ph) => `<input id="${id}" class="finput" type="number" inputmode="numeric" placeholder="${ph || "0"}">`, n1 = Gate.nameOf(1), n2 = Gate.nameOf(2);
    return `<details class="panel formpanel pfown"><summary><b>Công cụ chủ ứng dụng</b> · quản lý ${esc(p.nick)}</summary>
      <p class="note">Chỉ bạn thấy phần này.</p>
      <h4>Tặng quà và gói</h4>
      <div class="fgrid"><label class="fld"><span>Vàng</span>${num("po-gold")}</label><label class="fld"><span>Lượt luyện thêm</span>${num("po-plays")}</label><label class="fld"><span>Số ngày của gói</span>${num("po-days")}</label><label class="fld"><span>Loại gói</span><select id="po-tier"><option value="vip">${esc(n1)}</option><option value="vip2">${esc(n2)}</option></select></label></div>
      <label class="fld"><span>Lời nhắn (không bắt buộc)</span><input id="po-note" class="finput" maxlength="80" placeholder="Quà từ chủ ứng dụng"></label>
      <div class="row"><button class="primary" type="button" data-act="po-give" data-v="${v}">Tặng quà</button></div>
      <h4>Chỉnh chỉ số</h4>
      <p class="note">Hiện tại: tổng ${p.totalXp} XP, tuần ${p.weekXp} XP, hạng ${esc((K().LEAGUES[p.league] || K().LEAGUES[0])[0])}. Để trống ô nào thì giữ nguyên ô đó. Máy bạn ấy có thể ghi đè lại khi họ học tiếp.</p>
      <div class="fgrid"><label class="fld"><span>Tổng XP</span>${num("po-total", String(p.totalXp))}</label><label class="fld"><span>XP tuần</span>${num("po-week", String(p.weekXp))}</label><label class="fld"><span>Hạng (0–17)</span>${num("po-league", String(p.league))}</label></div>
      <div class="row"><button type="button" data-act="po-set" data-v="${v}">Lưu chỉ số</button></div>
      <h4>Cộng hoặc trừ vàng, XP</h4>
      <div class="fgrid"><label class="fld"><span>Vàng (âm để trừ)</span>${num("po-agold")}</label><label class="fld"><span>XP (âm để trừ)</span>${num("po-axp")}</label></div>
      <div class="row"><button type="button" data-act="po-adj" data-v="${v}">Áp dụng</button></div>
    </details>`;
  }
  const roomBtn = (p) => { const c = typeof Rooms !== "undefined" && Rooms.cur; return c && !c.rm.local ? `<button type="button" data-act="pf-invite" data-v="${p.id}">${ic("door-open")} Mời vào phòng</button>` : ""; };

  async function view(id, nick) {
    last = [id, nick];
    const crumbs = K().backCrumbs(nick || "Trang cá nhân");
    K().show(crumbs, `<div id="pf-body"><p class="note">Đang tải…</p></div>`);
    const box = () => K().root.querySelector("#pf-body");
    if (id === "me" || !(Cloud.configured && Cloud.user)) {
      if (id === "me") { const w = Core.weekInfo(); const b = box(); if (b) b.innerHTML = html({ id: "me", me: true, nick: Core.nick() || "Bạn", bio: "", coins: Core.coins(), totalXp: Core.S.xp || 0, weekXp: w.xp, streak: Core.streakInfo().streak, league: 0, lastDay: Core.S.last || "", rel: { st: "none" }, posts: [], friends: 0 }); return; }
      box().innerHTML = `<div class="panel"><b>Cần đăng nhập</b><p class="note">Đăng nhập để xem trang cá nhân và kết bạn.</p><button class="primary" data-act="account">${ic("log-in")} Đăng nhập</button></div>`; return; }
    try {
      const p = Bots.is(id) ? Bots.profile(id) : await Cloud.profile(id); if (!p.nick) p.nick = nick || "Người chơi";
      if (p.me) { p.coins = Core.coins(); p.nick = Core.nick() || p.nick; p.mascot = (Core.S.ui.shop || {}).mascot || p.mascot; }
      const b = box(); if (b) b.innerHTML = html(p);
    } catch (e) { const b = box(); if (b) b.innerHTML = `<p class="note">${esc(Cloud.errText(e))}</p>`; }
  }
  const reload = () => { if (last) { K().keep(); return view(last[0], last[1]); } };
  const split = (v) => { const i = v.indexOf(":"); return [v.slice(0, i), v.slice(i + 1)]; };
  const run = async (fn, ok) => { try { await fn(); msg = ok || ""; } catch (e) { msg = Cloud.errText(e); } await reload(); msg = ""; };

  // ---------- Bảng điều khiển chủ ứng dụng ----------
  const ownerReal = () => Cloud.realPerk === "owner";
  const S = () => Core.S;
  async function viewOwner(note, fromMe) {
    if (!ownerReal()) return;
    if (fromMe && K().root.querySelector("#me-reqs")) { meReqs(); if (note) K().toast(note, null, 6000); return; }
    const bt = Cloud.botsCfg() || {}, on = Cloud.ownerOn, tags = S().ui.ownerTags !== false, num = (id) => `<input id="${id}" class="finput" type="number" inputmode="numeric" min="0" placeholder="0">`;
    K().show([["Trang chủ", "home"], ["Bảng điều khiển"]], `<div class="ow2">
      <section class="ow-hero"><div class="ow-ht"><small>${ic("lock")} Chỉ bạn thấy trang này</small><h1>Bảng điều khiển</h1></div><div class="ow-stats" id="ow-stats"><div><b>…</b><small>Tài khoản</small></div><div><b>…</b><small>Học hôm nay</small></div><div><b>…</b><small>Mới 7 ngày</small></div><div><b>…</b><small>Cảnh báo</small></div></div></section>
      <nav class="ow-nav">${[["ow-s-hv", "users", "Học viên"], ["ow-s-new", "user-round-plus", "Học viên mới"], ["ow-s-al", "triangle-alert", "Cảnh báo"], ["ow-s-bug", "bug", "Báo lỗi"], ["ow-s-gift", "gift", "Quà & quyền lợi"]].map(([id, i, t]) => `<button type="button" data-ow-go="${id}">${ic(i)}<span>${t}</span></button>`).join("")}</nav>
      <div class="ow-modes"><div class="panel"><b>Chế độ toàn quyền: ${on ? "ĐANG BẬT" : "ĐANG TẮT"}</b><p class="note">${on ? "Bạn có đủ mọi quyền: mở khoá toàn bộ đồ trang trí và đồ độc quyền." : "Bạn đang dùng như một người chơi bình thường để thử trải nghiệm của họ."}</p><div class="row" style="justify-content:flex-start"><button class="primary" data-act="owner-toggle">${on ? "Tắt chế độ toàn quyền" : "Bật chế độ toàn quyền"}</button><button data-act="owner-tags">${tags ? "Ẩn" : "Hiện"} nhãn Máy / Thật ở bảng xếp hạng</button></div></div>
      <div class="panel"><b>Chế độ dạy học: ${Core.teach() ? "ĐANG BẬT" : "ĐANG TẮT"}</b><p class="note">${Core.teach() ? "Các trò chơi và đề thi không tính thời gian, học sinh cứ thong thả làm bài." : "Bật khi dạy học sinh: các trò chơi và đề thi sẽ không tính thời gian. Chỉ bạn thấy mục này."}</p><div class="row" style="justify-content:flex-start"><button class="primary" data-act="owner-teach">${Core.teach() ? "Tắt chế độ dạy học" : "Bật chế độ dạy học"}</button></div></div></div>
      <p class="note" id="ow-msg">${esc(note || "")}</p>
      <details class="owsec ow-alw" id="ow-s-al"><summary>${ic("triangle-alert")} Cảnh báo bất thường <em class="ow-aln" id="ow-aln"></em><small>Bấm để xem</small></summary><div id="ow-alerts"><p class="note">Đang kiểm tra…</p></div></details>
      <h3 class="shsec" id="ow-s-new"><i></i><span>Học viên mới: câu trả lời màn chào mừng</span><i></i></h3>
      <div id="ow-new" class="panel"><p class="note">Đang tải…</p></div>
      <h3 class="shsec" id="ow-s-bug"><i></i><span>Báo lỗi từ học viên</span><i></i></h3>
      <div id="ow-bugs" class="panel"><p class="note">Đang tải…</p></div>
      <h3 class="shsec"><i></i><span>Đăng thông báo ghim lên bảng tin</span><i></i></h3>
      <div class="panel"><textarea id="ow-notice" rows="3" maxlength="280" placeholder="Nội dung thông báo cho mọi người…"></textarea><div class="row" style="justify-content:flex-start"><button class="primary" data-act="ow-notice">Đăng thông báo</button></div></div>
      <h3 class="shsec" id="ow-s-gift"><i></i><span>Quà tặng và quyền lợi người khác</span><i></i></h3><div class="panel ow-all"><details class="owsec" open><summary>Tặng quà cho người dùng thử</summary><div class="owin"><p class="note">Tặng vàng và lượt luyện thêm cho các bạn thử web. Nhập <b>email</b> của bạn ấy để không bị nhầm khi trùng biệt danh (vẫn nhập được biệt danh). Nhập <b>biệt danh hoặc email của chính bạn</b> thì hiện thêm ô chỉnh trực tiếp vàng, XP, chuỗi, bùa, rương của bạn. Vàng được cộng khi họ mở app, lượt luyện thêm dùng khi hết lượt trong ngày. Cần chạy <b>supabase-chu.sql</b> và <b>supabase-gioihan.sql</b>.</p>
        <label class="fld"><span>Email người nhận</span><textarea id="gv-nicks" rows="3" placeholder="email@gmail.com, mỗi dòng một người"></textarea></label>
        <div class="fgrid"><label class="fld"><span>Vàng</span>${num("gv-gold")}</label><label class="fld"><span>Lượt luyện thêm</span>${num("gv-plays")}</label></div>
        <label class="fld"><span>Lời nhắn kèm quà (không bắt buộc)</span><input id="gv-note" class="finput" maxlength="80" placeholder="Ví dụ: Quà cảm ơn bạn dùng thử web!"></label>
        <div class="ow-self" id="gv-self" hidden><b>${ic("user-round")} Đây là tài khoản của bạn: chỉnh trực tiếp, có hiệu lực ngay</b>
        <div class="owrow"><label class="fld"><span>Vàng</span>${num("ow-gold")}</label><button data-act="ow-set" data-v="gold">Đặt</button><button data-act="ow-add" data-v="gold:1000">+1000</button></div>
        <div class="owrow"><label class="fld"><span>XP</span>${num("ow-xp")}</label><button data-act="ow-set" data-v="xp">Đặt</button><button data-act="ow-add" data-v="xp:5000">+5000</button></div>
        <div class="owrow"><label class="fld"><span>Chuỗi (ngày)</span>${num("ow-streak")}</label><button data-act="ow-set" data-v="streak">Đặt</button></div>
        <div class="row" style="justify-content:flex-start"><button data-act="ow-charm">Đủ 2 bùa giữ lửa</button><button data-act="ow-items">+3 rương, +1 mỗi loại thẻ</button></div></div>
        <div class="row"><button data-act="gv-preset">Điền quà thử nghiệm</button><button class="primary" data-act="gv-send">Tặng quà</button></div></div></details><details class="owsec"><summary>Thu hồi vàng, XP và hạ XP hàng loạt</summary><div class="owin"><p class="note">Cần chạy <b>supabase-thu-hoi.sql</b> một lần. Quà vàng chưa được nhận sẽ bị hủy luôn; phần đã nhận sẽ bị trừ khi bạn ấy mở web (trong khoảng 15 giây), kèm thông báo trong chuông. Vàng không bị trừ xuống dưới 0.</p>
        <label class="fld"><span>Email hoặc biệt danh người bị thu hồi</span><input id="rv-who" class="finput" placeholder="email@gmail.com"></label>
        <div class="fgrid"><label class="fld"><span>Vàng thu hồi</span>${num("rv-gold")}</label><label class="fld"><span>XP thu hồi</span>${num("rv-xp")}</label></div>
        <div class="row" style="justify-content:flex-start"><button class="primary" data-act="rv-send">Thu hồi</button></div>
        <hr><p class="note"><b>Hạ XP của tất cả người chơi</b> (trừ bạn) xuống tối đa một mức. Bảng xếp hạng đổi ngay; máy từng người tự hạ khi họ mở web.</p>
        <label class="fld"><span>XP tối đa</span>${num("rv-cap")}</label>
        <div class="row" style="justify-content:flex-start"><button data-act="rv-cap">Hạ XP tất cả</button></div></div></details><details class="owsec"><summary>Chỉnh hạng người chơi</summary><div class="owin"><p class="note">Cần chạy <b>supabase-chu.sql</b>. Hạng giữ lại được. Điểm tuần/tổng sẽ được app của người đó ghi lại khi họ mở app.</p>
        <label class="fld"><span>Biệt danh hoặc email người chơi</span><input id="ow-nick" class="finput" maxlength="80" placeholder="Biệt danh hoặc email@gmail.com"></label><div class="fgrid"><label class="fld"><span>Hạng (0-17)</span>${num("ow-league")}</label><label class="fld"><span>XP tuần</span>${num("ow-wk")}</label></div>
        <div class="row" style="justify-content:flex-start"><button data-act="ow-player">Áp dụng</button></div></div></details><details class="owsec"><summary>Bạn máy trên bảng xếp hạng</summary><div class="owin"><p class="note">Bạn máy là người chơi giả cho bảng bớt vắng. Cài đặt này áp dụng cho <b>mọi người dùng</b> (cần chạy <b>supabase-bots.sql</b> một lần). Điểm bạn máy tăng dần theo ngày giờ trong tuần; mặc định quy mô của họ còn bám theo điểm cao nhất của người thật, nên người thật học nhiều thì họ cũng lên theo. Bật "Cố định" để họ không bám theo người thật.</p>
        <label class="fld"><span><input type="checkbox" id="bt-on"${bt.on ? " checked" : ""}> Hiện bạn máy trên bảng xếp hạng</span></label>
        <label class="fld"><span>Hệ số EXP: <b id="bt-xv">${(+bt.xp).toFixed(2)}</b> (0 đến 1,5; 1 = mức gốc)</span><input type="range" id="bt-xp" min="0" max="1.5" step="0.05" value="${+bt.xp}"></label>
        <label class="fld"><span><input type="checkbox" id="bt-fx"${bt.fixed ? " checked" : ""}> Cố định, không bám theo người thật</span></label>
        <div class="row" style="justify-content:flex-start"><button class="primary" data-act="bots-save">Lưu cho mọi người</button></div></div></details></div>
      <h3 class="shsec" id="ow-s-hv"><i></i><span>Danh sách học viên</span><i></i></h3>
      <div id="ow-real"><p class="note">Đang tải…</p></div></div>`);
    // Nhập biệt danh hoặc email của chính mình ở ô Tặng quà: hiện phần chỉnh tài nguyên của bạn
    { const gi = K().root.querySelector("#gv-nicks"), gs = K().root.querySelector("#gv-self"); const me = [String(Core.nick() || ""), String((Cloud.user && Cloud.user.email) || "")].map((x) => x.trim().toLowerCase()).filter(Boolean);
      const chk = () => { window.__gvNicks = gi.value; const v = String(gi.value || "").split(/[\n,;]+/).map((x) => x.trim().replace(/^@/, "").toLowerCase()).filter(Boolean); gs.hidden = !v.some((x) => me.includes(x)); };
      if (gi && gs) { if (window.__gvNicks && !gi.value) gi.value = window.__gvNicks; gi.addEventListener("input", chk); chk(); } }
    { const d = K().root.querySelector("#ow-s-al"); if (d && alN) { const e = d.querySelector("#ow-aln"); if (e) e.textContent = alN; } }
    owBugs(); owNew(); K().root.querySelectorAll("[data-ow-go]").forEach((b) => b.addEventListener("click", () => { const t = document.getElementById(b.dataset.owGo); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 90, behavior: "smooth" }); }));
    loadReqs();
    { const r = K().root.querySelector("#bt-xp"); if (r) r.addEventListener("input", () => { K().root.querySelector("#bt-xv").textContent = (+r.value).toFixed(2); }); }
    try {
      let users, full = true;
      try { users = await Cloud.ownerUsers(); }
      catch (e) { full = false; const res = await Cloud.board("all", true); users = (res.rows || []).map((r) => ({ user_id: r.user_id, email: "", created_at: "", last_sign_in: "", nick: r.nick, total_xp: r.total_xp, week_xp: r.week_xp, streak: r.streak, league: r.league, last_day: r.last_day, role: "" })); users._err = e.message; }
      owUsers = users; if (full) { setAlN(alertsOf(users)); lastAl = Date.now(); } renderAlerts(); owStats(users); const box = K().root.querySelector("#ow-real"); if (!box) return;
      const today = Core.dayStr(), fmt = (t) => (t ? new Date(t).toLocaleString("vi-VN") : "");
      box.innerHTML = `${users._err ? `<div class="fbk mid">${esc(users._err)} Tạm thời chỉ hiện người đã đặt biệt danh, chưa có email.</div>` : ""}
        <p class="note">Có <b>${users.length}</b> ${full ? "tài khoản" : "người chơi"}${users.length ? `, <b>${users.filter((r) => r.last_day === today).length}</b> người học hôm nay` : ""}.</p>
        ${(() => { const cnt = {}; users.forEach((r) => { const k = genOf(r.birth) || "Chưa khai ngày sinh"; cnt[k] = (cnt[k] || 0) + 1; }); return `<div class="gen-chips">${Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span class="gen-chip"><b>${n}</b> ${esc(k)}</span>`).join("")}</div>`; })()}
        <div class="owtools"><label class="owq">${ic("search")}<input id="ow-q" type="search" placeholder="Tìm biệt danh, email…" autocomplete="off"></label>
          <label class="fld owf"><span>Hạng</span><select id="ow-lg"><option value="">Tất cả</option>${lgn().map((n, i) => `<option value="${i}">${i + 1}. ${esc(n)}</option>`).join("")}</select></label>
          <label class="fld owf"><span>Ngày tạo từ</span><input id="ow-d1" type="date"></label><label class="fld owf"><span>đến</span><input id="ow-d2" type="date"></label>
          <label class="fld owf"><span>Sắp xếp</span><select id="ow-so"><option value="new">Mới tạo nhất</option><option value="xp">Tổng XP cao nhất</option><option value="wk">XP tuần cao nhất</option><option value="lg">Hạng cao nhất</option><option value="act">Học gần nhất</option></select></label>
          <button type="button" class="rtool" id="ow-clr">Xóa lọc</button><button class="primary" data-act="ow-csv">${ic("download")} Tải file Excel (.csv)</button></div>
        <p class="note" id="ow-cnt"></p>
        <div class="owtable"><table class="owgrid"><thead><tr><th>#</th><th>Biệt danh</th><th>Email</th><th>Ngày tạo</th><th>Tuổi</th><th>Cấp bậc</th><th>Hạng giải đấu</th><th>Vị trí lộ trình</th><th>Tổng XP</th><th>XP tuần</th><th>Chuỗi</th><th>Học gần nhất</th></tr></thead><tbody id="ow-body"></tbody></table></div>`;
      const routes = await Cloud.ownerRoutes(); users.forEach((r) => { if (r.route == null) r.route = routes[r.user_id] || ""; });
      const rowsOf = () => {
        const q = (box.querySelector("#ow-q").value || "").trim().toLowerCase(), lg = box.querySelector("#ow-lg").value, d1 = box.querySelector("#ow-d1").value, d2 = box.querySelector("#ow-d2").value, so = box.querySelector("#ow-so").value;
        const t1 = d1 ? Date.parse(d1 + "T00:00:00") : 0, t2 = d2 ? Date.parse(d2 + "T23:59:59") : 0;
        let l = users.filter((r) => { const t = Date.parse(r.created_at) || 0; return (!q || String(r.nick || "").toLowerCase().includes(q) || String(r.email || "").toLowerCase().includes(q) || String(r.route || "").toLowerCase().includes(q)) && (lg === "" || (r.league || 0) === +lg) && (!t1 || t >= t1) && (!t2 || t <= t2); });
        const key = { new: (r) => Date.parse(r.created_at) || 0, xp: (r) => r.total_xp || 0, wk: (r) => r.week_xp || 0, lg: (r) => (r.league || 0) * 1e7 + (r.total_xp || 0), act: (r) => Date.parse(r.last_day) || 0 }[so];
        return l.sort((a, b) => key(b) - key(a));
      };
      const paintRows = () => {
        const l = rowsOf(), lv = (xp) => { try { return Avatar.levelOf(xp); } catch (e) { return null; } };
        box.querySelector("#ow-cnt").innerHTML = `Hiển thị <b>${l.length}</b>/${users.length} ${full ? "tài khoản" : "người chơi"}.`;
        box.querySelector("#ow-body").innerHTML = l.length ? l.map((r, i) => { const x = lv(r.total_xp || 0), lgi = Math.min(r.league || 0, lgn().length - 1); return `<tr data-act="pf-open" data-v="${r.user_id}:${esc(r.nick || "")}"><td class="c">${i + 1}</td><td><b>${esc(r.nick || "(chưa đặt)")}</b></td><td>${esc(r.email || "")}</td><td>${esc(fmt(r.created_at))}</td><td class="c">${r.birth ? ageOf(r.birth) : ""}</td><td class="c">${typeof x === "number" ? "Cấp " + x : x && (x.lv || x.level) ? "Cấp " + (x.lv || x.level) : levelFallback(r.total_xp || 0)}</td><td><span class="owlg">${esc(lgn()[lgi])}</span></td><td>${r.route ? esc(r.route) : `<span class="muted">chưa có</span>`}</td><td class="c">${r.total_xp || 0}</td><td class="c">${r.week_xp || 0}</td><td class="c">${r.streak || 0}</td><td>${esc(r.last_day || "")}</td></tr>`; }).join("") : `<tr><td colspan="12" class="c">Không có ai khớp bộ lọc.</td></tr>`;
      };
      ["#ow-q", "#ow-lg", "#ow-d1", "#ow-d2", "#ow-so"].forEach((s) => box.querySelector(s).addEventListener(s === "#ow-q" ? "input" : "change", paintRows));
      box.querySelector("#ow-clr").addEventListener("click", () => { box.querySelector("#ow-q").value = ""; box.querySelector("#ow-lg").value = ""; box.querySelector("#ow-d1").value = ""; box.querySelector("#ow-d2").value = ""; box.querySelector("#ow-so").value = "new"; paintRows(); });
      paintRows();
    } catch (e) { const box = K().root.querySelector("#ow-real"); if (box) box.innerHTML = `<p class="note">${esc(Cloud.errText(e))}</p>`; }
  }
  // Số liệu nhanh trên đầu trang và báo lỗi từ nút trợ lý (bug_list cần supabase-bang-tin.sql)
  function owStats(users) {
    const box = K().root.querySelector("#ow-stats"); if (!box) return;
    const today = Core.dayStr(), wk = Date.now() - 7 * 864e5;
    const v = [users.length, users.filter((r) => r.last_day === today).length, users.filter((r) => (Date.parse(r.created_at) || 0) >= wk).length, alN];
    box.querySelectorAll("b").forEach((b, i) => { b.textContent = v[i]; });
  }
  // Câu trả lời màn chào mừng của tài khoản mới (bảng onboarding, cần supabase-chao-mung.sql)
  async function owNew() {
    const box = K().root.querySelector("#ow-new"); if (!box) return;
    try {
      const { data, error } = await Cloud.db().rpc("onboarding_list", { p_limit: 300 });
      if (error) { box.innerHTML = `<p class="note">${/function|does not exist|schema/i.test(error.message || "") ? "Chưa bật. Chạy tệp <b>supabase-chao-mung.sql</b> một lần trong Supabase để lưu câu trả lời của học viên mới." : esc(error.message)}</p>`; return; }
      const W = window.Welcome, L = (k, v) => (W ? W.lab(W.Q[k], v) : v) || "", Ls = (k, a) => (a || []).map((v) => L(k, v)).filter(Boolean).join(", ");
      const rows = data || [];
      box.innerHTML = rows.length ? `<p class="note">${rows.length} học viên đã trả lời. Bấm vào một người để xem đủ.</p><div class="ow-newl">${rows.map((r) => { const d = r.data || {}; return `<details class="ow-nw"><summary><b>${esc(d.name || r.nick || "?")}</b><small>@${esc(r.nick || "?")} · ${esc(L("lvl", d.lvl) || "Chưa rõ trình độ")} → ${esc(L("goal", d.goal) || "?")} · ${new Date(r.updated_at).toLocaleDateString("vi-VN")}</small></summary>
        <dl>${[["Email", r.email], ["Họ tên", d.name], ["Năm sinh", d.born], ["Trường / công việc", d.job], ["SĐT / Zalo", d.phone], ["Biết web qua", L("from", d.from)], ["Chứng chỉ", Ls("cert", d.cert)], ["Trình độ", L("lvl", d.lvl)], ["Đã học", L("time", d.time)], ["Lý do", Ls("why", d.why)], ["Mục tiêu", [L("goal", d.goal), L("due", d.due)].filter(Boolean).join(" trong ")], ["Kiểu chữ", L("script", d.script)], ["Mỗi ngày", d.mins ? `${d.mins} phút · ${d.dpw || "?"} ngày/tuần` : ""], ["Bảng tin", d.show === false ? "Ẩn tên" : "Hiện tên"]].filter(([, v]) => v !== "" && v != null).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></details>`; }).join("")}</div>` : `<p class="note">Chưa có học viên mới nào trả lời.</p>`;
    } catch (e) { box.innerHTML = `<p class="note">Chưa tải được.</p>`; }
  }
  async function owBugs() {
    const box = K().root.querySelector("#ow-bugs"); if (!box) return;
    try {
      const { data, error } = await Cloud.db().rpc("bug_list", { p_limit: 50 }); if (error) throw error;
      const ago = (t) => new Date(t).toLocaleString("vi-VN");
      box.innerHTML = (data || []).length ? `<div class="ow-bugl">${data.map((r) => `<div class="ow-bug"><div class="ow-bugh"><b>${esc(r.place || "?")}</b><small>@${esc(r.nick || "?")} · ${ago(r.created_at)} · ${esc(r.screen || "")}</small></div><p>${esc(r.body)}</p></div>`).join("")}</div>` : `<p class="note">Chưa có báo lỗi nào.</p>`;
    } catch (e) { box.innerHTML = `<p class="note">${/bug_list|function|schema/i.test(String((e && e.message) || e)) ? "Chưa bật: cần chạy file supabase-bang-tin.sql trên Supabase." : esc((e && e.message) || e)}</p>`; }
  }
  const rl = (r) => (String((r && r.plan) || "").includes(Gate.nameOf(2)) ? "vip2" : "vip");   // gói của yêu cầu: tên gói nằm trong tên kế hoạch
  let reqN = 0;
  async function loadReqs() {
    const box = K().root.querySelector("#ow-reqs");
    try {
      const l = await Cloud.ownerRequests("new"); setReqN(l.length); if (!box) return;
      box.innerHTML = l.length ? l.map((r) => `<div class="frow"><span class="fav">${esc((r.nick || "?").slice(0, 1).toUpperCase())}</span><div class="fn"><b>${esc(r.nick)}</b><small>Gói ${esc(r.plan || "")} · ${(r.amount || 0).toLocaleString("vi-VN")} đ · ${esc(new Date(r.created_at).toLocaleString("vi-VN"))}</small></div><button class="primary" data-act="req-ok" data-v="${rl(r)}:${r.id}:${r.days || 30}:${r.user_id}:${esc(r.nick)}">Cấp ${esc(Gate.nameOf(rl(r) === "vip2" ? 2 : 1))} ${r.days || 30} ngày</button><button class="rtool" data-act="req-skip" data-v="${r.id}">Bỏ qua</button></div>`).join("") + `<p class="note">Kiểm tra tiền đã vào tài khoản ngân hàng rồi hãy bấm Cấp.</p>` : `<p class="note">Chưa có yêu cầu nào. Khi học sinh bấm "Tôi đã chuyển khoản" thì bạn nhận thông báo ở đây.</p>`;
    } catch (e) { if (box) box.innerHTML = `<p class="note">${esc(e.message || e)}</p>`; }
  }
  // Thông báo cho chủ: số yêu cầu VIP mới và cảnh báo bất thường hiện trên tab Cá nhân, nút bảng điều khiển; có cái mới thì hiện thanh nhắc
  let alN = 0, alerts = [];
  const SEEN = "tdgame.alertSeen";
  const seenSet = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN) || "[]")); } catch (e) { return new Set(); } };
  function markSeen(id) { const s = seenSet(); s.add(id); try { localStorage.setItem(SEEN, JSON.stringify([...s].slice(-300))); } catch (e) {} }
  // Quy tắc phát hiện động thái lạ dựa trên dữ liệu tài khoản (XP, chuỗi, thời điểm tạo)
  function alertsOf(users) {
    const now = Date.now(), out = [], created = [];
    users.forEach((r) => {
      const t = Date.parse(r.created_at) || now, days = Math.max(1, Math.ceil((now - t) / 864e5)), who = r.nick || r.email || "(không tên)";
      created.push(t);
      if ((r.total_xp || 0) >= 400 && r.total_xp / days > 250)   /* 2026-11-23: XP mỗi bài giảm ~15 lần nên ngưỡng cũng giảm */ out.push({ id: `xp:${r.user_id}:${Math.floor(r.total_xp / 5000)}`, uid: r.user_id, who, text: `XP tăng bất thường: ${r.total_xp} XP chỉ sau ${days} ngày (có thể sửa dữ liệu)` });
      if ((r.streak || 0) > days + 1) out.push({ id: `st:${r.user_id}`, uid: r.user_id, who, text: `Chuỗi ${r.streak} ngày nhưng tài khoản mới ${days} ngày tuổi` });
      if ((r.week_xp || 0) > 600) out.push({ id: `wk:${r.user_id}:${Math.floor(r.week_xp / 600)}`, uid: r.user_id, who, text: `XP tuần ${r.week_xp}, cao bất thường` });
    });
    created.sort((a, b) => a - b);
    for (let i = 0; i + 4 < created.length; i++) if (created[i + 4] - created[i] <= 3600e3 && now - created[i + 4] < 2 * 864e5) { out.push({ id: `burst:${new Date(created[i]).toISOString().slice(0, 13)}`, uid: "", who: "Nhiều tài khoản", text: `5 tài khoản tạo trong vòng 1 giờ (${new Date(created[i]).toLocaleString("vi-VN")}), có thể là đăng ký hàng loạt` }); break; }
    const seen = seenSet(); return out.filter((a) => !seen.has(a.id));
  }
  function paint(msg) {
    const n = reqN + alN; window.__reqN = n;
    const sp = document.querySelector(`.tabbar [data-v="me"] > span`); if (sp) { let b = sp.querySelector(".badge"); if (!n) { if (b) b.remove(); } else { if (!b) { b = document.createElement("i"); b.className = "badge"; sp.appendChild(b); } b.textContent = n > 9 ? "9+" : n; } }
    if (msg) { document.getElementById("req-toast")?.remove(); const t = document.createElement("div"); t.id = "req-toast"; t.className = "rm-toast"; t.innerHTML = `<span>${msg}</span><button type="button" class="primary" data-go="1">Xem</button><button type="button" class="rtool" data-x="1" aria-label="Đóng">×</button>`; t.addEventListener("click", (e) => { if (e.target.closest("[data-go]")) { try { K().actions["owner-open"](); } catch (er) {} t.remove(); } else if (e.target.closest("[data-x]")) t.remove(); }); document.body.appendChild(t); setTimeout(() => t.remove(), 20000); }
  }
  function setReqN(n) { const up = n > reqN; reqN = n; paint(up ? `Có ${n} yêu cầu VIP mới chờ bạn xác nhận.` : ""); }
  function setAlN(list) { const up = list.length > alN; alerts = list; alN = list.length; paint(up ? `Có ${list.length} cảnh báo bất thường cần bạn xem.` : ""); }
  // Hộp yêu cầu VIP ngay trên tab Cá nhân: ai vừa báo chuyển khoản thì bấm cấp tại đó
  async function meReqs() {
    const box = K().root.querySelector("#me-reqs"); if (!box) return;
    try {
      const l = await Cloud.ownerRequests("new"); setReqN(l.length);
      box.innerHTML = l.length ? `<div class="panel reqpanel"><b>${ic("coins")} ${l.length} bạn vừa báo đã chuyển khoản mua gói</b><p class="note">Kiểm tra tiền đã vào ngân hàng rồi bấm Cấp.</p>${l.map((r) => `<div class="frow"><span class="fav">${esc((r.nick || "?").slice(0, 1).toUpperCase())}</span><div class="fn"><b>${esc(r.nick)}</b><small>Gói ${esc(r.plan || "")} · ${(r.amount || 0).toLocaleString("vi-VN")} đ · ${esc(new Date(r.created_at).toLocaleString("vi-VN"))}</small></div><button class="primary" data-act="req-ok" data-v="${rl(r)}:${r.id}:${r.days || 30}:${r.user_id}:${esc(r.nick)}">Cấp ${esc(Gate.nameOf(rl(r) === "vip2" ? 2 : 1))} ${r.days || 30} ngày</button><button class="rtool" data-act="req-skip" data-v="${r.id}">Bỏ qua</button></div>`).join("")}</div>` : "";
    } catch (e) { box.innerHTML = ""; }
  }
  let lastAl = 0;
  async function pollReqs() {
    if (!(Cloud.configured && Cloud.user && Cloud.realPerk === "owner")) return;
    try { setReqN((await Cloud.ownerRequests("new")).length); if (K().root.querySelector("#me-reqs")) meReqs(); } catch (e) {}
    if (Date.now() - lastAl > 4 * 60e3) { lastAl = Date.now(); try { setAlN(alertsOf(await Cloud.ownerUsers())); } catch (e) {} }
  }
  function renderAlerts() {
    const box = K().root.querySelector("#ow-alerts"); if (!box) return;
    const en = K().root.querySelector("#ow-aln"); if (en) en.textContent = alerts.length ? String(alerts.length) : "0";
    box.innerHTML = alerts.length ? alerts.map((a, i) => `<div class="frow alertrow"><span class="fav">!</span><div class="fn"><b>${esc(a.who)}</b><small>${esc(a.text)}</small></div>${a.uid ? `<button class="rtool" data-act="pf-open" data-v="${a.uid}:${esc(a.who)}">Xem</button>` : ""}<button class="rtool" data-act="al-ok" data-v="${i}">Đã xem</button></div>`).join("") : `<p class="note">Chưa có cảnh báo nào. App tự kiểm tra: XP tăng quá nhanh, chuỗi vô lý, đăng ký hàng loạt.</p>`;
  }
  // Thế hệ theo năm sinh (cách chia phổ biến ở Việt Nam)
  const genOf = (b) => { const y = +String(b || "").slice(0, 4); if (!y) return ""; return y >= 2013 ? "Gen Alpha (2013 trở đi)" : y >= 1997 ? "Gen Z (1997-2012)" : y >= 1981 ? "Millennials (1981-1996)" : y >= 1965 ? "Gen X (1965-1980)" : "Trước 1965"; };
  const ageOf = (b) => { const d = new Date(b); if (isNaN(d)) return ""; const n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
  let owUsers = [];
  const lgn = () => (window.LEAGUE_NAMES || ["Đồng", "Bạc", "Vàng", "Bạch kim", "Kim cương", "Tinh anh", "Cao thủ", "Huyền thoại"]);
  const levelFallback = (xp) => "Cấp " + (1 + Math.floor(Math.sqrt((xp || 0) / 50)));
  function owCsv() {
    const head = ["Biệt danh", "Email", "Ngày tạo", "Đăng nhập gần nhất", "Ngày sinh", "Tuổi", "Thế hệ", "Tổng XP", "XP tuần", "Chuỗi ngày", "Hạng giải đấu", "Học gần nhất", "Quyền"];
    const q = (v) => { const s = String(v == null ? "" : v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const fmt = (t) => (t ? new Date(t).toLocaleString("vi-VN") : "");
    const rows = owUsers.map((r) => [r.nick || "", r.email || "", fmt(r.created_at), fmt(r.last_sign_in), r.birth || "", r.birth ? ageOf(r.birth) : "", genOf(r.birth), r.total_xp || 0, r.week_xp || 0, r.streak || 0, r.league || 0, r.last_day || "", r.role || ""]);
    const csv = "\uFEFF" + [head, ...rows].map((r) => r.map(q).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `tai-khoan-${Core.dayStr()}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }  // ---------- Quản lý quyền lợi (chủ ứng dụng và quản trị viên) ----------
  const ROLE_NAME = { owner: "Chủ ứng dụng", admin: "Quản trị viên", get vip() { return "Gói " + Gate.nameOf(1); }, get vip2() { return "Gói " + Gate.nameOf(2); } };
  let lastPerks = [];
  const PLAN_DAYS = [[30, "1 tháng (30 ngày)"], [90, "3 tháng (90 ngày)"], [365, "1 năm (365 ngày)"], [0, "Vĩnh viễn"]];
  const daysOpts = (sel) => PLAN_DAYS.map(([d, t]) => `<option value="${d}" ${d === sel ? "selected" : ""}>${t}</option>`).join("");
  const expTxt = (r) => (r.expires_at ? (Date.parse(r.expires_at) <= Date.now() ? "đã hết hạn " : "hết hạn ") + new Date(r.expires_at).toLocaleDateString("vi-VN") : "vĩnh viễn");
  async function viewPerks(note) {
    const isOwner = Cloud.realPerk === "owner", n1 = Gate.nameOf(1), n2 = Gate.nameOf(2);   // chủ thật (kể cả khi đang tắt chế độ chủ)
    K().show([["Trang chủ", "home"], ["Quản lý quyền lợi"]], `<h2 class="h2">Quản lý quyền lợi</h2>
      <details class="howto" open><summary>${ic("list-checks")} Cấp gói như thế nào?</summary>
        <ol class="steps">
          <li><b>Học sinh tự mua:</b> bạn ấy chọn gói ở trang Quyền lợi, chuyển khoản rồi bấm "Tôi đã chuyển khoản". Yêu cầu hiện ở tab Cá nhân (hộp có số vàng ở trên cùng). Bạn kiểm tra tiền đã vào ngân hàng rồi bấm <b>Cấp</b>, xong, không cần làm gì thêm.</li>
          <li><b>Cấp tay:</b> nhập <b>email</b> (hoặc biệt danh) vào ô bên dưới, mỗi dòng một người, chọn gói và thời hạn rồi bấm <b>Áp dụng</b>. Nên dùng email để khỏi nhầm khi trùng biệt danh. Bạn ấy cần đã đăng ký tài khoản.</li>
          <li><b>Gỡ gói:</b> bấm <b>Thu hồi</b> cạnh tên người trong danh sách bên dưới.</li>
          <li><b>Thời hạn:</b> cấp lại cùng gói thì cộng thêm vào ngày hết hạn còn lại; đổi sang gói khác thì tính từ hôm nay. Bạn ấy nhận gói trong vài phút hoặc khi mở lại web.</li>
        </ol>
        <p class="note">Hai gói: <b>${esc(n1)}</b> và <b>${esc(n2)}</b> (quyền lợi xem ở trang Quyền lợi các gói). ${isOwner ? "Quản trị viên thấy được trang này và cấp, thu hồi gói; chỉ chủ mới cấp được quản trị viên và cấp theo email." : "Bạn là quản trị viên: cấp và thu hồi gói được."}</p>
      </details>
      <div class="panel formpanel"><h3 class="fh">Cấp gói</h3>
        <label class="fld"><span>Người nhận</span><textarea id="pk-nicks" rows="3" placeholder="Email hoặc biệt danh, mỗi dòng một người"></textarea></label>
        <div class="fgrid"><label class="fld"><span>Gói</span><select id="pk-role"><option value="vip">Gói ${esc(n1)}</option><option value="vip2">Gói ${esc(n2)}</option>${isOwner ? `<option value="admin">Quản trị viên</option>` : ""}<option value="none">Thu hồi gói</option></select></label>
          <label class="fld"><span>Thời hạn</span><select id="pk-days" title="Thời hạn của gói"><option value="30">1 tháng (30 ngày)</option><option value="90">3 tháng (90 ngày)</option><option value="365">1 năm (365 ngày)</option><option value="0">Vĩnh viễn</option></select></label></div>
        <div class="row"><button class="primary" data-act="perk-grant">Áp dụng</button></div></div>
      <p class="note" id="pk-msg">${esc(note || "")}</p>
      <div id="pk-list"><p class="note">Đang tải…</p></div>`);
    try {
      const rows = await Cloud.listPerks(), box = K().root.querySelector("#pk-list"); if (!box) return; lastPerks = rows;
      const grp = (title, role, hint) => { const l = rows.filter((r) => r.role === role), plan = role === "vip" || role === "vip2"; return `<h3 class="shsec"><i></i><span>${title} (${l.length})</span><i></i></h3>${hint ? `<p class="note">${hint}</p>` : ""}${l.length ? l.map((r) => `<div class="frow"><span class="fav">${esc((r.nick || "?").slice(0, 1).toUpperCase())}</span><div class="fn"><b>${esc(r.nick)}</b><small>${esc(ROLE_NAME[r.role] || r.role)}${plan ? " · " + expTxt(r) : ""}</small></div>${role === "owner" || (role === "admin" && !isOwner) ? "" : `<div class="racts"><button class="rtool" data-act="perk-revoke" data-v="${esc(r.nick)}">Thu hồi</button></div>`}</div>`).join("") : `<p class="note">Chưa có ai.</p>`}`; };
      box.innerHTML = grp("Chủ ứng dụng", "owner") + grp("Quản trị viên (thấy nút Quản lý quyền lợi)", "admin", isOwner ? "Chỉ những người này và bạn mới thấy nút Quản lý quyền lợi." : "") + grp("Gói " + n2, "vip2") + grp("Gói " + n1, "vip");
    } catch (e) { const box = K().root.querySelector("#pk-list"); if (box) box.innerHTML = `<p class="note">${esc(e.message)}</p>`; }
  }
  // Cấp hoặc thu hồi cho nhiều người: mỗi dòng là email (tìm đúng tài khoản, chỉ chủ) hoặc biệt danh
  async function applyPerks(nicks, role, days) {
    const list = String(nicks || "").split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean); if (!list.length) return viewPerks("Hãy nhập ít nhất một email hoặc biệt danh.");
    const ok = [], bad = [];
    for (const n of list) {
      try {
        if (n.includes("@")) {
          if (role === "admin") throw new Error("cấp quản trị viên chỉ theo biệt danh");
          const f = await Cloud.ownerFindUser(n); if (!f) throw new Error("không tìm thấy email này (bạn ấy cần đã đăng ký)");
          await Cloud.grantPerkId(f.user_id, role === "none" ? 0 : days, role);
        } else await Cloud.grantPerk(n, role, days);
        ok.push(n);
      } catch (e) { bad.push(n + ": " + e.message); }
    }
    viewPerks(`${ok.length ? (role === "none" ? "Đã thu hồi gói: " : "Đã cấp cho: ") + ok.join(", ") + ". " : ""}${bad.length ? "Lỗi: " + bad.join(" | ") : ""}`);
  }
  // Hộp sửa gói của một người: đổi gói, gia hạn hoặc gỡ gói
  function planSheet(v) {
    const i = v.indexOf(":"), uid = v.slice(0, i), who = v.slice(i + 1) || "(chưa đặt biệt danh)";
    const cur = lastPerks.find((x) => x.user_id === uid) || owUsers.find((x) => x.user_id === uid) || {}, role = cur.role || "";
    if (role === "owner" || (role === "admin" && Cloud.realPerk !== "owner")) return K().toast("Không đổi được quyền của chủ hoặc quản trị viên.");
    let pick = role === "vip2" ? "vip2" : "vip";
    const el = document.createElement("div"); el.className = "sheet-bg";
    el.innerHTML = `<div class="sheet plansheet"><div class="sheet-h"><b>${ic("crown")} Sửa gói của ${esc(who)}</b><button class="x" data-a="close">${ic("x")}</button></div>
      <p class="note">${role === "vip" || role === "vip2" ? `Đang có gói <b>${esc(Gate.nameOf(role === "vip2" ? 2 : 1))}</b>${cur.expires_at ? ", " + esc(expTxt(cur)) : ""}.` : "Chưa có gói nào."}</p>
      <div class="tierchips" id="ps-tier"><button type="button" data-t="vip" class="${pick === "vip" ? "on" : ""}">${esc(Gate.nameOf(1))}</button><button type="button" data-t="vip2" class="${pick === "vip2" ? "on" : ""}">${esc(Gate.nameOf(2))}</button><button type="button" data-t="none" class="rm">Gỡ gói</button></div>
      <label class="fld" id="ps-days-wrap"><span>Thời hạn</span><select id="ps-days">${daysOpts(30)}</select></label>
      <p class="note">Cùng gói thì cộng thêm vào ngày hết hạn còn lại; đổi gói khác thì tính từ hôm nay.</p>
      <p class="note" id="ps-msg"></p>
      <div class="row"><button class="primary" data-a="save">Lưu</button><button data-a="close">Đóng</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", async (e) => {
      if (e.target === el) return el.remove();
      const t = e.target.closest("[data-t]");
      if (t) { pick = t.dataset.t; el.querySelectorAll("#ps-tier button").forEach((b) => b.classList.toggle("on", b === t)); el.querySelector("#ps-days-wrap").hidden = pick === "none"; return; }
      const b = e.target.closest("[data-a]"); if (!b) return; if (b.dataset.a === "close") return el.remove();
      const msg = el.querySelector("#ps-msg"); b.disabled = true;
      try {
        await Cloud.grantPerkId(uid, pick === "none" ? 0 : +el.querySelector("#ps-days").value, pick); el.remove();
        const text = `${pick === "none" ? "Đã gỡ gói của " : "Đã cập nhật gói của "}${who}.`;
        if (K().root.querySelector("#pk-list")) viewPerks(text); else viewOwner(text);
      } catch (er) { b.disabled = false; msg.textContent = er.message || String(er); }
    });
  }  // ---------- Trang Đặc quyền VIP ----------
  const VIP_KINDS = [["hat", "Mão Hành Giả", 1], ["frame", "Khung Hành Giả", 1], ["plate", "Bảng Hành Giả", 1], ["badge", "Huy hiệu Hành Giả", 1], ["robe", "Long bào Đại Thánh", 2], ["wing", "Cánh phượng Đại Thánh", 2], ["aura", "Hào quang Đại Thánh", 2], ["pbg", "Nền Thiên Cung", 2]];
  const tierN = (t) => Gate.nameOf(t);
  // Danh sách quyền lợi của một gói, lấy từ FREEMIUM trong config.js nên đổi cấu hình là trang tự đổi theo
  function benefits(t) {
    const c = Gate.cfg(), L = [], num = (a, b) => a - b, keys = (m) => Object.keys(m).map((k) => (/^\d+$/.test(k) ? +k : k));
    const lim = t === 0 ? c.dailyPlays : (c.tierPlays || {})[t]; L.push(["target", lim ? `${lim} lượt ôn tập mỗi ngày${t === 0 ? " (miễn phí)" : ""}` : "Luyện không giới hạn", t === 0 ? "Chỉ tính khi chơi xong và có kết quả; thoát giữa chừng không bị trừ." : lim ? `Người thường có ${c.dailyPlays} lượt ôn tập trong Unit mỗi ngày, gói này có ${lim} lượt.` : `Người thường có ${c.dailyPlays} lượt ôn tập trong Unit mỗi ngày. Gói này chơi bao nhiêu tùy ý.`]);
    const E = window.ExamData || { MOCKS: 30, HKMOCKS: 15, SETS: 12 };
    const units = keys(c.unitTier).filter((l) => c.freeUnits[l] != null && c.unitTier[l] <= t).sort(num);
    if (t === 0) L.push(["book-open", "Học lý thuyết thoải mái", "Học từ vựng, ngữ pháp, ôn từ đến hạn, thử thách ngày. Các Unit đầu mỗi cấp mở sẵn, Unit cấp cao dùng thử vài bài."]);
    else if (units.length) L.push(["book-open", "Học trọn các Unit cấp cao", `Mở hết Unit của HSK ${units.join(", ")} (người thường chỉ học vài Unit đầu mỗi cấp).`]);
    const q = (n) => Gate.quotaN(n, t), full = (n) => q(n) >= n;
    L.push(["list-checks", "Thi thử HSK 1–6", full(E.MOCKS) ? `Làm hết ${E.MOCKS} đề thi thử mỗi cấp và mọi bộ luyện kỹ năng.` : `${q(E.MOCKS)}/${E.MOCKS} đề thi thử và ${q(E.SETS)}/${E.SETS} bộ luyện mỗi dạng, mỗi cấp.`]);
    L.push(["mic", "Luyện thi HSKK", full(E.HKMOCKS) ? "Làm hết đề thi thử và bộ luyện HSKK sơ, trung, cao cấp." : `${q(E.HKMOCKS)}/${E.HKMOCKS} đề thi thử và ${q(E.SETS)}/${E.SETS} bộ luyện mỗi phần.`]);
    const sl = Gate.sayLimitOf(t); L.push(["messages-square", "Tự nói với nhân vật", typeof sl === "number" ? `${sl} lượt mỗi ngày, không có đáp án sẵn, có gợi ý và chấm.` : "Không giới hạn lượt, không có đáp án sẵn, có gợi ý và chấm."]);
    if (t >= 1) L.push(["crown", `Vương miện ${tierN(t)} cạnh tên`, `Hiện ở bảng xếp hạng, sảnh chờ, bảng điểm và trang cá nhân (${t >= 2 ? "màu vàng" : "màu bạc"}).`]);
    if (t >= 1) L.push(["star", "Đồ độc quyền", VIP_KINDS.filter((x) => x[2] <= t).map((x) => x[1]).join(", ") + "."]);    L.push(["gift", "Quà mỗi ngày", `Nhận ${(c.dailyGold || {})[t] || 0} vàng mỗi ngày chỉ bằng một lần bấm.`]);
    L.push(["coins", "Vàng vẫn dùng được", "Gói không tặng sẵn đồ trong cửa hàng: bạn vẫn dùng vàng để mua các món còn lại."]);
    return L;
  }
    // ---------- Gói VIP cá nhân: chọn gói, quét mã chuyển khoản, nhắn giáo viên kèm biệt danh để được cấp ----------
  const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " đ";
  const planList = () => ((window.VIP_PLANS && VIP_PLANS.plans) || []);
  function plansHtml() {
    const l = planList(); if (!l.length || Cloud.perk === "owner" || Cloud.perk === "admin") return "";
    return `<p class="note">Bấm vào một gói trong khung so sánh ở trên để lấy mã QR chuyển khoản. Sau khi chuyển, nhắn cho giáo viên kèm biệt danh của bạn để được cấp. Nâng từ ${esc(tierN(1))} lên ${esc(tierN(2))} thì chọn gói ${esc(tierN(2))}, thời hạn tính lại từ ngày cấp.</p>`;
  }
    // Ủng hộ tự nguyện: chọn số tiền rồi quét mã VietQR (số tiền và lời nhắn điền sẵn)
  const DON_AMOUNTS = [20000, 50000, 100000, 200000];
  function supportHtml() {
    const D = window.DONATE || {}; if (!(D.bank && D.account) && !D.qrImage) return "";
    return `<h3 class="shsec"><i></i><span>Ủng hộ tác giả (tự nguyện)</span><i></i></h3>
      ${D.message ? `<p class="note">${esc(D.message)}</p>` : ""}
      <div class="vipplans">${DON_AMOUNTS.map((n) => `<button type="button" class="vplan" data-act="don-amt" data-v="${n}"><b>${money(n)}</b></button>`).join("")}</div>
      <div class="fradd"><input id="don-custom" type="number" inputmode="numeric" min="1000" step="1000" placeholder="Số tiền khác (đ)"><button data-act="don-custom">${ic("heart")} Ủng hộ</button></div>`;
  }
  function donSheet(amount) {
    const D = window.DONATE || {}, enc = encodeURIComponent, hasBank = D.bank && D.account, nick = Core.nick() || "", info = D.note || "Ung ho web hoc tieng Trung";
    const amt = amount > 0 ? Math.round(amount) : 0;
    const img = D.qrImage || (hasBank ? `https://img.vietqr.io/image/${enc(D.bank)}-${enc(D.account)}-compact2.png?${amt ? "amount=" + amt + "&" : ""}addInfo=${enc(info)}&accountName=${enc(D.name || "")}` : "");
    const el = document.createElement("div"); el.className = "sheet-bg";
    el.innerHTML = `<div class="sheet donsheet"><div class="sheet-h"><b>${ic("heart")} Ủng hộ tác giả${amt ? " · " + money(amt) : ""}</b><button class="x" data-a="close">${ic("x")}</button></div>
      <p class="note">Cảm ơn bạn rất nhiều! Quét mã bằng app ngân hàng, số tiền và nội dung đã điền sẵn.</p>
      ${img ? `<div class="donqr"><img src="${esc(img)}" alt="Mã QR ủng hộ" loading="lazy"></div>` : `<div class="fbk low">Chủ ứng dụng chưa cài thông tin ủng hộ.</div>`}
      ${hasBank ? `<div class="donrows"><div><small>Ngân hàng</small><b>${esc(D.bank)}</b></div><div><small>Số tài khoản</small><b>${esc(D.account)}</b><button type="button" data-a="copy" data-t="${esc(D.account)}">Chép</button></div>${D.name ? `<div><small>Chủ tài khoản</small><b>${esc(D.name)}</b></div>` : ""}${amt ? `<div><small>Số tiền</small><b>${money(amt)}</b></div>` : ""}<div><small>Nội dung</small><b>${esc(info)}</b></div></div>` : ""}
      <div class="row"><button data-a="close">Đóng</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => { if (e.target === el) return el.remove(); const b = e.target.closest("[data-a]"); if (!b) return; if (b.dataset.a === "close") el.remove(); if (b.dataset.a === "copy") { try { navigator.clipboard.writeText(b.dataset.t); b.textContent = "Đã chép"; } catch (er) {} } });
  }
  function buySheet(id) {
    const pl = planList().find((x) => x.id === id), D = window.DONATE || {}, enc = encodeURIComponent; if (!pl) return;
    const nick = Core.nick() || "", info = (pl.tier === 2 ? "DaiThanh " : "HanhGia ") + (nick || "bietdanh"), V = window.VIP_PLANS || {};
    const hasBank = D.bank && D.account, img = hasBank ? `https://img.vietqr.io/image/${enc(D.bank)}-${enc(D.account)}-compact2.png?amount=${pl.price}&addInfo=${enc(info)}&accountName=${enc(D.name || "")}` : "";
    const el = document.createElement("div"); el.className = "sheet-bg";
    el.innerHTML = `<div class="sheet donsheet"><div class="sheet-h"><b>${K().ic("crown")} Gói ${esc(pl.name)}</b><button class="x" data-a="close">${K().ic("x")}</button></div>
      <p class="note">Số tiền <b>${money(pl.price)}</b>${pl.days ? ` cho ${pl.days} ngày` : ""}. Quét mã bằng app ngân hàng, số tiền và nội dung đã điền sẵn.</p>
      ${img ? `<div class="donqr"><img src="${esc(img)}" alt="Mã QR chuyển khoản VIP" loading="lazy"></div>` : `<div class="fbk low">Chủ ứng dụng chưa cài thông tin ngân hàng.</div>`}
      ${hasBank ? `<div class="donrows"><div><small>Ngân hàng</small><b>${esc(D.bank)}</b></div><div><small>Số tài khoản</small><b>${esc(D.account)}</b></div>${D.name ? `<div><small>Chủ tài khoản</small><b>${esc(D.name)}</b></div>` : ""}<div><small>Số tiền</small><b>${money(pl.price)}</b></div><div><small>Nội dung</small><b>${esc(info)}</b><button type="button" data-a="copy" data-t="${esc(info)}">Chép</button></div></div>` : ""}
      <div class="fbk mid">Sau khi chuyển khoản, nhắn cho giáo viên${V.contact ? ` qua <b>${esc(V.contact)}</b>` : ""} kèm biệt danh <b>${esc(nick || "(chưa đặt biệt danh, hãy đặt trước)")}</b> để được cấp gói. Thường được cấp trong thời gian ngắn.</div>
      <p class="note" id="vip-req-msg"></p><div class="row"><button class="primary" data-a="paid">Tôi đã chuyển khoản</button><button data-a="close">Đóng</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", async (e) => { if (e.target === el) return el.remove(); const b = e.target.closest("[data-a]"); if (!b) return; if (b.dataset.a === "close") el.remove(); if (b.dataset.a === "copy") { try { navigator.clipboard.writeText(b.dataset.t); b.textContent = "Đã chép"; } catch (er) {} }
      if (b.dataset.a === "paid") { const msg = el.querySelector("#vip-req-msg"); b.disabled = true; try { await Cloud.requestVip(pl.name, pl.price, pl.days); msg.textContent = "Đã báo cho chủ ứng dụng. Bạn sẽ được cấp gói ngay khi chủ xác nhận tiền đã vào."; b.textContent = "Đã gửi"; } catch (er) { b.disabled = false; msg.textContent = er.message || String(er); } } });
  }
  function viewVip(note) {
    const t = Cloud.tier || 0, real = Cloud.perk === "vip" || Cloud.perk === "vip2", staff = Cloud.perk === "owner" || Cloud.perk === "admin";
    const today = Core.dayStr(), claimed = (Core.S.ui.vipGift || "") === today, look = { ...Avatar.mine() }, gift = Gate.dailyGold();
    const showLook = { ...look }; VIP_KINDS.forEach(([k, , x]) => { if (!t || x <= t) showLook[k] = "vip"; }); showLook.vip = t || 2;
    const planBtns = (x) => planList().filter((p) => (p.tier || 1) === x).map((p) => `<button type="button" class="vplan" data-act="vip-buy" data-v="${esc(p.id)}"><b>${esc(p.name)}</b><span>${money(p.price)}</span>${p.note ? `<small>${esc(p.note)}</small>` : ""}</button>`).join("");
    const card = (x) => `<div class="tiercard t${x} ${(t === x && real) || (x === 0 && !t) ? "cur" : ""}"><div class="th">${x ? Avatar.vipMark(x) : ""}<b>${x ? "Gói " + esc(tierN(x)) : "Miễn phí"}</b>${x === 2 ? "<em>Đầy đủ nhất</em>" : ""}${(t === x && real) || (x === 0 && !t && !staff) ? "<em class=\"now\">Của bạn</em>" : ""}</div>
      <ul class="viplist">${benefits(x).map(([i, h, d]) => `<li>${K().ic(i)}<div><b>${esc(h)}</b><small>${esc(d)}</small></div></li>`).join("")}</ul>
      ${x && planBtns(x) && !staff ? `<div class="vipplans">${planBtns(x)}</div>` : ""}</div>`;
    const status = staff ? "Bạn là chủ/quản trị viên: có đủ mọi quyền lợi" : t ? `Bạn đang ở gói ${tierN(t)}` : "Bạn chưa có gói nào";
    K().show([["Trang chủ", "home"], ["Quyền lợi các gói"]], `<h2 class="h2">Các gói</h2>
      <div class="vipcard ${t ? "on" : ""}"><div class="vipfig">${Avatar.fullHtml(showLook, Core.nick() || "Bạn", "fit")}</div><div class="vipinfo"><b>${esc(status)}</b>${real ? `<small>${Cloud.perkExpires ? "Hết hạn ngày " + new Date(Cloud.perkExpires).toLocaleDateString("vi-VN") : "Không giới hạn thời gian"}</small>` : ""}<small>${t ? "Cảm ơn bạn đã đồng hành. Quyền lợi của gói bạn đã được mở." : "Liên hệ giáo viên hoặc chọn một gói bên dưới. Hình bên là nhân vật mặc đồ độc quyền."}</small>${t && gift ? `<button type="button" class="primary" data-act="vip-gift" ${claimed ? "disabled" : ""}>${K().ic("gift")} ${claimed ? "Hôm nay đã nhận quà" : "Nhận quà hôm nay (+" + gift + " vàng)"}</button>` : ""}${note ? `<small class="vipnote">${esc(note)}</small>` : ""}</div></div>
      <h3 class="shsec"><i></i><span>Quyền lợi từng gói</span><i></i></h3>
      <div class="tiers">${card(0)}${card(1)}${card(2)}</div>
      ${plansHtml()}
      <h3 class="shsec"><i></i><span>Đồ độc quyền</span><i></i></h3>
      <div class="vipitems">${VIP_KINDS.map(([k, n, x]) => `<div class="vipit"><div class="sart av">${["robe", "hat", "wing", "aura", "pbg"].includes(k) ? Avatar.fullHtml({ ...look, [k]: "vip", vip: x }, Core.nick() || "Bạn", "mini") : k === "plate" ? Avatar.plateHtml({ plate: "vip" }, Core.nick() || "Bạn") : k === "badge" ? Avatar.badgeSvg({ badge: "vip" }) : Avatar.html({ ...look, frame: "vip" }, Core.nick() || "Bạn", "sm")}</div><small>${esc(n)}<br><em>${esc(tierN(x))}</em></small></div>`).join("")}</div>
      <h3 class="shsec"><i></i><span>Toàn bộ đồ độc quyền</span><i></i></h3>
      ${[1, 2].map((x) => { const arr = (window.__SHOP || []).filter((v) => v.vip && (v.vt || 1) === x && v.skin !== "vip"); if (!arr.length || !window.__shopArt) { const old = (window.SHOPX_VIPS || []).filter((v) => v[2] === x); return old.length ? `<div class="panel vipall"><b>${esc(tierN(x))} · ${old.length} món</b><p class="note">${old.map((v) => `<span class="vchip">${esc(v[0])}: ${esc(v[1])}</span>`).join(" ")}</p></div>` : ""; } return `<div class="panel vipall"><b>${esc(tierN(x))} · ${arr.length} món</b><div class="vipitems">${arr.map((it) => { let a = ""; try { a = window.__shopArt(it); } catch (e) { a = ""; } return `<div class="vipit">${a}<small>${esc(it.name.replace(/^VIP · /, ""))}</small></div>`; }).join("")}</div></div>`; }).join("")}
      ${t ? `<div class="row"><button class="primary" data-act="inv-char">${K().ic("user-round")} Vào Kho đồ để mặc</button></div>` : ""}`);
  }
  function vipGift() {
    const g = Gate.dailyGold(); if (!g) return viewVip("Chỉ tài khoản có gói mới nhận được quà này.");
    const today = Core.dayStr(); if ((Core.S.ui.vipGift || "") === today) return viewVip();
    Core.S.ui.vipGift = today; Core.addCoins(g); Core.save(); viewVip(`Đã nhận ${g} vàng. Hẹn bạn ngày mai.`);
  }
    function register() {
    const A = K().actions;
    // Nhận quà từ chủ ứng dụng khi đăng nhập
    let claiming = false;
    async function claim() { if (claiming || !(Cloud.configured && Cloud.user)) return; claiming = true; try { try { await Cloud.inboxData(); } catch (e) {} if (Cloud.mailEnabled && Cloud.mailEnabled()) return; const l = await Cloud.claimGifts(); const gold = l.reduce((a, x) => a + (x.gold || 0), 0); if (gold > 0) { Core.addCoins(gold); Core.save(); const note = (l.find((x) => x.note) || {}).note; K().toast(`Bạn nhận được ${gold} vàng từ chủ ứng dụng${note ? ": " + note : ""}. Cảm ơn bạn đã dùng thử!`, null, 9000); } } finally { claiming = false; } }
    Cloud.onChange(() => setTimeout(claim, 800)); setTimeout(claim, 3000);
    // Học sinh được cấp VIP thì tự nhận trong vài phút, không cần tải lại trang
    async function perkWatch() { if (!(Cloud.configured && Cloud.user)) return; const had = !!Cloud.realPerk; try { await Cloud.checkPerk(); } catch (e) { return; } /* web miễn phí: không còn thông báo cấp gói */ }
    setInterval(perkWatch, 120000); document.addEventListener("visibilitychange", () => { if (!document.hidden) perkWatch(); }); setTimeout(perkWatch, 8000);
    setInterval(pollReqs, 60000); setTimeout(pollReqs, 5000); Cloud.onChange(() => setTimeout(pollReqs, 1500));
    Object.assign(A, {
      "so-fr": () => A["so-tab"]("fr"),
      "owner-open": () => viewOwner(),
      "ow-csv": () => owCsv(),
      "plan-edit": (v) => planSheet(v),
      "u-vip": async (v) => { const j = v.indexOf(":"), role = v.slice(0, j); v = v.slice(j + 1); const i = v.indexOf(":"), uid = v.slice(0, i), who = v.slice(i + 1); try { await Cloud.grantPerkId(uid, 30, role); viewOwner(`Đã cấp gói ${Gate.nameOf(role === "vip2" ? 2 : 1)} 30 ngày cho ${who}.`); } catch (e) { viewOwner(e.message || Cloud.errText(e)); } },
      "al-ok": (v) => { const a = alerts[+v]; if (!a) return; markSeen(a.id); setAlN(alerts.filter((x, i) => i !== +v)); renderAlerts(); },
      "po-give": (v) => { const [uid, who] = split(v), r = K().root, g = (id) => (r.querySelector(id) || {}).value || "", gold = Math.max(0, Math.round(+g("#po-gold") || 0)), plays = Math.max(0, Math.round(+g("#po-plays") || 0)), days = Math.max(0, Math.round(+g("#po-days") || 0));
        if (!gold && !plays && !days) { msg = "Hãy nhập vàng hoặc lượt luyện để tặng."; return reload().then(() => { msg = ""; }); }
        return run(() => Cloud.ownerGiveId(uid, gold, plays, days, g("#po-note").trim(), g("#po-tier")), `Đã tặng quà cho ${who}.`); },
      "po-set": (v) => { const [uid, who] = split(v), r = K().root, g = (id) => (r.querySelector(id) || {}).value, n = (id) => { const x = g(id); return x === "" || x == null ? null : Math.max(0, Math.round(+x)); };
        const t = n("#po-total"), w = n("#po-week"), l = n("#po-league");
        if (t == null && w == null && l == null) { msg = "Hãy nhập ít nhất một chỉ số cần đổi."; return reload().then(() => { msg = ""; }); }
        return run(() => Cloud.ownerSetPlayer(who, w, t, l), `Đã cập nhật chỉ số của ${who}.`); },
      "po-adj": (v) => { const [uid, who] = split(v), r = K().root, g = (id) => Math.round(+((r.querySelector(id) || {}).value) || 0), gold = g("#po-agold"), xp = g("#po-axp");
        if (!gold && !xp) { msg = "Hãy nhập số vàng hoặc XP."; return reload().then(() => { msg = ""; }); }
        if (!confirm(`Áp dụng ${gold} vàng và ${xp} XP cho ${who}?`)) return;
        return run(() => Cloud.ownerAdjust(uid, gold, xp, "Chủ ứng dụng điều chỉnh"), `Đã gửi điều chỉnh cho ${who}; máy bạn ấy áp dụng khi mở web.`); },
      "gv-preset": () => { const r = K().root, set = (id, v) => { const e = r.querySelector(id); if (e) e.value = v; }; set("#gv-gold", 500); set("#gv-plays", 30); set("#gv-vip", 7); set("#gv-note", "Quà cảm ơn bạn dùng thử web!"); },
      "gv-send": async () => {
        const r = K().root, g = (id) => (r.querySelector(id) || {}).value || "", list = g("#gv-nicks").split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean), gold = Math.max(0, +g("#gv-gold") || 0), plays = Math.max(0, +g("#gv-plays") || 0), vip = Math.max(0, +g("#gv-vip") || 0), note = g("#gv-note").trim(), role = g("#gv-tier");
        if (!list.length) return viewOwner("Hãy nhập ít nhất một email người nhận."); if (!gold && !plays && !vip) return viewOwner("Hãy nhập vàng, lượt luyện hoặc ngày gói để tặng.");
        const ok = [], bad = [];
        for (const n of list) {
          try {
            if (n.includes("@")) { const f = await Cloud.ownerFindUser(n); if (!f) throw new Error("không tìm thấy email này (bạn ấy cần đã đăng ký)"); await Cloud.ownerGiveId(f.user_id, gold, plays, vip, note, role); }
            else await Cloud.ownerGive(n, gold, plays, vip, note, role);
            ok.push(n);
          } catch (e) { bad.push(n + ": " + (e.message || e)); }
        }
        viewOwner(`${ok.length ? "Đã tặng quà cho: " + ok.join(", ") + ". " : ""}${bad.length ? "Lỗi: " + bad.join(" | ") : ""}`);
      },      "rv-send": async () => {
        const r = K().root, g = (id) => (r.querySelector(id) || {}).value || "", who = g("#rv-who").trim(), gold = Math.max(0, Math.round(+g("#rv-gold") || 0)), xp = Math.max(0, Math.round(+g("#rv-xp") || 0));
        if (!who) return viewOwner("Hãy nhập email hoặc biệt danh người bị thu hồi."); if (!gold && !xp) return viewOwner("Hãy nhập số vàng hoặc XP cần thu hồi.");
        if (!confirm(`Thu hồi ${gold ? gold + " vàng" : ""}${gold && xp ? " và " : ""}${xp ? xp + " XP" : ""} của ${who}?`)) return;
        try {
          let uid, nm = who;
          if (who.includes("@")) { const f = await Cloud.ownerFindUser(who); if (!f) throw new Error("không tìm thấy email này"); uid = f.user_id; }
          else { const res = await Cloud.board("all", true); const row = (res.rows || []).find((x) => String(x.nick || "").toLowerCase() === who.toLowerCase()); if (!row) throw new Error("không tìm thấy biệt danh này"); uid = row.user_id; }
          await Cloud.ownerAdjust(uid, -gold, -xp, "Chủ ứng dụng thu hồi");
          viewOwner(`Đã gửi lệnh thu hồi cho ${nm}. Máy bạn ấy sẽ trừ khi mở web.`);
        } catch (e) { viewOwner("Lỗi: " + (e.message || Cloud.errText(e))); }
      },
      "rv-cap": async () => {
        const n = Math.round(+((K().root.querySelector("#rv-cap") || {}).value)); if (!(n >= 0)) return viewOwner("Hãy nhập XP tối đa (số từ 0 trở lên).");
        if (!confirm(`Hạ XP của TẤT CẢ người chơi (trừ bạn) xuống tối đa ${n}? Không hoàn lại được.`)) return;
        try { const c = await Cloud.ownerCapXp(n, "Chủ ứng dụng cân bằng lại XP"); viewOwner(`Đã hạ XP của ${c} người xuống tối đa ${n}.`); } catch (e) { viewOwner("Lỗi: " + (e.message || Cloud.errText(e))); }
      },
      "req-ok": async (v) => { const [role, id, days, uid, ...n] = v.split(":"); try { await Cloud.grantPerkId(uid, +days || 30, role); await Cloud.resolveRequest(+id, "done"); viewOwner(`Đã cấp gói ${Gate.nameOf(role === "vip2" ? 2 : 1)} ${days} ngày cho ${n.join(":")}. Bạn ấy sẽ nhận được trong vài phút (hoặc khi mở lại web).`, true); } catch (e) { viewOwner(e.message || Cloud.errText(e)); } },
      "req-skip": async (v) => { try { await Cloud.resolveRequest(+v, "skipped"); viewOwner("Đã bỏ qua yêu cầu.", true); } catch (e) { viewOwner(e.message || Cloud.errText(e)); } },
      "owner-teach": () => { Core.setTeach(!Core.teach()); viewOwner(Core.teach() ? "Đã bật chế độ dạy học: không tính thời gian." : "Đã tắt chế độ dạy học."); },
      "owner-toggle": () => { Cloud.setOwnerOn(!Cloud.ownerOn); viewOwner(Cloud.ownerOn ? "Đã bật chế độ chủ." : "Đã tắt chế độ chủ."); },
      "owner-tags": () => { S().ui.ownerTags = S().ui.ownerTags === false; Core.save(); viewOwner(); },
      "ow-set": (v) => { const el = K().root.querySelector({ gold: "#ow-gold", xp: "#ow-xp", streak: "#ow-streak" }[v]), n = Math.max(0, Math.round(+(el && el.value))); if (!el || el.value === "") return viewOwner("Hãy nhập số."); if (v === "gold") { S().ui.coins = n; S().ui.coinsT = Date.now(); } else if (v === "xp") S().xp = n; else { S().streak = n; S().last = Core.dayStr(); } Core.save(); viewOwner(`Đã đặt ${v === "gold" ? "vàng" : v === "xp" ? "XP" : "chuỗi"} = ${n}.`); },
      "ow-add": (v) => { const [k, a] = v.split(":"); if (k === "gold") Core.addCoins(+a); else S().xp += +a; Core.save(); viewOwner(`Đã cộng ${a} ${k === "gold" ? "vàng" : "XP"}.`); },
      "bots-save": async () => { const q = (id) => K().root.querySelector(id); try { await Cloud.setBots({ on: q("#bt-on").checked, xp: +q("#bt-xp").value, fixed: q("#bt-fx").checked }); viewOwner("Đã lưu cài đặt bạn máy cho mọi người."); } catch (e) { viewOwner("Lỗi: " + (e.message || Cloud.errText(e))); } },
"ow-charm": () => { S().freezes = 2; Core.save(); viewOwner("Đã có đủ 2 bùa giữ lửa."); },
      "ow-items": () => { Core.addItem("chest", 3); Core.addItem("boost15", 1); Core.addItem("boost30", 1); Core.addItem("gold30", 1); Core.save(); viewOwner("Đã cất đồ vào Kho đồ."); },
      "ow-notice": async () => { const el = K().root.querySelector("#ow-notice"), t = el ? el.value.trim() : ""; if (!t) return viewOwner("Hãy nhập nội dung."); try { await Cloud.post("notice", t); viewOwner("Đã đăng thông báo lên bảng tin."); } catch (e) { viewOwner(Cloud.errText(e)); } },
      "ow-player": async () => { const g = (id) => (K().root.querySelector(id) || {}).value, nick = (g("#ow-nick") || "").trim(), lg = g("#ow-league"), wk = g("#ow-wk"); if (!nick) return viewOwner("Hãy nhập biệt danh hoặc email."); try { let who = nick; if (nick.includes("@")) { const us = await Cloud.ownerUsers(), u = us.find((x) => String(x.email || "").toLowerCase() === nick.toLowerCase()); if (!u || !u.nick) throw new Error(u ? "tài khoản này chưa đặt biệt danh" : "không tìm thấy email này"); who = u.nick; } const n = await Cloud.ownerSetPlayer(who, wk === "" || wk == null ? null : +wk, null, lg === "" || lg == null ? null : +lg); viewOwner(`Đã cập nhật ${n}.`); } catch (e) { viewOwner(e.message || Cloud.errText(e)); } },
      "perk-open": () => { Cloud.refreshPerk().then(() => viewPerks()); },
      "perk-grant": () => { const r = K().root; applyPerks((r.querySelector("#pk-nicks") || {}).value, (r.querySelector("#pk-role") || {}).value || "vip", +((r.querySelector("#pk-days") || {}).value || 0)); },
      "perk-revoke": (v) => applyPerks(v, "none"),
      "vip-open": () => { if (window.VIP_OFF) return; Cloud.refreshPerk().then(() => viewVip()).catch(() => viewVip()); },
      "vip-gift": () => vipGift(),
      "vip-buy": (v) => buySheet(v),
      "don-amt": (v) => donSheet(+v),
      "don-custom": () => { const el = K().root.querySelector("#don-custom"), n = +(el && el.value); if (!(n >= 1000)) return viewVip("Hãy nhập số tiền từ 1.000 đ."); donSheet(n); },
      "av-play": (v, el) => { el.querySelectorAll(".fbsvg *").forEach((n) => { n.style.animation = "none"; void n.getBoundingClientRect(); n.style.animation = ""; }); },
      "pf-open": (v) => { const [id, nick] = split(v); view(id, nick); },
      "pf-me": () => view(Cloud.configured && Cloud.user ? Cloud.uid : "me", Core.nick() || "Tôi"),
      "pf-add": (v) => { const [id, nick] = split(v); if (Bots.is(id)) { msg = "Đã gửi lời mời kết bạn."; reload(); msg = ""; return; } run(() => Cloud.addFriendId(id, nick), "Đã gửi lời mời kết bạn."); },
      "pf-ok": (v) => run(() => Cloud.acceptFriend(v), "Hai bạn đã là bạn bè."),
      "pf-rm": (v) => run(() => Cloud.removeFriend(v), ""),
      "pf-chat": (v) => { const [id, nick] = split(v); K().viewChat(id, nick); },
      "pf-invite": (v) => { const c = Rooms.cur; if (!c) return; run(() => Cloud.rm.invite(v, c.id, ""), "Đã gửi lời mời vào phòng."); },
      "pf-quan": (v) => { const c = qcache[v]; if (c && window.Quan && Quan.visit) Quan.visit(c.q, c.nick); },
      "pf-quanset": (v) => { const L = K().root.querySelector("#pq-lv"), G = K().root.querySelector("#pq-gold"), lvv = L && L.value !== "" ? +L.value : null, gv = G && G.value !== "" ? +G.value * 1000 : null; if (lvv == null && gv == null) { msg = "Hãy nhập cấp hoặc vàng mới."; return reload().then(() => { msg = ""; }); } if (!ownerReal()) return; run(async () => { if (v === "me") Quan.adminSet(lvv, gv); else await Cloud.ownerQuanSet(v, lvv, gv); }, v === "me" ? "Đã chỉnh quán của bạn." : "Đã chỉnh. Cấp và vàng hiện ngay ở đây, trong máy bạn ấy sẽ đổi khi bạn ấy mở app."); },
      "pf-bio": () => { const t = prompt("Lời giới thiệu (tối đa 80 ký tự):", ""); if (t == null) return; run(() => Cloud.setBio(t.trim()), "Đã lưu."); },
    });
  }
  return { register, view, avatar, meReqs };
})();
