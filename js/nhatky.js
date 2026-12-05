// Nhật ký học tập: hồ sơ ngắn, phút học theo tuần (xem được cả các tuần trước), lịch chuỗi theo tháng, vài con số tổng.
// Dữ liệu: Core.S.ui.slog (ngày -> giây học, do bộ đếm trong js/pastel.js ghi) và Core.S.days (ngày có học). Mở bằng action "st-nk".
const NhatKy = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const U = () => Core.S.ui;
  const ds = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const DN = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"], p2 = (n) => String(n).padStart(2, "0");
  let wOff = 0, mOff = 0, goalOpen = false;   // wOff, mOff: số tuần / tháng lùi về trước (0 = hiện tại)
  const goalMin = () => U().goalMin || 45;
  const monday = (off) => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7) - 7 * off); };
  const secOf = (k) => { const log = U().slog || {}, st = U().study || {}; return Math.max(log[k] || 0, st.day === k ? st.sec || 0 : 0); };

  function week() {
    const mon = monday(wOff), now = new Date(), tk = ds(now);
    return DN.map((n, i) => { const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i), k = ds(d); return { n, k, d, today: k === tk, future: d > now && k !== tk, sec: secOf(k) }; });
  }
  function weekLabel() {
    const m = monday(wOff), e = new Date(m.getFullYear(), m.getMonth(), m.getDate() + 6), f = (d) => `${p2(d.getDate())}/${p2(d.getMonth() + 1)}`;
    return wOff === 0 ? "Tuần này" : wOff === 1 ? "Tuần trước" : `${f(m)} – ${f(e)}`;
  }
  function chart(w) {
    const g = goalMin(), mx = Math.max(g, ...w.map((x) => Math.round(x.sec / 60)), 1), H = 110;
    return `<div class="pfxchart" style="--h:${H}px"><i class="pfxgoal" style="bottom:${Math.round((g / mx) * H) + 24}px"></i>${w.map((x) => { const m = Math.round(x.sec / 60); return `<div class="pfxcol ${x.today ? "today" : ""} ${x.future ? "fut" : ""}"><small>${m ? m : ""}</small><span class="pfxbar ${m >= g ? "ok" : ""}" style="height:${Math.max(m ? 6 : 3, Math.round((m / mx) * H))}px"></span><b>${x.today ? "Nay" : x.n}</b></div>`; }).join("")}</div>`;
  }
  function calendar() {
    const now = new Date(), first = new Date(now.getFullYear(), now.getMonth() - mOff, 1), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, tk = ds(now), S = Core.S;
    let cells = DN.map((n) => `<span class="nkh">${n}</span>`).join("") + `<span></span>`.repeat(lead), n = 0;
    for (let i = 1; i <= days; i++) { const k = `${first.getFullYear()}-${p2(first.getMonth() + 1)}-${p2(i)}`, on = !!(S.days || {})[k]; if (on) n++; cells += `<span class="nkd ${on ? "on" : ""} ${k === tk ? "now" : ""}" title="${k}">${i}</span>`; }
    return { html: `<div class="nkcal">${cells}</div>`, n, label: `Tháng ${first.getMonth() + 1}/${first.getFullYear()}` };
  }
  function allTime() {
    const log = U().slog || {}, ks = Object.keys(log); let best = 0, tot = 0; ks.forEach((k) => { const s = secOf(k); tot += s; if (s > best) best = s; });
    return { totMin: Math.round(tot / 60), bestMin: Math.round(best / 60), dayN: Object.keys(Core.S.days || {}).length };
  }

  // Kho từ: số từ đã gặp, đã thuộc (ôn đúng nhiều lần), đang học, đến hạn ôn; kèm vài từ hay nhầm để bấm nghe lại
  function words() {
    const mem = Core.S.mem || {}, all = Object.values(mem), seen = all.length, done = all.filter((m) => m.b >= 4).length;
    let due = 0; try { due = Core.dueCount(); } catch (e) {}
    let miss = []; try { miss = Core.mistakeWords(8); } catch (e) {}
    const learn = Math.max(0, seen - done), pct = (n) => (seen ? Math.round((n / seen) * 100) : 0);
    const bar = seen ? `<div class="nkstack"><i class="k1" style="width:${pct(done)}%"></i><i class="k2" style="width:${pct(learn)}%"></i></div>` : "";
    const chips = miss.length ? `<div class="nkmiss">${miss.map((w) => `<button type="button" class="nkw" data-act="speak" data-v="${esc(w.z)}" title="${esc(w.v || "")}"><b>${esc(w.z)}</b><small>${esc(w.p || "")}</small></button>`).join("")}</div>` : `<p class="note">Chưa có từ nào hay sai. Cứ học tiếp, từ nào bạn trả lời sai sẽ hiện ở đây để ôn lại.</p>`;
    return `<section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${ic("book-open")}</span><h2>Kho từ của bạn</h2></header>
      <div class="nkbig"><div><b>${seen}</b><small>Từ đã gặp</small></div><div><b>${done}</b><small>Đã thuộc</small></div><div><b>${due}</b><small>Đến hạn ôn</small></div></div>
      ${bar}${seen ? `<p class="note nkleg"><i class="k1"></i>Đã thuộc ${pct(done)}% <i class="k2"></i>Đang học ${pct(learn)}%</p>` : `<p class="note">Học một bài từ vựng là từ sẽ vào kho này.</p>`}
      <div class="nkrow">${due ? `<button type="button" class="primary" data-act="srs">${ic("repeat")} Ôn ${due} từ đến hạn</button>` : ""}${miss.length ? `<button type="button" class="ghost" data-act="review">${ic("target")} Luyện từ hay nhầm</button>` : ""}</div>
      <h3 class="nksub">Từ hay nhầm <small>bấm để nghe lại</small></h3>${chips}</section>`;
  }
  // Thành tích: tổng số đã đạt và 3 thành tích sắp xong nhất, có thanh tiến độ để biết còn thiếu bao nhiêu
  function achieve() {
    let L = []; try { L = Core.achievements(); } catch (e) {}
    const done = L.filter((a) => a.done || a.cur >= a.goal).length;
    const next = L.filter((a) => !(a.done || a.cur >= a.goal)).map((a) => ({ ...a, r: a.goal ? a.cur / a.goal : 0 })).sort((x, y) => y.r - x.r).slice(0, 4);
    const stars = Object.values(Core.S.stars || {}).reduce((t, v) => t + (+v || 0), 0), games = Core.S.ui.games || 0;
    return `<section class="pcard tone-pink nkachc"><header class="pc-h"><span class="pc-i">${ic("trophy")}</span><h2>Thành tích</h2></header>
      <div class="nkbig"><div><b>${done}<em>/${L.length}</em></b><small>Đã đạt</small></div><div><b>${stars}</b><small>Sao đã có</small></div><div><b>${games}</b><small>Bài đã xong</small></div></div>
      <h3 class="nksub">Sắp đạt</h3>
      ${next.length ? `<div class="nkach">${next.map((a) => `<div class="nka"><div class="nkat"><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div><div class="nkab"><i style="width:${Math.round(a.r * 100)}%"></i></div><span>${a.cur}/${a.goal}</span></div>`).join("")}</div>` : `<p class="note">Bạn đã đạt mọi thành tích. Quá đỉnh!</p>`}
      <div class="nkrow"><button type="button" class="ghost" data-act="shop-tab" data-v="ach">${ic("gift")} Xem tất cả và nhận thưởng</button></div></section>`;
  }
  function render() {
    const S = Core.S, r = Core.rank(), si = Core.streakInfo(), nick = Core.nick() || "", w = week(), tot = w.reduce((a, x) => a + x.sec, 0), g = goalMin();
    const hit = w.filter((x) => Math.round(x.sec / 60) >= g).length, cal = calendar(), all = allTime();
    let face = ""; try { face = Avatar.html(Avatar.mine(), nick || "Bạn", "nkav"); } catch (e) {}
    const lv = (() => { try { return "Cấp " + Avatar.levelOf(S.xp || 0); } catch (e) { return esc(r.title); } })();
    const goals = [[30, "30"], [45, "45"], [60, "60"], [180, "180"]];
    AppKit.show([[(window.AppKit && AppKit.rootLabel ? AppKit.rootLabel() : "Quay lại"), "tab-root"], ["Nhật ký học tập"]], `<div class="dict pfx nk"><div class="idgrid">
      <section class="pcard tone-lemon"><div class="pfxme"><span class="pfxface">${face}</span><div><h2>${esc(nick || "Bạn")}</h2><small>${esc(r.title)}</small></div></div>
        <div class="pfxlv"><b>${lv}</b><div class="xpbar"><div style="width:${r.pct}%"></div></div><span>${S.xp || 0} XP</span></div>
        <p class="note">${r.need ? `Còn ${r.need} XP để lên ${esc(r.nextTitle)}` : "Bạn đã đạt cấp cao nhất"}</p>
        <div class="pfxtiles"><div class="pfxt"><span>${ic("flame")}</span><b>${si.streak} ngày</b><small>Chuỗi hiện tại</small></div><div class="pfxt"><span>${ic("calendar-check")}</span><b>${all.dayN}</b><small>Ngày đã học</small></div></div>
        <div class="pfxtiles"><div class="pfxt"><span>${ic("clock")}</span><b>${all.totMin} phút</b><small>Tổng thời gian</small></div><div class="pfxt"><span>${ic("trophy")}</span><b>${all.bestMin} phút</b><small>Ngày học nhiều nhất</small></div></div></section>
      <section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${ic("clock")}</span><h2>${Math.round(tot / 60)} phút · ${weekLabel()}</h2></header>
        <div class="nknav"><button type="button" class="ghost" data-act="nk-w" data-v="1" aria-label="Tuần trước">${ic("chevron-left")}</button><b>${weekLabel()}</b><button type="button" class="ghost" data-act="nk-w" data-v="-1" ${wOff === 0 ? "disabled" : ""} aria-label="Tuần sau">${ic("chevron-right")}</button>
          <span class="pfxgoalrow"><button type="button" class="ghost" data-act="nk-goal">${ic("clock")} ${g} phút/ngày</button>${goalOpen ? `<div class="pfxpop"><b>Mục tiêu mỗi ngày (phút)</b><div class="pgoal">${goals.map(([v, l]) => `<button type="button" class="ppill ${g === v ? "on" : ""}" data-act="nk-goalset" data-v="${v}">${l}</button>`).join("")}</div></div>` : ""}</span></div>
        ${chart(w)}
        <p class="note">Đạt mục tiêu ${hit}/7 ngày${tot ? "" : " · tuần này chưa có số liệu"}</p><p class="note pfxnote">Phút học được ghi từ khi bạn mở web có tính năng này, các tuần trước đó có thể chưa có số liệu.</p></section>
      ${words()}
      <section class="pcard tone-peach"><header class="pc-h"><span class="pc-i">${ic("calendar-check")}</span><h2>Lịch chuỗi · ${cal.label}</h2></header>
        <div class="nknav"><button type="button" class="ghost" data-act="nk-m" data-v="1" aria-label="Tháng trước">${ic("chevron-left")}</button><b>${cal.n} ngày có học</b><button type="button" class="ghost" data-act="nk-m" data-v="-1" ${mOff === 0 ? "disabled" : ""} aria-label="Tháng sau">${ic("chevron-right")}</button></div>
        ${cal.html}</section>
      ${achieve()}
      </div></div>`);
  }
  function open() { wOff = 0; mOff = 0; goalOpen = false; render(); }
  function register() {
    const A = AppKit.actions;
    A["st-nk"] = open;
    A["nk-w"] = (v) => { wOff = Math.max(0, wOff + (+v)); render(); };
    A["nk-m"] = (v) => { mOff = Math.max(0, mOff + (+v)); render(); };
    A["nk-goal"] = () => { goalOpen = !goalOpen; render(); };
    A["nk-goalset"] = (v) => { U().goalMin = +v; Core.save(); goalOpen = false; render(); };
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  return { open };
})();
window.NhatKy = NhatKy;
