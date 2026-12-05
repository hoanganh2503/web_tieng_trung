// Người chơi giả lập cho bảng xếp hạng bớt vắng. Sinh cố định theo tuần và hạng (cùng tuần, cùng hạng thì ai cũng thấy cùng danh sách),
// điểm tăng dần theo ngày trong tuần, và dùng chung hàm này khi chốt thăng/rớt hạng để kết quả khớp với bảng đã thấy.
const Bots = (() => {
  const NAMES = ["Minh Anh", "Bảo Châu", "Gia Hân", "Tuấn Kiệt", "Khánh Linh", "Đức Huy", "Thảo Vy", "Quốc Bảo", "Ngọc Mai", "Hải Nam", "Phương Uyên", "Anh Thư", "Hoàng Long", "Mai Chi", "Thanh Tùng", "Yến Nhi", "Duy Khang", "Cẩm Tú", "xiaolong", "mèo_con", "Lan Hương", "Nhật Minh", "Hạ Vy", "Trọng Nghĩa"];
  const MASCOTS = ["wukong", "bajie", "tangseng", "meo", "gautruc", "tho", "cao", "ngua", "rong", "thusinh", "tieuthu", "hoathuong"];
  const byId = Object.create(null);
  const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = (seed, k) => { let x = (seed + k * 2654435761) >>> 0; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return (x % 10000) / 10000; };
  const progress = () => { const d = new Date(); return Math.min(1, ((d.getDay() + 6) % 7 + d.getHours() / 24) / 7 + 0.04); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Chỉnh trong config.js (BOTS_CFG): on = bật/tắt bạn máy, xp = hệ số nhân điểm của họ (1 = như cũ, 0.5 = một nửa)
  const cfg = () => Object.assign({ on: true, xp: 1, fixed: false }, window.BOTS_CFG || {});
  // real: các dòng người thật {week_xp, total_xp}; opts: { kind: "week" | "all", final: bool }
  function rows(weekId, league, real, opts = {}) {
    const kind = opts.kind || "week", f = opts.final ? 1 : progress(), cnt = real.length, k = Math.max(0, +cfg().xp || 0);
    const n = !cfg().on ? 0 : cnt >= 24 ? 0 : clamp(14 - cnt, 6, 12), seed = hash(kind === "week" ? weekId + "|" + league : "all");
    const order = NAMES.map((nm, i) => [rnd(seed, 200 + i), nm]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const val = (r) => (kind === "week" ? r.week_xp : r.total_xp) || 0;
    const topReal = Math.max(0, ...real.map(val));
    const base = (kind === "week" ? 700 + league * 330 : 4000) / 15;   // 2026-11-23: XP mỗi bài giảm ~15 lần nên bạn máy cũng giảm theo
    const scale = cfg().fixed ? base * (kind === "week" ? 1.6 : 2) : Math.max(base, kind === "week" ? (topReal / Math.max(f, 0.25)) * 0.85 : topReal * 0.9);
    return Array.from({ length: n }, (_, i) => {
      const id = `bot_${kind}_${weekId}_${league}_${i}`, r1 = rnd(seed, i + 1), target = scale * (kind === "week" ? 0.35 + 1.25 * Math.pow(r1, 1.1) : 0.15 + 0.95 * Math.pow(r1, 1.2));
      const pace = opts.final ? 1 : clamp(Math.max(f, 0.14) * (0.8 + 0.4 * rnd(seed, i + 40)), 0, 1);
      const o = { user_id: id, nick: order[i % order.length], bot: true, week_xp: Math.round((kind === "week" ? target * pace : rnd(seed, i + 60) * 600) * k), total_xp: Math.round((kind === "week" ? 1500 + rnd(seed, i + 80) * 9000 : target) * k), streak: 1 + Math.floor(rnd(seed, i + 90) * 35 * Math.max(f, .3)), league, mascot: MASCOTS[hash(id) % MASCOTS.length] };
      byId[id] = o; return o;
    });
  }
  // Hồ sơ giả của một bạn máy để bấm vào xem
  function profile(id) {
    const o = byId[id]; if (!o) return null; const h = hash(id), today = new Date(), last = new Date(today.getTime() - (h % 3 === 0 ? 864e5 : 0));
    const ds = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { id, nick: o.nick, bio: "", mascot: MASCOTS[h % MASCOTS.length], look: "", coins: 40 + (h % 17) * 35 + Math.round((o.total_xp || 0) / 40), totalXp: o.total_xp, weekXp: o.week_xp, streak: o.streak, league: o.league || 0, lastDay: ds(last), me: false, bot: true, rel: { st: "none" }, posts: [], friends: h % 6 };
  }
  const is = (id) => String(id || "").startsWith("bot_");
  return { rows, profile, is };
})();