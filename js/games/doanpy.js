// Đoán Pinyin (kiểu Wordle): đoán pinyin không dấu của từ qua gợi ý chữ Hán và nghĩa. Xanh = đúng chỗ, vàng = sai chỗ, xám = không có.
Games.doanpy = {
  diff: true,
  diffNote: ["6 từ cần đoán.", "8 từ cần đoán.", "10 từ cần đoán."],
  id: "doanpy", name: "Đoán Pinyin", icon: "🔠", cat: "vocab",
  desc: "Đoán pinyin (không dấu) của từ trong 6 lượt. Xanh đúng chỗ, vàng sai chỗ, xám không có.",
  available: (u) => u.words.filter((w) => { const n = Core.norm(w.p).length; return n >= 3 && n <= 8 && !/[\/]/.test(w.p); }).length >= 3,
  start(root, words, done) {
    // ü gõ bằng phím v (kiểu gõ pinyin trên bàn phím QWERTY): lü -> lv, nǚ -> nv
    const keyOf = (p) => String(p).replace(/u:|[üǖǘǚǜ]/gi, "v").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
    const ok = Core.shuffle(words.filter((w) => { const n = Core.norm(w.p).length; return n >= 3 && n <= 8 && !/[\/]/.test(w.p); })).slice(0, Core.dpick([6, 8, 10]));
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    let wi = 0, tries = [], cur = "", target = "", locked = false, score = 0, solved = 0, scoreStars = [];
    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="qbox"><div class="big" id="zh"></div><div class="py" id="vi"></div></div>
      <div class="wgrid" id="g"></div>
      <div class="kb" id="kb"></div><div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);
    const KEYS = ["qwertyuiop", "asdfghjkl", "⌫zxcvbnm↵"];
    $("#kb").innerHTML = KEYS.map((r) => `<div class="kr">${[...r].map((k) => `<button class="key" data-k="${k}">${k}</button>`).join("")}</div>`).join("");

    function load() {
      const w = ok[wi]; target = keyOf(w.p); tries = []; cur = ""; locked = false;
      $("#r").textContent = `Từ ${wi + 1}/${ok.length}`; $("#s").textContent = `Đã đoán: ${solved}`;
      $("#zh").textContent = w.z; $("#vi").textContent = `${w.sv} · ${target.length} chữ cái${target.includes("v") ? " · ü gõ là v" : ""}`;
      $("#fb").innerHTML = "&nbsp;"; paint();
    }
    function rate(g) {
      const res = new Array(g.length).fill("x"), left = {};
      for (let i = 0; i < g.length; i++) { if (g[i] === target[i]) res[i] = "g"; else left[target[i]] = (left[target[i]] || 0) + 1; }
      for (let i = 0; i < g.length; i++) if (res[i] === "x" && left[g[i]] > 0) { res[i] = "y"; left[g[i]]--; }
      return res;
    }
    function paint() {
      const rows = [];
      for (let r = 0; r < Math.min(6, tries.length + (locked ? 0 : 1)); r++) {
        const g = tries[r], active = r === tries.length;
        const cells = [];
        for (let c = 0; c < target.length; c++) {
          const ch = g ? g[c] : active ? cur[c] || "" : "";
          const cls = g ? "c-" + rate(g)[c] : active && cur[c] ? "c-t" : "";
          cells.push(`<span class="wc ${cls}">${esc(ch.toUpperCase())}</span>`);
        }
        rows.push(`<div class="wr">${cells.join("")}</div>`);
      }
      $("#g").innerHTML = rows.join("");
      // màu bàn phím
      const best = {};
      tries.forEach((g) => rate(g).forEach((s, i) => { const k = g[i], p = best[k]; if (!p || (s === "g") || (s === "y" && p === "x")) best[k] = s; }));
      root.querySelectorAll(".key").forEach((b) => { b.className = "key" + (best[b.dataset.k] ? " k-" + best[b.dataset.k] : ""); });
    }
    function press(k) {
      if (locked) return;
      if (k === "⌫") cur = cur.slice(0, -1);
      else if (k === "↵") submit();
      else if (/^[a-z]$/.test(k) && cur.length < target.length) cur += k;
      paint();
      if (cur === target) submit();   // gõ đúng từ là xác nhận luôn, không cần Enter
    }
    function submit() {
      if (cur.length !== target.length) { $("#fb").textContent = `Cần đủ ${target.length} chữ cái`; return; }
      tries.push(cur); const guess = cur; cur = "";
      Core.sfx(guess === target);
      if (guess === target) { locked = true; solved++; scoreStars.push(tries.length); finishWord(true); }
      else if (tries.length >= 6) { locked = true; scoreStars.push(7); finishWord(false); }
      paint();
    }
    function finishWord(win) {
      const w = ok[wi]; Core.record(w, win);
      $("#fb").innerHTML = `${win ? "✓ Đúng rồi!" : "✗ Đáp án:"} <b>${esc(w.p)}</b> · ${esc(w.sv)}`;
      Core.speak(w.z);
      Core.proceed(root, () => { wi++; if (wi >= ok.length) { const avg = scoreStars.reduce((a, b) => a + b, 0) / scoreStars.length; return done({ correct: solved, total: ok.length, stars: solved === 0 ? 0 : avg <= 3.5 ? 3 : avg <= 5 ? 2 : 1, win: solved > 0 }); } load(); });
    }
    root.addEventListener("click", (e) => { const b = e.target.closest(".key"); if (b) press(b.dataset.k); });
    const onKey = (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === "Backspace") press("⌫"); else if (e.key === "Enter") press("↵"); else if (/^[a-zA-Z]$/.test(e.key)) press(e.key.toLowerCase()); };
    document.addEventListener("keydown", onKey);
    root._cleanup = () => document.removeEventListener("keydown", onKey);
    load();
  },
};
