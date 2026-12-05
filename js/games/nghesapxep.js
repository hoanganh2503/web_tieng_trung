// Nghe & Xếp Hội Thoại: nghe cả đoạn hội thoại, rồi chạm các câu bị xáo trộn theo đúng thứ tự vừa nghe.
Games.nghesapxep = {
  diff: true,
  diffNote: ["2 bài, mỗi bài 4 câu để sắp xếp.", "3 bài, mỗi bài 6 câu để sắp xếp.", "4 bài, mỗi bài 8 câu để sắp xếp."],
  id: "nghesapxep", name: "Nghe & Xếp Hội Thoại", icon: "🎧", cat: "reading",
  desc: "Nghe đoạn hội thoại rồi xếp các câu theo đúng thứ tự đã nghe.",
  available: (u, ctx) => !!ctx && ctx.real && ctx.texts.some((t) => t.lines.length >= 3),
  start(root, words, done, u, ctx) {
    const texts = Core.shuffle(ctx.texts.filter((t) => t.lines.length >= 3));
    const rounds = Math.min(Core.dpick([2, 3, 4]), texts.length);
    let r = 0, perfect = 0, scoreSum = 0, played = 0, locked = false, order = [], placed = [], cur = null;

    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="qbox"><button class="spk" id="spk">${ic("volume-2")}</button><div class="py">Nghe hội thoại, chạm các câu theo thứ tự nghe được</div></div>
      <div class="answer" id="ans"></div>
      <div class="bank" id="bank"></div>
      <div class="row"><button id="undo">${ic("rotate-ccw")} Xóa</button><button id="check" class="primary">Kiểm tra</button></div>
      <div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);

    function next() {
      if (r >= rounds) {
        const avg = scoreSum / rounds;
        return done({ correct: perfect, total: rounds, stars: avg >= 0.95 ? 3 : avg >= 0.7 ? 2 : avg >= 0.4 ? 1 : 0, win: true });
      }
      const t = texts[r];
      cur = t.lines.slice(0, Core.dpick([4, 6, 8])).map((l, k) => ({ ...l, k }));
      locked = false; placed = [];
      order = Core.shuffle(cur);
      $("#r").textContent = `Bài ${r + 1}/${rounds}`;
      $("#s").textContent = t.title ? `Chủ đề: ${t.title}` : "";
      $("#fb").innerHTML = "&nbsp;";
      render();
      setTimeout(() => Core.speakQueue(cur.map((l) => l.zh)), 30);
    }
    function render() {
      $("#ans").innerHTML = placed.length
        ? placed.map((l, i) => `<button class="tk in line" data-k="${l.k}"><b>${i + 1}</b> ${esc(l.zh)}</button>`).join("")
        : `<span class="ph">Chạm câu thứ nhất bạn nghe được…</span>`;
      $("#bank").innerHTML = order.map((l) => `<button class="tk line ${placed.includes(l) ? "used" : ""}" data-k="${l.k}" ${placed.includes(l) ? "disabled" : ""}>${esc(l.zh)}</button>`).join("");
    }
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".tk");
      if (!b || locked) return;
      const k = +b.dataset.k;
      if (b.classList.contains("in")) placed = placed.filter((l) => l.k !== k);
      else { const l = order.find((x) => x.k === k && !placed.includes(x)); if (l) { placed.push(l); Core.speak(l.zh); } }
      render();
      if (placed.length === cur.length) check();
    });
    $("#spk").onclick = () => Core.speakQueue(cur.map((l) => l.zh));
    $("#undo").onclick = () => { if (!locked) { placed.pop(); render(); } };
    $("#check").onclick = () => { if (!locked && placed.length) check(); };

    function check() {
      locked = true;
      const right = placed.filter((l, i) => l.k === i).length;
      const ok = right === cur.length;
      Core.sfx(ok);
      if (ok) perfect++;
      scoreSum += right / cur.length;
      played++;
      $("#ans").classList.add(ok ? "good" : "bad");
      $("#fb").innerHTML = ok ? "✓ Đúng thứ tự rồi!" : `✗ Đúng ${right}/${cur.length} câu. Thứ tự đúng:<br><small>${cur.map((l) => (l.who ? l.who + "：" : "") + esc(l.zh)).join("<br>")}</small>`;
      r++;
      Core.proceed(root, () => { $("#ans").classList.remove("good", "bad"); next(); });
    }
    root._cleanup = () => Core.stopSpeak();
    next();
  },
};
