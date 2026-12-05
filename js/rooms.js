// Phòng chơi cùng nhau: tạo phòng, mã phòng, mật khẩu, mời bạn bè, tối đa 20 người.
// Các trò: Bingo từ vựng, Đua tốc độ, Sinh tồn (nhiều người), Kéo co, Tiếp sức xếp câu, Đua thuyền rồng, Lật bài, Nối từ, Xếp khối đối kháng.
// Không có cược vàng: phần thưởng là cố định, do ứng dụng cấp và có giới hạn mỗi ngày.
// Trạng thái ván là một khối JSON dùng chung. Mọi người cập nhật qua rm.cas (so phiên bản), dữ liệu riêng qua rm.setData.
// Ngoài ra có chế độ "chơi thử với máy": máy chủ giả trong trình duyệt cùng các bot, không cần mạng, không tính thưởng.
const Rooms = (() => {
  const K = () => window.AppKit;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const icn = (n, c) => K().ic(n, c);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const HANZI = /^[一-鿿]{1,4}$/;

  // ---------- Dữ liệu từ vựng theo cấp ----------
  const gatherWords = (level) => ExamData.gather(level).cur.filter((w) => w.p && w.sv && HANZI.test(w.z));
  const shortVi = (s) => String(s).split(/[;,(（]/)[0].trim().slice(0, 34);
  const pickWords = (level, n) => Core.shuffle(gatherWords(level)).slice(0, n).map((w) => ({ z: w.z, p: w.p, v: shortVi(w.sv) }));
  function makeQs(level, count, mode) {
    const all = gatherWords(level), ws = Core.shuffle(all).slice(0, count);
    return ws.map((w, i) => {
      const m = mode === "mix" ? ["zh2vi", "vi2zh", "listen", "pinyin"][i % 4] : mode;
      const wrong = Core.shuffle(all.filter((x) => x.z !== w.z && shortVi(x.sv) !== shortVi(w.sv) && x.p !== w.p)).slice(0, 3), opts = Core.shuffle([w, ...wrong]);
      return { z: w.z, p: w.p, v: shortVi(w.sv), m, o: opts.map((o) => (m === "vi2zh" ? o.z : m === "pinyin" ? o.p : shortVi(o.sv))), a: opts.indexOf(w) };
    });
  }
  const pts = (ok, ms) => (ok ? 10 + Math.max(0, 5 - Math.floor(ms / 1000)) : 0);
  const FACES = ["meo", "gautruc", "tho", "rong", "cao", "ngua", "vosi", "hiepkhach", "bacdau", "hoangtu", "congchua", "nuhiep", "bobnau", "tocxanh", "thusinh", "tieuthu", "tienu", "wukong", "bajie"];
  const randLook = () => { const pick = (k) => { const l = Avatar.ITEMS[k]; return l[Math.floor(Math.random() * l.length)][0]; }; const o = { mascot: FACES[Math.floor(Math.random() * FACES.length)] }; Avatar.KEYS.forEach((k) => { o[k] = Avatar.ITEMS[k] ? pick(k) : Avatar.DEF[k]; }); o.emo = ["ok", "wink", "laugh", "cool", "blush"][Math.floor(Math.random() * 5)]; return Avatar.pack(o); };
  const BOT_NICKS = ["Tiểu Long", "Bé Heo", "Chú Tiểu", "Bạch Mã", "Cậu Lửa", "Mây Hồng", "Thổ Địa", "Nhị Lang", "Na Tra"];

  // ---------- Máy chủ giả trong trình duyệt (chơi thử với bot, không cần mạng) ----------
  const Local = (() => {
    const rooms = {}, subs = {}; let timer = null;
    const notify = (id) => (subs[id] || []).forEach((f) => setTimeout(() => f(snap(id)), 0));
    const snap = (id) => { const r = rooms[id]; return r ? clone({ room: { ...r.room }, players: r.players, me: "me" }) : null; };
    function ensureBots() {
      if (timer) return;
      timer = setInterval(() => {
        for (const id in rooms) {
          const r = rooms[id]; if (r.room.status === "cancelled") continue;
          for (const p of r.players.filter((x) => x.bot)) { try { Engines[r.room.game].bot(ctxFor(id, p.user_id)); } catch (e) {} }
        }
      }, 900);
    }
    function ctxFor(id, uid) {
      const s = snap(id), api = as(uid), ctl = new Ctl(id, api);
      ctl.snap = s; ctl.stopped = false;
      ctl.since = (k, v) => { const m = rooms[id].seen, e = m[k]; if (!e || e.v !== v) { m[k] = { v, at: Date.now() }; return 0; } return Date.now() - e.at; };
      return mkCtx(ctl, s, uid);
    }
    function as(uid) {
      return {
        local: true, uid: () => uid,
        async create(o) {
          const id = "L" + Math.random().toString(36).slice(2, 7).toUpperCase();
          rooms[id] = { room: { id, host_id: uid, host_nick: Core.nick() || "Bạn", game: o.game, config: o.config, max_players: o.max, has_pass: false, status: "lobby", state: {}, version: 0 }, players: [{ user_id: uid, nick: Core.nick() || "Bạn", data: {}, joined_at: new Date().toISOString() }], seen: {} };
          const nBots = Math.min(o.bots || 0, o.max - 1);
          for (let i = 0; i < nBots; i++) rooms[id].players.push({ user_id: "bot" + (i + 1), nick: BOT_NICKS[i % BOT_NICKS.length], bot: true, data: { lk: randLook() }, joined_at: new Date(Date.now() + i + 1).toISOString() });
          ensureBots(); return id;
        },
        async join() { throw new Error("khong_co_phong"); },
        async kick(id, u) { const r = rooms[id]; if (!r) return; r.players = r.players.filter((p) => p.user_id !== u); r.room.version++; notify(id); },
        async leave(id) { const r = rooms[id]; if (!r) return; r.players = r.players.filter((p) => p.user_id !== uid); r.room.status = "cancelled"; notify(id); },
        async setData(id, data) { const p = rooms[id].players.find((x) => x.user_id === uid); if (p) p.data = clone(data); notify(id); },
        async cas(id, version, state, status) { const r = rooms[id]; if (r.room.version !== version) return -1; r.room.state = clone(state); if (status) r.room.status = status; r.room.version++; notify(id); return r.room.version; },
        async get(id) { return snap(id); },
        watch(id, cb) { (subs[id] = subs[id] || []).push(cb); cb(snap(id)); return () => { subs[id] = (subs[id] || []).filter((f) => f !== cb); }; },
        async invite() {},
        async update(id, game, config, max) { const r = rooms[id]; if (!r) return; r.room.game = game; r.room.config = clone(config); r.room.max_players = max; r.room.state = {}; r.room.version++; notify(id); },
      };
    }
    return { as, rooms };
  })();

  // ---------- Điều khiển một phòng đang mở ----------
  const mkCtx = (ctl, s, uid) => {
    const room = s.room, players = s.players, me = players.find((p) => p.user_id === uid) || null;
    const driver = players.filter((p) => !p.bot).slice().sort((a, b) => String(a.joined_at).localeCompare(String(b.joined_at)))[0];
    const humanDriver = driver ? driver.user_id === uid : false;
    const c = {
      id: room.id, room, players, cfg: room.config || {}, state: room.state || {}, me: uid, mine: me, isHost: room.host_id === uid, ui: ctl.ui, ctl,
      since: (k, v) => ctl.since(k, v),
      isDriver: humanDriver || (!!uid && String(uid).startsWith("bot") && false),
      overdue: (k, v, ms) => (humanDriver ? ctl.since(k, v) >= ms : ctl.since(k, v) >= ms + 5000),
      data: (me && me.data) || {},
      act: (fn, status) => ctl.act(fn, status),
      setData: (d) => ctl.setData(d),
      byId: (u) => players.find((p) => p.user_id === u),
    };
    return c;
  };

  class Ctl {
    constructor(id, rmApi) { this.id = id; this.rm = rmApi; this.snap = null; this.ui = {}; this.seenMap = {}; this.timer = null; this.stopWatch = null; this.prevStatus = null; this.body = null; this.paidDone = false; this.stopped = false; }
    since(k, v) { const s = this.seenMap[k]; if (!s || s.v !== v) { this.seenMap[k] = { v, at: Date.now() }; return 0; } return Date.now() - s.at; }
    start() {
      this.stopWatch = this.rm.watch(this.id, (s, err) => this.onSnap(s, err));
      this.timer = setInterval(() => this.tick(), 500);
    }
    stop() { this.stopped = true; clearInterval(this.timer); if (this.stopWatch) this.stopWatch(); }
    async refresh() { try { this.onSnap(await this.rm.get(this.id)); } catch (e) {} }
    onSnap(s, err) {
      if (this.stopped) return;
      if (!s) { this.snap = null; this.err = err; this.render(); return; }
      const prev = this.snap, st = s.room.status;
      this.snap = s;
      const me = s.players.find((p) => p.user_id === this.rm.uid());
      if (me) this.hadMe = true;
      else if (this.hadMe && st !== "cancelled" && !this.stopped) { this.hadMe = false; setTimeout(() => { leaveRoomUi(); viewHome("Bạn đã bị chủ phòng mời ra khỏi phòng."); }, 0); return; }
      if (me && typeof Avatar !== "undefined" && !this.lkBusy) { const lk = Avatar.pack(Avatar.mine()); if ((me.data || {}).lk !== lk) { this.lkBusy = true; Promise.resolve(this.rm.setData(this.id, { ...(me.data || {}), lk })).catch(() => {}).then(() => { this.lkBusy = false; }); } }
      if (this.prevStatus === "finished" && st === "lobby") { this.rm.setData(this.id, {}); this.ui = {}; this.paidDone = false; }
      const statusChanged = this.prevStatus !== st; this.prevStatus = st;
      const verChanged = !prev || prev.room.version !== s.room.version || prev.players.length !== s.players.length || JSON.stringify(prev.players.map((p) => p.data)) !== JSON.stringify(s.players.map((p) => p.data));
      if (statusChanged || verChanged) this.render();
    }
    c() { return this.snap ? mkCtx(this, this.snap, this.rm.uid()) : null; }
    async setData(d) { await this.rm.setData(this.id, d); await this.refresh(); }
    async act(fn, status) {
      for (let i = 0; i < 6; i++) {
        const s = this.snap; if (!s) return false;
        const out = fn(clone(s.room.state || {}), clone(s.players), s.room); if (!out) return false;
        const ns = out.state || out, st = out.status || status || null;
        let v; try { v = await this.rm.cas(this.id, s.room.version, ns, st); } catch (e) { return false; }
        await this.refresh(); if (v >= 0) return true;
      }
      return false;
    }
    tick() {
      const c = this.c(); if (!c || c.room.status !== "playing") { if (c && c.room.status === "lobby") this.tickUI(); return; }
      const E = Engines[c.room.game];
      try { E.tick(c); } catch (e) {}
      this.tickUI();
    }
    tickUI() {
      const c = this.c(); if (!c || !this.body || !this.body.isConnected) return; const E = Engines[c.room.game];
      if (c.room.status !== "playing") return;
      const t = E.timeLeft ? E.timeLeft(c) : null, el = document.getElementById("rm-timer");
      if (el && t != null) { el.querySelector("b").textContent = Math.ceil(t) + "s"; el.classList.toggle("low", t <= 3); }
      if (E.tickUI) E.tickUI(c, this.body);
    }
    render() {
      const el = this.body; if (!el || !el.isConnected) return;
      const c = this.c(); const y = window.scrollY;
      if (!c) { el.innerHTML = `<div class="rmcard"><b>Phòng đã đóng hoặc không còn nữa.</b><p class="note">${esc((this.err && Cloud.errText(this.err)) || "Hãy quay lại và vào phòng khác.")}</p><div class="row"><button class="primary" data-act="rm-home">Về phòng chơi</button></div></div>`; return; }
      const E = Engines[c.room.game], st = c.room.status;
      let html;
      if (st === "lobby") html = lobbyHtml(c, E);
      else if (st === "playing") html = `<div class="rmplay"><div class="rmmain">${E.view(c)}</div>${sideHtml(c, E)}</div>`;
      else if (st === "finished") html = finishHtml(c, E, this);
      else html = `<div class="rmcard"><b>Phòng đã đóng.</b><div class="row"><button class="primary" data-act="rm-home">Về phòng chơi</button></div></div>`;
      el.innerHTML = html;
      if (st === "playing") E.bind && E.bind(c, el); else if (st === "lobby" && E.lobbyBind) E.lobbyBind(c, el);
      if (st === "playing" && E.onEnter) E.onEnter(c, el);
      if (st === "finished") applyRewards(c, E, this, el);
      window.scrollTo(0, y);
    }
  }
  let cur = null;   // phòng đang mở

  // ---------- Giao diện chung ----------
  const GAME_IC = { bingo: "grid-3x3", race: "zap", survive: "swords", tug: "link", relay: "puzzle" };
  const gameIcon = (id) => icn({ bingo: "puzzle", race: "zap", survive: "swords", tug: "link", relay: "languages", boat: "wind", blastvs: "blocks", memory: "layers", chain: "link", ga: "dv-chicken", hole: "dv-hole" }[id] || "gamepad-2");
  function playersHtml(c, E, extra) {
    const hostId = c.room.host_id;
    return `<div class="rmplayers">${c.players.map((p) => `<div class="rmp ${p.user_id === c.me ? "me" : ""}"><span class="fav">${esc((p.nick || "?").slice(0, 1).toUpperCase())}</span><div class="fn"><b ${p.bot || c.ctl.rm.local ? "" : `class="lnk" data-act="pf-open" data-v="${p.user_id}:${esc(p.nick)}"`}>${esc(p.nick)}${p.user_id === c.me ? " (bạn)" : ""}</b><small>${p.user_id === hostId ? "Chủ phòng" : p.bot ? "Máy" : "Người chơi"}${extra ? " · " + extra(p) : ""}</small></div>${p.user_id === hostId ? `<span class="crown">${icn("crown")}</span>` : ""}</div>`).join("")}</div>`;
  }
  // 8 màu đội: mỗi người chọn một màu, hiện trên ô nhân vật và bảng điểm
  const TEAM_COLORS = ["#e8452c", "#f2b81c", "#f08a1c", "#3fb85a", "#22b8c8", "#3b82d6", "#8b5cf6", "#ec4899", "#8a5a3c", "#6b7280", "#14532d", "#7dd3fc", "#a3e635", "#f9a8d4", "#1e3a8a", "#7f1d1d", "#0d9488", "#c026d3", "#f5d0a9", "#111827"], TEAM_NAMES = ["Đỏ", "Vàng", "Cam", "Lục", "Lam ngọc", "Xanh", "Tím", "Hồng", "Nâu", "Xám", "Rêu", "Trời", "Chanh", "Hồng nhạt", "Chàm", "Đỏ sẫm", "Ngọc", "Cánh sen", "Be", "Đen"], NTEAM = TEAM_COLORS.length;
  const tcOf = (c, p) => { const i = c.players.findIndex((x) => x.user_id === p.user_id), v = (p.data || {}).tc; return Number.isInteger(v) && v >= 0 && v < NTEAM ? v : (i < 0 ? 0 : i) % NTEAM; };
  function teamPickHtml(c) {
    const me = c.mine; if (!me) return "";
    const cur = tcOf(c, me), counts = {}; c.players.forEach((p) => { const t = tcOf(c, p); counts[t] = (counts[t] || 0) + 1; });
    return `<section class="rmq rmq-team"><h3 class="shsec"><i></i><span>Chọn đội (màu)</span><i></i></h3><div class="teamrow">${TEAM_COLORS.map((col, i) => `<button type="button" class="tsw ${cur === i ? "on" : ""}" style="--tc:${col}" data-act="rm-color" data-v="${i}" aria-label="Đội ${TEAM_NAMES[i]}" title="Đội ${TEAM_NAMES[i]}">${cur === i ? icn("check") : ""}${counts[i] ? `<em>${counts[i]}</em>` : ""}</button>`).join("")}</div><p class="note">Bạn đang ở <b style="color:${TEAM_COLORS[cur]}">Đội ${TEAM_NAMES[cur]}</b>. Chọn cùng màu với bạn bè là cùng đội.</p><div class="teamlegend">${TEAM_COLORS.map((col, i) => { const m = c.players.filter((p) => tcOf(c, p) === i); return m.length ? `<span class="tl" style="--tc:${col}"><i></i><b>Đội ${TEAM_NAMES[i]}</b> ${m.map((p) => esc(p.nick) + (p.user_id === c.me ? " (bạn)" : "")).join(", ")}</span>` : ""; }).join("")}</div></section>`;
  }  // Sảnh chờ dạng ô: mỗi người một ô có nhân vật toàn thân, bảng tên và trạng thái; ô trống chờ thêm người
  function slotsHtml(c, E) {
    const hostId = c.room.host_id, n = Math.min(20, c.room.max_players), list = c.players.slice().sort((a, b) => String(a.joined_at).localeCompare(String(b.joined_at)));
    const cells = [];
    for (let i = 0; i < n; i++) {
      const p = list[i];
      if (!p) { cells.push(`<div class="slot empty"><div class="stile"><span>${icn("door-open")}</span><small>Đang chờ</small></div><div class="sname">Ô trống</div><div class="sstate">&nbsp;</div></div>`); continue; }
      const mine = p.user_id === c.me, look = (mine ? Avatar.mine() : Avatar.unpack((p.data || {}).lk)) || { mascot: "wukong" }, host = p.user_id === hostId;
      const lnk = p.bot || c.ctl.rm.local ? "" : ` data-act="pf-open" data-v="${p.user_id}:${esc(p.nick)}"`;
      cells.push(`<div class="slot ${mine ? "me" : ""} ${host ? "host" : ""}" style="--tc:${TEAM_COLORS[tcOf(c, p)]};animation-delay:${(i * 0.06).toFixed(2)}s"><div class="stile"${lnk}>${Avatar.fullHtml(look, p.nick, "slotf")}${host ? `<i class="shost">${icn("crown")}</i>` : ""}</div>${c.isHost && !mine && c.room.status === "lobby" ? `<button type="button" class="skick" data-act="rm-kick" data-v="${p.user_id}:${esc(p.nick)}" title="Mời ra khỏi phòng" aria-label="Mời ${esc(p.nick)} ra khỏi phòng">${icn("x")}</button>` : ""}<div class="steam" style="--tc:${TEAM_COLORS[tcOf(c, p)]}"><i></i>Đội ${TEAM_NAMES[tcOf(c, p)]}</div><div class="sname">${look.vip ? Avatar.vipMark(look.vip) : ""}${Avatar.plateHtml(look, p.nick)}</div><div class="sstate ${host ? "h" : ""}">${host ? "CHỦ PHÒNG" : esc(E.readyText(c, p) || "SẴN SÀNG").toUpperCase()}</div></div>`);
    }
    return `<div class="slots">${cells.join("")}</div>`;
  }  // Bảng điểm bên phải: đồng hồ (nếu trò có thời gian), mỗi người một hàng gồm đầu nhân vật, bảng tên và điểm
  function sideHtml(c, E) {
    let st = []; try { st = E.standings(c) || []; } catch (e) {}
    const seen = new Set(), rows = [];
    st.forEach((r) => { const p = c.byId(r.uid); if (p) { seen.add(p.user_id); rows.push([p, r.score]); } });
    c.players.forEach((p) => { if (!seen.has(p.user_id)) rows.push([p, ""]); });
    const timer = E.timeLeft ? `<div class="stimer" id="rm-timer">${icn("timer")}<b>--</b></div>` : "";
    return `<aside class="rmside">${timer}<div class="srows">${rows.map(([p, sc], i) => {
      const mine = p.user_id === c.me, look = (mine ? Avatar.mine() : Avatar.unpack((p.data || {}).lk)) || { mascot: "wukong" };
      const ps = Avatar.plateStyle(look);
      return `<div class="srow plated ${ps.cls} ${look.plate && look.plate !== "khong" ? "" : "noplate"} ${mine ? "me" : ""}" style="--tc:${TEAM_COLORS[tcOf(c, p)]};${look.plate && look.plate !== "khong" ? ps.style : ""}"><b class="spos">${i + 1}</b>${Avatar.html(look, p.nick, "sav")}<div class="sinfo"><span class="sname2">${look.vip ? Avatar.vipMark(look.vip) : ""}${esc(p.nick)}</span><small class="steam sm"><i></i>Đội ${TEAM_NAMES[tcOf(c, p)]}</small></div><span class="sscore">${esc(sc)}</span></div>`;
    }).join("")}</div></aside>`;
  }  function lobbyHtml(c, E) {
    const local = c.ctl.rm.local, room = c.room, canStart = E.canStart(c);
    const cfgLine = E.summary(c);
    return `<div class="rmcard rmhead">
        <div class="rmcode"><small>Mã phòng</small><b>${esc(room.id)}</b>${room.has_pass ? `<em class="lockb">${icn("lock")} có mật khẩu</em>` : ""}</div>
        <div class="rmmeta">${c.isHost ? `<button type="button" class="rtool setbtn" data-act="rm-settings">${icn("settings")} Nâng cao</button>` : ""}<b>${esc(E.name)}</b><small>HSK ${c.cfg.level} · ${cfgLine}</small><small>${c.players.length}/${room.max_players} người</small></div>
        ${local ? `<p class="note">Chế độ chơi thử với máy: không tính thưởng.</p>` : `<div class="row" style="justify-content:flex-start"><button data-act="rm-copy">${icn("share-2")} Sao chép mã</button><button data-act="rm-invite">${icn("user-round-plus")} Mời bạn bè</button></div>`}
      </div>
      ${teamPickHtml(c)}${quickHtml(c, E)}
      <h3 class="shsec"><i></i><span>Người chơi ${c.players.length}/${room.max_players}</span><i></i></h3>${slotsHtml(c, E)}
      ${E.lobby ? E.lobby(c) : ""}
      <div class="row rmact">${c.isHost ? `<button class="primary" data-act="rm-start" ${canStart ? "disabled" : ""}>${icn("play")} Bắt đầu</button>` : `<span class="note">Đang chờ chủ phòng bắt đầu…</span>`}<button data-act="rm-leave">${c.isHost ? "Đóng phòng" : "Rời phòng"}</button></div>
      ${c.isHost && canStart ? `<p class="note">${esc(canStart)}</p>` : ""}`;
  }

  // Bảng chỉnh nhanh ngay trong phòng chờ: chủ phòng đổi trò, cấp độ, chế độ chơi bằng một chạm; người khác chỉ xem
  function quickHtml(c, E) {
    const cfg = c.cfg || {}, g = Engines[c.room.game];
    if (!c.isHost) return `<section class="rmq"><div class="rmq-view"><span class="gi">${gameIcon(g.id)}</span><div><b>${esc(g.name)}</b><small>HSK ${cfg.level || 1} · ${esc(E.summary(c))}</small></div></div></section>`;
    const chip = (on, k, v, lab) => `<button type="button" class="rtool ${on ? "on" : ""}" data-act="rm-q" data-k="${k}" data-v="${esc(String(v))}">${esc(lab)}</button>`;
    const bar = `<button type="button" class="rmq-bar" data-act="rm-qtoggle" aria-expanded="${qOpen}"><span class="gi">${gameIcon(g.id)}</span><span class="rmq-t"><b>${esc(g.name)}</b><small>HSK ${cfg.level || 1} · ${esc(E.summary(c))}</small></span><span class="rmq-cog">${icn("settings")}<em>${qOpen ? "Thu gọn" : "Chỉnh trò"}</em></span></button>`;
    if (!qOpen) return `<div class="rmq-mini"><button type="button" class="rmq-cog" data-act="rm-qtoggle" aria-expanded="false" title="${esc(g.name)} · HSK ${cfg.level || 1}">${icn("settings")}<em>Cài đặt trò</em></button></div>`;
    return `<section class="rmq">${bar}<div class="rmq-games">${gamesList().map((x) => `<button type="button" class="rmq-g ${x.id === c.room.game ? "on" : ""}" data-act="rm-q" data-k="game" data-v="${x.id}"><span class="gi">${gameIcon(x.id)}</span><b>${esc(x.name)}</b></button>`).join("")}</div>
      <p class="note">${esc(g.desc)}</p>
      <div class="rmq-row"><small>Cấp độ từ vựng</small><div class="qchips">${[1, 2, 3, 4, 5, 6].map((l) => chip((cfg.level || 1) === l, "level", l, "HSK " + l)).join("")}</div></div>
      ${g.fields.map((f) => `<div class="rmq-row"><small>${esc(f.label)}</small><div class="qchips">${f.opts.map(([v, lab]) => chip(cfg[f.k] === v, f.k, v, lab)).join("")}</div></div>`).join("")}
      <p class="note" id="rmq-msg"></p></section>`;
  }
  let qOpen = false;
  async function quickSet(k, v) {
    if (!cur) return; const c = cur.c(); if (!c || !c.isHost || c.room.status !== "lobby") return;
    let game = c.room.game, level = (c.cfg || {}).level || 1, cfg = { ...(c.cfg || {}) }, max = c.room.max_players;
    if (k === "game") { if (v === game) return; const g0 = Engines[v]; game = v; cfg = { ...g0.defaults, ...(frm.cfg[v] || {}), ...(c.cfg && c.cfg.hidden ? { hidden: true } : {}) }; max = Math.max(g0.min, Math.min(max, g0.max)); }
    else if (k === "level") level = +v;
    else { const f = Engines[game].fields.find((x) => x.k === k), o = f && f.opts.find((x) => String(x[0]) === v); if (!o) return; cfg[k] = o[0]; }
    const g = Engines[game], m = document.getElementById("rmq-msg");
    try {
      const config = { ...g.makeConfig({ ...g.defaults, ...cfg }, level), ...(cfg.hidden ? { hidden: true } : {}) };
      if (g.id === "bingo" && !config.pool.length) throw new Error("Cấp này chưa đủ từ để chơi Bingo.");
      if (c.players.length > Math.min(max, g.max)) throw new Error("Trò này chỉ chơi tối đa " + g.max + " người, phòng đang đông hơn.");
      await cur.rm.update(cur.id, game, config, Math.min(max, g.max)); frm.cfg[game] = { ...cfg }; cur.refresh();
    } catch (er) { if (m) { m.className = "fbk low"; m.textContent = (Cloud.errText ? Cloud.errText(er) : "") || er.message; } }
  }  function standingsHtml(list, c) {
    return `<div class="rmstand">${list.map((r, i) => `<div class="rms ${r.uid === c.me ? "me" : ""} p${Math.min(i + 1, 4)}"><span class="pl">${i + 1}</span><span class="fav">${esc((r.nick || "?").slice(0, 1).toUpperCase())}</span><div class="fn"><b>${esc(r.nick)}${r.uid === c.me ? " (bạn)" : ""}</b><small>${esc(r.note || "")}</small></div><span class="rsc">${esc(r.score)}</span></div>`).join("")}</div>`;
  }
  // Nhân vật của bạn ở màn kết thúc: làm động tác thắng nếu đứng đầu, ngược lại làm động tác thua
  function finishMe(c, res) {
    const i = res.findIndex((r) => r.uid === c.me); if (i < 0 || typeof Avatar === "undefined") return "";
    const sh = (Core.S.ui && Core.S.ui.shop) || {}, look = { ...Avatar.mine(), act: i === 0 ? sh.actWin || "chao" : sh.actLose || "cui", emo: i === 0 ? sh.emoWin || "cheer" : sh.emoLose || "bad" };
    return `<div class="finme">${Avatar.fullHtml(look, Core.nick() || "Bạn", "finf")}</div>`;
  }  function finishHtml(c, E, ctl) {
    const res = E.standings(c), head = E.headline ? E.headline(c, res) : (res[0] ? `${esc(res[0].nick)} chiến thắng!` : "Kết thúc");
    return `<div class="rmcard rmwin">${finishMe(c, res)}<div class="cel-seal" style="margin:0 auto 6px">${E.win || "胜"}</div><h2 class="cel-t">${head}</h2>${standingsHtml(res, c)}<div id="rm-reward" class="rmreward"></div></div>
      <div class="row rmact">${c.isHost ? `<button class="primary" data-act="rm-again">Chơi lại</button>` : `<span class="note">Chờ chủ phòng chơi lại…</span>`}<button data-act="rm-leave">Rời phòng</button></div>`;
  }
  // Phần thưởng cố định (không cược): chỉ khi chơi với người thật; vàng có giới hạn mỗi ngày
  function applyRewards(c, E, ctl, el) {
    if (ctl.paidDone) { const r = ctl.rewardHtml; if (r && el.querySelector("#rm-reward")) el.querySelector("#rm-reward").innerHTML = r; return; }
    ctl.paidDone = true;
    const box = el.querySelector("#rm-reward"); if (!box) return;
    if (c.ctl.rm.local) { ctl.rewardHtml = `<p class="note">Chơi thử với máy nên không tính thưởng.</p>`; box.innerHTML = ctl.rewardHtml; return; }
    const log = (Core.S.ui.rmDone = Core.S.ui.rmDone || {});
    if (log[c.id + ":" + c.room.version]) return;
    const res = E.standings(c), idx = res.findIndex((r) => r.uid === c.me), humans = c.players.length;
    if (idx < 0 || humans < 2) { ctl.rewardHtml = `<p class="note">Cần ít nhất 2 người trong phòng mới có thưởng.</p>`; box.innerHTML = ctl.rewardHtml; return; }
    log[c.id + ":" + c.room.version] = 1;
    const day = Core.dayStr(), cap = (Core.S.ui.rmGold = Core.S.ui.rmGold && Core.S.ui.rmGold.d === day ? Core.S.ui.rmGold : { d: day, n: 0 });
    const want = [20, 12, 8][idx] || 5, give = Math.max(0, Math.min(want, 80 - cap.n));
    cap.n += give; if (give) Core.addCoins(give);
    const st = idx === 0 ? 3 : idx < 3 ? 2 : 1;
    const out = Core.finish("room#" + c.room.game, "r", { correct: Math.max(1, Math.round((res[idx].raw || 10) / 10)), total: Math.max(1, Math.round((res[idx].raw || 10) / 10)), stars: st });
    ctl.rewardHtml = `<p class="rmgold">${icn("coins")} +${give} vàng ${give < want ? "(đã chạm giới hạn 80 vàng mỗi ngày từ phòng chơi)" : ""}</p><p class="note">Hạng ${idx + 1}/${res.length} · +${out.xp} XP</p>`;
    box.innerHTML = ctl.rewardHtml; Core.save();
  }

  // ---------- Các trò ----------
  const Engines = {};

  // ===== Bingo từ vựng =====
  const lineIdx = (n) => { const L = []; for (let i = 0; i < n; i++) { L.push([...Array(n)].map((_, j) => i * n + j)); L.push([...Array(n)].map((_, j) => j * n + i)); } L.push([...Array(n)].map((_, i) => i * n + i)); L.push([...Array(n)].map((_, i) => i * n + n - 1 - i)); return L; };
  const midOf = (n) => (n % 2 === 1 ? (n * n - 1) / 2 : -1);
  function bingoMarked(c, p) {   // tập từ đã đánh dấu của một người
    const called = new Set(c.state.called || []);
    if (c.cfg.auto) return called;
    return new Set(((p.data || {}).m || []).filter((z) => called.has(z)));
  }
  function bingoBest(c, p) {   // số ô tốt nhất trên một đường (để hiện tiến độ)
    const n = c.cfg.n, b = (p.data || {}).b || [], mk = bingoMarked(c, p), mid = midOf(n); let best = 0;
    for (const L of lineIdx(n)) { const k = L.filter((i) => i === mid || (b[i] && mk.has(b[i]))).length; if (k > best) best = k; }
    return best;
  }
  const hasLine = (c, p) => bingoBest(c, p) >= c.cfg.n;
  const bingoPool = (c) => c.cfg.pool || [];
  const wordOf = (c, z) => bingoPool(c).find((w) => w.z === z) || { z, p: "", v: "" };
  function boardHtml(c, p, mk, opts) {
    const n = c.cfg.n, b = (p.data || {}).b || Array(n * n).fill(null), mid = midOf(n);
    return `<div class="bgboard" style="grid-template-columns:repeat(${n},1fr)">${[...Array(n * n)].map((_, i) => {
      if (i === mid) return `<div class="bgc free"><span>${icn("star", "on")}</span><small>Tự do</small></div>`;
      const z = b[i], w = z ? wordOf(c, z) : null, on = z && mk && mk.has(z);
      if (!z) return `<button class="bgc empty" data-act="bg-cell" data-v="${i}">+</button>`;
      return `<button class="bgc ${on ? "on" : ""}" data-act="bg-cell" data-v="${i}"><b>${esc(w.z)}</b>${opts && opts.py ? `<small>${esc(w.p)}</small>` : ""}${on ? `<i class="stamp">${icn("check")}</i>` : ""}</button>`;
    }).join("")}</div>`;
  }
  Engines.bingo = {
    id: "bingo", name: "Bingo từ vựng", win: "宾", min: 1, max: 20, solo: true,
    desc: "Xếp từ vào bàn Bingo của bạn, máy đọc từng từ, ai có từ đó thì đánh dấu. Ai đủ một hàng trước thì thắng.",
    fields: [
      { k: "n", label: "Cỡ bàn", opts: [[5, "5 x 5 (24 từ)"], [4, "4 x 4 (16 từ)"]] },
      { k: "mode", label: "Cách gọi từ", opts: [["show", "Hiện chữ và đọc"], ["listen", "Chỉ đọc (khó hơn)"]] },
      { k: "interval", label: "Mỗi từ cách nhau", opts: [[6, "6 giây"], [8, "8 giây"], [10, "10 giây"], [4, "4 giây"]] },
      { k: "auto", label: "Đánh dấu", opts: [[false, "Tự tay (nên chọn)"], [true, "Tự động"]] },
    ],
    defaults: { n: 5, mode: "show", interval: 8, auto: false },
    makeConfig(cfg, level) { return { ...cfg, level, pool: pickWords(level, cfg.n === 5 ? 36 : 24) }; },
    summary: (c) => `${c.cfg.n}x${c.cfg.n} · ${c.cfg.mode === "listen" ? "chỉ đọc" : "hiện chữ"} · ${c.cfg.interval}s · ${c.cfg.auto ? "tự động đánh dấu" : "đánh dấu tay"}`,
    canStart: () => null,
    readyText: (c, p) => (((p.data || {}).b || []).filter(Boolean).length >= c.cfg.n * c.cfg.n - (midOf(c.cfg.n) >= 0 ? 1 : 0) ? "đã xếp xong bàn" : `đã xếp ${((p.data || {}).b || []).filter(Boolean).length}/${c.cfg.n * c.cfg.n - (midOf(c.cfg.n) >= 0 ? 1 : 0)}`),
    lobby(c) {
      const n = c.cfg.n, mine = c.mine || { data: {} }, b = (mine.data || {}).b || Array(n * n).fill(null), used = new Set(b.filter(Boolean)), sel = c.ui.sel;
      const cells = n * n - (midOf(n) >= 0 ? 1 : 0), filled = b.filter(Boolean).length;
      return `<h3 class="shsec"><i></i><span>Bàn Bingo của bạn (${filled}/${cells})</span><i></i></h3>
        <p class="note">Chọn một từ trong kho bên dưới, rồi chạm vào ô trống để đặt. Chạm vào ô đã có để lấy từ ra. Chưa xếp xong thì máy sẽ tự điền các ô còn lại khi bắt đầu.</p>
        ${boardHtml(c, mine, null, { py: true })}
        <div class="row"><button data-act="bg-rand">Xếp ngẫu nhiên</button><button data-act="bg-clear">Xóa hết</button></div>
        <h3 class="shsec"><i></i><span>Kho từ (${bingoPool(c).length - used.size} từ còn lại)</span><i></i></h3>
        <div class="bgpool">${bingoPool(c).map((w) => `<button class="bgw ${used.has(w.z) ? "used" : ""} ${sel === w.z ? "sel" : ""}" data-act="bg-pick" data-v="${esc(w.z)}" ${used.has(w.z) ? "disabled" : ""}><b>${esc(w.z)}</b><small>${esc(w.p)}</small><i>${esc(w.v)}</i></button>`).join("")}</div>`;
    },
    lobbyBind(c) {   // chủ phòng đổi cấp độ/cài đặt thì kho từ đổi: gỡ khỏi bàn những từ không còn trong kho để khỏi bị gọi từ không ai có
      const n = c.cfg.n, b = ((c.mine || {}).data || {}).b; if (!b) return;
      const inPool = new Set(bingoPool(c).map((w) => w.z));
      if (b.length === n * n && b.every((z) => !z || inPool.has(z))) return;
      if (c.ctl.bgFix === JSON.stringify(b)) return; c.ctl.bgFix = JSON.stringify(b);
      c.setData({ ...((c.mine || {}).data || {}), b: Array.from({ length: n * n }, (_, i) => (b[i] && inPool.has(b[i]) ? b[i] : null)), m: [] });
    },
    init(c) {
      const order = Core.shuffle(bingoPool(c).map((w) => w.z));
      return { order, called: [], t0: Date.now(), winner: null };
    },
    onEnter(c) {   // ván vừa bắt đầu mà bàn chưa xong (hoặc có từ không còn trong kho vì chủ phòng đổi cấp độ/cài đặt): tự điền ngẫu nhiên phần còn trống
      const n = c.cfg.n, mid = midOf(n), inPool = new Set(bingoPool(c).map((w) => w.z)), b0 = (c.data || {}).b || Array(n * n).fill(null);
      const b = Array.from({ length: n * n }, (_, i) => (b0[i] && inPool.has(b0[i]) ? b0[i] : null));
      if (b.filter(Boolean).length >= n * n - (mid >= 0 ? 1 : 0) && b0.length === n * n) return;
      const used = new Set(b.filter(Boolean)), free = Core.shuffle(bingoPool(c).filter((w) => !used.has(w.z)).map((w) => w.z));
      for (let i = 0; i < n * n; i++) if (i !== mid && !b[i]) b[i] = free.shift();
      c.setData({ ...(c.data || {}), b, m: (c.data || {}).m || [] });
    },
    tick(c) {
      const S = c.state, interval = c.cfg.interval * 1000;
      // máy đọc từ mới vừa được gọi
      const k = (S.called || []).length;
      if (c.ctl.lastSpoken === undefined) c.ctl.lastSpoken = k > 0 && c.since("called", k) < 2500 ? k - 1 : k;   // vừa vào ván đúng lúc từ đầu được gọi: vẫn đọc từ đó
      if (k > c.ctl.lastSpoken) { c.ctl.lastSpoken = k; const w = wordOf(c, S.called[k - 1]); Core.speak(w.z); if (c.cfg.auto && Fx) Fx.play("tick"); }
      if (c.overdue("called", k, interval + (k === 0 ? 3000 : 0)) && !S.winner) {
        c.act((s) => { if (s.winner) return null; if ((s.called || []).length !== k) return null; if (k >= s.order.length) return { state: s, status: "finished" }; s.called = [...(s.called || []), s.order[k]]; return s; });
      }
    },
    tickUI(c, el) {
      const k = (c.state.called || []).length, bar = el.querySelector("#bg-bar"); if (!bar) return;
      const pct = Math.min(100, (c.since("called", k) / (c.cfg.interval * 1000 + (k === 0 ? 3000 : 0))) * 100); bar.style.width = pct + "%";
    },
    view(c) {
      const S = c.state, called = S.called || [], last = called.length ? wordOf(c, called[called.length - 1]) : null, me = c.mine || { data: {} }, mk = bingoMarked(c, me);
      const can = hasLine(c, me);
      const prog = c.players.map((p) => ({ nick: p.nick, me: p.user_id === c.me, best: bingoBest(c, p) })).sort((a, b) => b.best - a.best);
      return `<div class="rmcard bgcall"><small>Từ thứ ${called.length}/${bingoPool(c).length}</small>
          ${last ? (c.cfg.mode === "listen" ? `<div class="bgbig listen">${icn("volume-2")}</div><p class="note">Nghe và tìm từ trên bàn của bạn</p>` : `<div class="bgbig"><b>${esc(last.z)}</b><small>${esc(last.p)}</small></div>`) : `<div class="bgbig wait">Chuẩn bị…</div>`}
          <div class="tbar"><i id="bg-bar"></i></div>
          <div class="row" style="justify-content:center">${last ? `<button data-act="bg-say" data-v="${esc(last.z)}">${icn("volume-2")} Nghe lại</button>` : ""}</div></div>
        ${boardHtml(c, me, mk, { py: c.cfg.mode !== "listen" })}
        <div class="row"><button class="primary bgbingo ${can ? "ready" : ""}" data-act="bg-claim" ${can ? "" : "disabled"}>BINGO!</button></div>
        <p class="note" id="bg-msg">${c.cfg.auto ? "Chế độ tự động: ô sẽ được đánh dấu khi từ được gọi." : "Nghe từ được gọi rồi chạm vào ô có từ đó để đánh dấu."}</p>
        <h3 class="shsec"><i></i><span>Tiến độ mọi người</span><i></i></h3>
        <div class="bgprog">${prog.map((p) => `<div class="${p.me ? "me" : ""}"><span>${esc(p.nick)}</span><div class="qbar"><i style="width:${Math.round((p.best / c.cfg.n) * 100)}%"></i><span>${p.best}/${c.cfg.n}</span></div></div>`).join("")}</div>
        <h3 class="shsec"><i></i><span>Các từ đã gọi</span><i></i></h3>
        <div class="bgcalled">${called.slice().reverse().map((z) => `<span class="${(c.data.b || []).includes(z) ? "mine" : ""}">${esc(z)}</span>`).join("") || `<small class="note">Chưa có từ nào.</small>`}</div>`;
    },
    bind() {},
    standings(c) {
      const S = c.state, res = c.players.map((p) => ({ uid: p.user_id, nick: p.nick, best: bingoBest(c, p), raw: bingoBest(c, p) * 10 }));
      res.sort((a, b) => (b.uid === (S.winner && S.winner.u) ? 1 : 0) - (a.uid === (S.winner && S.winner.u) ? 1 : 0) || b.best - a.best);
      return res.map((r) => ({ ...r, score: r.uid === (S.winner && S.winner.u) ? "BINGO" : r.best + "/" + c.cfg.n, note: r.uid === (S.winner && S.winner.u) ? "Đủ một hàng đầu tiên" : "Gần nhất: " + r.best + " ô" }));
    },
    headline: (c) => (c.state.winner ? `${esc(c.state.winner.n)} đã BINGO!` : "Hết từ mà chưa ai Bingo"),
    bot(c) {
      const uid = c.me, p = c.byId(uid), n = c.cfg.n, mid = midOf(n);
      if (c.room.status === "lobby") {
        const b = ((p.data || {}).b || []);
        const inPool = new Set(bingoPool(c).map((w) => w.z));
        if (b.filter((z) => z && inPool.has(z)).length < n * n - (mid >= 0 ? 1 : 0)) { const bb = Array(n * n).fill(null), free = Core.shuffle(bingoPool(c).map((w) => w.z)); for (let i = 0; i < n * n; i++) if (i !== mid) bb[i] = free.shift(); c.setData({ ...(c.data || {}), b: bb, m: [] }); }
        return;
      }
      if (c.room.status !== "playing") return;
      const called = c.state.called || [], m = new Set((p.data || {}).m || []), b = (p.data || {}).b || [];
      const toMark = called.filter((z) => b.includes(z) && !m.has(z));
      if (toMark.length && Math.random() < 0.7) { c.setData({ ...p.data, m: [...m, toMark[0]] }); return; }
      if (!c.state.winner && hasLine(c, { data: p.data }) && Math.random() < 0.6) c.act((s) => { if (s.winner) return null; s.winner = { u: uid, n: p.nick }; return { state: s, status: "finished" }; });
    },
  };

  // ===== Đua tốc độ và Sinh tồn (cùng một khung câu hỏi theo vòng) =====
  const QMODES = [["mix", "Trộn các kiểu"], ["listen", "Nghe và chọn nghĩa"], ["zh2vi", "Chữ Hán sang nghĩa"], ["vi2zh", "Nghĩa sang chữ Hán"], ["pinyin", "Chữ Hán sang phiên âm"]];
  const ansOf = (p, r) => ((p.data || {}).a || {})[r];
  const scoreOf = (p, qs) => Object.entries((p.data || {}).a || {}).reduce((t, [r, v]) => t + (qs[r] && v[0] === qs[r].a ? pts(true, v[1]) : 0), 0);
  function qHtml(q, locked, chosen, c, extraBtn) {
    const prompt = q.m === "pinyin" ? `<div class="bgbig"><b>${esc(q.z)}</b><small>${esc(q.v)}</small></div>` : q.m === "zh2vi" ? `<div class="bgbig"><b>${esc(q.z)}</b><small>${esc(q.p)}</small></div>` : q.m === "vi2zh" ? `<div class="bgbig vi"><b>${esc(q.v)}</b><small>Chọn chữ Hán đúng</small></div>` : `<div class="bgbig listen">${icn("volume-2")}</div><p class="note">Nghe và chọn nghĩa đúng</p><div class="row" style="justify-content:center"><button data-act="rq-say" data-v="${esc(q.z)}">${icn("volume-2")} Nghe lại</button></div>`;
    return `<div class="rmcard bgcall">${prompt}</div><div class="opts one rqopts">${q.o.map((o, i) => { let cls = ""; if (chosen != null) cls = i === q.a ? "right" : i === chosen ? "wrong" : ""; return `<button class="opt ${q.m === "vi2zh" ? "zh long" : ""} ${cls}" data-act="rq-pick" data-v="${i}" ${locked || chosen != null ? "disabled" : ""}>${esc(o)}</button>`; }).join("")}</div>`;
  }
  function raceEngine(survive) {
    const E = {
      id: survive ? "survive" : "race", name: survive ? "Sinh tồn từ vựng" : "Đua tốc độ", win: survive ? "存" : "速", min: survive ? 2 : 1, max: 20, solo: !survive,
      desc: survive ? "Mỗi vòng một câu hỏi. Trả lời sai hoặc chậm quá giờ là bị loại. Người cuối cùng còn lại thắng." : "Cả phòng cùng trả lời một câu. Đúng và nhanh thì điểm cao. Có thể chia hai đội.",
      fields: [
        { k: "rounds", label: "Số câu", opts: survive ? [[15, "15 câu"], [10, "10 câu"], [20, "20 câu"]] : [[10, "10 câu"], [15, "15 câu"], [20, "20 câu"], [6, "6 câu"]] },
        { k: "secs", label: "Thời gian mỗi câu", opts: survive ? [[8, "8 giây"], [6, "6 giây"], [10, "10 giây"]] : [[10, "10 giây"], [8, "8 giây"], [15, "15 giây"]] },
        { k: "qmode", label: "Kiểu câu hỏi", opts: QMODES },
        ...(survive ? [] : [{ k: "teams", label: "Cách chơi", opts: [[false, "Mỗi người một mình"], [true, "Chia hai đội"]] }]),
      ],
      defaults: survive ? { rounds: 15, secs: 8, qmode: "mix" } : { rounds: 10, secs: 10, qmode: "mix", teams: false },
      makeConfig: (cfg, level) => ({ ...cfg, level }),
      summary: (c) => `${c.cfg.rounds} câu · ${c.cfg.secs}s/câu${c.cfg.teams ? " · hai đội" : ""}`,
      canStart: (c) => (survive && c.players.length < 2 ? "Sinh tồn cần ít nhất 2 người." : null),
      readyText: () => "sẵn sàng",
      timeLeft(c) { const S = c.state; if (!S || S.round == null || !S.qs || S.round >= S.qs.length) return null; return Math.max(0, c.cfg.secs - c.since("round", S.round) / 1000); },
      init(c) {
        const qs = makeQs(c.cfg.level, c.cfg.rounds, c.cfg.qmode), order = c.players.map((p) => p.user_id), teams = {};
        order.forEach((u, i) => { teams[u] = i % 2; });
        return { qs, round: 0, teams: c.cfg.teams ? teams : {}, elim: {} };
      },
      tick(c) {
        const S = c.state, r = S.round; if (r >= S.qs.length) return;
        const alive = c.players.filter((p) => !S.elim[p.user_id]), all = alive.every((p) => ansOf(p, r));
        const timeUp = c.since("round", r) >= c.cfg.secs * 1000 + 700;
        if (c.ctl.lastQ !== r) { c.ctl.lastQ = r; const q = S.qs[r]; if (q && (q.m === "listen")) Core.speak(q.z); c.ctl.qStart = Date.now(); c.ui.picked = null; }
        if ((c.isDriver && (all && c.since("round", r) > 900 || timeUp)) || (!c.isDriver && c.overdue("round", r, c.cfg.secs * 1000 + 2500))) {
          c.act((s, players) => {
            if (s.round !== r) return null;
            if (survive) {
              const al = players.filter((p) => !s.elim[p.user_id]), q = s.qs[r];
              const failed = al.filter((p) => { const a = ((p.data || {}).a || {})[r]; return !a || a[0] !== q.a; });
              if (failed.length < al.length) failed.forEach((p) => { s.elim[p.user_id] = r + 1; });
            }
            const aliveN = players.filter((p) => !s.elim[p.user_id]).length;
            s.round = r + 1;
            const end = s.round >= s.qs.length || (survive && aliveN <= 1 && players.length > 1);
            return { state: s, status: end ? "finished" : "playing" };
          });
        }
      },
      tickUI(c, el) {
        const r = c.state.round, bar = el.querySelector("#rq-bar"); if (!bar) return;
        bar.style.width = Math.max(0, 100 - (c.since("round", r) / (c.cfg.secs * 1000)) * 100) + "%";
      },
      view(c) {
        const S = c.state, r = S.round, q = S.qs[r]; if (!q) return `<div class="rmcard"><b>Đang tổng kết…</b></div>`;
        const mineA = ansOf(c.mine || { data: {} }, r), out = survive && S.elim[c.me], chosen = mineA ? mineA[0] : null;
        const list = c.players.map((p) => ({ nick: p.nick, me: p.user_id === c.me, s: scoreOf(p, S.qs), out: !!S.elim[p.user_id], done: !!ansOf(p, r), team: S.teams[p.user_id] })).sort((a, b) => b.s - a.s);
        const tt = [0, 0]; if (c.cfg.teams) c.players.forEach((p) => { tt[S.teams[p.user_id] || 0] += scoreOf(p, S.qs); });
        return `<div class="rmcard rqhead"><b>Câu ${r + 1}/${S.qs.length}</b>${survive ? `<span>${c.players.filter((p) => !S.elim[p.user_id]).length} người còn lại</span>` : `<span>${list.find((x) => x.me) ? list.find((x) => x.me).s : 0} điểm</span>`}</div>
          <div class="tbar"><i id="rq-bar"></i></div>
          ${c.cfg.teams ? `<div class="rqteams"><span class="ta">Đội A: ${tt[0]}</span><span class="tb2">Đội B: ${tt[1]}</span></div>` : ""}
          ${out ? `<p class="note rqout">Bạn đã bị loại ở vòng ${S.elim[c.me]}. Bạn vẫn xem được cuộc đua tiếp.</p>` : ""}
          ${qHtml(q, !!out, chosen, c)}
          <h3 class="shsec"><i></i><span>${survive ? "Ai còn trong cuộc" : "Bảng điểm"}</span><i></i></h3>
          <div class="rmplayers rqlist">${list.map((p) => `<div class="rmp ${p.me ? "me" : ""} ${p.out ? "out" : ""}"><span class="fav ${c.cfg.teams ? "t" + (p.team || 0) : ""}">${esc(p.nick.slice(0, 1).toUpperCase())}</span><div class="fn"><b>${esc(p.nick)}${p.me ? " (bạn)" : ""}</b><small>${p.out ? "đã bị loại" : p.done ? "đã trả lời" : "đang nghĩ…"}</small></div><span class="rsc">${p.s}</span></div>`).join("")}</div>`;
      },
      bind(c, el) {
        const S = c.state, r = S.round, q = S.qs[r]; if (!q) return;
        if (c.ctl.lastQ !== r) { c.ctl.lastQ = r; c.ctl.qStart = Date.now(); if (q.m === "listen") Core.speak(q.z); }
        el.querySelectorAll("[data-act='rq-pick']").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); if (b.disabled) return; const i = +b.dataset.v; const ms = Date.now() - (c.ctl.qStart || Date.now()); const ok = i === q.a; Core.sfx(ok); const a = { ...((c.data || {}).a || {}) }; a[r] = [i, ms]; c.setData({ ...(c.data || {}), a }); }; });
        el.querySelectorAll("[data-act='rq-say']").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); Core.speak(b.dataset.v); }; });
      },
      standings(c) {
        const S = c.state, res = c.players.map((p) => ({ uid: p.user_id, nick: p.nick, raw: scoreOf(p, S.qs), team: S.teams[p.user_id], elim: S.elim[p.user_id] || 0 }));
        if (survive) res.sort((a, b) => (a.elim ? 1 : 0) - (b.elim ? 1 : 0) || (b.elim || 99) - (a.elim || 99) || b.raw - a.raw);
        else if (c.cfg.teams) { const tt = [0, 0]; res.forEach((r) => { tt[r.team || 0] += r.raw; }); res.sort((a, b) => tt[b.team || 0] - tt[a.team || 0] || b.raw - a.raw); }
        else res.sort((a, b) => b.raw - a.raw);
        return res.map((r) => ({ ...r, score: survive ? (r.elim ? "loại v." + r.elim : "sống sót") : r.raw, note: (c.cfg.teams ? "Đội " + (r.team ? "B" : "A") + " · " : "") + r.raw + " điểm" }));
      },
      headline(c, res) {
        if (!res[0]) return "Kết thúc";
        if (!survive && c.cfg.teams) { const tt = [0, 0]; res.forEach((r) => { tt[r.team || 0] += r.raw; }); return tt[0] === tt[1] ? "Hai đội hòa nhau" : `Đội ${tt[0] > tt[1] ? "A" : "B"} thắng (${Math.max(...tt)} điểm)`; }
        return survive ? `${esc(res[0].nick)} sống sót đến cuối!` : `${esc(res[0].nick)} về nhất!`;
      },
      bot(c) {
        const uid = c.me, p = c.byId(uid); if (c.room.status !== "playing") return;
        const S = c.state, r = S.round, q = S.qs && S.qs[r]; if (!q || S.elim[uid] || ansOf(p, r)) return;
        const since = c.since("round", r);
        if (since > 1200 + (uid.charCodeAt(3) % 5) * 700 + Math.random() * 1500) {
          const ok = Math.random() < (survive ? 0.82 : 0.7), i = ok ? q.a : (q.a + 1 + Math.floor(Math.random() * 3)) % 4;
          const a = { ...((p.data || {}).a || {}) }; a[r] = [i, since]; c.setData({ ...(p.data || {}), a });
        }
      },
    };
    return E;
  }
  // ===== Đua thuyền rồng: mỗi người tự trả lời theo nhịp của mình, ai đủ số câu đúng trước thì thắng =====
  Engines.boat = {
    id: "boat", name: "Đua thuyền rồng", win: "舟", min: 1, max: 20, solo: true,
    desc: "Mỗi người tự trả lời một dãy câu hỏi giống nhau. Mỗi câu đúng đẩy thuyền tiến lên. Ai tới đích trước thì thắng.",
    fields: [
      { k: "target", label: "Số câu đúng để về đích", opts: [[8, "8 câu đúng"], [5, "5 câu đúng"], [12, "12 câu đúng"]] },
      { k: "qmode", label: "Kiểu câu hỏi", opts: QMODES },
    ],
    defaults: { target: 8, qmode: "mix" },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `về đích sau ${c.cfg.target} câu đúng`,
    canStart: () => null,
    readyText: () => "sẵn sàng",
    init(c) { return { qs: makeQs(c.cfg.level, Math.max(24, c.cfg.target * 3), c.cfg.qmode), winner: null }; },
    tick() {},
    view(c) {
      const S = c.state, me = c.data || {}, p = me.p || 0, q = S.qs[p % S.qs.length], lock = c.ui.pen && c.ui.pen > Date.now();
      const lanes = c.players.map((x) => ({ nick: x.nick, me: x.user_id === c.me, ok: ((x.data || {}).c || 0) })).sort((a, b) => b.ok - a.ok);
      return `<div class="rmcard"><div class="rqhead"><b>Đã đúng ${me.c || 0}/${c.cfg.target}</b><span>Câu thứ ${p + 1}</span></div>
          <div class="boatlanes">${lanes.map((l) => `<div class="lane2 ${l.me ? "me" : ""}"><span class="ln">${esc(l.nick)}</span><div class="water"><span class="boat" style="left:calc(${Math.min(100, (l.ok / c.cfg.target) * 100)}% * .88)">${icn("wind")}</span><i class="finish"></i></div></div>`).join("")}</div></div>
        ${qHtml(q, lock, null, c)}${lock ? `<p class="note rqout">Sai rồi, thuyền khựng lại một chút…</p>` : ""}`;
    },
    bind(c, el) {
      const S = c.state, d = c.data || {}, p = d.p || 0, q = S.qs[p % S.qs.length];
      if (c.ctl.lastP !== p) { c.ctl.lastP = p; if (q.m === "listen") Core.speak(q.z); }
      el.querySelectorAll("[data-act='rq-pick']").forEach((b) => { b.onclick = (e) => {
        e.stopPropagation(); if (b.disabled) return; const i = +b.dataset.v, ok = i === q.a; Core.sfx(ok);
        const nd = { ...d, p: p + 1, c: (d.c || 0) + (ok ? 1 : 0) }; if (!ok) c.ui.pen = Date.now() + 1500;
        c.setData(nd);
        if (nd.c >= c.cfg.target) { const nick = (c.mine || {}).nick; c.act((s) => { if (s.winner) return null; s.winner = { u: c.me, n: nick }; return { state: s, status: "finished" }; }); }
        else if (!ok) setTimeout(() => c.ctl.render(), 1550);
      }; });
      el.querySelectorAll("[data-act='rq-say']").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); Core.speak(b.dataset.v); }; });
    },
    standings(c) {
      const S = c.state, res = c.players.map((p) => ({ uid: p.user_id, nick: p.nick, ok: ((p.data || {}).c || 0), raw: ((p.data || {}).c || 0) * 10 }));
      res.sort((a, b) => (b.uid === (S.winner && S.winner.u) ? 1 : 0) - (a.uid === (S.winner && S.winner.u) ? 1 : 0) || b.ok - a.ok);
      return res.map((r) => ({ ...r, score: r.ok + "/" + c.cfg.target, note: r.uid === (S.winner && S.winner.u) ? "Về đích đầu tiên" : "Đã trả lời đúng " + r.ok + " câu" }));
    },
    headline: (c) => (c.state.winner ? `${esc(c.state.winner.n)} về đích đầu tiên!` : "Kết thúc"),
    bot(c) {
      const uid = c.me, p = c.byId(uid); if (c.room.status !== "playing" || c.state.winner) return;
      const d = p.data || {}, key = "bt" + uid + ":" + (d.p || 0);
      if (c.since(key, 1) < 1800 + (uid.charCodeAt(3) % 4) * 800 + Math.random() * 1500) return;
      const ok = Math.random() < 0.72, nd = { ...d, p: (d.p || 0) + 1, c: (d.c || 0) + (ok ? 1 : 0) };
      c.setData(nd);
      if (nd.c >= c.cfg.target) c.act((s) => { if (s.winner) return null; s.winner = { u: uid, n: p.nick }; return { state: s, status: "finished" }; });
    },
  };

  // ===== Xếp khối đối kháng: mọi người xếp cùng một dãy khối trên bảng riêng, đầy hàng thì trả lời nghĩa; ai nổ đúng đủ số lần trước thì thắng =====
  const seedRng = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const bxFinishIfAllOut = (c) => { const f = c.ctl.c(); if (f && f.players.length && f.players.every((p) => (p.data || {}).out)) c.act((s) => { if (s.winner) return null; return { state: s, status: "finished" }; }); };
  Engines.blastvs = {
    id: "blastvs", name: "Xếp khối đối kháng", win: "块", min: 1, max: 20, solo: true,
    desc: "Mỗi người xếp khối trên bảng riêng, cùng một dãy khối. Đầy hàng thì trả lời nghĩa chữ Hán: đúng thì nổ, sai mất tim. Ai nổ đúng đủ số lần trước thì thắng.",
    fields: [
      { k: "target", label: "Số lần nổ đúng để thắng", opts: [[6, "6 lần"], [4, "4 lần"], [8, "8 lần"]] },
    ],
    defaults: { target: 6 },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `nổ đúng ${c.cfg.target} lần · 3 tim`,
    canStart: () => null,
    readyText: () => "sẵn sàng",
    init(c) { return { words: pickWords(c.cfg.level, 40), seed: 1 + Math.floor(Math.random() * 2e9), winner: null }; },
    tick() {},
    view(c) {
      const S = c.state, me = c.data || {};
      const lanes = c.players.map((x) => { const d = x.data || {}; return { nick: x.nick, me: x.user_id === c.me, ok: d.c || 0, h: d.h == null ? 3 : d.h, out: !!d.out && (d.c || 0) < c.cfg.target }; }).sort((a, b) => b.ok - a.ok);
      return `<div class="rmcard"><div class="rqhead"><b>Nổ đúng ${me.c || 0}/${c.cfg.target}</b><span>${"♥".repeat(me.h == null ? 3 : me.h) || "hết tim"}</span></div>
          <div class="boatlanes">${lanes.map((l) => `<div class="lane2 ${l.me ? "me" : ""}"><span class="ln">${esc(l.nick)} ${l.out ? "· hết lượt" : "♥".repeat(l.h)}</span><div class="water"><span class="boat" style="left:calc(${Math.min(100, (l.ok / c.cfg.target) * 100)}% * .88)">${icn("blocks")}</span><i class="finish"></i></div></div>`).join("")}</div></div>
        <div id="bxhost"></div>${me.out && !S.winner ? `<p class="note">Bạn đã hết lượt, chờ mọi người xong…</p>` : ""}`;
    },
    bind(c, el) {
      const S = c.state, host = el.querySelector("#bxhost"); if (!host || typeof Blast === "undefined") return;
      let bx = c.ctl.bx;
      if (!bx || bx.seed !== S.seed) {
        const node = document.createElement("div"); node.className = "bxnode";
        bx = c.ctl.bx = { seed: S.seed, node, sent: "" };
        const target = c.cfg.target, uid = c.me, nick = (c.mine || {}).nick;
        const words = (S.words || []).map((w) => ({ z: w.z, p: w.p, sv: w.v, k: w.z, lvl: c.cfg.level || 1 }));
        Blast.make({ id: "blastvs", name: "", icon: "", cat: "all", lives: 3, goal: target, hint: "Kéo khối vào bảng. Đầy hàng hay cột thì trả lời nghĩa; sai là mất tim." })
          .start(node, words, () => {}, null, null, {
            fixed: true, noRecord: true, showPy: (c.cfg.level || 1) < 2, rng: seedRng(S.seed),
            onUpdate: (st) => {
              const cc = c.ctl.c(); if (!cc || cc.room.status !== "playing") return;
              const key = st.hits + ":" + st.lives + ":" + (st.over ? 1 : 0); if (bx.sent === key) return; bx.sent = key;
              const nd = { ...(cc.data || {}), c: st.hits, h: Math.max(0, st.lives), sc: st.score, out: st.over };
              Promise.resolve(c.setData(nd)).then(() => {
                if (st.hits >= target) c.act((s) => { if (s.winner) return null; s.winner = { u: uid, n: nick }; return { state: s, status: "finished" }; });
                else if (st.over) bxFinishIfAllOut(c);
              });
            },
          });
      }
      host.replaceWith(bx.node);
    },
    standings(c) {
      const S = c.state, res = c.players.map((p) => { const d = p.data || {}; return { uid: p.user_id, nick: p.nick, ok: d.c || 0, h: d.h == null ? 3 : d.h, sc: d.sc || 0, raw: (d.c || 0) * 10 }; });
      const wu = S.winner && S.winner.u;
      res.sort((a, b) => (b.uid === wu ? 1 : 0) - (a.uid === wu ? 1 : 0) || b.ok - a.ok || b.h - a.h || b.sc - a.sc);
      return res.map((r) => ({ uid: r.uid, nick: r.nick, ok: r.ok, raw: r.raw, score: r.ok + "/" + c.cfg.target, note: r.uid === wu ? "Nổ đủ số lần đầu tiên" : "Nổ đúng " + r.ok + " lần · còn " + r.h + " tim" }));
    },
    headline: (c) => (c.state.winner ? `${esc(c.state.winner.n)} xếp khối thắng!` : "Kết thúc"),
    bot(c) {
      const uid = c.me, p = c.byId(uid); if (c.room.status !== "playing" || c.state.winner) return;
      const d = p.data || {}; if (d.out) return;
      const h0 = d.h == null ? 3 : d.h, key = "bx" + uid + ":" + (d.c || 0) + ":" + h0;
      if (c.since(key, 1) < 4500 + (uid.charCodeAt(3) % 4) * 1300 + Math.random() * 2500) return;
      const ok = Math.random() < 0.72, nd = { ...d, c: (d.c || 0) + (ok ? 1 : 0), h: h0 - (ok ? 0 : 1) };
      if (nd.h <= 0) nd.out = true;
      c.setData(nd);
      if (nd.c >= c.cfg.target) c.act((s) => { if (s.winner) return null; s.winner = { u: uid, n: p.nick }; return { state: s, status: "finished" }; });
      else if (nd.out) setTimeout(() => bxFinishIfAllOut(c), 400);
    },
  };
  // ===== Lật bài: đối kháng (ai ghép được nhiều cặp nhất) hoặc hợp tác (cả phòng cùng dọn bàn) =====
  const flipAction = (s, i, uid, nick, cfg) => {
    if (s.pend || s.open.includes(i) || s.matched.includes(i) || s.order[s.turn % s.order.length] !== uid) return null;
    s.open.push(i);
    if (s.open.length === 2) {
      const [a, b] = s.open;
      if (s.cards[a].p === s.cards[b].p) { s.matched.push(a, b); s.open = []; s.scores[uid] = (s.scores[uid] || 0) + 1; s.last = nick + " ghép đúng một cặp"; if (s.matched.length >= s.cards.length) return { state: s, status: "finished" }; }
      else { s.pend = true; s.miss++; s.last = nick + " lật chưa khớp"; if (cfg.mode === "coop" && s.miss > cfg.miss) return { state: s, status: "finished" }; }
    }
    return s;
  };
  Engines.memory = {
    id: "memory", name: "Lật bài ghép cặp", win: "记", min: 1, max: 6, solo: true,
    desc: "Lật hai lá để ghép chữ Hán với nghĩa. Chơi đối kháng ai nhiều cặp nhất thắng, hoặc hợp tác cả phòng cùng dọn sạch bàn.",
    fields: [
      { k: "pairs", label: "Số cặp", opts: [[6, "6 cặp"], [8, "8 cặp"], [10, "10 cặp"]] },
      { k: "mode", label: "Cách chơi", opts: [["vs", "Đối kháng (nhiều cặp nhất thắng)"], ["coop", "Hợp tác (cả đội cùng thắng)"]] },
      { k: "miss", label: "Số lần lật sai tối đa (hợp tác)", opts: [[8, "8 lần"], [5, "5 lần"], [12, "12 lần"]] },
    ],
    defaults: { pairs: 6, mode: "vs", miss: 8 },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `${c.cfg.pairs} cặp · ${c.cfg.mode === "coop" ? "hợp tác, tối đa " + c.cfg.miss + " lần sai" : "đối kháng"}`,
    canStart: () => null,
    readyText: () => "sẵn sàng",
    init(c) {
      const ws = pickWords(c.cfg.level, c.cfg.pairs), cards = Core.shuffle(ws.flatMap((w, i) => [{ p: i, t: "z", x: w.z, s: w.p }, { p: i, t: "v", x: w.v, s: "" }]));
      return { cards, open: [], matched: [], turn: 0, order: c.players.map((p) => p.user_id), scores: {}, miss: 0, pend: false, last: null };
    },
    tick(c) {
      const S = c.state; if (!S.pend) return;
      if (c.overdue("pend", S.open.join(","), 1300)) c.act((s) => { if (!s.pend) return null; s.open = []; s.pend = false; s.turn++; return s; });
    },
    view(c) {
      const S = c.state, turnU = S.order[S.turn % S.order.length], mine = turnU === c.me, who = (c.byId(turnU) || {}).nick || "", coop = c.cfg.mode === "coop";
      return `<div class="rmcard"><div class="rqhead"><b>${S.matched.length / 2}/${S.cards.length / 2} cặp</b>${coop ? `<span>${icn("heart")} còn ${Math.max(0, c.cfg.miss - S.miss)} lần sai</span>` : `<span>${c.players.map((p) => esc(p.nick) + " " + (S.scores[p.user_id] || 0)).join(" · ")}</span>`}</div>
          <p class="note ${mine ? "rlturn" : ""}">${mine ? "<b>Đến lượt bạn</b>, lật một lá" : "Đến lượt <b>" + esc(who) + "</b>"}${S.last ? " · " + esc(S.last) : ""}</p></div>
        <div class="mem rmmem">${S.cards.map((cd, i) => { const up = S.open.includes(i) || S.matched.includes(i); return `<button class="mcard ${up ? "up" : ""} ${S.matched.includes(i) ? "done" : ""} ${cd.t}" data-act="mm-flip" data-v="${i}" ${up || !mine || S.pend ? "disabled" : ""}><span class="front">？</span><span class="back"><b>${esc(cd.x)}</b><small>${esc(cd.s)}</small></span></button>`; }).join("")}</div>`;
    },
    bind(c, el) {
      el.querySelectorAll("[data-act='mm-flip']").forEach((b) => { b.onclick = (e) => {
        e.stopPropagation(); if (b.disabled) return; const i = +b.dataset.v, nick = (c.mine || {}).nick; Core.sfx(true);
        c.act((s) => flipAction(s, i, c.me, nick, c.cfg));
      }; });
    },
    standings(c) {
      const S = c.state, coop = c.cfg.mode === "coop", win = S.matched.length >= S.cards.length;
      const res = c.players.map((p) => ({ uid: p.user_id, nick: p.nick, n: S.scores[p.user_id] || 0, raw: (S.scores[p.user_id] || 0) * 10 + (coop && win ? 20 : 0) }));
      res.sort((a, b) => b.n - a.n);
      return res.map((r) => ({ ...r, score: r.n + " cặp", note: coop ? (win ? "Cả đội cùng thắng" : "Đội chưa dọn xong bàn") : "Ghép được " + r.n + " cặp" }));
    },
    headline(c) { const S = c.state, coop = c.cfg.mode === "coop", win = S.matched.length >= S.cards.length; if (coop) return win ? "Cả đội dọn sạch bàn!" : "Hết lượt sai, bàn chưa sạch"; const r = Engines.memory.standings(c); return r[0] ? `${esc(r[0].nick)} ghép được nhiều cặp nhất!` : "Kết thúc"; },
    bot(c) {
      const uid = c.me; if (c.room.status !== "playing") return; const S = c.state; if (S.pend || S.order[S.turn % S.order.length] !== uid) return;
      if (c.since("bot" + uid, S.open.join(",") + ":" + S.matched.length + ":" + S.turn) < 1100 + Math.random() * 900) return;
      const nick = c.byId(uid).nick, free = S.cards.map((x, i) => i).filter((i) => !S.matched.includes(i) && !S.open.includes(i));
      let pick;
      if (S.open.length === 1 && Math.random() < 0.5) pick = free.find((i) => S.cards[i].p === S.cards[S.open[0]].p);
      if (pick === undefined) pick = free[Math.floor(Math.random() * free.length)];
      if (pick === undefined) return;
      c.act((s) => flipAction(s, pick, uid, nick, c.cfg));
    },
  };

  // ===== Nối từ loại trực tiếp: từ sau phải bắt đầu bằng chữ cuối của từ trước =====
  const chainPool = (level) => gatherWords(level).filter((w) => w.z.length >= 2).map((w) => ({ z: w.z, p: w.p, v: shortVi(w.sv) }));
  function chainOpts(pool, cur) {
    const need = cur.z[cur.z.length - 1], good = Core.shuffle(pool.filter((w) => w.z[0] === need && w.z !== cur.z)).slice(0, 2), bad = Core.shuffle(pool.filter((w) => w.z[0] !== need)).slice(0, 4 - good.length);
    return Core.shuffle([...good, ...bad]);
  }
  // Xử lý một lượt nối từ: chọn đúng thì đổi từ hiện tại, chọn sai hoặc hết giờ thì mất mạng
  function chainAdvance(s, pick, cfg, why, pool, nick) {
    const turnU = s.order[s.turn % s.order.length], need = s.cur.z[s.cur.z.length - 1], pl = pool || chainPool(cfg.level);
    if (pick && pick.z[0] === need && pick.z !== s.cur.z) {
      s.scores[turnU] = (s.scores[turnU] || 0) + 1; s.last = (nick || "") + " nối đúng: " + pick.z; s.cur = pick;
      if (!pl.some((x) => x.z[0] === pick.z[pick.z.length - 1] && x.z !== pick.z)) { const starts = pl.filter((w) => pl.some((x) => x.z[0] === w.z[w.z.length - 1] && x.z !== w.z)); s.cur = Core.shuffle(starts.length ? starts : pl)[0]; s.last += " (đổi từ mới)"; }
    } else {
      s.lives[turnU] = (s.lives[turnU] || 1) - 1; s.last = (why || "chọn sai") + ", mất một mạng"; if (s.lives[turnU] <= 0) s.elim[turnU] = s.rounds + 1;
    }
    s.opts = chainOpts(pl, s.cur); s.rounds++;
    const aliveList = s.order.filter((u) => !s.elim[u]);
    if (aliveList.length <= 1 || s.rounds >= 40) return { state: s, status: "finished" };
    let t = s.turn + 1; while (s.elim[s.order[t % s.order.length]]) t++; s.turn = t;
    return s;
  }
  Engines.chain = {
    id: "chain", name: "Nối từ loại trực tiếp", win: "龙", min: 2, max: 8, solo: false,
    desc: "Từ sau phải bắt đầu bằng chữ cuối của từ trước. Đến lượt thì chọn đúng từ trong 4 từ, chọn sai hoặc hết giờ sẽ mất mạng. Người cuối cùng còn mạng thắng.",
    fields: [
      { k: "lives", label: "Số mạng mỗi người", opts: [[2, "2 mạng"], [1, "1 mạng"], [3, "3 mạng"]] },
      { k: "secs", label: "Mỗi lượt", opts: [[10, "10 giây"], [7, "7 giây"], [15, "15 giây"]] },
    ],
    defaults: { lives: 2, secs: 10 },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `${c.cfg.lives} mạng · ${c.cfg.secs}s/lượt`,
    canStart: (c) => (c.players.length < 2 ? "Cần ít nhất 2 người." : null),
    readyText: () => "sẵn sàng",
    init(c) {
      const pool = chainPool(c.cfg.level), starts = pool.filter((w) => pool.some((x) => x.z[0] === w.z[w.z.length - 1] && x.z !== w.z)), cur = Core.shuffle(starts.length ? starts : pool)[0];
      const lives = {}; c.players.forEach((p) => { lives[p.user_id] = c.cfg.lives; });
      return { cur, opts: chainOpts(pool, cur), turn: 0, order: c.players.map((p) => p.user_id), lives, elim: {}, scores: {}, rounds: 0, last: null };
    },
    timeLeft(c) { const S = c.state; return Math.max(0, c.cfg.secs - c.since("turn", S.rounds + ":" + S.turn) / 1000); },
    tick(c) {
      const S = c.state, key = S.rounds + ":" + S.turn;
      if (c.overdue("turn", key, c.cfg.secs * 1000)) c.act((s) => { if (s.rounds + ":" + s.turn !== key) return null; return chainAdvance(s, null, c.cfg, "hết giờ"); });
    },
    tickUI(c, el) { const S = c.state, bar = el.querySelector("#rq-bar"); if (bar) bar.style.width = Math.max(0, 100 - (c.since("turn", S.rounds + ":" + S.turn) / (c.cfg.secs * 1000)) * 100) + "%"; },
    view(c) {
      const S = c.state, turnU = S.order[S.turn % S.order.length], mine = turnU === c.me, who = (c.byId(turnU) || {}).nick || "", need = S.cur.z[S.cur.z.length - 1];
      return `<div class="rmcard bgcall"><small>Từ hiện tại</small><div class="bgbig"><b>${esc(S.cur.z)}</b><small>${esc(S.cur.p)} · ${esc(S.cur.v)}</small></div><p class="note">Chọn từ bắt đầu bằng chữ <b class="zhq">${esc(need)}</b></p></div>
        <div class="tbar"><i id="rq-bar"></i></div>
        <p class="note ${mine ? "rlturn" : ""}">${mine ? "<b>Đến lượt bạn</b>" : "Đến lượt <b>" + esc(who) + "</b>"}${S.last ? " · " + esc(S.last) : ""}</p>
        <div class="opts one rqopts">${S.opts.map((o, i) => `<button class="opt zh long" data-act="ch-pick" data-v="${i}" ${mine ? "" : "disabled"}>${esc(o.z)} <small>${esc(o.p)} · ${esc(o.v)}</small></button>`).join("")}</div>
        <h3 class="shsec"><i></i><span>Mạng còn lại</span><i></i></h3>
        <div class="rmplayers">${c.players.map((p) => `<div class="rmp ${p.user_id === c.me ? "me" : ""} ${S.elim[p.user_id] ? "out" : ""}"><span class="fav">${esc(p.nick.slice(0, 1).toUpperCase())}</span><div class="fn"><b>${esc(p.nick)}${p.user_id === c.me ? " (bạn)" : ""}</b><small>${S.elim[p.user_id] ? "đã bị loại" : S.lives[p.user_id] + " mạng"} · ${S.scores[p.user_id] || 0} từ đúng</small></div></div>`).join("")}</div>`;
    },
    bind(c, el) {
      const S = c.state; el.querySelectorAll("[data-act='ch-pick']").forEach((b) => { b.onclick = (e) => {
        e.stopPropagation(); if (b.disabled) return; const i = +b.dataset.v, key = S.rounds + ":" + S.turn, pool = chainPool(c.cfg.level);
        c.act((s) => { if (s.rounds + ":" + s.turn !== key || s.order[s.turn % s.order.length] !== c.me) return null; return chainAdvance(s, s.opts[i], c.cfg, null, pool, (c.mine || {}).nick); });
      }; });
    },
    standings(c) {
      const S = c.state, res = c.players.map((p) => ({ uid: p.user_id, nick: p.nick, elim: S.elim[p.user_id] || 0, n: S.scores[p.user_id] || 0, raw: (S.scores[p.user_id] || 0) * 10 }));
      res.sort((a, b) => (a.elim ? 1 : 0) - (b.elim ? 1 : 0) || (b.elim || 99) - (a.elim || 99) || b.n - a.n);
      return res.map((r) => ({ ...r, score: r.elim ? "loại" : "sống sót", note: r.n + " từ nối đúng" }));
    },
    headline(c) { const r = Engines.chain.standings(c); return r[0] ? `${esc(r[0].nick)} nối từ đến cuối!` : "Kết thúc"; },
    bot(c) {
      const uid = c.me; if (c.room.status !== "playing") return; const S = c.state; if (S.order[S.turn % S.order.length] !== uid || S.elim[uid]) return;
      const key = S.rounds + ":" + S.turn; if (c.since("bot" + uid, key) < 1500 + Math.random() * 2000) return;
      const need = S.cur.z[S.cur.z.length - 1], goodI = S.opts.findIndex((o) => o.z[0] === need), pick = Math.random() < 0.8 && goodI >= 0 ? goodI : Math.floor(Math.random() * S.opts.length), pool = chainPool(c.cfg.level), nick = c.byId(uid).nick;
      c.act((s) => { if (s.rounds + ":" + s.turn !== key || s.order[s.turn % s.order.length] !== uid) return null; return chainAdvance(s, s.opts[pick], c.cfg, null, pool, nick); });
    },
  };

  Engines.race = raceEngine(false);
  Engines.survive = raceEngine(true);

  // ===== Kéo co (đối kháng 2 đội, 2 đến 4 người) =====
  Engines.tug = {
    id: "tug", name: "Kéo co từ vựng", win: "拔", min: 2, max: 4, solo: false,
    desc: "Hai đội cùng thấy một câu hỏi. Ai trả lời đúng trước thì kéo dây về phía đội mình. Kéo qua vạch là thắng.",
    fields: [
      { k: "target", label: "Kéo đến vạch", opts: [[5, "5 lần kéo"], [3, "3 lần kéo"], [7, "7 lần kéo"]] },
      { k: "secs", label: "Mỗi câu tối đa", opts: [[12, "12 giây"], [8, "8 giây"], [16, "16 giây"]] },
      { k: "qmode", label: "Kiểu câu hỏi", opts: QMODES },
    ],
    defaults: { target: 5, secs: 12, qmode: "mix" },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `kéo ${c.cfg.target} lần · ${c.cfg.secs}s/câu`,
    canStart: (c) => (c.players.length < 2 ? "Cần ít nhất 2 người (mỗi đội một người)." : null),
    readyText: (c, p) => "Đội " + (c.players.findIndex((x) => x.user_id === p.user_id) % 2 ? "B" : "A"),
    init(c) { const t = {}; c.players.forEach((p, i) => { t[p.user_id] = i % 2; }); return { qs: makeQs(c.cfg.level, 40, c.cfg.qmode), qi: 0, rope: 0, t, last: null, win: null }; },
    tick(c) {
      const S = c.state, qi = S.qi, ms = c.since("qi", qi);
      if (c.ctl.lastQ !== qi) { c.ctl.lastQ = qi; c.ctl.qStart = Date.now(); c.ui.lock = null; const q = S.qs[qi]; if (q && q.m === "listen") Core.speak(q.z); }
      if (ms >= c.cfg.secs * 1000 + (c.isDriver ? 0 : 2500)) c.act((s) => { if (s.qi !== qi) return null; s.qi = qi + 1; s.last = { skip: true }; return s; });
    },
    tickUI(c, el) { const bar = el.querySelector("#rq-bar"); if (bar) bar.style.width = Math.max(0, 100 - (c.since("qi", c.state.qi) / (c.cfg.secs * 1000)) * 100) + "%"; },
    view(c) {
      const S = c.state, q = S.qs[S.qi], myT = S.t[c.me], left = 50 - (S.rope / c.cfg.target) * 50, locked = c.ui.lock === S.qi;
      const team = (t) => c.players.filter((p) => (S.t[p.user_id] || 0) === t).map((p) => esc(p.nick)).join(", ");
      return `<div class="rmcard tugbox"><div class="tugnames"><span class="ta">Đội A: ${team(0)}</span><span class="tb2">Đội B: ${team(1)}</span></div>
          <div class="tugbar"><i class="mid"></i><i class="goalL"></i><i class="goalR"></i><span class="knot" style="left:${left}%">${icn("link")}</span></div>
          <small class="note">${S.last && S.last.n ? esc(S.last.n) + " vừa kéo về đội " + (S.last.t ? "B" : "A") : S.last && S.last.skip ? "Hết giờ, không ai kéo được" : "Trả lời đúng trước để kéo dây"}</small></div>
        <div class="tbar"><i id="rq-bar"></i></div>
        ${myT === undefined ? `<p class="note">Bạn đang xem trận.</p>` : ""}
        ${qHtml(q, locked || myT === undefined, null, c)}
        ${locked ? `<p class="note rqout">Bạn trả lời sai, chờ câu sau.</p>` : ""}`;
    },
    bind(c, el) {
      const S = c.state, q = S.qs[S.qi]; if (!q) return;
      el.querySelectorAll("[data-act='rq-pick']").forEach((b) => { b.onclick = (e) => {
        e.stopPropagation(); if (b.disabled) return; const i = +b.dataset.v, qi = S.qi;
        if (i !== q.a) { Core.sfx(false); c.ui.lock = qi; c.ctl.render(); return; }
        Core.sfx(true); const myT = S.t[c.me] || 0, nick = (c.mine && c.mine.nick) || "";
        c.act((s) => { if (s.qi !== qi) return null; s.rope += myT === 0 ? 1 : -1; s.qi = qi + 1; s.last = { n: nick, t: myT }; if (Math.abs(s.rope) >= c.cfg.target) { s.win = s.rope > 0 ? 0 : 1; return { state: s, status: "finished" }; } return s; });
      }; });
      el.querySelectorAll("[data-act='rq-say']").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); Core.speak(b.dataset.v); }; });
    },
    standings(c) {
      const S = c.state, w = S.win; const res = c.players.map((p) => ({ uid: p.user_id, nick: p.nick, team: S.t[p.user_id] || 0, raw: (S.t[p.user_id] || 0) === w ? 30 : 10 }));
      res.sort((a, b) => (b.team === w ? 1 : 0) - (a.team === w ? 1 : 0));
      return res.map((r) => ({ ...r, score: r.team === w ? "Thắng" : "Thua", note: "Đội " + (r.team ? "B" : "A") }));
    },
    headline: (c) => (c.state.win == null ? "Hòa" : `Đội ${c.state.win ? "B" : "A"} chiến thắng!`),
    bot(c) {
      const uid = c.me; if (c.room.status !== "playing") return; const S = c.state, q = S.qs && S.qs[S.qi]; if (!q) return;
      const since = c.since("qi", S.qi); const myT = S.t[uid] || 0;
      if (since > 1800 + (uid.charCodeAt(3) % 4) * 900 + Math.random() * 1800 && Math.random() < 0.7) {
        if (Math.random() < 0.65) c.act((s) => { if (s.qi !== S.qi) return null; s.rope += myT === 0 ? 1 : -1; s.qi = S.qi + 1; s.last = { n: c.byId(uid).nick, t: myT }; if (Math.abs(s.rope) >= c.cfg.target) { s.win = s.rope > 0 ? 0 : 1; return { state: s, status: "finished" }; } return s; });
      }
    },
  };

  // ===== Tiếp sức xếp câu (hợp tác 2 đến 6 người) =====
  const tokensOf = (zh) => Core.segment(zh).filter((t) => t.trim());
  Engines.relay = {
    id: "relay", name: "Tiếp sức xếp câu", win: "接", min: 2, max: 6, solo: false,
    desc: "Cả đội cùng ghép lại các câu bị xáo trộn. Mỗi người lần lượt chọn từ tiếp theo. Chọn sai là mất một mạng chung.",
    fields: [
      { k: "sents", label: "Số câu cần hoàn thành", opts: [[5, "5 câu"], [3, "3 câu"], [8, "8 câu"]] },
      { k: "lives", label: "Số mạng chung", opts: [[4, "4 mạng"], [3, "3 mạng"], [6, "6 mạng"]] },
      { k: "secs", label: "Mỗi lượt", opts: [[15, "15 giây"], [10, "10 giây"], [20, "20 giây"]] },
    ],
    defaults: { sents: 5, lives: 4, secs: 15 },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `${c.cfg.sents} câu · ${c.cfg.lives} mạng · ${c.cfg.secs}s/lượt`,
    canStart: (c) => (c.players.length < 2 ? "Cần ít nhất 2 người." : null),
    readyText: () => "sẵn sàng",
    init(c) {
      const d = ExamData.gather(c.cfg.level), pool = Core.shuffle(d.sents.filter((s) => { const n = tokensOf(s.zh).length; return n >= 3 && n <= 7 && s.vi; })).slice(0, c.cfg.sents);
      return { S: pool.map((s) => ({ k: tokensOf(s.zh), vi: s.vi, zh: s.zh })), si: 0, used: [], placed: [], turn: 0, order: c.players.map((p) => p.user_id), lives: c.cfg.lives, done: 0, cnt: {}, last: null, seed: String(Date.now()) };
    },
    tick(c) {
      const S = c.state, key = S.si + ":" + S.placed.length + ":" + S.lives + ":" + S.turn;
      if (c.overdue("turn", key, c.cfg.secs * 1000)) c.act((s) => { if (s.si !== S.si || s.placed.length !== S.placed.length || s.turn !== S.turn) return null; return relayWrong(s, "hết giờ"); });
    },
    tickUI(c, el) { const S = c.state, bar = el.querySelector("#rq-bar"); if (bar) bar.style.width = Math.max(0, 100 - (c.since("turn", S.si + ":" + S.placed.length + ":" + S.lives + ":" + S.turn) / (c.cfg.secs * 1000)) * 100) + "%"; },
    view(c) {
      const S = c.state, sent = S.S[S.si]; if (!sent) return `<div class="rmcard"><b>Đang tổng kết…</b></div>`;
      const turnU = S.order[S.turn % S.order.length], mine = turnU === c.me, who = (c.byId(turnU) || {}).nick || "";
      const bag = Core.shuffleSeed(sent.k.map((t, i) => i), S.seed + ":" + S.si).filter((i) => !S.used.includes(i));
      return `<div class="rmcard"><div class="rqhead"><b>Câu ${S.done + 1}/${S.S.length}</b><span>${icn("heart")} ${S.lives} mạng chung</span></div>
          <p class="note">Nghĩa: <b>${esc(sent.vi)}</b></p>
          <div class="rlplaced">${S.placed.map((i) => `<span class="tkp">${esc(sent.k[i])}</span>`).join("") || `<small class="note">Chưa có từ nào, hãy chọn từ đầu tiên.</small>`}</div>
          <div class="tbar"><i id="rq-bar"></i></div>
          <p class="note ${mine ? "rlturn" : ""}">${mine ? "<b>Đến lượt bạn</b>, chọn từ tiếp theo" : "Đến lượt <b>" + esc(who) + "</b>"}${S.last ? " · " + esc(S.last) : ""}</p></div>
        <div class="rlbag">${bag.map((i) => `<button class="tk" data-act="rl-pick" data-v="${i}" ${mine ? "" : "disabled"}>${esc(sent.k[i])}</button>`).join("")}</div>`;
    },
    bind(c, el) {
      const S = c.state; el.querySelectorAll("[data-act='rl-pick']").forEach((b) => { b.onclick = (e) => {
        e.stopPropagation(); if (b.disabled) return; const j = +b.dataset.v, si = S.si, pl = S.placed.length, nick = (c.mine && c.mine.nick) || "";
        c.act((s) => {
          if (s.si !== si || s.placed.length !== pl || s.order[s.turn % s.order.length] !== c.me) return null;
          const sent = s.S[si];
          if (sent.k[j] === sent.k[pl]) { s.used.push(j); s.placed.push(j); s.cnt[c.me] = (s.cnt[c.me] || 0) + 1; s.last = nick + " chọn đúng"; s.turn++;
            if (s.placed.length === sent.k.length) { s.done++; s.si++; s.used = []; s.placed = []; s.last = "Hoàn thành một câu!"; if (s.done >= s.S.length) return { state: s, status: "finished" }; }
            return s; }
          Core.sfx(false); return relayWrong(s, nick + " chọn sai");
        });
        Core.sfx(true);
      }; });
    },
    standings(c) {
      const S = c.state, win = S.done >= S.S.length;
      const res = c.players.map((p) => ({ uid: p.user_id, nick: p.nick, raw: (S.cnt[p.user_id] || 0) * 10 + (win ? 20 : 0), n: S.cnt[p.user_id] || 0 }));
      res.sort((a, b) => b.n - a.n);
      return res.map((r) => ({ ...r, score: r.n + " từ", note: win ? "Cả đội cùng thắng" : "Đã đóng góp " + r.n + " từ đúng" }));
    },
    headline: (c) => (c.state.done >= c.state.S.length ? "Cả đội hoàn thành mọi câu!" : "Hết mạng, đội chưa hoàn thành"),
    bot(c) {
      const uid = c.me; if (c.room.status !== "playing") return; const S = c.state, sent = S.S && S.S[S.si]; if (!sent) return;
      if (S.order[S.turn % S.order.length] !== uid) return;
      const key = S.si + ":" + S.placed.length + ":" + S.lives + ":" + S.turn;
      if (c.since("turn", key) < 1800 + Math.random() * 2000) return;
      const pl = S.placed.length, bag = sent.k.map((t, i) => i).filter((i) => !S.used.includes(i)), right = bag.find((i) => sent.k[i] === sent.k[pl]), pick = Math.random() < 0.8 ? right : bag[Math.floor(Math.random() * bag.length)];
      const nick = c.byId(uid).nick;
      c.act((s) => {
        if (s.si !== S.si || s.placed.length !== pl || s.order[s.turn % s.order.length] !== uid) return null; const st = s.S[s.si];
        if (st.k[pick] === st.k[pl]) { s.used.push(pick); s.placed.push(pick); s.cnt[uid] = (s.cnt[uid] || 0) + 1; s.last = nick + " chọn đúng"; s.turn++;
          if (s.placed.length === st.k.length) { s.done++; s.si++; s.used = []; s.placed = []; s.last = "Hoàn thành một câu!"; if (s.done >= s.S.length) return { state: s, status: "finished" }; }
          return s; }
        return relayWrong(s, nick + " chọn sai");
      });
    },
  };
  function relayWrong(s, why) { s.lives--; s.last = why; s.turn++; return s.lives <= 0 ? { state: s, status: "finished" } : s; }

  // ---------- Màn hình trong ứng dụng ----------
  const recents = () => (Core.S.ui.rmRecent = Core.S.ui.rmRecent || []);
  const addRecent = (id) => { const r = recents().filter((x) => x !== id); r.unshift(id); Core.S.ui.rmRecent = r.slice(0, 4); Core.save(); };
  const gamesList = () => Object.values(Engines);
  const frm = { game: "bingo", level: 1, cfg: {}, max: 20, pass: false, bots: 3, local: false, hidden: false };

  function viewHome(msg) {
    leaveRoomUi();
    const logged = Cloud.configured && !!Cloud.user;
    const TONE = ["peach", "blue", "green", "lav", "pink", "lemon"];
    K().show([], `${K().socialHead("rm")}
      <section class="rmx-hero"><div class="rmx-ht"><h2>Phòng chơi</h2><p>Rủ bạn bè vào phòng, chơi cùng nhau để lấy vàng và XP cố định (có giới hạn mỗi ngày), <b>không cược vàng</b>.</p></div><div class="rmx-hi" aria-hidden="true">${gamesList().slice(0, 3).map((g) => `<span>${gameIcon(g.id)}</span>`).join("")}</div></section>
      ${msg ? `<div class="fbk low">${esc(msg)}</div>` : ""}
      <div class="rmx-acts">
        <button class="rmx-act a1" data-act="rm-new"><span class="rmx-ai">${icn("users-round")}</span><span><b>Tạo phòng</b><small>Chọn trò, cấp độ, mật khẩu, tối đa 20 người</small></span><i>${icn("arrow-right")}</i></button>
        <button class="rmx-act a2" data-act="rm-newlocal"><span class="rmx-ai">${icn("gamepad-2")}</span><span><b>Chơi thử với máy</b><small>Có bot cùng chơi, không cần mạng, không tính thưởng</small></span><i>${icn("arrow-right")}</i></button>
      </div>
      <div class="rmx-cols">
        <section class="rmx-card tone-green"><header><span class="rmx-dot live"></span><h3>Sảnh chờ</h3><span class="rmx-tools"><button type="button" data-act="rm-quick">${icn("zap")} Vào nhanh</button><button type="button" data-act="rm-refresh" aria-label="Làm mới">${icn("refresh-cw")}</button></span></header>
          <div id="rm-lobby" class="rmlobby"><p class="note">${logged ? "Đang tải các phòng đang chờ…" : "Đăng nhập để xem các phòng đang chờ."}</p></div></section>
        <section class="rmx-card tone-lav"><header><span class="rmx-dot"></span><h3>Vào phòng bằng mã</h3></header>
          <div class="rmx-code"><input id="rm-code" type="text" maxlength="8" placeholder="MÃ PHÒNG, VD: K7P2XQ" autocomplete="off" style="text-transform:uppercase"><input id="rm-pass" type="text" maxlength="20" placeholder="Mật khẩu (nếu phòng có)" autocomplete="off"><button class="primary" data-act="rm-join">Vào phòng ${icn("arrow-right")}</button></div>
          ${logged ? "" : `<p class="note">Chơi cùng bạn bè cần đăng nhập. Chơi thử với máy thì không cần.</p>`}
          <p class="note" id="rm-msg"></p>
          ${recents().length ? `<div class="rmx-rec"><small>Phòng gần đây</small><div class="qchips">${recents().map((r) => `<button class="rtool" data-act="rm-open" data-v="${esc(r)}">${esc(r)}</button>`).join("")}</div></div>` : ""}</section>
      </div>
      <h3 class="rmx-h">Các trò trong phòng</h3>
      <div class="rmx-games">${gamesList().map((g, i) => `<article class="rmx-g tone-${TONE[i % TONE.length]}"><span class="rmx-gi">${gameIcon(g.id)}</span><b>${esc(g.name)}</b><em>${g.min === g.max ? g.min : g.min + "–" + g.max} người${g.max > 6 ? " · nhiều người" : " · ít người"}</em><p>${esc(g.desc)}</p></article>`).join("")}</div>`);    if (logged) { loadInvites(); loadLobby(); clearInterval(lobTimer); lobTimer = setInterval(() => { if (document.getElementById("rm-lobby")) loadLobby(); else clearInterval(lobTimer); }, 5000); }
  }
  let lobTimer = null, lobRooms = [];
  async function loadLobby() {
    const box = document.getElementById("rm-lobby"); if (!box) return;
    try {
      const list = await Cloud.rm.list(), b = document.getElementById("rm-lobby"); if (!b) return; lobRooms = list;
      b.innerHTML = list.length ? list.map((r) => { const E = Engines[r.game], full = r.n_players >= r.max_players; if (!E) return ""; const lv = (r.config || {}).level; return `<div class="rml"><span class="gi">${gameIcon(r.game)}</span><div class="fn"><b>${esc(E.name)}${r.has_pass ? ` <em class="lockb">${icn("lock")}</em>` : ""}</b><small>${r.host_id ? `<a data-act="pf-open" data-v="${r.host_id}:${esc(r.host_nick)}">${esc(r.host_nick)}</a>` : esc(r.host_nick)} · ${lv ? "HSK " + lv + " · " : ""}${r.n_players}/${r.max_players} người</small></div><button type="button" class="${full ? "" : "primary"}" data-act="rm-lobby-join" data-v="${esc(r.id)}" ${full ? "disabled" : ""}>${full ? "Đầy" : "Vào"}</button></div>`; }).join("")
        : `<p class="note">Chưa có phòng nào đang chờ. Hãy tạo phòng đầu tiên, các bạn khác sẽ thấy ở đây.</p>`;
    } catch (e) { const b = document.getElementById("rm-lobby"); if (b) b.innerHTML = `<p class="note">${esc(Cloud.errText(e))}</p>`; }
  }
  function lobbyJoin(id) {
    const r = lobRooms.find((x) => x.id === id); let pass = "";
    if (r && r.has_pass) { pass = prompt("Phòng này có mật khẩu. Nhập mật khẩu:", ""); if (pass == null) return; }
    joinRoom(id, pass);
  }
  function quickJoin() {
    const r = lobRooms.find((x) => !x.has_pass && x.n_players < x.max_players);
    if (!r) { const m = document.getElementById("rm-msg"); if (m) m.textContent = "Chưa có phòng trống không mật khẩu. Hãy tạo phòng mới nhé."; return; }
    joinRoom(r.id, "");
  }
  async function loadInvites() {
    try {
      const inv = await Cloud.invites(); if (!inv.length) return;
      const host = document.querySelector(".rmhome"); if (!host || !host.isConnected) return;
      const box = document.createElement("div"); box.className = "rmcard"; box.innerHTML = `<b>Lời mời vào phòng</b>${inv.map((m) => { let o = {}; try { o = JSON.parse(m.body); } catch (e) {} return `<div class="frow"><div class="fn"><b>Phòng ${esc(o.id || "?")}</b><small>bạn bè mời bạn chơi</small></div><button class="primary" data-act="rm-join-id" data-v="${esc(o.id || "")}:${esc(o.pass || "")}">Vào</button></div>`; }).join("")}`;
      host.after(box);
    } catch (e) {}
  }
  function viewNew(local) {
    if (document.querySelector(".rmgames.sel")) K().keep();
    frm.local = !!local;
    const g = Engines[frm.game], maxOpts = g.id === "tug" || g.id === "ga" ? [2, 3, 4] : g.id === "relay" ? [2, 3, 4, 6] : [...new Set([2, 4, 6, 8, 10, 20].filter((n) => n >= Math.max(2, g.min) && n <= g.max).concat(g.max))].sort((a, b) => a - b);
    if (!g.defaults.__init) { /* mặc định từng trò */ }
    if (!frm.cfg[g.id]) frm.cfg[g.id] = { ...g.defaults };
    const cfg = frm.cfg[g.id]; if (!maxOpts.includes(frm.max)) frm.max = maxOpts[maxOpts.length - 1];
    K().show([["Trang chủ", "home"], ["Phòng chơi", "rm-home"], [local ? "Chơi thử với máy" : "Tạo phòng"]], `
      <h2 class="h2">${local ? "Chơi thử với máy" : "Tạo phòng mới"}</h2>
      ${!local && !(Cloud.configured && Cloud.user) ? `<div class="fbk low loginask"><b>Bạn cần đăng nhập để tạo phòng cùng bạn bè.</b><div class="row" style="justify-content:flex-start;margin:6px 0 0"><button class="primary" data-act="account">${icn("log-in")} Đăng nhập</button><button data-act="rm-newlocal">Chơi thử với máy</button></div></div>` : ""}
      <h3 class="shsec"><i></i><span>Chọn trò</span><i></i></h3>
      <div class="rmgames sel">${gamesList().map((x) => `<button class="rmg ${x.id === frm.game ? "on" : ""}" data-act="rm-game" data-v="${x.id}"><span class="gi">${gameIcon(x.id)}</span><div><b>${esc(x.name)}</b><small>${x.min === x.max ? x.min : x.min + "–" + x.max} người</small></div></button>`).join("")}</div>
      <p class="note">${esc(g.desc)}</p>
      <h3 class="shsec"><i></i><span>Cấp độ từ vựng</span><i></i></h3>
      <div class="qchips">${[1, 2, 3, 4, 5, 6].map((l) => `<button class="rtool ${frm.level === l ? "on" : ""}" data-act="rm-level" data-v="${l}">HSK ${l}</button>`).join("")}</div>
      ${g.fields.map((f) => `<h3 class="shsec"><i></i><span>${esc(f.label)}</span><i></i></h3><div class="qchips">${f.opts.map(([v, lab]) => `<button class="rtool ${cfg[f.k] === v ? "on" : ""}" data-act="rm-opt" data-k="${f.k}" data-v="${String(v)}">${esc(lab)}</button>`).join("")}</div>`).join("")}
      ${local ? `<h3 class="shsec"><i></i><span>Số bạn chơi cùng (máy)</span><i></i></h3><div class="qchips">${[1, 2, 3, 5, 9].filter((n) => n + 1 <= (g.id === "tug" || g.id === "ga" ? 4 : g.id === "relay" ? 6 : g.id === "hole" ? 8 : 20)).map((n) => `<button class="rtool ${frm.bots === n ? "on" : ""}" data-act="rm-bots" data-v="${n}">${n} bạn</button>`).join("")}</div>` : `
      <h3 class="shsec"><i></i><span>Số người tối đa</span><i></i></h3><div class="qchips">${maxOpts.map((n) => `<button class="rtool ${frm.max === n ? "on" : ""}" data-act="rm-max" data-v="${n}">${n} người</button>`).join("")}</div>
      <h3 class="shsec"><i></i><span>Mật khẩu</span><i></i></h3><div class="qchips"><button class="rtool ${frm.pass ? "" : "on"}" data-act="rm-passon" data-v="0">Không đặt</button><button class="rtool ${frm.pass ? "on" : ""}" data-act="rm-passon" data-v="1">Đặt mật khẩu</button></div>
      ${frm.pass ? `<div class="fradd" style="margin-top:8px"><input id="rm-newpass" type="text" maxlength="20" placeholder="Mật khẩu phòng (tối đa 20 ký tự)" autocomplete="off"></div>` : ""}
      <h3 class="shsec"><i></i><span>Hiện trong sảnh chờ</span><i></i></h3><div class="qchips"><button class="rtool ${frm.hidden ? "" : "on"}" data-act="rm-hide" data-v="0">Hiện (ai cũng thấy)</button><button class="rtool ${frm.hidden ? "on" : ""}" data-act="rm-hide" data-v="1">Ẩn (chỉ vào bằng mã)</button></div>`}
      <p class="note" id="rm-msg"></p>
      <div class="row"><button class="primary" data-act="rm-create">${local ? "Bắt đầu chơi thử" : "Tạo phòng"}</button><button data-act="rm-home">Hủy</button></div>`);
  }
  async function createRoom() {
    const g = Engines[frm.game], cfg = frm.cfg[g.id] || { ...g.defaults }, msg = document.getElementById("rm-msg");
    try {
      const config = { ...g.makeConfig(cfg, frm.level), ...(frm.hidden && !frm.local ? { hidden: true } : {}) }, pass = frm.pass ? (document.getElementById("rm-newpass") || {}).value || "" : "";
      if (g.id === "bingo" && !config.pool.length) throw new Error("Cấp này chưa đủ từ để chơi Bingo.");
      let api, id;
      if (frm.local) { api = Local.as("me"); id = await api.create({ game: g.id, config, max: Math.min(g.max, frm.bots + 1), bots: frm.bots }); }
      else { if (!(Cloud.configured && Cloud.user)) throw new Error("Hãy đăng nhập để tạo phòng cùng bạn bè."); api = Cloud.rm; id = await api.create({ game: g.id, config, max: frm.max, pass }); frm.lastPass = pass; }
      openRoom(id, api);
    } catch (e) { if (msg) { msg.className = "fbk low"; msg.textContent = Cloud.errText ? Cloud.errText(e) : e.message; msg.scrollIntoView({ block: "center", behavior: "smooth" }); } }
  }
  async function joinRoom(id, pass) {
    const msg = document.getElementById("rm-msg"); id = String(id || "").trim().toUpperCase();
    if (!id) { if (msg) msg.textContent = "Hãy nhập mã phòng."; return; }
    try {
      if (!(Cloud.configured && Cloud.user)) throw new Error("Hãy đăng nhập để vào phòng.");
      await Cloud.rm.join(id, pass); openRoom(id, Cloud.rm);
    } catch (e) { if (msg) msg.textContent = Cloud.errText(e); else viewHome(Cloud.errText(e)); }
  }
  // Đổi trò, cấp độ và tuỳ chọn ngay trong phòng chờ (chỉ chủ phòng)
  function settingsSheet() {
    if (!cur) return; const c = cur.c(); if (!c || !c.isHost || c.room.status !== "lobby") return;
    const s = { game: c.room.game, level: (c.cfg || {}).level || 1, cfg: { ...(c.cfg || {}) }, max: c.room.max_players, hidden: !!(c.cfg || {}).hidden };
    const el = document.createElement("div"); el.className = "sheet-bg"; document.body.appendChild(el);
    const maxOptsOf = (g) => g.id === "tug" || g.id === "ga" ? [2, 3, 4] : g.id === "relay" ? [2, 3, 4, 6] : [...new Set([2, 4, 6, 8, 10, 20].filter((n) => n >= Math.max(2, g.min) && n <= g.max).concat(g.max))].sort((a, b) => a - b);
    const draw = () => {
      const g = Engines[s.game], opts = maxOptsOf(g); if (!opts.includes(s.max)) s.max = Math.max(opts.find((n) => n >= c.players.length) || opts[opts.length - 1], c.players.length > opts[opts.length - 1] ? opts[opts.length - 1] : 0) || opts[opts.length - 1];
      const chip = (on, a, v, lab, extra = "") => `<button type="button" class="rtool ${on ? "on" : ""}" data-s="${a}" data-v="${v}" ${extra}>${esc(lab)}</button>`;
      el.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${icn("settings")} Cài đặt phòng</b><button class="x" data-s="close">${icn("x")}</button></div>
        <h3 class="shsec"><i></i><span>Trò chơi</span><i></i></h3><div class="rmgames sel">${gamesList().map((x) => `<button type="button" class="rmg ${x.id === s.game ? "on" : ""}" data-s="game" data-v="${x.id}"><span class="gi">${gameIcon(x.id)}</span><div><b>${esc(x.name)}</b><small>${x.min === x.max ? x.min : x.min + "–" + x.max} người</small></div></button>`).join("")}</div>
        <p class="note">${esc(g.desc)}</p>
        <h3 class="shsec"><i></i><span>Cấp độ từ vựng</span><i></i></h3><div class="qchips">${[1, 2, 3, 4, 5, 6].map((l) => chip(s.level === l, "level", l, "HSK " + l)).join("")}</div>
        ${g.fields.map((f) => `<h3 class="shsec"><i></i><span>${esc(f.label)}</span><i></i></h3><div class="qchips">${f.opts.map(([v, lab]) => chip(s.cfg[f.k] === v, "opt", f.k + "|" + String(v), lab)).join("")}</div>`).join("")}
        <h3 class="shsec"><i></i><span>Số người tối đa</span><i></i></h3><div class="qchips">${opts.map((n) => chip(s.max === n, "max", n, n + " người", n < c.players.length ? "disabled" : "")).join("")}</div>
        <p class="note" id="st-msg"></p><div class="row"><button class="primary" data-s="save">Lưu cài đặt</button><button data-s="close">Hủy</button></div></div>`;
    };
    draw();
    el.addEventListener("click", async (e) => {
      if (e.target === el) return el.remove(); const b = e.target.closest("[data-s]"); if (!b) return; const a = b.dataset.s, v = b.dataset.v;
      if (a === "close") return el.remove();
      if (a === "game") { s.game = v; const g = Engines[v]; s.cfg = { ...g.defaults, ...(frm.cfg[v] || {}) }; s.max = Math.min(s.max, g.max); return draw(); }
      if (a === "level") { s.level = +v; return draw(); }
      if (a === "opt") { const [k, val] = v.split("|"), f = Engines[s.game].fields.find((x) => x.k === k), o = f.opts.find((x) => String(x[0]) === val); s.cfg[k] = o[0]; return draw(); }
      if (a === "max") { s.max = +v; return draw(); }
      if (a === "save") {
        const g = Engines[s.game], m = el.querySelector("#st-msg");
        try {
          const config = { ...g.makeConfig({ ...g.defaults, ...s.cfg }, s.level), ...(s.hidden ? { hidden: true } : {}) };
          if (g.id === "bingo" && !config.pool.length) throw new Error("Cấp này chưa đủ từ để chơi Bingo.");
          if (c.players.length > Math.min(s.max, g.max)) throw new Error("Phòng đang có nhiều người hơn số tối đa.");
          await cur.rm.update(cur.id, s.game, config, Math.min(s.max, g.max)); frm.cfg[s.game] = { ...s.cfg }; el.remove(); cur.refresh();
        } catch (er) { if (m) { m.className = "fbk low"; m.textContent = Cloud.errText ? Cloud.errText(er) : er.message; } }
      }
    });
  }  function leaveRoomUi() { clearInterval(lobTimer); if (cur) { if (cur.unComm) cur.unComm(); cur.stop(); cur = null; } }
  function openRoom(id, api) {
    leaveRoomUi(); if (!api.local) addRecent(id);
    K().show([["Trang chủ", "home"], ["Phòng chơi", "rm-home"], ["Phòng " + id]], `${K().hudHtml()}<div id="rm-body"><p class="note">Đang vào phòng…</p></div><div id="rm-comm"></div>`);
    cur = new Ctl(id, api); cur.body = document.getElementById("rm-body"); cur.start();
    try { const bots = api.local && Local.rooms[id] ? Local.rooms[id].players.filter((p) => p.bot) : []; cur.unComm = RoomComm.mount(document.getElementById("rm-comm"), id, api, bots[0] && bots[0].nick); } catch (e) {}
    K().root._cleanup = () => { if (cur) { if (cur.unComm) cur.unComm(); cur.stop(); cur = null; } };
  }
  function copyCode() { if (!cur) return; const id = cur.id; try { navigator.clipboard.writeText(`Vào phòng ${id} cùng mình nhé! Mở web học tiếng Trung, vào Bạn bè > Phòng chơi rồi nhập mã ${id}.`); } catch (e) {} const m = document.querySelector(".rmcode b"); if (m) { m.dataset.t = m.textContent; m.textContent = "Đã chép"; setTimeout(() => { m.textContent = m.dataset.t; }, 1200); } }
  async function inviteSheet() {
    if (!cur) return; const id = cur.id, c = cur.c();
    const el = document.createElement("div"); el.className = "sheet-bg"; el.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${icn("user-round-plus")} Mời bạn bè vào phòng ${esc(id)}</b><button class="x" data-a="close">${icn("x")}</button></div><div id="inv-list"><p class="note">Đang tải danh sách bạn bè…</p></div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", async (e) => {
      if (e.target === el) return el.remove(); const b = e.target.closest("[data-a]"); if (!b) return;
      if (b.dataset.a === "close") return el.remove();
      if (b.dataset.a === "inv") { b.disabled = true; try { await Cloud.rm.invite(b.dataset.u, id, frm.lastPass || ""); b.textContent = "Đã mời"; } catch (er) { b.textContent = "Lỗi"; b.title = Cloud.errText(er); } }
    });
    try {
      const f = await Cloud.friends(), box = el.querySelector("#inv-list");
      box.innerHTML = f.friends.length ? f.friends.map((x) => `<div class="frow"><span class="fav">${esc(x.nick.slice(0, 1).toUpperCase())}</span><div class="fn"><b>${esc(x.nick)}</b><small>${x.lastDay === Core.dayStr() ? "học hôm nay" : "bạn bè"}</small></div><button class="primary" data-a="inv" data-u="${x.id}">Mời</button></div>`).join("") : `<p class="note">Bạn chưa có bạn bè nào. Gửi mã phòng cho bạn qua tin nhắn hoặc nhờ bạn nhập mã trong Phòng chơi.</p>`;
    } catch (e) { el.querySelector("#inv-list").innerHTML = `<p class="note">${esc(Cloud.errText(e))}</p>`; }
  }

  // ---------- Đăng ký thao tác ----------
  function register() {
    const A = K().actions;
    Object.assign(A, {
      "rm-home": () => viewHome(),
      "rm-quick": () => quickJoin(),
      "rm-color": (v) => { if (!cur) return; const c = cur.c(); if (!c || !c.mine) return; cur.setData({ ...(c.mine.data || {}), tc: +v }); },
      "rm-settings": () => settingsSheet(),
      "rm-q": (v, el) => quickSet(el.dataset.k, v),
      "rm-qtoggle": () => { qOpen = !qOpen; if (cur) cur.render(); },
      "rm-kick": async (v) => { if (!cur) return; const c = cur.c(); if (!c || !c.isHost) return; const i = v.indexOf(":"), uid = v.slice(0, i), nick = v.slice(i + 1); if (!window.confirm("Mời " + nick + " ra khỏi phòng?")) return; try { await cur.rm.kick(cur.id, uid); cur.refresh(); } catch (e) { alert(Cloud.errText ? Cloud.errText(e) : "Chưa kick được. Chủ web cần chạy supabase-kick.sql một lần."); } },
      "rm-refresh": () => loadLobby(),
      "rm-lobby-join": (v) => lobbyJoin(v),
      "rm-hide": (v) => { frm.hidden = v === "1"; viewNew(frm.local); },
      "rm-new": () => { frm.local = false; viewNew(false); },
      "rm-newlocal": () => viewNew(true),
      "rm-game": (v) => { frm.game = v; const g = Engines[v]; frm.cfg[v] = frm.cfg[v] || { ...g.defaults }; if (frm.bots + 1 > g.max) frm.bots = g.max - 1; viewNew(frm.local); },
      "rm-level": (v) => { frm.level = +v; viewNew(frm.local); },
      "rm-opt": (v, el) => { const g = Engines[frm.game], f = g.fields.find((x) => x.k === el.dataset.k); const o = f.opts.find((x) => String(x[0]) === v); frm.cfg[frm.game][f.k] = o[0]; viewNew(frm.local); },
      "rm-max": (v) => { frm.max = +v; viewNew(frm.local); },
      "rm-bots": (v) => { frm.bots = +v; viewNew(frm.local); },
      "rm-passon": (v) => { frm.pass = v === "1"; viewNew(frm.local); },
      "rm-create": () => createRoom(),
      "rm-join": () => joinRoom((document.getElementById("rm-code") || {}).value, (document.getElementById("rm-pass") || {}).value),
      "rm-join-id": (v) => { const i = v.indexOf(":"); joinRoom(v.slice(0, i), v.slice(i + 1)); },
      "rm-open": (v) => joinRoom(v, ""),
      "rm-copy": () => copyCode(),
      "rm-invite": () => inviteSheet(),
      "rm-start": async (v, el) => {
        if (!cur) return; const c = cur.c(), E = Engines[c.room.game]; const why = E.canStart(c); if (why) return;
        el.disabled = true; const st = E.init(c);
        await cur.act(() => ({ state: st, status: "playing" }));
      },
      "rm-leave": async () => { if (!cur) return; const id = cur.id, api = cur.rm; const c = cur.c(); try { await api.leave(id); } catch (e) {} leaveRoomUi(); viewHome(); },
      "rm-again": async () => { if (!cur) return; await cur.act(() => ({ state: {}, status: "lobby" })); },
      "bg-pick": (v) => { if (!cur) return; cur.ui.sel = cur.ui.sel === v ? null : v; cur.render(); },
      "bg-cell": (v) => {
        if (!cur) return; const c = cur.c(), i = +v, E = Engines.bingo;
        if (c.room.status === "lobby") {
          const n = c.cfg.n, b = (((c.mine || {}).data || {}).b || Array(n * n).fill(null)).slice();
          if (b[i]) b[i] = null; else if (cur.ui.sel) { b[i] = cur.ui.sel; cur.ui.sel = null; } else return;
          cur.setData({ ...((c.mine || {}).data || {}), b });
        } else if (c.room.status === "playing" && !c.cfg.auto) {
          const b = (c.data || {}).b || [], z = b[i], called = c.state.called || [];
          if (!z) return; const m = (c.data || {}).m || [];
          if (m.includes(z)) return;
          if (called.includes(z)) { Core.sfx(true); cur.setData({ ...(c.data || {}), b, m: [...m, z] }); }
          else { Core.sfx(false); const el = document.querySelector(`.bgc[data-v="${i}"]`); if (el) { el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 400); } const msg = document.getElementById("bg-msg"); if (msg) msg.textContent = "Từ này chưa được gọi."; }
        }
      },
      "bg-rand": () => { if (!cur) return; const c = cur.c(), n = c.cfg.n, mid = midOf(n), b = (((c.mine || {}).data || {}).b || Array(n * n).fill(null)).slice(), used = new Set(b.filter(Boolean)); const free = Core.shuffle(bingoPool(c).filter((w) => !used.has(w.z)).map((w) => w.z)); for (let i = 0; i < n * n; i++) if (i !== mid && !b[i]) b[i] = free.shift(); cur.setData({ ...((c.mine || {}).data || {}), b }); },
      "bg-clear": () => { if (!cur) return; const c = cur.c(); cur.setData({ ...((c.mine || {}).data || {}), b: Array(c.cfg.n * c.cfg.n).fill(null) }); },
      "bg-say": (v) => Core.speak(v),
      "rq-say": (v) => Core.speak(v),
      "bg-claim": () => {
        if (!cur) return; const c = cur.c(); if (!hasLine(c, c.mine || { data: {} })) return; const nick = (c.mine || {}).nick;
        cur.act((s) => { if (s.winner) return null; s.winner = { u: c.me, n: nick }; return { state: s, status: "finished" }; });
      },
    });
  }
  return { Engines, Local, viewHome, viewNew, register, openRoom, joinRoom, get cur() { return cur; }, makeQs, pickWords };
})();
