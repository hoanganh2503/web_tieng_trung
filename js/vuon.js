// Vườn Tây Du: rút quẻ hằng ngày, nuôi linh thú, ghép tranh. Trạng thái nằm trong Core.S.ui.vuon và được đồng bộ cùng tiến độ.
// Tất cả bộ đếm chỉ tăng (gộp bằng max / hợp), nên gộp giữa các máy không làm mất dữ liệu.
const Vuon = (() => {
  const S = Core.S, CAP_F = 6, CAP_P = 5;   // trần mỗi ngày: thức ăn và mảnh tranh nhận từ việc học
  const K = () => window.AppKit, esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const day = () => Core.dayStr(), shiftDay = (t, k) => Core.dayStr(new Date(Date.parse(t + "T12:00:00") - k * 864e5));
  const num = (x) => (typeof x === "number" && isFinite(x) && x > 0 ? Math.floor(x) : 0);
  const mods = {}, order = [];
  let cur = "que", busy = false;

  function st() {
    let v = S.ui.vuon; if (!v || typeof v !== "object") v = S.ui.vuon = {};
    v.v = 1; if (!v.dc || typeof v.dc !== "object") v.dc = { d: "", f: 0, p: 0 };
    if (!v.que || typeof v.que !== "object") v.que = {}; if (!v.que.h || typeof v.que.h !== "object") v.que.h = {};
    if (!v.pet || typeof v.pet !== "object") v.pet = {}; const p = v.pet; p.got = num(p.got); if (!p.pets || typeof p.pets !== "object") p.pets = {}; p.a = p.a || ""; p.lf = p.lf || "";
    if (!v.tranh || typeof v.tranh !== "object") v.tranh = {}; const t = v.tranh; t.e = num(t.e); if (!t.m || typeof t.m !== "object") t.m = {};
    v.bs = num(v.bs);
    return v;
  }
  function dcToday() { const v = st(); if (v.dc.d !== day()) v.dc = { d: day(), f: 0, p: 0 }; return v.dc; }
  const popc = (n) => { let c = 0; n = n >>> 0; while (n) { c += n & 1; n >>>= 1; } return c; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  // ----- Kho tài nguyên chung của ba tính năng -----
  const petFed = () => Object.values(st().pet.pets).reduce((a, p) => a + num(p.u), 0);
  const food = () => Math.max(0, st().pet.got - petFed());
  const pieceUsed = () => Object.values(st().tranh.m).reduce((a, m) => a + popc(num(m)), 0);
  const pend = () => Math.max(0, st().tranh.e - pieceUsed());
  const giveFood = (n) => { st().pet.got += n; };
  const givePiece = (n) => { st().tranh.e += n; };

  // Mỗi lượt học xong có kết quả: 1 thức ăn (trần CAP_F/ngày), và 1 mảnh tranh nếu đúng từ 60% (trần CAP_P/ngày)
  function onFinish(res) {
    if (!res || !((res.total || 0) > 0 || (res.stars || 0) > 0)) return;
    const v = st(), dc = dcToday(); let f = 0, p = 0;
    if (dc.f < CAP_F) { dc.f++; v.pet.got++; f = 1; }
    const acc = res.total ? res.correct / res.total : 0;
    if (acc >= 0.6 && dc.p < CAP_P) { dc.p++; v.tranh.e++; p = 1; }
    v.bs = Math.max(v.bs, num(S.streak));
    if (!f && !p) return;
    Core.save();
  }

  function merge(r) {
    if (!r || typeof r !== "object") return;
    const v = st(), a = v.dc, b = r.dc || {};
    if ((b.d || "") > a.d) v.dc = { d: b.d, f: num(b.f), p: num(b.p) }; else if (b.d === a.d) { a.f = Math.max(a.f, num(b.f)); a.p = Math.max(a.p, num(b.p)); }
    v.bs = Math.max(v.bs, num(r.bs));
    const rh = (r.que && r.que.h) || {}; for (const d of Object.keys(rh)) if (!v.que.h[d] && typeof rh[d] === "string") v.que.h[d] = rh[d];
    const rp = r.pet || {}; v.pet.got = Math.max(v.pet.got, num(rp.got));
    for (const [id, p] of Object.entries(rp.pets || {})) { const l = v.pet.pets[id]; if (!l) v.pet.pets[id] = { u: num(p.u), n: String(p.n || "").slice(0, 12) }; else { l.u = Math.max(num(l.u), num(p.u)); if (!l.n && p.n) l.n = String(p.n).slice(0, 12); } }
    if (!v.pet.a && rp.a) v.pet.a = rp.a; if ((rp.lf || "") > v.pet.lf) v.pet.lf = rp.lf;
    const rt = r.tranh || {}; for (const [id, m] of Object.entries(rt.m || {})) v.tranh.m[id] = num(v.tranh.m[id]) | num(m);
    v.tranh.e = Math.max(v.tranh.e, num(rt.e), pieceUsed());
  }

  // ===================== RÚT QUẺ =====================
  let pool = null;
  function getPool() {
    if (pool) return pool;
    const own = (window.VUON_Q || []).map((x) => ({ zh: x.zh, py: x.py, vi: x.vi, n: x.n, src: "own" }));
    const cy = (window.CY && CY.chengyu || []).filter((x) => x.zh && x.py && x.vi).map((x) => ({ zh: x.zh, py: x.py, vi: x.vi, n: x.note || x.lit || "", ex: x.ex, exv: x.exv, src: "cy" }));
    const pv = (window.CY && CY.proverbs || []).filter((x) => x.zh && x.py && x.vi).map((x) => ({ zh: x.zh, py: x.py.replace(/ ([，。,.])/g, "$1"), vi: x.vi, n: x.vn ? "Nói gọn: " + x.vn : "", src: "pv" }));
    pool = { own, cy, pv, map: new Map([...cy, ...pv, ...own].map((x) => [x.zh, x])) };
    return pool;
  }
  function pickQuote() {
    const P = getPool(), r = Math.random(), L = r < 0.35 && P.own.length ? P.own : r < 0.55 && P.pv.length ? P.pv : P.cy.length ? P.cy : P.own;
    return L[Math.floor(Math.random() * L.length)];
  }
  function pickLevel() {
    const LV = window.VUON_LV, tot = LV.reduce((a, x) => a + x[2], 0); let r = Math.random() * tot;
    for (let i = 0; i < LV.length; i++) { r -= LV[i][2]; if (r < 0) return i; }
    return LV.length - 1;
  }
  function queStreak() {
    const h = st().que.h; let t = day(), n = 0; if (!h[t]) t = shiftDay(t, 1);
    while (h[t] && n < 2000) { n++; t = shiftDay(t, 1); }
    return n;
  }
  function entry(t) { const s = st().que.h[t]; if (!s) return null; const i = s.lastIndexOf("|"), zh = s.slice(0, i), lv = Math.min(window.VUON_LV.length - 1, Math.max(0, +s.slice(i + 1) || 0)); return { zh, lv, q: getPool().map.get(zh) || { zh, py: "", vi: "", n: "" } }; }
  function drawNow() {
    const v = st(), t = day(); if (v.que.h[t]) return;
    const q = pickQuote(), lv = pickLevel(); v.que.h[t] = q.zh + "|" + lv;
    const L = window.VUON_LV[lv], sk = queStreak();
    Core.addCoins(L[3]); giveFood(1); if (L[4]) givePiece(1);
    if (sk > 0 && sk % 7 === 0) Core.addItem("chest", 1);
    Core.save();
  }
  const tubeSvg = (open) => `<svg class="vq-tube-svg" viewBox="0 0 160 200" aria-hidden="true">
    <g class="vq-sticks"><rect x="52" y="14" width="9" height="86" rx="3" fill="#e2c07a" transform="rotate(-14 56 100)"/><rect x="70" y="4" width="9" height="96" rx="3" fill="#ecd08c"/><rect x="88" y="10" width="9" height="90" rx="3" fill="#d9b66c" transform="rotate(9 92 100)"/><rect x="104" y="20" width="9" height="80" rx="3" fill="#e8c983" transform="rotate(18 108 100)"/><rect x="36" y="26" width="9" height="76" rx="3" fill="#d6b266" transform="rotate(-24 40 100)"/>
    <g class="vq-pick"><rect x="79" y="6" width="9" height="94" rx="3" fill="#f2d98f"/><rect x="79" y="6" width="9" height="16" rx="3" fill="#b3302a"/></g></g>
    <path d="M36 92 H124 L118 186 Q80 196 42 186 Z" fill="#a8402f"/><path d="M36 92 H124 L123 106 H37 Z" fill="#c8962e"/><path d="M41 172 H119 L118 186 Q80 196 42 186 Z" fill="#c8962e"/>
    <circle cx="80" cy="140" r="21" fill="#f3e3b8"/><text x="80" y="149" text-anchor="middle" font-size="26" fill="#a8402f" font-family="serif" font-weight="700">籤</text></svg>`;
  function weekDots() {
    const h = st().que.h, t = day(), wd = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    return `<div class="vq-week">${[6, 5, 4, 3, 2, 1, 0].map((k) => { const d = shiftDay(t, k), on = !!h[d]; return `<div class="vq-d ${on ? "on" : ""} ${k === 0 ? "today" : ""}"><i></i><small>${wd[new Date(d + "T12:00:00").getDay()]}</small></div>`; }).join("")}</div>`;
  }
  function renderQue() {
    const v = st(), t = day(), e = entry(t), sk = queStreak(), total = Object.keys(v.que.h).length;
    const chips = `<div class="vg-stats"><div><b>${sk}</b><small>ngày liên tiếp</small></div><div><b>${total}</b><small>quẻ đã rút</small></div></div>`;
    if (!e) {
      return `<div class="vq-draw">${chips}<div class="vq-tube ${busy ? "shake" : ""}">${tubeSvg()}</div>
        <p class="note vq-hint">Mỗi ngày rút một quẻ: một câu hay hoặc thành ngữ kèm lời giải, và một phần quà nhỏ.</p>
        <button class="primary big vq-btn" data-act="vq-draw" ${busy ? "disabled" : ""}>${busy ? "Đang lắc..." : "Lắc ống xăm"}</button>${weekDots()}</div>`;
    }
    const L = window.VUON_LV[e.lv], q = e.q, tip = (window.VUON_TIP[e.lv] || [""])[hash(q.zh) % (window.VUON_TIP[e.lv] || [""]).length];
    const num100 = (hash(t + q.zh) % 99) + 1, gift = [`${L[3]} vàng`, "1 đào tiên cho linh thú"]; if (L[4]) gift.push("1 mảnh tranh"); if (sk > 0 && sk % 7 === 0) gift.push("1 rương (thưởng chuỗi 7 ngày)");
    return `<div class="vq-res">${chips}<div class="vq-card lv${e.lv}"><div class="vq-stick" aria-hidden="true"><span>${L[0].split("").join("<br>")}</span></div>
      <div class="vq-main"><small class="vq-no">Quẻ số ${num100} · ${esc(L[1])}</small>
      <div class="vq-zh">${esc(q.zh)}</div><div class="vq-py">${esc(q.py)}</div><div class="vq-vi">${esc(q.vi)}</div>
      <button class="vq-say" data-act="vq-say">${speakerSvg()} Nghe đọc</button></div></div>
      ${q.n ? `<div class="vq-box"><b>Lời giải</b><p>${esc(q.n)}</p>${q.ex ? `<p class="vq-ex">${esc(q.ex)}<br><small>${esc(q.exv || "")}</small></p>` : ""}</div>` : ""}
      <div class="vq-box tip"><b>Gợi ý hôm nay</b><p>${esc(tip)}</p></div>
      <div class="vq-box gift"><b>Quà đã nhận</b><p>${gift.join(" · ")}</p></div>
      <p class="note">Mai quay lại rút quẻ mới. Rút liên tiếp 7 ngày được thêm một rương.</p>${weekDots()}</div>`;
  }
  const speakerSvg = () => `<svg class="vg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

  // ===================== KHUNG CHUNG =====================
  const tabIcon = {
    que: `<svg class="vg-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="9" width="10" height="13" rx="2" fill="currentColor"/><path d="M9 9L8 2M12 9V1M15 9l1-6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    pet: `<svg class="vg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C7.5 2 5 8 5 13c0 4.5 3 9 7 9s7-4.5 7-9c0-5-2.5-11-7-11z" fill="currentColor"/></svg>`,
    tranh: `<svg class="vg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h8v8H3zM13 4h8v8h-8zM3 14h8v6H3z" fill="currentColor"/><path d="M13 14h8v6h-8z" fill="none" stroke="currentColor" stroke-width="2"/></svg>`
  };
  mods.que = { label: "Rút quẻ", render: renderQue }; order.push("que");
  function reg(id, m) { if (!mods[id]) order.push(id); mods[id] = m; }
  function open(tab) {
    if (tab && mods[tab]) cur = tab; if (!mods[cur]) cur = "que";
    const k = K(); if (!k) return;
    const m = mods[cur], head = `<div class="vg-tabs" role="tablist">${order.map((id) => `<button role="tab" class="${id === cur ? "on" : ""}" data-act="vuon-tab" data-v="${id}">${tabIcon[id] || ""}<span>${esc(mods[id].label)}</span></button>`).join("")}</div>`;
    k.show([[(window.AppKit && AppKit.rootLabel ? AppKit.rootLabel() : "Quay lại"), "tab-root"], ["Vườn Tây Du"]], `<div class="vg">${head}<div class="vg-body" data-tab="${cur}">${m.render()}</div></div>`);
    if (m.after) setTimeout(() => { try { m.after(); } catch (e) {} }, 0);
  }
  function card() {
    const v = st(), done = !!v.que.h[day()];
    const sub = !done ? "Quẻ hôm nay đang chờ bạn" : pend() > 0 ? `Có ${pend()} mảnh tranh chưa mở` : food() > 0 ? `Linh thú đang chờ ${food()} đào tiên` : "Linh thú, tranh, quẻ hằng ngày";
    return `<button class="hcard c3 vg-card" data-act="vuon"><span><svg viewBox="0 0 32 32" width="1.5rem" height="1.5rem" aria-hidden="true"><path d="M16 29V15" stroke="#4a8b66" stroke-width="2.4" stroke-linecap="round"/><path d="M16 16C16 9 11 6 5 6c0 6 4 10 11 10z" fill="#4a8b66"/><path d="M16 12c0-5 4-8 11-8 0 6-4 9-11 8z" fill="#c8962e"/></svg></span><b>Vườn Tây Du</b><small>${esc(sub)}</small></button>`;
  }
  function register() {
    const A = K().actions;
    A.vuon = () => open("que");
    A["vuon-tab"] = (v) => { if (!mods[v]) return; cur = v; busy = false; open(); };
    A["vq-draw"] = () => {
      if (busy || st().que.h[day()]) return; busy = true; open("que");
      setTimeout(() => { try { drawNow(); } catch (e) {} busy = false; if (document.querySelector(".vg")) open(); }, 1500);
    };
    A["vq-say"] = () => { const e = entry(day()); if (e) Core.speak(e.zh); };
    for (const id of order) if (mods[id].register) mods[id].register(A);
    const fin = Core.finish; Core.finish = (...a) => { const out = fin(...a); try { onFinish(a[2]); } catch (e) {} return out; };
  }
  return { st, merge, reg, open, card, register, food, pend, giveFood, givePiece, day, shiftDay, hash, esc, popc, num, pieceUsed, petFed, dcToday, tabIcon, get cur() { return cur; }, set busy(x) { busy = x; } , CAP_F, CAP_P };
})();
