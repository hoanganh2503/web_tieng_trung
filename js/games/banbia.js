// Bắn Bia Đáp Án (cat "all"): đề ở trên, các tấm bia mang đáp án chạy qua chạy lại, ngắm và bắn trúng bia đúng.
// Bắn nhầm bia hoặc hết giờ thì mất tim. Cần G4 (dao.js) nạp trước; dùng hearts, GQ như can.js.
(() => {
  const SYM = `<symbol id="i-dv-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></symbol>`;
  const sp = document.createElement("div");
  sp.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  sp.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="0" height="0" style="position:absolute">${SYM}</svg>`;
  document.body.prepend(sp);
  G4.css("bbcss", `.clk{display:inline-flex;align-items:center;justify-content:center;min-width:3.2em;padding:2px 12px;border-radius:999px;background:#fff6dc;border:3px solid #3a2412;font-weight:800;font-size:1.35em;color:#2a1410;font-variant-numeric:tabular-nums}.clk.low{background:#c0392b;color:#fff;animation:clkp .5s ease-in-out infinite alternate}@keyframes clkp{to{transform:scale(1.1)}}.bb .dv-svg{touch-action:none;cursor:crosshair}.bb .dv-svg.fit{width:min(100%,max(340px,calc((100vh - 260px) * 1.52)))}.bb .dv-svg.hit{animation:cdvhit .35s ease-out}`);
})();

Games.banbia = {
  diff: true,
  diffNote: ["4 tim, 8 vòng, 16 giây, bia chậm.", "3 tim, 10 vòng, 13 giây.", "2 tim, 12 vòng, 10 giây, bia nhanh."],
  id: "banbia", name: "Bắn Bia Đáp Án", icon: "", cat: "all",
  desc: "Đề ở trên, các tấm bia mang đáp án chạy qua chạy lại. Ngắm và bắn trúng bia đúng. Bắn nhầm bia hoặc hết giờ thì mất tim.",
  how: "Mỗi vòng có một câu hỏi ở trên và vài tấm bia, mỗi bia mang một đáp án, chạy qua chạy lại. Di chuột để ngắm rồi bấm chuột để bắn (điện thoại: chạm thẳng vào bia). Bắn trúng bia đúng thì qua vòng. Bắn trúng bia sai hoặc hết giờ thì mất 1 tim, bắn trượt không bị phạt nhưng phải chờ một nhịp mới bắn tiếp. Hết tim thì thua, qua hết các vòng thì thắng, càng nhiều tim còn lại càng nhiều sao.",
  available: (u, ctx) => !!ctx && TongOn.makers(u.words, ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const esc = G4.esc, SVGNS = "http://www.w3.org/2000/svg";
    const okq = (q) => q.kind !== "Nghe" && q.opts.length >= 3 && q.opts.length <= 4 && q.opts.every((o) => typeof o === "string" && G4.wid(o, 26) <= 118);
    const src = G4.source(words, ctx, okq);
    const L0 = Core.dpick([4, 3, 2]), NR = Core.dpick([8, 10, 12]), TLIM = Core.dpick([16, 13, 10]), SPD = Core.dpick([0.7, 1, 1.3]), R = 50;
    const W = 640, H = 420;
    root.innerHTML = `<div class="dv bb"><div class="dv-hud"><span id="hr2"></span><span class="clk" id="clk">0</span><span id="sc"></span><span id="wv"></span></div>
      <div class="tbar"><i id="tb"></i></div>
      <div class="dv-cap" id="cap"></div><div class="dv-q" id="q"></div>
      <svg class="dv-svg fit" id="sv" viewBox="0 0 ${W} ${H}" role="group" aria-label="Trường bắn">
        <rect width="${W}" height="${H}" fill="#bfe4f2"/><path d="M0 150q90-34 180-6t160-8 150 6 150-8V400H0z" fill="#8cc08b"/><rect y="300" width="${W}" height="120" fill="#c9a66a"/><path d="M0 300h${W}" stroke="#3a2412" stroke-width="3"/>
        <g id="tg"></g><g id="holes"></g><g id="cx" style="pointer-events:none"><circle r="22" fill="none" stroke="#c0392b" stroke-width="3"/><path d="M-30 0h-10M30 0h10M0-30v-10M0 30v10" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/><circle r="2.4" fill="#c0392b"/></g>
      </svg>
      <div class="msg" id="mg">&nbsp;</div></div>`;
    const $ = (s) => root.querySelector(s), sv = $("#sv"), tg = $("#tg"), holes = $("#holes"), cx = $("#cx");
    let lives = L0, correct = 0, round = 0, q = null, targets = [], phase = "idle", t = 0, over = false, raf = 0, last = 0, timers = [], cool = 0, mx = W / 2, my = H / 2, hint = false;
    const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
    const hud = () => { $("#hr2").innerHTML = hearts(lives, L0); $("#sc").textContent = `Trúng ${correct}/${round}`; $("#wv").textContent = `Vòng ${Math.max(1, round)}/${NR}`; };
    const msg = (s) => { $("#mg").textContent = s; };
    const targetG = (T) => {
      const fs = Math.min(26, 26 * 92 / Math.max(1, G4.wid(T.z, 26)));
      return `<ellipse cy="${R + 6}" rx="${R * 0.6}" ry="6" fill="rgba(0,0,0,.2)"/><rect x="-5" y="${R - 6}" width="10" height="${(300 - 0)}" fill="#7a4a1e" opacity="0"/>
        <circle r="${R}" fill="#fffdf4" stroke="#3a2412" stroke-width="3.2"/><circle r="${R - 9}" fill="#d9482f" stroke="#3a2412" stroke-width="2"/><circle r="${R - 20}" fill="#fffdf4" stroke="#3a2412" stroke-width="2"/>
        <text y="1" text-anchor="middle" dominant-baseline="central" font-size="${fs.toFixed(1)}" font-weight="800" fill="#2a1410" stroke="#fffdf4" stroke-width="3.4" paint-order="stroke">${esc(T.z)}</text>`;
    };
    function newRound() {
      q = src.next();
      if (!q) return finish(true);
      round++; t = 0; phase = "play"; targets = []; tg.innerHTML = ""; holes.innerHTML = "";
      const n = q.opts.length, lane = W / n;
      Core.shuffle(q.opts.slice()).forEach((z, k) => {
        const g = document.createElementNS(SVGNS, "g"); g.innerHTML = targetG({ z }); tg.appendChild(g);
        targets.push({ z, ok: z === q.ans, g, cx: (k + 0.5) * lane, cy: 190, ax: Math.min(lane / 2 - R - 4, 40 + Math.random() * 20), ay: 60 + Math.random() * 25, fx: (0.55 + Math.random() * 0.6) * SPD, fy: (0.7 + Math.random() * 0.7) * SPD, px: Math.random() * 6.28, py: Math.random() * 6.28, dead: false, k: 1 });
      });
      $("#cap").textContent = G4.captionOf(q, "Bắn bia"); $("#q").innerHTML = q.q;
      msg("Ngắm và bắn bia mang đáp án đúng."); hud();
      const bar = $("#tb"); bar.style.transition = "none"; bar.style.width = "100%"; void bar.offsetWidth; bar.style.transition = `width ${TLIM}s linear`; bar.style.width = "0%";
    }
    const pos = (T, tt) => [T.cx + Math.sin(tt * T.fx + T.px) * T.ax, T.cy + Math.sin(tt * T.fy + T.py) * T.ay];
    function loseHeart(text) {
      lives--; sv.classList.remove("hit"); void sv.offsetWidth; sv.classList.add("hit"); Core.sfx(false); G4.play("bop");
      msg(text); hud();
    }
    function endRound(ok, text) {
      phase = "gap"; if (q.rec) Core.record(q.rec, ok); Core.speak(q.say || "");
      tg.querySelectorAll("g").forEach((g, i) => { if (targets[i].ok) g.setAttribute("opacity", "1"); });
      msg(text); hud();
      later(() => { if (over) return; if (lives <= 0) return finish(false); round >= NR ? finish(true) : newRound(); }, 1800);
    }
    function fire(x, y) {
      if (over || phase !== "play" || cool > 0) return;
      cool = 0.28; G4.play("pop");
      const h = document.createElementNS(SVGNS, "g"); h.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      h.innerHTML = `<circle r="9" fill="#ffd34d" opacity=".9"><animate attributeName="r" from="4" to="16" dur=".25s" fill="freeze"/><animate attributeName="opacity" from=".9" to="0" dur=".3s" fill="freeze"/></circle>`;
      holes.appendChild(h); later(() => h.remove(), 400);
      let hit = null;
      targets.forEach((T) => { if (T.dead) return; const [px, py] = pos(T, t), d = Math.hypot(px - x, py - y); if (d <= R && (!hit || d < hit.d)) hit = { T, d }; });
      if (!hit) return;
      const T = hit.T; T.dead = true; T.hitAt = t;
      const hole = document.createElementNS(SVGNS, "circle"); hole.setAttribute("cx", x.toFixed(1)); hole.setAttribute("cy", y.toFixed(1)); hole.setAttribute("r", "4"); hole.setAttribute("fill", "#2a1410"); holes.appendChild(hole);
      if (T.ok) { correct++; Core.sfx(true); endRound(true, "Trúng bia đúng! " + q.why); }
      else { T.g.setAttribute("opacity", ".35"); loseHeart("Bia sai rồi! Đáp án đúng: " + q.ans + ". " + q.why); if (lives <= 0) endRound(false, "Hết tim rồi. Đáp án đúng: " + q.ans + ". " + q.why); else if (q.rec) Core.record(q.rec, false), q.rec = null; }
    }
    function frame(now) {
      if (over) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; if (cool > 0) cool -= dt;
      if (phase === "play") {
        t += dt; { const c = $("#clk"), left = Math.max(0, Math.ceil(TLIM - t)); if (c.textContent !== String(left)) { c.textContent = left; c.classList.toggle("low", left <= 3); } }
        if (t >= TLIM) { loseHeart("Hết giờ rồi. Đáp án đúng: " + q.ans + ". " + q.why); if (lives <= 0) endRound(false, "Hết tim rồi. Đáp án đúng: " + q.ans + ". " + q.why); else endRound(false, "Hết giờ rồi. Đáp án đúng: " + q.ans + ". " + q.why); }
      }
      if (phase !== "idle") targets.forEach((T) => { const [x, y] = pos(T, T.dead && phase !== "play" ? T.hitAt || t : T.dead ? T.hitAt : t); T.g.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`); });
      cx.setAttribute("transform", `translate(${mx.toFixed(1)},${my.toFixed(1)})`);
    }
    const svgPt = (e) => { const r = sv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    sv.addEventListener("pointermove", (e) => { [mx, my] = svgPt(e); });
    sv.addEventListener("pointerdown", (e) => { e.preventDefault(); [mx, my] = svgPt(e); fire(mx, my); });
    function finish(win) {
      if (over) return; over = true; cancelAnimationFrame(raf); phase = "end";
      const stars = win ? Math.max(1, GQ.starsByLives(lives, L0)) : 0;
      msg(win ? "Qua hết các vòng!" : "Hết tim rồi!");
      later(() => done({ correct, total: Math.max(round, 1), stars, win }), 900);
    }
    root._cleanup = () => { over = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); Core.stopSpeak && Core.stopSpeak(); };
    hud(); newRound(); raf = requestAnimationFrame(frame);
  },
};
