// Chém Đào Tiên: đào bay lên theo đường vòng cung. Vuốt (chuột hoặc ngón tay) qua quả có chữ đúng với nghĩa được hỏi.
Games.chem = {
  diff: true,
  diffNote: ["5 tim, trái bay chậm, dễ chém.", "4 tim, tốc độ vừa.", "3 tim, trái bay nhanh và dốc hơn."],
  id: "chem", name: "Chém Hoa Quả", icon: "🍑", cat: "vocab",
  desc: "Vuốt ngang qua đúng quả mang chữ Hán cần tìm, nhiều loại quả bay lẫn nhau. Chém nhầm hoặc để sót là mất tim!",
  start(root, words, done) {
    const pool = Core.poolFor(words);
    const rounds = Math.min(10, Math.max(6, words.length));
    const queue = Core.shuffle(words);
    const L0 = Core.dpick([5, 4, 3]); let lives = L0, correct = 0, total = 0, qi = 0, over = false, last = performance.now(), raf = 0, cur = null, peaches = [], drag = false, trail = [];

    root.innerHTML = `
      <div class="hud"><span id="h"></span><span id="p"></span></div>
      <div class="ask" id="ask"></div>
      <div class="orchard" id="oc"><div class="slash" id="sl"></div></div>
      <div class="py">Kéo chuột hoặc ngón tay ngang qua quả để chém.</div>`;
    const $ = (s) => root.querySelector(s);
    const oc = $("#oc");
    const blade = typeof Fx !== "undefined" ? Fx.blade(oc) : null;
    const draw = () => { $("#h").innerHTML = hearts(Math.max(0, lives), L0); $("#p").textContent = `Câu ${Math.min(qi + 1, rounds)}/${rounds}`; };

    function wave() {
      if (over) return;
      if (qi >= rounds) return finish(true);
      const w = queue[qi % queue.length];
      const wrong = Core.distractors(w, pool, 2);
      cur = { w, solved: false };
      $("#ask").innerHTML = `Chém quả có nghĩa: <b>${w.sv}</b>`;
      draw();
      peaches.forEach((p) => p.el.remove());
      peaches = [];
      const W = oc.clientWidth || 320, H = oc.clientHeight || 320;
      Core.shuffle([w, ...wrong]).forEach((o, k) => {
        const el = document.createElement("div");
        el.className = "peach";
        const fk = pickFruit(); el.dataset.f = fk; el.dataset.fc = FRUITS[fk].juice;
        el.innerHTML = `<div class="fr">${FRUITS[fk].svg}</div><span>${o.z}</span>`;
        oc.appendChild(el);
        const x0 = W * (0.18 + 0.32 * k) + (Math.random() - 0.5) * 30;
        peaches.push({ el, w: o, ok: o === w, x: x0, y: H + 40 + k * 30, vx: (Math.random() - 0.5) * 44, vy: -(H * 0.74 + Math.random() * 18), r: 38, dead: false });
      });
    }
    function lose() {
      lives--; Core.sfx(false); oc.classList.remove("hurt"); void oc.offsetWidth; oc.classList.add("hurt"); draw();
    }
    function slice(p) {
      if (p.dead || over) return;
      p.dead = true;
      total++;
      Core.record(cur.w, p.ok);
      if (p.ok) {
        correct++; Core.sfx(true); cur.solved = true;
        splitFruit(p.el); p.el.classList.add("cut");
        { const a = trail.length > 1 ? Math.atan2(trail[trail.length - 1][1] - trail[trail.length - 2][1], trail[trail.length - 1][0] - trail[trail.length - 2][0]) : -0.6;
          const cl = document.createElement("i"); cl.className = "cutline"; cl.style.setProperty("--a", a + "rad"); p.el.appendChild(cl);
          const sp = document.createElement("i"); sp.className = "splat"; sp.style.cssText = `left:${p.x}px;top:${p.y}px;background:radial-gradient(circle, ${p.el.dataset.fc || "#ff9ab0"} 35%, transparent 70%)`; oc.appendChild(sp); setTimeout(() => sp.remove(), 2600); }
        peaches.forEach((o) => { if (!o.dead) { o.dead = true; o.el.classList.add("fade"); } });
        qi++;
        setTimeout(wave, 750);
      } else {
        p.el.classList.add("bad"); lose();
        if (lives <= 0) setTimeout(() => finish(false), 500);
      }
    }
    function tick(t) {
      if (over) return;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const H = oc.clientHeight || 320, G = H * Core.dpick([0.3, 0.36, 0.46]);   // rơi chậm hơn để kịp đọc và chém
      let live = 0;
      for (const p of peaches) {
        if (p.dead) continue;
        p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        p.el.style.transform = `translate(${p.x - 36}px, ${p.y - 36}px)`;
        if (p.y > H + 70 && p.vy > 0) {
          p.dead = true; p.el.remove();
          if (p.ok && !cur.solved) { total++; Core.record(cur.w, false); lose(); cur.solved = true; qi++; if (lives <= 0) return finish(false); setTimeout(wave, 600); }
        } else live++;
      }
      raf = requestAnimationFrame(tick);
    }
    // Vuốt: kiểm tra điểm chạm có nằm trong quả đào không
    function hit(x, y) {
      for (const p of peaches) if (!p.dead && Math.hypot(p.x - x, p.y - y) <= p.r + 8) slice(p);
    }
    const pos = (e) => { const r = oc.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    oc.addEventListener("pointerdown", (e) => { drag = true; trail = []; oc.setPointerCapture(e.pointerId); const [x, y] = pos(e); if (blade) blade.start(x, y); hit(x, y); });
    oc.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const [x, y] = pos(e); const prev = trail[trail.length - 1];
      trail.push([x, y]); if (trail.length > 6) trail.shift();
      if (blade) blade.move(x, y);
      if (prev) for (let s = 1; s <= 4; s++) hit(prev[0] + ((x - prev[0]) * s) / 4, prev[1] + ((y - prev[1]) * s) / 4);
      const sl = $("#sl"); sl.style.opacity = 1; sl.style.left = x - 6 + "px"; sl.style.top = y - 6 + "px";
    });
    const up = () => { drag = false; trail = []; const sl = $("#sl"); if (sl) sl.style.opacity = 0; };
    oc.addEventListener("pointerup", up); oc.addEventListener("pointercancel", up);

    function finish(win) {
      over = true; cancelAnimationFrame(raf);
      const stars = win ? (lives >= 4 ? 3 : lives >= 3 ? 2 : 1) : 0;
      done({ correct, total, stars, win });
    }
    root._cleanup = () => { over = true; cancelAnimationFrame(raf); if (blade) blade.destroy(); };
    draw(); wave();
    raf = requestAnimationFrame(tick);
  },
};
