// Vượt Hố Đáp Án (cat "all"): đề ở trên, bên dưới là hàng ô đáp án. Bạn và 15 bạn máy chạy tới ô mình chọn;
// ô đúng thì đứng vững được điểm, ô sai thì nắp hố mở ra và nhân vật rơi xuống. Ai tới ô đúng đầu tiên được thêm 1 điểm.
// Nạp sau ga.js (dùng GA.heroG cho nhân vật toàn thân, G4 cho nguồn câu hỏi/CSS/âm thanh).
(() => {
  const SYM = `<symbol id="i-dv-hole" viewBox="0 0 24 24"><ellipse cx="12" cy="15" rx="8" ry="4"/><path d="M4 15V9a8 4 0 0 1 16 0v6"/><path d="M9 4.5 12 1l3 3.5"/></symbol>`;
  const sp = document.createElement("div");
  sp.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  sp.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="0" height="0" style="position:absolute">${SYM}</svg>`;
  document.body.prepend(sp);
  G4.css("holecss", `.clk{display:inline-flex;align-items:center;justify-content:center;min-width:3.2em;padding:2px 12px;border-radius:999px;background:#fff6dc;border:3px solid #3a2412;font-weight:800;font-size:1.35em;color:#2a1410;font-variant-numeric:tabular-nums}.clk.low{background:#c0392b;color:#fff;animation:clkp .5s ease-in-out infinite alternate}@keyframes clkp{to{transform:scale(1.1)}}.hlg .dv-svg{touch-action:none;cursor:pointer}.hlg .dv-svg.fit{width:min(100%,max(340px,calc((100vh - 190px) * 1.2)))}`);
})();

Games.hole = {
  diff: true,
  diffNote: ["6 vòng, bot hay chọn sai.", "8 vòng, bot đúng khoảng 4 phần 10.", "10 vòng, bot chọn đúng nhiều hơn nên khó đoán hơn."],
  id: "hole", name: "Vượt Hố Đáp Án", icon: "", cat: "all",
  desc: "Đề ở trên, phía dưới là các ô đáp án. Có 10 giây để đọc đề và điều khiển nhân vật chạy lên ô bạn chọn. Hết giờ, ô sai mở hố và ai đứng trên đó rơi xuống. Đua cùng 15 bạn máy.",
  how: "Đọc đề ở trên rồi điều khiển nhân vật chạy lên ô đáp án bạn chọn: chạm hoặc giữ ngón tay trong sân, hoặc kéo nút đỏ ở dưới (điện thoại), hoặc dùng phím mũi tên / WASD (máy tính). Bạn có 10 giây, được đổi ô thoải mái. Hết 10 giây, các hố mới mở: đứng trên ô đúng thì được 1 điểm, ai đứng ô đúng sớm nhất được thêm 1 điểm; đứng trên ô sai thì rơi xuống hố, không điểm. Hết các vòng, ai nhiều điểm nhất thắng; hạng 1 được 3 sao, hạng 2 được 2 sao, hạng 3 được 1 sao.",
  available: (u, ctx) => !!ctx && TongOn.makers(u.words, ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const esc = G4.esc;
    const DIR = "来去上下进出回过起", ambiguous = (q) => q.opts.filter((o) => o.length === 1 && DIR.includes(o)).length >= 2;
    const okq = (q) => q.kind !== "Nghe" && !ambiguous(q) && q.opts.length >= 3 && q.opts.length <= 4 && q.opts.every((o) => typeof o === "string" && o.length >= 1 && G4.wid(o, 24) <= 168);
    const src = G4.source(words, ctx, okq);
    const first = src.next();
    if (!first) return done({ correct: 0, total: 0, stars: 0, win: false });
    let pendingQ = first;
    const NR = Core.dpick([6, 8, 10]), TLIM = 10, BACC = Core.dpick([0.28, 0.38, 0.5]), PSP = 175;
    const W = 640, H = 520, NS = "http://www.w3.org/2000/svg";
    const NAMES = ["Bạn", "Long", "Giới", "Sa", "Hài", "Sư", "Mèo", "Gà", "Thỏ", "Cáo", "Mã", "Sĩ", "Hiệp", "Tử", "Chúa", "Đẩu"], MASC = ["", "rong", "bajie", "shatang", "honghai", "tangseng", "meo", "gautruc", "tho", "cao", "ngua", "vosi", "hiepkhach", "hoangtu", "congchua", "bacdau"], COLS = ["#7a4a8a", "#e2682f", "#c0392b", "#3fa58a", "#2f6fb5", "#b0892a", "#d0568f", "#4a4a4a", "#1f8a70", "#8a3fa5", "#c97a1e", "#2a9fbf", "#a33a3a", "#5a7a2a", "#6a5acd", "#b5486a"], HS = 1.25;
    const STX = COLS.map((c, i) => 50 + (i % 8) * 77.1), SRY = COLS.map((c, i) => i < 8 ? 446 : 490), STY = 470, TY = 64, TH = 150, TW = 142, slots = [0, 0, 0, 0];
    root.innerHTML = `<div class="dv hlg"><div class="dv-hud"><span id="hr"></span><span class="clk" id="clk">10</span><span id="hs"></span></div>
      <div class="tbar"><i id="hb"></i></div>
      <div class="dv-cap" id="cap" style="margin:2px 0"></div><div class="dv-q" id="q"></div><div class="msg" id="mg" style="margin:0 0 4px">&nbsp;</div>
      <svg class="dv-svg fit" id="sv" viewBox="0 0 ${W} ${H}" role="group" aria-label="Sân vượt hố"></svg>
      <div class="ga-pad" id="pad" aria-label="Cần điều khiển"><i id="knob"></i></div>
      <p class="note" style="text-align:center;margin-bottom:10px">Có 10 giây: chạy lên ô bạn chọn rồi đứng yên. Hết giờ ô sai mới mở hố. Điện thoại: kéo nút đỏ hoặc chạm vào sân. Máy tính: mũi tên hoặc WASD.</p></div>`;
    const $ = (s) => root.querySelector(s), sv = $("#sv");
    const mine = (() => { try { return Avatar.mine(); } catch (e) { return { mascot: "wukong" }; } })();
    sv.innerHTML = `<rect width="${W}" height="${H}" fill="#8fcf5a"/><path d="M0 290h${W}M0 380h${W}" stroke="#80c04d" stroke-width="22" opacity=".5"/>
      <rect x="18" y="${TY - 24}" width="${W - 36}" height="${TH + 48}" rx="16" fill="#b78652" stroke="#3a2412" stroke-width="3"/>
      <rect x="18" y="${TY + TH + 90}" width="${W - 36}" height="150" rx="14" fill="#e9c98d" opacity=".55"/>
      <g id="tiles"></g><g id="hs2"></g>`;
    const tilesG = sv.querySelector("#tiles"), hsG = sv.querySelector("#hs2");
    const heroes = NAMES.map((name, i) => {
      const g = document.createElementNS(NS, "g"); g.innerHTML = GA.heroG(COLS[i], name, i ? { mascot: MASC[i] } : mine); hsG.appendChild(g);
      const nmE = g.querySelector(".ga-nm"); if (nmE) { nmE.setAttribute("font-size", "10"); nmE.setAttribute("stroke-width", "2.4"); nmE.textContent = name; }
      return { i, name, col: COLS[i], bot: i > 0, x: STX[i], y: SRY[i], sy: SRY[i], sx: STX[i], tx: null, ty: null, on: -1, since: 0, state: "play", t: 0, score: 0, g, thinkAt: 0, will: 0, face: 0, sp: i ? 105 + Math.random() * 45 : PSP, acc: BACC * (0.55 + Math.random() * 0.9) };
    });
    const joy = [0, 0], keys = {};
    let q = null, tiles = [], round = 0, phase = "idle", t = 0, over = false, raf = 0, last = 0, timers = [], hits = 0, down = false;
    const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
    const place = (h, sc, rot, op) => { h.g.setAttribute("transform", `translate(${h.x.toFixed(1)},${h.y.toFixed(1)}) rotate(${rot || 0}) scale(${((sc == null ? 1 : sc) * HS).toFixed(3)})`); h.g.style.opacity = op == null ? 1 : op; };
    const msg = (s) => { $("#mg").textContent = s; };
    const scoreTxt = () => { $("#hs").textContent = `Điểm: ${heroes[0].score}`; };
    const tileAt = (h) => { for (let k = 0; k < tiles.length; k++) { const T = tiles[k]; if (h.x > T.x + 4 && h.x < T.x + TW - 4 && h.y > TY + 40 && h.y < TY + TH + 8) return k; } return -1; };

    function drawTile(k) {
      const T = tiles[k], x = T.x, y = TY, w = TW, h = TH, cx = x + w / 2, cy = y + h / 2;
      let s;
      if (T.open) {
        s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#5a3a1a" stroke="#3a2412" stroke-width="3"/><ellipse cx="${cx}" cy="${cy + 4}" rx="${w / 2 - 14}" ry="${h / 2 - 14}" fill="#1a0e08" stroke="#8a5a2c" stroke-width="4"/><ellipse cx="${cx}" cy="${cy + 10}" rx="${w / 2 - 30}" ry="${h / 2 - 28}" fill="#000" opacity=".55"/>
          <text x="${cx}" y="${y + h + 17}" text-anchor="middle" font-size="15" font-weight="800" fill="#c0392b" stroke="#fff" stroke-width="3" paint-order="stroke">Hố</text>`;
      } else {
        const good = T.reveal && T.ok, fill = good ? "#7fd18b" : "#f3dfb0", fs = Math.min(30, 30 * (w - 22) / Math.max(1, G4.wid(T.z, 30)));
        s = `<rect x="${x}" y="${y + 6}" width="${w}" height="${h}" rx="12" fill="rgba(0,0,0,.22)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${good ? "#2f7d3b" : T.mine ? "#c0392b" : "#3a2412"}" stroke-width="${good || T.mine ? 5 : 3}"/>
          <path d="M${x + 10} ${y + 28}h${w - 20}M${x + 10} ${y + h - 28}h${w - 20}" stroke="#c9a566" stroke-width="2" opacity="${good ? 0 : 1}"/>
          <text x="${x + 14}" y="${y + 22}" font-size="15" font-weight="800" fill="#7a4a1e">${k + 1}</text>
          <text x="${cx}" y="${y + 40}" text-anchor="middle" dominant-baseline="central" font-size="${Math.min(fs, 27).toFixed(1)}" font-weight="800" fill="#2a1410">${esc(T.z)}</text>
          ${good ? `<path d="M${cx - 16} ${y + h - 18}l9 9 21-22" fill="none" stroke="#2f7d3b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` : ""}`;
      }
      T.g.innerHTML = s;
    }
    function newRound() {
      q = pendingQ || src.next(); pendingQ = null;
      if (!q) return finish();
      round++; t = 0; phase = "play"; slots.fill(0);
      tilesG.innerHTML = ""; tiles = [];
      const n = q.opts.length, gap = (W - 36 - n * TW) / (n + 1);
      q.opts.forEach((z, k) => {
        const g = document.createElementNS(NS, "g"); tilesG.appendChild(g);
        tiles.push({ z, ok: z === q.ans, x: 18 + gap + k * (TW + gap), open: false, reveal: false, mine: false, g }); drawTile(k);
      });
      heroes.forEach((h) => { h.x = h.sx; h.y = h.sy; h.tx = h.ty = null; h.on = -1; h.since = 0; h.state = "play"; h.t = 0; h.thinkAt = h.bot ? 1 + Math.random() * 6 : 0; h.will = Math.random() < h.acc ? 1 : 0; h.repick = Math.random() < 0.4 ? 3 + Math.random() * 3.5 : 0; h.picked = false; place(h); });
      $("#cap").textContent = G4.captionOf(q, "Chọn"); $("#q").innerHTML = q.q.replace(/<div class="py">[^<]*<\/div>/, "");
      $("#hr").textContent = `Vòng ${round}/${NR}`; msg("Đọc đề rồi chạy lên ô bạn chọn. Hết 10 giây mới biết đúng sai."); scoreTxt();
      const bar = $("#hb"); bar.style.transition = "none"; bar.style.width = "100%"; void bar.offsetWidth; bar.style.transition = `width ${TLIM}s linear`; bar.style.width = "0%";
    }
    function resolve() {
      phase = "gap";
      const okIdx = tiles.findIndex((T) => T.ok); let best = null;
      heroes.forEach((h) => { h.on = tileAt(h); if (h.on === okIdx && (!best || h.since < best.since)) best = h; });
      tiles.forEach((T, k) => { if (!T.ok) { T.open = true; } T.mine = false; T.reveal = T.ok; drawTile(k); });
      let fell = 0;
      heroes.forEach((h) => {
        if (h.on === okIdx) { h.state = "safe"; h.t = 0; h.score += 1; if (h === best) h.score += 1; }
        else if (h.on >= 0) { h.state = "fall"; h.t = 0; fell++; }
        else h.state = "idle";
      });
      const me = heroes[0]; scoreTxt();
      if (me.on === okIdx) { hits++; Core.sfx(true); Core.speak(q.say || ""); G4.play("pop"); if (q.rec) Core.record(q.rec, true); msg("Đúng rồi! " + (q.why || "") + (best === me ? " Bạn tới sớm nhất, +1 điểm thưởng!" : "")); }
      else { Core.sfx(false); G4.play("bop"); if (q.rec) Core.record(q.rec, false); msg((me.on >= 0 ? "Ô sai rồi, bạn lọt hố! " : "Hết giờ mà bạn chưa đứng trên ô nào. ") + "Đáp án đúng: " + q.ans + ". " + (q.why || "")); }
      later(() => { if (!over) { round >= NR ? finish() : newRound(); } }, 3000);
    }
    function frame(ts) {
      if (over) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
      if (phase === "play") {
        t += dt;
        { const c = $("#clk"), left = Math.max(0, Math.ceil(TLIM - t)); if (c.textContent !== String(left)) { c.textContent = left; c.classList.toggle("low", left <= 3); } }
        const me = heroes[0];
        let kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
        if (Math.abs(joy[0]) + Math.abs(joy[1]) > 0.05) { kx = joy[0]; ky = joy[1]; }
        if (kx || ky) { const d = Math.hypot(kx, ky) || 1, m = Math.min(1, d); me.x += kx / d * m * me.sp * dt; me.y += ky / d * m * me.sp * dt; me.tx = null; me.face = kx; }
        else if (me.tx != null) { const dx = me.tx - me.x, dy = me.ty - me.y, d = Math.hypot(dx, dy), st = me.sp * dt; if (d <= st) { me.x = me.tx; me.y = me.ty; me.tx = null; } else { me.x += dx / d * st; me.y += dy / d * st; } }
        heroes.forEach((h) => {
          if (h.bot) {
            if (!h.picked && t >= h.thinkAt) { h.picked = true; const okIdx = tiles.findIndex((T) => T.ok), bad = tiles.map((T, k) => k).filter((k) => !tiles[k].ok), k = h.will ? okIdx : bad[Math.floor(Math.random() * bad.length)], T = tiles[k], n = slots[k]++; h.tx = T.x + TW / 2 + ((n % 4) - 1.5) * 32; h.ty = TY + TH - 12 - Math.floor(n / 4) * 30; }
            if (h.repick && t >= h.repick) { h.repick = 0; const k = Math.floor(Math.random() * tiles.length), T = tiles[k], n = slots[k]++; h.tx = T.x + TW / 2 + ((n % 4) - 1.5) * 32; h.ty = TY + TH - 12 - Math.floor(n / 4) * 30; }
            if (h.tx != null) { const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy), st = h.sp * dt; if (d <= st) { h.x = h.tx; h.y = h.ty; h.tx = null; } else { h.x += dx / d * st; h.y += dy / d * st; } }
          }
          h.x = Math.max(24, Math.min(W - 24, h.x)); h.y = Math.max(TY + 20, Math.min(H - 16, h.y));
          const on = tileAt(h); if (on !== h.on) { h.on = on; h.since = t; if (h === me) { tiles.forEach((T, k) => { T.mine = k === on; drawTile(k); }); } }
          const moving = h.bot ? h.tx != null : (h.tx != null || kx || ky);
          place(h, 1, moving ? Math.sin(ts / 70 + h.i) * 4 : 0);
        });
        if (t >= TLIM) resolve();
        return;
      }
      for (const h of heroes) {
        if (h.state === "safe") { h.t += dt; h.g.setAttribute("transform", `translate(${h.x.toFixed(1)},${(h.y - Math.abs(Math.sin(h.t * 7)) * Math.max(0, 14 - h.t * 6)).toFixed(1)}) scale(${HS})`); }
        else if (h.state === "fall") { h.t += dt; const k = Math.min(1, h.t / 0.8); h.g.setAttribute("transform", `translate(${h.x.toFixed(1)},${(h.y + k * 30).toFixed(1)}) rotate(${(k * 200).toFixed(0)}) scale(${((1 - 0.92 * k) * HS).toFixed(3)})`); h.g.style.opacity = 1 - k; }
      }
    }
    function svgPt(e) { const r = sv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
    const setTarget = (e) => { if (phase !== "play") return; const [x, y] = svgPt(e), h = heroes[0]; h.tx = x; h.ty = y; };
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
      if (over || phase === "end") return; phase = "end";
      const me = heroes[0], rank = 1 + heroes.filter((h) => h !== me && h.score > me.score).length;
      const stars = me.score > 0 ? Math.max(0, 4 - rank) : 0;
      msg(`Kết thúc: ${heroes.slice().sort((a, b) => b.score - a.score).slice(0, 4).map((h) => h.name + " " + h.score).join(" · ")}`);
      later(() => { over = true; cancelAnimationFrame(raf); done({ correct: hits, total: NR, stars, win: stars > 0 }); }, 1500);
    }
    root._cleanup = () => { over = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); document.removeEventListener("keydown", kd); document.removeEventListener("keyup", ku); Core.stopSpeak && Core.stopSpeak(); };
    scoreTxt(); newRound(); raf = requestAnimationFrame(frame);
  },
};
