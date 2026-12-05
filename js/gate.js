// Giới hạn miễn phí và quyền lợi học tập của hai gói. Người miễn phí học lý thuyết, ôn từ đến hạn, thử thách ngày... thoải mái;
// phần luyện sâu (số lượt ôn tập trong Unit mỗi ngày, một số Unit của cấp cao, đề thi thử HSK/HSKK, chế độ Tự nói) mở theo gói.
// Bậc 1 = gói Hành Giả, bậc 2 = gói Đại Thánh (chủ ứng dụng và quản trị viên được tính bậc 2). Chủ ứng dụng chỉnh trong config.js (FREEMIUM, VIP_PLANS).
const Gate = (() => {
  const DEF = {
    on: true, dailyPlays: 10, tierPlays: { 1: 30 },
    freeUnits: { 3: 6, 4: 4, 5: 2, 6: 2, 7: 0 }, unitTier: { 3: 1, 4: 1, 5: 2, 6: 2, 7: 2 },
    thiTier: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2 }, hskkTier: { so: 1, trung: 1, cao: 2 }, sayTier: 1,
    dailyGold: { 0: 20, 1: 50, 2: 100 },
  };
  const C = () => Object.assign({}, DEF, window.FREEMIUM || {}, window.VIP_OFF ? { on: false } : {});
  const tier = () => (Cloud.tier || 0);
  const vip = () => tier() >= 1;   // có gói
  // Số lượt ôn tập mỗi ngày: người miễn phí dailyPlays, Hành Giả tierPlays[1]; bậc không ghi trong tierPlays thì không giới hạn
  const limitFor = () => (tier() === 0 ? C().dailyPlays : ((C().tierPlays || {})[tier()] || Infinity));
  const limited = () => C().on && Number.isFinite(limitFor());
  const free = () => limited();   // còn bị giới hạn lượt (người miễn phí hoặc gói có tierPlays)
  // Tên gói theo bậc
  const names = () => Object.assign({ 1: "Hành Giả", 2: "Đại Thánh" }, (window.VIP_PLANS && window.VIP_PLANS.names) || {});
  const nameOf = (t) => names()[t] || "";
  const need = (t) => !C().on || tier() >= t;   // đủ bậc chưa (tắt giới hạn thì luôn đủ)
  const used = () => { const p = Core.S.ui.plays; return p && p.d === Core.dayStr() ? p.n : 0; };
  const left = () => Math.max(0, limitFor() - used());
  function count() { const d = Core.dayStr(), p = Core.S.ui.plays; Core.S.ui.plays = p && p.d === d ? { d, n: p.n + 1 } : { d, n: 1 }; Core.save(); }
  // Hộp mời nâng cấp: kind = limit | thi | say | unit; t = bậc cần có
  function sheet(kind, t, extra) {
    if (window.VIP_OFF) return;
    const pk = t >= 2 ? `gói ${nameOf(2)}` : `gói ${nameOf(1)}`;
    const TXT = {
      limit: ["Hết lượt luyện hôm nay", `Bạn đã dùng hết ${limitFor()} lượt ôn tập trong Unit hôm nay. Ngày mai lượt mới sẽ có lại. Bạn vẫn học lý thuyết, ôn từ đến hạn và làm thử thách ngày thoải mái.${tier() < 2 ? ` Gói ${nameOf(2)} luyện không giới hạn số lượt.` : ""}`],
      thi: [`Luyện thi cần ${pk}`, `${extra || "Phần luyện thi này"} cần ${pk}: đề thi thử có chấm điểm theo cấu trúc đề thật, luyện nghe, nói, đọc, viết và HSKK.`],
      say: [`Chế độ Tự nói cần ${pk}`, `Tự nói với nhân vật (không có đáp án sẵn, có chấm và gợi ý) cần ${pk}. Bạn vẫn chơi được chế độ Chọn đáp án.`],
      quota: [`Hết lượt dùng thử`, `${extra}. Nâng lên ${pk} để làm nhiều hơn. Phần còn lại bạn vẫn dùng thoải mái.`],
      unit: [`Unit này cần ${pk}`, `${extra || "Cấp này"}: người miễn phí học các Unit đầu, còn lại cần ${pk}. Bạn vẫn học thoải mái các Unit đang mở.`],
    };
    const [title, body] = TXT[kind];
    document.querySelector(".gate-bg")?.remove();
    const el = document.createElement("div"); el.className = "sheet-bg gate-bg";
    el.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${title}</b><button class="x" data-c="x" aria-label="Đóng">×</button></div><p>${body}</p><div class="row stack"><button class="primary" data-c="vip">Xem quyền lợi các gói</button><button data-c="x">Để sau</button></div></div>`;
    el.addEventListener("click", (e) => { if (e.target === el) return el.remove(); const b = e.target.closest("[data-c]"); if (!b) return; el.remove(); if (b.dataset.c === "vip") { try { AppKit.actions["vip-open"](); } catch (er) {} } });
    document.body.appendChild(el);
  }
  // Mỗi hàm trả true nếu được làm; false thì đã hiện hộp mời nâng cấp.
  // Xin một lượt ôn tập rồi chạy fn. Đã đăng nhập thì máy chủ đếm theo tài khoản (đổi máy vẫn bị giới hạn); chưa đăng nhập hoặc chưa bật SQL thì đếm trên máy.
  const setUsed = (n) => { Core.S.ui.plays = { d: Core.dayStr(), n }; Core.save(); };
  // Vào chơi chỉ kiểm tra còn lượt hay không; lượt chỉ bị trừ khi chơi xong và có kết quả (consume)
  async function run(fn) {
    if (!free()) return fn();
    if (Cloud.configured && Cloud.user) { try { setUsed(await Cloud.playsToday()); } catch (e) { /* mất mạng: dùng số đếm trên máy */ } }
    if (used() >= limitFor()) { sheet("limit", 2); return; }
    return fn();
  }
  async function consume() {
    if (!free()) return;
    if (Cloud.configured && Cloud.user) {
      try { const r = await Cloud.consumePlay(); setUsed(r.used); document.querySelectorAll(".gate-note").forEach((el) => { el.innerHTML = note(true); }); return; }
      catch (e) { /* chưa bật supabase-gioihan.sql hoặc mất mạng: đếm trên máy */ }
    }
    count();
  }
  // Đồng bộ số lượt đã dùng từ tài khoản (dùng khi mở máy mới) rồi cập nhật dòng "còn X lượt" đang hiện
  async function refresh() {
    if (!free() || !(Cloud.configured && Cloud.user)) return;
    try { const n = await Cloud.playsToday(); setUsed(n); document.querySelectorAll(".gate-note").forEach((el) => { el.innerHTML = note(true); }); } catch (e) {}
  }
  function playOk() { return true; }
  // Luyện thi: không truyền gì = vào trang chung (cần bậc thấp nhất); số = cấp HSK; "so" / "trung" / "cao" = HSKK
  // Mọi người đều vào được phần luyện thi; số đề / số bộ được làm thì theo hạn mức của gói (quota: tỉ lệ theo bậc, 1 = hết)
  const QUOTA = { 0: 1 / 3, 1: 2 / 3, 2: 1 };
  const quotaFrac = (t = tier()) => ((C().quota || QUOTA)[t] ?? 1);
  const quotaN = (total, t = tier()) => (!C().on ? total : Math.max(1, Math.min(total, Math.ceil(total * quotaFrac(t) - 1e-9))));
  const QN = { mock: "đề thi thử", set: "bộ luyện", hkmock: "đề thi thử HSKK", hkset: "bộ luyện HSKK" };
  // idx tính từ 1. Trả true nếu được làm, ngược lại hiện hộp mời nâng cấp
  function quotaOk(kind, idx, total) {
    const n = quotaN(total); if (idx <= n) return true;
    const nt = tier() === 0 ? 1 : 2, nx = quotaN(total, nt);
    sheet("quota", nt, `${QN[kind] || "Phần này"}: bạn đang dùng thử ${n}/${total}, gói ${nameOf(nt)} mở ${nx}${nx >= total ? " (đủ)" : "/" + total}`); return false;
  }
  function thiOk() { return true; }
  const sayLimit = () => { const m = C().sayDaily || { 0: 3, 1: 15 }; return m[tier()] ?? Infinity; };
  const sayUsed = () => { const p = Core.S.ui.sayN; return p && p.d === Core.dayStr() ? p.n : 0; };
  function sayOk() {
    if (!C().on || !Number.isFinite(sayLimit())) return true;
    if (sayUsed() >= sayLimit()) { sheet("quota", tier() === 0 ? 1 : 2, `Tự nói: bạn đã dùng ${sayLimit()} lượt hôm nay, gói ${nameOf(tier() === 0 ? 1 : 2)} có ${tier() === 0 ? sayLimitOf(1) : "không giới hạn"} lượt mỗi ngày`); return false; }
    return true;
  }
  // Chỉ trừ lượt Tự nói khi đã chơi xong và có kết quả
  function sayConsume() { if (!C().on || !Number.isFinite(sayLimit())) return; Core.S.ui.sayN = { d: Core.dayStr(), n: sayUsed() + 1 }; Core.save(); document.querySelectorAll(".gate-note").forEach((el) => { el.innerHTML = note(true); }); }
  const sayLimitOf = (t) => { const v = (C().sayDaily || { 0: 3, 1: 15 })[t]; return Number.isFinite(v) ? v : "không giới hạn"; };
  // Khóa Unit theo cấp: idx là số thứ tự Unit trong cấp (bắt đầu từ 0)
  function unitNeed(level, idx) { const f = C().freeUnits[level]; return f == null || idx < f ? 0 : (C().unitTier[level] || 1); }
  const unitLocked = (level, idx) => !need(unitNeed(level, idx));
  function unitOk(level, idx, label) { const t = unitNeed(level, idx); if (need(t)) return true; sheet("unit", t, label || `HSK ${level}`); return false; }
  // Thanh "lượt ôn tập hôm nay": người bị giới hạn thấy còn X/Y kèm thanh cạn dần; người không giới hạn (gói Đại Thánh, chủ) thấy số lượt đã dùng và dòng "không giới hạn"
  const noteHtml = () => {
    const sl = sayLimit(), st = Number.isFinite(sl) ? ` Tự nói còn <b>${Math.max(0, sl - sayUsed())}/${sl}</b>.` : "";
    if (!free()) return `Hôm nay bạn đã ôn <b>${used()}</b> lượt trong Unit. Gói của bạn <b>không giới hạn</b> lượt ôn tập.${st}`;
    const pct = Math.max(0, Math.min(100, Math.round((left() / limitFor()) * 100)));
    return `Hôm nay còn <b>${left()}/${limitFor()}</b> lượt ôn tập.${st}${tier() < 2 ? ` Gói ${nameOf(2)} luyện không giới hạn.` : ""}<span class="gbar"><i style="width:${pct}%"></i></span>`;
  };
  const note = (inner) => (!C().on ? "" : inner ? noteHtml() : `<p class="note gate-note">${noteHtml()}</p>`);
  const dailyGold = () => (C().dailyGold || DEF.dailyGold)[tier()] || 0;
  return { run, consume, sayConsume, refresh, playOk, thiOk, sayOk, quotaOk, quotaN, sayLimitOf, unitOk, unitLocked, unitNeed, note, free, left, tier, nameOf, names, need, dailyGold, cfg: C };
})();
