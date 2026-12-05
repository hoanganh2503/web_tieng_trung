// Bắt Lỗi Trật Tự: hai câu gần giống nhau, một câu đúng và một câu bị đảo trật tự từ. Chọn câu đúng.
Games.batloi = {
  diff: true,
  diffNote: ["16 giây mỗi câu.", "12 giây mỗi câu.", "8 giây mỗi câu."],
  id: "batloi", name: "Bắt Lỗi Trật Tự", icon: "🔍", cat: "grammar",
  desc: "Hai câu, một câu bị đảo từ. Tìm ra câu đúng ngữ pháp trước khi hết giờ.",
  available: (u, ctx) => (ctx ? ctx.sents : Core.sentences(u.words)).filter((s) => Core.segment(s.zh).length >= 3).length >= 3,
  start(root, words, done, u, ctx) {
    const items = Core.fresh((ctx ? ctx.sents : Core.sentences(words)).map((s) => ({ ...s, toks: Core.segment(s.zh) })).filter((s) => s.toks.length >= 3), 10);
    let i = 0, correct = 0, locked = false, timer = null, over = false;
    const TIME = Core.dpick([16, 12, 8]);
    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="timebar"><i id="tb"></i></div>
      <div class="qbox sent"><div class="py big-vi" id="vi"></div></div>
      <div class="opts one" id="opts"></div><div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);
    const swapped = (toks) => {
      // đảo hai từ liền nhau sao cho câu mới khác câu gốc
      const idx = Core.shuffle(toks.map((_, k) => k).slice(0, -1));
      for (const k of idx) {
        if (toks[k] !== toks[k + 1]) { const t = toks.slice(); [t[k], t[k + 1]] = [t[k + 1], t[k]]; return t; }
      }
      return null;
    };

    function next() {
      if (over) return;
      if (i >= items.length) return end();
      locked = false;
      const it = items[i];
      const bad = swapped(it.toks);
      if (!bad) { i++; return next(); }
      $("#r").textContent = `Câu ${i + 1}/${items.length}`; $("#s").textContent = `Đúng: ${correct}`;
      $("#vi").textContent = it.vi; $("#fb").innerHTML = "&nbsp;";
      const opts = Core.shuffle([{ txt: it.toks.join(""), ok: true }, { txt: bad.join(""), ok: false }]);
      const box = $("#opts"); box.innerHTML = "";
      opts.forEach((o) => {
        const b = document.createElement("button");
        b.className = "opt zh long"; b.textContent = o.txt;
        b.onclick = () => pick(b, o.ok, it);
        box.appendChild(b);
      });
      const tb = $("#tb"); tb.style.transition = "none"; tb.style.width = "100%"; void tb.offsetWidth;
      if (!Core.teach()) { tb.style.transition = `width ${TIME}s linear`; tb.style.width = "0%"; }
      clearTimeout(timer); if (!Core.teach()) timer = setTimeout(() => pick(null, false, it), TIME * 1000);
    }
    function pick(b, ok, it) {
      if (locked || over) return; locked = true; clearTimeout(timer);
      Core.record(it.w, ok); Core.sfx(ok);
      [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.textContent === it.toks.join("")) x.classList.add("right"); });
      if (ok) correct++; else if (b) b.classList.add("wrong");
      $("#fb").innerHTML = `${ok ? "✓ Chính xác!" : "✗ Câu đúng: <b>" + it.zh + "</b>"}<br><small>${it.py || ""}</small>`;
      Core.speak(it.zh);
      i++;
      Core.proceed(root, next);
    }
    function end() {
      over = true; clearTimeout(timer);
      const total = items.length;
      done({ correct, total, stars: correct >= total * 0.9 ? 3 : correct >= total * 0.7 ? 2 : correct >= total * 0.4 ? 1 : 0, win: true });
    }
    root._cleanup = () => { over = true; clearTimeout(timer); };
    next();
  },
};
