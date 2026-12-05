// Bay Qua Cột (kiểu Flappy): Ngộ Không cưỡi cân đẩu vân bay tự động, chạm / Space để bay lên, vào cửa có đáp án đúng.
// Dùng GQ.source (boss.js) nên câu hỏi trộn, không lặp, theo bộ sinh chung của Unit.
G4.css("flfix", `.fl-q{position:sticky!important;top:0;z-index:6;background:var(--card,#fff);box-shadow:0 4px 10px rgba(0,0,0,.12)}`);
Games.bayqua = {
  diff: true,
  diffNote: ["5 tim, 10 cột, bay chậm.", "4 tim, 12 cột.", "3 tim, 14 cột, bay nhanh."],
  id: "bayqua", name: "Bay Qua Cột", icon: "", cat: "all",
  desc: "Ngộ Không cưỡi cân đẩu vân, chạm để bay lên, chui qua cửa có đáp án đúng. Sai cửa hoặc đụng cột mất tim, càng bay càng nhanh.",
  how: "Ngộ Không bay tự động về phía trước. Chạm vào màn hình (hoặc bấm Space, mũi tên lên) để bay lên, thả ra thì rơi xuống. Mỗi cặp cột có hai cửa, mỗi cửa một đáp án: bay qua cửa có đáp án đúng cho câu hỏi ở phía trên. Vào cửa sai hoặc đâm vào cột thì mất một tim. Qua hết các cột khi còn tim là thắng.",
  available: (u, ctx) => !!ctx && TongOn.makers(u.words, ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const src = GQ.source(words, ctx), esc = GQ.esc;
    const N = Core.dpick([10, 12, 14]), L0 = Core.dpick([5, 4, 3]), V0 = Core.dpick([80, 95, 115]);
    root.innerHTML = `<div class="fl">
      <div class="fl-hud"><span id="fp">Cột 0/${N}</span><span id="fh"></span></div>
      <div class="qbox fl-q" id="q"></div>
      <div class="fl-wrap" id="wr"><canvas id="cv"></canvas>
        <div class="fl-go" id="go"><b>Chạm để bay</b><small>Giữ nhịp chạm để lên, thả để rơi. Chui vào cửa có đáp án đúng.</small></div></div>
      <div class="msg fl-msg" id="mg">&nbsp;</div></div>`;
    const $ = (s) => root.querySelector(s), cv = $("#cv"), ctx2 = cv.getContext("2d"), wr = $("#wr");
    let W = 0, H = 0, dpr = 1, raf = 0, last = 0, run = false, started = false, over = false, paused = false, hold = false, io = null;
    let lives = L0, passed = 0, correct = 0, total = 0, combo = 0, dist = 0, invul = 0, flash = 0, shake = 0;
    const hero = { x: 0, y: 0, vy: 0, r: 15 };
    const pillars = [], puffs = [];
    let made = 0, cur = null, msgT = 0, endT = 0, cc = null;
    const colors = () => { const cs = getComputedStyle(root); const g = (n, d) => (cs.getPropertyValue(n) || d).trim() || d; return { sky: g("--sky", "#e4ecdd"), card: g("--card", "#fff"), fg: g("--fg", "#3a2a1d"), line: g("--line", "#e7dfcf"), red: g("--red", "#b3302a"), gold: g("--gold", "#c8962e"), dark: document.documentElement.dataset.theme === "dark" }; };
    const img = new Image();
    img.src = "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 62"><path d="M10 56a9 9 0 0 1 2-17 12 12 0 0 1 22-3 10 10 0 0 1 17 7 8 8 0 0 1 3 13z" fill="#ffe9a8" stroke="#d9a21b" stroke-width="2.5"/><path d="M18 50q8 3 16 0M38 48q6 3 12 0" stroke="#d9a21b" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M30 10q-3-9 4-10M42 10q3-9-4-10" stroke="#c0392b" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="19" cy="26" r="6" fill="#8a5a2b" stroke="#3a2412" stroke-width="2.4"/><circle cx="53" cy="26" r="6" fill="#8a5a2b" stroke="#3a2412" stroke-width="2.4"/><circle cx="36" cy="26" r="16" fill="#8a5a2b" stroke="#3a2412" stroke-width="2.6"/><path d="M36 17c-9 0-13 6-13 12s5 10 13 10 13-4 13-10-4-12-13-12z" fill="#f1c58f"/><path d="M20 17q16-12 32 0" fill="none" stroke="#f2c230" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="27" r="2.4" fill="#2a1410"/><circle cx="42" cy="27" r="2.4" fill="#2a1410"/><path d="M31 34q5 4 10 0" fill="none" stroke="#2a1410" stroke-width="2.2" stroke-linecap="round"/></svg>`);

    // ----- kích thước canvas (hợp điện thoại 375px), vẽ nét theo dpr -----
    function size() {
      const w = Math.max(280, Math.min(640, wr.clientWidth || root.clientWidth || 360));
      const h = Math.max(320, Math.min(500, (window.innerHeight || 700) - 360));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const oldH = H; W = w; H = h;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + "px"; cv.style.height = H + "px";
      hero.x = Math.round(W * 0.26); hero.y = oldH ? (hero.y / oldH) * H : H / 2;
      draw();
    }
    const door = () => { const hd = Math.max(122, H * 0.31), t1 = H * 0.05, b2 = H * 0.95; return { hd, t1, b1: t1 + hd, t2: b2 - hd, b2 }; };

    // ----- chữ trong tấm biển: tự xuống dòng, co cỡ chữ -----
    function wrap(text, maxW, font) {
      ctx2.font = font;
      const toks = String(text).match(/[㐀-鿿＀-￯。，！？、]|[^\s㐀-鿿]+|\s+/g) || [text], lines = []; let ln = "";
      for (const t of toks) {
        if (t.trim() === "" && !ln) continue;
        if (ctx2.measureText(ln + t).width <= maxW || !ln) ln += t; else { lines.push(ln.trim()); ln = t.trim(); }
      }
      if (ln) lines.push(ln.trim());
      return lines;
    }
    function layoutLabel(text, pw, ph) {
      for (let fs = 20; fs >= 10; fs--) {
        const font = `700 ${fs}px "Noto Serif SC", "Noto Serif", sans-serif`, lines = wrap(text, pw - 14, font);
        if (lines.length * fs * 1.22 <= ph - 8 && lines.every((l) => ctx2.measureText(l).width <= pw - 12)) return { font, fs, lines };
      }
      const fs = 10, font = `700 ${fs}px sans-serif`; let lines = wrap(text, pw - 14, font).slice(0, Math.max(1, Math.floor((ph - 8) / (fs * 1.22))));
      return { font, fs, lines };
    }

    // ----- cột -----
    function addPillar(x) {
      const q = src.next(); if (!q) return null;
      const wrongs = q.opts.filter((o) => o !== q.ans), wrong = wrongs[Math.floor(Math.random() * wrongs.length)];
      const topCorrect = Math.random() < 0.5;
      const p = { x, w: 56, q, a: topCorrect ? q.ans : wrong, b: topCorrect ? wrong : q.ans, ok: topCorrect ? 1 : 2, done: false, idx: made++ };
      pillars.push(p); return p;
    }
    function showQ(p) {
      cur = p; const q = $("#q"); if (!p) { q.innerHTML = ""; return; }
      q.innerHTML = `<div class="kind">${esc(p.q.kind)} · cột ${Math.min(N, p.idx + 1)}/${N}</div>${p.q.q}`;
      if (p.q.listen) {
        const s = document.createElement("button"); s.type = "button"; s.className = "spk fl-spk"; s.innerHTML = ic("volume-2"); s.onclick = (e) => { e.stopPropagation(); Core.speak(p.q.listen); };
        q.insertBefore(s, q.firstChild); setTimeout(() => cur === p && Core.speak(p.q.listen), 30);
      }
    }
    const hud = () => { $("#fp").textContent = `Cột ${Math.min(passed + 1, N)}/${N}` + (combo >= 3 ? ` · chuỗi ${combo}` : ""); $("#fh").innerHTML = hearts(lives, L0); };
    const say = (t, ms) => { $("#mg").innerHTML = t; msgT = ms || 2500; };
    function resolve(p, ok, why, timeout) {
      if (p.done) return; p.done = true; total++; passed++;
      if (p.q.rec) Core.record(p.q.rec, ok);
      Core.sfx(ok);
      if (ok) { correct++; combo++; say("Đúng rồi! " + esc(p.q.why || ""), 2200); Core.speak(p.q.say || ""); }
      else {
        combo = 0; hurt();
        say((why || "Sai rồi! ") + esc(p.q.why || ""), 3200); GQ.play("whoosh");
      }
      const nx = pillars.find((x) => !x.done); showQ(nx || null);
      hud();
      if (passed >= N) { endT = 1.1; }
    }
    function hurt() {
      lives--; invul = 1.2; flash = 1; shake = 0.25; hero.vy = -240;
      if (lives <= 0) { over = true; endT = 1.0; }
      hud();
    }

    // ----- vòng lặp -----
    function flap() {
      if (over || paused || hold) return;
      if (!started) { started = true; $("#go").classList.add("off"); try { $("#q").scrollIntoView({ block: "start" }); } catch (e) {} showQ(pillars.find((x) => !x.done) || null); }
      hero.vy = -380;
      for (let i = 0; i < 3; i++) puffs.push({ x: hero.x - 14, y: hero.y + 18, vx: -40 - Math.random() * 40, vy: 20 + Math.random() * 30, a: 0.7, r: 3 + Math.random() * 3 });
    }
    function step(dt) {
      const D = door(), V = V0 + Math.min(passed * 3, 45);
      if (!started) { hero.y = H / 2 + Math.sin(performance.now() / 300) * 8; hero.vy = 0; }
      else {
        hero.vy = Math.min(560, hero.vy + 1150 * dt); hero.y += hero.vy * dt;
        if (hero.y < hero.r) { hero.y = hero.r; hero.vy = Math.max(0, hero.vy); }
        if (hero.y > H - hero.r) { hero.y = H - hero.r; hero.vy = -360; if (invul <= 0 && !over) { hurt(); say("Đừng rơi xuống đất nhé!", 1500); } }
        dist += V * dt;
        pillars.forEach((p) => (p.x -= V * dt));
        invul = Math.max(0, invul - dt); flash = Math.max(0, flash - dt * 2.4); shake = Math.max(0, shake - dt);
        for (const p of pillars) {
          const cx = p.x + p.w / 2, inX = hero.x + hero.r > p.x && hero.x - hero.r < p.x + p.w;
          if (inX && !p.done && !over) {
            const solid = hero.y - hero.r < D.t1 || (hero.y + hero.r > D.b1 && hero.y - hero.r < D.t2) || hero.y + hero.r > D.b2;
            if (solid && invul <= 0) resolve(p, false, "Đụng cột! ");
          }
          if (!p.done && !over && hero.x >= cx) {
            const k = hero.y >= D.t1 && hero.y <= D.b1 ? 1 : hero.y >= D.t2 && hero.y <= D.b2 ? 2 : 0;
            resolve(p, k === p.ok, k ? "Sai cửa! " : "Đụng cột! ");
          }
        }
        while (pillars.length && pillars[0].x + pillars[0].w < -120) pillars.shift();
        // sinh cột kế tiếp
        const spawned = made;
        const lastX = pillars.length ? pillars[pillars.length - 1].x : W;
        if (spawned < N && lastX < W - Math.max(320, W * 0.85)) { if (!addPillar(Math.max(W + 40, lastX + Math.max(320, W * 0.85)))) { if (passed >= 6 && !over) { endT = 0.4; } } }
      }
      puffs.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 1.4; }); while (puffs.length && puffs[0].a <= 0) puffs.shift();
      if (msgT > 0) { msgT -= dt * 1000; if (msgT <= 0 && !over) $("#mg").innerHTML = "&nbsp;"; }
      if (endT > 0) { endT -= dt; if (endT <= 0) finish(); }
    }
    function finish() {
      if (run === "done") return; run = "done"; cancelAnimationFrame(raf);
      const win = lives > 0 && passed >= 1 && (passed >= N || correct >= passed / 2);
      const stars = win ? Math.max(1, GQ.starsByLives(lives, L0)) : 0;
      done({ correct, total, stars, win });
    }

    // ----- vẽ -----
    function rr(x, y, w, h, r) { ctx2.beginPath(); if (ctx2.roundRect) ctx2.roundRect(x, y, w, h, r); else { ctx2.moveTo(x + r, y); ctx2.arcTo(x + w, y, x + w, y + h, r); ctx2.arcTo(x + w, y + h, x, y + h, r); ctx2.arcTo(x, y + h, x, y, r); ctx2.arcTo(x, y, x + w, y, r); ctx2.closePath(); } }
    function draw() {
      if (!W) return; cc = cc || colors();
      const c = ctx2, D = door(); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sx = shake > 0 ? (Math.random() - 0.5) * 8 * shake * 4 : 0, sy = shake > 0 ? (Math.random() - 0.5) * 6 * shake * 4 : 0;
      c.save(); c.translate(sx, sy);
      c.fillStyle = cc.sky; c.fillRect(-10, -10, W + 20, H + 20);
      // núi xa và mây trôi (parallax theo quãng đường)
      c.fillStyle = cc.dark ? "rgba(255,255,255,.05)" : "rgba(90,60,30,.07)";
      for (let k = 0; k < 2; k++) {
        const off = (dist * (0.1 + k * 0.08)) % 320; c.beginPath(); c.moveTo(-320, H);
        for (let x = -320; x <= W + 320; x += 40) c.lineTo(x - off, H - 40 - k * 30 - 34 * Math.abs(Math.sin((x + k * 90) / 90)));
        c.lineTo(W + 320, H); c.closePath(); c.fill();
      }
      c.fillStyle = cc.dark ? "rgba(255,255,255,.1)" : "rgba(255,255,255,.7)";
      for (let k = 0; k < 4; k++) { const cx = ((k * 190 + 60 - dist * 0.25) % (W + 200) + (W + 200)) % (W + 200) - 100, cy = 40 + (k * 67) % (H * 0.5); c.beginPath(); c.ellipse(cx, cy, 34, 11, 0, 0, 7); c.ellipse(cx + 20, cy - 8, 20, 11, 0, 0, 7); c.fill(); }
      // cột + biển đáp án
      const col = cc.dark ? "#a63a33" : "#b3302a";
      for (const p of pillars) {
        if (p.x > W + 130 || p.x + p.w < -130) continue;
        c.fillStyle = col; c.strokeStyle = "#3a2412"; c.lineWidth = 2;
        const segs = [[0, D.t1], [D.b1, D.t2], [D.b2, H]];
        segs.forEach(([a, b], i) => { if (b - a <= 0) return; c.fillRect(p.x, a, p.w, b - a); c.strokeRect(p.x, a, p.w, b - a);
          c.fillStyle = "#d9a21b"; if (i < 2) c.fillRect(p.x - 4, b - 9, p.w + 8, 9); if (i > 0) c.fillRect(p.x - 4, a, p.w + 8, 9); c.fillStyle = col; });
        c.strokeStyle = "rgba(0,0,0,.18)"; c.lineWidth = 2; for (const gx of [p.x + 18, p.x + 38]) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke(); }
        // biển đáp án đặt giữa mỗi cửa
        [[p.a, D.t1, D.b1], [p.b, D.t2, D.b2]].forEach(([txt, a, b]) => {
          const pw = Math.min(176, W * 0.42), ph = Math.min(b - a - 12, 96);
          const lay = p._l && p._l[txt] ? p._l[txt] : ((p._l = p._l || {})[txt] = layoutLabel(txt, pw, ph));
          const bx = p.x + p.w / 2 - pw / 2, by = (a + b) / 2 - ph / 2;
          c.fillStyle = cc.card; c.globalAlpha = 0.93; rr(bx, by, pw, ph, 10); c.fill(); c.globalAlpha = 1; c.strokeStyle = cc.gold; c.lineWidth = 2; c.stroke();
          c.fillStyle = cc.fg; c.font = lay.font; c.textAlign = "center"; c.textBaseline = "middle";
          const lh = lay.fs * 1.22, y0 = (a + b) / 2 - ((lay.lines.length - 1) * lh) / 2;
          lay.lines.forEach((l, i) => c.fillText(l, bx + pw / 2, y0 + i * lh));
        });
      }
      // khói mây
      puffs.forEach((p) => { c.globalAlpha = Math.max(0, p.a); c.fillStyle = cc.dark ? "#ffe9a8" : "#fff"; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }); c.globalAlpha = 1;
      // Ngộ Không
      if (!(invul > 0 && Math.floor(invul * 12) % 2 === 0)) {
        c.save(); c.translate(hero.x, hero.y + 4); c.rotate(Math.max(-0.45, Math.min(0.6, hero.vy / 700)));
        if (img.complete) c.drawImage(img, -32, -34, 64, 55); else { c.fillStyle = "#8a5a2b"; c.beginPath(); c.arc(0, 0, hero.r, 0, 7); c.fill(); }
        c.restore();
      }
      c.restore();
      if (flash > 0) { c.fillStyle = `rgba(196,80,75,${0.28 * flash})`; c.fillRect(0, 0, W, H); }
    }
    function loop(t) {
      if (run === "done") return;
      raf = requestAnimationFrame(loop);
      if (paused || hold) { last = t; return; }
      let dt = (t - last) / 1000; last = t; if (!(dt > 0)) dt = 0.016; dt = Math.min(dt, 0.05);
      step(Math.min(dt, 0.033)); draw();
    }
    // ----- điều khiển: một ngón (pointer) hoặc phím Space / mũi tên lên / W -----
    const onDown = (e) => { if (e.target.closest(".fl-spk")) return; if (e.cancelable) e.preventDefault(); flap(); };
    const onKey = (e) => {
      if (document.querySelector(".sheet-bg, .modal, .gh-bg") || !root.isConnected) return;
      if (e.code === "Space" || e.code === "ArrowUp" || e.key === "w" || e.key === "W") { if (e.repeat) { e.preventDefault(); return; } e.preventDefault(); flap(); }
    };
    const onVis = () => { paused = document.hidden; last = performance.now(); };
    const onSize = () => { if (run !== "done") { cc = null; size(); } };
    wr.addEventListener("pointerdown", onDown); $("#q").addEventListener("pointerdown", (e) => { if (!e.target.closest(".fl-spk")) onDown(e); });
    document.addEventListener("keydown", onKey, true); document.addEventListener("visibilitychange", onVis); window.addEventListener("resize", onSize);
    try { io = new IntersectionObserver((es) => { const vis = es[0].isIntersecting; if (!started || over) return; const go = $("#go"); if (!vis) { hold = true; go.innerHTML = "<b>Đề đang ở ngoài màn hình</b><small>Cuộn lên để thấy đề, game sẽ chạy tiếp.</small>"; go.classList.remove("off"); } else if (hold) { hold = false; last = performance.now(); go.classList.add("off"); } }, { threshold: 0.6 }); io.observe($("#q")); } catch (e) {}
    root._cleanup = () => { run = "done"; if (io) io.disconnect(); cancelAnimationFrame(raf); wr.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey, true); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("resize", onSize); Core.stopSpeak(); };
    size(); cc = colors(); hud();
    const first = addPillar(W + 120); showQ(first || null);
    if (!first) { run = "done"; return done({ correct: 0, total: 0, stars: 0, win: false }); }
    run = true; last = performance.now(); raf = requestAnimationFrame(loop);
  },
};
