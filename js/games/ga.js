// Bắt Gà Linh Sơn (cat "all"): trên đầu hiện nghĩa tiếng Việt, chạy đi bắt con gà mang đúng chữ Hán rồi bê về chuồng của mình.
// Ôn tập Unit: một mình đấu với 3 máy (Games.batga). Bản nhiều người (tối đa 4) nằm ở roomga.js, dùng chung GA (hình vẽ sân, chuồng, nhân vật).
// Nạp sau dao.js (dùng G4: nguồn câu hỏi, CSS, âm thanh).
const GA = (() => {
  const esc = G4.esc;
  const W = 640, H = 440, CX = 320, CY = 220, RX = 252, RY = 186;
  const PW = 132, PH = 100;
  const PENS = [{ x: 8, y: H - 8 - PH, w: PW, h: PH }, { x: 8, y: 8, w: PW, h: PH }, { x: W - 8 - PW, y: 8, w: PW, h: PH }, { x: W - 8 - PW, y: H - 8 - PH, w: PW, h: PH }];
  const COLS = ["#7a4a8a", "#e2682f", "#c0392b", "#3fa58a"];
  const ST = 'stroke="#3a2412" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
  let hid = 0;

  const sprite = document.createElement("div");
  sprite.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  sprite.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="0" height="0" style="position:absolute"><symbol id="i-dv-chicken" viewBox="0 0 24 24"><path d="M5 14c0-4 3-6 7-6 2 0 3 .6 4 1.5L19 9v3l-2 1c0 4-3 7-7 7-3 0-5-2.5-5-6z"/><path d="M13 5.5c.5-1.5 1.8-2 3-1.4M16 7c1-1.4 2.4-1.4 3 0"/><circle cx="15.5" cy="10.5" r=".9"/><path d="M9 21v2M13 21v2"/></symbol></svg>`;
  document.body.prepend(sprite);

  G4.css("gacss", `.ga .dv-svg{touch-action:none;cursor:pointer}.ga .dv-svg.fit,.ga-room.fit{width:min(100%,max(340px,calc((100vh - 300px) * 1.45)))}
.ga-cap{margin:2px 0}
.ga-pad{display:none;touch-action:none;user-select:none;-webkit-user-select:none;width:150px;height:150px;margin:8px auto 0;border-radius:50%;background:rgba(58,36,18,.12);border:3px solid rgba(58,36,18,.35);position:relative}
.ga-pad i{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:var(--red,#c0392b);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)}
@media (pointer:coarse),(max-width:700px){.ga-pad{display:block}}
.ga-room .ga-pk{cursor:pointer}.ga-room .ga-pk.dim{opacity:.35;pointer-events:none}
.ga-room .ga-pk .ga-bd{animation:gabob 1.3s ease-in-out infinite}
@keyframes gabob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@media (prefers-reduced-motion:reduce){.ga-room .ga-pk .ga-bd{animation:none}}
.ga-ring{fill:none;stroke:#e0b93a;stroke-width:4;stroke-dasharray:6 4}`);

  // Con gà: thân quay mặt theo hướng chạy (g.ga-bd), tấm biển chữ Hán nằm trên đầu
  const bodyG = `<ellipse cy="19" rx="15" ry="4" fill="rgba(0,0,0,.2)"/><path d="M-5 9v9M5 9v9" stroke="#e0932f" stroke-width="3.2" stroke-linecap="round"/>
    <ellipse rx="16" ry="12.5" fill="#fff8e8" ${ST}/><path d="M-9 2q6 9 15 0" fill="none" stroke="#cdb98a" stroke-width="2" stroke-linecap="round"/>
    <circle cx="11" cy="-9" r="7.2" fill="#fff8e8" ${ST}/><path d="M7-15q3-7 6-1 3-5 5 1" fill="#d9482f" ${ST}/><path d="M17-9l8 2.4-8 3z" fill="#f2a53a" ${ST} stroke-width="1.6"/><circle cx="13" cy="-10" r="1.4" fill="#2a1410"/>`;
  function chickenG(label, extra) {
    const fs = 27, w = Math.max(42, G4.wid(label, fs) + 16);
    return `<g class="ga-bd">${bodyG}</g><g transform="translate(0,-33)"><rect x="${(-w / 2).toFixed(1)}" y="-17" width="${w.toFixed(1)}" height="33" rx="10" fill="#fffdf4" stroke="#3a2412" stroke-width="2.4"/><text y="1" text-anchor="middle" dominant-baseline="central" font-size="${fs}" font-weight="800" fill="#2a1410">${esc(label)}</text></g>${extra || ""}`;
  }
  // Mặt nhân vật lấy từ thiết kế trong trang cá nhân (Avatar.svg), cắt tròn, viền theo màu đội
  function headG(look, nick, cx, cy, r, ring) {
    let s = ""; try { s = Avatar.svg(look, nick); } catch (e) { s = ""; }
    if (!s) return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f2cf9a" ${ST}/>`;
    const id = "gac" + (++hid);
    s = s.replace(/<svg viewBox="0 0 100 100"[^>]*>/, `<svg x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" viewBox="0 0 100 100">`);
    return `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><g clip-path="url(#${id})">${s}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ring}" stroke-width="3.4"/>`;
  }
  // Nhân vật toàn thân lấy từ thiết kế trong trang cá nhân (Avatar.full), bỏ nền để đứng trên sân; vòng chân theo màu đội
  function fullG(look, nick, x, y, w, h) {
    let s = ""; try { s = Avatar.full(look, nick); } catch (e) { s = ""; }
    if (!s) return `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w / 2}" fill="#f2cf9a" ${ST}/>`;
    s = s.replace(/<svg viewBox="0 0 120 170"([^>]*)>/, `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 120 170"$1 style="overflow:visible">`);
    const i0 = s.indexOf('<rect width="120" height="170"'), i1 = s.indexOf('<ellipse class="fbshadow"');
    if (i0 >= 0 && i1 > i0) s = s.slice(0, i0) + s.slice(i1);
    return s;
  }
  function heroG(col, name, look) {
    return `<ellipse cy="18" rx="22" ry="7" fill="${col}" opacity=".38"/><ellipse cy="18" rx="22" ry="7" fill="none" stroke="${col}" stroke-width="3.2"/>
      ${fullG(look, name, -26, -50, 52, 74)}
      <text class="ga-nm" y="-56" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" stroke="#2a1410" stroke-width="3.2" paint-order="stroke" style="stroke-linejoin:round">${esc(name)}</text>`;
  }  // Nền sân: cỏ, sân đất hình bầu dục, bốn chuồng gỗ ở bốn góc (sàn rơm, hàng rào, cờ đội)
  function penBg(p, i) {
    const c = COLS[i], x = p.x, y = p.y, w = p.w, h = p.h, post = (px, py) => `<rect x="${px - 5}" y="${py - 7}" width="10" height="14" rx="3" fill="#6b4220" stroke="#3a2412" stroke-width="1.6"/>`;
    let straw = ""; for (let k = 0; k < 6; k++) straw += `M${x + 14 + (k % 2) * 8} ${y + 22 + k * 11}h${w - 30 - (k % 2) * 8}`;
    return `<rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="9" fill="rgba(0,0,0,.18)"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="#ecd08a" stroke="#7a4a1e" stroke-width="3"/>
      <path d="${straw}" stroke="#d6b45e" stroke-width="3" stroke-linecap="round" fill="none"/>
      <rect x="${x + 6}" y="${y + h - 18}" width="${w - 12}" height="10" rx="5" fill="${c}" opacity=".9"/>
      <rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="6" fill="none" stroke="#a8743a" stroke-width="4"/>
      <rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="6" fill="none" stroke="#d9a35e" stroke-width="1.4"/>
      ${[[x + 4, y + 4], [x + w / 2, y + 4], [x + w - 4, y + 4], [x + 4, y + h - 4], [x + w / 2, y + h - 4], [x + w - 4, y + h - 4], [x + 4, y + h / 2], [x + w - 4, y + h / 2]].map((q) => post(q[0], q[1])).join("")}
      <path d="M${x + w - 24} ${y - 2}v-4" stroke="#3a2412" stroke-width="0"/>`;
  }
  function bgSvg() {
    return `<rect width="${W}" height="${H}" fill="#8fcf5a"/><path d="M0 70h${W}M0 150h${W}M0 290h${W}M0 370h${W}" stroke="#80c04d" stroke-width="24" opacity=".5"/>
      <ellipse cx="${CX}" cy="${CY}" rx="${RX + 9}" ry="${RY + 9}" fill="#8a5a2c" ${ST}/><ellipse cx="${CX}" cy="${CY}" rx="${RX}" ry="${RY}" fill="#d98a5f"/>
      <ellipse cx="250" cy="150" rx="56" ry="28" fill="#c9784e" opacity=".5"/><ellipse cx="410" cy="290" rx="62" ry="30" fill="#c9784e" opacity=".5"/>
      ${PENS.map(penBg).join("")}`;
  }
  // Nội dung chuồng: gà đã vào (tối đa 10 con nhỏ), huy hiệu điểm theo màu đội, tên chủ chuồng
  function pensG(list) {
    return list.map((o, i) => {
      const p = PENS[i]; if (!o) return "";
      const n = o.n | 0, shown = Math.min(10, n); let s = "";
      for (let k = 0; k < shown; k++) { const x = p.x + 28 + (k % 5) * 22, y = p.y + p.h - 40 - Math.floor(k / 5) * 26; s += `<g transform="translate(${x},${y}) scale(.5)"><g>${bodyG}</g></g>`; }
      return `${s}<circle cx="${p.x + 24}" cy="${p.y + 24}" r="15" fill="${o.col}" stroke="#fff" stroke-width="3"/><text x="${p.x + 24}" y="${p.y + 25}" text-anchor="middle" dominant-baseline="central" font-size="19" font-weight="800" fill="#fff">${n}</text>
        <text x="${p.x + p.w - 12}" y="${p.y + 27}" text-anchor="end" font-size="14" font-weight="800" fill="#3a2412">${esc(o.name || "")}</text>`;
    }).join("");
  }
  // Điểm ngẫu nhiên trong sân bầu dục (pad: chừa mép)
  const inEll = (x, y, pad) => { const a = RX - pad, b = RY - pad; return ((x - CX) / a) ** 2 + ((y - CY) / b) ** 2 <= 1; };
  const clampEll = (o, pad) => { const a = RX - pad, b = RY - pad, nx = (o.x - CX) / a, ny = (o.y - CY) / b, d = Math.hypot(nx, ny); if (d > 1) { o.x = CX + nx / d * a; o.y = CY + ny / d * b; return true; } return false; };
  const randIn = (pad, k) => { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (k || 1); return [CX + Math.cos(a) * (RX - pad) * r, CY + Math.sin(a) * (RY - pad) * r]; };
  return { W, H, CX, CY, RX, RY, PENS, COLS, ST, bgSvg, chickenG, heroG, headG, pensG, bodyG, inEll, clampEll, randIn };
})();

Games.batga = {
  diff: true,
  diffNote: ["6 vòng, 28 giây, bot chậm và hay sai.", "8 vòng, 24 giây, bot vừa sức.", "10 vòng, 20 giây, bot nhanh và hay đúng."],
  id: "batga", name: "Bắt Gà Linh Sơn", icon: "", cat: "all",
  desc: "Đọc nghĩa tiếng Việt, bắt con gà mang đúng chữ Hán rồi bê về chuồng của bạn, đấu với 3 bạn máy. Chạm đối thủ đang bê gà để cướp.",
  how: "Phía trên hiện nghĩa tiếng Việt. Trong sân có nhiều con gà, mỗi con đeo một chữ Hán. Chạm hoặc giữ ngón tay trong sân để nhân vật của bạn chạy tới đó (máy tính dùng phím mũi tên hoặc WASD). Chạm đúng con gà có chữ Hán tương ứng thì bạn bê nó, rồi phải chạy về chuồng của mình (góc dưới bên trái, màu tím) mới được 1 điểm. Chạm vào người đang bê gà thì cướp được gà của họ, người bị cướp bị choáng một lúc. Bê gà vào nhầm chuồng đối thủ thì đối thủ được điểm. Chạm nhầm gà khác thì gà đó chạy đi, không bị phạt. Hết các vòng, ai nhiều điểm nhất thắng; hạng 1 được 3 sao, hạng 2 được 2 sao, hạng 3 được 1 sao.",
  available: (u, ctx) => !!ctx && TongOn.makers(u.words, ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const esc = G4.esc;
    const okq = (q) => q.kind === "Từ vựng" && q.zh && q.opts.length >= 3 && q.opts.every((o) => /^[一-鿿]{1,4}$/.test(String(o)));
    const src = G4.source(words, ctx, okq);
    const first = src.next();
    if (!first) return done({ correct: 0, total: 0, stars: 0, win: false });
    let pendingQ = first;
    const NR = Core.dpick([6, 8, 10]), TLIM = Core.dpick([28, 24, 20]), BSP = Core.dpick([88, 104, 118]), BACC = Core.dpick([0.6, 0.76, 0.9]), PSP = 132, CR = 33, SR = 36, STUN = 1.1, CS = 1.2;
    const pool = (Core.poolFor(words) || []).filter((w) => w && /^[一-鿿]{1,4}$/.test(String(w.z)));
    const NAMES = ["Bạn", "Tiểu Long", "Bát Giới", "Sa Tăng"], MASC = ["", "rong", "bajie", "shatang"];
    const START = [[245, 320], [245, 120], [395, 120], [395, 320]];
    const NS = "http://www.w3.org/2000/svg";
    root.innerHTML = `<div class="dv ga"><div class="dv-hud"><span id="gr"></span><span id="gt"></span></div>
      <div class="tbar"><i id="gb"></i></div>
      <div class="dv-cap ga-cap" id="cap">Bắt con gà có chữ Hán nghĩa là</div><div class="dv-q" id="q"></div><div class="msg" id="mg" style="margin:0 0 4px">&nbsp;</div>
      <svg class="dv-svg fit" id="sv" viewBox="0 0 ${GA.W} ${GA.H}" role="img" aria-label="Sân bắt gà">${GA.bgSvg()}<g id="pens"></g><g id="cks"></g><g id="hs"></g></svg>
      <div class="ga-pad" id="pad" aria-label="Cần điều khiển"><i id="knob"></i></div>
      <p class="note" style="text-align:center">Bắt đúng gà rồi chạy về chuồng của bạn (góc dưới bên trái). Chạm người đang bê gà để cướp. Điện thoại: kéo nút đỏ để chạy, hoặc chạm vào sân. Máy tính: mũi tên hoặc WASD, hoặc bấm vào sân.</p></div>`;
    const $ = (s) => root.querySelector(s);
    const sv = $("#sv"), cksG = $("#cks"), hsG = $("#hs");
    const mine = (() => { try { return Avatar.mine(); } catch (e) { return { mascot: "wukong" }; } })();
    const heroes = NAMES.map((name, i) => {
      const g = document.createElementNS(NS, "g"); g.innerHTML = GA.heroG(GA.COLS[i], name, i ? { mascot: MASC[i] } : mine); hsG.appendChild(g);
      return { i, name, col: GA.COLS[i], bot: i > 0, x: START[i][0], y: START[i][1], tx: null, ty: null, sp: i ? BSP * (0.94 + Math.random() * 0.12) : PSP, stun: 0, shield: 0, score: 0, g, pick: null, delay: 0, carry: null, face: 1 };
    });
    const joy = [0, 0]; let q = null, cks = [], phase = "idle", t = 0, gap = 0, round = 0, over = false, raf = 0, last = 0, timers = [], flagWrong = false, keys = {}, down = false, scoreBefore = 0;
    const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
    const drawScores = () => { $("#pens").innerHTML = GA.pensG(heroes.map((h) => ({ col: h.col, n: h.score, name: h.name }))); };
    const place = (h) => { h.g.setAttribute("transform", `translate(${h.x.toFixed(1)},${h.y.toFixed(1)})`); h.g.style.opacity = h.stun > 0 && Math.floor(h.stun * 8) % 2 ? "0.45" : "1"; };
    const clampBox = (o, pad) => { o.x = Math.max(pad, Math.min(GA.W - pad, o.x)); o.y = Math.max(pad + 14, Math.min(GA.H - pad, o.y)); };
    const penOf = (h) => { for (let k = 0; k < 4; k++) { const p = GA.PENS[k]; if (h.x > p.x - 2 && h.x < p.x + p.w + 2 && h.y > p.y - 4 && h.y < p.y + p.h + 8) return k; } return -1; };
    const ok = () => cks.find((c) => c.ok);

    function newRound() {
      q = pendingQ || src.next(); pendingQ = null;
      if (!q) return finish();
      round++; t = 0; phase = "play"; flagWrong = false; cksG.innerHTML = ""; cks = [];
      const ans = q.ans, labels = q.opts.slice();
      const extra = Core.shuffle(pool.filter((w) => !labels.includes(w.z))).slice(0, Math.max(0, 6 - labels.length)).map((w) => w.z);
      Core.shuffle(labels.concat(extra)).forEach((z) => {
        let x = 0, y = 0, tries = 0;
        do { [x, y] = GA.randIn(48, 0.9); tries++; } while (tries < 50 && (heroes.some((h) => Math.hypot(h.x - x, h.y - y) < 100) || cks.some((c) => Math.hypot(c.x - x, c.y - y) < 96)));
        const g = document.createElementNS(NS, "g"); g.innerHTML = GA.chickenG(z); cksG.appendChild(g);
        cks.push({ z, ok: z === ans, x, y, ang: Math.random() * 6.283, tmr: 0, live: true, fly: -1, dir: 1, g, body: g.querySelector(".ga-bd"), carrier: null });
      });
      heroes.forEach((h, i) => { h.x = START[i][0]; h.y = START[i][1]; h.tx = h.ty = null; h.stun = 0; h.shield = 0; h.pick = null; h.carry = null; h.delay = 0.55 + Math.random() * 1.1; place(h); });
      $("#q").innerHTML = q.q.replace(/<div class="py">[^<]*<\/div>/, ""); $("#gr").textContent = `Vòng ${round}/${NR}`; $("#mg").innerHTML = "&nbsp;"; drawScores();
      const bar = $("#gb"); bar.style.transition = "none"; bar.style.width = "100%"; void bar.offsetWidth; bar.style.transition = `width ${TLIM}s linear`; bar.style.width = "0%";
    }
    function botThink(h) {
      h.pick = Math.random() < BACC ? "ok" : "bad"; h.delay = 0;
    }
    function aim(h) {   // điểm đến của bot
      if (h.carry) { const p = GA.PENS[h.i]; return [p.x + p.w / 2, p.y + p.h / 2]; }
      const good = ok();
      if (good && good.carrier && good.carrier !== h) { if (h.pick === "ok") return [good.carrier.x, good.carrier.y]; }
      const list = cks.filter((c) => c.live && !c.carrier && (h.pick === "ok" ? c.ok : !c.ok)), c = list[0] || cks.find((x) => x.live && !x.carrier);
      return c ? [c.x, c.y] : null;
    }
    function bannerLine(s) { $("#mg").textContent = s; }
    function deliver(h, pi) {
      const c = h.carry; h.carry = null; c.carrier = null; c.live = false; c.fly = 0; c.fx = c.x; c.fy = c.y; c.pen = pi;
      const owner = heroes[pi]; owner.score++; phase = "gap"; gap = 0;
      const bar = $("#gb"); bar.style.width = getComputedStyle(bar).width; bar.style.transition = "none";
      const you = h === heroes[0];
      let msg;
      if (pi === h.i) { msg = (you ? "Bạn đưa gà về chuồng! +1. " : h.name + " đưa gà về chuồng. ") + q.why; if (you) { Core.sfx(true); Core.speak(q.say || ""); G4.play("pop"); } else G4.play("match"); }
      else { msg = `${h.name} đưa nhầm gà vào chuồng của ${owner.name}, ${owner.name} được điểm! ` + q.why; if (you) { Core.sfx(false); G4.play("bop"); } else if (owner === heroes[0]) { Core.sfx(true); G4.play("pop"); } }
      bannerLine(msg); drawScores();
    }
    function timeout() {
      phase = "gap"; gap = 0; const bar = $("#gb"); bar.style.width = getComputedStyle(bar).width; bar.style.transition = "none";
      const c = ok(); if (c) c.g.insertAdjacentHTML("afterbegin", `<circle r="38" class="ga-ring" cy="-4"/>`);
      bannerLine("Hết giờ, chưa ai đưa được gà về chuồng. " + q.why); Core.sfx(false); if (q.rec && !flagWrong) Core.record(q.rec, false);
    }
    function frame(ts) {
      if (over) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
      if (phase === "play") {
        t += dt; if (t >= TLIM) return timeout();
        for (const c of cks) {
          if (!c.live || c.carrier) continue;
          c.tmr -= dt; if (c.tmr <= 0) { c.ang += (Math.random() - 0.5) * 2.4; c.tmr = 0.8 + Math.random() * 1.6; }
          let vx = Math.cos(c.ang) * 34, vy = Math.sin(c.ang) * 34, near = null, nd = 90;
          for (const h of heroes) { const d = Math.hypot(h.x - c.x, h.y - c.y); if (d < nd) { nd = d; near = h; } }
          if (near) { const d = nd || 1; vx = (c.x - near.x) / d * 66; vy = (c.y - near.y) / d * 66; }
          for (const o of cks) { if (o === c || !o.live || o.carrier) continue; const ox = c.x - o.x, oy = c.y - o.y, od = Math.hypot(ox, oy); if (od < 64 && od > 0.1) { vx += ox / od * 34; vy += oy / od * 34; } }
          c.x += vx * dt; c.y += vy * dt;
          if (GA.clampEll(c, 34)) c.ang = Math.atan2(GA.CY - c.y, GA.CX - c.x) + (Math.random() - 0.5);
          if (Math.abs(vx) > 6) c.dir = vx > 0 ? 1 : -1;
        }
        for (const h of heroes) {
          h.shield = Math.max(0, h.shield - dt);
          if (h.stun > 0) { h.stun -= dt; place(h); continue; }
          let mx = 0, my = 0;
          if (!h.bot) {
            const kx = (keys.ArrowRight || keys.d || 0) - (keys.ArrowLeft || keys.a || 0), ky = (keys.ArrowDown || keys.s || 0) - (keys.ArrowUp || keys.w || 0);
            if (joy[0] || joy[1]) { mx = joy[0]; my = joy[1]; h.tx = null; }
            else if (kx || ky) { const d = Math.hypot(kx, ky); mx = kx / d; my = ky / d; h.tx = null; }
            else if (h.tx != null) { const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy); if (d < 5) { h.tx = null; } else { mx = dx / d; my = dy / d; } }
          } else {
            if (h.delay > 0) { h.delay -= dt; if (h.delay <= 0) botThink(h); }
            else { const a = aim(h); if (a) { const dx = a[0] - h.x, dy = a[1] - h.y, d = Math.hypot(dx, dy) || 1; if (d > 3) { mx = dx / d; my = dy / d; } } }
          }
          const step = h.sp * (h.carry ? 0.88 : 1) * dt; h.x += mx * step; h.y += my * step; clampBox(h, 16);
          if (Math.abs(mx) > 0.2) h.face = mx > 0 ? 1 : -1;
          place(h);
        }
        // gà được bê đi theo người
        for (const h of heroes) if (h.carry) { const c = h.carry; c.x = h.x + h.face * 20; c.y = h.y - 4; c.dir = h.face; }
        // nhặt gà, choáng khi chạm nhầm, cướp gà, về chuồng
        for (const h of heroes) {
          if (phase !== "play") break;
          if (h.carry) { const pi = penOf(h); if (pi >= 0) deliver(h, pi); continue; }
          if (h.stun > 0) continue;
          let acted = false;
          for (const c of cks) {
            if (!c.live || c.carrier || Math.hypot(h.x - c.x, h.y - c.y) > CR) continue;
            if (c.ok) { c.carrier = h; h.carry = c; h.tx = null; if (!h.bot) { Core.sfx(true); G4.play("pop"); if (q.rec && !flagWrong) Core.record(q.rec, true); bannerLine("Bắt được rồi, chạy về chuồng của bạn!"); } else bannerLine(h.name + " bắt được gà, đang chạy về chuồng!"); acted = true; break; }
            const dx = c.x - h.x, dy = c.y - h.y, d = Math.hypot(dx, dy) || 1; c.x += dx / d * 40; c.y += dy / d * 40; GA.clampEll(c, 34);
            if (!h.bot) { Core.sfx(false); G4.play("bop"); bannerLine("Con này chưa đúng, tìm con khác nhé."); if (q.rec && !flagWrong) Core.record(q.rec, false); flagWrong = true; }
            else { h.pick = null; h.delay = 0.35 + Math.random() * 0.5; }
            acted = true; break;
          }
          if (acted) continue;
          for (const v of heroes) {
            if (v === h || !v.carry || v.shield > 0 || Math.hypot(h.x - v.x, h.y - v.y) > SR) continue;
            const c = v.carry; v.carry = null; v.stun = 1.0; v.tx = null; c.carrier = h; h.carry = c; h.shield = 0.9; h.tx = null;
            G4.play("slash"); bannerLine(h === heroes[0] ? `Bạn cướp được gà của ${v.name}! Chạy về chuồng đi!` : v === heroes[0] ? `${h.name} cướp mất gà của bạn! Cướp lại đi!` : `${h.name} cướp gà của ${v.name}!`);
            if (v.bot) v.delay = 0.3; break;
          }
        }
      } else if (phase === "gap") {
        gap += dt;
        for (const c of cks) if (c.fly >= 0) c.fly = Math.min(1, c.fly + dt / 0.5);
        if (gap >= 1.6) { phase = "idle"; if (round >= NR) finish(); else newRound(); }
      }
      for (const c of cks) {
        if (c.fly >= 0) {
          const p = GA.PENS[c.pen || 0], k = c.fly, ex = p.x + p.w / 2, ey = p.y + p.h / 2;
          c.g.setAttribute("transform", `translate(${(c.fx + (ex - c.fx) * k).toFixed(1)},${(c.fy + (ey - c.fy) * k - Math.sin(k * 3.14) * 40).toFixed(1)}) scale(${(CS * (1 - 0.5 * k)).toFixed(2)})`);
          if (k >= 1) c.g.style.display = "none";
        } else { c.g.setAttribute("transform", `translate(${c.x.toFixed(1)},${c.y.toFixed(1)}) scale(${CS})`); if (c.body) c.body.setAttribute("transform", c.dir < 0 ? "scale(-1,1)" : ""); }
      }
    }
    function svgPt(e) { const r = sv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * GA.W, (e.clientY - r.top) / r.height * GA.H]; }
    const setTarget = (e) => { if (phase !== "play" && phase !== "idle") return; const [x, y] = svgPt(e), h = heroes[0]; if (h.stun > 0) return; h.tx = x; h.ty = y; };
    sv.addEventListener("pointerdown", (e) => { down = true; try { sv.setPointerCapture(e.pointerId); } catch (x) {} setTarget(e); e.preventDefault(); });
    sv.addEventListener("pointermove", (e) => { if (down) setTarget(e); });
    const up = () => { down = false; };
    sv.addEventListener("pointerup", up); sv.addEventListener("pointercancel", up);
    const pad = $("#pad"), knob = $("#knob");
    const joyMove = (e) => { const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2 - 20; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > R) { dx = dx / d * R; dy = dy / d * R; } knob.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, d / R); joy[0] = d < 8 ? 0 : dx / (d > R ? R : d || 1) * m; joy[1] = d < 8 ? 0 : dy / (d > R ? R : d || 1) * m; };
    const joyEnd = () => { joy[0] = joy[1] = 0; knob.style.transform = ""; };
    pad.addEventListener("pointerdown", (e) => { try { pad.setPointerCapture(e.pointerId); } catch (x) {} joyMove(e); e.preventDefault(); });
    pad.addEventListener("pointermove", (e) => { if (e.buttons || e.pressure) joyMove(e); });
    pad.addEventListener("pointerup", joyEnd); pad.addEventListener("pointercancel", joyEnd);
    const KEYS = { arrowleft: "ArrowLeft", arrowright: "ArrowRight", arrowup: "ArrowUp", arrowdown: "ArrowDown", a: "a", d: "d", w: "w", s: "s" };
    const kd = (e) => { const k = KEYS[e.key.toLowerCase()]; if (!k || /^(input|textarea|select)$/i.test((e.target.tagName || ""))) return; keys[k] = 1; e.preventDefault(); };
    const ku = (e) => { const k = KEYS[e.key.toLowerCase()]; if (k) keys[k] = 0; };
    document.addEventListener("keydown", kd); document.addEventListener("keyup", ku);
    function finish() {
      if (over) return; phase = "end";
      const me = heroes[0], rank = 1 + heroes.filter((h) => h !== me && h.score > me.score).length;
      const stars = me.score > 0 ? Math.max(0, 4 - rank) : 0;
      $("#mg").textContent = `Kết thúc: ${heroes.slice().sort((a, b) => b.score - a.score).map((h) => h.name + " " + h.score).join(" · ")}`;
      later(() => { over = true; cancelAnimationFrame(raf); done({ correct: me.score, total: NR, stars, win: stars > 0 }); }, 1200);
    }
    root._cleanup = () => { over = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); document.removeEventListener("keydown", kd); document.removeEventListener("keyup", ku); Core.stopSpeak && Core.stopSpeak(); };
    drawScores(); newRound(); raf = requestAnimationFrame(frame);
  },
};
