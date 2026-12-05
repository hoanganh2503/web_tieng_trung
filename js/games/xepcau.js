// Xếp Câu Thần Tốc: các từ bay lộn xộn, chạm để xếp thành câu đúng trật tự. Từ bay vào hàng đáp án có hoạt ảnh.
Games.xepcau = {
  diff: true,
  diffNote: ["Chỉ 5 câu cần sắp xếp.", "8 câu cần sắp xếp.", "10 câu cần sắp xếp."],
  id: "xepcau", name: "Xếp Câu Thần Tốc", icon: "🧩", cat: "grammar",
  desc: "Chạm các từ theo đúng trật tự để ghép thành câu. Luyện trật tự từ và cấu trúc câu.",
  available: (u, ctx) => (ctx ? ctx.sents : Core.sentences(u.words)).filter((s) => { const n = Core.segment(s.zh).length; return n >= 3 && n <= 10; }).length >= 3,
  start(root, words, done, u, ctx) {
    const items = Core.fresh((ctx ? ctx.sents : Core.sentences(words)).map((s) => ({ ...s, toks: Core.segment(s.zh) })).filter((s) => s.toks.length >= 3 && s.toks.length <= 10), Core.dpick([5, 8, 10]));
    let i = 0, correct = 0, locked = false, mistakes = 0;
    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="qbox sent"><div class="py big-vi" id="vi"></div></div>
      <div class="answer" id="ans"></div>
      <div class="bank" id="bank"></div>
      <div class="row"><button id="undo">${ic("rotate-ccw")} Xóa</button><button id="check" class="primary">Kiểm tra</button></div>
      <div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);
    let chosen = [], cur = null;

    function next() {
      if (i >= items.length) return done({ correct, total: items.length, stars: correct >= items.length * 0.9 ? 3 : correct >= items.length * 0.6 ? 2 : correct >= 1 ? 1 : 0, win: true });
      cur = items[i]; locked = false; chosen = [];
      $("#r").textContent = `Câu ${i + 1}/${items.length}`; $("#s").textContent = `Đúng: ${correct}`;
      $("#vi").textContent = cur.vi; $("#fb").innerHTML = "&nbsp;";
      let order;
      do { order = Core.shuffle(cur.toks.map((t, k) => ({ t, k }))); } while (order.length > 1 && order.every((o, k) => o.k === k));
      cur.bank = order;
      render();
    }
    function render() {
      const ans = $("#ans"), bank = $("#bank");
      ans.innerHTML = chosen.map((o) => `<button class="tk in" data-k="${o.k}">${o.t}</button>`).join("") || `<span class="ph">Chạm các từ bên dưới theo thứ tự…</span>`;
      bank.innerHTML = cur.bank.map((o) => `<button class="tk ${chosen.includes(o) ? "used" : ""}" data-k="${o.k}" ${chosen.includes(o) ? "disabled" : ""}>${o.t}</button>`).join("");
    }
    root.addEventListener("click", (e) => {
      if (locked) return;
      const b = e.target.closest(".tk");
      if (!b) return;
      const k = +b.dataset.k;
      if (b.classList.contains("in")) { chosen = chosen.filter((o) => o.k !== k); }
      else { const o = cur.bank.find((x) => x.k === k && !chosen.includes(x)); if (o) { chosen.push(o); Core.speak(o.t); } }
      render();
      if (chosen.length === cur.bank.length) check();
    });
    $("#undo").onclick = () => { if (!locked) { chosen.pop(); render(); } };
    $("#check").onclick = () => { if (!locked && chosen.length) check(); };

    function check() {
      locked = true;
      const ok = chosen.map((o) => o.k).join() === cur.toks.map((_, k) => k).join() || chosen.map((o) => o.t).join("") === cur.toks.join("");
      Core.record(cur.w, ok); Core.sfx(ok);
      $("#ans").classList.add(ok ? "good" : "bad");
      if (ok) correct++; else mistakes++;
      $("#fb").innerHTML = `${ok ? "✓ Đúng rồi!" : "✗ Đáp án: <b>" + cur.zh + "</b>"}<br><small>${cur.py || ""}</small>`;
      Core.speak(cur.zh);
      i++;
      Core.proceed(root, () => { $("#ans").classList.remove("good", "bad"); next(); });
    }
    next();
  },
};
