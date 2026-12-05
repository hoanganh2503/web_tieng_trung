// Đăng nhập + đồng bộ tiến độ (XP, streak, sao, sổ sai) qua Supabase. Không cấu hình thì tự tắt.
const Cloud = (() => {
  const cfg = window.CLOUD_CONFIG || {};
  const configured = !!(cfg.url && cfg.anonKey);
  const available = configured && !!window.supabase;
  // Phòng khi thư viện đăng nhập không tải được lúc mở trang (mạng chậm): tải lại từ nguồn dự phòng rồi khởi tạo
  const loadLib = () => new Promise((ok) => { if (window.supabase) return ok(true); const urls = ["js/supabase.min.js?r=" + Date.now(), "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.90.0/dist/umd/supabase.min.js", "https://unpkg.com/@supabase/supabase-js@2.90.0/dist/umd/supabase.min.js"]; const next = () => { const u = urls.shift(); if (!u) return ok(false); const e = document.createElement("script"); e.src = u; e.onload = () => (window.supabase ? ok(true) : next()); e.onerror = next; document.head.appendChild(e); }; next(); });
  let sb = null, user = null, timer = null, busy = false, recovering = false;
  let msg = configured ? (available ? "" : "Không tải được thư viện đăng nhập. Hãy kiểm tra mạng.") : "";
  const listeners = [];
  const notify = () => listeners.forEach((f) => { try { f(); } catch (e) {} });

  const errText = (e) => {
    const m = (e && e.message) || String(e);
    if (/leaderboard_nick_uniq|duplicate key.*nick|nick.*duplicate/i.test(m)) return "Biệt danh này đã có người dùng, hãy chọn biệt danh khác.";
    if (/Invalid login/i.test(m)) return "Sai email hoặc mật khẩu.";
    if (/already registered/i.test(m)) return "Email này đã đăng ký, hãy bấm Đăng nhập.";
    if (/Password should be/i.test(m)) return "Mật khẩu cần ít nhất 6 ký tự.";
    if (/Email not confirmed/i.test(m)) return "Tài khoản chưa xác nhận email. Hãy mở email (cả mục Thư rác) bấm vào liên kết xác nhận rồi đăng nhập lại. Chưa thấy email thì bấm Gửi lại email xác nhận.";
    if (/email.*rate limit|rate limit.*email/i.test(m)) return "Hệ thống gửi email xác nhận đang quá tải (giới hạn của máy chủ). Hãy thử lại sau khoảng 1 giờ, hoặc nhờ chủ web tắt bước xác nhận email.";
    if (/rate limit|too many/i.test(m)) return "Thao tác quá nhanh, hãy thử lại sau ít phút.";
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Không kết nối được máy chủ. Kiểm tra mạng (hoặc mở web bằng Safari/Chrome thay vì trong ứng dụng Zalo/Messenger) rồi thử lại.";
    if (/Database error saving new user|Signups not allowed|signup.*disabled/i.test(m)) return "Máy chủ đang không nhận đăng ký mới. Hãy báo cho chủ web. (" + m + ")";
    if (/posts|post_likes|messages|is_friend/i.test(m) && /exist|cache|find|function/i.test(m)) return "Chưa bật bảng tin và nhắn tin trên Supabase. Giáo viên cần chạy tệp supabase-tuongtac.sql một lần.";
    if (/relation .*friends|schema cache|friends/i.test(m) && /exist|cache|find/i.test(m)) return "Chưa bật tính năng bạn bè trên Supabase. Giáo viên cần chạy tệp supabase-banbe.sql một lần.";
    const RM = { chua_dang_nhap: "Bạn cần đăng nhập.", game_khong_hop_le: "Trò chơi này chưa có.", khong_co_phong: "Không tìm thấy phòng này (hoặc phòng đã đóng).", phong_da_bat_dau: "Phòng đã bắt đầu chơi, bạn không vào được nữa.", phong_day: "Phòng đã đủ người.", sai_mat_khau: "Sai mật khẩu phòng.", chi_chu_phong: "Chỉ chủ phòng làm được việc này.", khong_the_ghi: "Bạn không còn trong phòng này.", phong_da_dong: "Phòng đã đóng.", du_lieu_qua_lon: "Dữ liệu ván quá lớn.", sai_trang_thai: "Phòng không ở trạng thái phù hợp." };
    for (const k in RM) if (m.includes(k)) return RM[k];
    if (m.includes("doi_ten_qua_som")) { const d = (/doi_ten_qua_som:([\d/]+)/.exec(m) || [])[1]; return "Mỗi 30 ngày chỉ đổi biệt danh được 1 lần." + (d ? " Bạn đổi lại được từ ngày " + d + "." : ""); }
    if (/rooms|room_players|create_room|join_room/i.test(m) && /exist|cache|find|function/i.test(m)) return "Chưa bật phòng chơi trên Supabase. Giáo viên cần chạy tệp supabase-phong.sql một lần.";
    if (/fetch|network/i.test(m)) return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
    return m;
  };

  async function pull() {
    const { data, error } = await sb.from("progress").select("data").eq("user_id", user.id).maybeSingle();
    if (error) throw error;
    if (data && data.data) Core.mergeRemote(data.data);
    if (!Core.nick()) {
      const lb = await sb.from("leaderboard").select("nick").eq("user_id", user.id).maybeSingle();
      if (lb.data && lb.data.nick) Core.setNick(lb.data.nick);
    }
  }
  async function push() {
    if (!sb || !user) return;
    const { error } = await sb.from("progress").upsert({ user_id: user.id, data: Core.exportData(), updated_at: new Date().toISOString() });
    if (error) throw error;
  }
  // ---- Giải đấu tuần: 8 hạng, mỗi tuần top 33% lên hạng, 20% cuối rớt hạng ----
  // Từ hạng 11 (Thiên Đình) trở lên là "Đại Hội Thiên Đình": vòng loại, tứ kết, bán kết, chung kết, đương kim vô địch; loại trực tiếp gắt hơn (25% đi tiếp, 25% bị loại)
  let noLook = false;
  window.leagueRule = (l) => (l >= 11 ? { up: 0.25, down: 0.25, minDown: 8 } : { up: 0.33, down: 0.2, minDown: 6 });
  async function settle(lw, league, myXp) {
    let { data, error: e1 } = await sb.from("leaderboard").select("user_id,nick,look,mascot,week,week_xp,last_week,last_xp,last_league,league" + (noHide ? "" : ",rank_hide"))
      .or(`and(week.eq.${lw},league.eq.${league}),and(last_week.eq.${lw},last_league.eq.${league})`).limit(300);
    if (e1 && !noHide && /rank_hide/i.test(e1.message || "")) { noHide = true; return settle(lw, league, myXp); }
    if (!e1) data = await maskRows(data || []);
    if (e1) ({ data } = await sb.from("leaderboard").select("user_id,week,week_xp,last_week,last_xp,last_league,league")
      .or(`and(week.eq.${lw},league.eq.${league}),and(last_week.eq.${lw},last_league.eq.${league})`).limit(300));
    const real = (data || []).map((r) => ({ user_id: r.user_id, nick: r.nick || "", look: r.look || "", mascot: r.mascot || "", week_xp: r.week === lw ? r.week_xp : r.last_xp }));
    const bots = typeof Bots !== "undefined" ? Bots.rows(lw, league, real, { kind: "week", final: true }) : [];
    const xs = [...real, ...bots].map((r) => r.week_xp);
    const size = Math.max(1, xs.length), rank = xs.filter((x) => x > myXp).length + 1;
    let to = league;
    const rule = window.leagueRule(league);
    if (myXp > 0 && league < (window.LEAGUE_MAX || 11) && rank <= Math.max(1, Math.ceil(size * rule.up))) to = league + 1;
    else if (size >= rule.minDown && league > 0 && rank > size - Math.floor(size * rule.down)) to = league - 1;
    // Top 5 tuần trước cho bảng kết quả tuần (kiểu Duolingo); luôn có chính mình
    const all = [...real, ...bots].sort((a, b) => b.week_xp - a.week_xp), up = myXp > 0 && league < (window.LEAGUE_MAX || 11) ? Math.max(1, Math.ceil(size * rule.up)) : 0;
    const pick = (r, i) => ({ n: i + 1, nick: r.user_id === user.id ? Core.nick() : r.nick || "?", xp: r.week_xp || 0, look: r.user_id === user.id ? "" : r.look || "", mascot: r.mascot || "", me: r.user_id === user.id ? 1 : 0, bot: r.bot ? 1 : 0 });
    const top = all.slice(0, 5).map(pick); if (rank > 5) top.push({ ...pick({ user_id: user.id, week_xp: myXp }, rank - 1) });
    return { from: league, to, rank, size, xp: myXp, top, up };
  }
  // Đẩy điểm lên bảng xếp hạng (cần đã đặt biệt danh); sang tuần mới thì chốt hạng tuần trước.
  async function pushRank(strict) {
    if (!sb || !user || !Core.nick()) return;
    const d = Core.exportData(), cw = d.wk.w;
    const { data: me } = await sb.from("leaderboard").select("*").eq("user_id", user.id).maybeSingle();
    const row = { user_id: user.id, nick: d.nick, week: cw, week_xp: d.wk.xp, total_xp: d.xp, streak: d.streak, last_day: d.last || "", league: me ? me.league || 0 : 0,
      last_week: me ? me.last_week || "" : "", last_xp: me ? me.last_xp || 0 : 0, last_league: me ? me.last_league || 0 : 0, updated_at: new Date().toISOString(), ...(noRoute ? {} : { route: routeText() }) };
    if (me && me.week && me.week < cw) {
      const r = await settle(me.week, me.league || 0, me.week_xp || 0);
      row.league = r.to; row.last_week = me.week; row.last_xp = me.week_xp || 0; row.last_league = me.league || 0;
      Core.S.ui.lnote = { week: me.week, from: r.from, to: r.to, rank: r.rank, size: r.size, xp: r.xp, top: r.top, up: r.up, seen: false, pop: false }; Core.save();
      setTimeout(() => { try { if (window.AppKit && AppKit.weekResult) AppKit.weekResult(); } catch (e) {} }, 600);
    }
    const mascot = (Core.S.ui.shop || {}).mascot || "wukong", look = typeof Avatar !== "undefined" ? Avatar.pack(Avatar.mine()) : "";
    let qs = null; try { qs = window.Quan && Quan.snapshot ? Quan.snapshot() : null; } catch (e) {}
    let { error } = await sb.from("leaderboard").upsert({ ...row, mascot, look, coins: Core.coins(), ...(qs ? { quan: qs } : {}) });
    if (error && qs && /quan/i.test(error.message || "")) ({ error } = await sb.from("leaderboard").upsert({ ...row, mascot, look, coins: Core.coins() }));   // chưa chạy supabase-quan.sql thì bỏ phần quán
    if (error && /coins|column|schema/i.test(error.message || "")) ({ error } = await sb.from("leaderboard").upsert({ ...row, mascot, look }));   // chưa chạy supabase-vang.sql thì bỏ cột vàng
    if (error && /mascot|look|column|schema/i.test(error.message || "")) ({ error } = await sb.from("leaderboard").upsert(row));
    if (error && /route/i.test(error.message || "") && !noRoute) { noRoute = true; return pushRank(strict); }
    // Máy chủ chặn đổi tên (chưa đủ 30 ngày) mà máy này đang giữ tên khác: lấy lại tên trên máy chủ để vẫn đồng bộ điểm được
    if (error && !strict && /doi_ten_qua_som/.test(error.message || "") && me && me.nick && me.nick !== d.nick) { Core.setNick(me.nick); return pushRank(true); }   // chưa chạy supabase-lotrinh.sql thì bỏ cột lộ trình
    if (error) throw error;
  }
  let noRoute = false;
  function routeText() { try { const L = Core.S.ui && Core.S.ui.last, t = L && Core.TRACKS[L.track]; return L && t ? [t.name, L.label, L.title].filter(Boolean).join(" · ").slice(0, 120) : ""; } catch (e) { return ""; } }
  // ---- Ẩn tên ở bảng xếp hạng (cột rank_hide, 2026-11-28) ----
  // Người bật ẩn tên hiện thành "<con vật> ẩn danh" với người lạ (cùng kiểu tên ở bảng tin); bạn bè và chính mình vẫn thấy biệt danh thật.
  let noHide = false, frCache = { t: 0, uid: "", ids: new Set() };
  const ANON = ["Tắc kè hoa", "Cú", "Sóc", "Rùa", "Cáo tuyết", "Chim gõ kiến", "Hải ly", "Cá heo", "Gấu mèo", "Nhím", "Hươu cao cổ", "Thỏ", "Vẹt", "Ốc sên"];
  const anonHash = (s) => { let h = 7; for (const c of String(s)) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h; };
  const anonName = (id) => ANON[anonHash(id) % ANON.length] + " ẩn danh";
  async function friendSet() {
    if (frCache.uid === user.id && Date.now() - frCache.t < 60000) return frCache.ids;
    const ids = new Set();
    try { const { data } = await sb.from("friends").select("from_id,to_id").eq("status", "accepted").or(`from_id.eq.${user.id},to_id.eq.${user.id}`); (data || []).forEach((r) => ids.add(r.from_id === user.id ? r.to_id : r.from_id)); } catch (e) {}
    frCache = { t: Date.now(), uid: user.id, ids }; return ids;
  }
  async function maskRows(rows) {
    if (!user || !rows.some((r) => r.rank_hide && r.user_id !== user.id)) return rows;
    const fr = await friendSet();
    return rows.map((r) => (r.rank_hide && r.user_id !== user.id && !fr.has(r.user_id) ? { ...r, nick: anonName(r.user_id), hidden: true } : r));
  }
  async function board(kind, raw) {
    if (!sb || !user) return { rows: [], league: 0 };
    let league = 0;
    if (kind === "week") {
      const m = await sb.from("leaderboard").select("league").eq("user_id", user.id).maybeSingle();
      league = (m.data && m.data.league) || 0;
    }
    let q = sb.from("leaderboard").select((noLook ? "user_id,nick,week,week_xp,total_xp,streak,league" : "user_id,nick,week,week_xp,total_xp,streak,league,mascot,look") + (noHide ? "" : ",rank_hide"));
    q = kind === "week" ? q.eq("week", Core.weekInfo().w).eq("league", league).order("week_xp", { ascending: false }) : q.order("total_xp", { ascending: false });
    let { data, error } = await q.limit(50);
    if (error && !noHide && /rank_hide/i.test(error.message || "")) { noHide = true; return board(kind, raw); }
    if (error && !noLook && /mascot|look|column|schema/i.test(error.message || "")) { noLook = true; return board(kind); }
    if (error) throw error;
    return { rows: raw ? data || [] : await maskRows(data || []), league };
  }
  // ---- Bạn bè: lời mời gửi theo biệt danh, hai bên đồng ý mới thấy streak của nhau ----
  async function friends() {
    const out = { friends: [], incoming: [], outgoing: [] };
    if (!sb || !user) return out;
    const { data, error } = await sb.from("friends").select("id,from_id,to_id,status").or(`from_id.eq.${user.id},to_id.eq.${user.id}`);
    if (error) throw error;
    const rows = data || [], ids = [...new Set(rows.map((r) => (r.from_id === user.id ? r.to_id : r.from_id)))], prof = {};
    if (ids.length) {
      const lb = await sb.from("leaderboard").select("user_id,nick,streak,week,week_xp,total_xp,last_day,league").in("user_id", ids);
      (lb.data || []).forEach((p) => { prof[p.user_id] = p; });
    }
    rows.forEach((r) => {
      const other = r.from_id === user.id ? r.to_id : r.from_id, p = prof[other] || {};
      const it = { rowId: r.id, id: other, nick: p.nick || "(chưa đặt biệt danh)", streak: p.streak || 0, weekXp: p.week === Core.weekInfo().w ? p.week_xp || 0 : 0, totalXp: p.total_xp || 0, league: p.league || 0, lastDay: p.last_day || "" };
      if (r.status === "accepted") out.friends.push(it); else if (r.to_id === user.id) out.incoming.push(it); else out.outgoing.push(it);
    });
    return out;
  }
  async function acceptFriend(id) { const { error } = await sb.from("friends").update({ status: "accepted" }).eq("id", id); if (error) throw error; }
  async function removeFriend(id) { const { error } = await sb.from("friends").delete().eq("id", id); if (error) throw error; }
  async function addFriend(nick) {
    nick = String(nick || "").trim();
    if (!nick) throw new Error("Hãy nhập biệt danh của bạn bè.");
    const { data, error } = await sb.from("leaderboard").select("user_id,nick").ilike("nick", nick.replace(/[%_\\]/g, "\\$&")).limit(1);
    if (error) throw error;
    if (!data || !data.length) throw new Error("Không tìm thấy biệt danh này. Bạn bè cần đăng nhập và đặt biệt danh trước.");
    const t = data[0];
    if (t.user_id === user.id) throw new Error("Đó là biệt danh của bạn.");
    const ex = await sb.from("friends").select("id,from_id,to_id,status").or(`and(from_id.eq.${user.id},to_id.eq.${t.user_id}),and(from_id.eq.${t.user_id},to_id.eq.${user.id})`).limit(1);
    if (ex.data && ex.data.length) {
      const r = ex.data[0];
      if (r.status === "accepted") throw new Error("Hai bạn đã là bạn bè.");
      if (r.to_id === user.id) { await acceptFriend(r.id); return { nick: t.nick, accepted: true }; }
      throw new Error("Bạn đã gửi lời mời rồi, hãy chờ bạn ấy chấp nhận.");
    }
    const ins = await sb.from("friends").insert({ from_id: user.id, to_id: t.user_id, status: "pending" });
    if (ins.error) throw ins.error;
    return { nick: t.nick };
  }
  async function addFriendId(id, nick) {
    need(); if (id === user.id) throw new Error("Đó là bạn.");
    const ex = await sb.from("friends").select("id,from_id,to_id,status").or(`and(from_id.eq.${user.id},to_id.eq.${id}),and(from_id.eq.${id},to_id.eq.${user.id})`).limit(1);
    if (ex.data && ex.data.length) {
      const r = ex.data[0];
      if (r.status === "accepted") throw new Error("Hai bạn đã là bạn bè.");
      if (r.to_id === user.id) { await acceptFriend(r.id); return { nick, accepted: true }; }
      throw new Error("Bạn đã gửi lời mời rồi, hãy chờ bạn ấy chấp nhận.");
    }
    const ins = await sb.from("friends").insert({ from_id: user.id, to_id: id, status: "pending" });
    if (ins.error) throw ins.error;
    return { nick };
  }
  // ---- Trang cá nhân (lời giới thiệu và linh vật cần supabase-hoso.sql, thiếu thì vẫn xem được phần còn lại) ----
  async function profile(id) {
    need();
    const lb = await sb.from("leaderboard").select("*").eq("user_id", id).maybeSingle();
    if (lb.error) throw lb.error;
    const p = lb.data || {}, out = { id, nick: p.nick || "", bio: p.bio || "", quan: p.quan || null, mascot: p.mascot || "", look: p.look || "", coins: p.coins == null ? null : p.coins, totalXp: p.total_xp || 0, weekXp: p.week === Core.weekInfo().w ? p.week_xp || 0 : 0, streak: p.streak || 0, league: p.league || 0, lastDay: p.last_day || "", me: id === user.id, rel: { st: "none" }, posts: [], friends: 0 };
    if (!lb.data) out.missing = true;
    if (!out.me) {
      const ex = await sb.from("friends").select("id,from_id,to_id,status").or(`and(from_id.eq.${user.id},to_id.eq.${id}),and(from_id.eq.${id},to_id.eq.${user.id})`).limit(1);
      const r = ex.data && ex.data[0];
      if (r) out.rel = { rowId: r.id, st: r.status === "accepted" ? "friend" : r.to_id === user.id ? "in" : "out" };
    }
    const fc = await sb.from("friends").select("id", { count: "exact", head: true }).eq("status", "accepted").or(`from_id.eq.${id},to_id.eq.${id}`);
    out.friends = fc.count || 0;
    out.vip = out.me ? myTier() : ((await perkFlags([id])).get(id) || 0);   // bậc gói: 0 không có, 1 Hành Giả, 2 Đại Thánh
    const ps = await sb.from("posts").select("id,kind,body,created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(5);
    out.posts = ps.data || [];
    return out;
  }
  async function setBio(bio) {
    need(); const { error } = await sb.from("leaderboard").update({ bio: String(bio || "").slice(0, 80) }).eq("user_id", user.id);
    if (error) throw new Error(/bio|column|schema/i.test(error.message || "") ? "Chưa bật lời giới thiệu. Giáo viên cần chạy tệp supabase-hoso.sql một lần." : error.message);
  }
  // ---- Bảng tin và nhắn tin (cần supabase-tuongtac.sql) ----
  const need = () => { if (!sb || !user) throw new Error("Bạn cần đăng nhập."); };
  async function feed() {
    need();
    const { data, error } = await sb.from("posts").select("id,user_id,nick,kind,body,data,created_at").order("created_at", { ascending: false }).limit(40);
    if (error) throw error;
    const posts = data || [], ids = posts.map((p) => p.id), likes = {};
    if (ids.length) {
      const lk = await sb.from("post_likes").select("post_id,user_id,nick").in("post_id", ids);
      (lk.data || []).forEach((l) => { (likes[l.post_id] = likes[l.post_id] || []).push(l); });
    }
    const cms = {}; let cmOk = false;
    if (ids.length) {
      const cr = await sb.from("post_comments").select("id,post_id,user_id,nick,body,created_at").in("post_id", ids).order("created_at", { ascending: true });
      if (!cr.error) { cmOk = true; (cr.data || []).forEach((m) => { (cms[m.post_id] = cms[m.post_id] || []).push({ id: m.id, userId: m.user_id, nick: m.nick, body: m.body, at: m.created_at, mine: m.user_id === user.id }); }); }
    }
    const out = posts.map((p) => ({ id: p.id, userId: p.user_id, nick: p.nick, kind: p.kind, body: p.body, data: p.data || {}, at: p.created_at, mine: p.user_id === user.id, likes: (likes[p.id] || []).map((l) => ({ nick: l.nick, mine: l.user_id === user.id })), comments: cms[p.id] || [] }));
    out.cmOk = cmOk || !ids.length; return out;
  }
  async function post(kind, body, data) {
    need();
    if (!Core.nick()) throw new Error("Hãy đặt biệt danh trước khi đăng.");
    const { error } = await sb.from("posts").insert({ nick: Core.nick(), kind, body: String(body || "").slice(0, 300), data: data || {} });
    if (error) throw error;
  }
  async function comment(postId, body) {
    need();
    if (!Core.nick()) throw new Error("Hãy đặt biệt danh trước khi bình luận.");
    const { error } = await sb.from("post_comments").insert({ post_id: postId, nick: Core.nick(), body: String(body || "").trim().slice(0, 200) });
    if (error) throw new Error(/post_comments|exist|cache/i.test(error.message || "") ? "Chưa bật bình luận trên Supabase. Giáo viên cần chạy tệp supabase-binhluan.sql một lần." : error.message);
  }
  async function delComment(id) { need(); const { error } = await sb.from("post_comments").delete().eq("id", id); if (error) throw error; }
  async function deletePost(id) { need(); const { error } = await sb.from("posts").delete().eq("id", id); if (error) throw error; }
  async function like(id, on) {
    need();
    const r = on ? await sb.from("post_likes").insert({ post_id: id, nick: Core.nick() || "Ẩn danh" }) : await sb.from("post_likes").delete().eq("post_id", id).eq("user_id", user.id);
    if (r.error) throw r.error;
  }
  // Danh sách trò chuyện: mọi bạn bè, kèm tin cuối và số tin chưa đọc
  async function threads() {
    need();
    const f = await friends();
    const { data, error } = await sb.from("messages").select("id,from_id,to_id,kind,body,read,created_at").order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    const by = {};
    (data || []).forEach((m) => {
      const o = m.from_id === user.id ? m.to_id : m.from_id, t = (by[o] = by[o] || { last: m, unread: 0 });
      if (m.to_id === user.id && !m.read) t.unread++;
    });
    return f.friends.map((x) => ({ id: x.id, nick: x.nick, streak: x.streak, last: by[x.id] ? by[x.id].last : null, unread: by[x.id] ? by[x.id].unread : 0 }))
      .sort((a, b) => (b.last ? Date.parse(b.last.created_at) : 0) - (a.last ? Date.parse(a.last.created_at) : 0));
  }
  async function chat(other) {
    need();
    const { data, error } = await sb.from("messages").select("id,from_id,to_id,kind,body,claimed,read,created_at")
      .or(`and(from_id.eq.${user.id},to_id.eq.${other}),and(from_id.eq.${other},to_id.eq.${user.id})`).order("created_at", { ascending: true }).limit(150);
    if (error) throw error;
    return (data || []).map((m) => ({ id: m.id, mine: m.from_id === user.id, kind: m.kind, body: m.body, claimed: m.claimed, at: m.created_at }));
  }
  async function markRead(other) { if (!sb || !user) return; await sb.from("messages").update({ read: true }).eq("from_id", other).eq("to_id", user.id).eq("read", false); }
  async function send(other, body, kind) {
    need();
    const { error } = await sb.from("messages").insert({ to_id: other, kind: kind || "text", body: String(body || "").slice(0, 500) });
    if (error) throw error;
  }
  async function giftedToday(other) {
    need();
    const since = new Date(Date.now() - 864e5).toISOString();
    const { data } = await sb.from("messages").select("id").eq("from_id", user.id).eq("to_id", other).eq("kind", "gift").gte("created_at", since).limit(1);
    return !!(data && data.length);
  }
  // Nhận quà: chỉ thành công một lần cho mỗi món quà
  async function claimGift(id) {
    need();
    const { data, error } = await sb.from("messages").update({ claimed: true }).eq("id", id).eq("to_id", user.id).eq("claimed", false).select("id");
    if (error) throw error;
    return !!(data && data.length);
  }
  async function unread() {
    if (!sb || !user) return 0;
    const { count } = await sb.from("messages").select("id", { count: "exact", head: true }).eq("to_id", user.id).eq("read", false);
    return count || 0;
  }
  // ---- Phòng chơi cùng nhau (cần supabase-phong.sql). Mọi thao tác ghi đi qua hàm trên máy chủ ----
  const rpc = async (fn, args) => { need(); const { data, error } = await sb.rpc(fn, args); if (error) throw error; return data; };
  const CODE_CH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const newCode = () => Array.from({ length: 6 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join("");
  const rm = {
    local: false,
    uid: () => (user ? user.id : ""),
    async create(o) {
      for (let t = 0; t < 5; t++) {
        try { return await rpc("create_room", { p_id: newCode(), p_game: o.game, p_config: o.config, p_max: o.max, p_pass: o.pass || "", p_nick: Core.nick() || "Người chơi" }); }
        catch (e) { if (!/duplicate|unique|23505/i.test(String(e.message || e.code))) throw e; }
      }
      throw new Error("Không tạo được mã phòng, hãy thử lại.");
    },
    join: (id, pass) => rpc("join_room", { p_id: id, p_pass: pass || "", p_nick: Core.nick() || "Người chơi" }),
    leave: (id) => rpc("leave_room", { p_id: id }),
    kick: (id, uid) => rpc("kick_player", { p_id: id, p_uid: uid }),
    update: (id, game, config, max) => rpc("update_room", { p_id: id, p_game: game, p_config: config, p_max: max }),
    setData: (id, data) => rpc("set_my_data", { p_id: id, p_data: data }),
    cas: (id, version, state, status) => rpc("room_cas", { p_id: id, p_version: version, p_state: state, p_status: status || null }),
    async get(id) {
      need(); id = String(id || "").toUpperCase();
      const a = await sb.from("rooms").select("*").eq("id", id).maybeSingle(); if (a.error) throw a.error;
      if (!a.data) return null;
      const p = await sb.from("room_players").select("user_id,nick,data,joined_at").eq("room_id", id).order("joined_at", { ascending: true });
      return { room: a.data, players: p.data || [], me: user.id };
    },
    // Theo dõi phòng: Realtime nếu có, cộng thêm kiểm tra định kỳ để không bị lỡ. Trả về hàm dừng.
    watch(id, cb) {
      let stop = false, busy = false, ch = null;
      const pull = async () => { if (stop || busy) return; busy = true; try { const s = await rm.get(id); if (!stop) cb(s); } catch (e) { if (!stop) cb(null, e); } busy = false; };
      try { ch = sb.channel("room-" + id).on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `id=eq.${id}` }, pull).on("postgres_changes", { event: "*", schema: "public", table: "room_players", filter: `room_id=eq.${id}` }, pull).subscribe(); } catch (e) {}
      const iv = setInterval(pull, 2000); pull();
      return () => { stop = true; clearInterval(iv); try { if (ch) sb.removeChannel(ch); } catch (e) {} };
    },
    // Sảnh chờ: các phòng đang chờ người chơi (bỏ phòng chủ phòng chọn ẩn, phòng bỏ quên quá 40 phút)
    async list() {
      need(); const since = new Date(Date.now() - 40 * 60000).toISOString();
      const { data, error } = await sb.from("rooms").select("id,host_id,host_nick,game,config,max_players,has_pass,n_players,updated_at").eq("status", "lobby").gte("updated_at", since).order("updated_at", { ascending: false }).limit(40);
      if (error) throw error;
      return (data || []).filter((r) => !(r.config && r.config.hidden));
    },
    async invites() {
      need(); const since = new Date(Date.now() - 30 * 60000).toISOString();
      const { data, error } = await sb.from("messages").select("id,from_id,body,created_at").eq("to_id", user.id).eq("kind", "invite").gte("created_at", since).order("created_at", { ascending: false }).limit(6);
      if (error) throw error; return data || [];
    },
    async invite(friendId, roomId, pass) { await send(friendId, JSON.stringify({ id: roomId, pass: pass || "" }), "invite"); },
  };  async function sync() {
    if (!user || busy) return;
    busy = true; msg = "Đang đồng bộ…"; notify();
    try { await pull(); await loadPerk(); await applyQuanEdits(); if (!Core.nick() && user.user_metadata && user.user_metadata.nick) Core.setNick(user.user_metadata.nick); await push(); await pushRank().catch(() => {}); msg = "Đã đồng bộ lúc " + new Date().toLocaleTimeString("vi-VN"); }
    catch (e) { msg = "Đồng bộ lỗi: " + errText(e); }
    busy = false; notify();
  }
  // Tự đẩy lên sau mỗi lần lưu (gộp các lần lưu liên tiếp trong 3 giây).
  Core.onSave(() => {
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(() => { push().then(() => pushRank().catch(() => {})).then(() => { msg = "Đã lưu lên đám mây"; notify(); }).catch((e) => { msg = "Chưa lưu được: " + errText(e); notify(); }); }, 3000);
  });

  // Cấu hình "bạn máy" dùng chung cho mọi người (bảng app_settings, khoá "bots"); có bộ nhớ đệm, bảng chưa có hoặc mất mạng thì dùng bản đệm/config.js
  const BOTS_KEY = "tk-bots-cfg", BOTS_DEF = Object.assign({ on: true, xp: 1, fixed: false }, window.BOTS_CFG || {});
  const applyBots = (c) => {
    const o = Object.assign({}, BOTS_DEF);
    if (c && typeof c === "object") { if (typeof c.on === "boolean") o.on = c.on; if (c.xp != null && isFinite(+c.xp)) o.xp = Math.min(1.5, Math.max(0, +c.xp)); if (typeof c.fixed === "boolean") o.fixed = c.fixed; }
    return (window.BOTS_CFG = o);
  };
  try { applyBots(JSON.parse(localStorage.getItem(BOTS_KEY) || "null")); } catch (e) {}
  async function loadBots() {
    if (!sb) return;
    try {
      const { data, error } = await sb.from("app_settings").select("value").eq("key", "bots").maybeSingle();
      if (error || !data) return;
      applyBots(data.value); try { localStorage.setItem(BOTS_KEY, JSON.stringify(data.value)); } catch (e) {}
      notify();
    } catch (e) {}
  }
  async function setBots(c) {
    need();
    const v = { on: !!c.on, xp: Math.round(Math.min(1.5, Math.max(0, +c.xp || 0)) * 100) / 100, fixed: !!c.fixed };
    const { error } = await sb.from("app_settings").upsert({ key: "bots", value: v, updated_at: new Date().toISOString() });
    if (error) throw new Error(/app_settings|relation|schema|row-level|policy/i.test(error.message || "") ? "Chưa chạy supabase-bots.sql trên Supabase (hoặc bạn không phải chủ)." : errText(error));
    applyBots(v); try { localStorage.setItem(BOTS_KEY, JSON.stringify(v)); } catch (e) {}
    notify(); return v;
  }

  async function init() {
    if (!configured) return;
    if (!window.supabase && !(await loadLib())) { msg = "Không tải được thư viện đăng nhập. Hãy kiểm tra mạng rồi tải lại trang."; notify(); return; }
    if (msg.indexOf("Không tải được thư viện") === 0) msg = "";
    sb = window.supabase.createClient(cfg.url, cfg.anonKey);
    loadBots();
    try {
      const { data } = await sb.auth.getSession();
      user = data.session ? data.session.user : null;
    } catch (e) { msg = errText(e); }
    // Không gọi tiếp hàm của Supabase ngay trong lúc nó đang báo sự kiện (dễ bị kẹt, đăng nhập xong mà web không vào): hoãn sang lượt sau
    sb.auth.onAuthStateChange((evt, session) => { user = session ? session.user : null; if (evt === "PASSWORD_RECOVERY") recovering = true; setTimeout(notify, 0); });
    notify();
    if (user) sync();
  }

  async function signIn(email, password) {
    msg = ""; busy = true; notify();
    try {
      if (!sb) { await init(); if (!sb) throw new Error(msg || "Chưa kết nối được máy chủ đăng nhập, hãy tải lại trang."); }
      // Nếu Supabase trả lời chậm hoặc bị kẹt, sau 10 giây tự kiểm tra phiên đã lưu để vẫn vào được mà không cần tải lại trang
      const guard = setTimeout(async () => { try { const { data } = await sb.auth.getSession(); if (data && data.session && !user) { user = data.session.user; busy = false; msg = ""; notify(); sync(); } } catch (e) {} }, 10000);
      let res; try { res = await sb.auth.signInWithPassword({ email, password }); } finally { clearTimeout(guard); }
      if (res.error) throw res.error;
      user = (res.data && res.data.session ? res.data.session : (await sb.auth.getSession()).data.session).user;
      busy = false; msg = ""; notify(); sync();
    } catch (e) { busy = false; msg = errText(e); notify(); }
  }
  async function signUp(email, password, nick, birth) {
    msg = ""; busy = true; notify();
    try {
      if (nick) Core.setNick(nick);
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { nick: nick || "", birth: birth || "" } } });
      if (error) throw error;
      let session = data.session;
      // Máy chủ bắt xác nhận email: thử đăng nhập luôn (nếu không cần xác nhận thì vào được ngay)
      if (!session) { const si = await sb.auth.signInWithPassword({ email, password }); if (!si.error && si.data && si.data.session) session = si.data.session; }
      if (session) { user = session.user; busy = false; msg = ""; notify(); sync(); return { ok: true }; }   // đồng bộ chạy nền, không bắt người dùng chờ
      busy = false; msg = "Đã tạo tài khoản. Máy chủ cần xác nhận email: hãy mở email (cả Thư rác) bấm vào liên kết xác nhận, rồi quay lại bấm Đăng nhập."; notify(); return { ok: false };
    } catch (e) { busy = false; msg = errText(e); notify(); return { ok: false }; }
  }  // Ngày sinh (YYYY-MM-DD) lưu trong thông tin tài khoản, chỉ chủ ứng dụng xem được để thống kê độ tuổi
  const birthOf = () => (user && user.user_metadata && user.user_metadata.birth) || "";
  async function setBirth(b) { const { error } = await sb.auth.updateUser({ data: { birth: b } }); if (error) throw error; const { data } = await sb.auth.getSession(); if (data && data.session) user = data.session.user; notify(); }
  // Đặt biệt danh (kiểm tra độ dài và không trùng với người khác); ném lỗi nếu không hợp lệ
  // Quy tắc biệt danh mới (2026-11-28). Chỉ áp dụng khi đặt hoặc đổi; ai đang có biệt danh cũ không hợp quy tắc vẫn giữ nguyên.
  const cleanNick = (n) => String(n || "").normalize("NFC").replace(/\s+/g, " ").trim();
  function nickProblem(n) {
    n = cleanNick(n);
    if (n.length < 2 || n.length > 16) return "Biệt danh cần từ 2 đến 16 ký tự.";
    if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} _.\-]*$/u.test(n)) return "Chỉ dùng chữ (có dấu hay chữ Hán đều được), số, dấu cách và _ . -, bắt đầu bằng chữ hoặc số.";
    if (!/\p{L}/u.test(n)) return "Biệt danh cần có ít nhất một chữ cái.";
    if (/ẩn danh$/iu.test(n)) return "Biệt danh không được kết thúc bằng \"ẩn danh\" (dễ nhầm với người đang ẩn tên).";
    return "";
  }
  async function trySetNick(nick) {
    nick = cleanNick(nick);
    const bad = nickProblem(nick); if (bad) throw new Error(bad);
    if (configured && user && (await nickTaken(nick))) throw new Error("Biệt danh này đã có người dùng, hãy chọn biệt danh khác.");
    Core.setNick(nick);
  }
  async function changeNick(nick) {
    msg = ""; busy = true; notify();
    try {
      await trySetNick(nick);
      await sb.auth.updateUser({ data: { nick: Core.nick() } });
      await pushRank();
      msg = "Đã đổi biệt danh.";
    } catch (e) { msg = errText(e); }
    busy = false; notify();
  }
  async function changePassword(password) {
    msg = ""; busy = true; notify();
    try {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw error;
      msg = "Đã đổi mật khẩu.";
    } catch (e) { msg = errText(e); }
    busy = false; notify();
  }
  async function resendConfirm(email) {
    msg = ""; busy = true; notify();
    try { const { error } = await sb.auth.resend({ type: "signup", email }); if (error) throw error; msg = "Đã gửi lại email xác nhận. Hãy kiểm tra hộp thư (cả Thư rác)."; }
    catch (e) { msg = errText(e); }
    busy = false; notify();
  }
  async function resetPassword(email) {
    msg = ""; busy = true; notify();
    try {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (error) throw error;
      msg = "Đã gửi email đặt lại mật khẩu. Hãy mở email và bấm vào liên kết (kiểm tra cả thư rác).";
    } catch (e) { msg = errText(e); }
    busy = false; notify();
  }
  async function setNewPassword(password) {
    msg = ""; busy = true; notify();
    try {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw error;
      recovering = false; msg = "Đã đổi mật khẩu thành công.";
      busy = false; await sync();
    } catch (e) { busy = false; msg = errText(e); notify(); }
  }
  // ---- Đặc quyền tài khoản (cần supabase-dacquyen.sql): "owner" = chủ ứng dụng, "vip" = mở khoá mọi đồ trang trí ----
  let perk = "", perkExp = "", ownerOn = true;
  try { ownerOn = localStorage.getItem("tdgame.ownerOn") !== "0"; } catch (e) {}
  const isOwnerMail = () => !!(user && user.email && window.OWNER_EMAIL && String(user.email).toLowerCase() === String(window.OWNER_EMAIL).toLowerCase());
  async function loadPerk() {
    perk = ""; perkExp = ""; if (!sb || !user) return;
    try {
      const { data } = await sb.from("perks").select("role,expires_at").eq("user_id", user.id).maybeSingle();
      if (data && data.role && !(data.expires_at && Date.parse(data.expires_at) <= Date.now())) { perk = data.role; perkExp = data.expires_at || ""; }
    } catch (e) {}
    if (!perk && isOwnerMail()) perk = "owner";   // dự phòng: nhận ra chủ qua email khi chưa chạy SQL đặc quyền
  }
  const perkErr = (e) => { const m = String((e && e.message) || e); return /chi_chu_app/.test(m) ? "Chỉ chủ ứng dụng mới làm được việc này." : /khong_tim_thay/.test(m) ? "Không tìm thấy biệt danh này (bạn ấy cần đăng nhập và đặt biệt danh trước)." : /khong_tu_thu_hoi/.test(m) ? "Bạn không thể tự thu hồi quyền của mình." : /perks|grant_perk|list_perks/.test(m) ? "Chưa bật đặc quyền. Bạn cần chạy tệp supabase-dacquyen.sql một lần." : m; };
  // Giới hạn lượt ôn tập theo tài khoản (cần supabase-gioihan.sql). Lỗi thì ném ra để phía app dùng đếm trên máy.
  async function consumePlay() { const r = await rpc("consume_play", { p_as_free: !!(perk === "owner" && !ownerOn) }); const row = Array.isArray(r) ? r[0] : r; return { ok: !!(row && row.ok), used: (row && row.used) || 0 }; }
  async function playsToday() { const r = await rpc("plays_today", {}); return typeof r === "number" ? r : Array.isArray(r) ? +r[0] || 0 : +r || 0; }
  // Yêu cầu VIP (cần supabase-chu.sql): học sinh báo đã chuyển khoản, chủ nhận thông báo rồi cấp VIP
  const reqErr = (e) => { const m = String((e && e.message) || e); return /vip_requests|exist|cache/i.test(m) ? "Chưa bật yêu cầu VIP. Chủ ứng dụng cần chạy tệp supabase-chu.sql một lần." : m; };
  async function requestVip(plan, amount, days) {
    need(); if (!Core.nick()) throw new Error("Hãy đặt biệt danh trước (tab Cá nhân) để chủ biết cấp VIP cho ai.");
    const { error } = await sb.from("vip_requests").insert({ nick: Core.nick(), plan: String(plan || ""), amount: amount || 0, days: days || 30 });
    if (error) throw new Error(reqErr(error));
  }
  async function ownerRequests(status) {
    need(); const { data, error } = await sb.from("vip_requests").select("id,user_id,nick,plan,amount,days,status,created_at").eq("status", status || "new").order("created_at", { ascending: false }).limit(50);
    if (error) throw new Error(reqErr(error)); return data || [];
  }
  async function resolveRequest(id, status) { need(); const { error } = await sb.from("vip_requests").update({ status }).eq("id", id); if (error) throw new Error(reqErr(error)); }
  // Tặng quà cho người dùng thử (cần supabase-chu.sql): vàng, lượt luyện thêm, ngày VIP
  // role: "vip" = gói Hành Giả (bậc 1), "vip2" = gói Đại Thánh (bậc 2, cần chạy supabase-goi.sql)
  const tierOf = (r) => (r === "owner" || r === "admin" || r === "vip2" ? 2 : r === "vip" ? 1 : 0);
  // Web miễn phí hoàn toàn: ai cũng được tính bậc cao nhất (mở hết đồ và tính năng). Muốn bán gói lại thì trả về tierOf(...) như cũ và bật FREEMIUM.on.
  const myTier = () => 2;
  async function grantPerkId(id, days, role) { try { return await rpc("grant_perk_id", Object.assign({ p_user: id, p_days: days == null ? 30 : days }, role === "vip2" || role === "none" ? { p_role: role } : {})); } catch (e) { throw new Error(/grant_perk_id|function/.test(String(e.message)) ? "Chưa cập nhật SQL. Bạn cần chạy lại tệp supabase-chu.sql." : perkErr(e)); } }
  async function nickTaken(nick) { try { const r = await rpc("nick_taken", { p_nick: nick }); return r === true; } catch (e) { return false; } }
  // Kiểm tra lại quyền (VIP) từ máy chủ; chỉ báo thay đổi khi quyền đổi, dùng để học sinh nhận VIP mà không cần tải lại trang
  async function checkPerk() { const old = perk; await loadPerk(); if (perk !== old) notify(); return perk; }
  // Tìm tài khoản theo email (chỉ chủ) và tặng quà theo mã tài khoản: tránh nhầm khi trùng biệt danh. Cần chạy supabase-goi.sql.
  const needGoi = (e) => new Error(/owner_find_user|owner_give_id|function/.test(String((e && e.message) || e)) ? "Chưa cập nhật SQL. Bạn cần chạy tệp supabase-goi.sql một lần." : perkErr(e));
  async function ownerFindUser(email) { try { const r = await rpc("owner_find_user", { p_email: String(email || "").trim() }); const row = Array.isArray(r) ? r[0] : r; return row && row.user_id ? row : null; } catch (e) { throw needGoi(e); } }
  async function ownerGiveId(uid, gold, plays, vipDays, note, role) { try { return await rpc("owner_give_id", Object.assign({ p_user: uid, p_gold: gold || 0, p_plays: plays || 0, p_vip_days: vipDays || 0, p_note: note || "" }, role === "vip2" ? { p_vip_role: "vip2" } : {})); } catch (e) { throw needGoi(e); } }  async function ownerGive(nick, gold, plays, vipDays, note, role) { try { return await rpc("owner_give", Object.assign({ p_nick: nick, p_gold: gold || 0, p_plays: plays || 0, p_vip_days: vipDays || 0, p_note: note || "" }, role === "vip2" ? { p_vip_role: "vip2" } : {})); } catch (e) { throw new Error(/owner_give|function/.test(String(e.message)) ? "Chưa bật tặng quà. Bạn cần chạy lại tệp supabase-chu.sql." : perkErr(e)); } }
  // ---- Trung tâm thông báo: gom lời mời, tin nhắn chưa đọc, quà bạn bè và thư từ chủ trong một lần hỏi ----
  let mailOk = null;   // null: chưa biết, false: chưa chạy supabase-hom-thu.sql
  async function inboxData() {
    const out = { incoming: [], unread: [], gifts: [], mail: null };
    if (!sb || !user) return out;
    out.incoming = (await friends()).incoming;
    const { data } = await sb.from("messages").select("id,from_id,kind,body,claimed,read,created_at").eq("to_id", user.id).or("read.eq.false,and(kind.eq.gift,claimed.eq.false)").order("created_at", { ascending: false }).limit(60);
    const rows = data || [], ids = [...new Set(rows.map((r) => r.from_id))], nick = {};
    if (ids.length) { const lb = await sb.from("leaderboard").select("user_id,nick").in("user_id", ids); (lb.data || []).forEach((p) => { nick[p.user_id] = p.nick; }); }
    rows.forEach((r) => {
      const n = nick[r.from_id] || "một người bạn";
      if (r.read === false) out.unread.push({ from: r.from_id, nick: n, kind: r.kind, body: r.body });
      if (r.kind === "gift" && r.claimed === false) out.gifts.push({ id: r.id, nick: n, at: r.created_at });
    });
    if (mailOk !== false) {
      try { const m = await rpc("mail_list", {}); out.mail = Array.isArray(m) ? m : []; mailOk = true; }
      catch (e) { if (/mail_list|function|schema cache/i.test(String((e && e.message) || e))) mailOk = false; }
    }
    return out;
  }
  async function mailClaim(id) { const r = await rpc("mail_claim", { p_id: id }); return Array.isArray(r) ? +(r[0] && (r[0].gold != null ? r[0].gold : r[0])) || 0 : +r || 0; }
  const mailEnabled = () => mailOk === true;
  // ---- Phiếu điều chỉnh của chủ (thu hồi vàng/XP, hạ XP hàng loạt). Cần supabase-thu-hoi.sql ----
  let adjOk = null;
  async function adjPending() { if (adjOk === false || !sb || !user) return []; try { const r = await rpc("adj_pending", {}); adjOk = true; return Array.isArray(r) ? r : []; } catch (e) { if (/adj_pending|function|schema cache/i.test(String((e && e.message) || e))) adjOk = false; return []; } }
  async function adjAck(ids) { if (ids && ids.length) try { await rpc("adj_ack", { p_ids: ids }); } catch (e) {} }
  const needThuHoi = (e) => new Error(/owner_adjust|owner_cap_xp|function/.test(String((e && e.message) || e)) ? "Chưa cập nhật SQL. Bạn cần chạy tệp supabase-thu-hoi.sql một lần." : errText(e));
  async function ownerAdjust(uid, gold, xp, note) { try { return await rpc("owner_adjust", { p_user: uid, p_gold: gold || 0, p_xp: xp || 0, p_note: note || "" }); } catch (e) { throw needThuHoi(e); } }
  async function ownerCapXp(cap, note) { try { return await rpc("owner_cap_xp", { p_cap: cap, p_note: note || "" }); } catch (e) { throw needThuHoi(e); } }  // Chủ ứng dụng chỉnh cấp / vàng quán của một người: máy chủ kiểm tra quyền chủ, người đó nhận chỉnh sửa ở lần đồng bộ kế tiếp
  const needQuan = (e) => new Error(/owner_quan_set|quan_edit_claim|function|quan_edits/i.test(String((e && e.message) || e)) ? "Chưa cập nhật SQL. Bạn cần chạy tệp supabase-quan.sql một lần." : perkErr(e));
  async function ownerQuanSet(uid, lv, gold) { try { return await rpc("owner_quan_set", { p_user: uid, p_lv: lv == null ? null : Math.round(lv), p_gold: gold == null ? null : Math.round(gold) }); } catch (e) { throw needQuan(e); } }
  async function applyQuanEdits() { try { const r = await rpc("quan_edit_claim", {}); if (Array.isArray(r) && r.length && window.Quan && Quan.adminApply) { Quan.adminApply(r); Core.save(); } } catch (e) {} }
  async function claimGifts() { try { const r = await rpc("claim_gifts", {}); return Array.isArray(r) ? r : []; } catch (e) { return []; } }
  async function ownerRoutes() { try { const r = await sb.from("leaderboard").select("user_id,route"); const m = {}; (r.data || []).forEach((x) => { m[x.user_id] = x.route || ""; }); return m; } catch (e) { return {}; } }
  async function ownerUsers() { try { return (await rpc("owner_list_users", {})) || []; } catch (e) { throw new Error(/owner_list_users|function/.test(String(e.message)) ? "Chưa bật danh sách tài khoản. Bạn cần chạy tệp supabase-chu.sql một lần." : perkErr(e)); } }
  async function ownerSetPlayer(nick, week, total, league) { try { return await rpc("owner_set_player", { p_nick: nick, p_week_xp: week, p_total_xp: total, p_league: league }); } catch (e) { throw new Error(/owner_set_player|function/.test(String(e.message)) ? "Chưa bật quyền chủ nâng cao. Bạn cần chạy tệp supabase-chu.sql một lần." : perkErr(e)); } }
  function setOwnerOn(b) { ownerOn = !!b; try { localStorage.setItem("tdgame.ownerOn", b ? "1" : "0"); } catch (e) {} notify(); }
  async function grantPerk(nick, role, days) { try { return await rpc("grant_perk", { p_nick: nick, p_role: role, p_days: days || null }); } catch (e) { throw new Error(perkErr(e)); } }
  async function listPerks() { try { return await rpc("list_perks", {}); } catch (e) { throw new Error(perkErr(e)); } }
  // Trả về Map: mã tài khoản -> bậc gói (1 Hành Giả, 2 Đại Thánh). Dùng được như Set (có .has). SQL cũ chỉ trả mã thì coi là bậc 1.
  async function perkFlags(ids) { try { if (!sb || !user || !ids || !ids.length) return new Map(); const rows = await rpc("perk_flags", { p_ids: [...new Set(ids)] }); return new Map((rows || []).map((r) => [r.user_id, tierOf(r.role) || 1])); } catch (e) { return new Map(); } }
  async function refreshPerk() { await loadPerk(); notify(); }
  async function signOut() {
    try { await sb.auth.signOut(); } catch (e) {}
    user = null; perk = ""; msg = "Đã đăng xuất. Tiến độ vẫn còn trên máy này."; notify();
  }

  // ---- Bảng tin hoạt động ở sảnh (cần supabase-hoat-dong.sql; chưa chạy thì im lặng, không báo lỗi) ----
  let noAct = false, lastAct = 0, noFeed = false;
  async function logActivity(kind) {
    if (!sb || !user || Date.now() - lastAct < 20000) return;
    lastAct = Date.now();
    // Bảng tin mới (supabase-bang-tin.sql): mỗi bài học xong ghi một dòng; chưa chạy file đó thì dùng cách cũ
    if (!noFeed) { try { const { error } = await sb.rpc("feed_log", { p_kind: kind || "lesson" }); if (!error) return; if (/feed_log|function|schema/i.test(error.message || "")) noFeed = true; } catch (e) {} }
    if (noAct) return;
    try { const { error } = await sb.rpc("log_activity", { p_kind: kind || "lesson" }); if (error && /log_activity|function|schema/i.test(error.message || "")) noAct = true; } catch (e) {}
  }
  async function activity(scope) {
    if (!sb || !user) return { rows: [], off: false };
    if (!noFeed) {
      try { const { data, error } = await sb.rpc("feed_recent", { p_limit: 30 });
        if (!error && data && data.length) return { rows: data, off: false };
        if (error && /feed_recent|function|schema/i.test(error.message || "")) noFeed = true;
      } catch (e) {}
    }
    if (noAct) return { rows: await recentLearners(scope), off: false };
    try {
      const { data, error } = await sb.rpc("recent_activity", { p_scope: scope === "friends" ? "friends" : "all", p_limit: 30 });
      if (error) { if (/recent_activity|function|schema/i.test(error.message || "")) noAct = true; return { rows: [], off: noAct }; }
      if (data && data.length) return { rows: data, off: false };
      return { rows: await recentLearners(scope), off: false };
    } catch (e) { return { rows: [], off: false }; }
  }
  // Máy chủ chưa ghi hoạt động nào (2026-11-23: recent_activity trả rỗng): lấy những người vừa học gần đây từ bảng xếp hạng.
  // Tên chỉ hiện khi người đó bật "hiện biệt danh ở bảng tin" (feed_name), còn lại là con vật ẩn danh như bảng tin gốc.
  async function recentLearners(scope) {
    try {
      const fr = await sb.from("friends").select("from_id,to_id,status").or(`from_id.eq.${user.id},to_id.eq.${user.id}`);
      const rel = {}; (fr.data || []).forEach((r) => { rel[r.from_id === user.id ? r.to_id : r.from_id] = r.status === "accepted" ? "friend" : "pending"; });
      let q = sb.from("leaderboard").select("user_id,nick,feed_name,updated_at,mascot,look").not("updated_at", "is", null).order("updated_at", { ascending: false }).limit(25);
      if (scope === "friends") { const ids = Object.keys(rel).filter((k) => rel[k] === "friend").concat(user.id); q = q.in("user_id", ids); }
      const { data, error } = await q; if (error) return [];
      return (data || []).map((r) => { const me = r.user_id === user.id, show = me || r.feed_name || rel[r.user_id] === "friend";
        return { ukey: r.user_id, user_id: r.user_id, nick: show ? r.nick || "" : "", look: r.look || null, mascot: r.mascot || null, kind: "practice", created_at: r.updated_at, is_me: me, rel: rel[r.user_id] || "none" }; });
    } catch (e) { return []; }
  }
  // Đổi biệt danh ngay trên máy chủ (đẩy lên bảng xếp hạng luôn); trùng hoặc lỗi thì trả lại tên cũ.
  async function renameNick(nick) {
    need(); nick = cleanNick(nick);
    const bad = nickProblem(nick); if (bad) throw new Error(bad);
    const old = Core.nick();
    if (nick === old) return nick;
    if (old && perk !== "owner") { const nx = await nickNextAt(); if (nx && nx > Date.now()) throw new Error("Mỗi 30 ngày chỉ đổi biệt danh được 1 lần. Bạn đổi lại được từ ngày " + new Date(nx).toLocaleDateString("vi-VN") + "."); }
    if (nick.toLowerCase() !== String(old || "").toLowerCase() && (await nickTaken(nick))) throw new Error("Biệt danh này đã có người dùng, hãy chọn biệt danh khác.");
    Core.setNick(nick);
    try { await pushRank(true); } catch (e) { Core.setNick(old); throw new Error(errText(e)); }
    try { await sb.auth.updateUser({ data: { nick } }); } catch (e) {}
    return nick;
  }
  // Thời điểm được đổi tên lần tiếp theo (ms), 0 = đổi được ngay hoặc máy chủ chưa có cột nick_changed_at
  async function nickNextAt() {
    try { const { data, error } = await sb.from("leaderboard").select("nick_changed_at").eq("user_id", user.id).maybeSingle(); if (error || !data || !data.nick_changed_at) return 0; return new Date(data.nick_changed_at).getTime() + 30 * 864e5; } catch (e) { return 0; }
  }
  // Trạng thái quyền riêng tư: feed = hiện tên ở bảng tin, rank = ẨN tên ở bảng xếp hạng; noRank = máy chủ chưa có cột rank_hide
  async function privacy() {
    if (!sb || !user) return { feed: false, rank: false, noRank: false };
    let r = await sb.from("leaderboard").select("feed_name,rank_hide").eq("user_id", user.id).maybeSingle();
    if (r.error) { r = await sb.from("leaderboard").select("feed_name").eq("user_id", user.id).maybeSingle(); return { feed: !!(r.data && r.data.feed_name), rank: false, noRank: true, row: !!r.data }; }
    const nickNext = perk === "owner" || !Core.nick() ? 0 : await nickNextAt();
    return { feed: !!(r.data && r.data.feed_name), rank: !!(r.data && r.data.rank_hide), noRank: false, row: !!r.data, nickNext: nickNext > Date.now() ? nickNext : 0 };
  }
  async function setRankHide(on) {
    need();
    const { data, error } = await sb.from("leaderboard").update({ rank_hide: !!on }).eq("user_id", user.id).select("user_id");
    if (error) throw new Error(/rank_hide|column|schema/i.test(error.message || "") ? "Máy chủ chưa có tính năng này. Chủ web cần chạy tệp supabase-an-ten-xep-hang.sql một lần." : error.message);
    if (!data || !data.length) throw new Error("Bạn chưa có tên trên bảng xếp hạng. Đặt biệt danh và chơi một ải trước nhé.");
  }
  async function feedName() {
    if (!sb || !user) return false;
    try { const { data } = await sb.from("leaderboard").select("feed_name").eq("user_id", user.id).maybeSingle(); return !!(data && data.feed_name); } catch (e) { return false; }
  }
  async function setFeedName(on) {
    need(); const { error } = await sb.from("leaderboard").update({ feed_name: !!on }).eq("user_id", user.id);
    if (error) throw new Error(/feed_name|column|schema/i.test(error.message || "") ? "Chưa bật tính năng này. Giáo viên cần chạy tệp supabase-hoat-dong.sql một lần." : error.message);
  }  return {
    init, loadBots, setBots, botsCfg: () => window.BOTS_CFG, sync, pushRank, board, friends, rm, invites: () => rm.invites(), feed, post, deletePost, comment, delComment, like, threads, chat, markRead, send, giftedToday, claimGift, unread, channel: (n, o) => sb.channel(n, o), dropChannel: (ch) => sb.removeChannel(ch), addFriend, addFriendId, profile, setBio, grantPerkId, nickTaken, trySetNick, checkPerk, resendConfirm, setBirth, birthOf, ownerGive, ownerFindUser, ownerGiveId, ownerQuanSet, claimGifts, requestVip, ownerRequests, resolveRequest, ownerUsers, ownerRoutes, logActivity, activity, feedName, setFeedName, renameNick, nickProblem, nickNextAt, privacy, setRankHide, db: () => sb, consumePlay, playsToday, ownerSetPlayer, setOwnerOn, grantPerk, listPerks, refreshPerk, perkFlags, inboxData, mailClaim, mailEnabled, adjPending, adjAck, ownerAdjust, ownerCapXp, acceptFriend, removeFriend, errText, signIn, signUp, signOut, resetPassword, setNewPassword, changeNick, changePassword, clearMessage: () => { msg = ""; }, onChange: (f) => listeners.push(f),
    get sbc() { return sb; }, get configured() { return configured; }, get available() { return configured && !!window.supabase; },
    get perk() { return perk === "owner" && !ownerOn ? "" : perk; }, get tier() { return myTier(); }, tierOf, get realPerk() { return perk; }, get ownerOn() { return ownerOn; }, get perkExpires() { return perkExp; }, get user() { return user; }, get uid() { return user ? user.id : ""; }, get message() { return msg; }, get busy() { return busy; }, get recovering() { return recovering; },
  };
})();
