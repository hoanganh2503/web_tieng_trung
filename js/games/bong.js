// Nổ Bóng Từ Loại: bóng chứa từ bay lên, nổ tất cả bóng đúng yêu cầu (ví dụ: "tất cả DANH TỪ").
Games.bong = {
  diff: true,
  diffNote: ["4 tim, bóng bay chậm.", "3 tim, bóng bay vừa.", "2 tim, bóng bay nhanh."],
  id: "bong", name: "Nổ Bóng Từ Loại", icon: "🎈", cat: "vocab",
  desc: "Nổ tất cả bóng đúng yêu cầu, ví dụ chọn hết DANH TỪ hay ĐỘNG TỪ. Nổ nhầm là mất tim.",
  available: (u) => Object.values(BongLib.groups(u.words)).some((g) => g.length >= 2),
  start(root, words, done) {
    const pool = Core.poolFor(words);
    const groups = BongLib.groups(words);
    const cats = Core.shuffle(Object.keys(groups).filter((k) => groups[k].length >= 2));
    const rounds = Math.min(3, cats.length);
    const L0 = Core.dpick([4, 3, 2]); let lives = L0, round = 0, correct = 0, total = 0, over = false, bubbles = [], need = 0, got = 0, raf = 0, last = performance.now();
    root.innerHTML = `<div class="hud"><span id="h"></span><span id="n"></span></div>
      <div class="ask" id="ask"></div><div class="sky2" id="sky"></div><div class="py">Chạm vào bóng để nổ. Bóng bay lên mất mà chưa nổ cũng bị trừ tim.</div>`;
    const $ = (s) => root.querySelector(s);
    const draw = () => { $("#h").innerHTML = hearts(lives, L0); $("#n").textContent = `Màn ${Math.min(round + 1, rounds)}/${rounds} · còn ${need - got}`; };
    function setup() {
      if (round >= rounds) return finish(true);
      const cat = cats[round];
      const targets = Core.shuffle(groups[cat]).slice(0, 5);
      const others = Core.shuffle(pool.filter((w) => BongLib.pos(w) && BongLib.pos(w) !== cat)).slice(0, 7 - Math.min(targets.length, 4) + 3);
      need = targets.length; got = 0;
      $("#ask").innerHTML = `Nổ tất cả <b>${cat.toUpperCase()}</b> (${targets.length} bóng)`;
      $("#sky").innerHTML = ""; bubbles = [];
      const H = $("#sky").clientHeight || 340, W = $("#sky").clientWidth || 320;
      const cols = Math.max(2, Math.floor(W / 92)), slotW = W / cols, speed = Core.dpick([28, 38, 56]);
      Core.shuffle([...targets.map((w) => ({ w, ok: true })), ...others.map((w) => ({ w, ok: false }))]).forEach((o, i, arr) => {
        const el = document.createElement("button");
        el.className = "bub"; el.innerHTML = `<b>${o.w.z}</b><small>${Core.noPy(words) ? "" : o.w.p}</small>`;
        const hue = Math.floor(Math.random() * 360); el.style.background = `hsl(${hue} 80% 88%)`;
        $("#sky").appendChild(el);
        // mỗi bóng một ô cột riêng, các hàng cách nhau đủ xa và cùng tốc độ nên không bao giờ chồng lên nhau
        const col = i % cols, row = Math.floor(i / cols);
        const x = col * slotW + (slotW - 84) / 2 + (Math.random() - 0.5) * 8;
        const b = { el, w: o.w, ok: o.ok, x: Math.max(2, Math.min(W - 86, x)), y: H + 10 + row * 100 + (col % 2) * 48, vy: speed, dead: false };
        el.onclick = () => pop(b);
        bubbles.push(b);
      });
      draw();
    }
    function pop(b) {
      if (b.dead || over) return; b.dead = true; total++;
      b.el.classList.add(b.ok ? "popok" : "popbad"); setTimeout(() => b.el.remove(), 300);
      Core.record(b.w, b.ok); Core.sfx(b.ok);
      if (b.ok) { correct++; got++; } else { lives--; }
      draw();
      if (lives <= 0) return finish(false);
      if (got >= need) { round++; setTimeout(setup, 600); }
    }
    function tick(t) {
      if (over) return;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      for (const b of bubbles) {
        if (b.dead) continue;
        b.y -= b.vy * dt; b.el.style.transform = `translate(${b.x}px, ${b.y}px)`;
        if (b.y < -80) { b.dead = true; b.el.remove(); if (b.ok) { lives--; total++; Core.record(b.w, false); draw(); if (lives <= 0) return finish(false); } }
      }
      if (bubbles.every((b) => b.dead) && got < need) { round++; setTimeout(setup, 300); }   // hết bóng
      raf = requestAnimationFrame(tick);
    }
    function finish(win) {
      over = true; cancelAnimationFrame(raf);
      done({ correct, total, stars: win ? (lives >= 3 ? 3 : lives >= 2 ? 2 : 1) : 0, win });
    }
    root._cleanup = () => { over = true; cancelAnimationFrame(raf); };
    setup(); raf = requestAnimationFrame(tick);
  },
};
const BongLib = {
  // Từ loại chính (lấy từ cột "Loại từ" của bảng từ vựng).
  pos(w) { const t = (w.t || "").split("/")[0].trim(); return ["Danh từ", "Động từ", "Tính từ", "Phó từ", "Lượng từ", "Đại từ", "Giới từ"].includes(t) ? t : ""; },
  groups(words) { const g = {}; words.forEach((w) => { const p = BongLib.pos(w); if (p) (g[p] = g[p] || []).push(w); }); return g; },
};
