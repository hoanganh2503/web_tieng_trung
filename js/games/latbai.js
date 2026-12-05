Games.latbai = {
  diff: true,
  diffNote: ["4 cặp thẻ để lật.", "6 cặp thẻ để lật.", "8 cặp thẻ để lật, bàn chơi lớn hơn."],
  id: "latbai", name: "Lật Bài", icon: "🃏",
  desc: "Mở hết các lá bài vài giây để ghi nhớ vị trí, rồi úp lại và ghép chữ Hán với nghĩa. Ít lật sai thì được nhiều mây.",
  start(root, words, done) {
    const n = Math.min(Core.dpick([4, 6, 8]), words.length);
    const sel = Core.shuffle(words).slice(0, n);
    const cards = Core.shuffle(sel.flatMap((w, i) => [{ pair: i, w, kind: "z" }, { pair: i, w, kind: "v" }]));
    // Thời gian ghi nhớ lúc đầu tùy số lá bài và độ khó của chữ (khoảng 5 đến 20 giây)
    const hard = sel.filter((w) => String(w.z).length >= 3).length >= Math.ceil(n / 2);
    const PREVIEW = Math.min(20, (n <= 3 ? 5 : n === 4 ? 8 : n === 5 ? 10 : 12) + (hard ? 3 : 0));
    root.innerHTML = `
      <div class="hud"><span id="t">${ic("timer")} 0s</span><span id="m">Ghép: 0/${n} · Sai: 0</span></div>
      <div class="mem" id="grid"></div>
      <div class="memtip" id="tip"></div>`;
    const $ = (s) => root.querySelector(s);
    let open = [], matched = 0, mism = 0, locked = true, secs = 0, timer = 0, pv = 0, started = false;
    root._cleanup = () => { clearInterval(timer); clearInterval(pv); };
    const status = () => { $("#m").textContent = `Ghép: ${matched}/${n} · Sai: ${mism}`; };

    cards.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "mcard flip3d up bk-" + ((Core.S.ui.shop || {}).back || "mac-dinh") + " " + c.kind;
      // Cỡ chữ theo độ dài để vừa với lá bài
      const zl = [...String(c.w.z)].length, vl = String(c.w.sv).length;
      b.style.setProperty("--zs", zl <= 2 ? "2rem" : zl === 3 ? "1.6rem" : zl === 4 ? "1.3rem" : "1.05rem");
      b.style.setProperty("--vs", vl <= 8 ? "1.05rem" : vl <= 16 ? ".9rem" : vl <= 24 ? ".8rem" : ".7rem");
      const face = c.kind === "z" ? `<b>${c.w.z}</b><small>${Core.noPy(words) ? "" : c.w.p}</small>` : `<span>${c.w.sv}</span>`;
      b.innerHTML = `<span class="mc-in"><span class="front">${{ sen: "莲", rong: "龙", phuc: "福", tuyet: "雪", dao: "樱", sao: "星", lua: "火", bien: "海", mac: "墨" }[(Core.S.ui.shop || {}).back] || "？"}</span><span class="back">${face}</span></span>`;
      b.style.setProperty("--d", (i * 0.05).toFixed(2) + "s");
      b.onclick = () => flip(b, c);
      $("#grid").appendChild(b);
      c.el = b;
    });

    // Giai đoạn ghi nhớ: tất cả lá bài mở sẵn, đếm ngược rồi úp lại
    let left = PREVIEW;
    const tip = () => { $("#tip").innerHTML = `<b>Ghi nhớ vị trí các lá bài!</b> Úp lại sau <span class="pvn">${left}s</span> <button type="button" class="rtool" id="skipPv">Đã nhớ, bắt đầu</button>`; const s = $("#skipPv"); if (s) s.onclick = begin; };
    tip();
    pv = setInterval(() => { left--; if (left <= 0) return begin(); const e = $(".pvn"); if (e) e.textContent = left + "s"; }, 1000);
    function begin() {
      if (started) return; started = true; clearInterval(pv);
      $("#tip").textContent = "Lật lá chữ Hán sẽ đọc to chữ đó.";
      cards.forEach((c) => c.el.classList.remove("up"));
      setTimeout(() => { locked = false; timer = setInterval(() => { secs++; $("#t").innerHTML = `${ic("timer")} ${secs}s`; }, 1000); }, 600);
    }

    function flip(b, c) {
      if (locked || b.classList.contains("up") || b.classList.contains("done")) return;
      b.classList.add("up");
      if (c.kind === "z") Core.speak(c.w.z);
      open.push(c);
      if (open.length < 2) return;
      const [a, d] = open; open = [];
      if (a.pair === d.pair) {
        matched++; Core.record(a.w, true); Core.sfx(true);
        a.el.classList.add("done"); d.el.classList.add("done");
        status();
        if (matched === n) {
          clearInterval(timer);
          setTimeout(() => done({ correct: n, total: n + mism, stars: mism <= 2 ? 3 : mism <= 5 ? 2 : 1, win: true }), 900);
        }
      } else {
        mism++; locked = true; Core.sfx(false);
        Core.record(a.w, false); Core.record(d.w, false);
        status();
        setTimeout(() => { a.el.classList.remove("up"); d.el.classList.remove("up"); locked = false; }, 900);
      }
    }
  },
};