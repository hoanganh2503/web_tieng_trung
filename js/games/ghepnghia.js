// Nối Câu – Nghĩa: chạm một câu tiếng Trung rồi chạm bản dịch tiếng Việt đúng. Cặp đúng sẽ trượt lại gần nhau và sáng lên.
Games.ghepnghia = {
  diff: true,
  diffNote: ["Ghép 4 cặp từ – nghĩa mỗi lượt.", "Ghép 5 cặp từ – nghĩa mỗi lượt.", "Ghép 7 cặp từ – nghĩa mỗi lượt, nhiều đáp án gây nhiễu hơn."],
  id: "ghepnghia", name: "Nối Câu – Nghĩa", icon: "🔗", cat: "reading",
  desc: "Đọc câu tiếng Trung, nối với bản dịch tiếng Việt đúng. Ít nối sai thì được nhiều mây.",
  available: (u, ctx) => (ctx && ctx.real ? ctx.sents.filter((s) => s.vi) : Core.sentences(u.words)).length >= 4,
  start(root, words, done, u, ctx) {
    const base = ctx && ctx.real ? ctx.sents.filter((s) => s.vi).map((s) => ({ ...s, w: null })) : Core.sentences(words);
    const sel = Core.fresh(base, Core.dpick([4, 5, 7]));
    const n = sel.length;
    const left = Core.shuffle(sel.map((s, i) => ({ s, i }))), right = Core.shuffle(sel.map((s, i) => ({ s, i })));
    let pickL = null, matched = 0, wrong = 0;
    root.innerHTML = `<div class="hud"><span id="m">Đã nối: 0/${n}</span><span id="w">Sai: 0</span></div>
      <div class="pairs"><div class="col" id="cl"></div><div class="col" id="cr"></div></div>
      <div class="py">Chạm một ô, rồi chạm ô tương ứng ở cột bên kia (cột nào trước cũng được).</div>`;
    const $ = (s) => root.querySelector(s);
    const mk = (parent, o, side) => {
      const b = document.createElement("button");
      b.className = "pbtn " + side;
      b.textContent = side === "l" ? o.s.zh : o.s.vi;
      b.dataset.i = o.i;
      parent.appendChild(b);
      return b;
    };
    left.forEach((o) => mk($("#cl"), o, "l"));
    right.forEach((o) => mk($("#cr"), o, "r"));

    root.addEventListener("click", (e) => {
      const b = e.target.closest(".pbtn");
      if (!b || b.classList.contains("done")) return;
      if (!pickL || pickL === b || pickL.classList.contains("l") === b.classList.contains("l")) {
        root.querySelectorAll(".pbtn.sel").forEach((x) => x.classList.remove("sel"));
        if (pickL === b) { pickL = null; return; }
        b.classList.add("sel"); pickL = b; return;
      }
      const li = +pickL.dataset.i, ri = +b.dataset.i;
      if (li === ri) {
        Core.record(sel[li].w, true); Core.sfx(true);
        pickL.classList.remove("sel"); pickL.classList.add("done"); b.classList.add("done");
        pickL = null; matched++;
        $("#m").textContent = `Đã nối: ${matched}/${n}`;
        if (matched === n) setTimeout(() => done({ correct: n, total: n + wrong, stars: wrong === 0 ? 3 : wrong <= 2 ? 2 : 1, win: true }), 900);
      } else {
        wrong++; Core.record(sel[li].w, false); Core.sfx(false);
        $("#w").textContent = `Sai: ${wrong}`;
        b.classList.add("shake"); pickL.classList.add("shake");
        setTimeout(() => { b.classList.remove("shake"); pickL && pickL.classList.remove("shake"); }, 450);
      }
    });
  },
};
