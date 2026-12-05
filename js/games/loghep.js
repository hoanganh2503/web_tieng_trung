// Lò Ghép Chữ: hai bộ phận bay vào nồi, đoán chữ ghép ra. Xen kẽ câu hỏi "chữ này còn thiếu bộ nào?".
// Dữ liệu cấu tạo chữ: window.BT (214 bộ thủ + cách ghép chữ), lấy từ bảng phân rã chữ Hán mở Make Me a Hanzi.
const BTlib = (() => {
  const T = () => window.BT || { c: {}, n: {}, r: [] };
  const STRUCT = { "⿰": "trái + phải", "⿱": "trên + dưới", "⿲": "trái + giữa + phải", "⿳": "trên + giữa + dưới", "⿴": "ngoài + trong", "⿵": "ngoài + trong", "⿶": "ngoài + trong", "⿷": "ngoài + trong", "⿸": "ngoài + trong", "⿹": "ngoài + trong", "⿺": "ngoài + trong", "⿻": "chồng lên nhau" };
  // Chữ trong Unit có thể phân tích thành 2 bộ phận.
  const charsOf = (words) => {
    const seen = new Set(), out = [];
    for (const w of words) for (const ch of w.z) if (T().c[ch] && !seen.has(ch)) { seen.add(ch); out.push(ch); }
    return out;
  };
  const allChars = () => Object.keys(T().c);
  const stdRad = (c) => (T().n[c] ? T().n[c].r : c);
  // Nhãn gợi ý của một bộ phận: ưu tiên tên tiếng Việt.
  const nameOf = (c, hint) => (T().n[c] ? T().n[c].vi : hint || "");
  const hvOf = (c) => (T().n[c] ? T().n[c].hv : "");
  // Chữ nhiễu: ưu tiên chữ có cùng một bộ phận với đáp án.
  function similar(ch, n = 3, pool) {
    const e = T().c[ch];
    pool = pool || allChars();
    const share = pool.filter((x) => x !== ch && T().c[x] && (T().c[x].a === e.a || T().c[x].b === e.b || T().c[x].a === e.b || T().c[x].b === e.a));
    const pick = Core.shuffle(share).slice(0, n);
    for (const x of Core.shuffle(pool)) { if (pick.length >= n) break; if (x !== ch && !pick.includes(x)) pick.push(x); }
    return pick;
  }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  return { T, STRUCT, charsOf, allChars, stdRad, nameOf, hvOf, similar, esc };
})();

Games.loghep = {
  diff: true,
  diffNote: ["Có 4 tim.", "Có 3 tim.", "Chỉ có 2 tim."],
  id: "loghep", name: "Lò Ghép Chữ", icon: "", cat: "vocab",
  desc: "Thả hai bộ phận vào nồi, đoán xem ghép ra chữ gì. Có cả câu hỏi “thiếu bộ nào”.",
  available: (u) => BTlib.charsOf(u.words).length >= 4,
  start(root, words, done) {
    const B = BTlib, esc = B.esc;
    const mine = Core.shuffle(B.charsOf(words));
    const pool = B.allChars();
    const rounds = Math.min(12, Math.max(8, mine.length * 2));
    const L0 = Core.dpick([4, 3, 2]); let lives = L0, correct = 0, total = 0, qi = 0, locked = false;
    root.innerHTML = `<div class="hud"><span id="h"></span><span id="n"></span></div>
      <div class="pot-card">
        <div class="pot-q" id="pq"></div>
        <div class="pot-wrap"><div class="pot" id="pot"><span class="steam s1"></span><span class="steam s2"></span><span class="steam s3"></span>${Art.pot()}<i id="pf">字</i></div></div>
        <div class="pot-hint" id="ph"></div>
        <div class="opts four" id="opts"></div>
      </div><div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);
    const draw = () => { $("#h").innerHTML = hearts(lives, L0); $("#n").textContent = `Câu ${Math.min(qi + 1, rounds)}/${rounds}`; };
    const comp = (c, hint, cls = "") => `<div class="bt ${cls}"><b>${esc(c)}</b>${hint ? `<small>${esc(B.nameOf(c, hint))}</small>` : ""}</div>`;

    function next() {
      if (qi >= rounds) return done({ correct, total, stars: lives >= L0 && correct >= rounds * 0.8 ? 3 : correct >= rounds * 0.6 ? 2 : 1, win: true });
      locked = false; draw(); $("#fb").innerHTML = "&nbsp;";
      const ch = mine[qi % mine.length], e = B.T().c[ch];
      const missing = qi % 3 === 2;                       // cứ 3 câu có 1 câu "thiếu bộ nào"
      $("#pf").textContent = missing ? ch : "字";
      const box = $("#opts"); box.innerHTML = "";
      let opts, ans;
      if (!missing) {
        $("#pq").innerHTML = `${comp(e.a, e.ha)}<span class="op">+</span>${comp(e.b, e.hb)}<span class="op">=</span><div class="bt q"><b>?</b></div>`;
        $("#ph").textContent = B.STRUCT[e.o] || "";
        opts = Core.shuffle([ch, ...B.similar(ch, 3, pool)]); ans = ch;
        const pot = $("#pot"); pot.classList.remove("boil"); void pot.offsetWidth; pot.classList.add("boil");
      } else {
        const hide = Math.random() < 0.5 ? "a" : "b", keep = hide === "a" ? "b" : "a";
        ans = e[hide];
        $("#pq").innerHTML = `${hide === "a" ? '<div class="bt q"><b>?</b></div>' : comp(e.a, e.ha)}<span class="op">+</span>${hide === "b" ? '<div class="bt q"><b>?</b></div>' : comp(e.b, e.hb)}<span class="op">=</span>${comp(ch, "", "big")}`;
        $("#ph").textContent = "Chữ này còn thiếu bộ phận nào? (" + (B.STRUCT[e.o] || "") + ")";
        const wrong = Core.shuffle([...new Set(pool.map((x) => B.T().c[x]).flatMap((x) => [x.a, x.b]))].filter((c) => c !== ans && c !== e[keep])).slice(0, 3);
        opts = Core.shuffle([ans, ...wrong]);
      }
      opts.forEach((o) => {
        const b = document.createElement("button");
        b.className = "opt zh"; b.textContent = o;
        b.onclick = () => pick(b, o === ans, ch, ans);
        box.appendChild(b);
      });
    }
    function pick(b, ok, ch, ans) {
      if (locked) return; locked = true; total++; Core.sfx(ok);
      [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.textContent === ans) x.classList.add("right"); });
      const e = B.T().c[ch];
      if (ok) { correct++; b.classList.add("right"); $("#pot").classList.add("pop"); }
      else { b.classList.add("wrong"); lives--; }
      $("#pf").textContent = ch;
      $("#fb").innerHTML = `${ok ? "✓" : "✗"} <b>${esc(ch)}</b> = ${esc(e.a)}${e.ha ? " (" + esc(B.nameOf(e.a, e.ha)) + ")" : ""} + ${esc(e.b)}${e.hb ? " (" + esc(B.nameOf(e.b, e.hb)) + ")" : ""}`;
      Core.speak(ch);
      draw(); qi++;
      Core.proceed(root, () => { $("#pot").classList.remove("pop"); if (lives <= 0) return done({ correct, total, stars: 0, win: false }); next(); });
    }
    next();
  },
};
