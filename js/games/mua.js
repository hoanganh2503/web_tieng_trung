Games.mua = {
  diff: true,
  diffNote: ["6 tim, quả rơi chậm và thưa.", "5 tim, rơi nhanh hơn.", "4 tim, rơi nhanh và dày."],
  id: "mua", name: "Mưa Chữ", icon: "🌧️",
  desc: "Chữ Hán rơi từ trời xuống. Gõ pinyin (không cần dấu) trước khi chữ chạm đất!",
  how: "Chữ Hán rơi từ trên xuống. Gõ pinyin không cần dấu của chữ đó, gõ đúng thì chữ tự nổ (có thể bấm Enter). Chữ chạm đất là mất 1 tim. Gõ dở mà chữ rơi mất, hoặc gõ nhầm: bấm phím Shift hoặc Delete (hay nút Xóa) để xóa sạch rồi gõ lại ngay.",
  start(root, words, done) {
    root.innerHTML = `
      <div class="hud"><span id="mh"></span><span id="mc"></span></div>
      <div class="field" id="field"></div>
      <div style="display:flex;gap:8px;align-items:stretch"><input id="mi" class="typein" style="flex:1;min-width:0" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ pinyin, ví dụ: nihao rồi Enter"><button type="button" id="mx" aria-label="Xóa chữ đang gõ">✕ Xóa</button></div>
      <div class="py">Chữ nào chạm đất là mất 1 tim. Gõ đúng thì chữ tự nổ. Gõ dở mà chữ đó rơi mất thì bấm Xóa (hoặc phím Shift, Delete) để gõ lại.</div>`;
    const $ = (s) => root.querySelector(s);
    const field = $("#field"), input = $("#mi");
    field.classList.add("rain-" + ((Core.S.ui.shop || {}).rain || "mac-dinh"));
    const L0 = Core.dpick([6, 5, 4]), queue = Core.shuffle(words), requeued = new Set();
    let items = [], lives = Core.dpick([6, 5, 4]), hits = 0, spawned = 0, over = false, last = performance.now(), since = 99, raf = 0;

    const accepts = (w) => w.p.split(/[\/、,;]/).map(Core.norm).filter(Boolean);
    const draw = () => {
      $("#mh").innerHTML = hearts(Math.max(0, lives), L0);
      $("#mc").textContent = `Đã hạ: ${hits}`;
    };

    function spawn() {
      const w = queue.shift();
      const el = document.createElement("div");
      el.className = "drop";
      el.innerHTML = `<b>${w.z}</b><small>${w.sv.slice(0, 16)}</small>`;
      el.style.left = 2 + Math.random() * 68 + "%";
      field.appendChild(el);
      items.push({ w, el, y: 0, ok: accepts(w) });
      spawned++;
    }
    function remove(it, cls) {
      items = items.filter((x) => x !== it);
      it.el.classList.add(cls);
      setTimeout(() => it.el.remove(), 300);
    }
    function hit(it) {
      hits++; Core.record(it.w, true); Core.sfx(true);
      remove(it, "pop"); draw();
    }
    function miss(it) {
      lives--; Core.record(it.w, false); Core.sfx(false);
      remove(it, "splash");
      { const v = Core.norm(input.value); if (v && it.ok.some((a) => a.startsWith(v))) input.value = ""; }   // chữ đang gõ dở vừa rơi mất thì xóa luôn phần đã gõ
      field.classList.remove("flash"); void field.offsetWidth; field.classList.add("flash");
      if (!requeued.has(it.w.k)) { requeued.add(it.w.k); queue.push(it.w); }
      draw();
    }

    function tick(t) {
      if (over) return;
      const dt = Math.min(0.1, (t - last) / 1000); last = t;
      since += dt;
      const H = field.clientHeight || 320;
      const interval = Math.max(Core.dpick([1.8, 1.3, 0.95]), Core.dpick([2.9, 2.4, 1.9]) - hits * 0.07);
      if (queue.length && items.length < 5 && since >= interval) { spawn(); since = 0; }
      const speed = H / Math.max(Core.dpick([7.5, 5.5, 4]), Core.dpick([11, 9, 7]) - hits * 0.15);
      for (const it of items.slice()) {
        it.y += speed * dt;
        it.el.style.transform = `translateY(${it.y}px)`;
        if (it.y > H - 56) miss(it);
      }
      if (lives <= 0) return finish(false);
      if (!queue.length && !items.length) return finish(true);
      raf = requestAnimationFrame(tick);
    }
    function finish(win) {
      over = true; cancelAnimationFrame(raf);
      const acc = spawned ? hits / spawned : 0;
      const stars = win ? (acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1) : 0;
      done({ correct: hits, total: spawned, stars, win });
    }

    let wait = 0;
    input.addEventListener("input", () => {
      clearTimeout(wait);
      const v = Core.norm(input.value);
      if (!v) return;
      const longer = items.some((i) => i.ok.some((a) => a.length > v.length && a.startsWith(v)));
      const m = items.filter((i) => i.ok.includes(v)).sort((a, b) => b.y - a.y)[0];
      if (m && !longer) { hit(m); input.value = ""; }
      // Có chữ khác dài hơn cùng đầu (ví dụ "ni" và "nihao"): đợi một chút, không gõ thêm thì tự nổ chữ đã đúng và xóa ô gõ
      else if (m) wait = setTimeout(() => {
        if (over || Core.norm(input.value) !== v) return;
        const m2 = items.filter((i) => i.ok.includes(v)).sort((a, b) => b.y - a.y)[0];
        if (m2) { hit(m2); input.value = ""; }
      }, 600);
    });
    $("#mx").onclick = () => { input.value = ""; input.focus(); };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Shift" || e.key === "Delete") { e.preventDefault(); if (!e.repeat) input.value = ""; return; }
      if (e.key !== "Enter") return;
      const v = Core.norm(input.value);
      const m = items.filter((i) => i.ok.includes(v)).sort((a, b) => b.y - a.y)[0];
      if (m) hit(m); else { input.classList.add("bad"); setTimeout(() => input.classList.remove("bad"), 300); }
      input.value = "";
    });
    field.addEventListener("click", () => input.focus());
    root._cleanup = () => { over = true; cancelAnimationFrame(raf); clearTimeout(wait); };
    draw(); input.focus();
    raf = requestAnimationFrame(tick);
  },
};
