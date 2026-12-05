// Các khối trang chủ kiểu AIO: chuỗi ngày + điểm danh, kế hoạch hôm nay, lộ trình, xếp hạng XP, bảng tin.
// Dash.top() chèn đầu trang; Dash.html() chèn giữa trang; Dash.hydrate() điền phần cần mạng (xếp hạng, bảng tin) sau khi vẽ.
const Dash = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const DOW = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"], WK = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const p2 = (n) => String(n).padStart(2, "0");
  const init = (n) => esc(String(n || "?").trim().charAt(0).toUpperCase());
  const num = (n) => Number(n || 0).toLocaleString("vi-VN");
  const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 60000)); return m < 1 ? "Vừa xong" : m < 60 ? m + " phút" : m < 1440 ? Math.floor(m / 60) + " giờ" : Math.floor(m / 1440) + " ngày"; };
  const signed = () => !!((typeof Cloud !== "undefined" ? Cloud : undefined) && Cloud.configured && Cloud.available && Cloud.user);

  function top() {
    const S = Core.S, d = new Date(), st = Core.streakInfo(), today = Core.dayStr(), nick = Core.nick() || "bạn", ci = (S.ui && S.ui.ci) || {}, cid = ci.days || {};
    const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    let wk = 0;
    const dots = WK.map((n, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); const k = Core.dayStr(x), on = !!(S.days[k] || cid[k] || ci.last === k); if (on) wk++; return `<span class="dd ${on ? "on" : ""} ${k === today ? "now" : ""}"><small>${n}</small><i>${on ? ic("check") : ""}</i></span>`; }).join("");
    const can = window.__ciCan && __ciCan();
    return `<section class="dtop dtop2 pcard tone-peach">
      <h2 class="dhi">Chào ${esc(nick)}, học tiếp nhé.</h2>
      <div class="dbar">
        <div class="dcal" aria-label="Hôm nay"><small>Tháng ${d.getMonth() + 1}</small><span><b>${d.getDate()}</b><em>${DOW[d.getDay()]}</em></span></div>
        <button type="button" class="dsk2" data-act="streak" title="Xem lịch chuỗi ngày học"><span class="dfl ${st.streak ? "on" : ""}">${ic("flame")}</span><span class="dskt"><b>${st.streak ? "Chuỗi " + st.streak + " ngày" : "Chuỗi mới"}</b><small>Chuỗi điểm danh</small></span></button>
        <div class="ddots">${dots}</div>
        <div class="dwn"><small>Tuần này</small><b>${wk}/7 ngày</b></div>
        <span class="dck-w">${typeof Fx !== "undefined" && Fx.peek ? Fx.peek() : ""}<button type="button" class="dcheck ${can ? "ci-new" : "done"}" data-act="checkin">${ic(can ? "calendar-check" : "check")} ${can ? "Điểm danh" : "Đã điểm danh"}</button></span>
      </div>
    </section>`;
  }

  function planItems() {
    const S = Core.S, L = S.ui && S.ui.last, lt = L && Core.TRACKS[L.track], items = [];
    const dueN = Core.dueCount(), dl = (S.ui.daily || {})[Core.dayStr()];
    if (L && lt) items.push({ ic: "book-open", sub: `${lt.name} · ${L.label || ""}`, t: L.title || "Bài đang học", act: "continue", next: true, min: 10 });
    items.push({ ic: "calendar-check", sub: "Thử thách hôm nay", t: dl ? "Đã làm: " + dl.m : "10 câu, cùng đề cho mọi người", act: "daily", done: !!dl, min: 5 });
    // Từ vựng đến hạn: mở Luyện từ vựng (js/flash.js, chọn Ôn nhanh hoặc Ôn tập sâu). Ôn hết trong ngày thì hiện dấu đã xong.
    const fcOn = typeof Flash !== "undefined" && Flash.due, revToday = ((S.ui.flash || {}).revDay === Core.dayStr());
    if (dueN) items.push({ ic: "layers", sub: "Từ vựng", t: `${dueN} từ đến hạn`, act: fcOn ? "fc-due" : "srs", min: Math.max(3, Math.ceil(dueN / 3)) });
    else if (revToday) items.push({ ic: "layers", sub: "Từ vựng", t: "Đã ôn hết từ đến hạn hôm nay", act: "tab", v: "flash", done: true });
    const mw = Core.mistakeWords(8);
    if (mw.length) items.unshift({ ic: "book-marked", sub: "Hay sai · nhắc ôn lại", t: `${mw.length} từ bạn hay nhầm`, act: "review", chips: mw.slice(0, 4).map((w) => w.z).join("  "), min: Math.max(3, mw.length), warn: true });
    const q = Core.quests();
    q.list.forEach((it, i) => items.push({ ic: "target", sub: "Nhiệm vụ", t: Core.qLabel(it), act: "quests", done: !!q.done[i], prog: `${Math.min(q.prog[it.m], it.goal)}/${it.goal}` }));
    return items;
  }
  function plan() {
    const its = planItems(), done = its.filter((x) => x.done).length, st = Core.S;
    const rows = its.map((x) => `<button type="button" class="dpr ${x.next ? "next" : ""} ${x.warn ? "warn" : ""} ${x.done ? "ok" : ""}" data-act="${x.act}" ${x.v ? `data-v="${x.v}"` : ""}>
      <span class="dpi">${ic(x.done ? "check" : x.ic)}</span><span class="dpt"><small>${esc(x.sub)}</small><b>${esc(x.t)}</b>${x.chips ? `<span class="dchips zh">${esc(x.chips)}</span>` : ""}</span>
      ${x.warn ? `<em class="dwarn">Ôn ngay</em>` : x.next ? `<em class="dnext">Tiếp theo</em>` : x.prog ? `<span class="dpm">${esc(x.prog)}</span>` : x.min ? `<span class="dpm">${ic("clock")} ~${x.min} phút</span>` : ""}</button>`).join("");
    return `<section class="dplan pcard tone-lemon"><div class="dph"><span class="dpic">${ic("list-checks")}</span><h3>Kế hoạch hôm nay.</h3><span class="dring"><b>${done}/${its.length}</b><small>bài</small></span></div>
      <div class="dpl">${rows}</div>
      <div class="dpf"><span>Tuần này học <b>${Object.keys(st.days || {}).filter((k) => k >= weekStart()).length}/7</b> ngày</span><span>XP tuần ${num(Core.weekInfo().xp)}</span></div></section>`;
  }
  const weekStart = () => { const m = new Date(); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return Core.dayStr(m); };

  function road() {
    const S = Core.S, days = Object.keys(S.days || {}).length, L = S.ui && S.ui.last;
    // Cấp theo XP của TUẦN này (tự về 0 vào thứ Hai); mốc cao để "Bậc thầy" thật sự khó
    const TIER = [[0, "Người mới"], [400, "Học viên"], [900, "Chăm chỉ"], [1600, "Vững vàng"], [2500, "Thành thạo"], [3600, "Bậc thầy"]], wx = Core.weekInfo().xp || 0;
    const RK = TIER.map((t) => t[1]); let ri = 0; TIER.forEach((t, j) => { if (wx >= t[0]) ri = j; });
    const nx = TIER[ri + 1], r = { title: TIER[ri][1], need: nx ? nx[0] - wx : 0, nextTitle: nx ? nx[1] : "", pct: nx ? Math.round(((wx - TIER[ri][0]) / (nx[0] - TIER[ri][0])) * 100) : 100 };
    const stages = RK.map((n, i) => `<li class="${i < ri ? "done" : i === ri ? "now" : ""}"><i>${i < ri ? ic("check") : i + 1}</i><span>${n}</span>${i === ri && r.need ? `<small>còn ${r.need} XP</small>` : ""}</li>`).join("");
    return `<section class="droad pcard tone-lav"><div class="dph"><span class="dpic">${ic("map")}</span><h3>Lộ trình tuần.</h3><button type="button" class="dopen" data-act="continue">Mở ${ic("arrow-right")}</button></div>
      <div class="dpct"><b>${r.pct}%</b><span>${r.need ? `chặng đường tới <b>${esc(r.nextTitle)}</b> · còn ${r.need} XP` : `đã đạt <b>${esc(r.title)}</b> tuần này`}</span></div>
      <div class="drbar"><i style="width:${Math.max(3, r.pct)}%"></i></div>
      <div class="dtiles"><div><small>Cấp tuần này</small><b>${esc(r.title)}</b></div><div><small>Từ nhớ vững</small><b>${Core.mastered()}</b></div><div><small>Ngày đã học</small><b>${days}</b></div></div>
      <ol class="dstages">${stages}</ol>
      <button type="button" class="dbtm" data-act="${L ? "continue" : "tab"}" ${L ? "" : `data-v="flash"`}>${ic("graduation-cap")}<b>${L ? "Tiếp tục bài đang học" : "Luyện từ vựng"}</b><small>${Core.dueCount()} từ cần ôn</small></button></section>`;
  }

  function rankBox() {
    return `<section class="drank pcard tone-pink"><div class="dph"><span class="dpic">${ic("trophy")}</span><h3>Xếp hạng XP tuần.</h3><span class="dleft" id="dash-left"></span></div><div id="dash-rank"><p class="note">Đang tải…</p></div></section>`;
  }
  // ---- Bảng tin hoạt động (kiểu AIO): ai vừa hoàn thành bài; ẩn danh = tên con vật ổn định theo người ----
  const ANIMALS = ["Tắc kè hoa", "Cú", "Sóc", "Rùa", "Cáo tuyết", "Chim gõ kiến", "Hải ly", "Cá heo", "Gấu mèo", "Nhím", "Hươu cao cổ", "Thỏ", "Vẹt", "Ốc sên"];
  const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h; };
  const ACT = { lesson: ["book-open", "đã hoàn thành một bài học"], practice: ["repeat", "đã luyện tập"], streak: ["flame", "đang giữ chuỗi lửa"], level: ["trophy", "vừa lên cấp"] };
  const FACE = (h) => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="hsl(${h % 360} 70% 80%)"/><circle cx="14" cy="18" r="3.2" fill="#fff" stroke="#3a3148" stroke-width="1.4"/><circle cx="26" cy="18" r="3.2" fill="#fff" stroke="#3a3148" stroke-width="1.4"/><circle cx="14.6" cy="18.4" r="1.2" fill="#3a3148"/><circle cx="25.4" cy="18.4" r="1.2" fill="#3a3148"/><path d="M14 26c3 3 9 3 12 0" fill="none" stroke="#3a3148" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  let scope = "all", lastKey = "", timer = 0, hooked = false, lastUid = "";
  scope = "all";   // 2026-11-23: Bảng tin luôn hiện hoạt động của mọi người, bỏ lọc bạn bè
  function feedBox() {
    return `<section class="dfeed pcard tone-pink"><div class="dph"><span class="dpic">${ic("messages-square")}</span><h3>Bảng tin.</h3><span class="dleft" id="dash-who"></span></div><div id="dash-feed"><p class="note">Đang tải…</p></div><button type="button" class="dmore" data-act="tab" data-v="social">Mở Tiến độ &amp; Bạn bè ${ic("arrow-right")}</button></section>`;
  }
  function html() {   // 2026-11-23 bố cục kiểu AIO: Kế hoạch + Lộ trình, rồi Xếp hạng + Bảng tin
    const road = window.Road && Road.card ? Road.card() : "";
    return `<div class="dgrid a">${plan()}${road}</div><div class="dgrid a"><section class="hrank pcard tone-coral" id="home-rank"><p class="note">Đang tải bảng xếp hạng…</p></section>${feedBox()}</div>`;
  }

  const loginNote = (what) => `<p class="note">Đăng nhập để xem ${what}.</p><div class="row"><button type="button" class="primary" data-act="account">${ic("log-in")} Đăng nhập</button></div>`;
  let tries = 0;
  const row = (r) => {
    const named = !!r.nick, nm = named ? r.nick : ANIMALS[hash(r.ukey) % ANIMALS.length] + " ẩn danh", h = hash(r.ukey || r.nick), a = ACT[r.kind] || ACT.lesson;
    let av = named ? `<span class="pav sm">${init(r.nick)}</span>` : `<span class="pav sm anon">${FACE(h)}</span>`;
    // Ảnh nhân vật cá nhân của từng người (kể cả người ẩn tên: chỉ ẩn tên, vẫn hiện nhân vật). Chính mình: lấy nhân vật đang mặc.
    if (window.Avatar) { try { const lk = r.is_me ? Avatar.mine() : (r.look && Avatar.unpack(r.look)) || (r.mascot ? { mascot: r.mascot } : null); if (lk) av = `<span class="pav sm avw">${Avatar.html(lk, nm, "lavi")}</span>`; } catch (e) {} }
    const btn = named && !r.is_me && r.rel === "none" ? `<button type="button" class="dadd" data-act="dash-add" data-v="${r.user_id}:${esc(r.nick)}">${ic("user-plus")} Kết bạn</button>` : named && r.rel === "pending" ? `<span class="dsent">Đã gửi</span>` : "";
    return `<div class="dact"><span class="dav">${av}<i class="dbadge">${ic(a[0])}</i></span><div class="dtx"><span>${named ? `<b>@${esc(nm)}</b>` : `<b>${esc(nm)}</b>`}${r.is_me ? " (bạn)" : ""} ${a[1]}</span><small>${ago(r.created_at)}</small></div>${btn}</div>`;
  };
  async function hydrate(force) {
    const fb = document.getElementById("dash-feed"); if (!fb) return;
    const who = document.getElementById("dash-who"); if (who) who.textContent = `Đang hiện @${Core.nick() || "bạn"} · Tất cả`;
    if (!signed()) {
      // Phiên đăng nhập có thể khôi phục sau lúc vẽ trang: lắng nghe Cloud.onChange để tự điền khi xong, không cần tải lại
      if (!hooked && (typeof Cloud !== "undefined" ? Cloud : undefined) && Cloud.onChange) { hooked = true; Cloud.onChange(() => { const uid = Cloud.user ? Cloud.user.id : ""; if (uid) { lastUid = uid; lastKey = ""; tries = 0; hydrate(true); } else lastUid = ""; }); }
      const cloudOn = (typeof Cloud !== "undefined" ? Cloud : undefined) && Cloud.configured && Cloud.available && !Cloud.user;
      if (cloudOn && tries < 10) { tries++; setTimeout(hydrate, 800); fb.innerHTML = `<p class="note">Đang tải…</p>`; return; }
      lastKey = "";
      if ((typeof Cloud !== "undefined" ? Cloud : undefined) && Cloud.configured && !Cloud.available) fb.innerHTML = `<p class="note">Chưa kết nối được máy chủ nên chưa tải được bảng tin (thư viện kết nối bị chặn hoặc đang mất mạng). Hãy tắt tiện ích chặn quảng cáo / VPN rồi tải lại trang.</p><div class="row"><button type="button" class="primary" onclick="location.reload()">${ic("refresh-cw")} Tải lại</button></div>`;
      else fb.innerHTML = loginNote("bảng tin");
      // Phiên đăng nhập khôi phục chậm hơn dự kiến: vẫn thử lại thưa, không bắt người dùng tải lại trang
      if (cloudOn) setTimeout(hydrate, 4000);
      return;
    }
    tries = 0; lastUid = Cloud.user.id;
    if (!hooked && Cloud.onChange) { hooked = true; Cloud.onChange(() => { const uid = Cloud.user ? Cloud.user.id : ""; if (uid) { lastUid = uid; lastKey = ""; tries = 0; hydrate(true); } else lastUid = ""; }); }
    if (!timer) timer = setInterval(() => { const e = document.getElementById("dash-feed"); if (!e) { clearInterval(timer); timer = 0; return; } if (!document.hidden) hydrate(); }, 30000);
    const res = await Cloud.activity(scope), el = document.getElementById("dash-feed"); if (!el) return;
    const key = scope + JSON.stringify(res.rows.map((r) => [r.ukey, r.kind, r.created_at, r.rel]));
    if (key === lastKey && !force) { el.querySelectorAll(".dtx small").forEach((s, i) => { if (res.rows[i]) s.textContent = ago(res.rows[i].created_at); }); return; }
    lastKey = key;
    const top = el.querySelector(".dscroll"), st = top ? top.scrollTop : 0;
    el.innerHTML = res.rows.length ? `<div class="dscroll">${res.rows.map(row).join("")}</div>` : `<p class="note">Chưa có hoạt động nào${scope === "friends" ? " từ bạn bè" : ""}.</p>`;
    const n = el.querySelector(".dscroll"); if (n) n.scrollTop = st;
  }
  Object.assign(window, {});
  const acts = () => (window.AppKit && AppKit.actions) || null;
  setTimeout(function reg() {
    const A = acts(); if (!A) return setTimeout(reg, 300);
    A["dash-scope"] = () => { scope = scope === "all" ? "friends" : "all"; try { localStorage.setItem("dash.feedScope", scope); } catch (e) {} lastKey = ""; hydrate(true); };
    A["dash-add"] = async (v, el) => {
      const i = String(v).indexOf(":"), id = v.slice(0, i), nick = v.slice(i + 1);
      try { el.disabled = true; await Cloud.addFriendId(id, nick); el.outerHTML = `<span class="dsent">Đã gửi</span>`; lastKey = ""; }
      catch (e) { el.disabled = false; el.title = (e && e.message) || ""; el.textContent = (e && e.message) ? "Thử lại" : "Kết bạn"; }
    };
    // ---- Cài đặt > Quyền riêng tư (2026-11-28): đổi biệt danh tại chỗ + 2 công tắc hiện tên (bảng xếp hạng, bảng tin) ----
    const pvTog = async (el, kind) => {
      if (!el || el.dataset.busy) return;
      const shown = el.getAttribute("aria-checked") === "true", want = !shown;
      el.dataset.busy = "1"; paintSw(el, want, "Đang lưu…");
      try {
        if (kind === "rank") await Cloud.setRankHide(!want); else await Cloud.setFeedName(want);
        paintSw(el, want); lastKey = "";
        if (window.AppKit && AppKit.toast) AppKit.toast(want ? (kind === "rank" ? "Đã hiện tên trên bảng xếp hạng." : "Đã hiện tên trên bảng tin.") : (kind === "rank" ? "Đã ẩn tên trên bảng xếp hạng." : "Đã ẩn tên trên bảng tin."));
      } catch (e) { paintSw(el, shown, (e && e.message) || "Chưa lưu được, thử lại nhé.", true); }
      delete el.dataset.busy;
    };
    A["feed-name"] = (v, el) => pvTog(el, "feed");
    A["rank-hide"] = (v, el) => pvTog(el, "rank");
    const nickBtn = () => `<button class="mebtn" data-act="pv-nick"><span>${ic("at-sign")}</span><b>Biệt danh: <em class="pvname">${Core.nick() ? esc(Core.nick()) : "chưa đặt"}</em><small class="pvsub">Bấm để đổi biệt danh · mỗi 30 ngày đổi được 1 lần</small></b><i>${ic("pencil-line")}</i></button>`;
    const nickHint = "2 đến 16 ký tự: chữ (có dấu hay chữ Hán đều được), số, dấu cách, _ . -. Không trùng với người khác. Mỗi 30 ngày chỉ đổi được 1 lần.";
    A["pv-nick"] = () => {
      const box = document.getElementById("pv-nick"); if (!box) return;
      if (box.dataset.next && +box.dataset.next > Date.now()) { const sm = box.querySelector(".pvsub"); if (sm) { sm.textContent = "Mỗi 30 ngày chỉ đổi được 1 lần. Bạn đổi lại được từ ngày " + new Date(+box.dataset.next).toLocaleDateString("vi-VN") + "."; sm.classList.add("bad"); } return; }
      box.innerHTML = `<div class="pvedit"><label for="pv-nick-in">Biệt danh mới</label><input id="pv-nick-in" class="typein" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(Core.nick())}"><small class="pvhint" id="pv-nick-msg">${nickHint}</small><div class="row"><button type="button" class="primary" data-act="pv-nick-save">Lưu biệt danh</button><button type="button" data-act="pv-nick-cancel">Hủy</button></div></div>`;
      const inp = box.querySelector("input"), msg = box.querySelector("#pv-nick-msg");
      inp.addEventListener("input", () => { const p = inp.value.trim() ? Cloud.nickProblem(inp.value) : ""; msg.textContent = p || nickHint; msg.classList.toggle("bad", !!p); });
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); A["pv-nick-save"](); } else if (e.key === "Escape") A["pv-nick-cancel"](); });
      inp.focus(); inp.select();
    };
    A["pv-nick-cancel"] = () => { const box = document.getElementById("pv-nick"); if (box) box.innerHTML = nickBtn(); };
    A["pv-nick-save"] = async () => {
      const box = document.getElementById("pv-nick"), inp = box && box.querySelector("input"), msg = box && box.querySelector("#pv-nick-msg"), btn = box && box.querySelector(".primary");
      if (!inp) return;
      const bad = Cloud.nickProblem(inp.value); if (bad) { msg.textContent = bad; msg.classList.add("bad"); inp.focus(); return; }
      btn.disabled = true; msg.classList.remove("bad"); msg.textContent = "Đang kiểm tra biệt danh…";
      try {
        const n = await Cloud.renameNick(inp.value); box.innerHTML = nickBtn(); lastKey = ""; if (Cloud.realPerk !== "owner") box.dataset.next = String(Date.now() + 30 * 864e5);
        if (window.AppKit) { if (AppKit.toast) AppKit.toast("Đã đổi biệt danh thành " + n + "."); if (AppKit.refresh) AppKit.refresh(); }
      } catch (e) { btn.disabled = false; msg.textContent = (e && e.message) || "Chưa đổi được, thử lại nhé."; msg.classList.add("bad"); inp.focus(); }
    };
    new MutationObserver(() => {
      const r = document.getElementById("rank-hide-btn"), f = document.getElementById("feed-name-btn");
      if ((r && !r.dataset.ready) || (f && !f.dataset.ready)) {
        if (r) r.dataset.ready = "1"; if (f) f.dataset.ready = "1";
        Cloud.privacy().then((p) => {
          const nb = document.getElementById("pv-nick"), ns = nb && nb.querySelector(".pvsub");
          if (nb && p.nickNext) { nb.dataset.next = String(p.nickNext); if (ns) ns.textContent = "Đổi lại được từ ngày " + new Date(p.nickNext).toLocaleDateString("vi-VN") + " (mỗi 30 ngày 1 lần)"; }
          if (f) paintSw(f, p.feed);
          if (r) { if (p.noRank) { paintSw(r, true, "Máy chủ chưa bật tính năng này (cần chạy tệp SQL)", true); r.disabled = true; } else paintSw(r, !p.rank); }
        }).catch(() => {});
      }
    }).observe(document.body, { childList: true, subtree: true });
  }, 0);
  // Công tắc bật = đang hiện tên. Dòng nhỏ bên dưới giải thích ai thấy gì.
  const paintSw = (el, shown, note, bad) => {
    if (!el) return;
    el.setAttribute("aria-checked", shown ? "true" : "false");
    const sw = el.querySelector(".sw"); if (sw) sw.classList.toggle("on", !!shown);
    const sm = el.querySelector(".pvsub"); if (sm) { sm.textContent = note || (shown ? "Đang bật: mọi người thấy biệt danh của bạn" : "Đang tắt: người lạ thấy tên con vật ẩn danh, bạn bè vẫn thấy tên"); sm.classList.toggle("bad", !!bad); }
  };  return { top, html, hydrate, planItems };
})();
window.Dash = Dash;

